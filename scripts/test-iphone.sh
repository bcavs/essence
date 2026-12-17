#!/bin/bash
# Pick an installed simulator supported by the active Xcode.
set -euo pipefail
cd "$(dirname "$0")/.."
project=(-project Essence.xcodeproj -scheme Essence)
destinations="$(xcodebuild "${project[@]}" -showdestinations)"
device="$(printf '%s\n' "$destinations" | awk -F ',' '
  /platform: *iOS Simulator/ && /name: *iPhone/ {
    for (i=1; i<=NF; i++) {
      if ($i !~ /^ *id:/) continue
      sub(/^ *id: */, "", $i)
      if (length($i) != 36) continue
      if (!fallback) fallback=$i
      if ($0 ~ /name: *iPhone (16|17) Pro *}/) preferred=$i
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
