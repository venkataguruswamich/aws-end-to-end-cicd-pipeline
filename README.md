# 🛒 Shopty (Order Platform) — Multi-Cloud DevSecOps CI/CD & Observability

A production-hardened, Shopify-style e-commerce microservices platform (**Shopty**) built with **React + Vite + Tailwind CSS + Nginx**, **Java 21 / Spring Boot 3.5.16**, **PostgreSQL 16**, **Prometheus + Grafana + Alertmanager + Node Exporter**, and a **single unified multi-cloud Jenkinsfile** supporting **Local Floci (Compose & Kubernetes)**, **AWS (ECR + EKS)**, **Azure (ACR + AKS)**, and **GCP (Artifact Registry + GKE)** — with `.env.example` templates for **Oracle Cloud (OCI)** and **Cloudflare**.

---

## 1. Architecture & Observability Diagram

![Shopty Architecture & Observability Diagram](docs/architecture.jpg)

> **Security Note:** All monitoring UIs and metrics endpoints (`:9090`, `:9093`, `:9100`, `:3001`) bind to **`127.0.0.1` only** by default — never exposed publicly. Editable diagram source: [docs/architecture.mmd](docs/architecture.mmd).

---

## 2. Services & Ports Reference

| Service / Container | Host Port | Container Port | Endpoint / Metrics Path | Purpose |
| --- | --- | --- | --- | --- |
| `frontend` | `3000` | `8080` | `/`, `/healthz` | Shopty Storefront, Cart, Checkout, Order Lookup, Admin UI & Nginx proxy |
| `product-service` | `8081` | `8081` | `/api/v1/products`, `/actuator/prometheus` | Product catalog, categories, discounts, admin `PUT`, atomic reserve |
| `order-service` | `8082` | `8082` | `/api/v1/orders`, `/actuator/prometheus` | Multi-item/single-item checkout, email lookup, status workflow |
| `order-platform-postgres` | *(internal)* | `5432` | JDBC | PostgreSQL `16.6-alpine` (H2 in-memory for tests) |
| `shopty-prometheus` | `127.0.0.1:9090` | `9090` | `/targets`, `/alerts` | Scrapes app & host metrics every `15s` |
| `shopty-grafana` | `127.0.0.1:3001` | `3000` | `/` | Auto-provisioned App, Infra & CI/CD dashboards |
| `shopty-alertmanager` | `127.0.0.1:9093` | `9093` | `/` | Evaluates and routes Prometheus alerts (safe webhook placeholder) |
| `shopty-node-exporter` | `127.0.0.1:9100` | `9100` | `/metrics` | Linux host CPU, memory, disk, and load metrics |

---

## 3. How to Deploy (Every Platform & Exact Commands)

### A. Local — Docker Compose + Monitoring (Zero Cloud Cost)

```bash
# 1. Clone and configure local environment (never commit .env)
git clone https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline.git
cd aws-end-to-end-cicd-pipeline
cp .env.example .env

# 2. Build & start Shopty application stack
docker compose up --build -d

# 3. Start Prometheus, Alertmanager, Node Exporter & Grafana
docker compose -f observability/docker-compose.yml up -d

# 4. Verify health & metrics
curl -fsS http://localhost:3000/healthz
curl -fsS http://localhost:3000/health/product
curl -fsS http://localhost:3000/health/order
curl -fsS http://127.0.0.1:8081/actuator/prometheus | head -n 5
curl -fsS http://127.0.0.1:8082/actuator/prometheus | head -n 5
```

- **Shopty UI:** `http://localhost:3000`
- **Grafana:** `http://127.0.0.1:3001` (`admin` / `change_me_local_only` — override with `GRAFANA_ADMIN_PASSWORD`)
- **Prometheus:** `http://127.0.0.1:9090`
- **Alertmanager:** `http://127.0.0.1:9093`

> **Upgrading from an older Postgres volume?** Reset it once so the new Shopty schema & 6 seeded products load cleanly:
> ```bash
> docker compose down -v && docker compose up --build -d
> ```

