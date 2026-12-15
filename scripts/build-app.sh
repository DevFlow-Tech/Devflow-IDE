#!/usr/bin/env bash

set -euo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/env.sh"

BUILT_APP="$DEVFLOW_ROOT/VSCode-darwin-arm64/Devflow IDE.app"
DIST_DIR="$DEVFLOW_ROOT/dist"
DIST_ARCHIVE="$DIST_DIR/Devflow IDE.app.zip"
LSREGISTER="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
TEMP_ARCHIVE=""

unregister_bundle() {
	local bundle="$1"
	"$LSREGISTER" -u "$bundle" >/dev/null 2>&1 || true
}

cleanup_raw_bundle() {
	if [[ -n "$TEMP_ARCHIVE" && -f "$TEMP_ARCHIVE" ]]; then
		rm -f "$TEMP_ARCHIVE"
	fi
	unregister_bundle "$BUILT_APP"
	if [[ -d "$BUILT_APP" ]]; then
		rm -rf "$BUILT_APP"
	fi
}

# The Gulp target has to create a real .app bundle. Never leave that bundle in
# the indexed workspace after the distributable archive has been produced.
trap cleanup_raw_bundle EXIT

cd "$DEVFLOW_CODE"
npm run gulp vscode-darwin-arm64-min
node "$DEVFLOW_ROOT/scripts/check-runtime-boundary.cjs"

if [[ ! -d "$BUILT_APP" ]]; then
	echo "Expected packaged app was not produced: $BUILT_APP" >&2
	exit 1
fi

BUILT_EXTENSIONS="$BUILT_APP/Contents/Resources/app/extensions"
for EXTENSION in \
	devflow-basedpyright \
	devflow-clangd \
	devflow-core \
	devflow-debugpy \
	devflow-material-icon-theme \
	devflow-prettier \
	devflow-python \
	devflow-ruff \
	devflow-svelte; do
	ditto "$DEVFLOW_CODE/extensions/$EXTENSION" "$BUILT_EXTENSIONS/$EXTENSION"
done

# The Devflow extension's integration runner is invoked from the repository by
# test-workflows.cjs. It has no runtime contribution or entry point.
rm -rf "$BUILT_EXTENSIONS/devflow-core/test"

mkdir -p "$DIST_DIR"
codesign --force --deep --sign - "$BUILT_APP"
codesign --verify --deep --strict "$BUILT_APP"

TEMP_ARCHIVE="$(mktemp "$DIST_DIR/.devflow-app.XXXXXX")"
ditto -c -k --sequesterRsrc --keepParent "$BUILT_APP" "$TEMP_ARCHIVE"
unzip -tq "$TEMP_ARCHIVE"
mv -f "$TEMP_ARCHIVE" "$DIST_ARCHIVE"
TEMP_ARCHIVE=""

# Migrate artifacts created by older versions of this script. A directory that
# ends in .app is a launchable application to macOS even when it lives in dist/.
LEGACY_DIST_APP="$DIST_DIR/Devflow IDE.app"
unregister_bundle "$LEGACY_DIST_APP"
if [[ -d "$LEGACY_DIST_APP" ]]; then
	rm -rf "$LEGACY_DIST_APP"
fi

echo "$DIST_ARCHIVE"
