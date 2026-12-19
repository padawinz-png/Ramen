# Ramen Counter

A portrait phone game about running the counter of a small Japanese ramen shop.
Customers step up and hand over an order slip. You read it, cook the exact bowl
(broth, noodles boiled to the right firmness, toppings, chili oil) and serve it,
or politely refuse a slip that asks for something sold out. Each day adds a new
rule, rent goes up, and two days in debt closes the shop.

Inspired by the check-and-decide loop of *Papers, Please*, with an original
setting and rules.

## Play

- **Online:** once deployed, open the GitHub Pages address on your phone and use
  *Add to Home Screen* to install it like an app. It works offline after the
  first load.
- **Locally:** serve the folder with any static server, for example
  `python3 -m http.server 8000`, then open http://localhost:8000.

## Android app (APK)

Every push to `main` builds an APK and attaches it to a
[GitHub release](https://github.com/padawinz-png/Ramen/releases/latest).
Direct download of the newest one:
https://github.com/padawinz-png/Ramen/releases/latest/download/ramen-counter.apk

On the phone, open the file and allow installs from your browser or file
manager if Android asks. The app runs full screen in portrait.

The app is a thin Android shell (`android/`) around the web game. It loads the
live GitHub Pages copy, so game changes still arrive through 🐞 › Update with no
new APK. A copy of the game is bundled inside the APK for a first launch with no
internet. A new APK is only needed when the Android shell itself changes.

Build it yourself (needs JDK 17 and the Android SDK):

```
cd android
./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

APKs are signed with `android/app/sideload.keystore`, a shared key that is not
secret. It only exists so each new APK installs over the last one. Replace it
with a private key before publishing to Google Play.

## How a day works

1. **Morning notice:** what is new today, and what is sold out.
2. **Shift:** customers arrive at the counter. Read the slip, then:
   - tap a broth pot,
   - *Drop noodles*, then *Lift!* when the needle is in the zone the slip asks for
     (Firm, Regular or Soft),
   - tap each topping,
   - add chili oil to the level on the slip (from day 4),
   - *Serve*, or *Refuse* if the slip asks for a sold-out item (from day 3).
3. **Closing:** income, tips, ingredient costs, complaint fines and rent.
   Spend savings on upgrades.

Mistakes earn a complaint. The first two each day are warnings, then each one
costs a fine.

## Debug menu (🐞, top right)

| Tab | What it does |
| --- | --- |
| Values | Every tunable number (speed, shift length, patience, noodle zones, prices, rent, fines…) as a slider. Changes apply live and are saved. Save named presets, export or import values as JSON, reset to defaults. |
| Cheats | Highlight the correct ingredients, customers never leave, freeze the clock, perfect noodles, unlock everything, no rent, label noodle zones, sound, FPS and state overlay. |
| Test | Spawn a customer or a sold-out slip, auto-cook the current order, clear the line, end the shift, jump to any day, change money, change sold-out items, grant or remove upgrades, delete the save. |
| Update | Installed and server versions, **Check for updates**, **Update now**, check on start, auto-install on start, and *Clear cache and reload*. |

All tunable values live in [`js/config.js`](js/config.js).

## In-app updates

1. Push to `main`.
2. The [Deploy game](.github/workflows/deploy.yml) workflow stamps a new build id
   into `version.json`, `js/version.js` and `sw.js`, and publishes to GitHub Pages.
3. In the game, the 🐞 button gets a red dot. Open 🐞 › Update and press
   **Update now**. The service worker downloads the new files, then the game
   restarts on the new version. The save and debug values are kept.

One-time setup: in the repository's **Settings › Pages**, set *Source* to
**GitHub Actions**.

## Files

```
index.html            layout
css/style.css         styles
js/config.js          tunable values and cheats (debug menu reads these)
js/data.js            menu, customers, day-by-day rules, upgrades
js/game.js            game loop, cooking, scoring, days
js/debug.js           debug menu
js/update.js          update check and install
js/audio.js           synthesized sound effects
sw.js                 service worker (offline + updates)
scripts/stamp.sh      stamps a build id (used by the deploy workflow)
android/              Android app shell (WebView) that builds the APK
```
