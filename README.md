# Ember Clash — Two-Player Fighting Game

[![Ember Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kongkong070/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kongkong070/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game in the browser, played on one keyboard.
Kira the Ember Fox faces Bram the Stone Badger on a sunset dojo rooftop —
first to two rounds wins.

## How to play

| | Player 1 — Kira | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump / Crouch | W / S | ↑ / ↓ |
| Jab / Kick | F / G | , / . |
| Heavy / Uppercut | H / R | / / Right Shift |
| Special | T | ' |
| Block (hold) | E | Right Ctrl |

- **Jab** is fast and short; **kick** reaches further; **heavy** hits hardest
  but recovers slowly; **uppercut** launches upward.
- Landing and taking hits builds your meter. At 50, your **special** is ready:
  Kira fires an Ember Bolt fireball, Bram charges in with a Stone Rush.
- Holding block stops most damage (a little chip gets through).
- Rounds last 60 seconds; a K.O. or the higher health when time runs out
  takes the round. First to 2 rounds wins the match.

## Feel

Hits freeze the action for a few frames, sparks burst at the impact point,
heavy hits shake the screen, and every move has its own synthesized sound —
no audio files, all WebAudio.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network requests, no build step:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` — the page, canvas only
- `game/src/config.js` — constants, fighter definitions, the move table
- `game/src/input.js` — two players on one keyboard
- `game/src/fighter.js` — fighter physics, states, attacks, blocking
- `game/src/projectiles.js` — fireballs and hit sparks
- `game/src/audio.js` — synthesized sound effects
- `game/src/render.js` — stage, fighters, HUD, banners
- `game/src/main.js` — the match loop, rounds, timer, shot modes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`

## Screenshots

`?shot=start` shows the title screen, `?shot=play` a mid-fight hit,
`?shot=end` a round won by K.O.
