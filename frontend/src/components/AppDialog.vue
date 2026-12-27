<script setup>
import { useId, useTemplateRef, watch } from 'vue';

/** A native modal dialog, so the browser handles focus, Escape and the backdrop. */
const props = defineProps({
  open: { type: Boolean, required: true },
  title: { type: String, required: true },
});
defineEmits(['close']);

const dialog = useTemplateRef('dialog');
const titleId = useId();

watch(
  () => props.open,
  (open) => (open ? dialog.value.showModal() : dialog.value.close()),
  { flush: 'post' },
);
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="titleId" @close="$emit('close')">
    <div v-if="open" class="content">
      <h2 :id="titleId">{{ title }}</h2>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(100% - 2rem, 26rem);
  padding: 0;
  border: 0;
  border-top: 8px solid var(--machine-green);
  border-radius: var(--radius);
  color: inherit;
}

dialog::backdrop {
  background: rgb(18 40 36 / 55%);
}

.content {
  display: grid;
  gap: 1.25rem;
  padding: 1.5rem;
}
</style>
