<template>
  <div class="vending-overlay">
    <div class="vending-modal glass-card">
      <div class="vending-header">
        <div class="header-left">
          <span class="vending-badge">BREAKROOM AUTOMAT</span>
          <h2>Bug & Brew Vending Machine</h2>
          <p>Replenish your developer energy to keep coding velocity high.</p>
        </div>
        <button class="close-btn glass-btn" @click="$emit('close')">✕</button>
      </div>

      <!-- Current Player Stats Bar -->
      <div class="player-energy-bar glass-card">
        <div class="energy-info">
          <span>⚡ DEVELOPER ENERGY: <strong>{{ Math.round(energy) }}%</strong></span>
          <span class="energy-state" :class="energy < 30 ? 'low' : 'good'">
            {{ energy < 30 ? '⚠️ Exhausted - Slower Typing' : '✓ Alert & Focused' }}
          </span>
        </div>
        <div class="energy-track">
          <div 
            class="energy-fill" 
            :style="{ width: energy + '%' }"
            :class="{ 'fill-low': energy < 30 }"
          ></div>
        </div>
        <div class="coins-available">
          <span>Your Balance: <strong class="mono">{{ coins }} 🪙</strong></span>
        </div>
      </div>

      <!-- Product Vending Grid -->
      <div class="products-grid">
        <div 
          v-for="prod in products" 
          :key="prod.id"
          class="product-card glass-btn"
          :class="{ 'cant-afford': coins < prod.price }"
          @click="purchaseProduct(prod)"
        >
          <div class="product-icon">{{ prod.icon }}</div>
          <div class="product-title">{{ prod.name }}</div>
          <div class="product-desc">{{ prod.desc }}</div>

          <div class="product-meta">
            <span class="boost-val">⚡ +{{ prod.energyRestored }}% Energy</span>
            <span class="price-val mono">{{ prod.price }} 🪙</span>
          </div>

          <button 
            class="buy-action-btn"
            :disabled="coins < prod.price || isPurchasing"
          >
            {{ coins < prod.price ? 'Not Enough Coins' : 'Dispense Item' }}
          </button>
        </div>
      </div>

      <!-- Alert Notification -->
      <div v-if="toastMessage" class="vending-toast glass-card pulse-glow">
        {{ toastMessage }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { soundManager } from '../audio/soundManager';

const props = defineProps({
  energy: { type: Number, default: 85 },
  coins: { type: Number, default: 500 },
  profileId: { type: String, default: 'prof_1' }
});

const emit = defineEmits(['close', 'energy-updated', 'coins-updated']);

const isPurchasing = ref(false);
const toastMessage = ref('');

const products = [
  { id: 'tea', name: 'Hot Chai Tea', price: 15, energyRestored: 20, icon: '🍵', desc: 'Light soothing caffeine kick' },
  { id: 'coffee', name: 'Bug & Brew Espresso', price: 30, energyRestored: 45, icon: '☕', desc: 'Double shot rich roasted beans' },
  { id: 'energy_drink', name: 'Cyber Surge Nitro', price: 50, energyRestored: 80, icon: '⚡', desc: 'Maximum adrenaline & coding focus' },
  { id: 'snacks', name: 'Protein Granola Bar', price: 20, energyRestored: 25, icon: '🍫', desc: 'Quick snack to beat brain fatigue' }
];

async function purchaseProduct(prod) {
  if (props.coins < prod.price || isPurchasing.value) return;

  isPurchasing.value = true;
  soundManager.playClick();

  try {
    const res = await fetch('/api/vending/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: props.profileId,
        productId: prod.id,
        currentCoins: props.coins
      })
    });
    const data = await res.json();

    if (data.status === 'success') {
      soundManager.playCoffeePickup();
      toastMessage.value = data.message;
      emit('coins-updated', data.remainingCoins);
      emit('energy-updated', Math.min(100, props.energy + data.energyAdded));

      setTimeout(() => { toastMessage.value = ''; }, 2500);
    } else {
      toastMessage.value = data.error || 'Transaction failed';
    }
  } catch (e) {
    // Local fallback
    soundManager.playCoffeePickup();
    emit('coins-updated', props.coins - prod.price);
    emit('energy-updated', Math.min(100, props.energy + prod.energyRestored));
    toastMessage.value = `Consumed ${prod.name}! Restored +${prod.energyRestored}% Energy.`;
    setTimeout(() => { toastMessage.value = ''; }, 2500);
  } finally {
    isPurchasing.value = false;
  }
}
</script>

<style scoped>
.vending-overlay {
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

.vending-modal {
  width: 100%;
  max-width: 760px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  position: relative;
}

.vending-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.vending-badge {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--primary);
  background: rgba(245, 158, 11, 0.15);
  padding: 3px 10px;
  border-radius: 999px;
  display: inline-block;
  margin-bottom: 6px;
}

.vending-header h2 {
  font-size: 1.6rem;
  font-weight: 900;
}

.vending-header p {
  color: var(--text-muted);
  font-size: 0.85rem;
  margin-top: 2px;
}

.close-btn {
  width: 38px;
  height: 38px;
  font-size: 1.1rem;
}

.player-energy-bar {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.energy-info {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}

.energy-state.good { color: #10b981; font-weight: 700; }
.energy-state.low { color: #ef4444; font-weight: 800; }

.energy-track {
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
}

.energy-fill {
  height: 100%;
  background: linear-gradient(90deg, #10b981, #06b6d4);
  transition: width 0.3s;
}

.energy-fill.fill-low {
  background: linear-gradient(90deg, #ef4444, #f97316);
}

.coins-available {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.coins-available strong {
  color: #fbbf24;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

@media (max-width: 720px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.product-card {
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}

.product-card.cant-afford {
  opacity: 0.6;
}

.product-icon {
  font-size: 2.5rem;
}

.product-title {
  font-size: 0.9rem;
  font-weight: 800;
}

.product-desc {
  font-size: 0.7rem;
  color: var(--text-muted);
  flex: 1;
}

.product-meta {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.boost-val {
  color: var(--secondary);
  font-weight: 800;
}

.price-val {
  color: #fbbf24;
  font-weight: 900;
}

.buy-action-btn {
  width: 100%;
  padding: 8px;
  border-radius: 8px;
  background: var(--primary);
  color: #000;
  font-family: var(--font-sans);
  font-weight: 800;
  font-size: 0.75rem;
  border: none;
  cursor: pointer;
}

.buy-action-btn:disabled {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-muted);
  cursor: not-allowed;
}

.vending-toast {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(16, 185, 129, 0.95);
  color: #000;
  font-weight: 800;
  padding: 8px 24px;
  border-radius: 999px;
  font-size: 0.85rem;
}
</style>
