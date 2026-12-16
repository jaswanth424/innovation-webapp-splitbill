# CLAUDE.md

Bean Split: a no-build web app that splits a coffee shop bill equally between friends. See README.md for user-facing setup and HANDOFF.md for project state.

## Stack and constraints (decided by the user)
- Free software and free plans only. Firebase **Spark** plan (Auth anonymous + Firestore + Hosting). Do not add anything that needs Blaze (Cloud Functions, FCM push).
- Web app only, no native/mobile app. Vanilla HTML + ES modules, no bundler, no npm dependencies for the app itself.
- Libraries load from CDNs: qrcode-generator (cdnjs), jsQR (jsdelivr), Tesseract.js v5 (jsdelivr, lazy-loaded), Firebase JS SDK 10.12.2 (gstatic, dynamic import).
- **Bill photos are never uploaded or stored.** OCR runs in the browser, only the extracted fields are kept, and the image/object URL is discarded. Keep it that way.

## Files
- `index.html` styles + shell. `app.js` all logic. `firebase-config.js` user's Firebase web config (placeholders = demo mode). `firestore.rules` security rules. `firebase.json` hosting + rules config.

## Architecture notes
- `api` abstraction in app.js has two backends with the same methods: `firebaseApi()` and `demoApi()` (localStorage, per-tab identity via sessionStorage so two tabs = two people). Add any new data operation to both.
- Collections: `bills/{CODE}` (6-char code is the doc id; get-only, never listed) and `splits/{CODE_uid}` (one per person per bill; manual friends use uid `m_xxxxxx`).
- Shares are computed, never stored: `calc()` divides `totalCents` by member count; remainder cents go to the payer first. Money is integer cents.
- Split lifecycle: bill `locked:false` (people can join) -> payer finalizes -> `locked:true` (friends settle). Friend status: `owes` -> `requested` -> `settled` (payer confirms). Decline sets `declinedAt`.
- Notifications are in-app only (`notifyDiff()` toast + bell badge from live snapshots).
- Rendering: `render(nav)` rebuilds the view; the New-split and bare Join views are not rebuilt on data changes so inputs keep focus; the bill view is patched in place (`buildBill` once, `patchBill` on data).
- Build DOM with the `h()` helper (textContent only). Never use innerHTML with data from the database.
- Routes are hash based: `#home`, `#new`, `#join`, `#join-CODE`, `#bill-CODE`.

## Run and test
- `python -m http.server 5173` in this folder, open http://localhost:5173 (demo mode). Use two tabs to test host + friend.
- `node --check app.js` for a syntax check.
- If you change `firestore.rules`, deploy with `firebase deploy --only firestore:rules`.
- Background tabs pause requestAnimationFrame, so UI updates in a hidden tab appear only when it is shown/reloaded.
