#!/usr/bin/env bash
# release.sh [--target TRIPLE]: builds bin/blud for use instead of for work on it, optimized as a whole. Needs lld of clang's version, which
# on Linux has to be Blood's: 23. pkg/blud/src/theme.blood has to be there, see scripts/js.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
target=()
if [[ ${1:-} == --target ]]; then target=(--target "$2"); fi
[[ -e pkg/blud/src/theme.blood ]] || { echo "release.sh needs the output of js.sh" >&2; exit 1; }
if [[ $(uname -s) == Linux ]]; then
    # Without its linker Blood leaves out the optimization of the whole, and says nothing.
    for tool in clang ld.lld; do
        if ! "$tool" --version 2>/dev/null | grep -qE '(version|LLD) 23\.'; then echo "release.sh needs $tool 23" >&2; exit 1; fi
    done
fi
# For another target than its own, clang may not find what it takes from GCC.
[[ ${#target[@]} -eq 0 ]] || export CCC_OVERRIDE_OPTIONS="# ^--gcc-install-dir=$(dirname "$(gcc -print-libgcc-file-name)")"
mkdir -p bin
rm -f bin/blud
blood pkg fetch
blood build blud.main --lto thin -o bin/blud ${target[@]+"${target[@]}"}
