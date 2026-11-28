<template>
  <div class="office-walk-container">
    <!-- 3D Three.js Office Viewport -->
    <div class="canvas-viewport" ref="canvasContainer">
      <canvas ref="threeCanvas"></canvas>
    </div>

    <!-- Top HUD Navigation Guide -->
    <div class="walk-hud-top">
      <div class="hud-status glass-card">
        <span class="pulse-dot"></span>
        <div class="status-info">
          <small>MISSION OBJECTIVE</small>
          <strong>Follow Blue Navigation Path to Your Assigned Desk</strong>
        </div>
      </div>

      <div class="hud-right-stats">
        <!-- Energy Status Pill -->
        <div class="energy-pill glass-card" @click="$emit('open-vending')" title="Click to Visit Vending Machine">
          <span>⚡</span>
          <div class="energy-mini">
            <small>ENERGY</small>
            <div class="mini-bar">
              <div class="mini-fill" :style="{ width: energy + '%' }"></div>
            </div>
          </div>
          <span class="energy-num mono">{{ Math.round(energy) }}%</span>
        </div>

        <!-- Role Badge -->
        <div class="role-chip glass-card">
          <span class="role-icon">💻</span>
          <div class="role-text">
            <small>{{ roleData.levelDetails?.tag || 'SDE 1' }}</small>
            <strong>{{ roleData.langDetails?.name || 'JavaScript' }} Team</strong>
          </div>
        </div>
      </div>
    </div>

    <!-- Prompt to Sit Down (Press G) -->
    <div v-if="isNearDesk" class="sit-prompt-card glass-card pulse-glow">
      <div class="prompt-icon">🪑</div>
      <div class="prompt-text">
        <h3>Assigned Workstation Reached!</h3>
        <p>Log in to your workstation to check today's tickets and daily schedule.</p>
      </div>
      <button class="glass-btn btn-primary sit-btn" @click="handleSitDown">
        <span class="key-badge">G</span> Sit Down at Desk
      </button>
    </div>

    <!-- Prompt for Vending Machine (Press V) -->
    <div v-if="isNearVending" class="vending-prompt-card glass-card pulse-glow">
      <div class="prompt-icon">☕</div>
      <div class="prompt-text">
        <h3>Breakroom Vending Machine</h3>
        <p>Grab tea, espresso, or an energy drink to restore stamina.</p>
      </div>
      <button class="glass-btn btn-cyan" @click="$emit('open-vending')">
        <span class="key-badge">V</span> Open Vending Menu
      </button>
    </div>

    <!-- Walk Helper Controls / Hints -->
    <div class="walk-controls-bottom">
      <div class="nav-hint glass-card">
        <span>Controls: [W / A / S / D] Walk • [G] Sit • [V] Vending Machine</span>
      </div>

      <div class="action-buttons-bottom">
        <button class="glass-btn vending-quick-btn" @click="$emit('open-vending')">
          ☕ Breakroom Vending Machine
        </button>

        <button 
          v-if="!isNearDesk" 
          class="glass-btn btn-cyan auto-walk-btn pulse-glow"
          @click="autoWalkToDesk"
        >
          🏃 Fast-Walk to Assigned Desk ➔
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  profile: {
    type: Object,
    default: () => ({ name: 'BugHunter', gender: 'male', outfitColor: '#06b6d4', helmetColor: '#f59e0b' })
  },
  roleData: {
    type: Object,
    default: () => ({ level: 'sde1', language: 'javascript', levelDetails: { tag: 'SDE 1' }, langDetails: { name: 'JavaScript' } })
  },
  energy: {
    type: Number,
    default: 85
  }
});

const emit = defineEmits(['desk-seated', 'open-vending']);

const isNearDesk = ref(false);
const isNearVending = ref(false);
const isSeated = ref(false);

const canvasContainer = ref(null);
const threeCanvas = ref(null);

let scene, camera, renderer, animationFrameId;
let characterMesh, chairMesh, monitors = [];
let navPathMeshes = [];
let npcMeshes = [];
let characterPos = { x: 0, z: 12 };
let targetDeskPos = { x: 4.5, z: -3.5 };
let vendingPos = { x: -8.5, z: 6.0 };

let keysDown = { w: false, s: false, a: false, d: false };

