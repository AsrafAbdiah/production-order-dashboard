<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { storeToRefs } from 'pinia';
import { useAuthStore } from '../stores/auth';
import { useOrdersStore } from '../stores/orders';
import { formatDate, formatOrderId } from '../utils/format';
import AppDialog from './AppDialog.vue';
import OrderForm from './OrderForm.vue';
import OrderTable from './OrderTable.vue';
import PaginationNav from './PaginationNav.vue';
import StatusFilter from './StatusFilter.vue';

const auth = useAuthStore();
const ordersStore = useOrdersStore();
const { orders, meta, statusFilter, isLoading, loadError } = storeToRefs(ordersStore);

const heading = useTemplateRef('heading');
const isFormOpen = ref(false);
const orderToComplete = ref(null);
const updatingId = ref(null);
const message = ref('');
const actionError = ref('');

const orderCount = computed(() => `${meta.value.total} ${meta.value.total === 1 ? 'order' : 'orders'}`);

ordersStore.load();
onMounted(() => heading.value.focus());
onUnmounted(ordersStore.reset);

function clearMessages() {
  message.value = '';
  actionError.value = '';
}

function show(options) {
  clearMessages();
  ordersStore.load(options);
}

function onCreated(order) {
  isFormOpen.value = false;
  clearMessages();
  message.value = `${formatOrderId(order.id)} created, due ${formatDate(order.dueDate)}.`;
}

function requestStatusChange(order, status) {
  if (updatingId.value !== null) return;
  // Completed is final, so it needs a second step.
  if (status === 'Completed') orderToComplete.value = order;
  else changeStatus(order, status);
}

function confirmCompletion() {
  const order = orderToComplete.value;
  orderToComplete.value = null;
  changeStatus(order, 'Completed');
}

async function changeStatus(order, status) {
  clearMessages();
  updatingId.value = order.id;
  try {
    await ordersStore.updateStatus(order.id, status);
    message.value = `${formatOrderId(order.id)} is now ${status}.`;
  } catch (error) {
    actionError.value = error.message;
  } finally {
    updatingId.value = null;
  }
  await keepFocusNear(order);
}

/** The button that was pressed is gone, so move focus to its row, or to the heading. */
async function keepFocusNear(order) {
  await nextTick();
  (document.getElementById(`order-${order.id}`) ?? heading.value)?.focus();
}
</script>

<template>
  <header>
    <h1 ref="heading" tabindex="-1">Production orders</h1>
    <div class="account">
      <span>{{ auth.username }}</span>
      <button type="button" @click="auth.logout()">Log out</button>
    </div>
  </header>

  <main>
    <div class="toolbar">
      <StatusFilter :selected="statusFilter" @select="show({ page: 1, status: $event })" />
      <button class="button button--primary" type="button" @click="isFormOpen = true">
        New order
      </button>
    </div>

    <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>
    <div v-if="loadError" class="alert load-error" role="alert">
      <p>{{ loadError }}</p>
      <button class="button" type="button" @click="show()">Try again</button>
    </div>
    <p class="message" role="status">{{ message }}</p>

    <OrderTable
      v-if="orders.length"
      :orders="orders"
      :updating-id="updatingId"
      :aria-busy="isLoading"
      @change-status="requestStatusChange"
    />
    <p v-else-if="isLoading" class="placeholder">Loading orders…</p>
    <p v-else-if="!loadError && statusFilter" class="placeholder">
      No orders are {{ statusFilter }}. Choose another status to see more.
    </p>
    <p v-else-if="!loadError" class="placeholder">
      There are no production orders yet. Create the first one with New order.
    </p>

    <footer v-if="orders.length">
      <p>
        {{ orderCount }}. Priority runs from 0 to 100 and rises with closer due dates and larger
        quantities.
      </p>
      <PaginationNav
        v-if="meta.totalPages > 1"
        :page="meta.page"
        :total-pages="meta.totalPages"
        @go="show({ page: $event })"
      />
    </footer>
  </main>

  <AppDialog :open="isFormOpen" title="New order" @close="isFormOpen = false">
    <OrderForm @created="onCreated" @cancel="isFormOpen = false" />
  </AppDialog>

  <AppDialog
    :open="orderToComplete !== null"
    title="Complete this order?"
    @close="orderToComplete = null"
  >
    <p>
      {{ formatOrderId(orderToComplete.id) }}, {{ orderToComplete.productName }}, cannot be reopened
      once it is completed.
    </p>
    <div class="confirm-actions">
      <button class="button" type="button" @click="orderToComplete = null">Cancel</button>
      <button class="button button--primary" type="button" @click="confirmCompletion">
        Complete order
      </button>
    </div>
  </AppDialog>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
  padding: 1rem var(--gutter);
  background: var(--machine-green);
  color: #ffffff;
}

/* The heading takes focus after login so screen readers announce the page. It is not a control. */
h1:focus {
  outline: none;
}

.account {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.account button {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border: 1px solid rgb(255 255 255 / 70%);
  border-radius: var(--radius);
  background: none;
  font-weight: 600;
  cursor: pointer;
}

.account button:hover {
  background: var(--machine-green-deep);
}

.account button:focus-visible {
  outline-color: #ffffff;
}

main {
  display: grid;
  gap: 0.75rem;
  max-width: 84rem;
  margin-inline: auto;
  padding: 1.25rem var(--gutter) 3rem;
}

.toolbar,
footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
}

.message {
  min-height: 1.5rem;
  font-weight: 600;
}

.load-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.placeholder {
  padding: 3rem 1.5rem;
  background: var(--surface);
}

footer p {
  max-width: 60ch;
  color: var(--muted);
  font-size: 0.9375rem;
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}
</style>
