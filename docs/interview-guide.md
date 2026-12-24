# Interview Questions & Incident Exercises — Project 01

## Top Interview Questions & Answers

1. **Why use immutable image tags (`<git-sha>-<build-number>`) instead of `:latest`?**
   - `:latest` is mutable — Kubernetes cannot reliably detect changes or roll back to an exact prior build. Immutable tags guarantee auditability (every pod maps to a Git commit) and deterministic rollbacks.

2. **How did you avoid hardcoding AWS credentials in Jenkins?**
   - By attaching an IAM Instance Profile (`jenkins-order-platform-profile`) to the Jenkins EC2 instance with least-privilege permissions scoped strictly to the two ECR repositories and `order-platform-eks`. AWS SDK/CLI retrieves short-lived STS tokens automatically.

3. **Why run Trivy on BOTH the filesystem (`trivy fs`) and the built image (`trivy image`)?**
   - `trivy fs` catches vulnerable Maven dependencies and IaC/YAML misconfigurations early, while `trivy image` catches OS-level vulnerabilities inside the final Alpine/Temurin container image.

4. **What does Helm `--atomic --wait` do?**
   - `--wait` blocks until pods pass readiness probes; `--atomic` automatically rolls back the release to the previous healthy state if the install or upgrade fails or times out.

5. **Why set `readOnlyRootFilesystem: true` and `runAsNonRoot: true` in Kubernetes?**
   - Limits blast radius if an attacker exploits the app: they cannot write malicious binaries, install packages, or escalate to root inside the container. Spring Boot/Tomcat only needs writable `/tmp` (mounted via `emptyDir`).

6. **How do `startupProbe`, `readinessProbe`, and `livenessProbe` differ?**
   - `startupProbe` protects slow-starting JVM apps from premature restarts; `readinessProbe` decides whether traffic is routed to the pod; `livenessProbe` restarts a deadlocked container.

7. **What is the difference between Maven Surefire and Failsafe plugins?**
   - Surefire runs unit tests (`*Test.java`) during the `test` phase; Failsafe runs integration tests (`*IT.java`) during `integration-test`/`verify` phases and ensures cleanup happens even on failure.

8. **How does `NetworkPolicy` improve microservices security?**
   - Kubernetes allows all pod-to-pod traffic by default. Our `NetworkPolicy` enforces zero-trust ingress so `product-service` accepts requests only from `order-service`, `ingress-nginx`, and `monitoring`.

## Real-World Troubleshooting Exercises

1. **Scenario:** The pipeline turns red at the `Trivy Security Scanning` stage after a new Spring Boot CVE drops. Walk through triage, remediation, and verifying the fix without weakening security gates.
2. **Scenario:** `helm upgrade` times out in production and rolls back. What commands do you run to inspect failed pod events, previous image logs, and compare Helm revisions?
3. **Scenario:** Developers complain Gitleaks is blocking a PR because of a leaked test key. What is the difference between allowlisting a fake placeholder and rotating a real leaked secret?
4. **Scenario:** `order-service` pods are `Running` (1/1) but orders return `502`. Diagnose DNS resolution, Service selectors, `NetworkPolicy`, and downstream timeouts.
5. **Scenario:** Your AWS bill spikes after practicing on EKS. Write a checklist of resources (EKS control plane, nodegroups, LoadBalancers, EBS volumes, NAT gateways) to audit and delete.
