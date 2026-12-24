#!/usr/bin/env bash
set -euo pipefail

mkdir -p reports

if command -v gitleaks >/dev/null 2>&1; then
  echo "=== Running Gitleaks secret scan ==="
  gitleaks detect --source . --config .gitleaks.toml --no-banner --redact --report-format json --report-path reports/gitleaks-report.json
else
  echo "WARN: gitleaks not installed. Install from https://github.com/gitleaks/gitleaks"
fi

if command -v trivy >/dev/null 2>&1; then
  echo "=== Running Trivy filesystem scan ==="
  trivy fs --scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed --ignorefile .trivyignore .
else
  echo "WARN: trivy not installed. Install from https://aquasecurity.github.io/trivy"
fi
