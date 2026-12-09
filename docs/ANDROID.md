# NOOR on Android

Two ways to get NOOR onto an Android phone. Both use the same site.

## 1. Install from the browser (works today, no file)

Chrome on Android: open https://noor-lovat-nine.vercel.app, menu, "Install app" / "Add to Home screen".
It installs as a standalone app with the NOOR icon and splash screen, and the pages you visited
(plus downloaded recitation) keep working offline. `public/sw.js` is the service worker,
`src/app/manifest.ts` the manifest, and `/[lang]/offline` the offline page.

## 2. The APK (Trusted Web Activity)

`public/noor.apk` is a signed TWA wrapper built with Bubblewrap against
`https://noor-lovat-nine.vercel.app`.

| | |
|---|---|
| Package | `app.noorquran.twa` |
| Version | 1.0.0 (versionCode 2) |
| Size | 1,062,670 bytes |
| minSdk / target | 24 / 36 |
| Signing SHA-256 | `95:56:A9:83:44:5D:D0:75:81:3A:7C:ED:E9:96:8D:40:A7:34:77:A6:3A:DC:CC:14:DB:81:C8:AC:EE:6A:77:91` |

`public/.well-known/assetlinks.json` carries that fingerprint, which is what lets the app open
without a browser address bar. If the signing key ever changes, regenerate both together.

The keystore is **not** in the repository. Keep the one that signed 1.0.0 (alias `noor`) safe:
an update signed with a different key will not install over the old app.

Rebuild after a manifest change:

    npm i -g @bubblewrap/cli
    bubblewrap update --skipPwaValidation     # regenerates the Android project from android/twa-manifest.json
    bubblewrap build --skipPwaValidation      # writes app-release-signed.apk

Then copy the APK to `public/noor.apk` and deploy.

## 3. Google Play, later

- One-time 25 USD developer account. Nothing else in this build costs money.
- Play needs an `.aab`, not an `.apk`. `app-release-bundle.aab` is produced by the same build.
- Play requires the app to be more than a thin web wrapper. A TWA passes review when the site is
  a real PWA (it is) but expect a review note about "webview-only" if the app opens nothing else.
  Practical answer: keep the PWA strong, and add an in-app offline library so the app has value
  without the network.
- A custom domain is not required for Play. It is required for a tidy `assetlinks.json` host and
  for the app to survive a Vercel URL change, so it stays on the list for later.
