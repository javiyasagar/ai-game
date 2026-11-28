<template>
  <div class="workstation-container">
    <!-- Top Engineering Dashboard Header -->
    <header class="workstation-header">
      <div class="header-left">
        <div class="brand-pill">
          <span>☕</span>
          <strong>BUG & BREW OS</strong>
          <span class="env-tag">PROD-CLUSTER</span>
        </div>

        <div class="role-pill">
          <span class="role-badge" :style="{ backgroundColor: roleData.levelDetails?.badgeColor || '#06b6d4' }">
            {{ roleData.levelDetails?.tag || 'SDE 1' }}
          </span>
          <span class="lang-tag">{{ roleData.langDetails?.icon }} {{ roleData.langDetails?.name }}</span>
        </div>
      </div>

      <div class="header-center">
        <!-- Daily Schedule Button -->
        <button 
          class="glass-btn schedule-toggle-btn"
          :class="{ active: showScheduleModal }"
          @click="showScheduleModal = !showScheduleModal"
        >
          📅 Daily Schedule & Meetings ({{ scheduleItems.length }})
        </button>
      </div>

      <div class="header-right">
        <!-- Ticket Progress -->
        <div class="stat-pill ticket-stat">
          <span class="pill-label">SPRINT TICKETS</span>
          <span class="pill-val">{{ completedTaskCount }}/{{ taskList.length }}</span>
        </div>

        <!-- Workday Countdown Timer -->
        <div class="stat-pill timer-stat" :class="{ 'timer-urgent': timeLeft <= 30 }">
          <span class="pill-label">DEADLINE</span>
          <span class="pill-val mono">{{ formattedTime }}</span>
        </div>
      </div>
    </header>

    <!-- Dual Monitor Workstation Grid -->
    <div class="workspace-grid">
      <!-- LEFT MONITOR: Jira / Sprint Kanban & Team Updates -->
      <div class="monitor-panel left-monitor glass-card">
        <div class="monitor-header">
          <div class="tab-list">
            <button 
              class="tab-btn" 
              :class="{ active: leftTab === 'tickets' }"
              @click="leftTab = 'tickets'"
            >
              📋 Sprint Tickets ({{ taskList.length }})
            </button>
            <button 
              class="tab-btn" 
              :class="{ active: leftTab === 'schedule' }"
              @click="leftTab = 'schedule'"
            >
              📅 Daily Schedule
            </button>
            <button 
              class="tab-btn" 
              :class="{ active: leftTab === 'standup' }"
              @click="leftTab = 'standup'"
            >
              🎙️ Standup Meeting
            </button>
          </div>
        </div>

        <!-- Tab 1: Sprint Tickets Board -->
        <div v-if="leftTab === 'tickets'" class="ticket-list-body">
          <div 
            v-for="(task, idx) in taskList" 
            :key="task.id"
            class="ticket-card glass-btn"
            :class="{ 
              active: activeTaskIndex === idx, 
              resolved: task.isResolved 
            }"
            @click="selectTask(idx)"
          >
            <div class="ticket-top">
              <span class="ticket-id">{{ task.id }}</span>
              <span class="ticket-sev" :class="task.severity.toLowerCase()">{{ task.severity }}</span>
              <span v-if="task.isResolved" class="resolved-badge">✓ RESOLVED</span>
            </div>

            <div class="ticket-title">{{ task.title }}</div>
            <div class="ticket-summary">{{ task.summary }}</div>

            <div class="ticket-footer">
              <span class="reporter-tag">👤 {{ task.reporter }}</span>
              <span class="status-indicator-tag">
                {{ task.isResolved ? 'Merged to Main' : 'Needs Code Patch' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Tab 2: Daily Schedule View -->
        <div v-else-if="leftTab === 'schedule'" class="schedule-body">
          <div class="schedule-intro">
            <h4>Engineering Calendar — {{ roleData.levelDetails?.title }}</h4>
            <p>Maintain sprint velocity, join mandatory syncs, and triage QA escalations.</p>
          </div>

          <div class="timeline-list">
            <div 
              v-for="(item, i) in scheduleItems" 
              :key="i"
              class="timeline-item"
              :class="{ completed: item.done }"
            >
              <div class="time-col mono">{{ item.time }}</div>
              <div class="timeline-dot"></div>
              <div class="timeline-content">
                <strong>{{ item.title }}</strong>
                <p>{{ item.desc }}</p>
                <span class="item-badge">{{ item.category }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Tab 3: Daily Standup Meeting -->
        <div v-else-if="leftTab === 'standup'" class="standup-body">
          <div class="meeting-card glass-card">
            <div class="meeting-header">
              <span class="live-dot"></span>
              <h4>Sprint 42 Daily Standup Call</h4>
            </div>

            <div class="chat-thread">
              <div class="chat-bubble">
                <strong>Marcus (Project Manager):</strong>
                <p>Welcome {{ profile.name }}! We have customer demos this afternoon. How is the {{ roleData.langDetails?.name }} backend hotfix progressing?</p>
              </div>

              <div class="chat-bubble qa-bubble">
                <strong>Priya (QA Tester):</strong>
                <p>Heads up, I assigned {{ taskList.length }} blocker tickets to your queue. Please verify unit test coverage before deploying!</p>
              </div>

              <div v-if="standupDone" class="chat-bubble player-bubble">
                <strong>{{ profile.name }} (You):</strong>
                <p>Patching the root causes now. All automated tests will be green before deadline!</p>
              </div>
            </div>

            <button 
              v-if="!standupDone"
              class="glass-btn btn-cyan join-meeting-btn pulse-glow"
              @click="attendStandup"
            >
              🎙️ Share Daily Update & Commit to Sprint (+200 Coins)
            </button>
            <div v-else class="standup-checked">
              ✓ Standup Attended • Sprint Velocity Bonus Claimed
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT MONITOR: Real-World Code Debugger & Test Suite -->
      <div class="monitor-panel right-monitor glass-card">
        <div class="ide-header">
          <div class="ide-tab active">
            <span>📄</span>
            <span class="mono">{{ currentTaskFile }}</span>
            <span class="unsaved-dot" v-if="!currentTask?.isResolved"></span>
          </div>

          <div class="ide-actions">
            <button 
              class="glass-btn run-test-btn"
              :disabled="isRunningTests"
              @click="runTestSuite"
            >
              ▶ Run Test Suite
            </button>

            <button 
              class="glass-btn btn-primary deploy-btn"
              :disabled="!testPassed || currentTask?.isResolved"
              @click="deploySolution"
            >
              🚀 Deploy Fix & Close Ticket
            </button>
          </div>
        </div>

        <!-- Buggy Code Viewer -->
        <div class="ide-code-box">
          <div class="line-numbers">
            <span v-for="n in 8" :key="n">{{ n }}</span>
          </div>
          <pre class="code-pre"><code>{{ currentTask?.code }}</code></pre>
        </div>

        <!-- Patch Solutions Selector -->
        <div class="solution-picker">
          <div class="picker-label">
            <span>SELECT PROPOSED CODE FIX</span>
            <small>Choose the correct engineering pattern to satisfy QA regression tests</small>
          </div>

          <div class="solutions-list">
            <label 
              v-for="opt in currentTask?.options" 
              :key="opt.id"
              class="solution-option glass-btn"
              :class="{ 
                selected: selectedOptionId === opt.id,
                correct: testsExecuted && opt.isCorrect,
                wrong: testsExecuted && selectedOptionId === opt.id && !opt.isCorrect
              }"
            >
              <input 
                type="radio" 
                name="solutionOption" 
                :value="opt.id" 
                v-model="selectedOptionId"
                :disabled="currentTask?.isResolved"
              />
              <div class="opt-body">
                <pre class="opt-code"><code>{{ opt.code }}</code></pre>
                <div v-if="testsExecuted && selectedOptionId === opt.id" class="opt-expl">
                  {{ opt.explanation }}
                </div>
              </div>
            </label>
          </div>
        </div>

        <!-- Test Suite Console Terminal -->
        <div class="ide-terminal">
          <div class="terminal-bar">
            <span>TERMINAL: Automated Test Runner ({{ roleData.langDetails?.framework }})</span>
            <span v-if="isRunningTests" class="spinner-small"></span>
          </div>
          <div class="terminal-output mono">
            <div v-for="(log, idx) in terminalLogs" :key="idx" :class="log.type">
              {{ log.text }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- GTA-Style Live Call HUD Component -->
    <div v-if="activeCall" class="gta-call-container glass-card pulse-glow">
      <div class="call-top-bar">
        <span class="call-status">{{ callStatusText }}</span>
        <span class="call-timer mono">{{ callDuration }}s</span>
      </div>

      <div class="caller-profile">
        <div class="caller-avatar-wrap">
          <div class="caller-avatar">{{ activeCall.avatar }}</div>
          <div class="caller-badge">{{ activeCall.role }}</div>
        </div>
        <div class="caller-info">
          <h4>{{ activeCall.name }}</h4>
          <p>{{ activeCall.topic }}</p>
        </div>
      </div>

      <!-- Dialogue text -->
      <div class="call-message-bubble">
        "{{ activeCall.message }}"
      </div>

      <!-- Interactive Call Action Responses -->
      <div class="call-actions">
        <button 
          v-for="(resp, i) in activeCall.responses" 
          :key="i"
          class="glass-btn call-resp-btn"
          @click="respondToCall(resp)"
        >
          {{ resp.text }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  profile: {
    type: Object,
    default: () => ({ name: 'BugHunter', gender: 'male' })
  },
  roleData: {
    type: Object,
    default: () => ({ level: 'sde1', language: 'javascript' })
  }
});

const emit = defineEmits(['day-finished', 'fired']);

// State
const timeLeft = ref(180);
const leftTab = ref('tickets');
const showScheduleModal = ref(false);
const taskList = ref([]);
const activeTaskIndex = ref(0);
const selectedOptionId = ref(null);
const isRunningTests = ref(false);
const testsExecuted = ref(false);
const testPassed = ref(false);
const terminalLogs = ref([
  { type: 'info', text: 'Workstation ready. Select a ticket to inspect code and run unit tests.' }
]);
const standupDone = ref(false);
const attendanceBonus = ref(0);

// GTA Phone Call State
const activeCall = ref(null);
const callDuration = ref(0);
let callTimer = null;
let mainTimerInterval = null;

const currentTask = computed(() => taskList.value[activeTaskIndex.value] || null);
const completedTaskCount = computed(() => taskList.value.filter(t => t.isResolved).length);

const currentTaskFile = computed(() => {
  const lang = props.roleData.language;
  const taskId = currentTask.value?.id || 'TICK-101';
  if (lang === 'python') return `${taskId.toLowerCase()}_service.py`;
  if (lang === 'javascript') return `${taskId.toLowerCase()}_controller.js`;
  if (lang === 'java') return `${taskId}Service.java`;
  return `${taskId.toLowerCase()}_buffer.cpp`;
});

const formattedTime = computed(() => {
  const m = Math.floor(timeLeft.value / 60);
  const s = Math.floor(timeLeft.value % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
});

const callStatusText = computed(() => {
  return activeCall.value?.isConnected ? '● CALL IN PROGRESS' : '🔔 INCOMING CALL...';
});

// Daily Schedule Items
const scheduleItems = ref([
  { time: '09:30 AM', title: 'Daily Engineering Standup', desc: 'Sync with QA & Product Manager on blockers', category: 'MEETING', done: false },
  { time: '10:00 AM', title: 'Ticket 1: Critical Bug Investigation', desc: 'Isolate root cause and verify regression test suite', category: 'DEV', done: false },
  { time: '11:15 AM', title: 'Live QA Sync Call', desc: 'Address staging environment triage alerts', category: 'SYNC', done: false },
  { time: '01:30 PM', title: 'Ticket 2: Production Performance Patch', desc: 'Resolve concurrency / latency issues and deploy', category: 'DEV', done: false },
  { time: '03:00 PM', title: 'Sprint Review & Demo Clearance', desc: 'Ship release build to production cluster', category: 'RELEASE', done: false }
]);

async function loadChallenges() {
  const level = props.roleData.level || 'sde1';
  const lang = props.roleData.language || 'javascript';

  try {
    const res = await fetch(`/api/phase2/challenges?level=${level}&lang=${lang}`);
    const data = await res.json();
    if (data.tasks && data.tasks.length > 0) {
      taskList.value = data.tasks.map(t => ({ ...t, isResolved: false }));
      timeLeft.value = data.timeLimit || 180;
    }
  } catch (err) {
    console.warn('Backend challenges fetch failed, using fallback', err);
  }

  // Fallback if empty
  if (taskList.value.length === 0) {
    taskList.value = [
      {
        id: 'TICK-201',
        title: 'API Middleware Missing next()',
        severity: 'BLOCKER',
        reporter: 'Priya (QA Tester)',
        summary: 'Checkout requests hang indefinitely with 504 Gateway Timeout.',
        code: `function verifyApiKey(req, res, next) {\n  if (!req.headers['x-api-key']) return res.status(401).end();\n  // BUG: missing next() call\n}`,
        options: [
          { id: 'opt_1', code: `  return next();`, isCorrect: true, explanation: 'Invoke next() to pass request control downstream.' },
          { id: 'opt_2', code: `  return res.status(200);`, isCorrect: false, explanation: 'Does not pass execution.' }
        ],
        tests: [{ name: 'test_pipeline_proceeds', passed: true }]
      }
    ];
  }
}

function selectTask(idx) {
  soundManager.playClick();
  activeTaskIndex.value = idx;
  selectedOptionId.value = null;
  testsExecuted.value = false;
  testPassed.value = false;
  terminalLogs.value = [
    { type: 'info', text: `Switched to ticket ${taskList.value[idx]?.id}. Review buggy code snippet above.` }
  ];
}

async function runTestSuite() {
  if (!selectedOptionId.value) {
    terminalLogs.value.push({ type: 'error', text: '⚠️ Please select a proposed code patch option first.' });
    soundManager.playTestFail();
    return;
  }

  soundManager.playClick();
  isRunningTests.value = true;
  testsExecuted.value = true;
  terminalLogs.value = [
    { type: 'info', text: `[TEST RUNNER] Executing test suite for ${currentTaskFile.value}...` }
  ];

  try {
    const res = await fetch('/api/phase2/submit-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        level: props.roleData.level,
        language: props.roleData.language,
        taskId: currentTask.value.id,
        selectedOptionId: selectedOptionId.value
      })
    });
    const data = await res.json();

    setTimeout(() => {
      isRunningTests.value = false;
      if (data.isCorrect) {
        testPassed.value = true;
        soundManager.playTestPass();
        terminalLogs.value.push(
          { type: 'success', text: `✓ Test suite passed: 100% assertions satisfied.` },
          { type: 'success', text: `EXPLANATION: ${data.explanation}` },
          { type: 'info', text: `Ready to deploy. Click "Deploy Fix & Close Ticket" to merge PR.` }
        );
      } else {
        testPassed.value = false;
        soundManager.playTestFail();
        terminalLogs.value.push(
          { type: 'error', text: `❌ FAIL: Unit tests failed with assertion regression.` },
          { type: 'error', text: `EXPLANATION: ${data.explanation}` },
          { type: 'info', text: `Select a different code patch option and retry.` }
        );
      }
    }, 600);
  } catch (err) {
    isRunningTests.value = false;
    const selected = currentTask.value.options.find(o => o.id === selectedOptionId.value);
    testPassed.value = selected?.isCorrect || false;
    if (testPassed.value) {
      soundManager.playTestPass();
      terminalLogs.value.push({ type: 'success', text: '✓ All automated tests passed successfully.' });
    } else {
      soundManager.playTestFail();
      terminalLogs.value.push({ type: 'error', text: '❌ Test assertion failed. Review the code fix.' });
    }
  }
}

