<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { storeToRefs } from 'pinia';
import { useAuthStore } from '../stores/auth';
import { useOrdersStore } from '../stores/orders';
import { formatDate, formatNumber, formatOrderId } from '../utils/format';
import { useSlowHint } from '../utils/useSlowHint';
import AppDialog from './AppDialog.vue';
import NoticeBar from './NoticeBar.vue';
import OrderForm from './OrderForm.vue';
import OrderTable from './OrderTable.vue';
import PaginationNav from './PaginationNav.vue';
import SearchField from './SearchField.vue';
import StatusFilter from './StatusFilter.vue';
import SummaryStrip from './SummaryStrip.vue';

const auth = useAuthStore();
const ordersStore = useOrdersStore();
const { orders, meta, statusFilter, search, isLoading, loadError } = storeToRefs(ordersStore);

const heading = useTemplateRef('heading');
const isFormOpen = ref(false);
const orderToComplete = ref(null);
const updatingId = ref(null);
const changedId = ref(null);
const successMessage = ref('');
const actionError = ref('');
const isSlow = useSlowHint(isLoading);

/** Says what the list shows, e.g. "4 orders" or "Showing 26 to 42 of 42 orders". */
const rangeText = computed(() => {
  const { page, limit, total, totalPages } = meta.value;
  if (!orders.value.length) return '';
  const all = `${formatNumber(total)} ${total === 1 ? 'order' : 'orders'}`;
  if (totalPages === 1) return all;
  const first = (page - 1) * limit + 1;
  const last = first + orders.value.length - 1;
  return `Showing ${formatNumber(first)} to ${formatNumber(last)} of ${all}`;
});

const emptyMessage = computed(() => {
  const kind = statusFilter.value ? `${statusFilter.value} orders` : 'orders';
  if (search.value) return `No ${kind} match “${search.value}”.`;
  if (statusFilter.value) return `There are no ${kind} right now.`;
  return 'There are no production orders yet. Create the first one with New order.';
});

ordersStore.refresh();
onMounted(() => heading.value.focus());
onUnmounted(ordersStore.reset);

function clearNotices() {
  successMessage.value = '';
  actionError.value = '';
}

function show(options) {
  clearNotices();
  return ordersStore.load(options);
}

/** Starts reading the new page from the top, instead of leaving the user at its end. */
async function goToPage(page) {
  await show({ page });
  heading.value?.focus();
}

function announceChange(order, message) {
  changedId.value = order.id;
  successMessage.value = message;
}

function onCreated(order) {
  isFormOpen.value = false;
  clearNotices();
  announceChange(order, `${formatOrderId(order.id)} created, due ${formatDate(order.dueDate)}.`);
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
  const position = orders.value.findIndex(({ id }) => id === order.id);
  clearNotices();
  updatingId.value = order.id;
  try {
    await ordersStore.updateStatus(order.id, status);
    announceChange(order, `${formatOrderId(order.id)} is now ${status}.`);
  } catch (error) {
    actionError.value = error.message;
  } finally {
    updatingId.value = null;
  }
  await focusRowAt(position);
}

/**
 * The pressed button is gone, and the order may have moved down the list or out of it.
 * Focus the row now in that place, so keyboard users can carry on from where they were.
 */
async function focusRowAt(position) {
  await nextTick();
  const order = orders.value[Math.min(position, orders.value.length - 1)];
  const row = order && document.getElementById(`order-${order.id}`);
  (row ?? heading.value)?.focus();
}
</script>

<template>
  <header>
    <h1 ref="heading" tabindex="-1">Production orders</h1>
    <p class="account">Logged in as {{ auth.username }}</p>
    <button type="button" @click="auth.logout()">Log out</button>
  </header>

  <main>
    <SummaryStrip :summary="ordersStore.summary" />

    <div class="toolbar">
      <StatusFilter
        :selected="statusFilter"
        :counts="meta.statusCounts"
        @select="show({ page: 1, status: $event })"
      />
      <SearchField :search="search" @search="show({ page: 1, search: $event })" />
      <button class="button button--primary" type="button" @click="isFormOpen = true">
        New order
      </button>
    </div>

    <div v-if="loadError" class="alert load-error" role="alert">
      <p>{{ loadError }}</p>
      <button class="button" type="button" @click="show()">Try again</button>
    </div>

    <OrderTable
      v-if="orders.length"
      :orders="orders"
      :updating-id="updatingId"
      :changed-id="changedId"
      :aria-busy="isLoading"
      @change-status="requestStatusChange"
    />
    <div v-else-if="isLoading" class="placeholder">
      <p>Loading orders…</p>
      <p v-if="isSlow">The server may be starting up, which can take a minute.</p>
    </div>
    <div v-else-if="!loadError" class="placeholder">
      <p>{{ emptyMessage }}</p>
      <button
        v-if="search || statusFilter"
        class="button"
        type="button"
        @click="show({ page: 1, status: '', search: '' })"
      >
        Show all orders
      </button>
    </div>

    <footer>
      <p class="summary" aria-live="polite">{{ rangeText }}</p>
      <p v-if="orders.length" class="help">
        Priority runs from 0 to 100. It rises as the due date gets closer and with larger
        quantities. Late orders always get 100.
      </p>
      <PaginationNav
        v-if="meta.totalPages > 1"
        :page="meta.page"
        :total-pages="meta.totalPages"
        @go="goToPage"
      />
    </footer>
  </main>

  <NoticeBar :success="successMessage" :error="actionError" @dismiss="clearNotices" />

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
    <div class="window-actions">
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
  align-items: center;
  gap: 1rem;
  min-height: 2.75rem;
  padding-left: var(--gutter);
  background: var(--machine-green-deep);
  color: #ffffff;
}

h1 {
  margin-right: auto;
}

/* The heading takes focus so screen readers announce the page. It is not a control. */
h1:focus {
  outline: none;
}

header button {
  align-self: stretch;
  padding: 0 var(--gutter);
  border: 0;
  border-left: 1px solid rgb(255 255 255 / 30%);
  background: none;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

header button:hover {
  background: var(--machine-green);
}

header button:focus-visible {
  outline-color: #ffffff;
  outline-offset: -4px;
}

main {
  display: grid;
  gap: 0.625rem;
  padding: 0.625rem var(--gutter) 4.5rem;
}

.toolbar,
footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

.toolbar .button {
  margin-left: auto;
}

footer nav {
  margin-left: auto;
}

@media (max-width: 34rem) {
  .toolbar .button {
    flex: 1 1 100%;
  }

  .account {
    display: none;
  }
}

.load-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.placeholder {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: 2rem 1rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

.summary {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.help {
  color: var(--muted);
}
</style>
