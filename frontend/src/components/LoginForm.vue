<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useSlowHint } from '../utils/useSlowHint';
import FormField from './FormField.vue';

// The public account that the API adds along with its sample orders. Builds that
// do not offer the demo login leave it out completely.
const DEMO_ACCOUNT =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_LOGIN === 'true'
    ? { username: 'manager', password: 'demo-manager-2026' }
    : null;

const auth = useAuthStore();
const credentials = reactive({ username: '', password: '' });
const error = ref('');
const isSubmitting = ref(false);
const isSlow = useSlowHint(isSubmitting);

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

function logInToDemo() {
  Object.assign(credentials, DEMO_ACCOUNT);
  submit();
}
</script>

<template>
  <main>
    <div class="panel">
      <div>
        <h1>Production orders</h1>
        <p class="intro">Log in to see what is due, start work and complete orders.</p>
      </div>
      <p v-if="auth.notice" class="session-notice" role="status">{{ auth.notice }}</p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <form @submit.prevent="submit">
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

      <p v-if="isSlow" role="status">
        Still trying. The server may be starting up, which can take a minute.
      </p>
      <div v-if="DEMO_ACCOUNT" class="demo">
        <p>Just looking around? The demo account has sample orders.</p>
        <button class="button" type="button" :aria-disabled="isSubmitting" @click="logInToDemo">
          Log in with the demo account
        </button>
      </div>
    </div>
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

.panel,
form,
.demo {
  display: grid;
  gap: 1.25rem;
}

.panel {
  width: min(100%, 24rem);
  padding: 2rem;
  border-top: 8px solid var(--machine-green);
  border-radius: var(--radius);
  background: var(--surface);
}

.intro {
  margin-top: 0.25rem;
  color: var(--muted);
}

.session-notice {
  font-weight: 600;
}

.demo {
  gap: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line);
  color: var(--muted);
}

.demo .button {
  color: var(--ink);
}
</style>
