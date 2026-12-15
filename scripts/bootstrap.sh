#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $(uname -sm) == 'Darwin arm64' ]] || { echo 'Apple silicon required'; exit 1; }
# Editor and Devflow sources are tracked. Only fetch the pinned language tools.
[[ -f code-oss/extensions/devflow-core/package.json && -f code-oss/src/main.ts ]] || {
  echo 'Incomplete Devflow source tree' >&2
  exit 1
}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
while read -r name sha url; do
  dest="code-oss/extensions/devflow-$name"
  if [[ -e "$dest" ]]; then
    echo "Found $dest. Use a fresh clone to reinstall all locked extensions." >&2
    exit 1
  fi
  echo "Fetching $name"
  curl --proto '=https' --proto-redir '=https' -fsSL --retry 3 "$url" -o "$temp/archive.vsix"
  echo "$sha  $temp/archive.vsix" | shasum -a 256 -c -
  unzip -q "$temp/archive.vsix" 'extension/*' -d "$temp"
  mv "$temp/extension" "$temp/devflow-$name"
done < extensions.lock
# Install only after all downloads have passed their checksums.
for extension in "$temp"/devflow-*; do
  mv "$extension" code-oss/extensions/
done
