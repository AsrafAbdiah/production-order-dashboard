<script setup>
import { computed } from 'vue';

/** Drawn like the load meter on a CNC machine: green, then amber, then red segments. */
const props = defineProps({ score: { type: Number, default: null } });

const SEGMENTS = 10;
const filledSegments = computed(() => Math.round((props.score ?? 0) / SEGMENTS));

function zoneOf(segment) {
  if (segment > 8) return 'high';
  return segment > 6 ? 'medium' : 'low';
}
</script>

<template>
  <span v-if="score === null" class="none">
    <span aria-hidden="true">–</span><span class="visually-hidden">Not scored</span>
  </span>
  <span v-else class="meter">
    <span class="score">{{ score }}</span>
    <span class="segments" aria-hidden="true">
      <span
        v-for="segment in SEGMENTS"
        :key="segment"
        :class="segment <= filledSegments ? zoneOf(segment) : 'empty'"
      ></span>
    </span>
  </span>
</template>

<style scoped>
.meter {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
}

.score {
  min-width: 3ch;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.segments {
  display: inline-flex;
  gap: 2px;
}

.segments span {
  width: 0.4375rem;
  height: 1.125rem;
}

.low {
  background: var(--machine-green);
}

.medium {
  background: var(--amber);
}

.high {
  background: var(--alarm);
}

.empty {
  background: var(--line);
}

.none {
  color: var(--muted);
}

/* Scores only need to line up in a column when the orders are shown as a table. */
@media (max-width: 70rem) {
  .score {
    min-width: 0;
  }
}
</style>
