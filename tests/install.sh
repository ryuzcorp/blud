#!/usr/bin/env bash
# Installs what `scripts/package.sh` made.
set -uo pipefail
cd "$(dirname "$0")/.." || exit
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failed=0
check() { # name got want
    if [[ $2 == "$3" ]]; then echo "ok    $1"; else echo "FAIL  $1"; echo "      got:  $2"; echo "      want: $3"; failed=1; fi
}
install() { # version
    BLUD_FILES=$work/files BLUD_VERSION=$1 BLUD_INSTALL_DIR=$work/bin sh scripts/install.sh 2>&1
}

version=$(bin/blud --version)
mkdir "$work/files"
cp dist/blud-"$version"-*.tar.gz "$work/files/"
cat dist/SHA256SUMS-* >"$work/files/SHA256SUMS"
install "v$version" >"$work/log"
check "installs the binary" "$("$work/bin/blud" --version)" "$version"
check "and nothing else" "$(ls -A "$work/bin")" blud
check "the archive has the licenses" "$(tar tzf "$work"/files/*.tar.gz | xargs)" "blud LICENSE THIRD-PARTY.txt"
rm "$work/bin/blud"
sed -i.old 's/^./x/' "$work/files/SHA256SUMS"
check "refuses a wrong checksum" "$(install "$version" | tail -1 | grep -c 'checksum of .* is wrong')" 1
: >"$work/files/SHA256SUMS"
check "refuses a missing checksum" "$(install "$version" | tail -1 | grep -c 'checksum of .* is wrong')" 1
check "refuses a version that is a path" "$(install ../1 | grep -c 'is not a version')" 1
check "and installs nothing then" "$(ls -A "$work/bin")" ""
[[ $failed == 0 ]] || cat "$work/log"
exit $failed
