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
  <dialog ref="dialog" class="window" :aria-labelledby="titleId" @close="$emit('close')">
    <template v-if="open">
      <div class="window-bar">
        <h2 :id="titleId">{{ title }}</h2>
      </div>
      <div class="window-body">
        <slot />
      </div>
    </template>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(100% - 1.5rem, 30rem);
  padding: 0;
  color: inherit;
}

dialog::backdrop {
  background: rgb(18 40 36 / 45%);
}
</style>
