# File Cleanup Report

**Date:** 2026-12-29

## 1. Deleted Files (Fully Migrated & Validated)
| File Deleted | Reason | Replaced By |
| --- | --- | --- |
| `Jenkinsfile.local` | Local Floci ECR + Docker Compose pipeline stages fully migrated | `Jenkinsfile` (`DEPLOY_PLATFORM=local-floci-compose`) |
| `Jenkinsfile.frontend.example` | Standalone frontend build/scan/push/deploy stages fully migrated | `Jenkinsfile` (`BUILD_COMPONENT=frontend`) |

## 2. Files Added
- `observability/docker-compose.yml` — Prometheus (`:9090`), Alertmanager (`:9093`), Node Exporter (`:9100`), Grafana (`:3001`), all bound to `127.0.0.1`.
- `observability/prometheus/prometheus.yml` — Scrape config for `product-service`, `order-service`, `node-exporter`, `prometheus` (optional commented `jenkins` job).
- `observability/prometheus/rules/application-alerts.yml` — Application & infrastructure alert rules.
- `observability/alertmanager/alertmanager.yml` — Safe placeholder webhook receiver config.
- `observability/grafana/provisioning/datasources/prometheus.yml` — Auto-provisioned Prometheus datasource.
- `observability/grafana/provisioning/dashboards/dashboards.yml` — Auto-provisioned dashboards folder (`Shopty`).
- `observability/grafana/dashboards/application-overview.json` — Spring Boot & JVM metrics dashboard.
- `observability/grafana/dashboards/infrastructure-overview.json` — Node Exporter CPU/RAM/disk/load dashboard.
- `observability/grafana/dashboards/ci-cd-overview.json` — Jenkins & Prometheus target health dashboard.
- `observability/exporters/README.md` & `observability/README.md`
- `docs/architecture.mmd` — Editable Mermaid architecture & observability diagram.
- `docs/REPOSITORY_AUDIT.md`, `docs/FILE_CLEANUP_REPORT.md`, `docs/JENKINS_SETUP.md`, `docs/MULTICLOUD_DEPLOYMENT.md`, `docs/SECURITY.md`, `docs/TROUBLESHOOTING.md`

## 3. Files Modified
- `Jenkinsfile` — Unified multi-cloud DevSecOps pipeline with observability validation, optional Semgrep SAST, and credential cleanup.
- `.env.example` — Separate sections for Local, Floci, AWS, Azure, GCP, OCI, Cloudflare, and Observability.
- `.gitignore` — Added Terraform state/tfvars and observability runtime data paths.
- `README.md` — Updated with unified pipeline, observability stack, Mermaid diagram, and doc links.
- `docs/architecture.md` — Updated to match actual implemented runtime, CI/CD, and observability architecture.
- `docs/JENKINS_SETUP.md` — Updated legacy pipeline note after cleanup.

## 4. Files Retained
- All application code (`services/`, `frontend/`), `pom.xml`, `docker-compose.yml`, `helm/order-platform/`, `k8s/`, `iam/`, `scripts/`, `.gitleaks.toml`, `.hadolint.yaml`, `.trivyignore`, `sonar-project.properties`, `.github/workflows/ci-validate.yml`, `docs/architecture.jpg`, `docs/aws-deployment.md`, `docs/interview-guide.md`, `docs/jenkins-setup.md`, `docs/troubleshooting.md`.

## 5. Manual Review Recommended
- `docs/jenkins-setup.md` vs `docs/JENKINS_SETUP.md` and `docs/troubleshooting.md` vs `docs/TROUBLESHOOTING.md` (existing lowercase docs retained to avoid breaking historical links).
