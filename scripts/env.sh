#!/usr/bin/env bash
set -euo pipefail
DEVFLOW_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEVFLOW_CODE="$DEVFLOW_ROOT/code-oss"
# The outer repository owns the build revision. Source archives have no Git metadata.
if [[ -e "$DEVFLOW_ROOT/.git" ]]; then
  BUILD_SOURCEVERSION=$(git -C "$DEVFLOW_ROOT" rev-parse HEAD)
  export BUILD_SOURCEVERSION
fi
[[ $(node -p process.versions.node) == $(cat "$DEVFLOW_CODE/.nvmrc") ]] || { echo "Use Node $(cat "$DEVFLOW_CODE/.nvmrc")"; exit 1; }
export DEVFLOW_ROOT DEVFLOW_CODE
