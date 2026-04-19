#!/usr/bin/env bash
# Release APK — output: build/app/outputs/flutter-apk/app-release.apk
#
# Emulator (backend on same PC): default API in app is http://10.0.2.2:5001/api — just run:
#   ./build_apk.sh
#
# Real phone (same Wi‑Fi as PC; backend on PC port 5001): set your computer's LAN IP, e.g.
#   export API_BASE_URL=http://192.168.1.50:5001/api
#   ./build_apk.sh
set -euo pipefail
cd "$(dirname "$0")"
if [[ -n "${API_BASE_URL:-}" ]]; then
  flutter build apk --release --dart-define="API_BASE_URL=${API_BASE_URL}"
else
  flutter build apk --release
fi
echo ""
echo "APK ready:"
echo "  $(pwd)/build/app/outputs/flutter-apk/app-release.apk"
