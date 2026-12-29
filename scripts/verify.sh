#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="order-platform"
RELEASE="order-platform"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --namespace) NAMESPACE="$2"; shift 2 ;;
    --release) RELEASE="$2"; shift 2 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
done

echo "=== Checking deployment rollout status in '${NAMESPACE}' ==="
kubectl rollout status deployment/product-service -n "${NAMESPACE}" --timeout=180s
kubectl rollout status deployment/order-service   -n "${NAMESPACE}" --timeout=180s
kubectl rollout status deployment/frontend        -n "${NAMESPACE}" --timeout=180s

echo "=== Checking pod readiness ==="
kubectl get pods -n "${NAMESPACE}" -o wide

echo "=== Running Helm test hook ==="
helm test "${RELEASE}" -n "${NAMESPACE}" --logs

echo "=== Running end-to-end API & UI smoke test via temporary port-forward ==="
PF_PID_PROD=""
PF_PID_ORD=""
PF_PID_FE=""
cleanup() {
  [[ -n "${PF_PID_PROD}" ]] && kill "${PF_PID_PROD}" >/dev/null 2>&1 || true
  [[ -n "${PF_PID_ORD}" ]] && kill "${PF_PID_ORD}" >/dev/null 2>&1 || true
  [[ -n "${PF_PID_FE}" ]] && kill "${PF_PID_FE}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

kubectl port-forward -n "${NAMESPACE}" svc/product-service 18081:8081 >/dev/null 2>&1 &
PF_PID_PROD=$!
kubectl port-forward -n "${NAMESPACE}" svc/order-service 18082:8082 >/dev/null 2>&1 &
PF_PID_ORD=$!
kubectl port-forward -n "${NAMESPACE}" svc/frontend 18080:8080 >/dev/null 2>&1 &
PF_PID_FE=$!
sleep 3

curl -fsS http://127.0.0.1:18080/healthz | grep -q 'ok'
curl -fsS http://127.0.0.1:18081/actuator/health/readiness | grep -q '"UP"'
curl -fsS http://127.0.0.1:18082/actuator/health/readiness | grep -q '"UP"'
curl -fsS http://127.0.0.1:18081/api/v1/products | grep -q 'SKU-1001'

echo "Creating smoke-test order through order-service -> product-service..."
curl -fsS -X POST http://127.0.0.1:18082/api/v1/orders \
  -H 'Content-Type: application/json' \
  -d '{"productId":1,"customerEmail":"smoke@example.com","quantity":1}' | grep -q '"CONFIRMED"'

echo "=== Verification PASSED ==="
