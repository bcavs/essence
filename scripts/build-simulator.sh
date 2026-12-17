#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

xcodebuild -project Essence.xcodeproj -scheme Essence \
  -destination 'generic/platform=iOS Simulator' \
  -configuration Debug -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO build
app="build/Build/Products/Debug-iphonesimulator/Essence.app"
test -x "$app/Essence"
cmp Essence/Game/index.html "$app/Game/index.html"
plutil -lint "$app/Info.plist" "$app/PrivacyInfo.xcprivacy"
