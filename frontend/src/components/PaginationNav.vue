<script setup>
defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
});
defineEmits(['go']);
</script>

<template>
  <nav aria-label="Pages of orders">
    <button class="button" type="button" :disabled="page <= 1" @click="$emit('go', page - 1)">
      Previous
    </button>
    <span>Page {{ page }} of {{ totalPages }}</span>
    <button
      class="button"
      type="button"
      :disabled="page >= totalPages"
      @click="$emit('go', page + 1)"
    >
      Next
    </button>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
