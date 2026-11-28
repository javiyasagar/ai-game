<template>
  <div class="lift-container">
    <!-- 3D Three.js Viewport -->
    <div class="canvas-viewport" ref="canvasContainer">
      <canvas ref="threeCanvas"></canvas>
    </div>

    <!-- Interactive Elevator UI Control Overlay -->
    <div class="lift-hud">
      <!-- Status pill -->
      <div class="hud-status glass-card">
        <span class="status-indicator" :class="liftState"></span>
        <div class="status-text">
          <small>CURRENT LOCATION</small>
          <strong>{{ locationLabel }}</strong>
        </div>
        <div class="floor-badge">
          <span class="badge-num">{{ currentFloor }}</span>
          <span class="badge-label">FLOOR</span>
        </div>
      </div>

      <!-- Action Prompts -->
      <div class="action-dock">
        <!-- Step 1: Wait & Call Lift -->
        <div v-if="liftState === 'waiting_at_lobby'" class="prompt-card glass-card">
          <div class="prompt-icon">🔔</div>
          <div class="prompt-body">
            <h3>You Arrived at Bug & Brew HQ Lobby!</h3>
            <p>Call the express elevator to head up to the Dev Floor (Floor 42).</p>
          </div>
          <button class="glass-btn btn-primary pulse-glow" @click="callElevator">
            Call Elevator ⬆
          </button>
        </div>

        <!-- Step 2: Waiting for lift to descend -->
        <div v-if="liftState === 'lift_descending'" class="prompt-card glass-card">
          <div class="prompt-icon">⏳</div>
          <div class="prompt-body">
            <h3>Elevator Coming Down...</h3>
            <p>Stand by the elevator doors. Floor: <strong>{{ currentFloor }}</strong></p>
          </div>
          <div class="waiting-spinner"></div>
        </div>

        <!-- Step 3: Enter Lift -->
        <div v-if="liftState === 'doors_open_lobby'" class="prompt-card glass-card">
          <div class="prompt-icon">🚪</div>
          <div class="prompt-body">
            <h3>Doors Open!</h3>
            <p>Step inside the elevator to take it up to the office.</p>
          </div>
          <button class="glass-btn btn-cyan pulse-glow" @click="enterElevator">
            Step Inside Elevator ➔
          </button>
        </div>

        <!-- Step 4: Riding up -->
        <div v-if="liftState === 'riding_up'" class="prompt-card glass-card">
          <div class="prompt-icon">⚡</div>
          <div class="prompt-body">
            <h3>Ascending to Penthouse...</h3>
            <p>Bug & Brew Engineering Department (Floor 42)</p>
          </div>
          <div class="floor-ticker">
            ▲ {{ currentFloor }}
          </div>
        </div>

        <!-- Step 5: Doors open at Office -->
        <div v-if="liftState === 'arrived_office'" class="prompt-card glass-card">
          <div class="prompt-icon">☕</div>
          <div class="prompt-body">
            <h3>Welcome to Bug & Brew Office!</h3>
            <p>You made it on time for the morning brew and daily standup.</p>
          </div>
          <button class="glass-btn btn-primary pulse-glow" @click="enterOffice">
            Claim Rewards & Grab Coffee ➔
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  profile: {
    type: Object,
    default: () => ({ name: 'BugHunter', gender: 'male', outfitColor: '#06b6d4', helmetColor: '#f59e0b' })
  },
  rideStats: {
    type: Object,
    default: () => ({ timeElapsed: 42, coffeesCollected: 3, collisions: 0 })
  }
});

const emit = defineEmits(['office-reached']);

// States: 'waiting_at_lobby' -> 'lift_descending' -> 'doors_open_lobby' -> 'riding_up' -> 'arrived_office'
const liftState = ref('waiting_at_lobby');
const currentFloor = ref(1);

const locationLabel = computed(() => {
  if (liftState.value === 'waiting_at_lobby' || liftState.value === 'lift_descending' || liftState.value === 'doors_open_lobby') {
    return 'Ground Floor Lobby';
  }
  if (liftState.value === 'riding_up') {
    return 'Express Lift Shaft';
  }
  return 'Floor 42 - Bug & Brew HQ';
});

// Three.js instances
const canvasContainer = ref(null);
const threeCanvas = ref(null);

let scene, camera, renderer, animationFrameId;
let leftDoor, rightDoor, characterMesh;
let doorOpenAmount = 0;
let targetDoorOpen = 0;
let cameraTargetZ = 5.0;

function initThree() {
  const container = canvasContainer.value;
  if (!container || !threeCanvas.value) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0f1d);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 1.8, 6.2);
  camera.lookAt(0, 1.6, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: threeCanvas.value,
    antialias: true
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  // Ambient & warm ceiling lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambient);

  const overheadLight = new THREE.PointLight(0xfff5ea, 2.5, 12);
  overheadLight.position.set(0, 3.8, 2);
  scene.add(overheadLight);

  const elevatorInsideLight = new THREE.PointLight(0x38bdf8, 3.0, 8);
  elevatorInsideLight.position.set(0, 2.8, -1.8);
  scene.add(elevatorInsideLight);

  buildLobbyAndElevator();
  buildCharacter();

  window.addEventListener('resize', onWindowResize);
  animate();
}

