<template>
  <div class="app-root">
    <!-- Top Global Header -->
    <header class="game-header">
      <div class="brand-badge">
        <span class="icon">☕</span>
        <span class="title">BUG & BREW</span>
        <span class="phase">{{ isPhase2 ? 'PHASE 2 • WORKDAY' : 'PHASE 1 • COMMUTE' }}</span>
      </div>

      <div class="header-stats">
        <!-- How to Play Instructions Button -->
        <button 
          class="glass-btn how-to-play-btn"
          @click="showInstructionsModal = true"
          title="Game Controls & Rules"
        >
          📖 How to Play
        </button>

        <!-- Multiplayer Network Hub Button -->
        <button 
          class="glass-btn mp-hub-btn pulse-glow"
          @click="showMultiplayerModal = true"
          title="Multiplayer Sessions & Team Chat"
        >
          🌐 Multiplayer
        </button>

        <!-- Player Badge -->
        <div v-if="playerProfile" class="stat-chip profile-chip">
          <span>{{ playerProfile.gender === 'female' ? '👩‍💻' : '👨‍💻' }}</span>
          <span>{{ playerProfile.name }}</span>
        </div>

        <!-- Role Badge if in Phase 2 -->
        <div v-if="isPhase2 && roleData" class="stat-chip role-chip-header">
          <span>{{ roleData.langDetails?.icon || '💻' }}</span>
          <span>{{ roleData.levelDetails?.tag || 'SDE' }}</span>
        </div>

        <!-- Energy Meter -->
        <div class="stat-chip energy-chip" @click="showVendingModal = true" title="Click to Visit Vending Machine">
          <span>⚡</span>
          <span>{{ Math.round(playerEnergy) }}%</span>
        </div>

        <!-- Coin Balance -->
        <div class="stat-chip coin-chip">
          <span>🪙</span>
          <span>{{ totalCoins.toLocaleString() }}</span>
        </div>

        <!-- Sound Toggle -->
        <button 
          class="glass-btn sound-toggle-btn" 
          @click="toggleAudio"
          :title="isMuted ? 'Unmute Sound' : 'Mute Sound'"
        >
          {{ isMuted ? '🔇' : '🔊' }}
        </button>
      </div>
    </header>

    <!-- Main Screens State Machine -->
    <main class="game-main">
      <!-- 1. Character Profile Setup (Phase 1) -->
      <CharacterCreator3D
        v-if="currentScreen === 'PROFILE'"
        @profile-created="handleProfileCreated"
      />

      <!-- 2. GTA-Style Bike Ride & Parking Area (Phase 1) -->
      <BikeRide3D
        v-else-if="currentScreen === 'RIDE'"
        :profile="playerProfile"
        @ride-finished="handleRideFinished"
        @ride-failed="handleRideFailed"
      />

      <!-- 3. Office Entrance & Lift Sequence (Phase 1) -->
      <OfficeLiftSequence
        v-else-if="currentScreen === 'LIFT'"
        :profile="playerProfile"
        :ride-stats="lastRideStats"
        @office-reached="handleOfficeReached"
      />

      <!-- 4. Phase 2: Select Job Level and Language -->
      <JobLevelSelectModal
        v-else-if="currentScreen === 'PHASE2_LEVEL_SELECT'"
        @role-selected="handleRoleSelected"
      />

      <!-- 5. Phase 2: Enter Office, NPCs, Blue Path & Vending -->
      <OfficeWalk3D
        v-else-if="currentScreen === 'PHASE2_OFFICE_WALK'"
        :profile="playerProfile"
        :role-data="roleData"
        :energy="playerEnergy"
        @desk-seated="handleDeskSeated"
        @open-vending="showVendingModal = true"
      />

      <!-- 6. Phase 2: Workstation, Daily Schedule, GTA Calls & Code Debugger -->
      <WorkstationDesk
        v-else-if="currentScreen === 'PHASE2_WORKSTATION'"
        :profile="playerProfile"
        :role-data="roleData"
        @day-finished="handleDayFinished"
        @fired="handleFired"
      />
    </main>

    <!-- How To Play Instructions Modal -->
    <HowToPlayModal
      v-if="showInstructionsModal"
      @close="showInstructionsModal = false"
    />

    <!-- Phase 1 Rewards Modal -->
    <RewardModal
      v-if="showRewardModal"
      :profile="playerProfile"
      :ride-stats="lastRideStats"
      :reward-data="lastRewardData"
      @play-again="handlePlayAgain"
      @continue-phase2="handleStartPhase2"
    />

    <!-- Phase 2 Outcome Modal (Promoted / Rewards or "You're Fired!") -->
    <Phase2OutcomeModal
      v-if="showPhase2OutcomeModal"
      :outcome-data="phase2OutcomeData"
      :role-data="roleData"
      @apply-again="handleApplyAgain"
      @next-level="handleNextLevel"
      @switch-role="currentScreen = 'PHASE2_LEVEL_SELECT'; showPhase2OutcomeModal = false;"
    />

    <!-- Vending Machine Modal -->
    <VendingMachineModal
      v-if="showVendingModal"
      :energy="playerEnergy"
      :coins="totalCoins"
      :profile-id="playerProfile.id || 'prof_1'"
      @close="showVendingModal = false"
      @energy-updated="(val) => playerEnergy = val"
      @coins-updated="(val) => totalCoins = val"
    />

    <!-- Multiplayer Sessions & Chat Modal -->
    <MultiplayerModal
      v-if="showMultiplayerModal"
      :profile-name="playerProfile.name || 'BugHunter'"
      :level="roleData.level || 'sde1'"
      @close="showMultiplayerModal = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import CharacterCreator3D from './components/CharacterCreator3D.vue';
