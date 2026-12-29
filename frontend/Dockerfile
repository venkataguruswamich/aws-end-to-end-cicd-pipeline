# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:stable-alpine AS runtime

# Patch Alpine OS packages, create standard non-root app user (UID 10001),
# remove default site config, and prepare writable temp paths for read_only rootfs.
RUN apk upgrade --no-cache \
    && addgroup -S appgroup -g 10001 \
    && adduser -S appuser -u 10001 -G appgroup \
    && rm -rf /etc/nginx/conf.d/* \
    && mkdir -p /tmp/client_temp /tmp/proxy_temp /tmp/fastcgi_temp /tmp/uwsgi_temp /tmp/scgi_temp \
    && chown -R 10001:10001 /tmp /usr/share/nginx/html /var/cache/nginx /var/log/nginx

COPY --chown=10001:10001 nginx.conf /etc/nginx/nginx.conf
COPY --from=builder --chown=10001:10001 /app/dist /usr/share/nginx/html

USER 10001:10001

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
