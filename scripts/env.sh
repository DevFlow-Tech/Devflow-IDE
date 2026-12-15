#!/usr/bin/env bash
set -euo pipefail
DEVFLOW_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEVFLOW_CODE="$DEVFLOW_ROOT/code-oss"
[[ -d "$DEVFLOW_CODE/.git" ]] || { echo "Run scripts/bootstrap.sh first"; exit 1; }
[[ $(node -p process.versions.node) == $(cat "$DEVFLOW_CODE/.nvmrc") ]] || { echo "Use Node $(cat "$DEVFLOW_CODE/.nvmrc")"; exit 1; }
export DEVFLOW_ROOT DEVFLOW_CODE
