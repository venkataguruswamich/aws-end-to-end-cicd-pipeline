# Project 01: End-to-End CI/CD Pipeline on AWS

An industry-style **Order Platform microservices** project with a complete **DevSecOps CI/CD pipeline** built with **Jenkins, Git/GitHub, Java 21 / Spring Boot 3.4, Maven, Docker, Gitleaks, SonarQube, Trivy, Amazon ECR, AWS IAM, Helm, and Kubernetes (local `kind`/`minikube` + AWS EKS)**.

---

## 1. Project Introduction & Business Use Case

Modern engineering teams cannot rely on manual JAR uploads, untagged container images, or untested production deployments. This project models an e-commerce **Order Management Platform** made of two communicating microservices:

| Service | Port | Responsibility | Database |
| --- | --- | --- | --- |
| `product-service` | `8081` | Manages product catalog, pricing, and stock reservation | H2 (local/tests) or PostgreSQL (Docker Compose/prod) |
| `order-service` | `8082` | Accepts customer orders, reserves stock via `product-service`, and records confirmed orders | H2 (local/tests) or PostgreSQL (Docker Compose/prod) |

Every code push flows through an automated 11-stage **Jenkinsfile** that validates code, scans for secrets, builds, runs unit + integration tests, checks code quality, scans vulnerabilities, builds hardened non-root Docker images, pushes to Amazon ECR using IAM roles (zero hardcoded credentials), deploys via Helm, and verifies the live deployment with automatic rollback on failure.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    Dev["Developer (Ubuntu / VS Code)"] -->|"git push"| GH["GitHub Repository"]
    GH -->|"Webhook / Poll"| J["Jenkins Pipeline (11 Stages)"]

    subgraph Pipeline["CI/CD & DevSecOps Gates"]
        S1["1. Checkout & 2. Source Validation"]
        S2["3. Gitleaks Secret Scan"]
        S3["4. Maven Build & 5. Unit/IT Tests + JaCoCo"]
        S4["6. SonarQube Quality Gate"]
        S5["7. Trivy FS Scan & 8. Docker Build + Image Scan"]
    end

    J --> S1 --> S2 --> S3 --> S4 --> S5
    S5 -->|"IAM Role Auth (No Keys)"| ECR["Amazon ECR"]
    S5 -->|"helm upgrade --atomic"| K8S["Kubernetes (kind / EKS)"]
    ECR --> K8S
    K8S --> V["11. Verification & Smoke Tests"]
    V -.->|"On Failure"| RB["Helm Rollback"]

    subgraph Runtime["Runtime Cluster (Namespace: order-platform)"]
        ING["Ingress (nginx / AWS ALB)"] --> OS["order-service :8082"]
        ING --> PS["product-service :8081"]
        OS -->|"POST /api/v1/products/{id}/reserve"| PS
    end

    K8S --> Runtime
