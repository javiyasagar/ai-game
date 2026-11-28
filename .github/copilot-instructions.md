# Bug and Brew Workspace — GitHub Copilot Instructions

The full workspace rules live in [AGENTS.md](../AGENTS.md) and [README.md](../README.md).

## Project Overview
**Bug and Brew** is a full-stack 3D engineering game built with:
- **Backend (`backend/`)**: Node.js + Express.js API, challenges database (`challenges.js`), persistent session and leaderboard storage (`data.json`), vending and multiplayer routes.
- **Frontend (`frontend/`)**: Vue 3 + Three.js + Vite application, 3D character preview, 3D bike commute with minimap and parking, 3D elevator, 3D office with blue path, dual-screen workstation, and Web Audio API synthesizer.

## Hard Rules
- Maintain clean separation between `backend/` and `frontend/`.
- Ensure real-time 3D performance in Three.js and WebGL.
- Support real-world coding challenges across Python, JavaScript, Java, and C++ for Intern, SDE 1, SDE 2, and SDE 3.
- All API routes (`/api/profile`, `/api/game/*`, `/api/phase2/*`, `/api/vending/*`, `/api/multiplayer/*`) must return structured JSON.
