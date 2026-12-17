#!/usr/bin/env bash
set -euo pipefail
mkdir -p dist/server dist/.openai
echo '{"d1":"DB"}' > dist/.openai/hosting.json
cp -r drizzle dist/.openai/
node scripts/embed.mjs
