# Krillion for iPhone

An unofficial fan fix for playing [Krillion](https://krillion.io) on iPhone. Not made by or connected to Krillion.

## [Get the fix: tanuj-07.github.io/krillion-for-iphone](https://tanuj-07.github.io/krillion-for-iphone/)

Open that link on your iPhone, tap **Copy the fix**, and save it as a bookmark. Free, nothing to install.

## The problem

When the keyboard opens on iPhone, Krillion slides the whole game up (`--kr-game-pan`) so the answer box clears the keyboard. That pushes the question, depth and score off the top of the screen.

## The fix

- Pins the game to the part of the screen above the keyboard (`visualViewport`) and cancels the slide.
- Moves the question card to just under the score bar and shrinks it slightly, so the question, timer and answer box all fit.
- Makes faint text (subtitle, "How to play", hints, depth markers) readable.

It only changes layout. It doesn't touch answers, score or accounts, and runs only on krillion.io.

## Ways to run it

| | Works in | Setup | Each visit |
|---|---|---|---|
| Shortcut | Safari | tap Add Shortcut | Share › Fix Krillion |
| Bookmark | Safari, Chrome | save one short bookmark | tap the bookmark |
| Userscript | Safari + free [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) app | install app + script | automatic |

The Shortcut and the bookmark are tiny loaders for [`docs/fix.js`](docs/fix.js), fetched fresh on every tap. Pushing a new `fix.js` updates everyone at once. `bookmarklet-full.txt` is a self-contained bookmark that works without the site.

## Files

- `bookmarklet-src.js`: the fix (served as `docs/fix.js`)
- `krillion-for-iphone.user.js`: userscript version
- `page-template.html`: the share page
- `make-shortcut-template.html`: steps for building the Shortcut once ([live](https://tanuj-07.github.io/krillion-for-iphone/make-shortcut.html))
- `shortcut-url.txt`: the Shortcut's iCloud link; when present, the share page shows an Add the Shortcut button
- `build.js`: `node build.js` builds `docs/` (the Pages site) and `bookmarklet-full.txt`

Testing on a computer: open krillion.io at phone width, run the fix, then `__kfi.fakeKeyboard(336)` (bookmark/Shortcut) or `KFI.fakeKeyboard(336)` (userscript) fakes a keyboard; pass `0` to clear it.
