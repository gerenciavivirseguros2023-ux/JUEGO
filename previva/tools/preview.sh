#!/usr/bin/env bash
# Desde una sesión con Firebase CLI y acceso a previva-neg.
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npm test
npm run build
firebase hosting:channel:deploy previva-arte-24 --expires 7d --project previva-neg --config firebase.json
