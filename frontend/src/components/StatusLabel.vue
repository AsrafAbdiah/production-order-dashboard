<script setup>
defineProps({ status: { type: String, required: true } });

/** The shape differs as well as the colour, so status never depends on colour alone. */
const MARKER_CLASSES = {
  Pending: 'pending',
  'In Progress': 'in-progress',
  Completed: 'completed',
};
</script>

<template>
  <span class="status">
    <span class="marker" :class="MARKER_CLASSES[status]" aria-hidden="true"></span>
    {{ status }}
  </span>
</template>

<style scoped>
.status {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  white-space: nowrap;
}

.marker {
  width: 0.75rem;
  height: 0.75rem;
  border: 2px solid var(--muted);
  border-radius: 50%;
}

.in-progress {
  border-color: #1f5fa8;
  background: linear-gradient(90deg, #1f5fa8 50%, transparent 50%);
}

.completed {
  border-color: var(--machine-green);
  background: var(--machine-green);
}
</style>
