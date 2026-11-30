# Emberkeep

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Pouuk/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Pouuk/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberkeep** is a 2D top-down survival game, built for [make.fun's best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200). You are Wren, keeper of the last ember-shrine in a small valley. Survive 5 days.

- **Gather by day** — chop trees, mine stone, pick berries, collect ember shards and fiber.
- **Build by dusk** — campfires (light, warmth, cooking), wooden walls (block wolves), torches (portable light), cooked meals.
- **Hold the fire at night** — shade-wolves hunt in the dark and will not step into firelight. A slain wolf drops ember: fight at night for fuel.
- **Day/night rhythm** — ~90 s days, ~45 s nights, with dusk warnings, rain showers, fog, fireflies and a sun/moon clock.
- **Health + hunger** — cold bites away from firelight, hunger drains, berries and cooked meals restore it.
- **Win** by surviving 5 days ("The vale endures"); death ends the run with a days-survived count and a restart.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then http://localhost:8080). No network, no assets to download — plain canvas, synthesized WebAudio only.

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse click | Chop / gather / attack toward the mouse |
| E | Eat a berry (or a meal) |
| Q | Eat a cooked meal |
| F / G | Campfire / wall — then click the ground to place |
| T | Craft a torch |
| M | Cook a meal (near a fire) |
| 1 / 2 / 3 | Axe / spear / torch |
| Space | Dodge-roll (also starts the game) |
| P / Esc | Pause · N: mute |

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning · `random.js` — seeded RNG · `input.js` — keyboard + mouse
- `game/src/world.js` — valley generation · `player.js` — movement, tools, vitals
- `game/src/wolves.js` — threat AI · `game/src/gather.js` — harvesting + inventory
- `game/src/craft.js` — recipes + building · `game/src/daynight.js` — cycle + weather
- `game/src/audio.js` — WebAudio synth · `game/src/render.js` — procedural canvas art
- `game/src/hud.js` — HUD, craft panel, screens · `game/src/shots.js` — `?shot=` poses
- `game/src/main.js` — game loop + state machine
- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `screenshots/` — four real renders of the game: day, night, crafting, combat

## License

MIT — see [LICENSE](LICENSE).
