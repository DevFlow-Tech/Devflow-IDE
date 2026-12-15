#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(cat VERSION)
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
ditto --norsrc -x -k "dist/Devflow IDE.app.zip" "$stage"
rm -rf "$stage/__MACOSX"
app="$stage/Devflow IDE.app"
codesign --verify --strict --deep "$app"
[[ $(lipo -archs "$app/Contents/MacOS/Devflow") == arm64 ]]
cmp assets/Devflow.icns "$app/Contents/Resources/Devflow.icns"
plutil -replace CFBundleShortVersionString -string "$version" "$app/Contents/Info.plist"
plutil -replace CFBundleVersion -string "$version" "$app/Contents/Info.plist"
cp LICENSE "$app/Contents/Resources/app/extensions/devflow-core/LICENSE.txt"
cp LICENSE-Svelte.txt "$app/Contents/Resources/app/extensions/devflow-svelte/LICENSE.txt"
cp LICENSE-Profile.txt "$app/Contents/Resources/app/extensions/ms-vscode.vscode-js-profile-table/LICENSE.txt"
cp THIRD_PARTY.md "$app/Contents/Resources/"
xattr -cr "$app"
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict "$app"
ln -s /Applications "$stage/Applications"
file=Devflow-IDE-mac-arm64.dmg
hdiutil create -ov -fs HFS+ -format UDZO -volname "Devflow IDE $version" -srcfolder "$stage" "dist/$file"
cd dist
hdiutil verify "$file"
shasum -a 256 "$file" > SHA256SUMS
