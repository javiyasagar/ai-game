<template>
  <div class="reward-overlay">
    <div class="reward-modal glass-card">
      <!-- Top Trophy / Mug Icon -->
      <div class="hero-badge-wrap">
        <div class="hero-badge pulse-glow">
          ☕
        </div>
        <div class="badge-ring"></div>
      </div>

      <!-- Header Titles -->
      <div class="modal-header">
        <span class="victory-tag">MISSION ACCOMPLISHED</span>
        <h2>Welcome to Bug & Brew Office!</h2>
        <p>You reached the office within the 1-minute limit and avoided morning gridlock.</p>
      </div>

      <!-- Main Coins Banner -->
      <div class="coin-total-banner">
        <span class="coin-icon">🪙</span>
        <div class="coin-val-wrap">
          <span class="coin-count">+{{ displayedCoins }}</span>
          <span class="coin-sub">GOLD COINS EARNED</span>
        </div>
      </div>

      <!-- Breakdown Grid -->
      <div class="breakdown-grid">
        <div class="breakdown-item">
          <span class="item-icon">🏢</span>
          <div class="item-info">
            <span class="item-name">Office Arrival</span>
            <span class="item-sub">Base Reward</span>
          </div>
          <span class="item-val">+{{ breakdown.base || 350 }}</span>
        </div>

        <div class="breakdown-item">
          <span class="item-icon">⏱️</span>
          <div class="item-info">
            <span class="item-name">Speed Bonus</span>
            <span class="item-sub">{{ Math.max(0, Math.floor(60 - rideStats.timeElapsed)) }}s left under 1m</span>
          </div>
          <span class="item-val">+{{ breakdown.timeBonus }}</span>
        </div>

        <div class="breakdown-item">
          <span class="item-icon">☕</span>
          <div class="item-info">
            <span class="item-name">Coffee Pickups</span>
            <span class="item-sub">{{ rideStats.coffeesCollected }} cups gathered</span>
          </div>
          <span class="item-val">+{{ breakdown.coffeeBonus }}</span>
        </div>

        <div v-if="breakdown.cleanRideBonus > 0" class="breakdown-item clean-item">
          <span class="item-icon">🛡️</span>
          <div class="item-info">
            <span class="item-name">Clean Ride Bonus</span>
            <span class="item-sub">Zero traffic bumps</span>
          </div>
          <span class="item-val">+{{ breakdown.cleanRideBonus }}</span>
        </div>
      </div>

      <!-- Leaderboard Section -->
      <div class="leaderboard-section">
        <div class="lb-header">
          <span>🏆 Top Commute Champions</span>
          <small>Phase 1 Hall of Fame</small>
        </div>
        <div class="lb-list">
          <div 
            v-for="(entry, idx) in leaderboard" 
            :key="idx" 
            class="lb-row"
            :class="{ 'current-player': entry.name === profile.name }"
          >
            <span class="lb-rank">#{{ idx + 1 }}</span>
            <span class="lb-avatar">{{ entry.gender === 'female' ? '👩‍💻' : '👨‍💻' }}</span>
            <span class="lb-name">{{ entry.name }}</span>
            <span class="lb-time">{{ entry.timeTaken }}s</span>
            <span class="lb-coins">{{ entry.coins }} 🪙</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="modal-actions">
        <button class="glass-btn btn-primary" @click="$emit('play-again')">
          🚀 Ride Again (Beat Record)
        </button>
        <button class="glass-btn" @click="$emit('edit-profile')">
          ⚙️ Customize Profile
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import confetti from 'canvas-confetti';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  profile: {
    type: Object,
    default: () => ({ name: 'BugHunter', gender: 'male' })
  },
  rideStats: {
    type: Object,
    default: () => ({ timeElapsed: 40, coffeesCollected: 2, collisions: 0 })
  },
  rewardData: {
    type: Object,
    default: () => ({
      earnedCoins: 650,
      breakdown: { base: 350, timeBonus: 200, coffeeBonus: 100, cleanRideBonus: 0 }
    })
  }
});

defineEmits(['play-again', 'edit-profile']);

const displayedCoins = ref(0);
const breakdown = ref({
  base: 350,
  timeBonus: 0,
  coffeeBonus: 0,
  cleanRideBonus: 0
});
const leaderboard = ref([]);

function triggerConfetti() {
  confetti({
    particleCount: 80,
    spread: 70,
    origin: { y: 0.6 }
  });

  setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0 }
    });
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1 }
    });
  }, 250);
}

