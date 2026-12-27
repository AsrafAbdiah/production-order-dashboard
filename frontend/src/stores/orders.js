import { ref } from 'vue';
import { defineStore } from 'pinia';
import * as ordersApi from '../api/orders';
import { useAuthStore } from './auth';

const PAGE_SIZE = 10;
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

  async function create(input) {
    const order = await withLogin((token) => ordersApi.createOrder(input, token));
    await load();
    return order;
  }

  /** Reloads even after a failure, since a conflict means the list is out of date. */
  async function updateStatus(id, status) {
    try {
      return await withLogin((token) => ordersApi.updateOrderStatus(id, status, token));
    } finally {
      if (auth.isLoggedIn) await load();
    }
  }

  /** Clears everything, so the next person to log in never sees old data. */
  function reset() {
    latestLoad += 1;
    orders.value = [];
    meta.value = emptyMeta();
    statusFilter.value = '';
    search.value = '';
    isLoading.value = false;
    loadError.value = '';
  }

  return {
    orders,
    meta,
    statusFilter,
    search,
    isLoading,
    loadError,
    load,
    create,
    updateStatus,
    reset,
  };
});