function deploySolution() {
  if (!testPassed.value || !currentTask.value) return;

  soundManager.playVictoryFanfare();
  currentTask.value.isResolved = true;

  // Mark matching schedule item
  if (scheduleItems.value[1]) scheduleItems.value[1].done = true;
  if (completedTaskCount.value >= 2 && scheduleItems.value[3]) scheduleItems.value[3].done = true;

  terminalLogs.value.push(
    { type: 'success', text: `🚀 DEPLOYED: Ticket ${currentTask.value.id} closed and hotfix pushed to prod!` }
  );

  // Check if all tasks finished
  if (completedTaskCount.value === taskList.value.length) {
    setTimeout(() => {
      handleCompleteDay();
    }, 1000);
  }
}

function attendStandup() {
  soundManager.playClick();
  soundManager.playTestPass();
  standupDone.value = true;
  attendanceBonus.value = 1;
  scheduleItems.value[0].done = true;
}

// GTA Live Calls System
function triggerIncomingCall(callerData) {
  soundManager.startPhoneRing();
  activeCall.value = {
    ...callerData,
    isConnected: false
  };

  callTimer = setInterval(() => {
    callDuration.value++;
  }, 1000);
}

function respondToCall(resp) {
  soundManager.stopPhoneRing();
  soundManager.playCallConnect();

  if (activeCall.value) {
    activeCall.value.isConnected = true;
    activeCall.value.message = resp.reply;
  }

  setTimeout(() => {
    soundManager.stopPhoneRing();
    clearInterval(callTimer);
    activeCall.value = null;
    callDuration.value = 0;
  }, 1800);
}

