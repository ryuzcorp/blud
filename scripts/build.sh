#!/usr/bin/env bash
# Builds bin/blud. Needs Blood 0.0.30 and clang, and Nub and Bless for the frontend, see scripts/js.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/js.sh
mkdir -p bin
blood build blud.main -o bin/blud
