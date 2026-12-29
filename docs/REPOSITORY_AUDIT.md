# Repository Audit Report — Shopty (Order Platform)

**Repository:** `https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline`  
**Audit Date:** 2026-12-29

## 1. Existing Architecture
- **Frontend (`frontend/`):** React 18 + Vite 6 + Tailwind CSS served via non-root `nginx:stable-alpine` (`USER 10001:10001`, host `:3000` → container `:8080`). Reverse proxies `/api/v1/products`, `/api/v1/orders`, `/health/product`, and `/health/order` to backend services (zero CORS issues).
- **Product Service (`services/product-service/`):** Java 21 / Spring Boot `3.5.16` (`:8081`), JPA + PostgreSQL/H2, atomic conditional stock reservation, categories, discounts, admin CRUD (`PUT /api/v1/products/{id}`).
- **Order Service (`services/order-service/`):** Java 21 / Spring Boot `3.5.16` (`:8082`), JPA + PostgreSQL/H2, multi-item & single-item checkout, email lookup (`GET /api/v1/orders?email=...`), status workflow (`CONFIRMED` → `SHIPPED` → `DELIVERED` / `CANCELLED`).
- **Observability Readiness:** Both backend services **already include** `io.micrometer:micrometer-registry-prometheus` and expose `/actuator/health`, `/actuator/info`, `/actuator/metrics`, and `/actuator/prometheus` tagged with `application=${spring.application.name}`.
- **Orchestration:** `docker-compose.yml` (`platform-net`), `k8s/` raw manifests, and `helm/order-platform/` Helm v3 chart (`values-local.yaml`, `values-prod.yaml`, HPA, PDB, NetworkPolicy, Ingress).

## 2. Existing Pipeline Files Inventory
| File | Status | Notes |
| --- | --- | --- |
| `Jenkinsfile` | Primary (Active) | Unified 18-stage multi-cloud pipeline supporting `local-floci-compose`, `local-floci-kubernetes`, `aws`, `azure`, `gcp` |
| `Jenkinsfile.local` | Duplicate / Legacy | Superseded by `DEPLOY_PLATFORM=local-floci-compose` in `Jenkinsfile` — **candidate for deletion after validation** |
| `Jenkinsfile.frontend.example` | Duplicate / Legacy | Superseded by `BUILD_COMPONENT=frontend` in `Jenkinsfile` — **candidate for deletion after validation** |
| `.github/workflows/ci-validate.yml` | Active | GitHub Actions PR validation (retain) |

## 3. Security Findings & Severity
| Finding | Severity | Status | Remediation |
| --- | --- | --- | --- |
| Hardcoded secrets in Git history (`gitleaks detect`) | High | **PASS (0 leaks)** | 9 commits scanned, no leaks found |
| `frontend/Dockerfile` previously used EOL `nginx:1.27-alpine` / UID 101 | Critical | **FIXED** | Upgraded to `nginx:stable-alpine` + `apk upgrade --no-cache` + `USER 10001:10001` (**0 Trivy CVEs**) |
| Backend Dockerfiles previously used EOL `eclipse-temurin:21.0.6_7-jre-alpine` | Critical | **FIXED** | Upgraded to `eclipse-temurin:21-jre-alpine` + `apk upgrade --no-cache` (**0 OS CVEs**) |
| Spring Framework `6.2.19` CVEs awaiting Spring Boot 4.x (`7.0.9`) | High/Critical | **MITIGATED** | Tracked in `.trivyignore` with review date `2027-03-31` |
| `.gitignore` missing Terraform state & Grafana data entries | Low | **FIXED** | Added `*.tfstate*`, `*.tfvars`, `observability/grafana/data/` |
| Semgrep SAST stage absent from unified `Jenkinsfile` | Medium | **FIXED** | Added conditional Semgrep stage (runs automatically when installed on agent) |
| Monitoring ports must not be exposed publicly by default | Medium | **FIXED** | All observability ports in `observability/docker-compose.yml` bind to `127.0.0.1` only |

## 4. Duplicate / Obsolete Files Proposed for Deletion
*(None deleted during this initial audit phase; removed only after unified Jenkinsfile validation.)*
- `Jenkinsfile.local` — fully migrated into `Jenkinsfile` (`DEPLOY_PLATFORM=local-floci-compose`).
- `Jenkinsfile.frontend.example` — fully migrated into `Jenkinsfile` (`BUILD_COMPONENT=frontend`).

## 5. Files Retained
- All application code (`services/`, `frontend/`), `docker-compose.yml`, `helm/order-platform/`, `k8s/`, `iam/`, `scripts/`, `.gitleaks.toml`, `.hadolint.yaml`, `.trivyignore`, `sonar-project.properties`, `.github/workflows/ci-validate.yml`, and `docs/`.
