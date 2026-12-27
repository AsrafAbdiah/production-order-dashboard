<script setup>
import { computed } from 'vue';
import { formatNumber } from '../utils/format';

const props = defineProps({
  /** Totals for open orders, or null until they have loaded. */
  summary: { type: Object, default: null },
});

const items = computed(() => [
  { label: 'Open orders', value: props.summary?.openOrders },
  { label: 'Late', value: props.summary?.lateOrders, isAlarm: props.summary?.lateOrders > 0 },
  { label: 'Due in 7 days', value: props.summary?.dueSoonOrders },
  { label: 'Open units', value: props.summary?.openUnits },
]);
</script>

<template>
  <dl aria-label="Open work">
    <div v-for="{ label, value, isAlarm } in items" :key="label" :class="{ alarm: isAlarm }">
      <dt>{{ label }}</dt>
      <dd>{{ value === undefined ? '–' : formatNumber(value) }}</dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  display: flex;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

div {
  display: flex;
  flex: 1;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
}

div + div {
  border-left: 1px solid var(--line);
}

dt {
  color: var(--muted);
}

dd {
  font-size: 1.125rem;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}

.alarm {
  background: var(--alarm-tint);
}

.alarm dt,
.alarm dd {
  color: var(--alarm);
}

@media (max-width: 46rem) {
  dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  div {
    gap: 0.25rem;
    padding-inline: 0.625rem;
    font-size: 0.875rem;
  }

  dd {
    font-size: 1rem;
  }

  div:nth-child(odd) {
    border-left: 0;
  }

  div:nth-child(n + 3) {
    border-top: 1px solid var(--line);
  }
}
</style>
