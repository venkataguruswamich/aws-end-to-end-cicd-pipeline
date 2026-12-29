# Architecture Deep Dive — Shopty (Order Platform)

This document reflects the **actual implemented** runtime, CI/CD, and observability architecture.

## Editable Architecture Diagram

See [architecture.mmd](architecture.mmd) (also rendered below):

```mermaid
flowchart TB
    subgraph CICD["Unified Multi-Cloud DevSecOps CI/CD Flow"]
        DEV["Developer"] --> GH["GitHub Repository"]
        GH --> J["Unified Jenkinsfile\n(DEPLOY_PLATFORM)"]
        J --> S1["Common Stages:\nValidate → Gitleaks → Semgrep\nMaven/Vite → Tests & JaCoCo\nSonarQube → Trivy FS & Image"]
        S1 --> SW{"DEPLOY_PLATFORM"}
        SW -->|"local-floci-compose"| FLOCI["Local Floci ECR (:4566)\n→ Docker Compose"]
        SW -->|"local-floci-kubernetes"| FLK8S["Local Floci ECR + kind\n→ Helm (values-local.yaml)"]
        SW -->|"aws"| AWS["Amazon ECR\n→ Amazon EKS (Helm)"]
        SW -->|"azure"| AZ["Azure ACR\n→ Azure AKS (Helm)"]
        SW -->|"gcp"| GCP["Google Artifact Registry\n→ GKE (Helm)"]
    end

    subgraph RUNTIME["Deployed Shopty Application"]
        USR["User / Browser"] --> FE["frontend\nReact + Vite + Nginx\n(:3000 → :8080, UID 10001)"]
        FE -->|"/api/v1/products"| PS["product-service\nSpring Boot 3.5.16 (:8081)"]
        FE -->|"/api/v1/orders"| OS["order-service\nSpring Boot 3.5.16 (:8082)"]
        OS -->|"POST /reserve"| PS
        PS --> DB[("PostgreSQL 16 (:5432)")]
        OS --> DB
    end

    subgraph OBS["Observability & Alerting Stack (127.0.0.1 only)"]
        NE["Node Exporter (:9100)"]
        PROM["Prometheus (:9090)\nScrape every 15s"]
        AM["Alertmanager (:9093)\nPlaceholder Webhook"]
        GRAF["Grafana (:3001)\nApp / Infra / CI-CD Dashboards"]

        PS -.->|"/actuator/prometheus"| PROM
        OS -.->|"/actuator/prometheus"| PROM
        NE -.->|"/metrics"| PROM
        PROM --> GRAF
        PROM --> AM
    end

    FLOCI --> RUNTIME
    FLK8S --> RUNTIME
    AWS --> RUNTIME
    AZ --> RUNTIME
    GCP --> RUNTIME
```

## Notes on Implemented vs Optional Components
- **Implemented & Active:** `frontend`, `product-service`, `order-service`, `postgres`, unified `Jenkinsfile`, `Prometheus`, `Alertmanager`, `Node Exporter`, `Grafana` (with 3 provisioned dashboards).
- **Optional (requires enabling):** Jenkins Prometheus Metrics plugin scrape target (commented out in `observability/prometheus/prometheus.yml`) and cAdvisor (documented in `observability/exporters/README.md`).