import BikeRide3D from './components/BikeRide3D.vue';
import OfficeLiftSequence from './components/OfficeLiftSequence.vue';
import RewardModal from './components/RewardModal.vue';
import JobLevelSelectModal from './components/JobLevelSelectModal.vue';
import OfficeWalk3D from './components/OfficeWalk3D.vue';
import WorkstationDesk from './components/WorkstationDesk.vue';
import Phase2OutcomeModal from './components/Phase2OutcomeModal.vue';
import VendingMachineModal from './components/VendingMachineModal.vue';
import MultiplayerModal from './components/MultiplayerModal.vue';
import HowToPlayModal from './components/HowToPlayModal.vue';
import { soundManager } from './audio/soundManager';

const currentScreen = ref('PROFILE');
const showInstructionsModal = ref(false);
const showRewardModal = ref(false);
const showPhase2OutcomeModal = ref(false);
const showVendingModal = ref(false);
const showMultiplayerModal = ref(false);
const isMuted = ref(false);

const playerProfile = ref({
  id: null,
  name: 'BugHunter',
  gender: 'male',
  outfitColor: '#06b6d4',
  helmetColor: '#f59e0b',
  coins: 500
});

const totalCoins = ref(500);
const playerEnergy = ref(85);
const currentSessionId = ref(null);
const lastRideStats = ref({
  timeElapsed: 42.5,
  distanceCovered: 1000,
  coffeesCollected: 2,
  collisions: 0
});
const lastRewardData = ref(null);

const roleData = ref({
  level: 'sde1',
  language: 'javascript',
  levelDetails: { tag: 'SDE 1', title: 'Software Dev Eng 1', coins: 2500, timeLimit: 180 },
  langDetails: { name: 'JavaScript', icon: '⚡', framework: 'Node.js / Express' }
});

const phase2OutcomeData = ref({
  isSuccess: true,
  performanceTier: 'A',
  earnedCoins: 3000
});

const isPhase2 = computed(() => {
  return ['PHASE2_LEVEL_SELECT', 'PHASE2_OFFICE_WALK', 'PHASE2_WORKSTATION'].includes(currentScreen.value);
});

function toggleAudio() {
  isMuted.value = soundManager.toggleMute();
}

async function handleProfileCreated(profile) {
  playerProfile.value = { ...playerProfile.value, ...profile };
  try {
    const res = await fetch('/api/game/start-ride', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId: playerProfile.value.id })
    });
    const data = await res.json();
    if (data.session) currentSessionId.value = data.session.sessionId;
  } catch (err) {}
  currentScreen.value = 'RIDE';
}

