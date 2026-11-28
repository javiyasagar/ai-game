<template>
  <div class="creator-container">
    <!-- Left / Center 3D Preview Stage -->
    <div class="canvas-wrapper" ref="canvasContainer">
      <canvas ref="threeCanvas"></canvas>
      <div class="canvas-hint">
        <span class="hint-icon">🔄</span> Drag to rotate 3D character preview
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
                <small>Hoodie, Quiff & Headset</small>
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
                <small>Jacket, Ponytail & Glasses</small>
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
import { ref, onMounted, onUnmounted } from 'vue';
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
let outfitMaterial, accentMaterial;
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

function setGender(val) {
  soundManager.playClick();
  gender.value = val;
  buildCharacter();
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
  scene.background = null;

  camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 100);
  camera.position.set(0, 1.35, 4.2);
  camera.lookAt(0, 0.75, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: threeCanvas.value,
    antialias: true,
    alpha: true
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  // Cinematic 3-point lighting for realistic character rendering
  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.4);
  keyLight.position.set(3.5, 6, 4);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
  fillLight.position.set(-3.5, 3, 2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xf59e0b, 2.2);
  rimLight.position.set(0, 4, -4);
  scene.add(rimLight);

  // Pedestal
  pedestalGroup = new THREE.Group();
  const baseMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.35, 0.22, 36),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
  );
  baseMesh.position.y = -0.11;
  pedestalGroup.add(baseMesh);

  // Glowing neon ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.04, 16, 64),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.05;
  pedestalGroup.add(ring);
  scene.add(pedestalGroup);

  buildCharacter();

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

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd1b3, roughness: 0.5 });
  outfitMaterial = new THREE.MeshStandardMaterial({ color: outfitColor.value, roughness: 0.45, metalness: 0.1 });
  accentMaterial = new THREE.MeshStandardMaterial({ color: accentColor.value, roughness: 0.25, metalness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

  // Torso / Hoodie
  const torsoWidth = gender.value === 'female' ? 0.44 : 0.5;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth, 0.58, 0.28), outfitMaterial);
  torso.position.y = 0.72;
  torso.castShadow = true;
  characterGroup.add(torso);

  // Hoodie pocket & zipper
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth * 0.7, 0.18, 0.04), outfitMaterial);
  pocket.position.set(0, 0.6, 0.14);
  characterGroup.add(pocket);

  const zipper = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.54), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  zipper.position.set(0, 0.72, 0.145);
  characterGroup.add(zipper);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.15), darkMat);
  pack.position.set(0, 0.75, -0.2);
  characterGroup.add(pack);

  // Neck & Head (Guaranteed fully formed and never clipped)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 16), skinMat);
  neck.position.y = 1.05;
  characterGroup.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.34), skinMat);
  head.position.y = 1.28;
  characterGroup.add(head);

  // Eyes & Tech Glasses
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.05), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 }));
  glasses.position.set(0, 1.3, 0.18);
  characterGroup.add(glasses);

  [-0.09, 0.09].forEach(lx => {
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.08, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.85 })
    );
    lens.position.set(lx, 1.3, 0.2);
    characterGroup.add(lens);
  });

  // Hair style
  const hairGroup = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({ color: gender.value === 'female' ? 0x8b5cf6 : 0x334155, roughness: 0.5 });

  if (gender.value === 'male') {
    const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.36), hairMat);
    topHair.position.set(0, 1.48, -0.01);
    hairGroup.add(topHair);

    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.16), hairMat);
    quiff.position.set(0, 1.5, 0.14);
    quiff.rotation.x = -0.25;
    hairGroup.add(quiff);
  } else {
    const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.38), hairMat);
    topHair.position.set(0, 1.48, -0.01);
    hairGroup.add(topHair);

    const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.48, 12), hairMat);
    pony.position.set(0, 1.3, -0.26);
    pony.rotation.x = 0.55;
    hairGroup.add(pony);
  }
  characterGroup.add(hairGroup);

  // Over-ear Headphones
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 12, 24, Math.PI), accentMaterial);
  band.position.set(0, 1.42, 0);
  band.rotation.z = Math.PI;
  characterGroup.add(band);

  [-0.22, 0.22].forEach(padX => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), accentMaterial);
    pad.rotation.z = Math.PI / 2;
    pad.position.set(padX, 1.3, 0);
    characterGroup.add(pad);
  });

  // Arms holding steaming coffee mug
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), outfitMaterial);
  leftArm.position.set(-0.31, 0.68, 0.06);
  leftArm.rotation.x = -0.4;
  leftArm.rotation.z = 0.15;
  characterGroup.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), outfitMaterial);
  rightArm.position.set(0.31, 0.68, 0.06);
  rightArm.rotation.x = -0.45;
  rightArm.rotation.z = -0.15;
  characterGroup.add(rightArm);

  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.17, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.2 })
  );
  mug.position.set(0.2, 0.56, 0.24);
  characterGroup.add(mug);

  // Legs & Shoes
  [-0.14, 0.14].forEach(lx => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.15), darkMat);
    leg.position.set(lx, 0.28, 0);
    characterGroup.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), shoeMat);
    shoe.position.set(lx, 0.05, 0.04);
    characterGroup.add(shoe);
  });

  scene.add(characterGroup);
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

