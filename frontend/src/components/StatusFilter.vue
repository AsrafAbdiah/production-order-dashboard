<script setup>
import { computed } from 'vue';
import { formatNumber } from '../utils/format';

const props = defineProps({
  selected: { type: String, required: true },
  /** Orders per status, e.g. { Pending: 4 }. Empty until the first load. */
  counts: { type: Object, required: true },
});
defineEmits(['select']);

const STATUSES = ['Pending', 'In Progress', 'Completed'];

const options = computed(() => {
  const isKnown = Object.keys(props.counts).length > 0;
  const countOf = (status) => props.counts[status] ?? 0;
  const total = STATUSES.reduce((sum, status) => sum + countOf(status), 0);

  return [
    { value: '', label: 'All', count: isKnown ? total : null },
    ...STATUSES.map((status) => ({
      value: status,
      label: status,
      count: isKnown ? countOf(status) : null,
    })),
  ];
});
</script>

<template>
  <div class="filter" role="group" aria-label="Filter by status">
    <button
      v-for="{ value, label, count } in options"
      :key="label"
      type="button"
      :aria-pressed="selected === value"
      @click="$emit('select', value)"
    >
      <span>{{ label }}</span>
      <span v-if="count !== null" class="count">{{ formatNumber(count) }}</span>
    </button>
  </div>
</template>

<style scoped>
.filter {
  display: flex;
}

button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: var(--control-height);
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--control-line);
  background: var(--surface);
  white-space: nowrap;
  cursor: pointer;
}

button + button {
  border-left: 0;
}

button:hover {
  background: var(--chrome);
}

button[aria-pressed='true'] {
  border-color: var(--machine-green);
  background: var(--machine-green);
  color: #ffffff;
}

/* Keeps the whole outline visible above the neighbouring buttons. */
button:focus-visible {
  z-index: 1;
}

.count {
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}

/* On phones the count sits above its label, so all four filters fit on one line. */
@media (max-width: 34rem) {
  .filter {
    display: grid;
    flex: 1 1 100%;
    grid-template-columns: auto auto auto auto;
  }

  button {
    flex-direction: column-reverse;
    gap: 0;
    padding-inline: 0.25rem;
    font-size: 0.875rem;
  }
}
</style>
