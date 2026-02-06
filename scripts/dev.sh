#!/usr/bin/env bash
set -euo pipefail
( cd apps/server-go && go run ./cmd/server ) &
sleep 1
cd packages/ui
npm install
npm run dev
