# Troubleshooting Guide

## 1. Local Floci Unreachable from Jenkins Container
- **Symptom:** `Could not connect to the endpoint URL: http://localhost:4566`
- **Fix:** Inside a container, `localhost` refers to the container itself. Set `FLOCI_ENDPOINT_URL=http://host.docker.internal:4566` (or the host Docker bridge IP) in Jenkins parameters.

## 2. HTTP 500 on `/api/v1/products` or `/api/v1/orders` After Upgrading
- **Symptom:** Old PostgreSQL volume is missing new columns (`category`, `discount_percent`, `updated_at`, `order_items`).
- **Fix:** Reset the local dev volume once:
  ```bash
  docker compose down -v && docker compose up --build -d
  ```

## 3. Trivy Fails with Maven Central `429 Too Many Requests`
- **Fix:** Always pass `--offline-scan` to `trivy fs` (already configured in the unified `Jenkinsfile`), and scan the final built JAR inside `trivy image`.

## 4. Container Name Conflict on `docker compose up`
- **Symptom:** `Conflict. The container name "/order-platform-postgres" is already in use`
- **Fix:** Remove the stale container from the old compose project:
  ```bash
  docker rm -f order-platform-frontend frontend order-service product-service order-platform-postgres
  docker compose up -d
  ```

## 5. Missing CLI Tool in Stage 3
- **Symptom:** `ERROR: Missing required tools for <platform>: ...`
- **Fix:** Install the reported CLI (`aws`, `az`, `gcloud`, `kubectl`, `helm`, `mvn`, `node`, `trivy`) on the Jenkins agent and confirm it is on `PATH`.

## 6. Failed Kubernetes Rollout
- The pipeline automatically invokes `./scripts/rollback.sh` on failure for Kubernetes targets. Inspect events manually with:
  ```bash
  kubectl get pods,events -n order-platform --sort-by='.lastTimestamp'
  helm history order-platform -n order-platform
  ```
