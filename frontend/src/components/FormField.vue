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
  grid-template-columns: 7.5rem 1fr;
  align-items: center;
  gap: 0.25rem 0.75rem;
}

label {
  font-weight: 600;
}

input[aria-invalid='true'] {
  border-color: var(--alarm);
  box-shadow: inset 0 0 0 1px var(--alarm);
}

.error {
  grid-column: 2;
  color: var(--alarm);
}

@media (max-width: 30rem) {
  .field {
    grid-template-columns: 1fr;
  }

  .error {
    grid-column: 1;
  }
}
</style>