### B. Local — Kubernetes (`kind` / `minikube` + Helm)

```bash
chmod +x scripts/*.sh
./scripts/local-setup.sh
```

### C. Local — Floci (AWS-Compatible Emulator at `:4566`)

Run the unified [Jenkinsfile](Jenkinsfile) in Jenkins with:
- `DEPLOY_PLATFORM=local-floci-compose` (or `local-floci-kubernetes`)
- `FLOCI_ENDPOINT_URL=http://localhost:4566` *(use `http://host.docker.internal:4566` if Jenkins itself runs in Docker)*

### D. AWS — Amazon ECR + Amazon EKS + Helm

**Files to modify for AWS:**

| File | Exact Changes |
| --- | --- |
| `.env` *(copied from `.env.example`)* | Set `AWS_REGION`, `AWS_ACCOUNT_ID`, `AWS_ECR_REGISTRY`, `EKS_CLUSTER_NAME`, `SPRING_PROFILES_ACTIVE=prod`. |
| `helm/order-platform/values-prod.yaml` | • `global.imageRegistry`: `"<ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com"`<br>• `serviceAccount.annotations`: set `eks.amazonaws.com/role-arn: arn:aws:iam::<ACCOUNT_ID>:role/<ROLE_NAME>`<br>• `ingress.className`: `alb`<br>• `ingress.hosts[0].host`: your Route 53 domain (e.g. `shopty.yourdomain.com`) |
| `iam/` | Attach `jenkins-trust-policy.json` & `jenkins-ecr-eks-role-policy.json` to your Jenkins IAM Role (no static AWS keys). |

**Commands to deploy on AWS:**

```bash
AWS_REGION=ap-south-1
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
TAG="$(git rev-parse --short=8 HEAD)-manual"

# 1. Create ECR repositories (first time only)
for repo in product-service order-service frontend; do
  aws ecr create-repository --repository-name "order-platform/${repo}" --region "${AWS_REGION}" || true
done

# 2. Authenticate, build & push images
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"
docker build --pull -t "${ECR_REGISTRY}/order-platform/product-service:${TAG}" -f services/product-service/Dockerfile .
docker build --pull -t "${ECR_REGISTRY}/order-platform/order-service:${TAG}"   -f services/order-service/Dockerfile .
docker build --pull -t "${ECR_REGISTRY}/order-platform/frontend:${TAG}"        -f frontend/Dockerfile frontend
docker push "${ECR_REGISTRY}/order-platform/product-service:${TAG}"
docker push "${ECR_REGISTRY}/order-platform/order-service:${TAG}"
docker push "${ECR_REGISTRY}/order-platform/frontend:${TAG}"

# 3. Deploy to EKS with atomic Helm upgrade & verify
aws eks update-kubeconfig --region "${AWS_REGION}" --name order-platform-eks
./scripts/deploy.sh --env aws --namespace order-platform --release order-platform --tag "${TAG}" --registry "${ECR_REGISTRY}"
./scripts/verify.sh --namespace order-platform --release order-platform
```

Or run the unified **Jenkinsfile** with `DEPLOY_PLATFORM=aws`.

**AWS troubleshooting:**
- `AccessDenied` on ECR push or `eks:DescribeCluster` → verify the Jenkins EC2/IRSA role has `iam/jenkins-ecr-eks-role-policy.json` attached.
- `ImagePullBackOff` on EKS → ensure `global.imageRegistry` in `values-prod.yaml` matches `<ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com` and worker nodes have `AmazonEC2ContainerRegistryReadOnly`.
- ALB Ingress stuck pending → confirm the **AWS Load Balancer Controller** is installed in `kube-system` and subnets are tagged for `kubernetes.io/role/elb`.

### E. Azure — Azure ACR + Azure AKS + Helm

**Files to modify for Azure:**

