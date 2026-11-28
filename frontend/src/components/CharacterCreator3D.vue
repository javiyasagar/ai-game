<template>
  <div class="creator-container">
    <!-- Left / Center 3D Preview Stage -->
    <div class="canvas-wrapper" ref="canvasContainer">
      <canvas ref="threeCanvas"></canvas>
      <div class="canvas-hint">
        <span class="hint-icon">🔄</span> Drag to rotate character
      </div>
    </div>

    <!-- Right Customization & Profile Form -->
    <div class="profile-card glass-card">
      <div class="card-header">
        <div class="title-wrap">
          <span class="step-tag">PHASE 1 • STEP 1</span>
          <h2>Build Your Rider</h2>
          <p>Configure your developer identity for the morning commute.</p>
        </div>
      </div>

      <div class="form-body">
        <!-- Character Name Input -->
        <div class="form-group">
          <label class="input-label">
            <span>Rider Nickname</span>
            <span class="char-count">{{ characterName.length }}/16</span>
          </label>
          <div class="input-wrap">
            <span class="input-icon">⚡</span>
            <input 
              type="text" 
              v-model="characterName" 
              maxlength="16" 
              placeholder="e.g. CodeRider, DevQueen"
              @keydown.enter="handleSubmit"
            />
          </div>
        </div>

        <!-- Gender Selection -->
        <div class="form-group">
          <label class="input-label">Avatar Identity</label>
          <div class="gender-toggle-grid">
            <button 
              type="button" 
              class="gender-btn glass-btn" 
              :class="{ active: gender === 'male' }"
              @click="setGender('male')"
            >
              <span class="gender-icon">👨‍💻</span>
              <div class="gender-info">
                <strong>Male Dev</strong>
                <small>Hoodie & Quiff</small>
              </div>
            </button>
            <button 
              type="button" 
              class="gender-btn glass-btn" 
              :class="{ active: gender === 'female' }"
              @click="setGender('female')"
            >
              <span class="gender-icon">👩‍💻</span>
              <div class="gender-info">
                <strong>Female Dev</strong>
                <small>Jacket & Ponytail</small>
              </div>
            </button>
          </div>
        </div>

        <!-- Outfit Color Palette -->
        <div class="form-group">
          <label class="input-label">Hoodie / Outfit Color</label>
          <div class="color-palette">
            <button 
              v-for="color in outfitColors" 
              :key="color.hex"
              class="color-chip"
              :class="{ active: outfitColor === color.hex }"
              :style="{ backgroundColor: color.hex }"
              :title="color.name"
              @click="setOutfitColor(color.hex)"
            ></button>
          </div>
        </div>

        <!-- Helmet & Headphones Accent Color -->
        <div class="form-group">
          <label class="input-label">Gear Accent / Headphones</label>
          <div class="color-palette">
            <button 
              v-for="color in accentColors" 
              :key="color.hex"
              class="color-chip"
              :class="{ active: accentColor === color.hex }"
              :style="{ backgroundColor: color.hex }"
              :title="color.name"
              @click="setAccentColor(color.hex)"
            ></button>
          </div>
        </div>

        <!-- Mission Briefing Banner -->
        <div class="briefing-box">
          <div class="briefing-icon">☕</div>
          <div class="briefing-text">
            <strong>Commute Target:</strong>
            <p>Bug & Brew Tower is 1km away. Navigate city traffic and catch the elevator within <strong>60 seconds</strong> to earn gold coins!</p>
          </div>
        </div>

        <!-- Submit Button -->
        <button 
          type="button" 
          class="submit-btn btn-primary"
          :disabled="!characterName.trim() || isSubmitting"
          @click="handleSubmit"
        >
          <span v-if="!isSubmitting">Start Bike Commute ➔</span>
          <span v-else>Connecting to HQ...</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import * as THREE from 'three';
import { soundManager } from '../audio/soundManager';

const emit = defineEmits(['profile-created']);

const characterName = ref('BugHunter');
const gender = ref('male');
const outfitColor = ref('#06b6d4');
const accentColor = ref('#f59e0b');
const isSubmitting = ref(false);