async function handleCompleteDay() {
  clearInterval(mainTimerInterval);
  soundManager.stopPhoneRing();

  const timeElapsed = (props.roleData.levelDetails?.timeLimit || 180) - timeLeft.value;

  try {
    const res = await fetch('/api/phase2/finish-day', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: props.profile.id,
        level: props.roleData.level,
        timeElapsed,
        tasksSolved: completedTaskCount.value,
        totalTasks: taskList.value.length,
        attendanceScore: attendanceBonus.value
      })
    });
    const data = await res.json();
    emit('day-finished', data);
  } catch (err) {
    // Local fallback
    emit('day-finished', {
      status: 'promoted',
      isSuccess: true,
      performanceTier: 'A',
      earnedCoins: props.roleData.levelDetails?.coins || 2500,
      breakdown: { base: props.roleData.levelDetails?.coins || 2500, speedBonus: 500, meetingBonus: 200 },
      message: 'Sprint successfully completed!'
    });
  }
}

function handleTimeExpired() {
  clearInterval(mainTimerInterval);
  soundManager.stopPhoneRing();
  soundManager.playFiredSound();

  emit('fired', {
    reason: 'Sprint deadline expired! Critical production bugs remained unresolved.',
    tasksSolved: completedTaskCount.value,
    totalTasks: taskList.value.length
  });
}

