# Bean Split

Split a coffee shop bill equally between friends. Plain HTML/JS web app, Firebase (free Spark plan) for shared data.

## How it works
1. The payer taps **New split**, uploads the bill photo (read in the browser with free Tesseract.js OCR, then discarded; it is never uploaded) or types the details, and adds friends by name if they like.
2. The app shows a **QR code + 6-letter code**. Friends scan it (phone camera, or **Join with code > Scan QR**) and tap **Accept split**.
3. The payer taps **Finalize split**. Everyone's equal share is locked (extra cents go to the payer).
4. After paying offline, each friend taps **Settled up**. The payer gets a notification (badge, toast, "Needs your action" card) and taps **Accept** (or **Not received**).
5. The dashboard shows shop, location, date, time, bill, attendees, who paid, and each person's status.

## Try it now (demo mode, no Firebase)
```powershell
python -m http.server 5173
```
Open http://localhost:5173. Without Firebase config the app stores data in this browser. Each browser tab acts as a different person, so open a second tab to play the friend.

## Go live (all free)
1. https://console.firebase.google.com > **Add project** (Spark plan, no card needed).
2. **Build > Authentication > Get started > Anonymous > Enable.**
3. **Build > Firestore Database > Create database** (production mode).
4. **Project settings > Your apps > Web (`</>`)**: register an app and copy the config into `firebase-config.js`.
5. Install the CLI and deploy rules + hosting:
```powershell
npm install -g firebase-tools
firebase login
firebase init   # choose existing project; keep the existing firebase.json / firestore.rules
firebase deploy
```
Hosting gives you an https URL; camera QR scanning needs https (or localhost).

## Notes
- Identity is anonymous Firebase Auth plus the name you type. Clearing browser data loses that identity.
- Notifications are in-app (live while the app is open). Push notifications to closed apps would need Cloud Functions, which is not on the free plan.
- OCR is heuristic: always check shop, date and total before creating the split.
