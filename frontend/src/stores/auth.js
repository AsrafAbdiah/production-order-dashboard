import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import * as authApi from '../api/auth';

const STORAGE_KEY = 'production-orders.session';

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * Holds the login. sessionStorage survives a refresh and is cleared with the tab.
 * Scripts on the page can read it, so an httpOnly cookie would be the next step
 * for a real product.
 */
export const useAuthStore = defineStore('auth', () => {
  const session = ref(readSession());
  const notice = ref('');

  const token = computed(() => session.value?.token);
  const username = computed(() => session.value?.user.username);
  const isLoggedIn = computed(() => Boolean(token.value));

  async function login(credentials) {
    session.value = await authApi.login(credentials);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session.value));
    notice.value = '';
  }

  /** Ends the session. The notice tells the user why, if they did not ask for it. */
  function logout(reason = '') {
    session.value = null;
    sessionStorage.removeItem(STORAGE_KEY);
    notice.value = reason;
  }

  return { token, username, isLoggedIn, notice, login, logout };
});
