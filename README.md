# Shopty (Order Platform) — End-to-End DevSecOps CI/CD Pipeline

A production-hardened, Shopify-style e-commerce microservices platform (**Shopty**) built with **React + Vite + Tailwind CSS + Nginx**, **Java 21 / Spring Boot 3.5.16**, **PostgreSQL 16**, and an end-to-end **DevSecOps CI/CD pipeline** using **Jenkins, Maven, Gitleaks, SonarQube, Trivy, Docker, Helm, and Kubernetes** — ready for **Local (Docker Compose / kind)**, **AWS (ECR + EKS)**, and **Azure (ACR + AKS)**.

---

## 1. Architecture Diagram

![Shopty Architecture Diagram](docs/architecture.jpg)

See [docs/architecture.md](docs/architecture.md) for deeper component communication and security details.

### Services & Ports

| Service (`container_name`) | Host Port | Container Port | Responsibility | Tech Stack |
| --- | --- | --- | --- | --- |
| `frontend` | `3000` | `8080` | Storefront UI, Cart, Checkout, Order Lookup, Merchant Admin & Nginx reverse proxy | React 18, Vite 6, Tailwind CSS, `nginx:stable-alpine` (`UID 10001`) |
| `product-service` | `8081` | `8081` | Product catalog, categories, discounts, admin CRUD (`PUT`), atomic stock reservation | Java 21, Spring Boot `3.5.16`, JPA (`UID 10001`) |
| `order-service` | `8082` | `8082` | Multi-item & single-item checkout, email lookup, status workflow (`CONFIRMED` → `SHIPPED` → `DELIVERED`) | Java 21, Spring Boot `3.5.16`, JPA (`UID 10001`) |
| `order-platform-postgres` | *(internal)* | `5432` | Relational database for Docker Compose / prod (H2 in-memory for tests) | `postgres:16.6-alpine` |

---

## 2. Platform-by-Platform Changes Required (Local vs AWS vs Azure)

Use the tables below to know **exactly which files and values to change** depending on where you deploy.

### A. Local (Docker Compose / `kind` / `minikube`) — Zero Cloud Cost

No cloud accounts or code edits required.

| File | What to Set / Verify |
| --- | --- |
| `.env` *(copied from `.env.example`)* | Keep defaults (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `SPRING_PROFILES_ACTIVE=docker`, `IMAGE_TAG=local`). Never commit `.env`. |
| `docker-compose.yml` | Already configured with `frontend` (`3000:8080`), `product-service` (`8081:8081`), `order-service` (`8082:8082`), and `postgres`. |
| `helm/order-platform/values-local.yaml` | Uses `imageRegistry: ""`, `replicaCount: 1`, `ingress.className: nginx`, `networkPolicy.enabled: false`. |
| `Jenkinsfile.local` *(optional local CI)* | Uses local Floci ECR emulator (`http://localhost:4566`) and deploys via `docker compose up -d`. |

### B. AWS Deployment (Amazon ECR + Amazon EKS + AWS ALB + IAM/IRSA)

| File | Exact Changes Required for AWS |
| --- | --- |
| `.env` *(or Jenkins Env)* | Set `AWS_REGION` (e.g. `ap-south-1`), `AWS_ACCOUNT_ID`, `EKS_CLUSTER_NAME` (e.g. `order-platform-eks`), `K8S_NAMESPACE=order-platform`, `SPRING_PROFILES_ACTIVE=prod`. |
| `helm/order-platform/values-prod.yaml` | • `global.imageRegistry`: `"<AWS_ACCOUNT_ID>.dkr.ecr.<AWS_REGION>.amazonaws.com"`<br>• `serviceAccount.annotations`: uncomment and set `eks.amazonaws.com/role-arn: arn:aws:iam::<ACCOUNT_ID>:role/<IRSA_ROLE_NAME>`<br>• `ingress.className`: `alb`<br>• `ingress.hosts[0].host`: your Route 53 domain (e.g. `shopty.yourdomain.com`) |
| `iam/` | Attach the least-privilege IAM Role policies (ECR push + EKS describe/update) to your Jenkins EC2/IRSA role — **never hardcode AWS access keys**. |
| `Jenkinsfile` | Run with parameters `DEPLOY_TARGET=aws-eks`, `AWS_REGION`, `EKS_CLUSTER_NAME`, `K8S_NAMESPACE`. The pipeline authenticates via IAM Role, pushes `product-service`, `order-service`, and `frontend` to ECR, and deploys via `./scripts/deploy.sh --env aws`. |
| **AWS Console / CLI Prerequisites** | 1. Create 3 ECR repositories: `order-platform/product-service`, `order-platform/order-service`, `order-platform/frontend`.<br>2. Provision EKS cluster + AWS Load Balancer Controller.<br>3. For Docker Compose on EC2 instead of EKS, open port `3000` in the EC2 Security Group (keep `8081`/`8082` internal). |

