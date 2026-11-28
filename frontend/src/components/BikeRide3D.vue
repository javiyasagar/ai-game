<template>
  <div class="bike-ride-container">
    <!-- Top HUD Bar -->
    <div class="hud-top">
      <!-- 60s Countdown Timer -->
      <div class="hud-card timer-card" :class="{ 'timer-urgent': timeLeft <= 15 }">
        <span class="hud-icon">⏱️</span>
        <div class="hud-info">
          <span class="hud-label">TIME LIMIT</span>
          <span class="hud-val timer-val">{{ formattedTime }}</span>
        </div>
      </div>

      <!-- Distance to Office -->
      <div class="hud-card distance-card">
        <span class="hud-icon">🏢</span>
        <div class="hud-info">
          <span class="hud-label">GPS ROUTE TO OFFICE</span>
          <div class="progress-wrap">
            <div class="progress-bar" :style="{ width: distancePercent + '%' }"></div>
          </div>
          <span class="hud-val mini">{{ Math.floor(distance) }}m / 1000m</span>
        </div>
      </div>

      <!-- Speedometer -->
      <div class="hud-card speed-card">
        <span class="hud-icon">⚡</span>
        <div class="hud-info">
          <span class="hud-label">SPEED</span>
          <span class="hud-val speed-val">{{ Math.round(speedKmh) }} <small>km/h</small></span>
        </div>
        <div v-if="isBoosted" class="nitro-tag">NITRO!</div>
      </div>

      <!-- Coffee Pickups -->
      <div class="hud-card coffee-card">
        <span class="hud-icon">☕</span>
        <div class="hud-info">
          <span class="hud-label">COFFEE BOOST</span>
          <span class="hud-val">{{ coffeesCollected }}</span>
        </div>
      </div>
    </div>

    <!-- 3D WebGL Canvas -->
    <div class="canvas-viewport" ref="canvasContainer">
      <canvas ref="threeCanvas"></canvas>

      <!-- Hit / Screen Shake Flash Overlay -->
      <div class="hit-overlay" :class="{ active: isHit }"></div>

      <!-- Nitro Tunnel Vision Effect -->
      <div class="nitro-overlay" :class="{ active: isBoosted }"></div>

      <!-- Traffic Warning Indicator -->
      <div v-if="dangerWarning" class="danger-hud">
        ⚠️ CAUTION: SLOW TRAFFIC AHEAD
      </div>
    </div>

    <!-- GTA-STYLE CIRCULAR MINIMAP HUD (Bottom-Left) -->
    <div class="gta-minimap glass-card">
      <div class="minimap-header">
        <span class="gps-dot"></span>
        <span class="gps-text">GPS: BUG & BREW TOWER</span>
      </div>
      <div class="minimap-radar">
        <div class="radar-circle">
          <!-- Dynamic GPS Route Path -->
          <div class="route-line" :style="{ height: (distancePercent * 0.75) + 'px' }"></div>
          <!-- Player icon (center) -->
          <div class="player-blip" :style="{ transform: 'translateX(' + (bikeX * 4) + 'px)' }">▲</div>
          <!-- Office Tower Target blip -->
          <div class="target-blip">🏢</div>
        </div>
      </div>
    </div>

    <!-- PARKING PROMPT (When reaching parking lot) -->
    <div v-if="isInParkingArea && !isParked" class="parking-prompt-card glass-card pulse-glow">
      <div class="parking-icon">🅿️</div>
      <div class="parking-text">
        <h3>Office Parking Bay Reached!</h3>
        <p>Pull into the reserved visitor spot and park your bike.</p>
      </div>
      <button class="glass-btn btn-primary park-btn" @click="handleParkBike">
        <span class="key-badge">P</span> Park Bike & Walk to Lobby
      </button>
    </div>

    <!-- On-screen Controls Overlay (Touch & Mouse friendly) -->
    <div v-if="!isInParkingArea" class="hud-controls">
      <div class="steer-cluster">
        <button 
          class="ctrl-btn steer-btn" 
          @mousedown="setSteer(-1)" 
          @mouseup="setSteer(0)"
          @mouseleave="setSteer(0)"
          @touchstart.prevent="setSteer(-1)"
          @touchend.prevent="setSteer(0)"
        >
          ◀
        </button>
        <button 
          class="ctrl-btn steer-btn" 
          @mousedown="setSteer(1)" 
          @mouseup="setSteer(0)"
          @mouseleave="setSteer(0)"
          @touchstart.prevent="setSteer(1)"
          @touchend.prevent="setSteer(0)"
        >
          ▶
        </button>
      </div>

      <div class="action-cluster">
        <button 
          class="ctrl-btn horn-btn"
          @click="honkHorn"
          title="Honk (H)"
        >
          📢 HONK
        </button>
        <button 
          class="ctrl-btn brake-btn" 
          @mousedown="isBraking = true" 
          @mouseup="isBraking = false"
          @mouseleave="isBraking = false"
          @touchstart.prevent="isBraking = true"
          @touchend.prevent="isBraking = false"
        >
          🛑 BRAKE
        </button>
        <button 
          class="ctrl-btn gas-btn" 
          @mousedown="isAccelerating = true" 
          @mouseup="isAccelerating = false"
          @mouseleave="isAccelerating = false"
          @touchstart.prevent="isAccelerating = true"
          @touchend.prevent="isAccelerating = false"
        >
          🚀 BOOST
        </button>
      </div>
    </div>

    <!-- Timeout Failure Modal -->
    <div v-if="isGameOver" class="game-over-modal glass-card">
      <div class="modal-icon">⏳</div>
      <h2>Morning Standup Missed!</h2>
      <p>You got stuck in city traffic. Time ran out before reaching the office parking.</p>
      <button class="glass-btn btn-primary" @click="retryRide">
        🔄 Retry Commute
      </button>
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
  }
});

