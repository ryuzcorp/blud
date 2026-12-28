#!/usr/bin/env bash
# Checks, lints and tests. Needs what scripts/build.sh needs.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/js.sh
blood pkg fetch
blood check
# A warning fails, advice does not.
blood lint
blood test
