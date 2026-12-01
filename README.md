![KeyBridge - free typing lessons that work without internet](docs/cover.png)

# KeyBridge

A free, offline typing tutor for students.

KeyBridge teaches touch typing on school and home computers that have no reliable internet. It follows three rules:

- **It works offline.** After a one-time install it never needs the internet, and it makes no network requests.
- **Every lesson is free.** All 31 lessons are unlocked from the start. There are no ads, payments or premium plans.
- **The level test is open at any time.** A student can take the placement test before any lesson to see their level and get a recommended starting point.

![Lesson intro](docs/screenshots/lesson-intro.png)

![Typing screen](docs/screenshots/typing.png)

## Features

| Area | What it does | SRS ref |
| --- | --- | --- |
| Profiles | Several students share one computer, each with a local profile and an optional 4-digit PIN | FR 1.1-1.3 |
| Placement test | Timed test, available any time; the student picks 1, 2, 3 or 5 minutes, or types any number of minutes (no maximum), before starting; gives WPM, accuracy, level and a recommended lesson | FR 2.1-2.4 |
| Lessons | 31 lessons that teach every key on the keyboard: home row, top row, bottom row, numbers, all symbols, Space, Enter, Tab, Backspace, Shift and capitals, then words, sentences and paragraphs | FR 3.1-3.2 |
| Video guides | A short narrated video, with captions, for every lesson (31) and every feature (11), from getting started to backup; they play offline | User documentation (2.6) |
| Lesson intro | Each lesson opens with its new keys: a big keycap, which finger presses it, and how to reach it from the home row, plus drawn hands with that finger lit up | FR 3.4 |
| Lesson steps | Learn each new key, then Mix, then Practice, with a short result after every step | FR 3.2, 3.5 |
| Typing screen | Live WPM, accuracy and errors; colour-coded keyboard and drawn hands showing the next key and the finger to use | FR 3.3-3.5 |
| Progress | History table, speed and accuracy chart, first and best test scores | FR 4.1-4.2 |
| Weak keys | Finds the five most-missed keys and builds a drill for them | FR 4.3 |
| Teacher mode | PIN-protected class summary, CSV export, PIN reset | FR 5.1-5.4 |
| Backup | Save all data to one file and restore it on any computer | FR 6.1 |

### Levels

| Level | Speed |
| --- | --- |
| Beginner | under 15 WPM |
| Developing | 15-29 WPM |
| Intermediate | 30-44 WPM |
| Advanced | 45 WPM or more |

If accuracy is below 90%, the level drops by one band.

- WPM = (correct characters / 5) / minutes
- Accuracy = correct key presses / all key presses

## Website

KeyBridge has its own website: **https://keybridge.gabrielmugisha.tech**

- `/` is the home page, with download buttons.
- `/app/` is the app itself, in the browser. After the first visit it works offline and can be installed like an app on Android, iPhone, iPad, Chromebook, Windows, Mac and Linux.
- The page recognises the visitor's device and shows the easiest way to get KeyBridge on it.

The site is built from `site/` and `src/` and published from the `gh-pages` branch (GitHub Pages, custom domain in `site/CNAME`). To update the live site:

```bash
sh scripts/publish-site.sh
git push origin main gh-pages
```

The download buttons point to the files attached to the latest GitHub release: `KeyBridge-Windows.zip`, `KeyBridge-Linux.AppImage` and `KeyBridge-AnyComputer.zip`. The Android app file is served from the site itself at `/KeyBridge.apk` (built with PWABuilder), with `/.well-known/assetlinks.json` so it opens full screen. The signing key is never stored in this repository.

## Run it

**Option 1: in a browser (no install).** Open `src/index.html` in Chrome, Edge or Firefox. Everything works offline.

**Option 2: as a desktop app (Electron).** This needs Node.js 18 or later. Run these once while you have internet:

```bash
npm install
npm start
```