### C. Azure Deployment (Azure ACR + Azure AKS + Application Gateway / Nginx Ingress)

This repository defaults to AWS in `Jenkinsfile` and `values-prod.yaml`. To deploy the exact same containers to **Azure**, make these changes:

| File | Exact Changes Required for Azure |
| --- | --- |
| `helm/order-platform/values-prod.yaml` | • `global.imageRegistry`: `"<ACR_NAME>.azurecr.io"`<br>• `serviceAccount.annotations`: replace AWS IRSA annotation with Azure Workload Identity:<br>&nbsp;&nbsp;`azure.workload.identity/client-id: "<MANAGED_IDENTITY_CLIENT_ID>"`<br>• `ingress.className`: `nginx` (or `azure-application-gateway` if using AGIC)<br>• Remove `alb.ingress.kubernetes.io/*` annotations (or replace with `cert-manager.io/cluster-issuer` / `appgw.ingress.kubernetes.io/*` annotations)<br>• `ingress.hosts[0].host`: your Azure DNS / custom domain (e.g. `shopty.yourdomain.com`) |
| `Jenkinsfile` *(Registry & Auth Stages)* | Replace AWS CLI login/push with Azure CLI:<br>• **Login:** `az acr login --name <ACR_NAME>`<br>• **Tag & Push:** `<ACR_NAME>.azurecr.io/order-platform/{product-service,order-service,frontend}:${IMAGE_TAG}`<br>• **Cluster Auth:** replace `aws eks update-kubeconfig ...` with:<br>&nbsp;&nbsp;`az aks get-credentials --resource-group <RG_NAME> --name <AKS_CLUSTER_NAME> --overwrite-existing` |
| `scripts/deploy.sh` | No structural changes needed — pass your ACR registry directly:<br>`./scripts/deploy.sh --env aws --namespace order-platform --release order-platform --tag "${IMAGE_TAG}" --registry "<ACR_NAME>.azurecr.io"` |
| `Jenkinsfile.frontend.example` | In stage **5. Push to Registry**, replace `aws ecr get-login-password` / `ECR_REGISTRY` with `az acr login --name <ACR_NAME>` and `<ACR_NAME>.azurecr.io`. |
| **Database (Production)** | For managed PostgreSQL on Azure (**Azure Database for PostgreSQL Flexible Server**), set `SPRING_DATASOURCE_URL=jdbc:postgresql://<SERVER>.postgres.database.azure.com:5432/order_platform?sslmode=require`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` via **Kubernetes Secrets** (synced from Azure Key Vault CSI driver, never committed to Git). |
| **Azure Portal / CLI Prerequisites** | ```bash<br>az group create -n rg-shopty -l centralindia<br>az acr create -g rg-shopty -n <ACR_NAME> --sku Basic<br>az aks create -g rg-shopty -n aks-shopty --node-count 2 --attach-acr <ACR_NAME> --generate-ssh-keys<br>az aks get-credentials -g rg-shopty -n aks-shopty<br>``` |

---

## 3. Quick Start (Local — Docker Compose)

```bash
git clone https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline.git
cd aws-end-to-end-cicd-pipeline

# 1. Create local env file (never commit .env)
cp .env.example .env

# 2. Run Maven unit & integration tests + JaCoCo coverage
mvn -B verify

# 3. Build and start PostgreSQL, product-service, order-service, and frontend
docker compose up --build -d

