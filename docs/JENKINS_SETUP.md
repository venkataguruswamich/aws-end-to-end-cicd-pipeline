# Jenkins Setup Guide (Unified Multi-Cloud Pipeline)

This guide covers everything required to run the unified [Jenkinsfile](../Jenkinsfile) for **Shopty (Order Platform)**.

## 1. Required Jenkins Plugins

Install via **Manage Jenkins → Plugins → Available plugins**:

- **Pipeline** (`workflow-aggregator`)
- **Git** (`git`)
- **Credentials Binding** (`credentials-binding`)
- **SonarQube Scanner** (`sonar`) — required when `RUN_SONARQUBE=true`
- **JUnit** (`junit`)
- **Timestamper** (`timestamper`)

## 2. Required CLI Tools on the Jenkins Agent

| Tool | Required For | Notes |
| --- | --- | --- |
| `git`, `curl`, `docker`, `trivy` | All platforms | Jenkins user must have Docker socket access |
| `mvn` (JDK 21) | `BUILD_COMPONENT` = `all` / `backend` | Used for build, unit/IT tests, and JaCoCo |
| `node` 22+ & `npm` | `BUILD_COMPONENT` = `all` / `frontend` | Used for `npm ci` and `npm run build` |
| `gitleaks` | All platforms | Recommended to enforce secret detection |
| `hadolint` | Optional | Lints Dockerfiles in Stage 2 |
| `aws` CLI v2 | `local-floci-*`, `aws` | Floci uses dummy creds (`test`/`test`) |
| `az` CLI | `azure` | ACR login & AKS credentials |
| `gcloud` CLI | `gcp` | Artifact Registry & GKE credentials |
| `kubectl` & `helm` v3 | `local-floci-kubernetes`, `aws`, `azure`, `gcp` | Atomic Helm deploys & rollbacks |

## 3. Jenkins Credentials (Configurable IDs)

Create under **Manage Jenkins → Credentials → System → Global credentials**:

| Credential ID | Type | Used For |
| --- | --- | --- |
| `aws-credentials` | AWS Credentials (or IAM Role / IRSA) | `DEPLOY_PLATFORM=aws` — prefer IAM Role / IRSA over static keys |
| `azure-service-principal` | Username/Password or Secret Text | `DEPLOY_PLATFORM=azure` — Azure AD Service Principal / Managed Identity |
| `gcp-service-account` | Secret File (JSON key) | `DEPLOY_PLATFORM=gcp` — prefer Workload Identity Federation |
| `sonarqube-token` | Secret Text | SonarQube authentication when `RUN_SONARQUBE=true` |

## 4. Pipeline Job Configuration

1. **New Item** → **Pipeline** → name it `shopty-multicloud-cicd`.
2. Under **Pipeline**:
   - **Definition:** `Pipeline script from SCM`
   - **SCM:** `Git`
   - **Repository URL:** `https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline.git`
   - **Script Path:** `Jenkinsfile`
3. Click **Build Now** once so Jenkins loads all parameters (`DEPLOY_PLATFORM`, `BUILD_COMPONENT`, `ENVIRONMENT`, etc.).
4. On subsequent runs, click **Build with Parameters** and pick your target platform.

> **Production Safety:** Selecting `ENVIRONMENT=production` automatically pauses at a **Production Manual Approval Gate** before pushing/deploying.

## 5. Legacy Pipeline Files Removed

Both `Jenkinsfile.local` and `Jenkinsfile.frontend.example` have been migrated into the unified [Jenkinsfile](../Jenkinsfile) and deleted. See [FILE_CLEANUP_REPORT.md](FILE_CLEANUP_REPORT.md).