To build an installer that can be copied to lab computers on a USB stick:

```bash
npm run dist
```

The installer is written to `dist/`. It is `.exe` on Windows, `.AppImage` on Linux and `.dmg` on macOS.

## KeyBridge Offline (Android, no internet needed even once)

The website version and the small APK need internet the first time they open. **KeyBridge Offline** has every lesson and video packed inside (about 50 MB), so it works the first time with no internet and can be shared phone to phone.

It is built on GitHub: **Actions → Build KeyBridge Offline (Android) → Run workflow**. After about 5 minutes, `KeyBridge-Offline.apk` is attached to the latest release. The recipe is `scripts/build-offline-android.sh`.

## Re-recording the video guides

The guides are real screen recordings of the app with a spoken voice. The scripts in `tools/video/` make them. The voice is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), a free text-to-speech model that runs offline. After changing lessons or screens, run:

```bash
npm i -D playwright && npx playwright install chromium
pip install kokoro-onnx soundfile
# put kokoro-v1.0.onnx and voices-v1.0.bin (from the kokoro-onnx releases) in tools/video/models/
DRY=1 node tools/video/features.mjs && DRY=1 node tools/video/lessons.mjs   # 1) generate the voice
node tools/video/features.mjs && node tools/video/lessons.mjs               # 2) record with the voice
```

This needs `ffmpeg`. The first pass makes all the speech, so the second pass can record with tight timing. Videos are written to `src/videos/`.

## Project structure

```
keybridge/
├── main.js            Electron shell; blocks all network requests
├── package.json
├── src/
│   ├── index.html     App page (strict offline Content Security Policy)
│   ├── styles.css     System fonts only; nothing is downloaded
│   ├── lessons.js     Lesson content and test texts, kept as data (NFR 9)
│   ├── guides.js      List of video guides
│   ├── videos/        42 guide videos (MP4, H.264), played offline
│   ├── logo.png, favicon.png
│   ├── store.js       Local data layer: profiles, results, salted PIN hashing, backup
│   └── app.js         Screens, typing engine, levels, teacher mode
├── site/              Website home page (keybridge.gabrielmugisha.tech)
├── scripts/           build-site.sh and publish-site.sh (website → gh-pages branch)
├── tools/video/       Scripts that record the video guides
├── assets/            App icon: icon.svg (source), icon.png, icon.ico, sizes for installers
└── docs/
    ├── uml/           Use case, class, sequence and component diagrams (PlantUML + PNG)
    └── screenshots/
```

## Privacy and security

- All data stays on the computer. The page's Content Security Policy and the Electron shell both block network access.
- PINs are stored only as salted, repeated SHA-256 hashes, never as plain text.
- After 5 wrong PIN attempts, PIN entry is paused for 30 seconds.
- A student sees only their own results. Class results are visible only in teacher mode.

## Development plan (Agile incremental)

- [x] Increment 1: typing engine, WPM and accuracy, local profiles and storage
- [x] Increment 2: placement test, levels, recommended lesson
- [x] Increment 3: full lesson library, on-screen keyboard and finger guide
- [x] Increment 4: progress history, chart, weak-key practice
- [x] Increment 5: teacher mode, CSV export, backup and restore
- [ ] Increment 6: pilot in a school lab without internet, gather feedback, improve
- [ ] Move storage from browser `localStorage` to SQLite, as the SRS specifies (only `store.js` changes)

## Documentation

The project proposal and the Software Requirements Specification (SRS) describe the requirements behind this code. The `FR` and `NFR` numbers in the code comments refer to the SRS.

## Author

Gabriel Mugisha - [gabrielmugisha.tech](https://gabrielmugisha.tech)

## Licence

Copyright (c) 2026 Gabriel Mugisha. All rights reserved.

The KeyBridge app is free to download, use and share. The source code, lessons, videos and logo may not be copied, changed or reused without written permission. See [LICENSE](LICENSE).
