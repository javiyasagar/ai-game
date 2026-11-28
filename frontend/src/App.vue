<template>
  <div class="app-root">
    <!-- Top Global Header -->
    <header class="game-header">
      <div class="brand-badge">
        <span class="icon">☕</span>
        <span class="title">BUG & BREW</span>
        <span class="phase">PHASE 1</span>
      </div>

      <div class="header-stats">
        <!-- Player Badge -->
        <div v-if="playerProfile" class="stat-chip profile-chip">
          <span>{{ playerProfile.gender === 'female' ? '👩‍💻' : '👨‍💻' }}</span>
          <span>{{ playerProfile.name }}</span>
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
      <!-- 1. Character Profile Setup -->
      <CharacterCreator3D
        v-if="currentScreen === 'PROFILE'"
        @profile-created="handleProfileCreated"
      />

      <!-- 2. Bike Ride to Office (60s traffic challenge) -->
      <BikeRide3D
        v-else-if="currentScreen === 'RIDE'"
        :profile="playerProfile"
        @ride-finished="handleRideFinished"
        @ride-failed="handleRideFailed"
      />

      <!-- 3. Office Entrance & Lift Sequence -->
      <OfficeLiftSequence
        v-else-if="currentScreen === 'LIFT'"
        :profile="playerProfile"
        :ride-stats="lastRideStats"
        @office-reached="handleOfficeReached"
      />
    </main>

    <!-- 4. Rewards Modal (Office arrival coins) -->
    <RewardModal
      v-if="showRewardModal"
      :profile="playerProfile"
      :ride-stats="lastRideStats"
      :reward-data="lastRewardData"
      @play-again="handlePlayAgain"
      @edit-profile="handleEditProfile"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import CharacterCreator3D from './components/CharacterCreator3D.vue';
import BikeRide3D from './components/BikeRide3D.vue';
import OfficeLiftSequence from './components/OfficeLiftSequence.vue';
import RewardModal from './components/RewardModal.vue';
import { soundManager } from './audio/soundManager';

const currentScreen = ref('PROFILE'); // 'PROFILE' | 'RIDE' | 'LIFT'
const showRewardModal = ref(false);
const isMuted = ref(false);

const playerProfile = ref({
  id: null,
  name: 'BugHunter',
  gender: 'male',
  outfitColor: '#06b6d4',
  helmetColor: '#f59e0b',
  coins: 0
});

const totalCoins = ref(0);
const currentSessionId = ref(null);
const lastRideStats = ref({
  timeElapsed: 42.5,
  distanceCovered: 1000,
  coffeesCollected: 2,
  collisions: 0
});
const lastRewardData = ref(null);

function toggleAudio() {
  isMuted.value = soundManager.toggleMute();
}

async function handleProfileCreated(profile) {
  playerProfile.value = {
    ...playerProfile.value,
    ...profile
  };

  // Start ride session with backend
  try {
    const res = await fetch('/api/game/start-ride', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId: playerProfile.value.id })
    });
    const data = await res.json();
    if (data.session) {
      currentSessionId.value = data.session.sessionId;
    }
  } catch (err) {
    console.warn('Backend ride session fallback', err);
  }

  currentScreen.value = 'RIDE';
}

async function handleRideFinished(stats) {
  lastRideStats.value = stats;

  // Notify backend of ride completion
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
  } catch (err) {
    console.warn('Backend finish ride fallback', err);
  }

  // Switch to office entrance and lift
  currentScreen.value = 'LIFT';
}

function handleRideFailed(stats) {
  console.log('Ride failed / timed out', stats);
}

async function handleOfficeReached() {
  // Call backend to calculate rewards & coins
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
    // Local fallback calculation
    const remaining = Math.max(0, Math.floor(60 - lastRideStats.value.timeElapsed));
    const earned = 350 + (remaining * 10) + (lastRideStats.value.coffeesCollected * 40) + (lastRideStats.value.collisions === 0 ? 100 : 0);
    lastRewardData.value = {
      earnedCoins: earned,
      breakdown: {
        base: 350,
        timeBonus: remaining * 10,
        coffeeBonus: lastRideStats.value.coffeesCollected * 40,
        cleanRideBonus: lastRideStats.value.collisions === 0 ? 100 : 0
      }
    };
    totalCoins.value += earned;
  }

  showRewardModal.value = true;
}

function handlePlayAgain() {
  showRewardModal.value = false;
  currentScreen.value = 'RIDE';
}

function handleEditProfile() {
  showRewardModal.value = false;
  currentScreen.value = 'PROFILE';
}

onMounted(() => {
  // Audio context warmup on first interaction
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
</style>
