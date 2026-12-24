#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${K8S_NAMESPACE:-order-platform}"
RELEASE="${HELM_RELEASE_NAME:-order-platform}"
DELETE_CLUSTER="${DELETE_CLUSTER:-false}"
CLUSTER_NAME="${CLUSTER_NAME:-order-platform}"

if command -v helm >/dev/null 2>&1 && helm status "${RELEASE}" -n "${NAMESPACE}" >/dev/null 2>&1; then
  echo "Uninstalling Helm release '${RELEASE}'..."
  helm uninstall "${RELEASE}" -n "${NAMESPACE}"
fi

if command -v kubectl >/dev/null 2>&1 && kubectl get namespace "${NAMESPACE}" >/dev/null 2>&1; then
  echo "Deleting namespace '${NAMESPACE}'..."
  kubectl delete namespace "${NAMESPACE}" --ignore-not-found
fi

if [[ -f docker-compose.yml ]] && command -v docker >/dev/null 2>&1; then
  docker compose down -v --remove-orphans >/dev/null 2>&1 || true
fi

if [[ "${DELETE_CLUSTER}" == "true" ]] && command -v kind >/dev/null 2>&1; then
  echo "Deleting kind cluster '${CLUSTER_NAME}'..."
  kind delete cluster --name "${CLUSTER_NAME}"
fi

echo "=== Cleanup complete ==="