onMounted(async () => {
  await loadChallenges();

  // Start Workday Countdown
  mainTimerInterval = setInterval(() => {
    timeLeft.value--;
    if (timeLeft.value <= 0) {
      timeLeft.value = 0;
      handleTimeExpired();
    }
  }, 1000);

  // Trigger GTA-Style QA Call after 12 seconds
  setTimeout(() => {
    triggerIncomingCall({
      name: 'Priya (QA Lead)',
      role: 'QA Automation',
      avatar: '👩‍💻',
      topic: 'Staging Environment Blocker',
      message: `Hey ${props.profile.name}! Staging health check is throwing 500 errors on the ${props.roleData.langDetails?.name} service. Did you push the fix yet?`,
      responses: [
        { text: 'Running test suite now, patch is ready!', reply: 'Awesome! Merge it ASAP so we can unblock the release pipeline.' },
        { text: 'Found the root cause in the DTO, deploying in 2 mins.', reply: 'Great catch! I will monitor the staging graphs.' }
      ]
    });
  }, 12000);

  // Trigger Second PM Call after 45 seconds if still in progress
  setTimeout(() => {
    if (completedTaskCount.value < taskList.value.length) {
      triggerIncomingCall({
        name: 'Marcus (Product Manager)',
        role: 'PM Lead',
        avatar: '👔',
        topic: 'Sprint Velocity Check',
        message: 'Client executives are joining the live demo shortly! Are we on track to deliver all sprint tickets?',
        responses: [
          { text: 'Everything is under control, closing tickets now.', reply: 'Terrific, the team is counting on you!' },
          { text: 'Need 1 more minute to verify edge cases.', reply: 'Understood. Quality first, keep me posted!' }
        ]
      });
    }
  }, 45000);
});

