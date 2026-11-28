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
          <span class="hud-label">OFFICE DISTANCE</span>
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

    <!-- On-screen Controls Overlay (Touch & Mouse friendly) -->
    <div class="hud-controls">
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

    <!-- Keyboard Controls Tip -->
    <div class="keyboard-legend">
      <span>[A / ◀] Left</span>
      <span>[D / ▶] Right</span>
      <span>[W / ▲] Accelerate</span>
      <span>[S / ▼] Brake</span>
      <span>[H] Horn</span>
    </div>

    <!-- Timeout Failure Modal -->
    <div v-if="isGameOver" class="game-over-modal glass-card">
      <div class="modal-icon">⏳</div>
      <h2>Morning Standup Missed!</h2>
      <p>You got stuck in the city traffic gridlock. Time ran out before reaching Bug & Brew Tower.</p>
      <div class="modal-stats">
        <div>Distance: <strong>{{ Math.floor(distance) }}m / 1000m</strong></div>
        <div>Coffees: <strong>{{ coffeesCollected }}</strong></div>
      </div>
      <button class="glass-btn btn-primary" @click="retryRide">
        🔄 Retry Morning Commute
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

// Game reactive states
const timeLeft = ref(60.0);
const distance = ref(0);
const speedKmh = ref(60);
const coffeesCollected = ref(0);
const collisions = ref(0);
const isBoosted = ref(false);
const isHit = ref(false);
const dangerWarning = ref(false);
const isGameOver = ref(false);

const isAccelerating = ref(false);
const isBraking = ref(false);
const steerInput = ref(0);

const distancePercent = computed(() => Math.min(100, (distance.value / 1000) * 100));
const formattedTime = computed(() => {
  const s = Math.max(0, Math.floor(timeLeft.value));
  const ms = Math.max(0, Math.floor((timeLeft.value % 1) * 10));
  return `${s}.${ms}s`;
});

// Three.js instances
const canvasContainer = ref(null);
const threeCanvas = ref(null);

let scene, camera, renderer, animationFrameId;
let bikeGroup, wheels = [];
let roadGroup, roadSegments = [];
let trafficVehicles = [];
let coffeePickups = [];
let officeTowerGroup = null;

// Audio & loop timing
let lastTime = performance.now();
let timerInterval = null;
let currentLane = 0; // -1: Left, 0: Center, 1: Right
let bikeX = 0;
let targetBikeX = 0;
let baseSpeed = 28; // world units/sec ~ 65 km/h
let currentSpeed = baseSpeed;
let boostTimer = 0;
let reachedArrival = false;

function setSteer(val) {
  steerInput.value = val;
  if (val !== 0) soundManager.init();
}