const emit = defineEmits(['ride-finished', 'ride-failed']);

const timeLeft = ref(60.0);
const distance = ref(0);
const speedKmh = ref(60);
const coffeesCollected = ref(0);
const collisions = ref(0);
const isBoosted = ref(false);
const isHit = ref(false);
const dangerWarning = ref(false);
const isGameOver = ref(false);
const isInParkingArea = ref(false);
const isParked = ref(false);

const isAccelerating = ref(false);
const isBraking = ref(false);
const steerInput = ref(0);

const distancePercent = computed(() => Math.min(100, (distance.value / 1000) * 100));
const formattedTime = computed(() => {
  const s = Math.max(0, Math.floor(timeLeft.value));
  const ms = Math.max(0, Math.floor((timeLeft.value % 1) * 10));
  return `${s}.${ms}s`;
});

const canvasContainer = ref(null);
const threeCanvas = ref(null);

let scene, camera, renderer, animationFrameId;
let bikeGroup, riderMeshGroup, wheels = [];
let roadGroup, roadSegments = [];
let trafficVehicles = [];
let coffeePickups = [];
let parkingLotGroup = null;
let boomBarrier = null;

let lastTime = performance.now();
let timerInterval = null;
let bikeX = 0;
let targetBikeX = 0;
let baseSpeed = 28;
let currentSpeed = baseSpeed;
let boostTimer = 0;

function setSteer(val) {
  steerInput.value = val;
  if (val !== 0) soundManager.init();
}

function honkHorn() {
  soundManager.playHorn();
  trafficVehicles.forEach(v => {
    if (Math.abs(v.mesh.position.x - bikeX) < 2.5 && v.mesh.position.z < -5 && v.mesh.position.z > -25) {
      v.speed += 8;
    }
  });
}

function initThree() {
  const container = canvasContainer.value;
  if (!container || !threeCanvas.value) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.FogExp2(0x090d16, 0.012);

  // Optimized camera placement preventing character head clipping
  camera = new THREE.PerspectiveCamera(54, width / height, 0.05, 350);
  camera.position.set(0, 3.4, 5.8);
  camera.lookAt(0, 1.5, -8);

  renderer = new THREE.WebGLRenderer({
    canvas: threeCanvas.value,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ambient = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xffeedd, 1.6);
  dirLight.position.set(20, 40, 20);
  scene.add(dirLight);

  buildRoad();
  buildBikeWithReliableRider();
  spawnInitialTraffic();
  spawnCoffeePickups();
  buildOfficeAndParking();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onWindowResize);

  soundManager.startEngine();
  startTimer();

  animate();
}

