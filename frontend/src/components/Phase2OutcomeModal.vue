<template>
  <div class="outcome-overlay" :class="{ 'fired-theme': !isSuccess }">
    <div class="outcome-modal glass-card" :class="{ 'fired-card': !isSuccess }">
      <!-- Icon Badge -->
      <div class="outcome-icon-wrap">
        <div class="outcome-icon pulse-glow">
          {{ isSuccess ? '🏆' : '📦' }}
        </div>
      </div>

      <!-- Headers -->
      <div class="outcome-header">
        <span class="outcome-tag" :class="isSuccess ? 'success-tag' : 'fired-tag'">
          {{ isSuccess ? 'SPRINT DELIVERED • PROMOTION CLEARANCE' : 'TERMINATION NOTICE' }}
        </span>
        <h2>{{ isSuccess ? 'Outstanding Engineering Sprint!' : "YOU'RE FIRED!" }}</h2>
        <p>
          {{ isSuccess 
            ? 'All blocker tickets were debugged and released to production before the demo deadline.' 
            : outcomeData.reason || 'Sprint deadline expired! Critical production bugs remained unresolved in staging.' 
          }}
        </p>
      </div>

      <!-- SUCCESS: Coins Reward Banner -->
      <div v-if="isSuccess" class="reward-banner">
        <span class="coin-icon">🪙</span>
        <div class="reward-info">
          <span class="coin-amount">+{{ displayedCoins.toLocaleString() }}</span>
          <span class="coin-label">SPRINT GOLD COINS EARNED</span>
        </div>
        <div class="tier-badge" :class="'tier-' + (outcomeData.performanceTier || 'A').toLowerCase()">
          TIER {{ outcomeData.performanceTier || 'A' }}
        </div>
      </div>

      <!-- SUCCESS: Coin Breakdown -->
      <div v-if="isSuccess && outcomeData.breakdown" class="breakdown-list">
        <div class="breakdown-item">
          <span>Base Level Salary</span>
          <strong class="mono">+{{ outcomeData.breakdown.base?.toLocaleString() }}</strong>
        </div>
        <div class="breakdown-item">
          <span>Sprint Velocity Speed Bonus</span>
          <strong class="mono">+{{ outcomeData.breakdown.speedBonus?.toLocaleString() }}</strong>
        </div>
        <div class="breakdown-item">
          <span>Standup Attendance Bonus</span>
          <strong class="mono">+{{ outcomeData.breakdown.meetingBonus?.toLocaleString() }}</strong>
        </div>
      </div>

      <!-- FIRED: Exit Clearance Card -->
      <div v-else class="fired-details-card">
        <div class="fired-row">
          <span>Engineering Role:</span>
          <strong>{{ roleData.levelDetails?.title }} ({{ roleData.langDetails?.name }})</strong>
        </div>
        <div class="fired-row">
          <span>Tickets Resolved:</span>
          <strong>{{ outcomeData.tasksSolved || 0 }} / {{ outcomeData.totalTasks || 2 }}</strong>
        </div>
        <div class="fired-row">
          <span>HR Exit Status:</span>
          <span class="severance-text">Eligible for Immediate Rehire</span>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="outcome-actions">
        <button 
          v-if="isSuccess" 
          class="glass-btn btn-primary next-level-btn pulse-glow"
          @click="$emit('next-level')"
        >
          🚀 Level Up & Take Harder Role
        </button>

        <button 
          v-else 
          class="glass-btn btn-cyan retry-btn pulse-glow"
          @click="$emit('apply-again')"
        >
          📄 Apply Again & Restart Workday
        </button>

        <button 
          class="glass-btn secondary-btn"
          @click="$emit('switch-role')"
        >
          ⚙️ Change Role / Stack
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import confetti from 'canvas-confetti';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  outcomeData: {
    type: Object,
    default: () => ({ isSuccess: true, performanceTier: 'A', earnedCoins: 3200 })
  },
  roleData: {
    type: Object,
    default: () => ({ level: 'sde1', language: 'javascript' })
  }
});

defineEmits(['apply-again', 'next-level', 'switch-role']);

const displayedCoins = ref(0);
const isSuccess = computed(() => props.outcomeData.isSuccess);

function triggerConfetti() {
  confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
}

function animateCoins(target) {
  const duration = 1200;
  const start = performance.now();
  const step = (now) => {
    const elapsed = now - start;
    const progress = Math.min(1, elapsed / duration);
    displayedCoins.value = Math.floor(progress * target);
    soundManager.playCoinTally();

    if (progress < 1) requestAnimationFrame(step);
    else displayedCoins.value = target;
  };
  requestAnimationFrame(step);
}

onMounted(() => {
  if (isSuccess.value) {
    soundManager.playVictoryFanfare();
    triggerConfetti();
    animateCoins(props.outcomeData.earnedCoins || 2500);
  } else {
    soundManager.playFiredSound();
  }
});
</script>

<style scoped>
.outcome-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(9, 13, 22, 0.88);
  backdrop-filter: blur(20px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.outcome-overlay.fired-theme {
  background: radial-gradient(circle, rgba(239, 68, 68, 0.3) 0%, rgba(9, 13, 22, 0.94) 80%);
}

.outcome-modal {
  width: 100%;
  max-width: 580px;
  padding: 36px 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 18px;
}

.fired-card {
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 0 50px rgba(239, 68, 68, 0.3);
}

.outcome-icon {
  font-size: 3.5rem;
}

.outcome-tag {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  display: inline-block;
  margin-bottom: 8px;
}

.success-tag {
  color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
  border: 1px solid rgba(6, 182, 212, 0.3);
}

.fired-tag {
  color: #f87171;
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.outcome-header h2 {
  font-size: 2rem;
  font-weight: 900;
  letter-spacing: -0.5px;
}

.outcome-header p {
  color: var(--text-muted);
  font-size: 0.95rem;
  margin-top: 4px;
  line-height: 1.4;
}

.reward-banner {
  width: 100%;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(245, 158, 11, 0.05));
  border: 1px solid rgba(245, 158, 11, 0.4);
  border-radius: 16px;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.coin-icon {
  font-size: 2.2rem;
}

.reward-info {
  text-align: left;
  flex: 1;
  margin-left: 12px;
}

.coin-amount {
  display: block;
  font-size: 2rem;
  font-weight: 900;
  font-family: var(--font-mono);
  color: #fbbf24;
  line-height: 1;
}

.coin-label {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 0.5px;
}

.tier-badge {
  font-family: var(--font-mono);
  font-weight: 900;
  font-size: 0.95rem;
  padding: 4px 12px;
  border-radius: 8px;
}

.tier-s { background: #f59e0b; color: #000; box-shadow: 0 0 15px rgba(245, 158, 11, 0.6); }
.tier-a { background: #06b6d4; color: #fff; }
.tier-b { background: #10b981; color: #fff; }

.breakdown-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  font-size: 0.85rem;
}

.fired-details-card {
  width: 100%;
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.fired-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}

.severance-text {
  color: #10b981;
  font-weight: 800;
}

.outcome-actions {
  display: flex;
  gap: 12px;
  width: 100%;
  margin-top: 6px;
}

.outcome-actions button {
  flex: 1;
  padding: 14px;
  font-size: 0.95rem;
}
</style>
