# Multi-Cloud Deployment Guide — Shopty (Order Platform)

The unified [Jenkinsfile](../Jenkinsfile) supports **5 deployment targets** via the `DEPLOY_PLATFORM` parameter, plus `.env.example` documents variables for **Oracle Cloud (OCI)** and **Cloudflare**.

## 1. Local Floci + Docker Compose (`local-floci-compose`)

Floci emulates AWS ECR locally at `http://localhost:4566`.

- **When Jenkins runs on the host:** keep `FLOCI_ENDPOINT_URL=http://localhost:4566`.
- **When Jenkins runs inside a Docker container:** set `FLOCI_ENDPOINT_URL=http://host.docker.internal:4566` (or the Docker bridge IP) so Jenkins can reach Floci on the host.
- Pipeline creates ECR repos in Floci, builds/scans images, pushes tags, runs `docker compose up -d`, and verifies `/healthz` (`:3000`), `/actuator/health/readiness` (`:8081` & `:8082`).

## 2. Local Floci + Local Kubernetes (`local-floci-kubernetes`)

- Uses Floci for ECR repository checks and loads built images directly into your `kind` cluster (`order-platform`), then runs `./scripts/deploy.sh --env local` with `helm/order-platform/values-local.yaml`.

## 3. AWS (`aws`) — ECR + EKS + ALB

**Required Jenkins parameters:** `AWS_REGION`, `EKS_CLUSTER_NAME`, `K8S_NAMESPACE` (optional `AWS_ECR_REGISTRY`; auto-detected via STS).

**Required AWS setup:**
1. Attach least-privilege IAM Role / IRSA (see `iam/`) to the Jenkins agent.
2. Pre-create EKS cluster with AWS Load Balancer Controller.
3. Update `helm/order-platform/values-prod.yaml`:
   - `global.imageRegistry`: `<account>.dkr.ecr.<region>.amazonaws.com`
   - `ingress.className`: `alb`
   - `ingress.hosts[0].host`: your Route 53 domain

## 4. Azure (`azure`) — ACR + AKS

**Required Jenkins parameters:** `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `AZURE_ACR_NAME`, `AKS_CLUSTER_NAME`, `K8S_NAMESPACE`.

```bash
az group create -n rg-shopty -l centralindia
az acr create -g rg-shopty -n <acr-name> --sku Basic
az aks create -g rg-shopty -n aks-shopty --node-count 2 --attach-acr <acr-name> --generate-ssh-keys
```

Update `helm/order-platform/values-prod.yaml`:
- `global.imageRegistry`: `<acr-name>.azurecr.io`
- `ingress.className`: `nginx` (or `azure-application-gateway`)
- Replace AWS IRSA annotation with `azure.workload.identity/client-id`.

## 5. GCP (`gcp`) — Artifact Registry + GKE

**Required Jenkins parameters:** `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_ARTIFACT_REPOSITORY`, `GKE_CLUSTER_NAME`, `K8S_NAMESPACE`.

```bash
gcloud artifacts repositories create order-platform \
  --repository-format=docker --location=asia-south1 --project=<project-id>
gcloud container clusters create gke-shopty --region=asia-south1 --num-nodes=2
```

Update `helm/order-platform/values-prod.yaml`:
- `global.imageRegistry`: `asia-south1-docker.pkg.dev/<project-id>/order-platform`
- `ingress.className`: `gce` or `nginx`.

## 6. Oracle Cloud (OCI) & Cloudflare Notes

See sections 6 and 7 in [`.env.example`](../.env.example):
- **OCI:** Use `hyd.ocir.io/<tenancy-namespace>/order-platform` with OKE and OCI Autonomous/PostgreSQL via Kubernetes Secrets.
- **Cloudflare:** Put Cloudflare DNS / WAF / Zero Trust Tunnel in front of your ALB / AKS / GKE Ingress hostname (`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_DOMAIN`). Always store `CLOUDFLARE_API_TOKEN` in a secret store.
