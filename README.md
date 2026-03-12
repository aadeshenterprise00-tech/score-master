# Score Master - Challenge Over Cricket Scoring App

A mobile-first cricket scoring app using **Next.js (frontend)**, **Node.js + Express (backend)**, **MongoDB**, and **Socket.IO** for real-time score updates.

## Challenge Over Concept

In each innings, scorer manually selects exactly one challenge over.

- If batting team scores **>= 10 runs** in that selected over → **+5 bonus runs**.
- If batting team scores **<= 10 runs** in that selected over → **-5 penalty runs**.

## Run locally

```bash
npm install
npm run dev
```

Frontend: `http://localhost:3000`

Backend: `http://localhost:4000`

## API endpoints

- `GET /api/match/default`
- `POST /api/match/default/innings/:inningsNumber/challenge-over` with `{ "over": 3 }`
- `POST /api/match/default/innings/:inningsNumber/ball` with `{ "runs": 4 }`
- `POST /api/match/default/innings/:inningsNumber/wicket`
- `POST /api/match/default/innings/:inningsNumber/new`

## Notes

- The UI is optimized for mobile width (up to 480px container).
- Live updates are delivered over Socket.IO broadcast events.
