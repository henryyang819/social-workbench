#!/bin/bash
# 在 Firebase 官方模擬器上測權限規則，以及用三種身分走真的 Firestore 讀寫。需要 node、java、python 的 playwright。
# 工具裝在儲存庫外的資料夾（預設 ~/.cache/sp-emulator，可用 SP_EMU 指定）。用 demo- 專案，碰不到正式資料
set -e
D="$(cd "$(dirname "$0")/.." && pwd)"; E="${SP_EMU:-$HOME/.cache/sp-emulator}"; mkdir -p "$E"; cd "$E"
[ -d node_modules/firebase-tools ] || { npm init -y >/dev/null; npm i --no-audit --no-fund firebase@12.15.0 firebase-tools@14 @firebase/rules-unit-testing; }
cp "$D/firestore.rules" firestore.rules
echo '{"firestore":{"rules":"firestore.rules"},"emulators":{"firestore":{"port":8080,"host":"127.0.0.1"},"auth":{"port":9099,"host":"127.0.0.1"},"ui":{"enabled":false},"hub":{"port":4400},"logging":{"port":4500}}}' > firebase.json
export NODE_PATH="$E/node_modules" SP_EMU="$E"
RUN="node '$D/tests/test_rules.cjs'"; [ -f "$D/tests/test_fire.py" ] && RUN="$RUN && python3 '$D/tests/test_fire.py'"
npx firebase emulators:exec --project demo-sp --only firestore,auth "${1:-$RUN}"