function honkHorn() {
  soundManager.playHorn();
  // Clear or push ahead vehicles near player
  trafficVehicles.forEach(v => {
    if (Math.abs(v.mesh.position.x - bikeX) < 2.5 && v.mesh.position.z < -5 && v.mesh.position.z > -25) {
      v.speed += 8; // speed them up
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
  scene.fog = new THREE.FogExp2(0x090d16, 0.015);

  camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 300);
  camera.position.set(0, 3.2, 5.5);
  camera.lookAt(0, 1.4, -10);

  renderer = new THREE.WebGLRenderer({
    canvas: threeCanvas.value,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  // Lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
  dirLight.position.set(20, 40, 20);
  scene.add(dirLight);

  // Bike Headlight (cone of light shooting down the road)
  const headlight = new THREE.SpotLight(0x38bdf8, 4.0, 45, Math.PI / 4, 0.4);
  headlight.position.set(0, 1.2, 0);
  headlight.target.position.set(0, 0, -20);
  scene.add(headlight);
  scene.add(headlight.target);

  buildRoad();
  buildBike();
  spawnInitialTraffic();
  spawnCoffeePickups();
  buildOfficeTower();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onWindowResize);

  soundManager.startEngine();

  // Start 60s countdown
  startTimer();

  animate();
}

function buildRoad() {
  roadGroup = new THREE.Group();

  // We create 3 repeating road segments that cycle endlessly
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
  const roadWidth = 14;
  const length = 120;

  // Asphalt
  const roadGeo = new THREE.PlaneGeometry(roadWidth, length);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x181e2b,
    roughness: 0.8
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Lane markings (dashed white stripes)
  const lanes = [-3.5, 0, 3.5];
  lanes.forEach(xPos => {
    for (let z = -length / 2; z < length / 2; z += 8) {
      const stripeGeo = new THREE.PlaneGeometry(0.2, 4);
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(xPos, 0.01, z);
      group.add(stripe);
    }
  });

  // Road curbs with yellow stripes
  [-roadWidth / 2, roadWidth / 2].forEach(xPos => {
    const curbGeo = new THREE.BoxGeometry(0.8, 0.4, length);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(xPos, 0.2, 0);
    group.add(curb);
  });

  // Side decorative buildings & Neon Billboards
  const buildingColors = [0x0f172a, 0x1e293b, 0x111827];
  for (let z = -length / 2; z < length / 2; z += 18) {
    [-18, 18].forEach((xSide, idx) => {
      const bHeight = 25 + Math.random() * 30;
      const bWidth = 8 + Math.random() * 6;
      const bGeo = new THREE.BoxGeometry(bWidth, bHeight, 14);
      const bMat = new THREE.MeshStandardMaterial({
        color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
        roughness: 0.4,
        metalness: 0.6
      });
      const building = new THREE.Mesh(bGeo, bMat);
      building.position.set(xSide + (xSide > 0 ? 4 : -4), bHeight / 2, z);
      group.add(building);

      // Glowing Neon Signs on sides
      if (Math.random() > 0.4) {
        const signGeo = new THREE.PlaneGeometry(6, 2.5);
        const signMat = new THREE.MeshBasicMaterial({
          color: Math.random() > 0.5 ? 0x06b6d4 : 0xf59e0b
        });
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(xSide > 0 ? xSide - 1 : xSide + 1, 10 + Math.random() * 8, z);
        sign.rotation.y = xSide > 0 ? -Math.PI / 2 : Math.PI / 2;
        group.add(sign);
      }
    });

    // Street Lamps
    [-roadWidth / 2 - 1, roadWidth / 2 + 1].forEach(xLamp => {
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 6, 8);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(xLamp, 3, z);
      group.add(pole);

      const lampLightGeo = new THREE.SphereGeometry(0.2, 8, 8);
      const lampLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const lampLight = new THREE.Mesh(lampLightGeo, lampLightMat);
      lampLight.position.set(xLamp, 6, z);
      group.add(lampLight);
    });
  }

  return group;
}

function buildBike() {
  bikeGroup = new THREE.Group();
  wheels = [];

  const outfitMat = new THREE.MeshStandardMaterial({
    color: props.profile.outfitColor || '#06b6d4',
    roughness: 0.4
  });

  const helmetMat = new THREE.MeshStandardMaterial({
    color: props.profile.helmetColor || '#f59e0b',
    roughness: 0.3,
    metalness: 0.4
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.8,
    roughness: 0.2
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.9
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.1
  });

  // Bike Frame & Tank
  const tankGeo = new THREE.BoxGeometry(0.35, 0.3, 0.9);
  const tankMesh = new THREE.Mesh(tankGeo, outfitMat);
  tankMesh.position.set(0, 0.7, -0.2);
  bikeGroup.add(tankMesh);

  // Seat
  const seatGeo = new THREE.BoxGeometry(0.3, 0.12, 0.5);
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const seatMesh = new THREE.Mesh(seatGeo, seatMat);
  seatMesh.position.set(0, 0.75, 0.2);
  bikeGroup.add(seatMesh);

  // Handlebars
  const handleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8);
  const handleMesh = new THREE.Mesh(handleGeo, chromeMat);
  handleMesh.rotation.z = Math.PI / 2;
  handleMesh.position.set(0, 1.0, -0.6);
  bikeGroup.add(handleMesh);

  // Wheels (Front and Back)
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.14, 18);
  wheelGeo.rotateZ(Math.PI / 2);

  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.position.set(0, 0.35, -0.9);
  bikeGroup.add(frontWheel);
  wheels.push(frontWheel);

  const backWheel = new THREE.Mesh(wheelGeo, tireMat);
  backWheel.position.set(0, 0.35, 0.6);
  bikeGroup.add(backWheel);
  wheels.push(backWheel);

  // Exhaust pipe with particle emitter location
  const exhaustGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8);
  exhaustGeo.rotateX(Math.PI / 2);
  const exhaust = new THREE.Mesh(exhaustGeo, chromeMat);
  exhaust.position.set(0.18, 0.35, 0.5);
  bikeGroup.add(exhaust);

  // Headlight lamp lens
  const lightGeo = new THREE.SphereGeometry(0.12, 12, 12);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const lightMesh = new THREE.Mesh(lightGeo, lightMat);
  lightMesh.position.set(0, 0.85, -0.75);
  bikeGroup.add(lightMesh);

  // Rider on bike
  const riderGroup = new THREE.Group();

  // Torso (leaning forward)
  const riderTorsoGeo = new THREE.BoxGeometry(0.4, 0.45, 0.26);
  const riderTorso = new THREE.Mesh(riderTorsoGeo, outfitMat);
  riderTorso.position.set(0, 1.15, 0.05);
  riderTorso.rotation.x = 0.4; // lean forward into wind
  riderGroup.add(riderTorso);

  // Laptop Backpack
  const packGeo = new THREE.BoxGeometry(0.32, 0.38, 0.14);
  const packMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
  const pack = new THREE.Mesh(packGeo, packMat);
  pack.position.set(0, 1.25, 0.24);
  pack.rotation.x = 0.4;
  riderGroup.add(pack);

  // Helmet / Head
  const helmetGeo = new THREE.SphereGeometry(0.22, 16, 16);
  const helmet = new THREE.Mesh(helmetGeo, helmetMat);
  helmet.position.set(0, 1.5, -0.1);
  riderGroup.add(helmet);

  // Visor
  const visorGeo = new THREE.BoxGeometry(0.24, 0.1, 0.12);
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    metalness: 0.9,
    roughness: 0.1
  });
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.5, -0.22);
  riderGroup.add(visor);

  // Arms gripping handlebar
  const armGeo = new THREE.BoxGeometry(0.09, 0.4, 0.09);
  const leftArm = new THREE.Mesh(armGeo, outfitMat);
  leftArm.position.set(-0.25, 1.15, -0.25);
  leftArm.rotation.x = 0.9;
  riderGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, outfitMat);
  rightArm.position.set(0.25, 1.15, -0.25);
  rightArm.rotation.x = 0.9;
  riderGroup.add(rightArm);

  bikeGroup.add(riderGroup);

  bikeGroup.position.set(0, 0, 0);
  scene.add(bikeGroup);
}

