#!/usr/bin/env bash
set -euo pipefail

CLUSTER_NAME="${CLUSTER_NAME:-order-platform}"
NAMESPACE="${K8S_NAMESPACE:-order-platform}"
IMAGE_TAG="${IMAGE_TAG:-local}"

echo "=== Setting up local Kubernetes learning environment (${CLUSTER_NAME}) ==="

for tool in docker kubectl helm; do
  command -v "$tool" >/dev/null 2>&1 || { echo "ERROR: $tool is required but not installed."; exit 1; }
done

if command -v kind >/dev/null 2>&1; then
  if ! kind get clusters | grep -qx "${CLUSTER_NAME}"; then
    echo "Creating kind cluster '${CLUSTER_NAME}'..."
    kind create cluster --name "${CLUSTER_NAME}"
  else
    echo "kind cluster '${CLUSTER_NAME}' already exists."
  fi
  kubectl config use-context "kind-${CLUSTER_NAME}"
elif command -v minikube >/dev/null 2>&1; then
  echo "Starting minikube..."
  minikube start --profile="${CLUSTER_NAME}"
  eval "$(minikube -p "${CLUSTER_NAME}" docker-env)"
else
  echo "ERROR: Install either 'kind' or 'minikube' for local Kubernetes deployment."
  exit 1
fi

echo "Building Docker images locally with tag '${IMAGE_TAG}'..."
docker build -t "order-platform/product-service:${IMAGE_TAG}" -f services/product-service/Dockerfile .
docker build -t "order-platform/order-service:${IMAGE_TAG}"   -f services/order-service/Dockerfile .
docker build -t "order-platform/frontend:${IMAGE_TAG}"        -f frontend/Dockerfile frontend

if command -v kind >/dev/null 2>&1 && kind get clusters | grep -qx "${CLUSTER_NAME}"; then
  echo "Loading images into kind cluster '${CLUSTER_NAME}'..."
  kind load docker-image "order-platform/product-service:${IMAGE_TAG}" --name "${CLUSTER_NAME}"
  kind load docker-image "order-platform/order-service:${IMAGE_TAG}"   --name "${CLUSTER_NAME}"
  kind load docker-image "order-platform/frontend:${IMAGE_TAG}"        --name "${CLUSTER_NAME}"
fi

./scripts/deploy.sh --env local --namespace "${NAMESPACE}" --release order-platform --tag "${IMAGE_TAG}"
./scripts/verify.sh --namespace "${NAMESPACE}" --release order-platform
echo "=== Local setup complete! ==="