async function handleRideFinished(stats) {
  lastRideStats.value = stats;
  playerEnergy.value = Math.max(15, playerEnergy.value - 20);

  try {
    await fetch('/api/game/finish-ride', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: currentSessionId.value,
        timeElapsed: stats.timeElapsed,
        distanceCovered: stats.distanceCovered,
        collisions: stats.collisions,
        coffeesCollected: stats.coffeesCollected
      })
    });
  } catch (err) {}

  currentScreen.value = 'LIFT';
}

function handleRideFailed(stats) {
  console.log('Ride failed', stats);
}

async function handleOfficeReached() {
  try {
    const res = await fetch('/api/game/reach-office', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: currentSessionId.value,
        profileId: playerProfile.value.id,
        name: playerProfile.value.name,
        gender: playerProfile.value.gender,
        totalRideTime: lastRideStats.value.timeElapsed,
        coffeesCollected: lastRideStats.value.coffeesCollected,
        collisions: lastRideStats.value.collisions
      })
    });
    const data = await res.json();
    lastRewardData.value = data;
    totalCoins.value = data.totalCoins || (totalCoins.value + data.earnedCoins);
  } catch (err) {
    const remaining = Math.max(0, Math.floor(60 - lastRideStats.value.timeElapsed));
    const earned = 350 + (remaining * 10) + (lastRideStats.value.coffeesCollected * 40);
    lastRewardData.value = { earnedCoins: earned, breakdown: { base: 350, timeBonus: remaining * 10, coffeeBonus: 80, cleanRideBonus: 100 } };
    totalCoins.value += earned;
  }
  showRewardModal.value = true;
}

function handlePlayAgain() {
  showRewardModal.value = false;
  currentScreen.value = 'RIDE';
}

function handleStartPhase2() {
  showRewardModal.value = false;
  currentScreen.value = 'PHASE2_LEVEL_SELECT';
}

async function handleRoleSelected(selectedData) {
  roleData.value = selectedData;
  try {
    await fetch('/api/phase2/start-day', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: playerProfile.value.id,
        level: selectedData.level,
        language: selectedData.language
      })
    });
  } catch (e) {}
  currentScreen.value = 'PHASE2_OFFICE_WALK';
}

function handleDeskSeated() {
  currentScreen.value = 'PHASE2_WORKSTATION';
}

function handleDayFinished(outcome) {
  phase2OutcomeData.value = outcome;
  totalCoins.value += outcome.earnedCoins || 0;
  showPhase2OutcomeModal.value = true;
}

function handleFired(firedData) {
  phase2OutcomeData.value = {
    isSuccess: false,
    reason: firedData.reason,
    tasksSolved: firedData.tasksSolved,
    totalTasks: firedData.totalTasks,
    earnedCoins: 0
  };
  showPhase2OutcomeModal.value = true;
}

function handleApplyAgain() {
  showPhase2OutcomeModal.value = false;
  currentScreen.value = 'PHASE2_OFFICE_WALK';
}

function handleNextLevel() {
  showPhase2OutcomeModal.value = false;
  const order = ['intern', 'sde1', 'sde2', 'sde3'];
  const curIdx = order.indexOf(roleData.value.level);
  if (curIdx < order.length - 1) {
    roleData.value.level = order[curIdx + 1];
  }
  currentScreen.value = 'PHASE2_LEVEL_SELECT';
}

onMounted(() => {
  const warmAudio = () => {
    soundManager.init();
    window.removeEventListener('click', warmAudio);
    window.removeEventListener('keydown', warmAudio);
  };
  window.addEventListener('click', warmAudio);
  window.addEventListener('keydown', warmAudio);
});
</script>

<style scoped>
.app-root {
  width: 100vw;
  height: 100vh;
  position: relative;
  background: var(--bg-dark);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.game-main {
  flex: 1;
  width: 100%;
  height: 100%;
  position: relative;
}

.how-to-play-btn {
  padding: 6px 14px;
  font-size: 0.8rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.how-to-play-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.mp-hub-btn {
  padding: 6px 14px;
  font-size: 0.8rem;
  background: linear-gradient(135deg, #06b6d4, #0891b2);
  color: #fff;
  border: none;
}

.energy-chip {
  border-color: rgba(16, 185, 129, 0.4);
  color: #10b981;
  cursor: pointer;
}

.role-chip-header {
  border-color: rgba(6, 182, 212, 0.4);
  color: #38bdf8;
}
</style>
