# Parks Atlas: iPhone app

This folder wraps the Parks Atlas (`/atlas/`) in a native iOS app with [Capacitor](https://capacitorjs.com).
The web code is not copied by hand: `npm run sync` packs the current site into the app.

## What the app adds over the website
- **Works offline:** the map tiles (43 MB) and every data file ship inside the app.
- **Always current when online:** each campground data file loads from the live site first, with the copy inside the app as
  the fallback (`window.APP_LIVE`, set by `build-www.cjs`).
- **Native reminders:** "Remind me" on a campground schedules an iPhone notification 15 minutes before booking opens
  (`@capacitor/local-notifications`), instead of downloading a calendar file.

## What you need
- A Mac with **Xcode** (current version from the Mac App Store).
- **Node.js 24** or newer (`brew install node`), for Capacitor's tools.
- An **Apple Developer Program** membership ($99/year, developer.apple.com/programs) to put it on the App Store.
  Testing on your own iPhone works with a free Apple ID.

## Build and run (on the Mac)
```sh
git clone https://github.com/brendancasey812-prog/Parks-and-Camping.git
cd Parks-and-Camping/app
npm install
npm run sync      # packs the site into the app and updates the Xcode project
npm run open      # opens ios/App in Xcode
```
In Xcode: select the **App** target → **Signing & Capabilities** → choose your **Team**. The bundle ID is
`io.github.brendancasey812.parksatlas` (change it in `capacitor.config.json` and in Xcode if you prefer another).
Plug in the iPhone, pick it at the top, press **Run**.

Run `npm run sync` again after every site change, before building.

## Put it on the App Store
1. **App Store Connect** (appstoreconnect.apple.com) → My Apps → **+** → New App: name "Parks Atlas", the bundle ID above.
2. In Xcode: **Product → Archive**, then **Distribute App → App Store Connect → Upload**.
3. In App Store Connect fill in:
   - Screenshots (6.7" and 6.5" iPhone; Xcode's simulator **File → Save Screen** works), description, keywords, category
     **Travel** (or Navigation).
   - **Privacy policy URL** (required). The app collects nothing: visited parks and saved items stay on the phone.
   - **App Privacy:** "Data Not Collected".
   - Export compliance is already answered in `Info.plist` (no non-exempt encryption).
4. Try it first with **TestFlight**, then **Submit for Review**.

## Review notes (to avoid a "just a website" rejection, guideline 4.2)
Mention in the review notes: offline maps of every national park and campground, native release reminders
(notifications), and the date search across 4,800+ campgrounds. Those are why it is an app and not a bookmark.

## Files
- `capacitor.config.json`: app name, bundle ID, the `www` folder.
- `build-www.cjs`: copies the public site files into `www/` (not committed) and sets `APP_LIVE`.
- `ios/`: the Xcode project (committed). `ios/App/App/public` is the packed site (not committed; rebuilt by sync).
- App icon: `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` (1024 px, from `icon.svg`).
