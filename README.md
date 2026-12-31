# Mensetsu Studio (面接スタジオ) — Japanese Job Interview Prep App

An offline-capable Progressive Web App (PWA) turning minimalist Japanese job interview study cards into an interactive, personalized, audio-powered study & mock-interview platform.

## Features
- **24 Curated Japanese Interview Study Cards** (5 digitized & upgraded from original materials + 19 expanded core & industry cards: Nursing Care/*Kaigo*, Food Service/Hospitality, Manufacturing/5S, IT/Corporate).
- **Precision HTML5 `<ruby>` Furigana + Hepburn Romaji + Bilingual `EN` / `ภาษาไทย` (Thai)** toggle (`EN`, `TH`, or `EN+TH`).
- **Personal Script Studio (`自己紹介カスタム`)**: Name with Romaji → Katakana auto-conversion, age, hobbies, industry, and work background with 4 demo presets.
- **Native Japanese Audio & Shadowing (`ja-JP`)** + live **Speaking Check** (`SpeechRecognition ja-JP`).
- **HD PNG Study Card Exporter (`1080×1920` Reels/Phone & `1080×1440` Study Sheet)** + Print/PDF support.
- **Interview Etiquette Walkthrough (`面接マナー`) + Spoken Keigo Cheat-Sheet** + **5-Question Mock Interview Simulator (`模擬面接`)**.

---

## 1. Local / LXC Quick Start (Zero Dependencies)
```bash
cd /home/chunzps/.gemini/antigravity-cli/scratch/jp-interview-app
python3 server.py 8080 0.0.0.0
```
Open **`http://<LXC-IP>:8080`**. To auto-start on boot with systemd:
```bash
sudo cp deploy/mensetsu-studio.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now mensetsu-studio
```

---

## 2. Docker & Docker Compose Deployment
Built on **`nginxinc/nginx-unprivileged:1.27-alpine`** (~20 MB, non-root UID `101`, `read_only` rootfs, gzip compression, `/healthz` + `/readyz` probes).

### Build & Run with Docker
```bash
docker build -t mensetsu-studio:1.0.0 .
docker run -d --name mensetsu-studio \
  -p 8080:8080 \
  --read-only \
  --tmpfs /tmp:size=16m,mode=1777 \
  --tmpfs /var/cache/nginx:size=32m,mode=0755 \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  mensetsu-studio:1.0.0
```

### Or with Docker Compose
```bash
docker compose up -d --build
# Check health:
curl -fsS http://127.0.0.1:8080/healthz
```

---

## 3. Kubernetes Deployment (Kustomize)
Production manifests live in `deploy/k8s/` and comply with the Kubernetes **Restricted Pod Security Standard** (`runAsNonRoot: true`, `readOnlyRootFilesystem: true`, `seccompProfile: RuntimeDefault`, `capabilities.drop: [ALL]`, `PodDisruptionBudget`, `HPA`, `NetworkPolicy`).

### Step 1: Build & Push Image (or Import into k3s/containerd)
```bash
# Registry push:
docker build -t ghcr.io/chunmusic/mensetsu-studio:1.0.0 .
docker push ghcr.io/chunmusic/mensetsu-studio:1.0.0

# Or for local k3s without a registry:
# docker save mensetsu-studio:1.0.0 | sudo k3s ctr images import -
```

### Step 2: Customize Image & Domain
1. Update `images[0].newName` and `newTag` in `deploy/k8s/kustomization.yaml`.
2. Update `mensetsu.example.com` and `ingressClassName` (`nginx` / `traefik`) in `deploy/k8s/ingress.yaml` (uncomment `cert-manager.io/cluster-issuer` for automatic Let's Encrypt HTTPS, which unlocks PWA install & mobile Mic Speaking Check).

### Step 3: Deploy & Verify
```bash
kubectl apply -k deploy/k8s
kubectl -n mensetsu-studio rollout status deployment/mensetsu-studio
kubectl -n mensetsu-studio get pods,svc,ingress,hpa,pdb

# Quick test without Ingress/DNS:
kubectl -n mensetsu-studio port-forward svc/mensetsu-studio 8080:80
```

See the full architecture guide, Mermaid diagrams, security matrix, capacity sizing, and Day-2 troubleshooting runbook in [`docs/CONTAINER_K8S_DEPLOYMENT.md`](./docs/CONTAINER_K8S_DEPLOYMENT.md).

## Documentation
- [Container & Kubernetes Deployment Guide](./docs/CONTAINER_K8S_DEPLOYMENT.md) — Architecture diagrams, Pod Security Restricted setup, Docker Compose, EKS/GKE/k3s playbooks, and Day-2 runbook.
- [Product & Technical Deep Research Blueprint](./docs/APP_IMPLEMENTATION_RESEARCH.md) — Market analysis, competitor gaps, feature roadmap, furigana & speech AI architecture, and PostgreSQL schema.
- [Japanese Interview Content Library](./docs/JAPANESE_INTERVIEW_CONTENT_LIBRARY.md) — All 24 interview Q&A study cards, 5 etiquette modules, Keigo cheat-sheet, and personalization slot dictionary.
