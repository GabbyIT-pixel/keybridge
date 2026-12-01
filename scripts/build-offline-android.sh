#!/usr/bin/env bash
# Builds "KeyBridge Offline": an Android app with every lesson and video inside,
# so it works the first time it is opened, with no internet at all.
# Runs on GitHub Actions (.github/workflows/android-offline.yml), which has the Android SDK.
# Set SKIP_GRADLE=1 to only prepare the Android project.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build/offline-android"
rm -rf "$OUT" && mkdir -p "$OUT" && cd "$OUT"

npm init -y >/dev/null
npm install --no-audit --no-fund @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7 >/dev/null

# The app itself, with the online-only parts left out
cp -r "$ROOT/src" www
rm -f www/sw.js www/thumb.png
# Android injects its bridge as an inline script, so allow inline scripts in this build only
sed -i "s/script-src 'self'/script-src 'self' 'unsafe-inline'/" www/index.html
grep -q "script-src 'self' 'unsafe-inline'" www/index.html

cat > capacitor.config.json <<'JSON'
{
  "appId": "tech.gabrielmugisha.keybridge",
  "appName": "KeyBridge",
  "webDir": "www",
  "android": { "backgroundColor": "#f6f4ef" }
}
JSON

npx cap add android >/dev/null
npx cap sync android >/dev/null

# KeyBridge icon and start screen instead of the default ones
RES=android/app/src/main/res
rm -rf "$RES/mipmap-anydpi-v26"
cp -r "$ROOT/assets/android/res/." "$RES/"

if [ "${SKIP_GRADLE:-0}" = "1" ]; then echo "Android project ready in $OUT/android"; exit 0; fi
cd android
chmod +x gradlew
./gradlew --no-daemon assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk "$ROOT/KeyBridge-Offline.apk"
echo "Built $ROOT/KeyBridge-Offline.apk"