| File | Exact Changes |
| --- | --- |
| `.env` *(copied from `.env.example`)* | Set `AZURE_SUBSCRIPTION_ID`, `AZURE_TENANT_ID`, `AZURE_RESOURCE_GROUP`, `AZURE_ACR_NAME`, `AZURE_ACR_LOGIN_SERVER`, `AKS_CLUSTER_NAME`. |
| `helm/order-platform/values-prod.yaml` | • `global.imageRegistry`: `"<ACR_NAME>.azurecr.io"`<br>• `serviceAccount.annotations`: set `azure.workload.identity/client-id: "<CLIENT_ID>"`<br>• `ingress.className`: `nginx` (or `azure-application-gateway`)<br>• Remove `alb.ingress.kubernetes.io/*` annotations<br>• `ingress.hosts[0].host`: your Azure DNS / custom domain |
| `Jenkinsfile` *(credential setup)* | Configure Jenkins credential `azure-service-principal` (or attach Managed Identity) and select `DEPLOY_PLATFORM=azure`. |

**Commands to deploy on Azure:**

```bash
RG=rg-shopty; ACR=<your-acr-name>; AKS=aks-shopty; LOC=centralindia
TAG="$(git rev-parse --short=8 HEAD)-manual"

# 1. Provision Azure resources (first time only)
az group create -n "$RG" -l "$LOC"
az acr create -g "$RG" -n "$ACR" --sku Basic
az aks create -g "$RG" -n "$AKS" --node-count 2 --attach-acr "$ACR" --generate-ssh-keys
az aks get-credentials -g "$RG" -n "$AKS" --overwrite-existing

# 2. Authenticate, build & push images
az acr login --name "$ACR"
docker build --pull -t "${ACR}.azurecr.io/order-platform/product-service:${TAG}" -f services/product-service/Dockerfile .
docker build --pull -t "${ACR}.azurecr.io/order-platform/order-service:${TAG}"   -f services/order-service/Dockerfile .
docker build --pull -t "${ACR}.azurecr.io/order-platform/frontend:${TAG}"        -f frontend/Dockerfile frontend
docker push "${ACR}.azurecr.io/order-platform/product-service:${TAG}"
docker push "${ACR}.azurecr.io/order-platform/order-service:${TAG}"
docker push "${ACR}.azurecr.io/order-platform/frontend:${TAG}"

# 3. Deploy to AKS with atomic Helm upgrade & verify
./scripts/deploy.sh --env aws --namespace order-platform --release order-platform --tag "${TAG}" --registry "${ACR}.azurecr.io"
./scripts/verify.sh --namespace order-platform --release order-platform
```

Or run the unified **Jenkinsfile** with `DEPLOY_PLATFORM=azure`.

**Azure troubleshooting:**
- `ImagePullBackOff` on AKS → attach ACR to AKS: `az aks update -g $RG -n $AKS --attach-acr $ACR`.
- `az acr login` fails → verify `az account show` is on the right subscription (`az account set --subscription <SUB_ID>`).
- Ingress 404/timeout → remove leftover `alb.ingress.kubernetes.io/*` annotations from `values-prod.yaml` and ensure Nginx Ingress or AGIC is installed.

### F. GCP — Artifact Registry + GKE + Helm

**Files to modify for GCP:**

| File | Exact Changes |
| --- | --- |
| `.env` *(copied from `.env.example`)* | Set `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_ARTIFACT_REPOSITORY`, `GCP_REGISTRY`, `GKE_CLUSTER_NAME`. |
| `helm/order-platform/values-prod.yaml` | • `global.imageRegistry`: `"<REGION>-docker.pkg.dev/<PROJECT_ID>/<REPO>"`<br>• `ingress.className`: `gce` or `nginx`<br>• Remove `alb.ingress.kubernetes.io/*` annotations<br>• `ingress.hosts[0].host`: your Cloud DNS / custom domain |
| `Jenkinsfile` *(credential setup)* | Configure Jenkins credential `gcp-service-account` (or Workload Identity Federation) and select `DEPLOY_PLATFORM=gcp`. |

**Commands to deploy on GCP:**

