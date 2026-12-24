# Robo Boogie

**[Play it here](https://punkrockquantum.github.io/Robo-boogie/)**

![A little red robot collecting parts in the park](docs/screenshot.png)

A tap-to-steer robot game for small children. Start tiny, collect parts, unscrew smaller robots to grow, and win silly powers. Hints are spoken aloud, so players do not need to read.

There are no ads, accounts or tracking. Progress stays in the player's own browser.

## Install it like an app

Open the link above, then:

- **iPhone or iPad:** in Safari, tap Share, then Add to Home Screen.
- **Android:** in Chrome, open the menu, then tap Install app or Add to Home screen.
- **Computer:** in Chrome or Edge, click the install icon in the address bar.

After the first visit it also works offline.

## How to play

- **Tap** to choose a direction. The robot keeps going. Holding and dragging steers too.
- **Double tap** for a short zoom.
- **Round buttons** use powers. They wobble when danger is near.
- On a keyboard: arrows or WASD, Space to zoom, 1-5 for powers, P to pause.

Robots on a **green circle** can be unscrewed: just touch them. Robots on a **red spiky circle** are too big, so run away or make them dizzy with a power first. Fill the bar, then follow the arrow to the door. You can lose parts, but there is no game over.

| Level | New thing |
| --- | --- |
| 1 Play room | Parts and little robots |
| 2 Kitchen | Burp, juice, ice cream, first human |
| 3 Park | Flying, helping humans, anthropizers, grudges |
| 4 Power station | Electric zap |
| 5 Robot town | Pretending to be human |
| 6 Robot factory | Rocket fist |
| 7 Moon | King Clank |
| 8+ | Goes on for ever, a little harder each time |

## Files

- `js/levels.js`: levels, powers and difficulty numbers. Start here to tune the game.
- `js/game.js`: rules, input, camera and screens.
- `js/art.js`: all drawing (no image files).
- `js/audio.js`: sound effects, music and the spoken hints.

- `sw.js`, `manifest.webmanifest`, `icons/`: what makes it installable and playable offline.

## Run it on your computer

Open `index.html` in a browser. There is nothing to install or build.

## Hosting

`.github/workflows/pages.yml` puts the game on GitHub Pages after every push to the default branch. It needs one setting, once: **Settings > Pages > Build and deployment > Source: GitHub Actions**. If you add a new file or folder for the game, add it to the copy step in that workflow, and to the list in `sw.js`.

## Notes

Fonts are Lilita One and Nunito, under the SIL Open Font License (see `fonts/`). Progress is saved in the browser under `robo-boogie-v1`.
