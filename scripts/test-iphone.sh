#!/bin/bash
# Pick an installed simulator supported by the active Xcode.
set -euo pipefail
cd "$(dirname "$0")/.."
project=(-project Essence.xcodeproj -scheme Essence)
destinations="$(xcodebuild "${project[@]}" -showdestinations)"
device="$(printf '%s\n' "$destinations" | awk -F 'id:|,' '
  /platform:iOS Simulator/ && /name:iPhone/ {
    if (match($0, /id:[[:space:]]*[A-Fa-f0-9-]{36}/)) {
      id = substr($0, RSTART+RLENGTH-36, 36)
      if (!fallback) fallback=id
      if (/name:iPhone 16 Pro,|name:iPhone 16 Pro /) preferred=id
    }
  }
  END { print (preferred ? preferred : fallback) }')"
if [[ -z "$device" ]]; then
  echo "$destinations"
  echo 'Install an iPhone simulator runtime in Xcode settings.' >&2
  exit 1
fi
xcodebuild "${project[@]}" -destination "platform=iOS Simulator,id=$device" \
  -derivedDataPath build -parallel-testing-enabled NO test
app="build/Build/Products/Debug-iphonesimulator/Essence.app"
cmp Essence/Game/index.html "$app/Game/index.html"
plutil -lint "$app/Info.plist" "$app/PrivacyInfo.xcprivacy"
