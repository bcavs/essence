# Essence 0.5 for iPhone

Explore a harborside apothecary, draw magical properties out of ordinary objects and sell charms to four regulars. The 3D shop, workbench, garden and cellar share one save on the device.

<img src="docs/shop-floor.jpg" width="610" alt="Walking toward the shop counter with the garden arch and cellar stairs on the right">

## Explore the Old Apothecary

- **Walk** with the left thumbstick. Drag the view with a second finger to turn or look up and down. On a keyboard, use WASD, drag to look, turn with the left and right arrow keys, and press F to interact.
- **Visit a station** by facing it at close range and tapping the action button. The map in the upper right (M) takes you straight to any room. The doorway button leaves the workbench.
- **In the garden**, go through the arch to the right of the counter. Plant a bed, water it, and harvest after 12 seconds. Watered herbs keep growing while you’re away.
- **In the cellar**, use the copper still with one sprig each of mint and lavender to collect 35 Fragrance. Use the ice chest to collect 35 Cold. Both draw from existing flower or ice reserves, starting with stored copies. They need room for the full dose in an empty or compatible tank. If a dose won't fit, you keep your herbs and reserves.

<img src="docs/front-counter.jpg" width="215" alt="Mara explains her order at the harbor window"> <img src="docs/workbench.png" width="215" alt="The workbench and essence tanks">

## Your first sale

Approach the counter and tap **Talk to Mara** to meet Mara, the ferry keeper. Her **Night crossing** order needs a piece of ice with at least 35 Light and 35 Cold. Leave the counter and go to the workbench on the left. On a fresh bench, tap **Candle → Light → Ice**. The bell glows when a charm is ready. Tap **Shop → Seal & sell** to press the magic into wax for 8 coins. The ice and all its properties stay on your bench. Give the ice 70 Light before sealing to earn a 3-coin tip.

- Use the arrows to visit the four customers in any order. Each customer pays once per day. Serve all four to start the next day. The first three days have 12 distinct requests. After that, the customers return with tougher versions.
- Match every requirement on a single object on the bench. If you have several copies out, the shop checks each and shows the best match. Use **Show a hint** if you get stuck.
- In **Shop → Upgrades**, buy the **Brass valve** for 8 coins to pour 10 units, 35 units or everything from a tank. A **Fourth tank** costs 26 coins and holds another 100 units.

## Run on your iPhone

1. On a Mac, open **Essence.xcodeproj** in Xcode 16 or later. Use an Xcode version that supports the iOS release on your iPhone. The app targets iOS 16 and later.
2. In Xcode settings, add your Apple Account. Select the **Essence** target, then **Signing & Capabilities**. Leave automatic signing on and choose your team. A Personal Team works for testing on your own phone. If the identifier is already taken, replace `com.cavenagh.essence` with a unique one.
3. Connect your iPhone, trust the Mac and enable Developer Mode if prompted under **Settings → Privacy & Security**. Select the phone as the run destination for **Essence** and press **⌘R**.

For the simulator, choose an iPhone simulator and press **⌘R**. The project includes the offline build, so Xcode can run it without installing Node or downloading packages. Haptics need a physical device. TestFlight and App Store distribution require a paid Apple Developer Program membership and separate signing.

## Personal TestFlight builds

Push to `main` to start **Personal TestFlight** in Xcode Cloud. It archives the **Essence** scheme, assigns a build number and sends successful builds to the **Personal Testing** group for **Essence: Alchemy Workshop**. Follow the build in **App Store Connect → Xcode Cloud**.

## Working at the bench

- Tap an object to bring it to the dial. Drag an essence to another object or an empty tank. A direct pull moves up to 35 units. Circle the dial first to draw more, up to 100.
- Tap a filled tank, then an object to pour. Each tank holds one essence. Excess stays at the source.
- Swipe up on **Inventory** to inspect, stow or swap individual copies. The bars show the two native properties. Dots mark extra infusions.
- Open **Journal** for discoveries and the guide. Restocking resets objects and empties tanks. You keep your discoveries, shop progress, coins and upgrades.

## How the app works

SwiftUI hosts the walkable shop and workbench in a WKWebView. Its textures, fonts, scripts and sounds run locally. WebGL 2 draws the scene, with an illustrated fallback if hardware graphics are unavailable. The app accepts only its bundled page. It has no server, sign-in, analytics or network dependency.

The game sends a snapshot to Swift after each completed action. The app writes it atomically to Application Support and restores it at launch. An existing 0.4 save opens on the shop floor with its inventory, active orders, coins, upgrades, journal and tanks intact. An existing 0.3 workshop opens on the first shop day with its objects, tanks and journal intact. The iPhone app and the Safari version have separate saves. Deleting the app can remove local progress.

## Development

- `Essence/` contains the Swift app, asset catalog, privacy manifest and packaged offline game.
- `web/` contains the editable game. To update it, install Node 22 or later, run `npm ci` and then `npm run verify`. Commit the refreshed `Essence/Game/` files alongside your changes.
- `npm test` checks transfers, persistence, gameplay, 3D geometry and the offline document.
- `scripts/build-simulator.sh` runs an unsigned Xcode simulator build on macOS and checks the embedded resources.
- Run `scripts/test-iphone.sh` or press **⌘U** in Xcode with a simulator selected. The UI test checks a real tap transfer, app relaunch, restored save and inventory swap in an isolated simulator session.
- Third-party notices for Three.js, Cinzel and EB Garamond are in `Essence/Game/Notices/`.

The renderer batches static geometry by material and room. The four customers are illustrated with transparent photographic portraits at the 3D counter. The customer art, map, harbor view, rug and building textures were generated with AI for this game. The woodwork, room layouts, plants, props and controls are built in code. If WebGL 2 is unavailable, the illustrated bench and original customer menu remain available.