function buildLobbyAndElevator() {
  // Marble Floor
  const floorGeo = new THREE.PlaneGeometry(16, 20);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.2,
    metalness: 0.6
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // Lobby Ceiling
  const ceilingGeo = new THREE.PlaneGeometry(16, 20);
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.2;
  scene.add(ceiling);

  // Elevator Wall Front
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.7,
    roughness: 0.3
  });

  // Left wall panel
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 0.4), wallMat);
  leftWall.position.set(-4.5, 2.1, 0);
  scene.add(leftWall);

  // Right wall panel
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 0.4), wallMat);
  rightWall.position.set(4.5, 2.1, 0);
  scene.add(rightWall);

  // Header above elevator
  const header = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.2, 0.4), wallMat);
  header.position.set(0, 3.6, 0);
  scene.add(header);

  // Digital Floor Display Panel above door
  const dispGeo = new THREE.BoxGeometry(1.6, 0.4, 0.1);
  const dispMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const disp = new THREE.Mesh(dispGeo, dispMat);
  disp.position.set(0, 3.3, 0.26);
  scene.add(disp);

  const dispTextGeo = new THREE.PlaneGeometry(1.4, 0.28);
  const dispTextMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const dispText = new THREE.Mesh(dispTextGeo, dispTextMat);
  dispText.position.set(0, 3.3, 0.32);
  scene.add(dispText);

  // Elevator Call Button Plate on right wall
  const btnPlateGeo = new THREE.BoxGeometry(0.35, 0.7, 0.08);
  const btnPlateMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.1 });
  const btnPlate = new THREE.Mesh(btnPlateGeo, btnPlateMat);
  btnPlate.position.set(1.8, 1.6, 0.25);
  scene.add(btnPlate);

  const callBtnGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16);
  callBtnGeo.rotateX(Math.PI / 2);
  const callBtnMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
  const callBtn = new THREE.Mesh(callBtnGeo, callBtnMat);
  callBtn.position.set(1.8, 1.7, 0.3);
  scene.add(callBtn);

  // Sliding Brushed Metal Elevator Doors
  const doorGeo = new THREE.BoxGeometry(1.45, 3.0, 0.1);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.2
  });

  leftDoor = new THREE.Mesh(doorGeo, doorMat);
  leftDoor.position.set(-0.725, 1.5, 0);
  scene.add(leftDoor);

  rightDoor = new THREE.Mesh(doorGeo, doorMat);
  rightDoor.position.set(0.725, 1.5, 0);
  scene.add(rightDoor);

  // Elevator Cabin Interior (behind the doors)
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.5,
    roughness: 0.4
  });

  // Cabin Back Wall (with mirror)
  const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.2, 0.2), cabinMat);
  cabinBack.position.set(0, 1.6, -3.2);
  scene.add(cabinBack);

  const mirrorGeo = new THREE.PlaneGeometry(2.2, 2.2);
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.95,
    roughness: 0.05
  });
  const mirror = new THREE.Mesh(mirrorGeo, mirrorMat);
  mirror.position.set(0, 1.8, -3.09);
  scene.add(mirror);

  // Cabin side walls
  const cabinLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 3.2), cabinMat);
  cabinLeft.position.set(-1.45, 1.6, -1.6);
  scene.add(cabinLeft);

  const cabinRight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 3.2), cabinMat);
  cabinRight.position.set(1.45, 1.6, -1.6);
  scene.add(cabinRight);

  // Decorative Lobby Planters & Plants
  [-3.5, 3.5].forEach(x => {
    const potGeo = new THREE.CylinderGeometry(0.4, 0.3, 0.8, 16);
    const potMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(x, 0.4, 2.5);
    scene.add(pot);

    const plantGeo = new THREE.SphereGeometry(0.55, 8, 8);
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.9 });
    const plant = new THREE.Mesh(plantGeo, plantMat);
    plant.position.set(x, 1.1, 2.5);
    scene.add(plant);
  });
}

function buildCharacter() {
  characterMesh = new THREE.Group();

  const outfitMat = new THREE.MeshStandardMaterial({
    color: props.profile.outfitColor || '#06b6d4',
    roughness: 0.4
  });

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3, roughness: 0.6 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.26), outfitMat);
  torso.position.y = 0.95;
  characterMesh.add(torso);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.15), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  pack.position.set(0, 0.98, -0.19);
  characterMesh.add(pack);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat);
  head.position.y = 1.45;
  characterMesh.add(head);

  // Headphones
  const hp = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
  hp.position.y = 1.45;
  hp.rotation.z = Math.PI;
  characterMesh.add(hp);

  // Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), legMat);
  leftLeg.position.set(-0.12, 0.35, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.12;
  characterMesh.add(leftLeg);
  characterMesh.add(rightLeg);

  // Initial standing position in lobby facing elevator doors
  characterMesh.position.set(0, 0, 3.2);
  characterMesh.rotation.y = Math.PI; // facing forward towards elevator doors at z=0
  scene.add(characterMesh);
}