```

See [docs/architecture.md](docs/architecture.md) for deeper component communication and security details.

---

## 3. Why Each Tool Is Required

| Tool | Role in This Project | Why It Matters |
| --- | --- | --- |
| **Git & GitHub** | Version control, PR validation, trigger source | Tracks every change, enables code review, anchors image tags to Git SHAs |
| **Java 21 / Spring Boot 3.4** | Microservices runtime & REST APIs | Industry-standard enterprise backend with Actuator probes & Prometheus metrics |
| **Maven** | Multi-module build & dependency manager | Compiles both services, runs Surefire/Failsafe tests, produces JaCoCo reports |
| **Gitleaks** | Secret scanning | Stops accidental commits of AWS keys, tokens, or passwords before build |
| **SonarQube** | Static code analysis & Quality Gate | Catches bugs, code smells, security hotspots, and low test coverage |
| **Trivy** | SCA & container vulnerability scanner | Fails pipeline on fixable `HIGH`/`CRITICAL` CVEs and misconfigurations |
| **Docker** | Multi-stage container packaging | Builds small, reproducible, non-root (`UID 10001`) runtime images |
| **Amazon ECR** | Private managed container registry | Stores versioned images securely inside your AWS account |
| **AWS IAM** | Role-based least-privilege access | Lets Jenkins push to ECR and deploy to EKS without long-lived keys |
| **Helm** | Kubernetes package manager | Parameterizes `local` vs `prod` configs and provides atomic deploys/rollbacks |
| **Kubernetes (kind / EKS)** | Container orchestration | Handles rolling updates, health probes, HPA, NetworkPolicies, and PDBs |

---

## 4. Prerequisites (Ubuntu Linux)

Install these tools on Ubuntu for full local learning:

- Git, curl, jq
- OpenJDK 21 (`openjdk-21-jdk`) and Maven (`maven`)
- Docker Engine & Docker Compose plugin
- `kubectl`, `helm` v3, and `kind` (or `minikube`)
- `gitleaks` and `trivy`
- Optional: AWS CLI v2 (only needed for AWS EKS deployment)
- Optional: Jenkins (native or Docker) for running the pipeline locally

Quick check command:
```bash
java -version && mvn -version && docker --version && docker compose version && kubectl version --client && helm version && gitleaks version && trivy --version
```

---

## 5. Quick Start (Local First — Zero AWS Cost)

### Option A: Build, Test & Run with Docker Compose

```bash
git clone https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline.git
cd aws-end-to-end-cicd-pipeline

# 1. Create your local .env (never commit .env!)
cp .env.example .env

# 2. Run Maven unit & integration tests (uses in-memory H2)
mvn -B verify

# 3. Start PostgreSQL, product-service, and order-service
docker compose up --build -d

# 4. Verify health & API communication
curl -s http://localhost:8081/actuator/health | jq
curl -s http://localhost:8082/actuator/health | jq
curl -s http://localhost:8081/api/v1/products | jq

# 5. Place an order (order-service reserves stock from product-service)
curl -s -X POST http://localhost:8082/api/v1/orders \
  -H 'Content-Type: application/json' \
  -d '{"productId":1,"customerEmail":"learner@example.com","quantity":2}' | jq

