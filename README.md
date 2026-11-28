# ☕ Bug and Brew – Complete Player Guide & Manual

**Bug and Brew** is an interactive, full-stack 3D engineering game built with **Vue 3**, **Three.js**, and an **Express.js** backend. Experience a developer's day: from the high-speed morning motorcycle commute dodging city traffic, to parking at Bug & Brew HQ, riding the elevator to Floor 42, navigating to your workstation, triaging blocker Jira tickets, taking GTA-style live calls, buying energy drinks at the vending machine, and debugging real-world software engineering bugs.

---

## 🎮 How to Play (Step-by-Step Instructions)

### 1. Character Profile Setup
- **Rotate & Inspect**: Drag the 3D developer character on the pedestal to rotate 360°.
- **Choose Gender Identity**: Select **Male Dev 👨‍💻** (hoodie, quiff & headset) or **Female Dev 👩‍💻** (jacket, ponytail & glasses).
- **Customize**: Pick your outfit color palette and headphone/helmet accent color.
- Enter your nickname and click **"Start Bike Commute ➔"**.

---

### 2. The Morning Commute (60 Seconds)
Navigate through city traffic to reach the office before your morning standup starts!

| Action | Keyboard Controls | On-Screen Controls |
| :--- | :--- | :--- |
| **Steer Left** | `A` or `◀ Left Arrow` | `◀` Button |
| **Steer Right** | `D` or `▶ Right Arrow` | `▶` Button |
| **Accelerate / Boost** | `W` or `▲ Up Arrow` or `Space` | `🚀 BOOST` Button |
| **Brake** | `S` or `▼ Down Arrow` | `🛑 BRAKE` Button |
| **Honk Horn** | `H` | `📢 HONK` Button |

- **GPS Radar Minimap**: Follow the bottom-left circular radar showing your GPS route line to the tower.
- **Coffee Pickups ☕**: Ride through floating coffee cups on the road to gain temporary **Nitro Boost & Invincibility Shields**.

---

### 3. Office Parking Bay & Elevator Sequence
- **Parking**: At 1000m, slow down and enter the Bug & Brew VIP parking lot gate. Press **`P`** or click **"Park Bike"** to dismount.
- **Lobby**: Walk into the lobby and click **"Call Elevator ⬆"**.
- **Elevator Ride**: Wait for the chime (*Ding!*), step inside, and ride up to **Floor 42 (Dev Penthouse)**.

---

### 4. Role Selection & Office Navigation
- **Select Role**: Choose your engineering rank (**Intern**, **SDE 1**, **SDE 2**, **SDE 3**) and tech stack (**Python 🐍**, **JavaScript ⚡**, **Java ☕**, **C++ ⚙️**).
- **Blue Navigation Path**: Follow the luminous blue chevrons on the carpet leading directly to your desk.
- **Controls**: Walk with `W / A / S / D` or click **"🏃 Fast-Walk to Assigned Desk ➔"**.
- **Sit Down**: Once in front of your desk, press **`G`** or click **"Sit Down at Desk"** to power on your dual monitors.

---

### 5. Breakroom Vending Machine & Energy System
- **Developer Energy Meter**: Displays on the top header (0–100%). Completing tasks and commuting consumes energy.
- **Visit Vending Machine**: Press **`V`** or click the Breakroom machine / Energy HUD pill:
  - 🍵 **Hot Chai Tea** (15 Coins, +20 Energy)
  - ☕ **Bug & Brew Espresso** (30 Coins, +45 Energy)
  - ⚡ **Cyber Surge Nitro** (50 Coins, +80 Energy)
  - 🍫 **Protein Granola Bar** (20 Coins, +25 Energy)
- Consuming items restores your stamina immediately!

---

### 6. Debugging Tickets & GTA-Style Live Calls
- **Daily Standup**: Click **"Daily Standup"** tab and click **"Share Daily Update"** to claim a **+200 coin sprint bonus**.
- **Ticket Queue**: Select tickets (`TICK-101`, `TICK-201`, etc.) to view QA bug reproduction summaries.
- **Code Debugger**: Inspect the buggy code snippet and choose the correct architectural patch option.
- **Run Tests**: Click **"▶ Run Test Suite"** to execute automated unit and integration tests (`pytest` / `jest` / `mvn test` / `gtest`).
- **Deploy**: Once green, click **"🚀 Deploy Fix & Close Ticket"** to merge PRs to main.
- **GTA Live Calls**: When your smartphone rings in the bottom-right, click response options to update **Priya (QA)** and **Marcus (PM)**.

---

### 7. Win vs "You're Fired!" System
- **Promotion Clearance (Win)**: Complete all sprint tickets before the countdown timer expires to receive Tier **S**, **A**, or **B** ratings and massive coin rewards (up to **10,000+ Coins**).
- **Termination Notice (Fired)**: If the timer runs out before tickets are resolved, management issues a dramatic **"YOU'RE FIRED!"** termination notice. You can re-apply immediately to restart the workday.

---

### 8. Multiplayer Mode
- Click the **`🌐 Multiplayer`** button in the top header.
- Browse live local Wi-Fi / online sessions (`Sprint 42 War Room`, `Open Office Bug Bash`).
- Host custom sessions or join existing rooms with room codes.
- Chat with your team using free-form text or quick-callout buttons (*"Need help with this bug!"*, *"Can you review my code?"*).

---

## 🚀 How to Run the Game

### Terminal 1 — Start Backend API:
```powershell
cd d:\game-shiv\ai-game\backend
node server.js
```
*(Runs at `http://localhost:4000`)*

### Terminal 2 — Start Frontend Server:
```powershell
cd d:\game-shiv\ai-game\frontend
npm run dev
```

Open **`http://localhost:3000`** in your browser!
Click **📖 How to Play** in the top header at any time during gameplay to view controls.