function spawnInitialTraffic() {
  const lanes = [-5, -1.8, 1.8, 5];
  const vehicleColors = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981, 0x8b5cf6, 0xffffff];

  for (let z = -35; z > -250; z -= 30) {
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const isVan = Math.random() > 0.7;

    const carGroup = new THREE.Group();
    const color = vehicleColors[Math.floor(Math.random() * vehicleColors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

    const width = 2.0;
    const height = isVan ? 2.2 : 1.4;
    const length = isVan ? 4.8 : 4.0;

    const bodyGeo = new THREE.BoxGeometry(width, height, length);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = height / 2 + 0.2;
    carGroup.add(bodyMesh);

    // Taillights
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const leftTail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), tailMat);
    leftTail.position.set(-0.7, 0.8, length / 2 + 0.02);
    const rightTail = leftTail.clone();
    rightTail.position.x = 0.7;
    carGroup.add(leftTail);
    carGroup.add(rightTail);

    carGroup.position.set(lane, 0, z);
    scene.add(carGroup);

    trafficVehicles.push({
      mesh: carGroup,
      speed: 12 + Math.random() * 8, // forward speed
      width,
      length,
      lane
    });
  }
}

function spawnCoffeePickups() {
  const lanes = [-4, -1.5, 1.5, 4];
  for (let z = -20; z > -300; z -= 55) {
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const coffeeGroup = new THREE.Group();

    // Floating Coffee Cup
    const cupGeo = new THREE.CylinderGeometry(0.35, 0.25, 0.8, 16);
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.7,
      roughness: 0.2
    });
    const cup = new THREE.Mesh(cupGeo, cupMat);
    coffeeGroup.add(cup);

    // Glowing aura ring
    const ringGeo = new THREE.TorusGeometry(0.6, 0.04, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    coffeeGroup.add(ring);

    coffeeGroup.position.set(lane, 1.1, z);
    scene.add(coffeeGroup);

    coffeePickups.push({
      mesh: coffeeGroup,
      collected: false
    });
  }
}