function initThree() {
  const container = canvasContainer.value;
  if (!container || !threeCanvas.value) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0f1d);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 120);
  camera.position.set(0, 4.5, 17);
  camera.lookAt(0, 1.2, 8);

  renderer = new THREE.WebGLRenderer({ canvas: threeCanvas.value, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambient);

  const overheadSun = new THREE.DirectionalLight(0xfff7ed, 1.8);
  overheadSun.position.set(10, 20, 10);
  scene.add(overheadSun);

  buildOfficeFloor();
  buildDesksAndCubicles();
  buildBlueNavigationPath();
  buildVendingMachine();
  buildOfficeNPCs();
  buildReliableCharacter();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onWindowResize);

  animate();
}

function buildOfficeFloor() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 40),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // High-rise windows
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 10),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.6 })
  );
  glass.position.set(0, 5, -12);
  scene.add(glass);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 40),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 7.5;
  scene.add(ceiling);
}

function buildDesksAndCubicles() {
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 });

  const podPositions = [
    { x: -5, z: 2 },
    { x: 5, z: 2 },
    { x: -5, z: -4 },
    { x: 4.5, z: -3.5 } // Player desk
  ];

  podPositions.forEach((pod, idx) => {
    const isPlayerDesk = idx === 3;
    const group = new THREE.Group();

    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.8), deskMat);
    top.position.y = 1.3;
    group.add(top);

    // Legs
    [-1.4, 1.4].forEach(lx => {
      [-0.7, 0.7].forEach(lz => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), legMat);
        leg.position.set(lx, 0.65, lz);
        group.add(leg);
      });
    });

    // Dual Monitors
    [-0.6, 0.6].forEach(mx => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), legMat);
      stand.position.set(mx, 1.6, -0.4);
      group.add(stand);

      const mon = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.65, 0.06),
        new THREE.MeshBasicMaterial({ color: isPlayerDesk ? 0x38bdf8 : 0x1e293b })
      );
      mon.position.set(mx, 1.9, -0.4);
      mon.rotation.y = mx > 0 ? -0.15 : 0.15;
      group.add(mon);
      if (isPlayerDesk) monitors.push(mon);
    });

    if (isPlayerDesk) {
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.4, 0.05),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      banner.position.set(0, 2.7, -0.4);
      group.add(banner);
    }

    group.position.set(pod.x, 0, pod.z);
    scene.add(group);
  });
}

// 3D Vending Machine Model in the breakroom corner
function buildVendingMachine() {
  const vGroup = new THREE.Group();

  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 3.2, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 })
  );
  cabinet.position.y = 1.6;
  vGroup.add(cabinet);

  // Glass front showcase
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, transparent: true, opacity: 0.7 })
  );
  glass.position.set(0, 1.8, 0.61);
  vGroup.add(glass);

  // Neon glowing header
  const header = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.4, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  header.position.set(0, 3.0, 0.61);
  vGroup.add(header);

  vGroup.position.set(vendingPos.x, 0, vendingPos.z);
  scene.add(vGroup);
}

// Realistic Office NPCs working at desks and walking
function buildOfficeNPCs() {
  const npcColors = [0xa855f7, 0x10b981, 0xef4444, 0xf97316];
  const npcPositions = [
    { x: -5, z: 2.3, rot: Math.PI },   // Typing at left desk
    { x: 5, z: 2.3, rot: Math.PI },    // Typing at right desk
    { x: -5, z: -3.7, rot: Math.PI },  // Typing at back desk
    { x: -7.5, z: 6.2, rot: Math.PI / 2 } // Standing near vending machine sipping tea
  ];

  npcPositions.forEach((pos, idx) => {
    const npc = new THREE.Group();
    const outfitMat = new THREE.MeshStandardMaterial({ color: npcColors[idx] });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), outfitMat);
    torso.position.y = 0.95;
    npc.add(torso);

    // Head (securely attached)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), skinMat);
    head.position.y = 1.45;
    npc.add(head);

    // Hair
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    hair.position.y = 1.62;
    npc.add(hair);

    npc.position.set(pos.x, 0, pos.z);
    npc.rotation.y = pos.rot;
    scene.add(npc);

    npcMeshes.push({ mesh: npc, baseRot: pos.rot, typingTime: Math.random() * 10 });
  });
}

