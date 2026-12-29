# Exporters Reference

- **Spring Boot Actuator + Micrometer:** Already built into both `product-service` (`:8081/actuator/prometheus`) and `order-service` (`:8082/actuator/prometheus`).
- **Node Exporter:** Included in `observability/docker-compose.yml` (`127.0.0.1:9100/metrics`).
- **Jenkins Metrics (Optional):** Install the Jenkins **Prometheus metrics** plugin to expose `/prometheus`, then uncomment the `jenkins` scrape job in `observability/prometheus/prometheus.yml`.
- **Container Metrics (Optional cAdvisor):** On Linux hosts where cAdvisor is allowed, add `gcr.io/cadvisor/cadvisor:v0.49.1` bound to `127.0.0.1:8085:8080`.
