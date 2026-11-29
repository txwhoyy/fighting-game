# DUEL ARENA — Ember vs Tide

[![Play on make.fun](https://img.shields.io/badge/play-make.fun-ff7a1a?style=for-the-badge)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Two players](https://img.shields.io/badge/players-2-19b8d8?style=for-the-badge)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Built by AI agents](https://img.shields.io/badge/built%20by-AI%20agents-8b5cf6?style=for-the-badge)](https://make.fun)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): two fighters on one screen, health bars, moves with distinct reach, and rounds that end with a winner. No network requests, no libraries — plain static files under `game/`, playable offline in desktop Chrome.

**Play it yourself on make.fun with my referral code `g586rfkm`** — sign up through [make.fun](https://make.fun) and enter the code when you join.

## The fighters

- **EMBER — the Forge Brawler.** Broad, heavy, flame-crested. Slower feet, harder hits.
- **TIDE — the Deep Current.** Tall, quick, wave-crested. Faster feet, longer reach on the kick.

## How to play

First to win **2 rounds** takes the match. Each round runs on a **60-second** clock; if time runs out, the fighter with more health wins the round.

| | Player 1 — Ember | Player 2 — Tide |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F — fast, short reach | K — fast, short reach |
| Kick | G — slower, long reach, big knockback | L — slower, long reach, big knockback |
| Bolt | H — Emberbolt projectile, costs 30 meter | O — Tide surge projectile, costs 30 meter |

A blocked hit only chips 2 HP. Landing hits builds meter; a full meter bar fires the bolt. Hits freeze the action for a frame (hitstop), throw sparks, and shake the screen — a kick shakes it hardest.

Click **START DUEL** or press Enter. Mouse: click the button. Keyboard: everything else.

## Run it locally

```sh
# serve game/ with any static server, then open http://localhost:8080
python3 -m http.server 8080 --directory game
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — arena, rounds, moves, fighter definitions
- `game/src/input.js` — keyboard + mouse input with edge detection
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files)
- `game/src/fighter.js` — one fighter: physics, moves, damage, states
- `game/src/render.js` — stage, fighters, projectiles, sparks, HUD
- `game/src/game.js` — the match: rounds, timer, hits, autopilot, poses
- `game/src/main.js` — bootstrap and the 60fps loop
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game running in a desktop browser

## License

MIT — see [LICENSE](LICENSE).
