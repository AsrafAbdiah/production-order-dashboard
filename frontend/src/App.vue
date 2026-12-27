<script setup>
import { useAuthStore } from './stores/auth';
import LoginForm from './components/LoginForm.vue';
import OrderDashboard from './components/OrderDashboard.vue';

const auth = useAuthStore();
</script>

<template>
  <OrderDashboard v-if="auth.isLoggedIn" />
  <LoginForm v-else />
</template>
