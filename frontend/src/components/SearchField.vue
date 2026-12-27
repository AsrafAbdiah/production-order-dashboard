<script setup>
import { onUnmounted, ref, useId, watch } from 'vue';

const props = defineProps({ search: { type: String, required: true } });
const emit = defineEmits(['search']);

const TYPING_PAUSE_MS = 300;
const id = useId();
const text = ref(props.search);
let timer;

watch(
  () => props.search,
  (search) => {
    text.value = search;
  },
);

/** Waits for a pause in typing, so each letter does not send its own request. */
function onInput() {
  clearTimeout(timer);
  timer = setTimeout(submit, TYPING_PAUSE_MS);
}

function submit() {
  clearTimeout(timer);
  if (text.value.trim() !== props.search) emit('search', text.value.trim());
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <form role="search" @submit.prevent="submit">
    <label class="visually-hidden" :for="id">Search by product or order ID</label>
    <input
      :id="id"
      v-model="text"
      type="search"
      name="search"
      placeholder="Search by product or order ID"
      maxlength="120"
      autocomplete="off"
      @input="onInput"
    />
  </form>
</template>

<style scoped>
form {
  flex: 1 1 16rem;
  max-width: 26rem;
}

input {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--control-line);
  border-radius: var(--radius);
  background: var(--surface);
}

input::placeholder {
  color: var(--muted);
  opacity: 1;
}
</style>
