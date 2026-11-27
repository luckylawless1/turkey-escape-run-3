# Turkey Run 3: The Great Thanksgiving Breakout — River Run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/luckylawless1/turkey-escape-run-3/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/luckylawless1/turkey-escape-run-3/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A complete, original turkey escape game that plays offline in a desktop browser from its own files. Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC. Version 3 of the entry: four stages, stealth haystacks, a dash with stamina, a farmer who hunts, searches and chases, his dog Buster, river streams, and cranberries that trigger a FEAST RUSH.

Play on make.fun: https://make.fun/r/sv4ravjn — or play the game right here from this repo.

## The game

You are a turkey, and Thanksgiving is coming. The farmer is right behind you with his carving knife — and now his dog Buster is loose too — and the only way out is the river gate, 1400 metres across the farmyard, the kitchen yard, the forest edge and the moonlit river at dusk. Jump the fences and hay bales, time your jumps past the ovens' fire bursts, dodge the knives he throws (and the ones that rain from the sky), outrun the pumpkins rolling at you, jump Buster when he lunges, and leap the river streams.

What v3 adds over v2:

- **Four stages that grow harder** — the farmyard (fences, hay bales), the barn & kitchen yard (ovens with telegraphed fire bursts, knife rain), the forest edge (rolling pumpkins, mud, faster knives), and the new moonlit river stage (streams to jump, reeds and willows, fireflies, the moon overhead) — each with its own palette, a stage card and a stage bonus. The run is now 1400 metres.
- **Buster, the farmer's dog** — a second chaser with his own AI: he trails a few metres back, winds up with a bark (which hurries the farmer up behind you), then lunges at the turkey. Jump him like any other hazard — but he keeps coming back, lunging faster in the last stage.
- **Cranberries and FEAST RUSH** — grab 3 cranberries and the turkey feasts: 8 seconds of double points, with a golden glow and a fanfare. The cranberry meter sits under the score in the HUD.
- **River streams** — strips of water across the path in stage 4: land in one and you take a soaking hit.
- **Hide in the haystacks** — dive in with ↓ when the farmer is far and he loses your trail; dive in under his nose and he stops, squints ("?"), walks up and searches the stack — burst out with Jump or Shift before he finishes digging, or you are dinner.
- **Dash with stamina** — Shift / X spends stamina for a burst of speed that opens the gap; sprinting with → drains it, easing off with ← refills it faster. Feathers top it up.
- **A farmer with a memory** — he trails, grows suspicious, searches, and gives chase for a few seconds when you burst out under his nose, throwing knives fast until he tires and falls back.
- **Combos and new pickups** — chained pickups multiply points up to x5; corn for score, feathers for stamina, pie slices heal a heart, and a golden wishbone grants a shield that eats one hit.
- **More juice** — screen shake, dust and feather particles, floating score text, squash-and-stretch, speed lines while dashing, a feather trail while dashing, a red warning when he is right behind you, a "BUSTER IS ABOUT TO LUNGE" warning, fireflies and a moon in the river stage, and a synthesized music loop that quickens in the last stage.
- **HUD:** score, combo, 3 hearts, stamina bar, distance progress bar with stage ticks, the farmer's gap marker, and the stage name.

**Controls:** Space / ↑ / click to jump (tap again mid-air to flap), Shift / X to dash, ↓ near a haystack to hide, ← / → to ease off / sprint, P to pause, R to restart, Enter to start, M to mute. Jump Buster when he winds up to lunge; jump the streams in stage 4.

**End screens:** ESCAPED when you reach the river gate, CAUGHT when the farmer grabs you or you take three hits — both with your run stats and a restart button. Best score is kept on the machine.

**Sound:** synthesized WebAudio only — jump boop, flap, dash whoosh, corn pops that rise with the combo, feather chime, pie munch, wishbone fanfare, knife whoosh, hurt squawk, spotted sting, stage-clear jingle and escape fanfare, over a plucked A-minor loop. No audio files.

## Play it

The game is static files under `game/` — no build step, no network. Serve the folder with anything static, for example:

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded random generator
- `game/src/audio.js` — synthesized WebAudio sounds + music loop
- `game/src/input.js` — keyboard + mouse
- `game/src/farmer.js` — farmer AI: trail, suspicious, search, chase
- `game/src/world.js` — stage zones, spawn patterns, knives, pumpkins, streams, particles
- `game/src/dog.js` — Buster's AI: trail, windup, lunge, tired
- `game/src/physics.js` — turkey movement, dash, hide, collisions, pickups
- `game/src/render.js` — all canvas art: sky, farm, turkey, farmer, hazards
- `game/src/hud.js` — HUD, title, stage cards, pause and end screens
- `game/src/main.js` — state machine, frame loop, screenshot shot mode
- `main.ts` — the handover program; `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — 4 real renders of the game (title, chase, hide, escaped)