function buildRoad() {
  roadGroup = new THREE.Group();
  const segmentLength = 120;
  for (let i = 0; i < 3; i++) {
    const seg = createRoadSegment();
    seg.position.z = -i * segmentLength;
    roadSegments.push({ group: seg, length: segmentLength });
    roadGroup.add(seg);
  }
  scene.add(roadGroup);
}

function createRoadSegment() {
  const group = new THREE.Group();
  const roadWidth = 15;
  const length = 120;

  // Asphalt
  const roadGeo = new THREE.PlaneGeometry(roadWidth, length);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x181e2b, roughness: 0.8 });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  group.add(roadMesh);

  // Dashed lane lines
  [-3.8, 0, 3.8].forEach(xPos => {
    for (let z = -length / 2; z < length / 2; z += 8) {
      const stripeGeo = new THREE.PlaneGeometry(0.25, 4);
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(xPos, 0.01, z);
      group.add(stripe);
    }
  });

  // Curbs and Sidewalks with Pedestrians
  [-roadWidth / 2, roadWidth / 2].forEach((xSide, sIdx) => {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.35, length),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    curb.position.set(xSide, 0.18, 0);
    group.add(curb);

    const walk = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, length),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(xSide + (sIdx === 0 ? -1.75 : 1.75), 0.01, 0);
    group.add(walk);
  });

  // Buildings & Billboards
  const buildingColors = [0x0f172a, 0x1e293b, 0x111827];
  for (let z = -length / 2; z < length / 2; z += 20) {
    [-19, 19].forEach(xSide => {
      const bHeight = 24 + Math.random() * 26;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(7, bHeight, 14),
        new THREE.MeshStandardMaterial({ color: buildingColors[Math.floor(Math.random() * buildingColors.length)] })
      );
      b.position.set(xSide, bHeight / 2, z);
      group.add(b);
    });
  }

  return group;
}

// Fixed character hierarchy ensuring head, helmet, and body never clip or vanish
function buildBikeWithReliableRider() {
  bikeGroup = new THREE.Group();
  wheels = [];

  const outfitMat = new THREE.MeshStandardMaterial({ color: props.profile.outfitColor || '#06b6d4', roughness: 0.4 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: props.profile.helmetColor || '#f59e0b', roughness: 0.2, metalness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x09090b });

  // Bike Body
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.95), outfitMat);
  tank.position.set(0, 0.72, -0.2);
  bikeGroup.add(tank);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  seat.position.set(0, 0.75, 0.2);
  bikeGroup.add(seat);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.15, 18);
  wheelGeo.rotateZ(Math.PI / 2);

  const fWheel = new THREE.Mesh(wheelGeo, tireMat);
  fWheel.position.set(0, 0.36, -0.95);
  bikeGroup.add(fWheel);
  wheels.push(fWheel);

  const bWheel = new THREE.Mesh(wheelGeo, tireMat);
  bWheel.position.set(0, 0.36, 0.65);
  bikeGroup.add(bWheel);
  wheels.push(bWheel);

  // Headlight
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  light.position.set(0, 0.85, -0.8);
  bikeGroup.add(light);

  // Rider Group (Explicitly positioned above bike)
  riderMeshGroup = new THREE.Group();

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.28), outfitMat);
  torso.position.set(0, 1.15, 0.05);
  torso.rotation.x = 0.35;
  riderMeshGroup.add(torso);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.15), new THREE.MeshStandardMaterial({ color: 0x09090b }));
  pack.position.set(0, 1.25, 0.26);
  pack.rotation.x = 0.35;
  riderMeshGroup.add(pack);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12), skinMat);
  neck.position.set(0, 1.38, -0.05);
  riderMeshGroup.add(neck);

  // Head & Helmet (Robust placement so never invisible)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), helmetMat);
  head.position.set(0, 1.55, -0.12);
  riderMeshGroup.add(head);

  // Visor
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.11, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.9, roughness: 0.1 })
  );
  visor.position.set(0, 1.55, -0.24);
  riderMeshGroup.add(visor);

  // Arms
  [-0.26, 0.26].forEach(ax => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), outfitMat);
    arm.position.set(ax, 1.15, -0.25);
    arm.rotation.x = 0.9;
    riderMeshGroup.add(arm);
  });

  bikeGroup.add(riderMeshGroup);
  scene.add(bikeGroup);
}

