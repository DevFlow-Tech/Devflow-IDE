#!/usr/bin/env bash

set -euo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/env.sh"

cd "$DEVFLOW_CODE"

if [[ ! -d out ]]; then
  echo "Compiled output is missing. Run ./scripts/watch.sh first." >&2
	exit 1
fi

DEV_APP="$DEVFLOW_CODE/.build/electron/Devflow IDE.app"
LSREGISTER="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
cleanup_registration() {
	if [[ -d "$DEV_APP" ]]; then
		"$LSREGISTER" -u "$DEV_APP" >/dev/null 2>&1 || true
	fi
}
trap cleanup_registration EXIT

./scripts/code.sh "$@"
