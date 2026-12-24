# CalcNotes

Most desktop calculator apps are designed to mimic physical calculators, with large clickable buttons and little to no keyboard input. That works well on a device you hold in your hand, but it's clunky and inefficient on a computer. CalcNotes has an interface made for desktop computing: you type your math like notes, and the answers appear next to each line as you go.

Try it at [calcnotes.app](https://calcnotes.app).

![demo](/screenshots/demo.png)

## Why use it?

- **Your work stays visible.** Every line keeps its answer, so you can scroll back, fix a mistake, and watch everything below update.
- **Name things.** Store numbers in variables and reuse them, instead of re-typing them or juggling memory buttons.
- **It understands units.** Add centimeters to inches, or convert a recipe from cups to milliliters.
- **It's just text.** Paste in numbers from a spreadsheet or receipt, add comments, and pick up where you left off next time.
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

The notes menu in the top-left corner lists your notes alphabetically, each named after its first line. Every note has its own address, so you can Ctrl-click (Cmd-click on a Mac) one to open it in a new tab.

Click a result to copy it at full precision. If a line can't be calculated, it gets a red dot; hover over it, or tap it on a phone, to see why.

The gear icon in the top-right corner sets how results are shown: rounded automatically, to a fixed number of decimals, or at full precision, with or without thousands separators. A line that calls `round()` itself, like `round(pi, 4)`, always keeps its own precision. It also picks a theme, or Auto to follow your system's light or dark mode.

Your notes and settings are saved in your browser automatically. Nothing is sent to a server, so clearing your browser data clears your notes too.

The desktop app (see below for how to build it) keeps its own notes, separate from the ones in your browser. It isn't notarized by Apple, so the first time you open it on a Mac, macOS will say it can't verify the developer. Go to System Settings → Privacy & Security and click Open Anyway; after that it opens normally.

## Contributing

CalcNotes is a [React](https://react.dev/) app built with [Vite](https://vite.dev/). All calculations are done by [math.js](https://mathjs.org/), and the syntax highlighting is done by [Prism](https://prismjs.com/) with a custom grammar in `src/prism-mathjs.js`.

You'll need Node.js 22.12 or later. Then, in the project directory:

- `npm install` installs the dependencies.
- `npm start` runs the app at [http://localhost:3000](http://localhost:3000). The page reloads when you make changes.
- `npm test` runs the tests, rerunning them as you make changes.
- `npm run build` builds the app for production into the `build` folder.
- `npm run preview` serves the production build locally, so you can check it before deploying.
- `npm run deploy` runs the tests, then builds the app and publishes it to GitHub Pages. If a test fails, nothing is published.

The desktop app is built with [Tauri](https://tauri.app/), which also needs [Rust](https://www.rust-lang.org/tools/install):

- `npm run tauri dev` opens the desktop app, reloading as you make changes.
- `npm run tauri build` builds an installer for your operating system into `src-tauri/target/release/bundle`.

### Releasing the desktop app

`npm run release` runs the tests, then builds the installers like `npm run tauri build`, signed with your own certificate if you've set one up. Without one, Mac builds are signed anonymously (ad hoc), which works but doesn't show who made them.

To sign with your certificate:

1. Copy `.env.example` to `.env.release`. Git ignores `.env.release`, so your details stay on your computer.
2. Run `security find-identity -v -p codesigning` and copy the long ID of your "Apple Development" or "Developer ID Application" certificate after `APPLE_SIGNING_IDENTITY=`, removing the `#` in front of it. If you don't have one, Xcode can make a free Apple Development certificate: Settings → Accounts → your Apple ID → Manage Certificates → + → Apple Development.

Certificates expire, and Apple doesn't renew them: you make a new one the same way and copy its ID into `.env.release`. Delete the expired one in Keychain Access so it can't be picked by mistake. macOS will still treat new builds as the same app as long as the new certificate has the same name.

## License

[MIT](LICENSE)
