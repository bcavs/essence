# Essence for iPhone

<img src="Essence/Assets.xcassets/AppIcon.appiconset/AppIcon.png" alt="A crystal drop suspended in a brass dial" width="108">

A one-finger alchemy workshop. Draw Weight out of a stone and watch it lift off the table. Store it in a glass tank, then pour it into a feather. Each of the 15 objects keeps its own history, even when you put it back in the drawer.

## Run on your iPhone

1. On a Mac, open **Essence.xcodeproj** in Xcode 16 or later. Use an Xcode version that supports the iOS release on your iPhone. The app targets iOS 16 and later.
2. In Xcode settings, add your Apple Account. Select the **Essence** target, then **Signing & Capabilities**. Leave automatic signing on and choose your team. A Personal Team works for testing on your own phone. If the identifier is already taken, replace `com.cavenagh.essence` with a unique one.
3. Connect your iPhone, trust the Mac and enable Developer Mode if prompted under **Settings → Privacy & Security**. Select the phone as the run destination for **Essence** and press **⌘R**.

For the simulator, choose an iPhone simulator and press **⌘R**. The project includes the offline build, so Xcode can run it without installing Node or downloading packages. Haptics need a physical device. TestFlight and App Store distribution require a paid Apple Developer Program membership and separate signing.

## Personal TestFlight builds

Push to `main` to start **Personal TestFlight** in Xcode Cloud. It archives the **Essence** scheme, assigns a build number and sends successful builds to the **Personal Testing** group for **Essence: Alchemy Workshop**. Follow the build in **App Store Connect → Xcode Cloud**.

## Playing version 0.3

- Tap an object to bring it to the dial. Drag an essence to another object or an empty tank. A direct pull moves up to 35 units. Circle the dial first to draw more, up to 100.
- Tap a filled tank, then an object to pour. Each tank holds one essence. Excess stays at the source.
- Swipe up on **Inventory** to inspect, stow or swap individual copies. The bars show the two native properties. Dots mark extra infusions.
- Open **Journal** for discoveries and the guide. Restocking resets objects and tanks and keeps discoveries.

## How the app works

SwiftUI hosts the original Three.js workbench in a WKWebView. Its textures, fonts, scripts and sounds run locally. WebGL 2 draws the scene, with an illustrated fallback if hardware graphics are unavailable. The app accepts only its bundled page. It has no server, sign-in, analytics or network dependency.

The game sends a snapshot to Swift after each completed action. The app writes it atomically to Application Support and restores it at launch. The iPhone app and the Safari version have separate saves. Deleting the app can remove local progress.

## Development

- `Essence/` contains the Swift app, asset catalog, privacy manifest and packaged offline game.
- `web/` contains the editable game. To update it, install Node 22 or later, run `npm ci` and then `npm run verify`. Commit the refreshed `Essence/Game/` files alongside your changes.
- `npm test` checks transfers, persistence, gameplay, 3D geometry and the offline document.
- `scripts/build-simulator.sh` runs an unsigned Xcode simulator build on macOS and checks the embedded resources.
- Run `scripts/test-iphone.sh` or press **⌘U** in Xcode with a simulator selected. The UI test checks a real tap transfer, app relaunch, restored save and inventory swap in an isolated simulator session.
- Third-party notices for Three.js, Cinzel and EB Garamond are in `Essence/Game/Notices/`.
