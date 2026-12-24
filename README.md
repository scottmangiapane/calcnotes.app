# CalcNotes

Most desktop calculator apps are designed to mimic physical calculators, with large clickable buttons and little to no keyboard input. That works well on a device you hold in your hand, but it's clunky and inefficient on a computer. CalcNotes has an interface made for desktop computing: you type your math like notes, and the answers appear next to each line as you go.

Try it at [calcnotes.app](https://calcnotes.app).

![demo](/screenshots/demo.png)

## Why use it?

- **Your work stays visible.** Every line keeps its answer, so you can scroll back, fix a mistake, and watch everything below update.
- **Name things.** Store numbers in variables and reuse them, instead of re-typing them or juggling memory buttons.
- **It understands units.** Add centimeters to inches, or convert a recipe from cups to milliliters.
- **It's just text.** Paste in numbers from a spreadsheet, add comments, and pick up where you left off next time.
- **Keep separate notes.** One for a trip, another for your budget, side by side in different tabs if you like.

## What you can write

Each line is a calculation, and its result shows up on the right:

```
# Rent split
rent = 2,400                          2400
utilities = 180 + 65.50               245.5
per_person = (rent + utilities) / 3   881.83
```

- **Variables** carry down to the lines below them, and you can define your own **functions** too: `tip(bill, pct) = bill * pct / 100`, then `tip(86.40, 20)`.
- **Units and conversions:** `5 cm + 2 inch to mm`, `60 mi/h to km/h`, `350 degF to degC`.
- **Angles** are in radians unless you say otherwise: `sin(30 deg)` gives `0.5`.
- **Beyond the basics:** percentages (`150 * 20%`), complex numbers, matrices, fractions, and hundreds of built-in functions. See the [math.js syntax guide](https://mathjs.org/docs/expressions/syntax.html) for everything it supports.
- **Comments** start with `#`.
- **Numbers with commas** like `1,299.99` work as you'd expect. Inside parentheses a comma can also separate values, so `max(2,100)` is read as `max(2100)` and marked with a yellow dot; write `max(2, 100)` if you meant two values.

## Notes, results and settings

The notes menu in the top-left corner lists your notes, with the ones you edited most recently at the top. Each note is named after its first line. Type in the search box to find a note by its name or anything written in it, then press Enter to open it. Each note also has buttons to pin it to the top of the list or delete it, and you can undo a deletion for a few seconds. Every note has its own address, so you can Ctrl-click (Cmd-click on a Mac) one to open it in a new tab.

Click a result to copy it at full precision. To see the welcome note again, choose Welcome note at the bottom of the settings. If a line can't be calculated, it gets a red dot; hover over it, or tap it on a phone, to see why.

Click the gear icon in the top-right corner to open the settings. You can round results automatically, round them to a fixed number of decimals, or show them at full precision, and you can turn thousands separators on or off. A line that calls `round()` itself, like `round(pi, 4)`, always keeps its own precision. You can also pick a theme, or choose Auto to follow your system's light or dark mode.

Your notes and settings are saved in your browser automatically. Nothing is sent to a server, so clearing your browser data clears your notes too. To keep a backup, choose Export notes at the bottom of the settings. It saves all your notes in one file. Import notes adds the notes from a backup and never changes the ones you have. Notes you already have are skipped, and if you've changed one since the backup, you'll have both versions.

## Mac app

CalcNotes is also a Mac app, for Macs with Apple silicon running macOS 14 or later. Download the `.dmg` from the [latest release](https://github.com/scottmangiapane/calcnotes.app/releases/latest), open it, and drag CalcNotes into your Applications folder. Open it from there, or it won't be able to update itself.

The app isn't notarized by Apple, so the first time you open it, macOS will say it can't verify the developer. Go to System Settings → Privacy & Security and click Open Anyway. After that it opens normally, and it updates itself: when a new version is ready, it asks you to restart.

The app keeps its own notes, separate from the ones in your browser. Press Cmd-N to make a new note, Cmd-O to find one, or Cmd-comma to open the settings. These are all in the menu bar too, and its Help menu can bring back the welcome note. To back up your notes, choose File → Export Notes. To restore them, choose File → Import Notes.

## Contributing

CalcNotes is a [React](https://react.dev/) app built with [Vite](https://vite.dev/). All calculations are done by [math.js](https://mathjs.org/), and the syntax highlighting is done by [Prism](https://prismjs.com/) with a custom grammar in `src/prism-mathjs.js`.

You'll need Node.js 22.12 or later. Then, in the project directory:

- `npm install` installs the dependencies.
- `npm start` runs the app at [http://localhost:3000](http://localhost:3000). The page reloads when you make changes.
- `npm test` runs the tests, rerunning them as you make changes.
- `npm run test:browser` tests the interface in Chromium and WebKit, the engine behind Safari and the Mac app. Run `npx playwright install --only-shell chromium webkit` once first to download them.
- `npm run build` builds the app for production into the `build` folder.
- `npm run preview` serves the production build locally, so you can check it before deploying.
- `npm run deploy` runs both sets of tests, then builds the app and publishes it to GitHub Pages. If a test fails, nothing is published.

The desktop app is built with [Tauri](https://tauri.app/), which also needs [Rust](https://www.rust-lang.org/tools/install):

- `npm run tauri dev` opens the desktop app, reloading as you make changes.
- `npm run tauri build` builds an installer for your operating system into `src-tauri/target/release/bundle`.

### Releasing the desktop app

Installed copies of the app check this repository's latest GitHub release on launch, then download and install newer versions themselves. Each update is signed with a private key that only the maintainer has, and the app refuses any update that isn't.

1. Copy `.env.example` to `.env.release`. Git ignores `.env.release`, so your details stay on your computer.
2. Fill in the path to your update key and its password. To make a new key, run `npm run tauri signer generate`, then put its public half in `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`. Back up the key and password: without them, installed apps can't be updated.
3. Optionally, sign the Mac app with your own certificate. Run `security find-identity -v -p codesigning` and copy the long ID of your "Apple Development" or "Developer ID Application" certificate after `APPLE_SIGNING_IDENTITY=`, removing the `#` in front of it. Without one, the app is signed anonymously (ad hoc). If you don't have a certificate, Xcode can make a free Apple Development one: Settings → Accounts → your Apple ID → Manage Certificates → + → Apple Development.
4. Set the new version in `package.json`.
5. Run `npm run release`. It runs the tests, builds the app and gathers what to upload in `src-tauri/target/release/bundle/upload`.
6. Create a GitHub release tagged with the version, such as `v1.2.0`, and upload everything in that folder.

Certificates expire, and Apple doesn't renew them: you make a new one the same way and copy its ID into `.env.release`. Delete the expired one in Keychain Access so it can't be picked by mistake. macOS will still treat new builds as the same app as long as the new certificate has the same name.

## License

[MIT](LICENSE)
