# Architecture Deep Dive — Order Platform CI/CD

## Service-to-Service Communication

1. A client sends `POST /api/v1/orders` with `{ productId, customerEmail, quantity }` to **order-service** (`:8082`).
2. **order-service** calls **product-service** (`:8081`) via Spring `RestClient` (`POST /api/v1/products/{id}/reserve`) with explicit connect (`2000ms`) and read (`3000ms`) timeouts.
3. **product-service** checks stock quantity atomically in a database transaction, decrements inventory, and returns the reserved product (SKU + unit price).
4. **order-service** calculates `totalAmount = price × quantity`, persists the `CONFIRMED` order, and returns `201 Created`.
5. If `product-service` is unreachable or returns `409 Conflict` (insufficient stock), `order-service` returns `502 Bad Gateway` with a structured JSON error payload.

## Security Architecture

- **Shift-left scanning:** Gitleaks catches secrets before compilation; Trivy blocks fixable `HIGH`/`CRITICAL` OS & Maven CVEs before image push.
- **Container hardening:**
  - Multi-stage builds keep Maven & JDK out of runtime images.
  - Containers run as non-root UID/GID `10001:10001`.
  - Kubernetes enforces `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile: RuntimeDefault`, and `automountServiceAccountToken: false`.
  - Only `/tmp` is mounted as a writable `emptyDir`.
- **Network isolation:** `NetworkPolicy` allows ingress to `product-service` only from `order-service`, `ingress-nginx`, and `monitoring` namespaces.
- **Least-privilege IAM:** `iam/jenkins-ecr-eks-role-policy.json` restricts ECR push/pull strictly to the two `order-platform/*` repositories and `eks:DescribeCluster` strictly to `order-platform-eks`.

## Deployment & Rollback Design

- Every image uses an immutable tag (`<git-sha>-<build-number>`), never floating `:latest`.
- Helm deploys with `--atomic --wait --timeout 5m`, so failed readiness probes automatically revert the Kubernetes state.
- `scripts/verify.sh` verifies rollout status, runs the Helm test hook pod, and performs real HTTP smoke tests including an inter-service order creation.
