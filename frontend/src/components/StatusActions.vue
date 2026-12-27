<script setup>
import { formatOrderId } from '../utils/format';

defineProps({
  order: { type: Object, required: true },
  isUpdating: { type: Boolean, default: false },
});
defineEmits(['change']);

/** Button text for moving to each status. The API decides which moves are allowed. */
const ACTION_LABELS = {
  Pending: 'Move to Pending',
  'In Progress': 'Start',
  Completed: 'Complete',
};
</script>

<template>
  <div class="actions">
    <button
      v-for="status in order.nextStatuses"
      :key="status"
      class="button"
      type="button"
      :aria-disabled="isUpdating"
      @click="$emit('change', status)"
    >
      {{ ACTION_LABELS[status] ?? status }}
      <span class="visually-hidden">{{ formatOrderId(order.id) }}, {{ order.productName }}</span>
    </button>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
}

.button {
  padding-inline: 0.75rem;
  white-space: nowrap;
}
</style>
