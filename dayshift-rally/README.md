# Dayshift Rally V2

An original 3D daily driving game with a vehicle collection, unlockable paints, earned Gems and five distinct landscapes.

## Play offline

Open `Dayshift_Rally_V2.html` in Chrome, Edge, Firefox or Safari. No installation or internet connection is needed. The game uses WebGL when available and a lower-detail software renderer otherwise.

## Run with shared leaderboards

Install Node.js 18 or later, extract the archive and open a terminal in the `dayshift-rally` folder.

```sh
npm start
```

Open http://127.0.0.1:8080. No dependency installation is required. For a hosted deployment, use `npm start` and set `HOST=0.0.0.0` with the platform's `PORT` environment variable. See the host's instructions for persistent storage.

The server defaults to `data/records-v2.json`. Set `DAYSHIFT_DATA` to a writable persistent file path when hosting. V2 records use separate storage because course geometry changed. The server rate-limits submissions and validates their shape, but does not independently simulate runs or provide strong anti-cheat protection.

## Garage and Gems

- Start with 150 local Gems.
- Finish today's course for 100 Gems once per day.
- Earn 20 Gems for a new personal best, up to 80 bonus Gems per day.
- Finish a new practice or archive course for 10 Gems, up to 60 per day.
- Buy and equip five vehicle models and six paints in the Garage. All vehicles share the same physics.
- Gems and unlocks are stored in the browser. They have no real-money value and do not sync between devices.

## Maps

The Maps screen offers today's course, five featured landscapes, random practice maps and the date archive. Each landscape has its own palette, scenery, road bends and ramps. Gravel branches offer alternate routes. Only daily and archived course results can be shared through the server. Featured and random map records stay local.

## Controls

| Key | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake or reverse |
| A, D / Left, Right | Steer |
| Space | Jump |
| Shift | Drift |
| Q, E | Air roll |
| G | Restart |
| C | Cycle camera |
| Esc | Pause |

Gamepads and touch controls are supported. The timer starts on the first driving input. Reach the orange gate to finish. Water resets the run.

## Development

```sh
npm test
npm run build
```

The build command regenerates the standalone HTML from `index.html`, `style.css` and `game.js`. Tests cover driving, course generation, garage purchases, rewards and the records API.