onUnmounted(() => {
  clearInterval(mainTimerInterval);
  clearInterval(callTimer);
  soundManager.stopPhoneRing();
});
</script>

<style scoped>
.workstation-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #090d16;
  padding: 70px 20px 20px;
  overflow: hidden;
  position: relative;
}

.workstation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.header-left, .header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-pill, .role-pill, .stat-pill {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  padding: 6px 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
}

.env-tag {
  font-size: 0.65rem;
  background: rgba(16, 185, 129, 0.2);
  color: #10b981;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: var(--font-mono);
}

.role-badge {
  font-size: 0.7rem;
  font-weight: 900;
  color: #000;
  padding: 2px 8px;
  border-radius: 999px;
  font-family: var(--font-mono);
}

.schedule-toggle-btn {
  padding: 8px 16px;
  font-size: 0.85rem;
}

.stat-pill {
  flex-direction: column;
  align-items: flex-start;
  border-radius: 12px;
  padding: 4px 12px;
  gap: 2px;
}

.pill-label {
  font-size: 0.6rem;
  font-weight: 800;
  color: var(--text-muted);
}

.pill-val {
  font-size: 1.1rem;
  font-weight: 900;
  color: #fff;
}

.timer-stat .pill-val {
  color: var(--secondary);
}

.timer-stat.timer-urgent {
  border-color: var(--danger);
  animation: pulseGlow 0.8s infinite;
}

