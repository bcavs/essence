#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
project=(-project Essence.xcodeproj -scheme Essence)
# CoreSimulator can still be discovering runtimes on a new hosted Mac.
find_device() {
  xcrun simctl list devices available -j | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
for runtime in sorted(devices, reverse=True):
    phones = [d for d in devices[runtime] if d["name"].startswith("iPhone")]
    if phones and ".iOS-" in runtime:
        preferred = next((d for d in phones if d["name"] in ("iPhone 16 Pro", "iPhone 17 Pro")), phones[0])
        print(preferred["udid"])
        break'
}
device="$(find_device)"
if [[ -z "$device" && "${GITHUB_ACTIONS:-}" == true ]]; then
  for delay in 5 10 20; do
    sleep "$delay"
    device="$(find_device)"
    [[ -n "$device" ]] && break
  done
  if [[ -z "$device" ]]; then
    runtime="$(xcrun simctl list runtimes available -j | python3 -c '
import json, sys
ios = [r["identifier"] for r in json.load(sys.stdin)["runtimes"] if ".iOS-" in r["identifier"]]
print(sorted(ios)[-1] if ios else "")')"
    if [[ -n "$runtime" ]]; then
      device="$(xcrun simctl create EssenceTest com.apple.CoreSimulator.SimDeviceType.iPhone-16-Pro "$runtime")"
      trap 'xcrun simctl delete "$device" || true' EXIT
    fi
  fi
fi
if [[ -z "$device" ]]; then
  xcrun simctl list runtimes
  echo 'Install an iPhone simulator runtime in Xcode settings.' >&2
  exit 1
fi
xcodebuild "${project[@]}" -destination "platform=iOS Simulator,id=$device" \
  -destination-timeout 120 -derivedDataPath build -parallel-testing-enabled NO test
app="build/Build/Products/Debug-iphonesimulator/Essence.app"
cmp Essence/Game/index.html "$app/Game/index.html"
plutil -lint "$app/Info.plist" "$app/PrivacyInfo.xcprivacy"