function buildOfficeTower() {
  officeTowerGroup = new THREE.Group();

  // Grand Bug & Brew Tower at arrival destination
  const towerHeight = 120;
  const towerWidth = 35;
  const towerGeo = new THREE.BoxGeometry(towerWidth, towerHeight, 35);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.8,
    roughness: 0.2
  });
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.set(0, towerHeight / 2, -320);
  officeTowerGroup.add(tower);

  // Big Glowing "BUG & BREW HQ" Sign
  const signGeo = new THREE.BoxGeometry(22, 5, 1);
  const signMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 32, -301);
  officeTowerGroup.add(sign);

  // Drop-off portico & arrival finish line banner
  const bannerGeo = new THREE.BoxGeometry(16, 2.5, 0.5);
  const bannerMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, 5, -280);
  officeTowerGroup.add(banner);

  // Glass entrance lobby glow
  const lobbyGlowGeo = new THREE.BoxGeometry(24, 8, 12);
  const lobbyGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35
  });
  const lobbyGlow = new THREE.Mesh(lobbyGlowGeo, lobbyGlowMat);
  lobbyGlow.position.set(0, 4, -295);
  officeTowerGroup.add(lobbyGlow);

  officeTowerGroup.position.z = 200; // initially far
  scene.add(officeTowerGroup);
}

function startTimer() {
  timerInterval = setInterval(() => {
    if (reachedArrival || isGameOver.value) return;

    timeLeft.value -= 0.1;
    if (timeLeft.value <= 0) {
      timeLeft.value = 0;
      handleTimeExpired();
    }
  }, 100);
}

function handleTimeExpired() {
  clearInterval(timerInterval);
  isGameOver.value = true;
  soundManager.stopEngine();
  emit('ride-failed', {
    distance: distance.value,
    coffees: coffeesCollected.value
  });
}

function retryRide() {
  isGameOver.value = false;
  timeLeft.value = 60.0;
  distance.value = 0;
  coffeesCollected.value = 0;
  collisions.value = 0;
  bikeX = 0;
  targetBikeX = 0;
  currentSpeed = baseSpeed;
  reachedArrival = false;
  soundManager.startEngine();
  startTimer();
}

function onKeyDown(e) {
  soundManager.init();
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    steerInput.value = -1;
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    steerInput.value = 1;
  } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
    isAccelerating.value = true;
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    isBraking.value = true;
  } else if (e.key === 'h' || e.key === 'H') {
    honkHorn();
  }
}

