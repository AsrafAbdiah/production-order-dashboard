<script setup>
import { computed, useId } from 'vue';

defineOptions({ inheritAttrs: false });
defineProps({
  label: { type: String, required: true },
  error: { type: String, default: '' },
});
const value = defineModel({ type: [String, Number], default: '' });

const id = useId();
const errorId = computed(() => `${id}-error`);
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="value"
      v-bind="$attrs"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? errorId : undefined"
    />
    <p v-if="error" :id="errorId" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: 0.25rem;
}

label {
  font-weight: 600;
}

input {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--control-line);
  border-radius: var(--radius);
  background: var(--surface);
}

input[aria-invalid='true'] {
  border-color: var(--alarm);
  box-shadow: inset 0 0 0 1px var(--alarm);
}

.error {
  color: var(--alarm);
  font-size: 0.9375rem;
}
</style>