```bash
PROJECT=<your-gcp-project-id>; REGION=asia-south1; REPO=order-platform; CLUSTER=gke-shopty
GAR="${REGION}-docker.pkg.dev/${PROJECT}/${REPO}"
TAG="$(git rev-parse --short=8 HEAD)-manual"

# 1. Provision GCP resources (first time only)
gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION" --project="$PROJECT"
gcloud container clusters create "$CLUSTER" --region="$REGION" --num-nodes=2 --project="$PROJECT"
gcloud container clusters get-credentials "$CLUSTER" --region="$REGION" --project="$PROJECT"

# 2. Authenticate, build & push images
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
docker build --pull -t "${GAR}/order-platform/product-service:${TAG}" -f services/product-service/Dockerfile .
docker build --pull -t "${GAR}/order-platform/order-service:${TAG}"   -f services/order-service/Dockerfile .
docker build --pull -t "${GAR}/order-platform/frontend:${TAG}"        -f frontend/Dockerfile frontend
docker push "${GAR}/order-platform/product-service:${TAG}"
docker push "${GAR}/order-platform/order-service:${TAG}"
docker push "${GAR}/order-platform/frontend:${TAG}"

# 3. Deploy to GKE with atomic Helm upgrade & verify
./scripts/deploy.sh --env aws --namespace order-platform --release order-platform --tag "${TAG}" --registry "$GAR"
./scripts/verify.sh --namespace order-platform --release order-platform
```

Or run the unified **Jenkinsfile** with `DEPLOY_PLATFORM=gcp`.

**GCP troubleshooting:**
- `Permission denied` on Artifact Registry push → grant `roles/artifactregistry.writer` to your service account / Workload Identity.
- `kubectl` cannot connect to GKE → install `gke-gcloud-auth-plugin` and re-run `gcloud container clusters get-credentials`.
- `ImagePullBackOff` on GKE → grant `roles/artifactregistry.reader` to the GKE node service account.

### Local Troubleshooting (Docker Compose / Floci / `kind`)
- **HTTP 500 on `/api/v1/products` or `/api/v1/orders`:** Old Postgres volume schema mismatch → run `docker compose down -v && docker compose up --build -d`.
- **Container name conflict on `docker compose up`:** Remove old containers → `docker rm -f order-platform-frontend frontend order-service product-service order-platform-postgres`.
- **Floci unreachable from Jenkins container:** Change `FLOCI_ENDPOINT_URL` from `http://localhost:4566` to `http://host.docker.internal:4566`.
- **Grafana / Prometheus cannot reach app metrics:** Ensure the main app stack (`docker compose up -d`) started *first* so `platform-net` exists before running `docker compose -f observability/docker-compose.yml up -d`.
- **Trivy Maven Central `429` error:** Always run `trivy fs --offline-scan` (already set in `Jenkinsfile`).

> **Oracle Cloud (OCI) & Cloudflare:** Environment templates are ready in [.env.example](.env.example) (sections 6 & 7) and documented in [docs/MULTICLOUD_DEPLOYMENT.md](docs/MULTICLOUD_DEPLOYMENT.md).

---

## 4. Observability & Monitoring Deployment (Step-by-Step)

All monitoring ports bind to **`127.0.0.1` only** by default so Prometheus, Grafana, Alertmanager, and Node Exporter are never exposed publicly.

### A. Local Deployment (Docker Compose — Prometheus + Grafana + Alertmanager + Node Exporter)

**Step 1 — Start the Shopty application stack first** *(creates the shared Docker network `platform-net` so Prometheus can reach `product-service:8081` and `order-service:8082`):*

```bash
cd aws-end-to-end-cicd-pipeline
docker compose up -d
```

**Step 2 — Verify backend Prometheus metrics endpoints are live:**

```bash
curl -fsS http://127.0.0.1:8081/actuator/prometheus | head -n 5
curl -fsS http://127.0.0.1:8082/actuator/prometheus | head -n 5
```

**Step 3 — (Optional) Set a custom Grafana admin password:**

```bash
export GRAFANA_ADMIN_USER=admin
export GRAFANA_ADMIN_PASSWORD="StrongLocalPassword123!"
```

*(If skipped, local defaults are `admin` / `change_me_local_only`.)*

