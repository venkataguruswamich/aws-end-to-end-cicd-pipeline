# Shopty Observability Stack (Prometheus + Grafana + Alertmanager)

All monitoring ports bind to **`127.0.0.1` only** so metrics and dashboards are never exposed publicly by default.

## Quick Start (Local)

```bash
# 1. Start the Shopty application stack (creates platform-net)
docker compose up -d

# 2. Start Prometheus, Alertmanager, Node Exporter, and Grafana
docker compose -f observability/docker-compose.yml up -d
```

| Service | Local URL | Default Credentials |
| --- | --- | --- |
| **Grafana** | `http://127.0.0.1:3001` | `admin` / `change_me_local_only` (override via `GRAFANA_ADMIN_PASSWORD`) |
| **Prometheus** | `http://127.0.0.1:9090` | None (loopback only) |
| **Alertmanager** | `http://127.0.0.1:9093` | None (loopback only) |
| **Node Exporter** | `http://127.0.0.1:9100/metrics` | None (loopback only) |

## Provisioned Dashboards (Folder: `Shopty`)
1. **Application Overview** — availability (`up`), request rate, 4xx/5xx rates, p95 latency, JVM heap memory, CPU usage, GC pause rate.
2. **Infrastructure Overview** — host CPU %, memory %, disk availability %, Node Exporter uptime.
3. **CI/CD Overview** — Jenkins build status/duration (activates automatically after enabling the Jenkins Prometheus Metrics plugin).

## Cloud Observability Integration Notes
- **AWS:** Amazon Managed Service for Prometheus (AMP) + Amazon Managed Grafana (AMG) or `kube-prometheus-stack` Helm chart.
- **Azure:** Azure Monitor managed service for Prometheus + Azure Managed Grafana.
- **GCP:** Google Cloud Managed Service for Prometheus (GMP) + Cloud Monitoring dashboards.

## Cleanup
```bash
docker compose -f observability/docker-compose.yml down
```
