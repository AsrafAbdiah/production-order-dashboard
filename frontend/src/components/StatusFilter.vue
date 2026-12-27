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
  gap: 0.25rem;
}

button {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  cursor: pointer;
}

button:hover {
  border-bottom-color: var(--control-line);
}

button[aria-pressed='true'] {
  border-bottom-color: var(--machine-green);
  font-weight: 680;
}

.count {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

button[aria-pressed='true'] .count {
  color: var(--machine-green);
}

/* On phones the count sits above its label, so all four filters fit on one line. */
@media (max-width: 34rem) {
  .filter {
    display: grid;
    grid-template-columns: repeat(4, auto);
    gap: 0;
  }

  button {
    flex-direction: column-reverse;
    align-items: center;
    justify-content: flex-start;
    gap: 0;
    padding-inline: 0.25rem;
    font-size: 0.9375rem;
  }

  .count {
    font-size: 1.125rem;
    font-weight: 680;
  }
}
</style>
