<template>
  <div class="level-overlay">
    <div class="level-modal glass-card">
      <div class="modal-header">
        <span class="step-tag">PHASE 2 • ONBOARDING</span>
        <h2>Choose Your Engineering Role</h2>
        <p>Select your job level and preferred programming language to receive authentic real-world engineering challenges.</p>
      </div>

      <!-- 1. Job Level Cards Grid -->
      <div class="section-block">
        <div class="section-title">
          <span>1. SELECT ENGINEERING LEVEL</span>
          <small>Higher levels grant exponentially larger coin rewards & tighter timers</small>
        </div>

        <div class="levels-grid">
          <div 
            v-for="lvl in levels" 
            :key="lvl.id" 
            class="level-card glass-btn"
            :class="{ active: selectedLevel === lvl.id }"
            @click="selectLevel(lvl.id)"
          >
            <div class="lvl-badge" :style="{ backgroundColor: lvl.badgeColor }">
              {{ lvl.tag }}
            </div>
            <div class="lvl-icon">{{ lvl.icon }}</div>
            <div class="lvl-title">{{ lvl.title }}</div>
            <div class="lvl-desc">{{ lvl.desc }}</div>

            <div class="lvl-meta">
              <span class="meta-time">⏱️ {{ lvl.timeLabel }}</span>
              <span class="meta-coins">🪙 +{{ lvl.coins.toLocaleString() }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Language Selector -->
      <div class="section-block">
        <div class="section-title">
          <span>2. SELECT PROGRAMMING LANGUAGE</span>
          <small>Challenges, syntax, stack traces & test suites will adapt to this stack</small>
        </div>

        <div class="languages-grid">
          <button 
            v-for="lang in languages" 
            :key="lang.id"
            type="button"
            class="lang-btn glass-btn"
            :class="{ active: selectedLang === lang.id }"
            @click="selectLang(lang.id)"
          >
            <span class="lang-icon">{{ lang.icon }}</span>
            <div class="lang-info">
              <strong>{{ lang.name }}</strong>
              <small>{{ lang.framework }}</small>
            </div>
          </button>
        </div>
      </div>

      <!-- Start Workday Button -->
      <div class="modal-footer">
        <div class="summary-pill">
          <span>Assigned: <strong>{{ currentLevelObj.title }} ({{ currentLangObj.name }})</strong></span>
          <span>• Max Reward: <strong>{{ currentLevelObj.coins.toLocaleString() }} Coins</strong></span>
        </div>
        <button 
          type="button" 
          class="glass-btn btn-primary start-work-btn pulse-glow"
          @click="startWorkday"
        >
          Enter Office & Walk to Desk ➔
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { soundManager } from '../audio/soundManager';

const emit = defineEmits(['role-selected']);

const selectedLevel = ref('sde1');
const selectedLang = ref('javascript');

const levels = [
  {
    id: 'intern',
    tag: 'INTERN',
    badgeColor: '#10b981',
    icon: '🌱',
    title: 'Software Intern',
    desc: 'Fix simple syntax errors, math coercion bugs, and unhandled null values.',
    timeLabel: '3m 30s',
    coins: 1000
  },
  {
    id: 'sde1',
    tag: 'SDE 1',
    badgeColor: '#06b6d4',
    icon: '🚀',
    title: 'Software Dev Eng 1',
    desc: 'Debug API endpoints, resolve async Promise pipelines, and patch DTOs.',
    timeLabel: '3m 00s',
    coins: 2500
  },
  {
    id: 'sde2',
    tag: 'SDE 2',
    badgeColor: '#f59e0b',
    icon: '⚡',
    title: 'Senior SDE (SDE 2)',
    desc: 'Tackle race conditions, N+1 query bottlenecks, and concurrency locks.',
    timeLabel: '2m 30s',
    coins: 5000
  },
  {
    id: 'sde3',
    tag: 'SDE 3',
    badgeColor: '#ec4899',
    icon: '👑',
    title: 'Lead Architect (SDE 3)',
    desc: 'Solve distributed lock timeouts, CPU cache line false sharing & sagas.',
    timeLabel: '2m 00s',
    coins: 10000
  }
];

const languages = [
  { id: 'python', name: 'Python', icon: '🐍', framework: 'FastAPI / pytest' },
  { id: 'javascript', name: 'JavaScript', icon: '⚡', framework: 'Node.js / Express / Jest' },
  { id: 'java', name: 'Java', icon: '☕', framework: 'Spring Boot / JUnit' },
  { id: 'cpp', name: 'C++', icon: '⚙️', framework: 'Modern C++20 / GTest' }
];

const currentLevelObj = computed(() => levels.find(l => l.id === selectedLevel.value) || levels[1]);
const currentLangObj = computed(() => languages.find(l => l.id === selectedLang.value) || languages[1]);

function selectLevel(id) {
  soundManager.playClick();
  selectedLevel.value = id;
}

function selectLang(id) {
  soundManager.playClick();
  selectedLang.value = id;
}

function startWorkday() {
  soundManager.playClick();
  emit('role-selected', {
    level: selectedLevel.value,
    language: selectedLang.value,
    levelDetails: currentLevelObj.value,
    langDetails: currentLangObj.value
  });
}
</script>

<style scoped>
.level-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(9, 13, 22, 0.88);
  backdrop-filter: blur(18px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  overflow-y: auto;
}

.level-modal {
  width: 100%;
  max-width: 900px;
  padding: 36px 32px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin: auto;
}

.modal-header .step-tag {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
  padding: 3px 12px;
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
  font-size: 0.95rem;
  margin-top: 4px;
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: var(--text-main);
}

.section-title small {
  color: var(--text-muted);
  font-weight: 500;
  font-size: 0.8rem;
}

.levels-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

@media (max-width: 860px) {
  .levels-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.level-card {
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 8px;
  position: relative;
  height: 100%;
}

.level-card.active {
  border-color: var(--secondary);
  background: rgba(6, 182, 212, 0.18);
  box-shadow: 0 0 25px var(--secondary-glow);
  transform: translateY(-2px);
}

.lvl-badge {
  font-size: 0.65rem;
  font-weight: 900;
  color: #000;
  padding: 2px 8px;
  border-radius: 6px;
  font-family: var(--font-mono);
}

.lvl-icon {
  font-size: 1.8rem;
}

.lvl-title {
  font-size: 0.95rem;
  font-weight: 800;
  line-height: 1.2;
}

.lvl-desc {
  font-size: 0.75rem;
  color: var(--text-muted);
  line-height: 1.35;
  flex: 1;
}

.lvl-meta {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  font-family: var(--font-mono);
  font-weight: 700;
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.meta-coins {
  color: #fbbf24;
}

.languages-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

@media (max-width: 680px) {
  .languages-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.lang-btn {
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
}

.lang-btn.active {
  border-color: var(--primary);
  background: rgba(245, 158, 11, 0.18);
  box-shadow: 0 0 25px var(--primary-glow);
}

.lang-icon {
  font-size: 1.8rem;
}

.lang-info strong {
  display: block;
  font-size: 0.95rem;
}

.lang-info small {
  color: var(--text-muted);
  font-size: 0.75rem;
}

.modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-top: 10px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.summary-pill {
  font-size: 0.85rem;
  color: var(--text-muted);
  display: flex;
  gap: 8px;
}

.summary-pill strong {
  color: var(--text-main);
}

.start-work-btn {
  padding: 14px 28px;
  font-size: 1.05rem;
  white-space: nowrap;
}

@media (max-width: 680px) {
  .modal-footer {
    flex-direction: column;
    text-align: center;
  }
}
</style>