# 4. Open Shopty UI in your browser
#    http://localhost:3000
```

Verify endpoints:
```bash
curl -fsS http://localhost:3000/healthz
curl -fsS http://localhost:3000/health/product
curl -fsS http://localhost:3000/health/order
curl -fsS http://localhost:3000/api/v1/products | jq
```

> **Note:** If you previously ran an older version of this repo with PostgreSQL, reset the volume once so the updated Shopty schema and 6 seeded products load cleanly:
> ```bash
> docker compose down -v && docker compose up --build -d
> ```

### Local Kubernetes (`kind` / `minikube` + Helm)

```bash
chmod +x scripts/*.sh
./scripts/local-setup.sh
```

---

## 4. Jenkins CI/CD Files

| File | Purpose |
| --- | --- |
| [Jenkinsfile](Jenkinsfile) | Full 11-stage production DevSecOps pipeline (Checkout, Validation, Gitleaks, Maven Build, Unit/IT Tests + JaCoCo, SonarQube Quality Gate, Trivy FS & Image Scans, Docker Build, ECR Push, Atomic Helm Deploy, Verification + Rollback). |
| [Jenkinsfile.local](Jenkinsfile.local) | Local Docker Compose + Floci ECR pipeline for practicing CI/CD without AWS cost. |
| [Jenkinsfile.frontend.example](Jenkinsfile.frontend.example) | Standalone example Jenkins pipeline for building, scanning, pushing, and deploying only the `frontend` UI. |

Full setup guide: [docs/jenkins-setup.md](docs/jenkins-setup.md).

---

## 5. Security & Quality Validation

All Dockerfiles (`frontend`, `product-service`, `order-service`) use multi-stage builds, minimal Alpine images upgraded with `apk upgrade --no-cache`, non-root `USER 10001:10001`, `read_only` root filesystem compatibility, and `HEALTHCHECK` probes.

```bash
# Run Gitleaks & Trivy locally
./scripts/security-scan.sh

# Scan built Docker images (exit code 1 on unignored HIGH/CRITICAL CVEs)
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/frontend:local
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/product-service:local
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/order-service:local

# Validate Helm chart for local & prod
helm lint helm/order-platform -f helm/order-platform/values-local.yaml
helm lint helm/order-platform -f helm/order-platform/values-prod.yaml
```

> Temporary CVE exceptions with justification and review dates are tracked in [.trivyignore](.trivyignore).

---

## 6. Repository Structure

```text
aws-end-to-end-cicd-pipeline/
├── pom.xml                          # Maven multi-module parent (Java 21, Spring Boot 3.5.16, JaCoCo)
├── services/
│   ├── product-service/             # Catalog, categories, discounts, atomic reserve (:8081)
│   └── order-service/               # Multi-item checkout, lookup, status workflow (:8082)
├── frontend/                        # Shopty UI (React + Vite + Tailwind + non-root Nginx :8080)
├── docker-compose.yml               # Local stack: postgres, product-service, order-service, frontend
├── Jenkinsfile                      # 11-stage production DevSecOps pipeline
├── Jenkinsfile.local                # Local Floci ECR + Docker Compose pipeline
├── Jenkinsfile.frontend.example     # Standalone frontend CI/CD example
├── .gitleaks.toml                   # Secret scanning rules
├── sonar-project.properties         # Multi-module SonarQube config
├── .trivyignore                     # Audited, time-bounded CVE exceptions
├── .hadolint.yaml                   # Dockerfile lint policy
├── iam/                             # Least-privilege AWS IAM role policies
├── k8s/                             # Hardened Kubernetes manifests (frontend, APIs, Ingress)
├── helm/order-platform/             # Helm v3 chart (local & prod values, HPA, PDB, NetPol)
├── scripts/                         # local-setup, deploy, verify, rollback, security-scan, cleanup
└── docs/                            # architecture.jpg + detailed guides
```

---

## 7. Cleanup

```bash
# Local Kubernetes + Docker Compose cleanup
./scripts/cleanup.sh

# Also delete local kind cluster
DELETE_CLUSTER=true ./scripts/cleanup.sh
```

---

## 8. Further Learning

- [Architecture Deep Dive](docs/architecture.md)
- [Jenkins & SonarQube Setup](docs/jenkins-setup.md)
- [AWS ECR, EKS & IAM Deployment](docs/aws-deployment.md)
- [Troubleshooting Guide](docs/troubleshooting.md)
- [Interview Questions & Incident Exercises](docs/interview-guide.md)
