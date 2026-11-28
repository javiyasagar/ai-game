<template>
  <div class="instructions-overlay">
    <div class="instructions-modal glass-card">
      <div class="modal-header">
        <div class="header-left">
          <span class="guide-tag">GAMEPLAY MANUAL</span>
          <h2>☕ How to Play: Bug & Brew</h2>
          <p>Your complete guide to surviving the commute and mastering the engineering workday.</p>
        </div>
        <button class="close-btn glass-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="guide-content">
        <!-- Section 1: Phase 1 Commute -->
        <div class="guide-section">
          <div class="section-badge">PHASE 1</div>
          <h3>🛵 1. The Morning Commute (60 Seconds)</h3>
          <p>Ride your motorbike to Bug & Brew Tower before the 60-second timer runs out!</p>
          <div class="controls-grid">
            <div class="ctrl-box">
              <span class="key-badge">A / ◀</span>
              <span class="key-badge">D / ▶</span>
              <span class="ctrl-desc">Steer Left / Right between traffic lanes</span>
            </div>
            <div class="ctrl-box">
              <span class="key-badge">W / ▲ / Space</span>
              <span class="ctrl-desc">Accelerate / Nitro Boost</span>
            </div>
            <div class="ctrl-box">
              <span class="key-badge">S / ▼</span>
              <span class="ctrl-desc">Brake to avoid crashing into cars</span>
            </div>
            <div class="ctrl-box">
              <span class="key-badge">H</span>
              <span class="ctrl-desc">Honk horn to speed up slow traffic</span>
            </div>
            <div class="ctrl-box">
              <span class="key-badge">☕ Cup</span>
              <span class="ctrl-desc">Pick up roadside coffee for temporary Nitro Shield!</span>
            </div>
          </div>
        </div>

        <!-- Section 2: Parking & Elevator -->
        <div class="guide-section">
          <div class="section-badge">ARRIVAL</div>
          <h3>🅿️ 2. Office Parking & Elevator Ascent</h3>
          <ul class="steps-list">
            <li><strong>Parking:</strong> At 1000m, slow down and enter the VIP gate. Press <span class="key-badge">P</span> to park your bike.</li>
            <li><strong>Lobby:</strong> Walk into the building lobby and click <strong>"Call Elevator ⬆"</strong>.</li>
            <li><strong>Ascent:</strong> Wait for the chime (<em>Ding!</em>), step inside, and ride up to <strong>Floor 42 (Engineering Penthouse)</strong>.</li>
          </ul>
        </div>

        <!-- Section 3: Phase 2 Office & Workday -->
        <div class="guide-section">
          <div class="section-badge">PHASE 2</div>
          <h3>💻 3. Office Navigation & Workstation</h3>
          <ul class="steps-list">
            <li><strong>Role Selection:</strong> Choose your rank (Intern, SDE 1, SDE 2, SDE 3) and stack (Python, JS, Java, C++).</li>
            <li><strong>Blue Path:</strong> Follow the glowing neon blue line painted on the carpet to reach your assigned desk.</li>
            <li><strong>Sit Down:</strong> When near your desk, press <span class="key-badge">G</span> to sit down and power up your dual monitors.</li>
            <li><strong>Vending Machine:</strong> Press <span class="key-badge">V</span> or click the Breakroom machine to restore your energy with tea, espresso, or energy drinks.</li>
          </ul>
        </div>

        <!-- Section 4: Coding Challenges & Calls -->
        <div class="guide-section">
          <div class="section-badge">CORE GAMEPLAY</div>
          <h3>🐛 4. Debugging Tickets & GTA Live Calls</h3>
          <ul class="steps-list">
            <li><strong>Daily Standup:</strong> Join the morning meeting to share updates and claim a <strong>+200 coin sprint bonus</strong>.</li>
            <li><strong>Jira Tickets:</strong> Inspect blocker bug reports from QA and select the correct architectural patch.</li>
            <li><strong>Run Tests:</strong> Click <strong>"▶ Run Test Suite"</strong> to execute automated unit and integration tests.</li>
            <li><strong>Deploy:</strong> Click <strong>"🚀 Deploy Fix"</strong> to merge PRs to main and close sprint tickets.</li>
            <li><strong>GTA Live Calls:</strong> Answer calls from Priya (QA) and Marcus (PM) to receive hints and priority updates.</li>
            <li><strong>Win vs Fired:</strong> Complete all tickets before the timer runs out to get promoted, or face <em>"You're Fired!"</em> if the deadline is missed.</li>
          </ul>
        </div>

        <!-- Section 5: Multiplayer -->
        <div class="guide-section">
          <div class="section-badge">MULTIPLAYER</div>
          <h3>🌐 5. Multiplayer & Team Collaboration</h3>
          <p>Click the <strong>🌐 Multiplayer</strong> button in the top bar to host sessions, browse local Wi-Fi rooms, send team chat, and request collaborative help on difficult bugs.</p>
        </div>
      </div>

      <div class="modal-footer">
        <button class="glass-btn btn-primary start-playing-btn pulse-glow" @click="$emit('close')">
          Got It, Let's Play! ➔
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineEmits(['close']);
</script>

<style scoped>
.instructions-overlay {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(9, 13, 22, 0.9);
  backdrop-filter: blur(20px);
  z-index: 150;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.instructions-modal {
  width: 100%;
  max-width: 860px;
  max-height: 85vh;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 14px;
}

.guide-tag {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
  padding: 3px 10px;
  border-radius: 999px;
  display: inline-block;
  margin-bottom: 6px;
}

.modal-header h2 {
  font-size: 1.6rem;
  font-weight: 900;
}

.modal-header p {
  color: var(--text-muted);
  font-size: 0.85rem;
  margin-top: 2px;
}

.close-btn {
  width: 36px;
  height: 36px;
  font-size: 1.1rem;
}

.guide-content {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 6px;
}

.guide-section {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-badge {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 900;
  color: var(--primary);
  letter-spacing: 0.5px;
}

.guide-section h3 {
  font-size: 1.1rem;
  font-weight: 800;
}

.guide-section p {
  font-size: 0.85rem;
  color: var(--text-muted);
  line-height: 1.4;
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 6px;
}

@media (max-width: 640px) {
  .controls-grid {
    grid-template-columns: 1fr;
  }
}

.ctrl-box {
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.key-badge {
  background: #000;
  color: #fff;
  padding: 3px 8px;
  border-radius: 6px;
  font-family: var(--font-mono);
  font-weight: 900;
  font-size: 0.8rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  white-space: nowrap;
}

.ctrl-desc {
  font-size: 0.8rem;
  color: var(--text-main);
}

.steps-list {
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--text-main);
  line-height: 1.4;
}

.steps-list strong {
  color: #38bdf8;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 14px;
}

.start-playing-btn {
  padding: 12px 28px;
  font-size: 1rem;
}
</style>
