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

## Two ways to run it

| | Works in | Setup | Each visit |
|---|---|---|---|
| Bookmarklet | Safari, Chrome | save one bookmark | tap the bookmark |
| Userscript | Safari + free [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) app | install app + script | automatic |

## Files

- `bookmarklet-src.js`: bookmarklet source
- `krillion-for-iphone.user.js`: userscript version
- `page-template.html`: the share page
- `build.js`: `node build.js` builds `bookmarklet.txt` and `docs/` (the Pages site)

Testing on a computer: open krillion.io at phone width, run the fix, then `__kfi.fakeKeyboard(336)` (bookmarklet) or `KFI.fakeKeyboard(336)` (userscript) fakes a keyboard; pass `0` to clear it.