**Step 4 — Validate and start the monitoring stack:**

```bash
docker compose -f observability/docker-compose.yml config --quiet
docker compose -f observability/docker-compose.yml up -d
docker compose -f observability/docker-compose.yml ps
```

**Step 5 — Verify Prometheus scrape targets are `UP`:**

```bash
curl -fsS http://127.0.0.1:9090/api/v1/targets | jq '.data.activeTargets[] | {job: .labels.job, health: .health}'
```

Or open `http://127.0.0.1:9090/targets` in your browser and confirm `prometheus`, `node-exporter`, `product-service`, and `order-service` show **`UP`**.

**Step 6 — Open Grafana & explore auto-provisioned dashboards:**

1. Open **`http://127.0.0.1:3001`** and sign in (`admin` / your password).
2. Go to **Dashboards → Folder: `Shopty`** — Prometheus is already configured as the default datasource with 3 dashboards:
   - **Application Overview:** Availability (`up`), request rate, HTTP 4xx/5xx rates, p95 latency, JVM heap, process CPU, GC pause rate.
   - **Infrastructure Overview:** Host CPU %, memory %, disk available %, load average (`1m`/`5m`).
   - **CI/CD Overview:** Jenkins build status & duration *(activates once you enable the Jenkins Prometheus Metrics plugin and uncomment the `jenkins` scrape job in `observability/prometheus/prometheus.yml`)*.

**Step 7 — Verify Alert rules & Alertmanager:**

- View loaded rules (`ServiceDown`, `HighHttp5xxRate`, `HighHttpLatencyP95`, `HighJvmHeapUsage`, `HighHostCpuUsage`, `HighHostMemoryUsage`, `LowDiskSpace`): `http://127.0.0.1:9090/alerts`
- View Alertmanager UI: `http://127.0.0.1:9093`
- To receive real Slack/Email/PagerDuty alerts, replace the safe placeholder webhook URL in [observability/alertmanager/alertmanager.yml](observability/alertmanager/alertmanager.yml) using secret environment variables (never commit real tokens).

**Step 8 — Stop or reset monitoring stack:**

```bash
docker compose -f observability/docker-compose.yml down
# Or also remove stored metric history & Grafana volume:
docker compose -f observability/docker-compose.yml down -v
```

### B. Cloud Deployment (AWS EKS / Azure AKS / GCP GKE)

**Option 1 — Self-managed `kube-prometheus-stack` via Helm (works identically on EKS, AKS, and GKE):**

```bash
# 1. Add Prometheus community Helm repo
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# 2. Install Prometheus, Alertmanager, Node Exporter & Grafana into 'monitoring' namespace
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace \
  --set grafana.service.type=ClusterIP \
  --set prometheus.service.type=ClusterIP \
  --set alertmanager.service.type=ClusterIP \
  --set grafana.adminPassword="<SET_STRONG_PASSWORD_VIA_SECRET>"

# 3. Verify pods are running (notice 'monitoring' namespace is already allowed by NetworkPolicy!)
kubectl get pods -n monitoring

# 4. Access Grafana & Prometheus safely via port-forward (no public exposure)
kubectl port-forward -n monitoring svc/monitoring-grafana 3001:80
kubectl port-forward -n monitoring svc/monitoring-kube-prometheus-prometheus 9090:9090
```

> **Tip:** Both `product-service` and `order-service` already expose `/actuator/prometheus` and the Helm `NetworkPolicy` already allows scraping from the `monitoring` namespace. Import the 3 JSON files from `observability/grafana/dashboards/` into Grafana (or add a `ServiceMonitor` targeting port `8081` & `8082` on path `/actuator/prometheus`).

**Option 2 — Managed Cloud Observability Services:**