.timer-stat.timer-urgent .pill-val {
  color: var(--danger);
}

/* Workspace Dual Monitor Layout */
.workspace-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 420px 1fr;
  gap: 16px;
  min-height: 0;
}

@media (max-width: 1024px) {
  .workspace-grid {
    grid-template-columns: 1fr;
    grid-template-rows: 280px 1fr;
    overflow-y: auto;
  }
}

.monitor-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
}

/* Left Monitor Tabs */
.monitor-header {
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px 12px;
}

.tab-list {
  display: flex;
  gap: 6px;
}

.tab-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.8rem;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
}

.tab-btn.active {
  background: rgba(255, 255, 255, 0.12);
  color: var(--text-main);
}

.ticket-list-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

.ticket-card {
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 6px;
}

.ticket-card.active {
  border-color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
}

.ticket-card.resolved {
  opacity: 0.7;
  border-color: #10b981;
}

.ticket-top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ticket-id {
  font-family: var(--font-mono);
  font-weight: 800;
  font-size: 0.8rem;
  color: var(--secondary);
}

.ticket-sev {
  font-size: 0.65rem;
  font-weight: 900;
  padding: 2px 6px;
  border-radius: 4px;
}

.ticket-sev.blocker { background: #ef4444; color: #fff; }
.ticket-sev.critical { background: #f97316; color: #000; }
.ticket-sev.high { background: #eab308; color: #000; }

.resolved-badge {
  font-size: 0.7rem;
  color: #10b981;
  font-weight: 800;
}

.ticket-title {
  font-size: 0.95rem;
  font-weight: 800;
}

.ticket-summary {
  font-size: 0.75rem;
  color: var(--text-muted);
  line-height: 1.3;
}

.ticket-footer {
  width: 100%;
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  color: var(--text-muted);
  margin-top: 4px;
}

/* Schedule Tab */
.schedule-body, .standup-body {
  padding: 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
  padding-left: 6px;
}

.timeline-item {
  display: grid;
  grid-template-columns: 75px 20px 1fr;
  align-items: flex-start;
  gap: 8px;
}

.timeline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--secondary);
  margin-top: 5px;
}

.timeline-item.completed .timeline-dot {
  background: #10b981;
}

.timeline-content strong {
  font-size: 0.85rem;
  display: block;
}

.timeline-content p {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.item-badge {
  font-size: 0.65rem;
  font-family: var(--font-mono);
  color: var(--primary);
}

/* Standup Call UI */
.meeting-card {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.meeting-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.live-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ef4444;
  animation: pulseGlow 1s infinite;
}

.chat-thread {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chat-bubble {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 0.8rem;
}

.chat-bubble strong {
  display: block;
  color: var(--primary);
  margin-bottom: 2px;
}

.qa-bubble strong {
  color: var(--secondary);
}

.player-bubble {
  background: rgba(6, 182, 212, 0.15);
  border: 1px solid rgba(6, 182, 212, 0.3);
}

.player-bubble strong {
  color: #38bdf8;
}

.join-meeting-btn {
  padding: 12px;
  font-size: 0.85rem;
}

.standup-checked {
  color: #10b981;
  font-size: 0.85rem;
  font-weight: 800;
  text-align: center;
}

/* RIGHT MONITOR: IDE */
.right-monitor {
  display: flex;
  flex-direction: column;
}

.ide-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.ide-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  font-size: 0.85rem;
}

.unsaved-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--primary);
}

