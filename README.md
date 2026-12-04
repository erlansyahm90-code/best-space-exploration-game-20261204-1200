[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/erlansyahm90-code/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/erlansyahm90-code/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# LASTLIGHT SURVEY

**LASTLIGHT SURVEY: 9 named charters, 9 sites, 3 crew, 40 sols before Veyra dies, fuel priced per AU, every discovery logged.**

An entry for make.fun's [best-space-exploration-game-20261204-1200](https://make.fun/c/best-space-exploration-game-20261204-1200) competition.

The star **Veyra** is dying. In **40 sols** its light goes out forever. You are Captain **Mara Ilves** of the survey ship **SV Kestrel**, flying out of **Stasiun Akar** with Engineer **Dara Voss** and Navigator **Ren Okafor**, to map **9 named sites** in three reaches and stamp **The Nine Charters** before the dark.

## How to play

- **Click a site** on the star map (or in the site list) — the **MENGAPA RUTE INI?** panel shows the exact arithmetic: fuel out and back at the per-AU rate, sols, scan hazard vs hull, and Data per unit of fuel.
- **Fly** (F), then **hold SPACE** (or the scan button) to keep the signal needle in the green band until the scan completes.
- Every discovery lands in the **Ship's Log** and stamps its Charter. Survey Data rides in the cargo — **dock at Stasiun Akar** to bank it, refuel, and repair.
- Spend banked Data in the **shop** (B) on named upgrades — Tangki Cadangan, Pemindai Dalam, Perisai Lambung, Mesin Ion — to reach the Outer Reach.
- **Win:** stamp all 9 Charters before Sol 40. **Lose:** Veyra dies at Sol 40, or the Kestrel's hull fails. Score = banked Data × sites mapped.

Drag to orbit the map, mouse wheel to zoom. Keys: F fly, R return home, B shop, M sound, 1–9 select a site, Space hold to scan.

## Play it

Open `game/index.html` in desktop Chrome (serve `game/` with any static server, e.g. `node serve.ts`), or play at the GitHub Pages site for this repository. The game is static files only — no network requests. Sound is synthesized live with WebAudio; Three.js is vendored under `game/vendor/`.

## Layout

- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `game/index.html` — the page
- `game/src/data.js` — crew, sites, charters, upgrades
- `game/src/state.js` — the numbers: fuel, sols, Data, hull, route maths
- `game/src/scene.js` — the Three.js star map, Veyra, sites, the Kestrel
- `game/src/flight.js` — route plotting and flying
- `game/src/scan.js` — the scan minigame
- `game/src/ui.js` — HUD, WHY panel, Ship's Log, charters, shop
- `game/src/audio.js` — synthesized WebAudio sound
- `game/src/shots.js` — deterministic `?shot=` setups for the screenshots
- `game/src/main.js` — bootstrap and game loop
- `screenshots/` — four real renders of the game's own code

## License

MIT — see `LICENSE`.