| Cloud Platform | Managed Metrics Service | Managed Dashboards | How to Connect |
| --- | --- | --- | --- |
| **AWS (EKS)** | Amazon Managed Service for Prometheus (AMP) | Amazon Managed Grafana (AMG) | Install ADOT / Prometheus agent with SigV4 `remote_write` to AMP; add AMP as datasource in AMG. |
| **Azure (AKS)** | Azure Monitor managed service for Prometheus | Azure Managed Grafana | Enable via `az aks update --enable-azure-monitor-metrics -g <RG> -n <AKS>` and link to Azure Managed Grafana. |
| **GCP (GKE)** | Google Cloud Managed Service for Prometheus (GMP) | Cloud Monitoring / Grafana | Enable GMP on GKE (`--enable-managed-prometheus`) and deploy a `PodMonitoring` CR scraping `/actuator/prometheus` on `:8081` & `:8082`. |

### C. Observability Troubleshooting
- **`network aws-end-to-end-cicd-pipeline_platform-net declared as external, but could not be found`:** Start the main app stack first (`docker compose up -d`). If your repo folder has a different name, pass `COMPOSE_PROJECT_NAME=<folder-name> docker compose -f observability/docker-compose.yml up -d`.
- **`product-service` or `order-service` shows `DOWN` in Prometheus:** Confirm `docker compose ps` shows both services healthy and test `curl http://127.0.0.1:8081/actuator/prometheus`.
- **CI/CD Overview dashboard shows "No data":** Expected until you install the Jenkins **Prometheus metrics** plugin and uncomment the `jenkins` scrape job in `observability/prometheus/prometheus.yml`.
- **Grafana login fails after changing password env var:** Grafana only reads `GF_SECURITY_ADMIN_PASSWORD` on first volume creation; reset with `docker exec shopty-grafana grafana cli admin reset-admin-password <new-pass>`.

---

## 5. Unified `Jenkinsfile` Parameters

| Parameter | Options / Default | Purpose |
| --- | --- | --- |
| `DEPLOY_PLATFORM` | `local-floci-compose` · `local-floci-kubernetes` · `aws` · `azure` · `gcp` | Executes only the selected platform's registry & deploy stages |
| `BUILD_COMPONENT` | `all` · `backend` · `frontend` | Build/test/scan all services or only backend/frontend |
| `ENVIRONMENT` | `dev` · `staging` · `production` | `production` pauses at a **manual approval gate** |
| `IMAGE_TAG` | *(blank = `<short-sha>-<build>`)* | Optional immutable image tag override |
| `K8S_NAMESPACE` | `order-platform` | Target Kubernetes namespace |
| `RUN_SONARQUBE` | `false` | Enables SonarQube scan & Quality Gate |

Legacy pipeline files (`Jenkinsfile.local`, `Jenkinsfile.frontend.example`) have been migrated into [Jenkinsfile](Jenkinsfile) and removed.

---

## 6. Repository Structure & File Guide

