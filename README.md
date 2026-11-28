# ☕ Bug and Brew – Phase 1

Bug and Brew is an interactive 3D web game built with **Vue 3**, **Three.js**, and an **Express.js** backend.

---

## 🎮 Game Flow & Features

1. **Character Profile Setup (3D)**:
   - Interactive 3D Developer Avatar preview on a rotating pedestal (drag to rotate).
   - Customize Name (e.g., *BugHunter*, *CoffeeNinja*).
   - Choose Avatar Identity: **Male Dev 👨‍💻** (hoodie & quiff) or **Female Dev 👩‍💻** (jacket & ponytail).
   - Custom outfit and helmet/headphone color palettes.

2. **Bike Ride to the Office (60-Second Challenge)**:
   - Full 3D third-person motorbike riding experience.
   - 3D motorcycle with turning lean physics, spinning wheels, headlight beam, and exhaust.
   - Dynamic 4-lane city highway with traffic (sedans, yellow cabs, delivery vans).
   - Floating coffee cup pickups ☕ that grant **Nitro Speed Boost** and immunity shield.
   - Audio feedback: engine hum, horn honking, crash impact, and coffee pickup chimes via Web Audio API.
   - Controls:
     - `A` / `D` or `◀` / `▶`: Steer lanes
     - `W` / `▲` / `Space`: Accelerate / Boost
     - `S` / `▼`: Brake
     - `H`: Honk Horn
     - On-screen touch/click control overlay for mobile & casual players.

3. **Office Entry & Lift Sequence**:
   - Arrive at the prestigious **Bug & Brew HQ** Tower.
   - Ground floor lobby reception & elevator bay.
   - Interactive **"Call Elevator ⬆"** button with realistic floor indicator countdown and elevator "Ding!".
   - Step inside the elevator, doors slide closed.
   - Express ascent sequence to **Floor 42 (Dev Penthouse)** with ambient elevator music.
   - Doors slide open into the bustling office floor.

4. **Reward System**:
   - Reaching the office within the 1-minute limit awards gold coins:
     - **Base Arrival**: `+350 Coins`
     - **Speed Bonus**: `+10 Coins` per remaining second
     - **Coffee Gathered**: `+40 Coins` per cup
     - **Clean Commute**: `+100 Coins` if zero traffic bumps
   - Confetti celebration burst & animated coin tally.
   - Global Leaderboard showing top commute times and coins.

---

## 🚀 Quick Start Instructions

### 1. Start the Backend API (Port 4000)
```bash
cd backend
node server.js
```
The API runs at `http://localhost:4000`.

### 2. Start the Frontend Dev Server (Port 3000)
In a separate terminal:
```bash
cd frontend
npm run dev
```
Open **`http://localhost:3000`** in your browser to play!

---

## 📁 Project Structure

```
ai-game/
├── backend/                  # Node.js + Express.js API
│   ├── package.json
│   ├── server.js             # Profiles, session tracking, rewards, leaderboard
│   └── data.json             # Persistent game storage
├── frontend/                 # Vue 3 + Three.js Application
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.js
│       ├── App.vue           # State machine & HUD
│       ├── style.css         # Cyber-coffee glassmorphism styles
│       ├── audio/
│       │   └── soundManager.js # Pure Web Audio synthesizer
│       └── components/
│           ├── CharacterCreator3D.vue  # 3D Avatar customizer
│           ├── BikeRide3D.vue          # 3D Motorbike traffic commute
│           ├── OfficeLiftSequence.vue  # 3D Lobby, Lift call & ascent
│           └── RewardModal.vue         # Coin reward calculation & leaderboard
└── README.md
```