# 6. Confirm product stock decreased from 100 to 98
curl -s http://localhost:8081/api/v1/products/1 | jq
```

Optional local SonarQube server:
```bash
docker compose --profile quality up -d sonarqube
# Open http://localhost:9000 (default admin/admin; change immediately)
```

### Option B: Deploy to Local Kubernetes (`kind` + Helm)

```bash
chmod +x scripts/*.sh
./scripts/local-setup.sh
```

What this does:
1. Creates a `kind` cluster named `order-platform` (or uses `minikube`).
2. Builds non-root Docker images for both services.
3. Loads images into `kind`.
4. Runs `helm upgrade --install --atomic --wait` with `helm/order-platform/values-local.yaml`.
5. Executes `scripts/verify.sh` (rollout status, Helm test hook, and end-to-end API smoke test).

### Testing Rollback Locally

```bash
# Check release history
helm history order-platform -n order-platform

# Roll back to previous revision (and re-verify)
./scripts/rollback.sh --namespace order-platform --release order-platform
```

---

## 6. Jenkins 11-Stage Pipeline Overview

The [Jenkinsfile](Jenkinsfile) executes these exact stages:

1. **Checkout** — pulls source, computes immutable image tag `<short-git-sha>-<build-number>`.
2. **Source Validation** — checks required files, `bash -n`, non-root Dockerfiles, `helm lint`, and optional `hadolint`.
3. **Gitleaks Secret Scanning** — scans Git history/repo using `.gitleaks.toml` and archives SARIF report.
4. **Maven Build** — runs `mvn -B clean package -DskipTests -DskipITs`.
5. **Unit and Integration Testing** — runs `mvn -B verify`, publishes JUnit XML results, archives JaCoCo coverage.
6. **SonarQube Code Quality Scanning** — analyzes code and enforces Quality Gate (`waitForQualityGate abortPipeline: true`).
7. **Trivy Security Scanning** — scans filesystem for `HIGH`/`CRITICAL` vulnerabilities & misconfigs.
8. **Docker Image Build** — builds hardened images for both services and scans both images with Trivy.
9. **Docker Image Push to Amazon ECR** — runs only when `DEPLOY_TARGET=aws-eks`; authenticates via IAM Role.
10. **Kubernetes Deployment** — runs `./scripts/deploy.sh` with `--atomic --wait`.
11. **Deployment Verification** — runs `./scripts/verify.sh`; on failure, `post.failure` triggers rollback.

Full Jenkins & SonarQube setup guide: [docs/jenkins-setup.md](docs/jenkins-setup.md).

---

## 7. AWS Deployment & Estimated Cost

For step-by-step ECR, EKS, and least-privilege IAM instructions, see [docs/aws-deployment.md](docs/aws-deployment.md).

| AWS Resource | Free Tier / Learning Estimate (`ap-south-1`) |
| --- | --- |
| Amazon ECR (2 repos, ~1 GB) | ~$0.10/month (500 MB free tier first 12 months) |
| Jenkins EC2 (`t3.small` or `t3.medium`) | ~$15–30/month if left running 24/7 (stop when idle!) |
| EKS Control Plane | **~$73/month** ($0.10/hr) — delete right after lab! |
| EKS Worker Nodes (2 × `t3.small`) | ~$30/month — delete right after lab! |

> **Cost Tip:** Learn Jenkins, Maven, Docker, Gitleaks, Trivy, SonarQube, and Helm **100% locally first**. Spin up EKS only for a 1–2 hour practice session (< $1 total), then delete it immediately.

---

## 8. Repository Structure & File Guide

```text
aws-end-to-end-cicd-pipeline/
├── pom.xml                          # Maven multi-module parent (Java 21, Spring Boot 3.4.3, JaCoCo)
├── services/
│   ├── product-service/             # Catalog & inventory API + unit/IT tests + non-root Dockerfile
│   └── order-service/               # Order API calling product-service + unit/IT tests + Dockerfile
├── docker-compose.yml               # Local stack: Postgres, both services, optional SonarQube
├── Jenkinsfile                      # Complete 11-stage declarative DevSecOps pipeline
├── .gitleaks.toml                   # Secret scanning rules
├── sonar-project.properties         # Multi-module SonarQube config
├── .trivyignore                     # Audited CVE exception template (empty by default)
├── .hadolint.yaml                   # Dockerfile lint policy
├── iam/                             # Least-privilege IAM trust & ECR/EKS role policies
├── k8s/                             # Raw Kubernetes manifests (restricted Pod Security)
├── helm/order-platform/             # Helm v3 chart (local & prod values, HPA, PDB, NetPol, tests)
├── scripts/
│   ├── local-setup.sh               # Spin up kind/minikube, build, load, deploy, verify
│   ├── deploy.sh                    # Atomic Helm deploy for local or AWS EKS
│   ├── verify.sh                    # Rollout check, Helm test, live API smoke tests
│   ├── rollback.sh                  # Safe Helm rollback + automatic post-rollback verification
│   ├── security-scan.sh             # Run Gitleaks & Trivy locally
│   └── cleanup.sh                   # Tear down Helm release, namespace, Compose, optional kind
├── .github/workflows/ci-validate.yml # GitHub Actions PR validation
└── docs/                            # Architecture, Jenkins, AWS, Troubleshooting, Interview Guide
```

---

## 9. Security Validation Commands

```bash
./scripts/security-scan.sh
helm lint helm/order-platform -f helm/order-platform/values-local.yaml
helm template order-platform helm/order-platform -f helm/order-platform/values-prod.yaml > /dev/null
```

---

## 10. Cleanup Instructions

```bash
# Local Kubernetes + Docker Compose cleanup
./scripts/cleanup.sh

# Also delete the local kind cluster
DELETE_CLUSTER=true ./scripts/cleanup.sh
```

---

## 11. Further Learning

- [Architecture Deep Dive](docs/architecture.md)
- [Jenkins & SonarQube Setup](docs/jenkins-setup.md)
- [AWS ECR, EKS & IAM Deployment](docs/aws-deployment.md)
- [Troubleshooting Guide](docs/troubleshooting.md)
- [Interview Questions & Incident Exercises](docs/interview-guide.md)