.ide-actions {
  display: flex;
  gap: 8px;
}

.run-test-btn, .deploy-btn {
  padding: 8px 16px;
  font-size: 0.8rem;
}

.ide-code-box {
  background: #050811;
  padding: 14px 16px;
  display: flex;
  gap: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  max-height: 190px;
  overflow-y: auto;
}

.line-numbers {
  display: flex;
  flex-direction: column;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: #475569;
  user-select: none;
}

.code-pre {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: #e2e8f0;
  white-space: pre-wrap;
}

.solution-picker {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
}

.picker-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--text-muted);
}

.solutions-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.solution-option {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 14px;
  cursor: pointer;
  text-align: left;
}

.solution-option.selected {
  border-color: var(--secondary);
  background: rgba(6, 182, 212, 0.15);
}

.solution-option.correct {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.15);
}

.solution-option.wrong {
  border-color: var(--danger);
  background: rgba(239, 68, 68, 0.15);
}

.opt-code {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: #38bdf8;
  white-space: pre-wrap;
  margin: 0;
}

.opt-expl {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 4px;
}

.ide-terminal {
  background: #020408;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px 16px;
  height: 140px;
  display: flex;
  flex-direction: column;
}

.terminal-bar {
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.terminal-output {
  flex: 1;
  overflow-y: auto;
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.terminal-output .info { color: #94a3b8; }
.terminal-output .success { color: #4ade80; font-weight: 700; }
.terminal-output .error { color: #f87171; font-weight: 700; }

/* GTA-Style Phone Call HUD */
.gta-call-container {
  position: absolute;
  bottom: 24px;
  right: 24px;
  width: 340px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  z-index: 80;
  border-color: var(--primary);
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.8);
}

.call-top-bar {
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--primary);
}

.caller-profile {
  display: flex;
  align-items: center;
  gap: 12px;
}

.caller-avatar {
  font-size: 2.2rem;
}

.caller-badge {
  font-size: 0.65rem;
  color: var(--text-muted);
}

.caller-info h4 {
  font-size: 1rem;
  font-weight: 900;
}

.caller-info p {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.call-message-bubble {
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 0.85rem;
  font-style: italic;
  line-height: 1.35;
}

.call-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.call-resp-btn {
  padding: 10px;
  font-size: 0.8rem;
  text-align: left;
}
</style>
