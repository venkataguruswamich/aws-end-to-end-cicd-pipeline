#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="order-platform"
RELEASE="order-platform"
REVISION=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --namespace) NAMESPACE="$2"; shift 2 ;;
    --release) RELEASE="$2"; shift 2 ;;
    --revision) REVISION="$2"; shift 2 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
done

echo "=== Current Helm history for '${RELEASE}' in '${NAMESPACE}' ==="
helm history "${RELEASE}" -n "${NAMESPACE}"

REV_COUNT=$(helm history "${RELEASE}" -n "${NAMESPACE}" --output json | python3 -c "import json,sys; print(len(json.load(sys.stdin)))" 2>/dev/null || echo "0")
if [[ -z "${REVISION}" && "${REV_COUNT}" -lt 2 ]]; then
  echo "INFO: Fewer than 2 revisions exist; skipping automatic rollback."
  exit 0
fi

if [[ -n "${REVISION}" ]]; then
  echo "=== Rolling back '${RELEASE}' to revision ${REVISION} ==="
  helm rollback "${RELEASE}" "${REVISION}" -n "${NAMESPACE}" --wait --timeout 5m
else
  echo "=== Rolling back '${RELEASE}' to previous revision ==="
  helm rollback "${RELEASE}" -n "${NAMESPACE}" --wait --timeout 5m
fi

./scripts/verify.sh --namespace "${NAMESPACE}" --release "${RELEASE}"
echo "=== Rollback completed and verified ==="
