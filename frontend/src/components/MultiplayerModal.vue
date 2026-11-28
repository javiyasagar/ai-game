<template>
  <div class="multiplayer-overlay">
    <div class="multiplayer-modal glass-card">
      <div class="modal-header">
        <div class="header-left">
          <span class="live-tag">● LOCAL WI-FI & SESSIONS</span>
          <h2>Bug & Brew Multiplayer Network</h2>
          <p>Collaborate with teammates in real-time, fixed shared sprint tickets, and chat.</p>
        </div>
        <button class="close-btn glass-btn" @click="$emit('close')">✕</button>
      </div>

      <!-- Tabs: Sessions | Live Team Chat -->
      <div class="mp-tabs">
        <button 
          class="tab-btn" 
          :class="{ active: currentTab === 'sessions' }"
          @click="currentTab = 'sessions'"
        >
          🌐 Active Sessions ({{ rooms.length }})
        </button>
        <button 
          class="tab-btn" 
          :class="{ active: currentTab === 'chat' }"
          @click="currentTab = 'chat'"
        >
          💬 Team Proximity Chat (Online)
        </button>
      </div>

      <!-- SESSIONS BROWSER -->
      <div v-if="currentTab === 'sessions'" class="sessions-view">
        <div class="create-bar">
          <input 
            type="text" 
            v-model="newRoomName" 
            placeholder="Room Name (e.g. Sprint 42 Squad)"
          />
          <button class="glass-btn btn-primary" @click="createRoom">
            + Host New Session
          </button>
        </div>

        <div class="rooms-list">
          <div 
            v-for="room in rooms" 
            :key="room.id"
            class="room-card glass-card"
          >
            <div class="room-info">
              <span class="room-id mono">{{ room.id }}</span>
              <div class="room-name">{{ room.name }}</div>
              <div class="room-sub">Host: <strong>{{ room.host }}</strong> • Level: <strong>{{ room.level.toUpperCase() }}</strong></div>
            </div>

            <div class="room-players">
              <span>👥 {{ room.players.length }}/{{ room.maxPlayers }} Players</span>
              <div class="player-chips">
                <span v-for="(p, pi) in room.players" :key="pi" class="p-chip">{{ p }}</span>
              </div>
            </div>

            <button 
              class="glass-btn btn-cyan join-room-btn"
              @click="joinRoom(room.id)"
            >
              Join Session ➔
            </button>
          </div>
        </div>
      </div>

      <!-- TEAM CHAT & QUICK CALLOUTS -->
      <div v-else class="chat-view">
        <!-- Quick Callouts Bar -->
        <div class="quick-callouts">
          <span class="callout-label">QUICK CHAT:</span>
          <button 
            v-for="(qc, qci) in quickChats" 
            :key="qci"
            class="qc-btn glass-btn"
            @click="sendQuickChat(qc)"
          >
            {{ qc }}
          </button>
        </div>

        <!-- Chat Log -->
        <div class="chat-log mono">
          <div 
            v-for="(msg, mi) in chatMessages" 
            :key="mi" 
            class="chat-entry"
            :class="{ 'is-me': msg.sender === profileName }"
          >
            <span class="sender-tag">[{{ msg.sender }}]:</span>
            <span class="msg-text">{{ msg.text }}</span>
          </div>
        </div>

        <!-- Chat Input -->
        <div class="chat-input-bar">
          <input 
            type="text" 
            v-model="outgoingMessage" 
            placeholder="Type team message or ask for help with ticket..."
            @keydown.enter="sendChatMessage"
          />
          <button class="glass-btn btn-primary" @click="sendChatMessage">
            Send ➔
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  profileName: { type: String, default: 'BugHunter' },
  level: { type: String, default: 'sde1' }
});

defineEmits(['close']);

const currentTab = ref('sessions');
const newRoomName = ref('');
const outgoingMessage = ref('');
const rooms = ref([]);

const quickChats = [
  'Need help with this bug!',
  'Can you review my code?',
  'Let\'s join the meeting.',
  'Task completed!'
];