function onMouseUp() { isDragging = false; }
function onTouchStart(e) { if (e.touches.length === 1) { isDragging = true; previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY }; } }
function onTouchMove(e) { if (!isDragging || !characterGroup || e.touches.length !== 1) return; const deltaX = e.touches[0].clientX - previousMousePosition.x; characterGroup.rotation.y += deltaX * 0.012; previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
function onTouchEnd() { isDragging = false; }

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

  if (characterGroup && !isDragging) {
    characterGroup.rotation.y += 0.005;
    characterGroup.position.y = Math.sin(time * 2) * 0.02;
  }
  if (pedestalGroup) pedestalGroup.rotation.y -= 0.003;
  if (renderer && scene && camera) renderer.render(scene, camera);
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
    emit('profile-created', { id: 'prof_' + Date.now(), ...payload });
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => { initThree(); });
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

canvas:active { cursor: grabbing; }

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

.card-header h2 { font-size: 1.8rem; font-weight: 900; letter-spacing: -0.5px; }
.card-header p { color: var(--text-muted); font-size: 0.95rem; margin-top: 4px; }

.form-body { display: flex; flex-direction: column; gap: 18px; }
.form-group { display: flex; flex-direction: column; gap: 8px; }

.input-label {
  display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted);
}

.input-wrap { position: relative; display: flex; align-items: center; }
.input-icon { position: absolute; left: 14px; font-size: 1.1rem; color: var(--primary); }
.input-wrap input {
  width: 100%; padding: 12px 14px 12px 42px; background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 12px; color: var(--text-main); font-family: var(--font-sans); font-size: 1.05rem; font-weight: 600; outline: none; transition: all 0.2s;
}
.input-wrap input:focus {
  border-color: var(--secondary); box-shadow: 0 0 15px var(--secondary-glow); background: rgba(15, 23, 42, 0.9);
}

.gender-toggle-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.gender-btn { padding: 12px; display: flex; align-items: center; gap: 12px; text-align: left; }
.gender-btn.active {
  border-color: var(--secondary); background: rgba(6, 182, 212, 0.2); box-shadow: 0 0 20px var(--secondary-glow);
}
.gender-icon { font-size: 1.8rem; }
.gender-info strong { display: block; font-size: 0.95rem; }
.gender-info small { color: var(--text-muted); font-size: 0.75rem; }

.color-palette { display: flex; gap: 10px; flex-wrap: wrap; }
.color-chip {
  width: 36px; height: 36px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
}
.color-chip:hover { transform: scale(1.15); }
.color-chip.active { border-color: #fff; transform: scale(1.2); box-shadow: 0 0 15px rgba(255, 255, 255, 0.6); }

.briefing-box {
  background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 14px; padding: 12px 16px; display: flex; gap: 14px; align-items: center;
}
.briefing-icon { font-size: 1.8rem; }
.briefing-text strong { color: var(--primary); font-size: 0.9rem; }
.briefing-text p { color: var(--text-main); font-size: 0.85rem; margin-top: 2px; line-height: 1.4; }

.submit-btn { padding: 16px; font-size: 1.1rem; border-radius: 14px; cursor: pointer; margin-top: 6px; }
.submit-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
</style>