const outfitColors = [
  { name: 'Cyber Cyan', hex: '#06b6d4' },
  { name: 'Brew Amber', hex: '#f59e0b' },
  { name: 'Matrix Emerald', hex: '#10b981' },
  { name: 'Neon Purple', hex: '#a855f7' },
  { name: 'Crimson Bug', hex: '#ef4444' },
  { name: 'Stealth Black', hex: '#1e293b' }
];

const accentColors = [
  { name: 'Gold Headset', hex: '#f59e0b' },
  { name: 'Electric Blue', hex: '#38bdf8' },
  { name: 'Hot Pink', hex: '#ec4899' },
  { name: 'Lime Neon', hex: '#84cc16' },
  { name: 'Pure White', hex: '#f8fafc' }
];

const canvasContainer = ref(null);
const threeCanvas = ref(null);

let scene, camera, renderer, animationFrameId;
let characterGroup, pedestalGroup;
let outfitMaterial, accentMaterial, hairMesh;
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let characterBaseY = 0;

function setGender(val) {
  soundManager.playClick();
  gender.value = val;
  rebuildCharacter();
}

function setOutfitColor(color) {
  soundManager.playClick();
  outfitColor.value = color;
  if (outfitMaterial) outfitMaterial.color.set(color);
}

function setAccentColor(color) {
  soundManager.playClick();
  accentColor.value = color;
  if (accentMaterial) accentMaterial.color.set(color);
}

