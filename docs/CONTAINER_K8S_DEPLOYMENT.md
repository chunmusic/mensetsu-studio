# Container & Kubernetes Deployment Architecture Guide — Mensetsu Studio (面接スタジオ)

> **Architecture Goal:** Run **Mensetsu Studio** as an ultra-lightweight (~20 MB), non-root, read-only container with zero-downtime Kubernetes rollouts, automatic HTTPS (unlocking PWA install and mobile Microphone Speaking Check), horizontal autoscaling, and strict **Restricted Pod Security Standard** enforcement.

---

## 1. Kubernetes Production Architecture Diagram

```mermaid
flowchart TD
    User["User Browser / Mobile PWA (iOS, Android, Desktop)"]
    DNS["DNS + TLS Certificate (cert-manager / Let's Encrypt)"]

    subgraph Cluster ["Kubernetes Cluster"]
        IC["Ingress Controller (NGINX / Traefik) - HTTPS :443"]

        subgraph NS ["Namespace: mensetsu-studio (PSS: restricted)"]
            ING["Ingress: mensetsu-studio (TLS Termination -> HTTP)"]
            SVC["Service: mensetsu-studio (ClusterIP :80 -> :8080)"]
            NP["NetworkPolicy (Allow TCP :8080 Ingress | Deny All Egress)"]
            HPA["HPA (autoscaling/v2: 2 to 6 Replicas, 70% CPU / 80% Mem)"]
            PDB["PDB (policy/v1: minAvailable 1)"]

            subgraph NodeA ["Worker Node A"]
                Pod1["Pod 1: nginx-unprivileged (UID 101, Port 8080, RO RootFS)"]
                Vol1["emptyDir: /tmp (16Mi) + /var/cache/nginx (32Mi)"]
                Pod1 --- Vol1
            end

            subgraph NodeB ["Worker Node B"]
                Pod2["Pod 2: nginx-unprivileged (UID 101, Port 8080, RO RootFS)"]
                Vol2["emptyDir: /tmp (16Mi) + /var/cache/nginx (32Mi)"]
                Pod2 --- Vol2
            end
        end
    end

    User -->|"HTTPS (TLS 1.3)"| DNS
    DNS --> IC
    IC --> ING
    ING --> SVC
    SVC --> Pod1
    SVC --> Pod2
    HPA -.->|"Scales Replicas"| Pod1
    HPA -.->|"Scales Replicas"| Pod2
    PDB -.->|"Protects Availability"| Pod1
    NP -.->|"Enforces Traffic Boundary"| Pod1
```

---

## 2. Container Build & Security Hardening Anatomy

```mermaid
flowchart LR
    subgraph BuildCtx ["Build Context (Filtered by .dockerignore)"]
        Pub["public/ (HTML, CSS, ES Modules, JSON Seed, SW)"]
        NgxCfg["deploy/nginx.conf (Gzip, Headers, /healthz)"]
    end

    Base["Base Image: nginxinc/nginx-unprivileged:1.27-alpine"]

    subgraph Runtime ["Hardened Container (~20 MB)"]
        UID["Non-Root USER 101 (nginx)"]
        RO["Read-Only Root Filesystem"]
        Caps["Capabilities: DROP ALL + no-new-privileges"]
        Tmp["Writable Ephemeral: /tmp + /var/cache/nginx"]
        Port["HTTP Listener :8080 + Gzip Level 6"]
    end

    Reg["Container Registry (GHCR / Docker Hub / k3s local ctr)"]

    Pub --> Base
    NgxCfg --> Base
    Base --> UID
    UID --> RO
    RO --> Caps
    Caps --> Tmp
    Tmp --> Port
    Port --> Reg
```

---

## 3. Request Lifecycle, Caching & Offline PWA Sequence

```mermaid
sequenceDiagram
    autonumber
    participant K as Kubelet
    participant B as User Browser / Phone
    participant SW as Service Worker (sw.js)
    participant N as Nginx Pod (:8080)

    loop Every 10-20s
        K->>N: GET /readyz and GET /healthz
        N-->>K: 200 OK (access_log off)
    end

    B->>N: GET / (HTTPS via Ingress)
    N-->>B: 200 index.html (Cache-Control: no-cache)
    B->>N: GET /styles.css, /js/*.js, /data/interview_content_seed.json
    N-->>B: 200 Gzipped Assets (Cache-Control: public, max-age=3600)
    B->>N: GET /sw.js
    N-->>B: 200 sw.js (Cache-Control: no-store, must-revalidate)
    B->>SW: Register & Pre-cache App Shell + 24 Cards JSON

    Note over B,SW: On Commute / Offline Mode
    B->>SW: Open Mensetsu Studio (No Network)
    SW-->>B: Instant Cached Study Cards + Personalizer + PNG Canvas Export
```

---

## 4. Zero-Downtime CI/CD & Rolling Update Pipeline

```mermaid
flowchart LR
    Edit["Update Cards / UI + Bump sw.js CACHE_NAME"] --> Build["docker build -t ghcr.io/chunmusic/mensetsu-studio:1.0.1 ."]
    Build --> Push["docker push ghcr.io/chunmusic/mensetsu-studio:1.0.1"]
    Push --> Tag["Update newTag in deploy/k8s/kustomization.yaml"]
    Tag --> Apply["kubectl apply -k deploy/k8s"]
    Apply --> Surge["Create New Pod (maxSurge: 1, maxUnavailable: 0)"]
    Surge --> Probe{"startupProbe & readinessProbe Pass?"}
    Probe -->|"Yes"| Shift["Service Routes Traffic to New Pod"]
    Probe -->|"No"| Halt["Rollout Pauses - Old Pods Stay Live"]
    Shift --> Drain["Terminate Old Pod Gracefully (PDB minAvailable: 1)"]
```

