#!/usr/bin/env bash

set -euo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/env.sh"

cd "$DEVFLOW_CODE"

if [[ ! -d node_modules ]]; then
  echo "Dependencies are missing. Run ./scripts/install-dependencies.sh first." >&2
  exit 1
fi

npm run watch

