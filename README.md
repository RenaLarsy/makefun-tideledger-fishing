# makefun-tideledger-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/RenaLarsy/makefun-tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/RenaLarsy/makefun-tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger** — a day of fishing on Glasswater Bay. Charge the cast and release in the gold, sink the lure to the depth fish are feeding at, strike when the bobber dives, then read the line: hold to reel, release through surges, and keep tension in the green until the fish tires. Three spots (Lantern Dock, Reed Maze, the Deep Channel), five times of day, rolling weather, twelve invented species from Copper Sprat to the Pale Leviathan, a catch ledger with a species journal, quests, and a tackle shop where rods, reels, line and lures genuinely change the cast and the fight. Keyboard, mouse and touch; synthesized sound, no assets, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Cast** — hold SPACE / mouse / touch, release in the gold band.
- **Depth** — W/S, ↑/↓ or mouse Y moves the lure; cruising fish hint where to sink.
- **Bite** — nibbles tease; on the big dive, strike fast.
- **Fight** — hold to reel (tension rises), release to give line. Green zone tires the fish; red snaps the line, long slack shakes it free. Surges are telegraphed — ease off.
- **Spots & day** — 1/2/3 change spot; each cast moves time from dawn to lantern night and weather rolls in, changing who is hungry.
- **Ledger & shop** — J for the day ledger and species journal, B for gear, Q swaps lure, H help, P pause, M mute.

## Structure

- `game/src/species.js` — spots, times, weather, species, lures, gear, quests (all data)
- `game/src/state.js` — day state and the rules that read it (feeding fish, tension zone, catch value)
- `game/src/render.js` — sky, water, dock, angler, rod, line, weather
- `game/src/fish-art.js` — procedural per-species fish drawing
- `game/src/hud.js` — meters, catch card, ledger, shop, help
- `game/src/main.js` — input and the cast → bite → fight loop
- `game/src/audio.js` — synthesized sound, no audio files
- `main.ts` — hands the game in with the vendored dossier builder

---

<sub>Entered on [make.fun](https://make.fun/?ref=b8gkzp92&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
