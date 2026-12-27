import { beforeEach, expect, test } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useOrdersStore } from '../src/stores/orders';
import { fakeApi, makeOrder, makePage, reply } from './helpers/fakeApi';

beforeEach(() => setActivePinia(createPinia()));

test('ignores a slow answer that arrives after a newer one', async () => {
  const pending = [];
  fakeApi(() => new Promise((resolve) => pending.push(resolve)));
  const store = useOrdersStore();

  const first = store.load({ status: 'Pending' });
  const second = store.load({ status: 'Completed' });
  pending[1](reply(makePage([makeOrder({ productName: 'Newer' })])));
  pending[0](reply(makePage([makeOrder({ productName: 'Older' })])));
  await Promise.all([first, second]);

  expect(store.orders[0].productName).toBe('Newer');
  expect(store.isLoading).toBe(false);
});

test('steps back when the current page no longer exists', async () => {
  fakeApi(({ path }) =>
    path.includes('page=2')
      ? reply(makePage([], { page: 2, totalPages: 1 }))
      : reply(makePage([makeOrder()])),
  );
  const store = useOrdersStore();
  await store.load({ page: 2 });

  expect(store.meta.page).toBe(1);
  expect(store.orders).toHaveLength(1);
});