function spawnInitialTraffic() {
  const lanes = [-5, -1.8, 1.8, 5];
  const colors = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981];

  for (let z = -40; z > -250; z -= 35) {
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const carGroup = new THREE.Group();
    const color = colors[Math.floor(Math.random() * colors.length)];
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.4, 4.0),
      new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
    );
    body.position.y = 0.9;
    carGroup.add(body);
    carGroup.position.set(lane, 0, z);
    scene.add(carGroup);

    trafficVehicles.push({ mesh: carGroup, speed: 12 + Math.random() * 8, width: 2.0, length: 4.0, lane });
  }
}

function spawnCoffeePickups() {
  const lanes = [-4, -1.5, 1.5, 4];
  for (let z = -25; z > -300; z -= 55) {
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const coffeeGroup = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.25, 0.8, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 })
    );
    coffeeGroup.add(cup);
    coffeeGroup.position.set(lane, 1.1, z);
    scene.add(coffeeGroup);
    coffeePickups.push({ mesh: coffeeGroup, collected: false });
  }
}

// Office parking structure with rising gate barrier
function buildOfficeAndParking() {
  parkingLotGroup = new THREE.Group();

  // Office Tower
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(36, 120, 36),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 })
  );
  tower.position.set(0, 60, -320);
  parkingLotGroup.add(tower);

  // Parking Lot Surface
  const pLot = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 40),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  pLot.rotation.x = -Math.PI / 2;
  pLot.position.set(0, 0.05, -280);
  parkingLotGroup.add(pLot);

  // Boom barrier gate
  const gatePost = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 1.5, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b })
  );
  gatePost.position.set(-6, 0.75, -260);
  parkingLotGroup.add(gatePost);

  boomBarrier = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.18, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  boomBarrier.position.set(0, 1.2, -260);
  parkingLotGroup.add(boomBarrier);

  // Reserved Parking Bay Marking
  const bay = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 6),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
  );
  bay.rotation.x = -Math.PI / 2;
  bay.position.set(2, 0.06, -275);
  parkingLotGroup.add(bay);

  parkingLotGroup.position.z = 200;
  scene.add(parkingLotGroup);
}

function startTimer() {
  timerInterval = setInterval(() => {
    if (isGameOver.value || isParked.value) return;
    timeLeft.value -= 0.1;
    if (timeLeft.value <= 0) {
      timeLeft.value = 0;
      clearInterval(timerInterval);
      isGameOver.value = true;
      soundManager.stopEngine();
      emit('ride-failed', { distance: distance.value, coffees: coffeesCollected.value });
    }
  }, 100);
}

function retryRide() {
  isGameOver.value = false;
  timeLeft.value = 60.0;
  distance.value = 0;
  coffeesCollected.value = 0;
  collisions.value = 0;
  isInParkingArea.value = false;
  isParked.value = false;
  soundManager.startEngine();
  startTimer();
}

function onKeyDown(e) {
  soundManager.init();
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steerInput.value = -1;
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steerInput.value = 1;
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') isAccelerating.value = true;
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') isBraking.value = true;
  else if (e.key === 'h' || e.key === 'H') honkHorn();
  else if ((e.key === 'p' || e.key === 'P') && isInParkingArea.value && !isParked.value) handleParkBike();
}

function onKeyUp(e) {
  if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D'].includes(e.key)) steerInput.value = 0;
  if (['ArrowUp', 'w', 'W', ' '].includes(e.key)) isAccelerating.value = false;
  if (['ArrowDown', 's', 'S'].includes(e.key)) isBraking.value = false;
}

