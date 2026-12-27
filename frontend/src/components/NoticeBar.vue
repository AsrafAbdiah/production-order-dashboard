<script setup>
import { onUnmounted, watch } from 'vue';

/**
 * Messages stay in view wherever the page is scrolled. Success messages leave by
 * themselves, because the list shows the result too. Errors wait to be dismissed.
 */
const props = defineProps({
  success: { type: String, default: '' },
  error: { type: String, default: '' },
});
const emit = defineEmits(['dismiss']);

const SUCCESS_VISIBLE_MS = 6000;
let timer;

watch(
  () => props.success,
  (message) => {
    clearTimeout(timer);
    if (message) timer = setTimeout(() => emit('dismiss'), SUCCESS_VISIBLE_MS);
  },
);
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <div class="notices">
    <!-- Always present, so screen readers notice when its text changes. -->
    <p role="status" :class="{ notice: success }">{{ success }}</p>
    <div v-if="error" class="notice error" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="$emit('dismiss')">Dismiss</button>
    </div>
  </div>
</template>

<style scoped>
.notices {
  position: fixed;
  inset: auto 1rem 1rem;
  z-index: 1;
  display: grid;
  justify-items: center;
  pointer-events: none;
}

.notice {
  max-width: 36rem;
  padding: 0.625rem 1rem;
  border-radius: var(--radius);
  background: var(--ink);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 4px 16px rgb(18 40 36 / 30%);
  pointer-events: auto;
}

.error {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: var(--alarm);
}

button {
  min-height: var(--control-height);
  padding: 0.25rem 0.75rem;
  border: 1px solid rgb(255 255 255 / 80%);
  border-radius: var(--radius);
  background: none;
  font-weight: 600;
  cursor: pointer;
}

button:focus-visible {
  outline-color: #ffffff;
}
</style>
