#!/usr/bin/env bash
set -euo pipefail

ENV_NAME="local"
NAMESPACE="order-platform"
RELEASE="order-platform"
IMAGE_TAG="local"
REGISTRY=""
CHART_PATH="./helm/order-platform"

usage() {
  cat <<EOF
Usage: $0 [options]
  --env <local|aws>       Target environment (default: local)
  --namespace <name>      Kubernetes namespace (default: order-platform)
  --release <name>        Helm release name (default: order-platform)
  --tag <image-tag>       Immutable container image tag (default: local)
  --registry <ecr-uri>    Container registry URI (required for --env aws)
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env) ENV_NAME="$2"; shift 2 ;;
    --namespace) NAMESPACE="$2"; shift 2 ;;
    --release) RELEASE="$2"; shift 2 ;;
    --tag) IMAGE_TAG="$2"; shift 2 ;;
    --registry) REGISTRY="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1"; usage; exit 1 ;;
  esac
done

VALUES_FILE="${CHART_PATH}/values-local.yaml"
if [[ "${ENV_NAME}" == "aws" ]]; then
  VALUES_FILE="${CHART_PATH}/values-prod.yaml"
  if [[ -z "${REGISTRY}" ]]; then
    echo "ERROR: --registry is required when --env aws"
    exit 1
  fi
fi

echo "=== Ensuring namespace '${NAMESPACE}' exists ==="
kubectl get namespace "${NAMESPACE}" >/dev/null 2>&1 || kubectl create namespace "${NAMESPACE}"
kubectl label namespace "${NAMESPACE}" pod-security.kubernetes.io/enforce=restricted pod-security.kubernetes.io/warn=restricted --overwrite >/dev/null

echo "=== Linting Helm chart ==="
helm lint "${CHART_PATH}" -f "${VALUES_FILE}"

HELM_ARGS=(
  upgrade --install "${RELEASE}" "${CHART_PATH}"
  --namespace "${NAMESPACE}"
  -f "${VALUES_FILE}"
  --set "productService.image.tag=${IMAGE_TAG}"
  --set "orderService.image.tag=${IMAGE_TAG}"
  --set "frontend.image.tag=${IMAGE_TAG}"
  --atomic
  --wait
  --timeout 5m
)

if [[ -n "${REGISTRY}" ]]; then
  HELM_ARGS+=(--set "global.imageRegistry=${REGISTRY}")
fi

echo "=== Deploying release '${RELEASE}' (env=${ENV_NAME}, tag=${IMAGE_TAG}) ==="
helm "${HELM_ARGS[@]}"
helm status "${RELEASE}" -n "${NAMESPACE}"
