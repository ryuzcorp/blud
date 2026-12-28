#!/usr/bin/env bash
# Packs bin/blud, made by `release.sh`, into dist/ as a release has it.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(bin/blud --version)
case $(uname -m) in
    x86_64) platform=linux-amd64 ;;
    aarch64) platform=linux-arm64 ;;
    *) echo "no release for $(uname -m)" >&2; exit 1 ;;
esac
if ! file bin/blud | grep -q 'statically linked'; then echo "bin/blud is not static" >&2; exit 1; fi

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp bin/blud LICENSE "$stage/"
blood=$(dirname "$(realpath "$(command -v blood)")")
parts=("Blood:$blood/LICENSE" "Blood's own parts:$blood/THIRD-PARTY-NOTICES.md" "Unicode data:$blood/UNICODE-LICENSE.txt"
    "The frontend:js/THIRD-PARTY.txt" "musl:/usr/share/doc/musl-dev/copyright")
# Everything that is in the binary.
for part in "${parts[@]}"; do
    printf '==== %s\n\n' "${part%%:*}"
    cat "${part#*:}"
    echo
done >"$stage/THIRD-PARTY.txt"

mkdir -p dist
name=blud-$version-$platform.tar.gz
tar -C "$stage" -czf "dist/$name" blud LICENSE THIRD-PARTY.txt
(cd dist && sha256sum "$name" >"SHA256SUMS-$platform")
echo "dist/$name"
