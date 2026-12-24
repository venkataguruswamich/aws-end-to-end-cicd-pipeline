# Troubleshooting Guide — Project 01

## 1. `docker: permission denied` inside Jenkins
- **Cause:** The `jenkins` OS user is not in the `docker` group.
- **Fix:** `sudo usermod -aG docker jenkins && sudo systemctl restart jenkins`.

## 2. Gitleaks fails on `.env.example` or docs
- **Cause:** Placeholder password or account ID matched a default secret rule.
- **Fix:** Ensure `.gitleaks.toml` allowlist includes only non-secret placeholders. If a real secret was accidentally committed, **rotate it immediately** and rewrite Git history with `git filter-repo`.

## 3. `waitForQualityGate` hangs and times out
- **Cause:** SonarQube webhook cannot reach Jenkins.
- **Fix:** Verify webhook URL `http://<jenkins-host>:8080/sonarqube-webhook/` in SonarQube Administration -> Webhooks and confirm Jenkins port `8080` is reachable from SonarQube.

## 4. Trivy fails Docker build stage with CRITICAL CVE
- **Cause:** Base image package or Maven transitive dependency has a fixable vulnerability.
- **Fix:** Upgrade the affected dependency version in `pom.xml` or bump the `eclipse-temurin` base image tag. Only add a documented, time-bounded exception to `.trivyignore` if no fix exists upstream.

## 5. `ImagePullBackOff` on `kind` cluster
- **Cause:** Image exists in local Docker daemon, not inside `kind` nodes.
- **Fix:** Run `kind load docker-image order-platform/product-service:<tag> --name order-platform` (and same for `order-service`), and ensure `imagePullPolicy: IfNotPresent`.

## 6. Readiness probe fails / `CrashLoopBackOff`
- **Cause:** Wrong DB credentials or `readOnlyRootFilesystem: true` blocking temporary writes.
- **Fix:** Check logs (`kubectl logs -n order-platform deploy/product-service`), events (`kubectl describe pod`), and verify the `/tmp` `emptyDir` volume is mounted.

## 7. `order-service` returns `502 Bad Gateway`
- **Cause:** `product-service` is down, unready, or blocked by `NetworkPolicy`.
- **Fix:** Test `kubectl exec -n order-platform deploy/order-service -- curl -s http://product-service:8081/actuator/health`. Check pod labels match `product-service-netpol`.