function initThree() {
  const container = canvasContainer.value;
  if (!container || !threeCanvas.value) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  scene = new THREE.Scene();
  scene.background = null; // transparent

  camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.set(0, 1.3, 4.2);
  camera.lookAt(0, 0.6, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: threeCanvas.value,
    antialias: true,
    alpha: true
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambientLight);

  const mainLight = new THREE.DirectionalLight(0xffeedd, 2.2);
  mainLight.position.set(3, 5, 4);
  mainLight.castShadow = true;
  mainLight.shadow.mapSize.width = 1024;
  mainLight.shadow.mapSize.height = 1024;
  scene.add(mainLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.0);
  rimLight.position.set(-3, 3, -3);
  scene.add(rimLight);

  const warmUnderLight = new THREE.PointLight(0xf59e0b, 1.5, 6);
  warmUnderLight.position.set(0, -0.2, 0);
  scene.add(warmUnderLight);

  // Pedestal
  pedestalGroup = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(1.2, 1.3, 0.2, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.8
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.receiveShadow = true;
  baseMesh.position.y = -0.1;
  pedestalGroup.add(baseMesh);

  // Glowing neon ring around pedestal
  const ringGeo = new THREE.TorusGeometry(1.22, 0.04, 16, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = -0.05;
  pedestalGroup.add(ringMesh);

  scene.add(pedestalGroup);

  // Build character
  buildCharacter();

  // Mouse drag handlers
  container.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  container.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchend', onTouchEnd);
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  window.addEventListener('resize', onWindowResize);

  animate();
}

function buildCharacter() {
  if (characterGroup) scene.remove(characterGroup);

  characterGroup = new THREE.Group();
  characterBaseY = 0;

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd1b3,
    roughness: 0.6
  });

  outfitMaterial = new THREE.MeshStandardMaterial({
    color: outfitColor.value,
    roughness: 0.5,
    metalness: 0.1
  });

  accentMaterial = new THREE.MeshStandardMaterial({
    color: accentColor.value,
    roughness: 0.3,
    metalness: 0.5
  });

  const darkPantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8
  });

  const sneakerMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3
  });

  // 1. Torso / Hoodie
  const torsoWidth = gender.value === 'female' ? 0.42 : 0.48;
  const torsoGeo = new THREE.BoxGeometry(torsoWidth, 0.55, 0.28);
  const torsoMesh = new THREE.Mesh(torsoGeo, outfitMaterial);
  torsoMesh.position.y = 0.68;
  torsoMesh.castShadow = true;
  characterGroup.add(torsoMesh);

  // Hoodie pocket
  const pocketGeo = new THREE.BoxGeometry(torsoWidth * 0.7, 0.16, 0.04);
  const pocketMat = new THREE.MeshStandardMaterial({
    color: outfitColor.value,
    roughness: 0.7
  });
  const pocketMesh = new THREE.Mesh(pocketGeo, pocketMat);
  pocketMesh.position.set(0, 0.58, 0.14);
  characterGroup.add(pocketMesh);

  // Laptop Backpack
  const packGeo = new THREE.BoxGeometry(0.36, 0.45, 0.14);
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.2
  });
  const packMesh = new THREE.Mesh(packGeo, packMat);
  packMesh.position.set(0, 0.72, -0.19);
  packMesh.castShadow = true;
  characterGroup.add(packMesh);

  // Logo / Sticker on Backpack (Bug & Brew mini patch)
  const stickerGeo = new THREE.PlaneGeometry(0.12, 0.12);
  const stickerMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const stickerMesh = new THREE.Mesh(stickerGeo, stickerMat);
  stickerMesh.rotation.y = Math.PI;
  stickerMesh.position.set(0, 0.72, -0.261);
  characterGroup.add(stickerMesh);

  // 2. Neck & Head
  const neckGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.1, 16);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 1.0;
  characterGroup.add(neckMesh);

  const headGeo = new THREE.BoxGeometry(0.34, 0.36, 0.34);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.y = 1.22;
  headMesh.castShadow = true;
  characterGroup.add(headMesh);

  // Eyes & Cool glasses
  const glassesFrameGeo = new THREE.BoxGeometry(0.36, 0.1, 0.05);
  const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 });
  const glassesMesh = new THREE.Mesh(glassesFrameGeo, glassesFrameMat);
  glassesMesh.position.set(0, 1.24, 0.18);
  characterGroup.add(glassesMesh);

  const lensGeo = new THREE.BoxGeometry(0.12, 0.07, 0.02);
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.1,
    metalness: 0.8,
    transparent: true,
    opacity: 0.85
  });
  const leftLens = new THREE.Mesh(lensGeo, lensMat);
  leftLens.position.set(-0.08, 1.24, 0.2);
  const rightLens = new THREE.Mesh(lensGeo, lensMat);
  rightLens.position.set(0.08, 1.24, 0.2);
  characterGroup.add(leftLens);
  characterGroup.add(rightLens);

  // Hair style based on Gender
  const hairGroup = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({
    color: gender.value === 'female' ? 0x8b5cf6 : 0x334155,
    roughness: 0.6
  });

  if (gender.value === 'male') {
    // Quiff / Spiky dev hair
    const topHairGeo = new THREE.BoxGeometry(0.36, 0.12, 0.36);
    const topHair = new THREE.Mesh(topHairGeo, hairMat);
    topHair.position.set(0, 1.42, -0.01);
    hairGroup.add(topHair);

    const quiffGeo = new THREE.BoxGeometry(0.28, 0.12, 0.16);
    const quiff = new THREE.Mesh(quiffGeo, hairMat);
    quiff.position.set(0, 1.44, 0.13);
    quiff.rotation.x = -0.2;
    hairGroup.add(quiff);
  } else {
    // Female ponytail / side volume
    const topHairGeo = new THREE.BoxGeometry(0.38, 0.14, 0.38);
    const topHair = new THREE.Mesh(topHairGeo, hairMat);
    topHair.position.set(0, 1.42, -0.01);
    hairGroup.add(topHair);

    // Ponytail extending back
    const ponyGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.45, 12);
    const pony = new THREE.Mesh(ponyGeo, hairMat);
    pony.position.set(0, 1.26, -0.24);
    pony.rotation.x = 0.5;
    hairGroup.add(pony);

    // Hair scrunchie
    const scrunchieGeo = new THREE.TorusGeometry(0.07, 0.03, 8, 16);
    const scrunchie = new THREE.Mesh(scrunchieGeo, accentMaterial);
    scrunchie.position.set(0, 1.4, -0.19);
    hairGroup.add(scrunchie);
  }
  characterGroup.add(hairGroup);

  // Developer Over-ear Headphones
  const bandGeo = new THREE.TorusGeometry(0.24, 0.035, 12, 24, Math.PI);
  const bandMesh = new THREE.Mesh(bandGeo, accentMaterial);
  bandMesh.position.set(0, 1.34, 0);
  bandMesh.rotation.z = Math.PI;
  characterGroup.add(bandMesh);

  const earPadGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16);
  const leftPad = new THREE.Mesh(earPadGeo, accentMaterial);
  leftPad.rotation.z = Math.PI / 2;
  leftPad.position.set(-0.21, 1.23, 0);
  const rightPad = new THREE.Mesh(earPadGeo, accentMaterial);
  rightPad.rotation.z = Math.PI / 2;
  rightPad.position.set(0.21, 1.23, 0);
  characterGroup.add(leftPad);
  characterGroup.add(rightPad);

  // 3. Arms & Hands holding Coffee Mug
  const armGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
  const leftArm = new THREE.Mesh(armGeo, outfitMaterial);
  leftArm.position.set(-0.29, 0.65, 0.06);
  leftArm.rotation.x = -0.4;
  leftArm.rotation.z = 0.15;
  characterGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, outfitMaterial);
  rightArm.position.set(0.29, 0.65, 0.06);
  rightArm.rotation.x = -0.45;
  rightArm.rotation.z = -0.15;
  characterGroup.add(rightArm);

  // Travel Coffee Mug in hand!
  const mugGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.16, 16);
  const mugMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.6,
    roughness: 0.2
  });
  const mugMesh = new THREE.Mesh(mugGeo, mugMat);
  mugMesh.position.set(0.18, 0.54, 0.22);
  characterGroup.add(mugMesh);

  // Steam particle on mug
  const steamGeo = new THREE.SphereGeometry(0.03, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.6
  });
  const steamMesh = new THREE.Mesh(steamGeo, steamMat);
  steamMesh.position.set(0.18, 0.66, 0.22);
  characterGroup.add(steamMesh);

  // 4. Legs & Sneakers
  const legGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14);
  const leftLeg = new THREE.Mesh(legGeo, darkPantsMat);
  leftLeg.position.set(-0.13, 0.26, 0);
  characterGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, darkPantsMat);
  rightLeg.position.set(0.13, 0.26, 0);
  characterGroup.add(rightLeg);

  const shoeGeo = new THREE.BoxGeometry(0.15, 0.1, 0.22);
  const leftShoe = new THREE.Mesh(shoeGeo, sneakerMat);
  leftShoe.position.set(-0.13, 0.04, 0.03);
  characterGroup.add(leftShoe);

  const rightShoe = new THREE.Mesh(shoeGeo, sneakerMat);
  rightShoe.position.set(0.13, 0.04, 0.03);
  characterGroup.add(rightShoe);

  scene.add(characterGroup);
}