function callElevator() {
  soundManager.playClick();
  liftState.value = 'lift_descending';
  currentFloor.value = 6;

  // Floor countdown simulation from 6 down to 1
  let f = 6;
  const downInterval = setInterval(() => {
    f--;
    currentFloor.value = f;
    soundManager.playClick();

    if (f <= 1) {
      clearInterval(downInterval);
      currentFloor.value = 1;
      soundManager.playElevatorDing();

      // Open doors
      liftState.value = 'doors_open_lobby';
      targetDoorOpen = 1.35; // slide open doors
    }
  }, 450);
}

function enterElevator() {
  soundManager.playClick();

  // Walk character into elevator
  const startZ = characterMesh.position.z;
  const targetZ = -1.5;
  const startTime = performance.now();
  const walkDuration = 1000;

  function stepWalk(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / walkDuration);
    characterMesh.position.z = startZ + (targetZ - startZ) * progress;
    // subtle bob
    characterMesh.position.y = Math.sin(progress * Math.PI * 4) * 0.04;

    if (progress < 1) {
      requestAnimationFrame(stepWalk);
    } else {
      // Turn around inside elevator facing the doors
      characterMesh.rotation.y = 0;
      // Close doors
      targetDoorOpen = 0;
      setTimeout(() => {
        startLiftAscent();
      }, 600);
    }
  }
  requestAnimationFrame(stepWalk);
}

function startLiftAscent() {
  liftState.value = 'riding_up';
  soundManager.playElevatorHum(3.5);

  let floor = 1;
  const ascentInterval = setInterval(() => {
    floor += Math.floor(Math.random() * 4) + 2;
    if (floor >= 42) {
      floor = 42;
      clearInterval(ascentInterval);
      currentFloor.value = 42;

      // Arrived at Office Floor!
      soundManager.playElevatorDing();
      liftState.value = 'arrived_office';
      targetDoorOpen = 1.35; // open doors into office floor!
    } else {
      currentFloor.value = floor;
    }
  }, 180);
}

function enterOffice() {
  soundManager.playClick();

  // Character walks out of elevator onto the office floor
  const startZ = characterMesh.position.z;
  const targetZ = 2.5;
  const startTime = performance.now();
  const walkDuration = 900;

  function stepWalk(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / walkDuration);
    characterMesh.position.z = startZ + (targetZ - startZ) * progress;

    if (progress < 1) {
      requestAnimationFrame(stepWalk);
    } else {
      emit('office-reached');
    }
  }
  requestAnimationFrame(stepWalk);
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

  // Smooth door sliding
  doorOpenAmount += (targetDoorOpen - doorOpenAmount) * 0.08;
  if (leftDoor && rightDoor) {
    leftDoor.position.x = -0.725 - doorOpenAmount;
    rightDoor.position.x = 0.725 + doorOpenAmount;
  }

  // Camera smooth tracking of character position
  if (characterMesh) {
    camera.position.z += ((characterMesh.position.z + 3.2) - camera.position.z) * 0.05;
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

onMounted(() => {
  initThree();
});

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('resize', onWindowResize);
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.lift-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.canvas-viewport {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}

.lift-hud {
  position: absolute;
  top: 80px;
  left: 20px;
  right: 20px;
  bottom: 30px;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  z-index: 30;
}

.lift-hud > * {
  pointer-events: auto;
}

.hud-status {
  padding: 10px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.status-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 10px var(--primary);
}

.status-indicator.arrived_office {
  background: var(--accent);
  box-shadow: 0 0 10px var(--accent);
}

.status-text small {
  display: block;
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 0.5px;
}

.status-text strong {
  font-size: 1.05rem;
}

.floor-badge {
  background: rgba(255, 255, 255, 0.1);
  padding: 4px 12px;
  border-radius: 10px;
  text-align: center;
}

.badge-num {
  display: block;
  font-family: var(--font-mono);
  font-weight: 900;
  font-size: 1.2rem;
  color: #fbbf24;
}

.badge-label {
  font-size: 0.6rem;
  color: var(--text-muted);
}

.action-dock {
  width: 100%;
  max-width: 580px;
}

.prompt-card {
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
}

.prompt-icon {
  font-size: 2.4rem;
}

.prompt-body {
  flex: 1;
}

.prompt-body h3 {
  font-size: 1.25rem;
  font-weight: 800;
}

.prompt-body p {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin-top: 4px;
}

.prompt-card button {
  padding: 14px 22px;
  font-size: 1rem;
  white-space: nowrap;
}

.waiting-spinner {
  width: 28px;
  height: 28px;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top-color: var(--secondary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.floor-ticker {
  font-family: var(--font-mono);
  font-size: 1.8rem;
  font-weight: 900;
  color: var(--secondary);
}

@media (max-width: 640px) {
  .prompt-card {
    flex-direction: column;
    text-align: center;
  }
}
</style>