function handleParkBike() {
  if (isParked.value) return;
  isParked.value = true;
  soundManager.playClick();
  soundManager.stopEngine();
  clearInterval(timerInterval);

  // Smooth dismount transition
  emit('ride-finished', {
    timeElapsed: 60 - timeLeft.value,
    distanceCovered: 1000,
    coffeesCollected: coffeesCollected.value,
    collisions: collisions.value
  });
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
  const delta = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (isGameOver.value) {
    if (renderer && scene && camera) renderer.render(scene, camera);
    return;
  }

  // Speed
  let targetSpeed = baseSpeed;
  if (isBoosted.value) {
    targetSpeed = 48;
    boostTimer -= delta;
    if (boostTimer <= 0) isBoosted.value = false;
  } else if (isAccelerating.value) targetSpeed = 38;
  else if (isBraking.value) targetSpeed = 14;

  if (isInParkingArea.value) targetSpeed = 8; // slow down for parking

  currentSpeed += (targetSpeed - currentSpeed) * (delta * 4);
  speedKmh.value = currentSpeed * 2.5;
  soundManager.updateEngine(currentSpeed / 48);

  // Distance
  if (!isInParkingArea.value) {
    distance.value += (currentSpeed * delta) * 0.9;
    if (distance.value >= 980) {
      distance.value = 1000;
      isInParkingArea.value = true;
      if (boomBarrier) boomBarrier.rotation.z = Math.PI / 2.5; // lift gate!
    }
  }

  // Steer
  targetBikeX += steerInput.value * 9 * delta;
  targetBikeX = Math.max(-5.5, Math.min(5.5, targetBikeX));
  bikeX += (targetBikeX - bikeX) * (delta * 12);

  if (bikeGroup) {
    bikeGroup.position.x = bikeX;
    bikeGroup.rotation.z = (bikeX - targetBikeX) * 0.15;
    bikeGroup.rotation.y = -(bikeX - targetBikeX) * 0.08;
    wheels.forEach(w => { w.rotation.x += currentSpeed * delta * 0.8; });
  }

  camera.position.x += (bikeX * 0.6 - camera.position.x) * (delta * 8);

  // Scroll Road
  const roadScroll = currentSpeed * delta;
  roadSegments.forEach(seg => {
    seg.group.position.z += roadScroll;
    if (seg.group.position.z > seg.length) seg.group.position.z -= seg.length * 3;
  });

  // Traffic
  dangerWarning.value = false;
  trafficVehicles.forEach(v => {
    v.mesh.position.z += (roadScroll - (v.speed * delta));
    if (v.mesh.position.z > 20) {
      v.mesh.position.z = -180 - Math.random() * 80;
    }
    const distZ = v.mesh.position.z - (bikeGroup ? bikeGroup.position.z : 0);
    const distX = Math.abs(v.mesh.position.x - bikeX);
    if (distZ < 0 && distZ > -25 && distX < 2.0) dangerWarning.value = true;
    if (Math.abs(distZ) < (v.length / 2 + 0.8) && distX < (v.width / 2 + 0.4) && !isBoosted.value && !isHit.value) {
      isHit.value = true;
      collisions.value++;
      currentSpeed = Math.max(10, currentSpeed * 0.4);
      soundManager.playCrash();
      setTimeout(() => { isHit.value = false; }, 400);
    }
  });

  // Coffee Pickups
  coffeePickups.forEach(c => {
    c.mesh.position.z += roadScroll;
    c.mesh.rotation.y += delta * 3;
    const distZ = Math.abs(c.mesh.position.z);
    const distX = Math.abs(c.mesh.position.x - bikeX);
    if (distZ < 1.2 && distX < 1.1 && !c.collected) {
      c.collected = true;
      c.mesh.visible = false;
      coffeesCollected.value++;
      isBoosted.value = true;
      boostTimer = 4.0;
      soundManager.playCoffeePickup();
    }
  });

  // Office Approach
  if (parkingLotGroup && distance.value > 650) {
    const factor = (distance.value - 650) / 350;
    parkingLotGroup.position.z = 200 - (factor * 250);
  }

  if (renderer && scene && camera) renderer.render(scene, camera);
}

onMounted(() => { initThree(); });

onUnmounted(() => {
  clearInterval(timerInterval);
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('resize', onWindowResize);
  soundManager.stopEngine();
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.bike-ride-container {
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

/* GTA Circular Minimap */
.gta-minimap {
  position: absolute;
  bottom: 24px;
  left: 24px;
  width: 160px;
  padding: 10px;
  z-index: 40;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.minimap-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.gps-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--secondary);
  animation: pulseGlow 1s infinite;
}

.gps-text {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--secondary);
  letter-spacing: 0.5px;
}

.minimap-radar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.9);
  border: 2px solid rgba(6, 182, 212, 0.5);
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 0 20px rgba(6, 182, 212, 0.2);
}

.radar-circle {
  width: 100%;
  height: 100%;
  position: relative;
}