```text
aws-end-to-end-cicd-pipeline/
├── Jenkinsfile                      # Unified 18-stage multi-cloud DevSecOps pipeline
├── pom.xml                          # Maven multi-module parent (Java 21, Spring Boot 3.5.16, JaCoCo)
├── docker-compose.yml               # Local stack: postgres, product-service, order-service, frontend
├── .env.example                     # Config template: Local, Floci, AWS, Azure, GCP, OCI, Cloudflare, Monitoring
├── .gitignore                       # Blocks secrets, .env, .tfstate, build outputs, observability data
├── .gitleaks.toml                   # Secret scanning rules
├── .trivyignore                     # Audited, time-bounded CVE exceptions
├── .hadolint.yaml                   # Dockerfile lint rules
├── sonar-project.properties         # Multi-module SonarQube configuration
├── frontend/                        # Shopty UI (React 18, Vite 6, Tailwind CSS, non-root Nginx :8080)
│   ├── Dockerfile                   # Multi-stage build, nginx:stable-alpine, UID 10001 (0 Trivy CVEs)
│   ├── nginx.conf                   # Reverse proxy to APIs + SPA fallback + /healthz
│   └── src/components/              # Navbar, Storefront, CartDrawer, OrderLookup, AdminView, Modals
├── services/
│   ├── product-service/             # Catalog, categories, discounts, atomic reserve (:8081) + tests + Dockerfile
│   └── order-service/               # Multi-item checkout, lookup, status workflow (:8082) + tests + Dockerfile
├── helm/order-platform/             # Helm v3 chart (values-local/prod, HPA, PDB, NetworkPolicy, Ingress, frontend)
├── k8s/                             # Raw hardened Kubernetes manifests (restricted Pod Security)
├── iam/                             # Least-privilege AWS IAM role & trust policies
├── scripts/
│   ├── local-setup.sh               # Create kind/minikube, build/load images, deploy & verify
│   ├── deploy.sh                    # Atomic Helm upgrade/install for local or cloud registries
│   ├── verify.sh                    # Rollout checks, Helm test hook & live API/UI smoke tests
│   ├── rollback.sh                  # Safe Helm rollback + automatic post-rollback verification
│   ├── security-scan.sh             # Run Gitleaks & Trivy locally
│   └── cleanup.sh                   # Tear down Helm release, namespace, Compose & optional cluster
├── observability/
│   ├── docker-compose.yml           # Prometheus, Alertmanager, Node Exporter, Grafana (127.0.0.1 only)
│   ├── prometheus/                  # Scrape config + rules/application-alerts.yml
│   ├── alertmanager/                # Safe placeholder alert routing config
│   ├── grafana/                     # Auto-provisioned datasource + 3 dashboards (App, Infra, CI/CD)
│   ├── exporters/README.md          # Optional Jenkins & cAdvisor exporter notes
│   └── README.md                    # Observability quick start & cloud integration guide
└── docs/
    ├── architecture.jpg             # Visual architecture diagram
    ├── architecture.mmd             # Editable Mermaid diagram (CI/CD + Runtime + Observability)
    ├── architecture.md              # Architecture deep dive
    ├── REPOSITORY_AUDIT.md          # Full repository & security audit report
    ├── FILE_CLEANUP_REPORT.md       # Deleted, added, modified & retained file log
    ├── JENKINS_SETUP.md             # Plugins, tools & credential IDs guide
    ├── MULTICLOUD_DEPLOYMENT.md     # Floci, AWS, Azure, GCP, OCI & Cloudflare guide
    ├── SECURITY.md                  # DevSecOps & container hardening policy
    └── TROUBLESHOOTING.md           # Common issues & fixes
```

---

## 7. Commonly Used Commands Cheat Sheet

```bash
# Build & test backend (unit + integration tests + JaCoCo)
mvn -B verify

# Build frontend production bundle
cd frontend && npm ci && npm run build && cd ..

# Run security scans (Gitleaks + Trivy FS)
./scripts/security-scan.sh

# Scan built container images (fails on unignored HIGH/CRITICAL CVEs)
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/frontend:local
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/product-service:local
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --ignorefile .trivyignore order-platform/order-service:local

# Validate Helm charts & Compose files
helm lint helm/order-platform -f helm/order-platform/values-local.yaml
helm lint helm/order-platform -f helm/order-platform/values-prod.yaml
docker compose config --quiet && docker compose -f observability/docker-compose.yml config --quiet

# View running container logs & status
docker compose ps
docker compose logs -f frontend product-service order-service

# Start / stop monitoring stack
docker compose -f observability/docker-compose.yml up -d
docker compose -f observability/docker-compose.yml down

# Roll back a Kubernetes Helm release
./scripts/rollback.sh --namespace order-platform --release order-platform

# Full local cleanup
./scripts/cleanup.sh
DELETE_CLUSTER=true ./scripts/cleanup.sh
```

---

## 8. Documentation Index

- [Repository Audit Report](docs/REPOSITORY_AUDIT.md)
- [File Cleanup Report](docs/FILE_CLEANUP_REPORT.md)
- [Jenkins Setup & Credentials](docs/JENKINS_SETUP.md)
- [Multi-Cloud Deployment Guide](docs/MULTICLOUD_DEPLOYMENT.md)
- [Security & DevSecOps Policy](docs/SECURITY.md)
- [Observability Guide](observability/README.md)
- [Architecture Deep Dive](docs/architecture.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Interview Guide](docs/interview-guide.md)