function buildBlueNavigationPath() {
  const points = [
    new THREE.Vector3(0, 0.02, 12),
    new THREE.Vector3(0, 0.02, 6),
    new THREE.Vector3(2.5, 0.02, 2),
    new THREE.Vector3(4.5, 0.02, -0.5),
    new THREE.Vector3(4.5, 0.02, -2.5)
  ];

  const curve = new THREE.CatmullRomCurve3(points);
  const arrowPoints = curve.getPoints(26);

  arrowPoints.forEach((pt, i) => {
    const arrow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.35),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.copy(pt);

    if (i < arrowPoints.length - 1) {
      const nextPt = arrowPoints[i + 1];
      const dir = new THREE.Vector2(nextPt.x - pt.x, nextPt.z - pt.z).normalize();
      arrow.rotation.z = Math.atan2(dir.y, dir.x) - Math.PI / 2;
    }
    scene.add(arrow);
    navPathMeshes.push(arrow);
  });
}

function buildReliableCharacter() {
  characterMesh = new THREE.Group();

  const outfitMat = new THREE.MeshStandardMaterial({ color: props.profile.outfitColor || '#06b6d4', roughness: 0.4 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: props.profile.helmetColor || '#f59e0b', roughness: 0.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.6, 0.28), outfitMat);
  torso.position.y = 1.0;
  characterMesh.add(torso);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  pack.position.set(0, 1.05, -0.2);
  characterMesh.add(pack);

  // Head and Visor (guaranteed visible and never culled)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.34), skinMat);
  head.position.y = 1.5;
  characterMesh.add(head);

  const hp = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), helmetMat);
  hp.position.y = 1.5;
  hp.rotation.z = Math.PI;
  characterMesh.add(hp);

  // Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), legMat);
  leftLeg.position.set(-0.13, 0.35, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.13;
  characterMesh.add(leftLeg);
  characterMesh.add(rightLeg);

  characterMesh.position.set(characterPos.x, 0, characterPos.z);
  scene.add(characterMesh);
}

function onKeyDown(e) {
  soundManager.init();
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysDown.w = true;
  if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysDown.s = true;
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysDown.a = true;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysDown.d = true;

  if ((e.key === 'g' || e.key === 'G') && isNearDesk.value && !isSeated.value) handleSitDown();
  if ((e.key === 'v' || e.key === 'V') && isNearVending.value) emit('open-vending');
}

function onKeyUp(e) {
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysDown.w = false;
  if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysDown.s = false;
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysDown.a = false;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysDown.d = false;
}

function autoWalkToDesk() {
  soundManager.playClick();
  const startX = characterPos.x;
  const startZ = characterPos.z;
  const endX = targetDeskPos.x;
  const endZ = targetDeskPos.z + 1.2;
  const startTime = performance.now();
  const duration = 2000;

  function step(now) {
    const elapsed = now - startTime;
    const p = Math.min(1, elapsed / duration);
    characterPos.x = startX + (endX - startX) * p;
    characterPos.z = startZ + (endZ - startZ) * p;

    if (characterMesh) {
      characterMesh.position.set(characterPos.x, 0, characterPos.z);
      characterMesh.position.y = Math.sin(p * Math.PI * 12) * 0.05;
    }
    if (p < 1) requestAnimationFrame(step);
    else isNearDesk.value = true;
  }
  requestAnimationFrame(step);
}

function handleSitDown() {
  if (isSeated.value) return;
  isSeated.value = true;
  soundManager.playClick();

  const startPos = { ...characterPos };
  const targetPos = { x: targetDeskPos.x, z: targetDeskPos.z + 0.4 };
  const startTime = performance.now();
  const duration = 800;

  function sitStep(now) {
    const p = Math.min(1, (now - startTime) / duration);
    characterMesh.position.x = startPos.x + (targetPos.x - startPos.x) * p;
    characterMesh.position.z = startPos.z + (targetPos.z - startPos.z) * p;
    characterMesh.position.y = -0.2 * p;
    characterMesh.rotation.y = Math.PI;

    if (p < 1) requestAnimationFrame(sitStep);
    else {
      monitors.forEach(m => m.material.color.set(0xf59e0b));
      setTimeout(() => { emit('desk-seated'); }, 500);
    }
  }
  requestAnimationFrame(sitStep);
}

