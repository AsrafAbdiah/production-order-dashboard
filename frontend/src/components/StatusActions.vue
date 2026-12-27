<script setup>
import { formatOrderId } from '../utils/format';

defineProps({
  order: { type: Object, required: true },
  isUpdating: { type: Boolean, default: false },
});
defineEmits(['change']);

/**
 * Button text for moving to each status. The API decides which moves are allowed.
 * Moving an order forward is the usual next step, so going back looks quieter.
 */
const ACTIONS = {
  Pending: { label: 'Move to Pending', isQuiet: true },
  'In Progress': { label: 'Start' },
  Completed: { label: 'Complete' },
};
</script>

<template>
  <div class="actions">
    <button
      v-for="status in order.nextStatuses"
      :key="status"
      class="button"
      :class="{ quiet: ACTIONS[status]?.isQuiet }"
      type="button"
      :aria-disabled="isUpdating"
      @click="$emit('change', status)"
    >
      {{ ACTIONS[status]?.label ?? status }}
      <span class="visually-hidden">{{ formatOrderId(order.id) }}, {{ order.productName }}</span>
    </button>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.25rem;
}

.button {
  min-width: 5.5rem;
  min-height: var(--row-control-height);
  padding: 0 0.625rem;
  border-color: var(--machine-green);
  color: var(--machine-green);
}

.button:hover {
  background: var(--machine-green);
  color: #ffffff;
}

.quiet {
  border-color: transparent;
  background: none;
  color: var(--muted);
  font-weight: 500;
}

.quiet:hover {
  border-color: var(--control-line);
  background: var(--surface);
  color: var(--ink);
}

/* On phones the buttons share the width of the card. */
@media (max-width: 40rem) {
  .button {
    flex: 1;
  }

  .quiet {
    border-color: var(--control-line);
  }
}
</style>