function onKeyUp(e) {
  if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D'].includes(e.key)) {
    steerInput.value = 0;
  }
  if (['ArrowUp', 'w', 'W', ' '].includes(e.key)) {
    isAccelerating.value = false;
  }
  if (['ArrowDown', 's', 'S'].includes(e.key)) {
    isBraking.value = false;
  }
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

  // 1. Calculate Player Speed
  let targetSpeed = baseSpeed;
  if (isBoosted.value) {
    targetSpeed = 48; // ~ 125 km/h
    boostTimer -= delta;
    if (boostTimer <= 0) isBoosted.value = false;
  } else if (isAccelerating.value) {
    targetSpeed = 38; // ~ 95 km/h
  } else if (isBraking.value) {
    targetSpeed = 14; // ~ 35 km/h
  }

  currentSpeed += (targetSpeed - currentSpeed) * (delta * 4);
  speedKmh.value = currentSpeed * 2.5;

  soundManager.updateEngine(currentSpeed / 48);

  // 2. Advance Distance
  if (!reachedArrival) {
    distance.value += (currentSpeed * delta) * 0.9;
    if (distance.value >= 1000) {
      distance.value = 1000;
      reachedArrival = true;
      handleArrivalAtOffice();
    }
  }

  // 3. Steer Player Bike
  const lateralSpeed = 9;
  targetBikeX += steerInput.value * lateralSpeed * delta;
  targetBikeX = Math.max(-5.5, Math.min(5.5, targetBikeX));

  bikeX += (targetBikeX - bikeX) * (delta * 12);
  if (bikeGroup) {
    bikeGroup.position.x = bikeX;
    // Banking lean into turn
    const bankAngle = (bikeX - targetBikeX) * 0.15;
    bikeGroup.rotation.z = bankAngle;
    bikeGroup.rotation.y = -(bikeX - targetBikeX) * 0.08;

    // Spin wheels
    wheels.forEach(w => {
      w.rotation.x += currentSpeed * delta * 0.8;
    });

    // Subtle vibration on rough road
    bikeGroup.position.y = Math.sin(now * 0.04) * 0.015;
  }

  // Camera follows smoothly
  camera.position.x += (bikeX * 0.6 - camera.position.x) * (delta * 8);

  // 4. Scroll Road Segments backwards
  const roadScroll = currentSpeed * delta;
  roadSegments.forEach(seg => {
    seg.group.position.z += roadScroll;
    if (seg.group.position.z > seg.length) {
      seg.group.position.z -= seg.length * 3;
    }
  });

  // 5. Update Traffic Vehicles
  dangerWarning.value = false;
  trafficVehicles.forEach(v => {
    // Relative speed: road moves backward at roadScroll, car moves forward at v.speed
    v.mesh.position.z += (roadScroll - (v.speed * delta));

    // If car falls behind player, respawn far ahead
    if (v.mesh.position.z > 20) {
      v.mesh.position.z = -180 - Math.random() * 80;
      const lanes = [-5, -1.8, 1.8, 5];
      v.lane = lanes[Math.floor(Math.random() * lanes.length)];
      v.mesh.position.x = v.lane;
      v.speed = 12 + Math.random() * 9;
    }

    // Check distance ahead for HUD Warning
    const distZ = v.mesh.position.z - (bikeGroup ? bikeGroup.position.z : 0);
    const distX = Math.abs(v.mesh.position.x - bikeX);
    if (distZ < 0 && distZ > -25 && distX < 2.0) {
      dangerWarning.value = true;
    }

    // Collision Detection with Player
    if (Math.abs(distZ) < (v.length / 2 + 0.8) && distX < (v.width / 2 + 0.4)) {
      if (!isBoosted.value && !isHit.value) {
        handleCollision();
      }
    }
  });

  // 6. Update Coffee Pickups
  coffeePickups.forEach(c => {
    c.mesh.position.z += roadScroll;
    c.mesh.rotation.y += delta * 3;

    // Check pickup
    const distZ = Math.abs(c.mesh.position.z);
    const distX = Math.abs(c.mesh.position.x - bikeX);
    if (distZ < 1.2 && distX < 1.1 && !c.collected) {
      c.collected = true;
      c.mesh.visible = false;
      coffeesCollected.value++;
      isBoosted.value = true;
      boostTimer = 4.0; // 4 seconds of nitro
      soundManager.playCoffeePickup();
    }

    // Respawn coffee ahead
    if (c.mesh.position.z > 20) {
      c.mesh.position.z = -200 - Math.random() * 80;
      const lanes = [-4, -1.5, 1.5, 4];
      c.mesh.position.x = lanes[Math.floor(Math.random() * lanes.length)];
      c.collected = false;
      c.mesh.visible = true;
    }
  });

  // 7. Office Tower Approach when reaching > 750m
  if (officeTowerGroup) {
    if (distance.value > 650) {
      const approachFactor = (distance.value - 650) / 350;
      officeTowerGroup.position.z = 200 - (approachFactor * 250);
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function handleCollision() {
  isHit.value = true;
  collisions.value++;
  currentSpeed = Math.max(10, currentSpeed * 0.4); // speed drop penalty
  soundManager.playCrash();

  setTimeout(() => {
    isHit.value = false;
  }, 400);
}

function handleArrivalAtOffice() {
  soundManager.playHorn();
  clearInterval(timerInterval);

  // Transition to office lobby after 1.2s arrival brake
  setTimeout(() => {
    soundManager.stopEngine();
    emit('ride-finished', {
      timeElapsed: 60 - timeLeft.value,
      distanceCovered: distance.value,
      coffeesCollected: coffeesCollected.value,
      collisions: collisions.value
    });
  }, 1200);
}

onMounted(() => {
  initThree();
});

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

/* Hit Flash Overlay */
.hit-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle, rgba(239, 68, 68, 0.4) 0%, rgba(239, 68, 68, 0.8) 100%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.1s ease-out;
}

.hit-overlay.active {
  opacity: 1;
}

/* Nitro Tunnel Vision */
.nitro-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle, transparent 40%, rgba(6, 182, 212, 0.3) 90%, rgba(6, 182, 212, 0.6) 100%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s;
}

