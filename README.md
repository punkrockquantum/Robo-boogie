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
- On a keyboard: arrows or WASD, Space to zoom, 1-4 for powers, P to pause.

Robots on a **green circle** can be unscrewed: just touch them. Robots on a **red spiky circle** are too big, so run away or make them dizzy with a power first. Fill the bar, then follow the arrow to the door. You can lose parts, but there is no game over.

Treats give a part each, but three of the same kind in a row make the robot big and slow, and no stronger. Keep eating and he explodes back to tiny.

From level 3 on, find the **lunchbox**. Then carrots, cucumbers and strawberries appear, and each bite makes him stronger for the rest of the level: he can unscrew bigger robots, works faster and loses fewer parts when bonked. Five bites is super strong.

## 28 levels, then endless

| | Levels |
| --- | --- |
| Grow big | Play room, Kitchen, Park, Power station, Robot factory, Snowy hill, Candy land, Under the sea, Circus, Space station |
| Help humans | Robot town, City at night |
| Football | Football pitch, Ice hockey |
| Race to the flags | Beach, Volcano |
| Light the lamps | Night camp, Cloud castle |
| Paint the floor | Disco, Rainbow road |
| Hide and seek | Toy shop, Spooky house |
| Rescue baby robots | Jungle, Train yard |
| Bosses | King Clank, Bertha the Bulldozer, The Splitter, Mega Clank |

**Twelve powers:** burp, fly, zap, pretend human, rocket fist, super stomp, ice blast, mega magnet, disco time, bubble, shrink ray and mini helpers. Later levels make them stronger, up to two stars. Once you own more than four, pick which four to bring before each level.

## Files

- `js/levels.js`: levels, powers and difficulty numbers. Start here to tune the game.
- `js/game.js`: rules, input, camera and screens.
- `js/world.js`: level goals, trampolines and other floor pads, bosses, newer powers, darkness.
- `js/art.js`, `js/art2.js`: all drawing (no image files).
- `js/audio.js`: the tunes, and playing sounds and voice.
- `audio/`: sound effects and the robot voice, made by the scripts in `tools/`.
- `sw.js`, `manifest.webmanifest`, `icons/`: what makes it installable and playable offline.

## Run it on your computer

Open `index.html` in a browser. There is nothing to install or build. Opened that way, browsers block the sound files, so you get simple beeps instead. For full sound run `python3 -m http.server` in this folder and open http://localhost:8000.

## Changing what the robot says

Edit the words in `js/`, then remake the voice (needs `pico2wave`, `ffmpeg`, `numpy` and `scipy`):

```
node tools/voice-lines.js | python3 tools/make_voice.py
```

`python3 tools/make_sounds.py` remakes the sound effects. Run it before the voice command, which also writes `audio/list.json`.

## Hosting

`.github/workflows/pages.yml` puts the game on GitHub Pages after every push to the default branch. It needs one setting, once: **Settings > Pages > Build and deployment > Source: GitHub Actions**. If you add a new file or folder for the game, add it to the copy step in that workflow, and to the list in `sw.js`.

## Notes

Fonts are Lilita One and Nunito, under the SIL Open Font License (see `fonts/`). Progress is saved in the browser under `robo-boogie-v1`.
