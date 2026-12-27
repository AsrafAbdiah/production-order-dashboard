<script setup>
defineProps({ status: { type: String, required: true } });

/** The marker's shape differs too, so status never depends on colour alone. */
const STATUS_CLASSES = {
  Pending: 'pending',
  'In Progress': 'in-progress',
  Completed: 'completed',
};
</script>

<template>
  <span class="status" :class="STATUS_CLASSES[status]">
    <span class="marker" aria-hidden="true"></span>
    {{ status }}
  </span>
</template>

<style scoped>
.status {
  --status-colour: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.0625rem 0.5rem 0.0625rem 0.375rem;
  border-radius: var(--radius);
  background: #e9eeec;
  white-space: nowrap;
}

.marker {
  width: 0.625rem;
  height: 0.625rem;
  border: 2px solid var(--status-colour);
  border-radius: 50%;
}

.in-progress {
  --status-colour: var(--running-blue);
  background: #e1ecf8;
  color: var(--running-blue);
}

.in-progress .marker {
  background: linear-gradient(90deg, var(--status-colour) 50%, transparent 50%);
}

.completed {
  --status-colour: var(--machine-green);
  background: #dcece6;
  color: var(--machine-green-deep);
}

.completed .marker {
  background: var(--status-colour);
}
</style>
