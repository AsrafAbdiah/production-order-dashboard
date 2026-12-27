import { onScopeDispose, ref, watch } from 'vue';

const SLOW_AFTER_MS = 4000;

/** Turns true when a wait drags on, as it does while a sleeping demo server starts up. */
export function useSlowHint(isWaiting) {
  const isSlow = ref(false);
  let timer;

  watch(
    isWaiting,
    (waiting) => {
      clearTimeout(timer);
      isSlow.value = false;
      if (waiting) timer = setTimeout(() => (isSlow.value = true), SLOW_AFTER_MS);
    },
    { immediate: true },
  );
  onScopeDispose(() => clearTimeout(timer));

  return isSlow;
}