.nitro-overlay.active {
  opacity: 1;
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

.hud-icon {
  font-size: 1.5rem;
}

.hud-info {
  display: flex;
  flex-direction: column;
}

.hud-label {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.hud-val {
  font-size: 1.25rem;
  font-weight: 800;
  color: #fff;
}

.hud-val.mini {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-family: var(--font-mono);
}

.timer-val {
  font-family: var(--font-mono);
  color: var(--secondary);
}

.timer-card.timer-urgent {
  border-color: var(--danger);
  animation: pulseGlow 0.8s infinite;
}

.timer-card.timer-urgent .timer-val {
  color: var(--danger);
}

.distance-card {
  flex: 1;
  max-width: 320px;
}

.distance-card .progress-wrap {
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
  margin: 3px 0;
}

.distance-card .progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #38bdf8, #f59e0b);
  transition: width 0.15s ease-out;
}

.speed-card {
  position: relative;
}

.speed-val {
  font-family: var(--font-mono);
  color: #fbbf24;
}

.speed-val small {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.nitro-tag {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #06b6d4;
  color: #fff;
  font-size: 0.65rem;
  font-weight: 900;
  padding: 2px 6px;
  border-radius: 999px;
  box-shadow: 0 0 10px #06b6d4;
  animation: bounceSlow 1s infinite;
}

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
  letter-spacing: 1px;
  animation: pulseGlow 0.5s infinite;
  z-index: 25;
}

/* On-screen Controls Overlay */
.hud-controls {
  position: absolute;
  bottom: 24px;
  left: 20px;
  right: 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  z-index: 40;
  pointer-events: none;
}

.hud-controls > * {
  pointer-events: auto;
}

.steer-cluster, .action-cluster {
  display: flex;
  gap: 12px;
}

.ctrl-btn {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 16px;
  color: #fff;
  font-family: var(--font-sans);
  font-weight: 800;
  cursor: pointer;
  backdrop-filter: blur(12px);
  touch-action: manipulation;
  transition: all 0.15s;
}

.ctrl-btn:active {
  transform: scale(0.92);
}

.steer-btn {
  width: 64px;
  height: 64px;
  font-size: 1.5rem;
}

.action-cluster .ctrl-btn {
  padding: 14px 20px;
  font-size: 0.95rem;
}

.gas-btn {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #000;
  border: none;
  box-shadow: 0 0 20px var(--primary-glow);
}

.brake-btn {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.5);
  color: #f87171;
}

.horn-btn {
  background: rgba(6, 182, 212, 0.2);
  border-color: rgba(6, 182, 212, 0.5);
  color: #38bdf8;
}

.keyboard-legend {
  position: absolute;
  bottom: 96px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 16px;
  background: rgba(15, 23, 42, 0.7);
  padding: 6px 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 0.75rem;
  color: var(--text-muted);
  font-family: var(--font-mono);
  pointer-events: none;
}

@media (max-width: 768px) {
  .keyboard-legend {
    display: none;
  }
  .hud-top {
    flex-wrap: wrap;
    top: 65px;
  }
}

.game-over-modal {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 36px;
  text-align: center;
  max-width: 440px;
  width: 90%;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.modal-icon {
  font-size: 3.5rem;
}

.modal-stats {
  display: flex;
  gap: 20px;
  font-size: 0.95rem;
  color: var(--text-muted);
}
</style>
