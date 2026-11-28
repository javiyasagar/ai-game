# Bug and Brew Workspace Rules (Antigravity)

Source of truth: `AGENTS.md` and `COMMON_RULES.md` at the workspace root, plus `backend/` (Node.js + Express.js API) and `frontend/` (Vue 3 + Three.js). Read them at the start of every task.

## Workspace Layout
- `backend/`: Express.js server, challenges database (`challenges.js`), persistent session and leaderboard storage (`data.json`), vending and multiplayer routes.
- `frontend/`: Vue 3 + Three.js application, 3D character preview, 3D bike commute with minimap and parking, 3D elevator, 3D office with blue path, dual-screen workstation, and audio synthesizer.

## Hard Rules
- Always maintain frontend and backend separation.
- Keep the game loop smooth, interactive, and responsive with Three.js rendering and Web Audio API audio synthesis.
- Ensure all API endpoints (`/api/profile`, `/api/game/*`, `/api/phase2/*`, `/api/vending/*`, `/api/multiplayer/*`) maintain clean JSON request/response contracts with proper error handling.
