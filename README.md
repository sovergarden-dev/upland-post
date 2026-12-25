# KITEWAY · Move 1 Bridge to Bring 3 Yak Herds Home

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sovergarden-dev/upland-post/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sovergarden-dev/upland-post/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

You can fly across the gorge. Your yaks need a road. Ring for the three herds in any order, then work the brass looms to move the valley’s one woven bridge. Bell can descend by either hillside. Orchard can take the eastern road past the falls. A herd commits when its leader reaches the fork, and the last calf must clear the weave before the winch will turn again.

## Run it

````sh
node serve.ts
````

Open `http://localhost:8080` in desktop Chrome. Node 22.18 or later serves the game directly. The static site also runs from any HTTP server rooted at `game/`.

| Control | Action |
| --- | --- |
| WASD · Shift | Walk relative to the camera, or hold Shift to run |
| Drag the mouse · left/right arrows | Look around. Double-click the field for continuous mouse look |
| Space | Jump, then tap again in the air to open or fold the kite. Circle in the rising leaves to gain height |
| F | Call a herd at its pen or pull the counterweight at Falls |
| Hold E | Wind the bridge to the highlighted crossing. Release early to cancel |
| M · click | Open the trail map and pin a landing or destination |
| Esc · ? | Pause, see the controls, resume or confirm a fresh run |

The Orchard detour shown at the loom is its estimated extra travel time. While Orchard walks, Mill can cross. Each herd lights one line of lanterns at Home. The timer stops when the third herd’s last calf arrives. The valley stays open for exploration.

## Revisit the three frames

Keep the local server running. In a second terminal, print a replay URL for one of these frames and open it in Chrome. The replay starts at Home and feeds the recorded keys and mouse turns through the normal controls at 60 ticks per second. It holds at the chosen tick. Click the field to continue playing.

````sh
node replay.ts 1-weave.jpg
node replay.ts 2-falls.jpg
node replay.ts 3-home.jpg
````

| Frame | Where to look |
| --- | --- |
| `1-weave.jpg` | At the Home winch, Bell is home and the shepherd diverts Orchard to give Mill the bridge |
| `2-falls.jpg` | From the kite above the downstream bend, the Orchard herd takes the raised cave steps |
| `3-home.jpg` | From the south courtyard, the final calf reaches the horn gate below three lines of lanterns |

The starting conditions, input sequence, tick for each frame and capture settings are in [shots.json](shots.json). The three originals are unedited browser JPEGs at 1280×800 pixels.

## Export

Choose an empty destination. In PowerShell, run from the repository root.

````powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path (Get-Location) 'out'
node main.ts
````

The exporter checks the three frame names and dimensions, copies `game/` and `screenshots/`, and writes `dossier.json` with the kit’s official library. Geometry, paths, costumes and sound effects are created locally. The renderer is the unmodified [Three.js 0.160.1 distribution](https://www.npmjs.com/package/three/v/0.160.1), distributed under the [MIT license](game/vendor/THREE-LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
