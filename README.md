# Lantern Leap

**A tiny night-sky jumping game.** Hold to gather starlight, release to soar, and land on the next floating lantern.

[Play it live](https://asmirrr.github.io/lantern-leap/) · [Report an issue](https://github.com/asmirrr/lantern-leap/issues)

![Lantern Leap — a tiny night-sky game](assets/preview.svg)

## How to play

1. **Hold** anywhere on the sky, or press `Space`, to charge a jump. A dotted arc shows where you will land.
2. **Release** to jump. A longer hold sends Lumi higher and farther.
3. **Land** on the next lantern. Land near the middle for a **Perfect** landing, worth 2 points and a place in your streak.

Each lantern is worth 1 point, plus 1 bonus point for a Perfect landing. Lanterns get smaller and the gaps grow wider the farther you travel. Your best score is saved in your browser.

## Play on your phone

Open the live link and hold anywhere on the screen to charge, then lift your finger to jump. The layout and touch controls work in portrait and landscape.

## Run it locally

There is no build step and there are no dependencies. Serve this folder with any static file server:

```bash
npm start
# or
python3 -m http.server 3002
```

Then open <http://localhost:3002>.

## How it is made

- **One `<canvas>`, drawn from scratch.** Sky, aurora, parallax stars, moon, cloud sea, glowing lanterns, particles, and Lumi the fox are all drawn in real time with the Canvas 2D API.
- **Fair procedural levels.** Each new lantern is placed by solving the jump physics backward, so every gap is reachable. While you charge, the game simulates the jump and draws the dotted arc, landing ring, and a Perfect indicator.
- **Feel.** Squash-and-stretch jumps, charge sparks, landing puffs, floating score text, screen shake, saved best score, and a soft bell when a Perfect streak grows.
- **Sound without files.** All chimes and jump sounds are synthesized with the Web Audio API. Toggle them with the speaker button or `M`.
- **Lightweight.** No frameworks, no trackers, no build step. The only external request is the Fraunces and Outfit web fonts from Google Fonts; everything else is local.

## Project layout

```text
index.html          Start screen, HUD, game-over card
style.css           Responsive glass UI, typography, animations
js/
  core.js           Constants, DOM refs, view, sound, saved best, state
  game.js           Physics, level generator, effects, game flow
  scene.js          Background and world drawing
  main.js           Update loop, input, boot
assets/
  favicon.svg
  preview.svg       README cover art
```

## Accessibility

- Keyboard controls: `Space` starts the game and charges/releases a jump; `Enter` also starts; `M` toggles sound.
- The start screen and game-over card use real buttons, headings, and readable text.
- Motion is reduced when the system's "reduce motion" setting is on.

## License

MIT © Muhammad Asmir Khan. See [LICENSE](LICENSE).
