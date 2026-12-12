<div align="center">

# marotherwise

my portfolio, but it's my desk.

[![live](https://img.shields.io/badge/live-marotherwise.github.io-d63422?style=flat-square&labelColor=111311)](https://marotherwise.github.io/)
[![three.js](https://img.shields.io/badge/three.js-r187-e2e8de?style=flat-square&labelColor=111311)](https://threejs.org/)
[![no build](https://img.shields.io/badge/build-none-e2e8de?style=flat-square&labelColor=111311)](#running-it)
[![languages](https://img.shields.io/badge/lang-en%20%7C%20ar-e2e8de?style=flat-square&labelColor=111311)](#)

![the desk](.github/screenshots/desk.jpg)

</div>

You scroll, you sit down, the computer boots. Everything on the desk does something: the lamp, the coffee (six sips, then refill), the floppy disk with my files on it, the sticky note on the PC. The computer runs a tiny 1-bit desktop with my work, notes and a way to message me.

Works in English and Arabic. On phones you get a simple page instead, since the desk really wants a mouse.

| | |
| --- | --- |
| ![the screen](.github/screenshots/screen.jpg) | ![the note](.github/screenshots/note.jpg) |

<p align="center"><img src=".github/screenshots/phone.jpg" width="260" alt="the phone version"></p>

## Running it

No build, no npm. It's ES modules, so it needs a server, not `file://`:

```sh
python -m http.server 8123
```

Open http://127.0.0.1:8123/. On Windows you can just double-click `run.bat`.

Pushing to `main` deploys to GitHub Pages.

## Where things are

```
index.html          page, styles, the no-js fallback
src/main.js         entry, picks desk or phone page
src/desk.js         the 3D scene, camera, scroll, CRT screen, sound
src/desk/           desktop OS, hands, keyboard, mouse, coffee, floppy, voice
src/portfolio.js    projects + contact
src/mobile.js       phone page
src/vendor/         three.js (trimmed, don't edit)
files/              what's on the floppy
assets/             voice lines, fonts, og image
```

A few notes for future me:

- Imports have `?v=` on them so browsers don't hold onto old files. Bump it when you change a module.
- To put something on the floppy, drop it in `files/` and add the name to `sharedFiles` in `files/index.js`. Anything there is public.
- The contact form goes through FormSubmit to hi@marotherwise.com.
- `?desk` forces the desk on a phone.

## Shortcuts

- scroll or click the screen to get closer, click outside it to back off
- Tab for quick links, Escape closes a window
- Alt+L switches language, Alt+M mutes

## Credits

[three.js](https://threejs.org/) (MIT) and [Readex Pro](https://github.com/ThomasJockin/readexpro) (OFL, see `assets/fonts/ReadexPro-OFL.txt`).
