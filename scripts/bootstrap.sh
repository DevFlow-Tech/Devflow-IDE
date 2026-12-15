#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $(uname -sm) == 'Darwin arm64' ]] || { echo 'Apple silicon required'; exit 1; }
[[ ! -e code-oss ]] || { echo 'Use a clean checkout. code-oss already exists.'; exit 1; }
base=$(cat UPSTREAM)
git init -q code-oss
git -C code-oss fetch -q --depth=1 https://github.com/microsoft/vscode.git "$base"
git -C code-oss checkout -q --detach "$base"
git -C code-oss apply --whitespace=nowarn ../devflow.patch
cp assets/Devflow.icns code-oss/resources/darwin/code.icns
cp -R devflow-core code-oss/extensions/
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
while read -r name sha url; do
  echo "Fetching $name"
  curl --proto '=https' --proto-redir '=https' -fsSL --retry 3 "$url" -o "$temp/archive.vsix"
  echo "$sha  $temp/archive.vsix" | shasum -a 256 -c -
  unzip -q "$temp/archive.vsix" 'extension/*' -d "$temp"
  mv "$temp/extension" "code-oss/extensions/devflow-$name"
done < extensions.lock