function rebuildCharacter() {
  buildCharacter();
}

function onMouseDown(e) {
  isDragging = true;
  previousMousePosition = { x: e.clientX, y: e.clientY };
}

function onMouseMove(e) {
  if (!isDragging || !characterGroup) return;
  const deltaX = e.clientX - previousMousePosition.x;
  characterGroup.rotation.y += deltaX * 0.012;
  previousMousePosition = { x: e.clientX, y: e.clientY };
}

function onMouseUp() {
  isDragging = false;
}

function onTouchStart(e) {
  if (e.touches.length === 1) {
    isDragging = true;
    previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
}

function onTouchMove(e) {
  if (!isDragging || !characterGroup || e.touches.length !== 1) return;
  const deltaX = e.touches[0].clientX - previousMousePosition.x;
  characterGroup.rotation.y += deltaX * 0.012;
  previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}

function onTouchEnd() {
  isDragging = false;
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

  const time = performance.now() * 0.002;

  // Gentle idle rotation when not dragging
  if (characterGroup && !isDragging) {
    characterGroup.rotation.y += 0.005;
    // Breathing subtle bob
    characterGroup.position.y = Math.sin(time * 2) * 0.02;
  }

  // Pedestal subtle pulse
  if (pedestalGroup) {
    pedestalGroup.rotation.y -= 0.003;
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

async function handleSubmit() {
  if (!characterName.value.trim() || isSubmitting.value) return;

  soundManager.playClick();
  isSubmitting.value = true;

  const payload = {
    name: characterName.value.trim(),
    gender: gender.value,
    outfitColor: outfitColor.value,
    helmetColor: accentColor.value
  };

  try {
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    emit('profile-created', data.profile || payload);
  } catch (err) {
    console.warn('Backend offline, continuing with local profile', err);
    emit('profile-created', {
      id: 'prof_' + Date.now(),
      ...payload
    });
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  initThree();
});

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('resize', onWindowResize);
  window.removeEventListener('mouseup', onMouseUp);
  window.removeEventListener('mousemove', onMouseMove);
  window.removeEventListener('touchend', onTouchEnd);
  window.removeEventListener('touchmove', onTouchMove);
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.creator-container {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  align-items: center;
  padding: 80px 40px 40px;
  gap: 30px;
  max-width: 1400px;
  margin: 0 auto;
}

@media (max-width: 960px) {
  .creator-container {
    grid-template-columns: 1fr;
    grid-template-rows: 320px 1fr;
    padding: 70px 16px 20px;
    overflow-y: auto;
  }
}

.canvas-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 480px;
  display: flex;
  align-items: center;
  justify-content: center;
}

canvas {
  width: 100% !important;
  height: 100% !important;
  cursor: grab;
}

canvas:active {
  cursor: grabbing;
}

.canvas-hint {
  position: absolute;
  bottom: 20px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  padding: 6px 16px;
  font-size: 0.85rem;
  color: var(--text-muted);
  backdrop-filter: blur(8px);
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: 6px;
}

.profile-card {
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-height: 85vh;
  overflow-y: auto;
}

.card-header .step-tag {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--primary);
  background: rgba(245, 158, 11, 0.15);
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(245, 158, 11, 0.3);
  display: inline-block;
  margin-bottom: 8px;
}

.card-header h2 {
  font-size: 1.8rem;
  font-weight: 900;
  letter-spacing: -0.5px;
}

.card-header p {
  color: var(--text-muted);
  font-size: 0.95rem;
  margin-top: 4px;
}

.form-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.input-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 14px;
  font-size: 1.1rem;
  color: var(--primary);
}

