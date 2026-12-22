#!/bin/sh
# The status board is developed in MyStTheme (modules/status-board). This copies it here,
# together with the small core files it uses and its tests.
# Usage: sh tools/sync-from-mst.sh ../MyStTheme
set -e
SRC=${1:-../MyStTheme}
cd "$(dirname "$0")/.."
[ -f "$SRC/modules/status-board/index.js" ] || { echo "MyStTheme not found at $SRC"; exit 1; }
rm -rf modules/status-board
cp -r "$SRC/modules/status-board" modules/status-board
# MyStTheme puts the device on <html>; here it only comes with ctx
sed -i "s/document.documentElement.classList.contains('mst-device-phone')/s.ctx.device.kind === 'phone'/" modules/status-board/index.js
for f in chat-save context log observer patch; do cp "$SRC/core/$f.js" core/$f.js; done
sed -i "s/\[MyStTheme\]/[MyStStatus]/" core/log.js
for f in status1 status2 status3; do sed "s/MyStTheme/MyStStatus/g; s/, 'dream-theme': name === 'phone'//; s#design/refs/41-pixel-city-dusk.webp#modules/status-board/img/y2k-city.webp#; s/'design', 'refs', '41-pixel-city-dusk.webp'/'modules', 'status-board', 'img', 'y2k-city.webp'/" "$SRC/tests/$f.cjs" > tests/$f.cjs; done
cp "$SRC/tests/fake-ai.cjs" "$SRC/tests/device.cjs" tests/
echo done
