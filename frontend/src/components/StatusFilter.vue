<script setup>
defineProps({ selected: { type: String, required: true } });
defineEmits(['select']);

const OPTIONS = [
  { value: '', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
];
</script>

<template>
  <div class="filter" role="group" aria-label="Filter by status">
    <button
      v-for="{ value, label } in OPTIONS"
      :key="label"
      type="button"
      :aria-pressed="selected === value"
      @click="$emit('select', value)"
    >
      {{ label }}
    </button>
  </div>
</template>

<style scoped>
.filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

button {
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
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

@media (max-width: 30rem) {
  .filter {
    gap: 0;
  }

  button {
    padding-inline: 0.5rem;
  }
}
</style>