const chatMessages = ref([
  { sender: 'Dave_Lead', text: 'Staging cluster is ready. Watch out for database connection pools!' },
  { sender: 'Priya_QA', text: 'Assigned new blocker tickets to SDE queue. Let me know if you need replication steps.' }
]);

async function loadRooms() {
  try {
    const res = await fetch('/api/multiplayer/rooms');
    const data = await res.json();
    if (data.rooms) rooms.value = data.rooms;
  } catch (e) {
    rooms.value = [
      { id: 'ROOM-101', name: 'Sprint 42 War Room', host: 'Dave_Lead', level: 'sde3', players: ['Dave_Lead', 'Sarah_Dev'], maxPlayers: 6 },
      { id: 'ROOM-204', name: 'Open Office Bug Bash', host: 'Priya_QA', level: 'sde1', players: ['Priya_QA'], maxPlayers: 8 }
    ];
  }
}

async function createRoom() {
  soundManager.playClick();
  const name = newRoomName.value.trim() || `${props.profileName}'s Squad`;

  try {
    const res = await fetch('/api/multiplayer/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName: props.profileName, roomName: name, level: props.level })
    });
    const data = await res.json();
    if (data.room) {
      rooms.value.unshift(data.room);
      newRoomName.value = '';
      currentTab.value = 'chat';
      chatMessages.value.push({ sender: 'System', text: `Session ${data.room.id} created! Connected to local room.` });
    }
  } catch (e) {
    currentTab.value = 'chat';
  }
}

async function joinRoom(roomId) {
  soundManager.playClick();
  try {
    await fetch('/api/multiplayer/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, playerName: props.profileName })
    });
    currentTab.value = 'chat';
    chatMessages.value.push({ sender: 'System', text: `Joined session ${roomId}! Collaborating with team.` });
  } catch (e) {
    currentTab.value = 'chat';
  }
}

function sendChatMessage() {
  if (!outgoingMessage.value.trim()) return;
  soundManager.playClick();
  chatMessages.value.push({
    sender: props.profileName,
    text: outgoingMessage.value.trim()
  });
  outgoingMessage.value = '';
}

function sendQuickChat(text) {
  soundManager.playClick();
  chatMessages.value.push({
    sender: props.profileName,
    text
  });
}

onMounted(() => {
  loadRooms();
});
</script>

<style scoped>
.multiplayer-overlay {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(9, 13, 22, 0.88);
  backdrop-filter: blur(18px);
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.multiplayer-modal {
  width: 100%;
  max-width: 820px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 80vh;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.live-tag {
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
}

.mp-tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
}

.tab-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-weight: 800;
  font-size: 0.85rem;
  padding: 6px 14px;
  border-radius: 8px;
  cursor: pointer;
}

.tab-btn.active {
  background: rgba(255, 255, 255, 0.12);
  color: var(--text-main);
}

/* Sessions View */
.sessions-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  overflow: hidden;
}

.create-bar {
  display: flex;
  gap: 10px;
}

.create-bar input {
  flex: 1;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-family: var(--font-sans);
  outline: none;
}

.rooms-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex: 1;
}

.room-card {
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.room-id {
  font-size: 0.75rem;
  color: var(--secondary);
}

.room-name {
  font-size: 0.95rem;
  font-weight: 800;
}

.room-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.room-players {
  font-size: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.player-chips {
  display: flex;
  gap: 4px;
}

.p-chip {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
}

.join-room-btn {
  padding: 8px 16px;
  font-size: 0.85rem;
}

/* Chat View */
.chat-view {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  overflow: hidden;
}

.quick-callouts {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.callout-label {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--text-muted);
}

.qc-btn {
  padding: 4px 10px;
  font-size: 0.7rem;
}

.chat-log {
  flex: 1;
  background: #050811;
  border-radius: 10px;
  padding: 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.8rem;
}

.chat-entry {
  display: flex;
  gap: 8px;
}

.sender-tag {
  color: var(--secondary);
  font-weight: 700;
}

.is-me .sender-tag {
  color: #fbbf24;
}

.chat-input-bar {
  display: flex;
  gap: 10px;
}

.chat-input-bar input {
  flex: 1;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-family: var(--font-sans);
  outline: none;
}
</style>