.input-wrap input {
  width: 100%;
  padding: 12px 14px 12px 42px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: var(--text-main);
  font-family: var(--font-sans);
  font-size: 1.05rem;
  font-weight: 600;
  outline: none;
  transition: all 0.2s;
}

.input-wrap input:focus {
  border-color: var(--secondary);
  box-shadow: 0 0 15px var(--secondary-glow);
  background: rgba(15, 23, 42, 0.9);
}

.gender-toggle-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.gender-btn {
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
}

.gender-btn.active {
  border-color: var(--secondary);
  background: rgba(6, 182, 212, 0.2);
  box-shadow: 0 0 20px var(--secondary-glow);
}

.gender-icon {
  font-size: 1.8rem;
}

.gender-info strong {
  display: block;
  font-size: 0.95rem;
}

.gender-info small {
  color: var(--text-muted);
  font-size: 0.75rem;
}

.color-palette {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.color-chip {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.color-chip:hover {
  transform: scale(1.15);
}

.color-chip.active {
  border-color: #fff;
  transform: scale(1.2);
  box-shadow: 0 0 15px rgba(255, 255, 255, 0.6);
}

.briefing-box {
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 14px;
  padding: 12px 16px;
  display: flex;
  gap: 14px;
  align-items: center;
}

.briefing-icon {
  font-size: 1.8rem;
}

.briefing-text strong {
  color: var(--primary);
  font-size: 0.9rem;
}

.briefing-text p {
  color: var(--text-main);
  font-size: 0.85rem;
  margin-top: 2px;
  line-height: 1.4;
}

.submit-btn {
  padding: 16px;
  font-size: 1.1rem;
  border-radius: 14px;
  cursor: pointer;
  margin-top: 6px;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}
</style>