function onWindowResize() {
  if (!canvasContainer.value || !renderer || !camera) return;
  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  const now = performance.now();

  // Navigation path pulsing
  navPathMeshes.forEach((mesh, idx) => {
    const wave = (Math.sin(now * 0.005 + idx * 0.3) + 1) / 2;
    mesh.material.opacity = 0.4 + wave * 0.6;
  });

  // Animate NPCs typing/talking
  npcMeshes.forEach((npc, i) => {
    npc.mesh.position.y = Math.sin(now * 0.004 + i) * 0.015;
    npc.mesh.rotation.y = npc.baseRot + Math.sin(now * 0.002 + i) * 0.05;
  });

  if (!isSeated.value) {
    let moving = false;
    const speed = 0.08;

    if (keysDown.w) { characterPos.z -= speed; characterMesh.rotation.y = Math.PI; moving = true; }
    if (keysDown.s) { characterPos.z += speed; characterMesh.rotation.y = 0; moving = true; }
    if (keysDown.a) { characterPos.x -= speed; characterMesh.rotation.y = -Math.PI / 2; moving = true; }
    if (keysDown.d) { characterPos.x += speed; characterMesh.rotation.y = Math.PI / 2; moving = true; }

    if (moving && characterMesh) {
      characterMesh.position.set(characterPos.x, 0, characterPos.z);
      characterMesh.position.y = Math.sin(now * 0.015) * 0.04;
    }

    const distDesk = Math.hypot(characterPos.x - targetDeskPos.x, characterPos.z - targetDeskPos.z);
    isNearDesk.value = distDesk < 2.2;

    const distVending = Math.hypot(characterPos.x - vendingPos.x, characterPos.z - vendingPos.z);
    isNearVending.value = distVending < 2.8;
  }

  if (characterMesh) {
    camera.position.x += (characterMesh.position.x - camera.position.x) * 0.08;
    camera.position.z += ((characterMesh.position.z + 5.5) - camera.position.z) * 0.08;
    camera.lookAt(characterMesh.position.x, 1.4, characterMesh.position.z - 2);
  }

  if (renderer && scene && camera) renderer.render(scene, camera);
}

onMounted(() => { initThree(); });

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('resize', onWindowResize);
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.office-walk-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.canvas-viewport {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
}

canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}

.walk-hud-top {
  position: absolute;
  top: 75px; left: 20px; right: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 30;
  pointer-events: none;
}

.walk-hud-top > * { pointer-events: auto; }

.hud-status {
  padding: 10px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.pulse-dot {
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--secondary);
  box-shadow: 0 0 12px var(--secondary);
  animation: pulseGlow 1s infinite;
}

.status-info small {
  display: block; font-size: 0.65rem; font-weight: 800; color: var(--text-muted);
}
.status-info strong { font-size: 0.95rem; }

.hud-right-stats {
  display: flex;
  gap: 12px;
  align-items: center;
}

.energy-pill {
  padding: 8px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.energy-mini {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.energy-mini small {
  font-size: 0.6rem;
  font-weight: 800;
  color: var(--text-muted);
}

.mini-bar {
  width: 60px;
  height: 5px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.mini-fill {
  height: 100%;
  background: #10b981;
}

.energy-num {
  font-size: 0.85rem;
  font-weight: 800;
  color: #38bdf8;
}

.role-chip {
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.role-icon { font-size: 1.4rem; }
.role-text small { font-size: 0.65rem; font-weight: 800; color: var(--primary); }
.role-text strong { font-size: 0.95rem; }

.sit-prompt-card, .vending-prompt-card {
  position: absolute;
  top: 45%; left: 50%;
  transform: translate(-50%, -50%);
  padding: 24px 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 14px;
  z-index: 40;
  border-color: var(--secondary);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7);
}

.vending-prompt-card {
  border-color: var(--primary);
}

.prompt-icon { font-size: 3rem; }
.prompt-text h3 { font-size: 1.4rem; font-weight: 900; }
.prompt-text p { color: var(--text-muted); font-size: 0.9rem; margin-top: 4px; }

.key-badge {
  background: #000; color: #fff; padding: 2px 8px; border-radius: 6px; font-family: var(--font-mono); font-weight: 900; margin-right: 6px;
}

.walk-controls-bottom {
  position: absolute;
  bottom: 24px; left: 20px; right: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 30;
  pointer-events: none;
}
.walk-controls-bottom > * { pointer-events: auto; }

.nav-hint {
  padding: 8px 18px; font-size: 0.8rem; color: var(--text-muted); font-family: var(--font-mono);
}

.action-buttons-bottom {
  display: flex;
  gap: 12px;
}

.vending-quick-btn {
  padding: 12px 18px;
  font-size: 0.9rem;
}

.auto-walk-btn {
  padding: 14px 24px; font-size: 0.95rem;
}
</style>
