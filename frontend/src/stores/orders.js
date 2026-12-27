import { ref } from 'vue';
import { defineStore } from 'pinia';
import * as ordersApi from '../api/orders';
import { useAuthStore } from './auth';

const PAGE_SIZE = 25;
const emptyMeta = () => ({
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
  statusCounts: {},
});

export const useOrdersStore = defineStore('orders', () => {
  const auth = useAuthStore();

  const orders = ref([]);
  const meta = ref(emptyMeta());
  const summary = ref(null);
  const statusFilter = ref('');
  const search = ref('');
  const isLoading = ref(false);
  const loadError = ref('');
  let latestLoad = 0;

  /** Runs an API call with the login token, and ends the session if it is rejected. */
  async function withLogin(call) {
    try {
      return await call(auth.token);
    } catch (error) {
      if (error.status === 401) auth.logout('Your session has ended. Log in to continue.');
      throw error;
    }
  }

  /** Loads the list. Anything not given stays as it is now. */
  async function load(changes = {}) {
    latestLoad += 1;
    const thisLoad = latestLoad;
    const page = changes.page ?? meta.value.page;
    statusFilter.value = changes.status ?? statusFilter.value;
    search.value = changes.search ?? search.value;
    isLoading.value = true;

    try {
      const result = await withLogin((token) =>
        ordersApi.fetchOrders(
          { page, limit: PAGE_SIZE, status: statusFilter.value, search: search.value },
          token,
        ),
      );
      // A newer request is under way, so this answer is out of date.
      if (thisLoad !== latestLoad) return;

      const { totalPages } = result.meta;
      if (totalPages > 0 && page > totalPages) {
        // The last order on this page has moved elsewhere, so step back.
        await load({ page: totalPages });
        return;
      }
      orders.value = result.data;
      meta.value = result.meta;
      loadError.value = '';
    } catch (error) {
      if (thisLoad === latestLoad) loadError.value = error.message;
    } finally {
      if (thisLoad === latestLoad) isLoading.value = false;
    }
  }

  /** The totals are extra information, so a failure leaves the old ones in place. */
  async function loadSummary() {
    try {
      const result = await withLogin(ordersApi.fetchSummary);
      if (auth.isLoggedIn) summary.value = result;
    } catch {
      // The list reports connection problems, so there is no need to say it twice.
    }
  }

  const refresh = () => Promise.all([load(), loadSummary()]);

  async function create(input) {
    const order = await withLogin((token) => ordersApi.createOrder(input, token));
    await refresh();
    return order;
  }

  /** Reloads even after a failure, since a conflict means the list is out of date. */
  async function updateStatus(id, status) {
    try {
      return await withLogin((token) => ordersApi.updateOrderStatus(id, status, token));
    } finally {
      if (auth.isLoggedIn) await refresh();
    }
  }

  /** Clears everything, so the next person to log in never sees old data. */
  function reset() {
    latestLoad += 1;
    orders.value = [];
    meta.value = emptyMeta();
    summary.value = null;
    statusFilter.value = '';
    search.value = '';
    isLoading.value = false;
    loadError.value = '';
  }

  return {
    orders,
    meta,
    summary,
    statusFilter,
    search,
    isLoading,
    loadError,
    load,
    refresh,
    create,
    updateStatus,
    reset,
  };
});
