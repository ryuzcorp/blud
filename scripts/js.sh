#!/usr/bin/env bash
# Bundles js/ and writes it to pkg/blud/src/theme.blood, because Blood has no way to include a file. Needs Nub (https://nubjs.com) and Bless
# (https://bless.bloodpkgs.org), which runs it all.
set -euo pipefail
cd "$(dirname "$0")/../js"
for tool in nub bless; do
    if ! command -v "$tool" >/dev/null; then echo "js.sh needs $tool" >&2; exit 1; fi
done
if [[ ! -d node_modules || nub.lock -nt node_modules ]]; then
    # Of all packages only esbuild has to run its script, which puts its binary in place.
    nub install --frozen-lockfile --ignore-scripts
    nub rebuild esbuild
    touch node_modules
fi
nub exec tsc --noEmit
nub build.ts
wc -c dist/*