.route-line {
  position: absolute;
  bottom: 25px;
  left: 50%;
  width: 3px;
  background: #38bdf8;
  transform: translateX(-50%);
  border-radius: 2px;
  box-shadow: 0 0 8px #38bdf8;
}

.player-blip {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: #fbbf24;
  font-size: 0.85rem;
}

.target-blip {
  position: absolute;
  top: 15px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 1rem;
}

/* Parking Prompt */
.parking-prompt-card {
  position: absolute;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 24px 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 14px;
  z-index: 50;
  border-color: var(--primary);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
}

.parking-icon {
  font-size: 3rem;
}

.parking-text h3 {
  font-size: 1.4rem;
  font-weight: 900;
}

.parking-text p {
  color: var(--text-muted);
  font-size: 0.9rem;
}

.park-btn {
  padding: 14px 28px;
  font-size: 1.05rem;
}

.key-badge {
  background: #000;
  color: #fff;
  padding: 2px 8px;
  border-radius: 6px;
  font-family: var(--font-mono);
  font-weight: 900;
  margin-right: 6px;
}

/* HUD Top Header */
.hud-top {
  position: absolute;
  top: 75px;
  left: 20px;
  right: 20px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  z-index: 30;
  pointer-events: none;
}

.hud-card {
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  pointer-events: auto;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
}

.hud-icon { font-size: 1.5rem; }
.hud-info { display: flex; flex-direction: column; }
.hud-label { font-size: 0.65rem; font-weight: 800; color: var(--text-muted); }
.hud-val { font-size: 1.25rem; font-weight: 800; color: #fff; }
.hud-val.mini { font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono); }
.timer-val { font-family: var(--font-mono); color: var(--secondary); }
.timer-card.timer-urgent { border-color: var(--danger); animation: pulseGlow 0.8s infinite; }
.timer-card.timer-urgent .timer-val { color: var(--danger); }
.distance-card { flex: 1; max-width: 320px; }
.distance-card .progress-wrap { width: 100%; height: 6px; background: rgba(255, 255, 255, 0.1); border-radius: 3px; overflow: hidden; margin: 3px 0; }
.distance-card .progress-bar { height: 100%; background: linear-gradient(90deg, #38bdf8, #f59e0b); transition: width 0.15s ease-out; }
.speed-card { position: relative; }
.speed-val { font-family: var(--font-mono); color: #fbbf24; }
.speed-val small { font-size: 0.75rem; color: var(--text-muted); }
.nitro-tag { position: absolute; top: -8px; right: -8px; background: #06b6d4; color: #fff; font-size: 0.65rem; font-weight: 900; padding: 2px 6px; border-radius: 999px; }

.danger-hud {
  position: absolute;
  top: 140px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(239, 68, 68, 0.9);
  color: #fff;
  font-weight: 900;
  padding: 8px 24px;
  border-radius: 999px;
  font-size: 0.9rem;
  animation: pulseGlow 0.5s infinite;
  z-index: 25;
}

.hud-controls {
  position: absolute;
  bottom: 24px;
  right: 20px;
  display: flex;
  gap: 16px;
  z-index: 40;
}

.steer-cluster, .action-cluster { display: flex; gap: 10px; }
.ctrl-btn { background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 16px; color: #fff; font-weight: 800; cursor: pointer; padding: 14px 18px; }
.steer-btn { width: 56px; height: 56px; font-size: 1.4rem; }
.gas-btn { background: linear-gradient(135deg, #f59e0b, #d97706); color: #000; border: none; }
.brake-btn { background: rgba(239, 68, 68, 0.2); border-color: rgba(239, 68, 68, 0.5); color: #f87171; }
.horn-btn { background: rgba(6, 182, 212, 0.2); border-color: rgba(6, 182, 212, 0.5); color: #38bdf8; }

.hit-overlay, .nitro-overlay {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0; transition: opacity 0.2s;
}
.hit-overlay.active { opacity: 1; background: rgba(239, 68, 68, 0.6); }
.nitro-overlay.active { opacity: 1; background: radial-gradient(circle, transparent 40%, rgba(6, 182, 212, 0.5) 100%); }

.game-over-modal {
  position: absolute;
  top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 36px; text-align: center; max-width: 440px; z-index: 60; display: flex; flex-direction: column; align-items: center; gap: 16px;
}
.modal-icon { font-size: 3.5rem; }
</style>
