# Dayshift Rally

An original, dependency-free 3D daily driving game inspired by Hoone.

## Play immediately

Open `Dayshift_Rally.html` in a current Chrome, Edge, Firefox or Safari browser. No installation or internet connection is required. WebGL is used when available. A lower-detail software renderer is provided as a fallback.

## Run with shared records

Install Node.js 18 or later, extract the source archive and open a terminal in the project folder.

```sh
npm start
```

Open http://127.0.0.1:8080. No package installation is needed. The included server stores shared daily records in `data/records.json`. Other players connected to the same server can race the saved ghosts. To serve on a trusted local network, set `HOST=0.0.0.0` and optionally `PORT` before starting. On Windows Command Prompt use `set HOST=0.0.0.0`. On PowerShell use `$env:HOST="0.0.0.0"`. Use a production reverse proxy and appropriate abuse protection before making the server public. The server validates the shape of submissions and rate-limits requests, but it does not independently simulate runs or provide strong anti-cheat protection.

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

Gamepads and touch buttons are also supported. Start from the menu or press a driving key. The timer starts on the first driving input. Reach the orange gate to finish. Water resets the run.

## Features

- Deterministic daily courses that rotate at 23:00 Europe/Berlin time
- Random practice maps and a date archive
- Hills, ramps, rivers, bridges, scenery and off-road driving
- Fixed-step vehicle physics, jumps, drifting and three camera views
- Recorded ghost cars and replay playback with a timeline
- Local best times, shared records with the included server, and saved settings
- Optional engine sound and touch controls

## Development

```sh
npm test
npm run build
```

The build command regenerates the standalone HTML from `index.html`, `style.css` and `game.js`. Tests cover a complete simulated drive, restart, deterministic maps and the records API.
