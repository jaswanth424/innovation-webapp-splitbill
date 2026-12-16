# HANDOFF

Date: 2026-12-16

## Goal
An app for this scenario: a group of friends at a coffee shop, one pays for everyone, and the bill is split equally between the friends who were there. The payer scans/uploads the bill photo, adds friends manually or lets them scan a QR code and accept. A dashboard shows shop name, location, date, time, bill, who attended and who paid. Each friend taps "Settled up" after paying offline, and the payer accepts that notification.

## Decisions made by the user
- Free software and free plans only.
- Web application is enough (no mobile app).
- Use Google Firebase.
- Do not upload bill photos to a server: extract the data from the photo and discard it.

## State: built and tested in demo mode
Done in `app.js`/`index.html`:
- New split form with receipt OCR (Tesseract.js in browser, heuristic parser), manual entry, manual friends.
- QR invite (generate with qrcode-generator; join by camera scan, QR photo upload, or typing the code) and "Accept split" screen.
- Finalize/reopen split, equal share maths in cents, payer absorbs extra cents.
- Dashboard: you owe / owed to you, "Needs your action" settle requests, bill cards, bill detail with attendees, shares, statuses.
- Settle flow: Settled up -> payer Accept / Not received; payer can also mark paid, undo, remove people, delete the split.
- Firestore security rules written (`firestore.rules`).

Verified (demo mode, two tabs, localhost): create split, join by link, finalize, settle request with toast and badge, payer accept, totals update. Parser unit-checked on sample receipt text.

## Not verified yet
- Real Firebase mode (anonymous auth + Firestore + rules deployed). Nobody has created the Firebase project or filled in `firebase-config.js` yet.
- Firestore rules were never run against the emulator. Particularly check: friend self-join create rule, friend status update rule (`affectedKeys().hasOnly`), payer delete order (splits first, then bill).
- Camera QR scan and OCR on a real receipt photo (only text parsing was tested).
- Mobile layout on a real phone, dark mode visual check.

## Next steps
1. Follow README "Go live": create Firebase project (Spark), enable Anonymous auth, create Firestore, paste config, `firebase deploy`.
2. Test with two real phones; fix rule or UI problems found.
3. Possible improvements: Firestore emulator tests for rules, receipt OCR accuracy (try different preprocessing), PWA manifest/installable app, per-item splitting, uneven splits, receipts in other languages, email/push reminders (would need a paid plan).

## Known limitations
- Identity is Firebase anonymous auth + typed name; clearing browser data loses it.
- Notifications work only while the app is open.
- Any signed-in user can read all `splits` documents (rules allow it so queries work); bill documents are only fetchable by their unguessable code.
- OCR can misread; the user is asked to check the fields.

## Early idea that was dropped
The first plan was a Claude-hosted artifact page using its db/sample capabilities. It was dropped when the user asked for Firebase, free tools and no photo upload. Nothing from it is in the repo.