function animateCoins(target) {
  const duration = 1200;
  const start = performance.now();
  const step = (now) => {
    const elapsed = now - start;
    const progress = Math.min(1, elapsed / duration);
    displayedCoins.value = Math.floor(progress * target);
    soundManager.playCoinTally();

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      displayedCoins.value = target;
    }
  };
  requestAnimationFrame(step);
}

async function fetchLeaderboard() {
  try {
    const res = await fetch('/api/leaderboard');
    const data = await res.json();
    if (data.leaderboard) {
      leaderboard.value = data.leaderboard.slice(0, 5);
    }
  } catch (err) {
    leaderboard.value = [
      { name: props.profile.name, gender: props.profile.gender, timeTaken: props.rideStats.timeElapsed.toFixed(1), coins: props.rewardData.earnedCoins || 650 },
      { name: 'CoffeeNinja', gender: 'male', timeTaken: 38.4, coins: 850 },
      { name: 'ByteRider', gender: 'female', timeTaken: 42.1, coins: 780 }
    ];
  }
}

onMounted(() => {
  if (props.rewardData && props.rewardData.breakdown) {
    breakdown.value = props.rewardData.breakdown;
  } else {
    // Local calculation fallback
    const remaining = Math.max(0, Math.floor(60 - props.rideStats.timeElapsed));
    breakdown.value = {
      base: 350,
      timeBonus: remaining * 10,
      coffeeBonus: (props.rideStats.coffeesCollected || 0) * 40,
      cleanRideBonus: (props.rideStats.collisions === 0) ? 100 : 0
    };
  }

  const targetCoins = props.rewardData.earnedCoins || 
    (breakdown.value.base + breakdown.value.timeBonus + breakdown.value.coffeeBonus + breakdown.value.cleanRideBonus);

  soundManager.playVictoryFanfare();
  triggerConfetti();
  animateCoins(targetCoins);
  fetchLeaderboard();
});
</script>

<style scoped>
.reward-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(9, 13, 22, 0.85);
  backdrop-filter: blur(20px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
}

.reward-modal {
  width: 100%;
  max-width: 560px;
  padding: 36px 32px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 18px;
  margin: auto;
  position: relative;
}

.hero-badge-wrap {
  position: relative;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-badge {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.2rem;
  box-shadow: 0 0 30px var(--primary-glow);
  z-index: 2;
}

.modal-header .victory-tag {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(6, 182, 212, 0.3);
  display: inline-block;
  margin-bottom: 8px;
}

.modal-header h2 {
  font-size: 1.8rem;
  font-weight: 900;
  letter-spacing: -0.5px;
}

.modal-header p {
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-top: 4px;
}

.coin-total-banner {
  width: 100%;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.05));
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: 18px;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
}

.coin-icon {
  font-size: 2.4rem;
}

.coin-val-wrap {
  text-align: left;
}

.coin-count {
  display: block;
  font-size: 2.2rem;
  font-weight: 900;
  font-family: var(--font-mono);
  color: #fbbf24;
  line-height: 1;
}

.coin-sub {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 0.5px;
}

.breakdown-grid {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  font-size: 0.9rem;
}

.item-icon {
  font-size: 1.2rem;
}

.item-info {
  flex: 1;
  text-align: left;
}

.item-name {
  display: block;
  font-weight: 700;
}

.item-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.item-val {
  font-family: var(--font-mono);
  font-weight: 800;
  color: #38bdf8;
}

.clean-item .item-val {
  color: #10b981;
}

.leaderboard-section {
  width: 100%;
  background: rgba(15, 23, 42, 0.6);
  border-radius: 14px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.lb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding: 0 4px;
}

.lb-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.lb-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.85rem;
}

.lb-row.current-player {
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.lb-rank {
  font-family: var(--font-mono);
  font-weight: 800;
  color: var(--text-muted);
  width: 24px;
}

.lb-name {
  flex: 1;
  text-align: left;
  font-weight: 700;
}

.lb-time {
  font-family: var(--font-mono);
  color: var(--text-muted);
}

.lb-coins {
  font-family: var(--font-mono);
  font-weight: 800;
  color: #fbbf24;
}

.modal-actions {
  display: flex;
  gap: 12px;
  width: 100%;
  margin-top: 6px;
}

.modal-actions button {
  flex: 1;
  padding: 14px;
  font-size: 0.95rem;
}
</style>
