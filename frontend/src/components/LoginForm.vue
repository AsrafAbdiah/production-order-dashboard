<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import FormField from './FormField.vue';

const auth = useAuthStore();
const credentials = reactive({ username: '', password: '' });
const error = ref('');
const isSubmitting = ref(false);

async function submit() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  error.value = '';
  try {
    await auth.login({ ...credentials });
  } catch (failure) {
    error.value = failure.message;
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form @submit.prevent="submit">
      <h1>Production orders</h1>
      <p v-if="auth.notice" role="status">{{ auth.notice }}</p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <FormField
        v-model="credentials.username"
        label="Username"
        name="username"
        autocomplete="username"
        autocapitalize="none"
        maxlength="60"
        required
      />
      <FormField
        v-model="credentials.password"
        label="Password"
        name="password"
        type="password"
        autocomplete="current-password"
        maxlength="72"
        required
      />
      <button class="button button--primary" type="submit" :aria-disabled="isSubmitting">
        {{ isSubmitting ? 'Logging in…' : 'Log in' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
main {
  display: grid;
  min-height: 100vh;
  min-height: 100dvh;
  place-items: center;
  padding: var(--gutter);
}

form {
  display: grid;
  gap: 1.25rem;
  width: min(100%, 24rem);
  padding: 2rem;
  border-top: 8px solid var(--machine-green);
  border-radius: var(--radius);
  background: var(--surface);
}
</style>
