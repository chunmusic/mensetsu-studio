# Production container for Mensetsu Studio (面接スタジオ)
# Non-root unprivileged Nginx on Alpine (~20 MB), serving static PWA on port 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine

LABEL org.opencontainers.image.title="Mensetsu Studio" \
      org.opencontainers.image.description="Japanese Job Interview Prep PWA (Furigana, Personalizer, Shadowing, PNG Export)" \
      org.opencontainers.image.source="https://github.com/chunmusic/mensetsu-studio"

# Replace default server block with hardened PWA + gzip + /healthz config
COPY --chown=101:101 deploy/nginx.conf /etc/nginx/conf.d/default.conf

# Copy static PWA application assets
COPY --chown=101:101 public/ /usr/share/nginx/html/

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1

# Explicitly run as unprivileged nginx user (UID 101)
USER 101
