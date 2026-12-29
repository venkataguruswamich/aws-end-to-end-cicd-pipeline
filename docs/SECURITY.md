# Security & DevSecOps Policy

## 1. Secret Management
- **Zero hardcoded secrets:** Never commit `.env`, API tokens, cloud access keys, or `.tfstate` files.
- **Gitleaks** runs on every pipeline execution (`Stage 4`) using `.gitleaks.toml` and archives SARIF output to `reports/gitleaks-report.sarif`.
- Cloud authentication must use IAM Roles / IRSA (AWS), Managed Identity (Azure), Workload Identity Federation (GCP), or Jenkins Credentials — never pipeline string parameters.

## 2. Vulnerability Scanning (Trivy)
- **Filesystem scan (`Stage 11`):** `trivy fs --offline-scan --scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed --ignorefile .trivyignore .`
- **Container image scan (`Stage 13`):** fails the pipeline (`--exit-code 1`) on any unignored fixable `HIGH` or `CRITICAL` CVE across `product-service`, `order-service`, and `frontend`.
- **Exception policy (`.trivyignore`):** Every exception must include the CVE ID, package/version, justification, and review date. Temporary Spring Framework `6.2.19` CVEs awaiting Spring Boot 4.x are documented in [`.trivyignore`](../.trivyignore) with review date `2027-03-31`.

## 3. Container Hardening
All 3 Dockerfiles (`frontend`, `product-service`, `order-service`) enforce:
- Multi-stage builds with minimal Alpine runtime images (`apk upgrade --no-cache`).
- Non-root numeric user **`USER 10001:10001`**.
- `read_only: true` root filesystem compatibility (writable `/tmp` tmpfs / `emptyDir`).
- `allowPrivilegeEscalation: false` and `capabilities.drop: ["ALL"]` in Kubernetes/Helm.
- Built-in `HEALTHCHECK` and Kubernetes liveness/readiness probes.

## 4. Kubernetes & Network Security
- Namespace labeled with `pod-security.kubernetes.io/enforce=restricted`.
- `NetworkPolicy` restricts traffic so `frontend` reaches only `product-service:8081` and `order-service:8082`, and backend services accept ingress only from authorized pods/namespaces.
- Production deployments (`ENVIRONMENT=production`) require explicit manual approval in Jenkins.
