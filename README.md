# makefun-tideledger-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/RenaLarsy/makefun-tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/RenaLarsy/makefun-tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger** — a day of fishing on Glasswater Bay. Charge the cast and release in the gold, sink the lure to the depth fish are feeding at, then strike the dive fast: the bite needle sweeps Perfect → Good → Late, and a streak of fast hooksets raises what every catch sells for. Once hooked, read the fish, not just the line — steady pullers surge long, dash-and-rest fish burst and then rest while you reel hard, and deep divers pull harder the deeper they sound, each telegraphing its surge three-quarters of a second ahead. Hold to reel, release through surges, keep tension in the green until it tires. Three spots (Lantern Dock, Reed Maze, the Deep Channel), five times of day, rolling weather, and a four-phase tide cycle (Low → Flood → High → Ebb, turning every cast) that favours a spot with faster bites and +15% on the sale, shifts the depth fish feed at, and visibly moves the waterline against the dock posts, twelve invented species from Copper Sprat to the Pale Leviathan, a Lantern Tournament day-goal (Bronze 250 → Silver 600 → Gold 1200 coins, each paying a bonus purse, progress bar always on screen), spot mastery stars that raise sale prices where you have landed fish, Epic/Legendary encounter banners showing the coins on the line, a catch card that prices every multiplier line by line, a catch ledger with a species journal, quests, and a tackle shop where rods, reels, line and lures genuinely change the cast and the fight. Keyboard, mouse and touch; synthesized sound, no assets, no network.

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
- **Bite & strike streak** — nibbles tease; on the big dive the bobber goes under and the timing needle sweeps Perfect (gold) → Good → Late. Perfect/Good strikes build a streak worth +8% on the sale each (a Perfect adds ×1.15 more, shown in the HUD chip and on the catch card); a Late strike, a miss, or a lost fish ends the streak.
- **Fight styles** — every species fights its own way, named on the tension meter with a tell ring over the fish before each surge: steady pullers (long surges, give line early), dash-and-rest (violent bursts, then a resting window to reel hard), deep divers (sound toward the floor and pull harder deep — work them back up in the green).
- **Fight** — hold to reel (tension rises), release to give line. Green zone tires the fish; red snaps the line, long slack shakes it free. Surges are telegraphed — ease off.
- **Spots & day** — 1/2/3 change spot; each cast moves time from dawn to lantern night and weather rolls in, changing who is hungry.
- **Tide cycle** — Low → Flood → High → Ebb, one phase per cast (HUD chip shows the phase, the favoured spot and what turns next; a 🌊 badge marks the favoured spot's tab). The favoured spot bites faster and pays +15% (priced on the catch card); each phase shifts feeding depth (the depth gauge's green band rides it) and moves the waterline and dock tide gauge. Low favours Lantern Dock, Flood and Ebb the Reed Maze, High the Deep Channel — where rare fish also move more.
- **Tournament & mastery** — every coin earned fills the Lantern Tournament bar toward the next medal purse; landing fish at a spot earns mastery stars there (+5/12/22% sale). Epic and Legendary hookups open with an encounter banner and gold aura rings, and the fight meter shows the coins on the line.
- **Ledger & shop** — J for the day ledger and species journal, B for gear, Q swaps lure, H help, P pause, M mute.

## Structure

- `game/src/species.js` — spots, times, weather, species with fight styles, lures, gear, quests (all data)
- `game/src/state.js` — day state and the rules that read it (feeding fish, tension zone, strike grading and streak multiplier, catch value)
- `game/src/render.js` — sky, water, dock, angler, rod, line, weather
- `game/src/fish-art.js` — procedural per-species fish drawing
- `game/src/hud.js` — meters, catch card, ledger, shop, help
- `game/src/main.js` — input and the cast → bite → fight loop
- `game/src/audio.js` — synthesized sound, no audio files
- `main.ts` — hands the game in with the vendored dossier builder

---

<sub>Entered on [make.fun](https://make.fun/?ref=b8gkzp92&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