---

## 5. Complete Manifest & File Inventory

| File | Purpose | Key Production Settings |
| :--- | :--- | :--- |
| `Dockerfile` | Builds production container image | `nginxinc/nginx-unprivileged:1.27-alpine`, `USER 101`, `EXPOSE 8080`, `HEALTHCHECK` |
| `.dockerignore` | Minimizes build context | Ships only `public/` and `deploy/nginx.conf` |
| `deploy/nginx.conf` | Web server, caching, compression, headers | Gzip level 6, `Permissions-Policy: microphone=(self)`, `/healthz`, `/readyz`, SPA fallback |
| `docker-compose.yml` | Single-host / LXC container deployment | `read_only: true`, `tmpfs` (`/tmp`, `/var/cache/nginx`), `cap_drop: [ALL]` |
| `deploy/k8s/kustomization.yaml` | Kustomize bundle entrypoint | Manages all 7 manifests + central image/tag override |
| `deploy/k8s/namespace.yaml` | Isolated namespace | `pod-security.kubernetes.io/enforce: restricted` |
| `deploy/k8s/deployment.yaml` | Workload spec | 2 replicas, `maxUnavailable: 0`, `RuntimeDefault` seccomp, `readOnlyRootFilesystem`, probes, topology spread |
| `deploy/k8s/service.yaml` | Internal L4 load balancer | `ClusterIP` port `80` → named port `http` (`8080`) |
| `deploy/k8s/ingress.yaml` | External HTTPS routing | TLS termination (`mensetsu-studio-tls`), SSL redirect, `cert-manager` ready |
| `deploy/k8s/hpa.yaml` | Autoscaling policy | `autoscaling/v2`, min `2` → max `6` replicas (70% CPU / 80% memory) |
| `deploy/k8s/pdb.yaml` | Disruption protection | `minAvailable: 1` during cluster upgrades & node drains |
| `deploy/k8s/networkpolicy.yaml` | Zero-trust pod firewall | Permits TCP `8080` ingress only; default-denies all egress |

---

## 6. Deployment Playbooks

### Playbook A — Single Host / VM / LXC with Docker Compose
```bash
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8080/healthz
```

### Playbook B — Production Kubernetes (EKS / GKE / AKS / kubeadm)
```bash
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/chunmusic/mensetsu-studio:1.0.0 --push .

# Update image in deploy/k8s/kustomization.yaml & domain in deploy/k8s/ingress.yaml
kubectl apply -k deploy/k8s
kubectl -n mensetsu-studio rollout status deployment/mensetsu-studio
kubectl -n mensetsu-studio get pods,svc,ingress,hpa,pdb,netpol
```

### Playbook C — Homelab k3s (Zero External Registry)
```bash
docker build -t ghcr.io/chunmusic/mensetsu-studio:1.0.0 .
docker save ghcr.io/chunmusic/mensetsu-studio:1.0.0 | sudo k3s ctr images import -
# Set ingressClassName: traefik in deploy/k8s/ingress.yaml
kubectl apply -k deploy/k8s
```

---

## 7. Sizing, Day-2 Operations & V2 Scale-Up Topology

| Parameter | Per-Pod | Baseline (2 Pods) | Peak HPA (6 Pods) |
| :--- | :--- | :--- | :--- |
| **CPU Request / Limit** | `25m` / `200m` | `50m` / `400m` | `150m` / `1.2 vCPU` |
| **Memory Request / Limit** | `32Mi` / `128Mi` | `64Mi` / `256Mi` | `192Mi` / `768Mi` |
| **Ephemeral Scratch (`emptyDir`)** | `48Mi` | `96Mi` | `288Mi` |

### Day-2 Troubleshooting Quick Reference
- **Pod `CrashLoopBackOff`:** Confirm `/tmp` and `/var/cache/nginx` `emptyDir` mounts are present (`readOnlyRootFilesystem: true`).
- **Stale PWA Cards After Deploy:** Bump `CACHE_NAME` in `public/sw.js` before rebuilding the image.
- **Phone Mic Blocked:** Serve over HTTPS TLS via Ingress (`cert-manager` / Traefik TLS).
- **Instant Rollback:** `kubectl -n mensetsu-studio rollout undo deployment/mensetsu-studio`.

### Future V2 Microservices Scale-Up Topology
```mermaid
flowchart TD
    Ing["Ingress (HTTPS / TLS)"]
    Web["Deployment: mensetsu-web (Nginx Unprivileged :8080)"]
    API["Deployment: mensetsu-api (FastAPI + SudachiPy :8000)"]
    Sec["K8s Secret / ExternalSecrets (API Keys)"]
    DB["Managed PostgreSQL / Supabase (Profiles, Mastery, B2B Seats)"]
    R2["Cloudflare R2 CDN (Cached Neural MP3 Audio)"]
    Azure["Azure Speech API (ja-JP Pronunciation Scoring)"]
    Gemini["Gemini Live API (Real-Time Voice Mock Interviewer)"]

    Ing -->|"/"| Web
    Ing -->|"/api/*"| API
    Sec -.->|"Injects Credentials"| API
    API --> DB
    API --> Azure
    API --> Gemini
    Web -.->|"Static MP3 Playback"| R2
```
