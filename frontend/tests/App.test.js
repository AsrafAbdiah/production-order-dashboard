import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import App from '../src/App.vue';
import { fakeApi, logInAs, makeOrder, makePage, reply, replyError } from './helpers/fakeApi';

let wrapper;
beforeEach(() => sessionStorage.clear());
afterEach(() => {
  wrapper.unmount();
  vi.useRealTimers();
});

async function openApp() {
  wrapper = mount(App, { global: { plugins: [createPinia()] }, attachTo: document.body });
  await flushPromises();
}

// Some buttons add detail after their name: "Start PO-0001, Steel Bracket" or "Pending 4".
const button = (name) =>
  wrapper.findAll('button').find((item) => {
    const text = item.text().replace(/\s+/g, ' ');
    return text.startsWith(name) && /^( PO-.*| ?\d+)?$/.test(text.slice(name.length));
  });
const click = async (name) => {
  await button(name).trigger('click');
  await flushPromises();
};

describe('logging in', () => {
  test('shows the orders after a successful login', async () => {
    const requests = fakeApi(({ path }) =>
      path === '/auth/login'
        ? reply({ data: { token: 'new-token', user: { username: 'manager' } } })
        : reply(makePage([makeOrder()])),
    );
    await openApp();
    await wrapper.get('[name=username]').setValue('manager');
    await wrapper.get('[name=password]').setValue('secret');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('Steel Bracket');
    expect(requests.at(-1).headers.Authorization).toBe('Bearer new-token');
  });

  test('logs in with the demo account in one click', async () => {
    const requests = fakeApi(({ path }) =>
      path === '/auth/login'
        ? reply({ data: { token: 'new-token', user: { username: 'manager' } } })
        : reply(makePage([])),
    );
    await openApp();
    await click('Log in with the demo account');

    expect(requests[0].body).toEqual({ username: 'manager', password: 'demo-manager-2026' });
    expect(wrapper.text()).toContain('Logged in as manager');
  });

  test('explains a long wait, since a demo server may be starting up', async () => {
    vi.useFakeTimers();
    fakeApi(() => new Promise(() => {}));
    await openApp();
    await button('Log in with the demo account').trigger('click');
    expect(wrapper.text()).not.toContain('starting up');

    await vi.advanceTimersByTimeAsync(4000);
    expect(wrapper.text()).toContain('starting up');
  });

  test('explains a rejected login', async () => {
    fakeApi(() => replyError(401, 'Incorrect username or password.'));
    await openApp();
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.get('[role=alert]').text()).toBe('Incorrect username or password.');
  });

  test('returns to the login page when the session has expired', async () => {
    logInAs('manager');
    fakeApi(() => replyError(401, 'Please log in to continue.'));
    await openApp();
    expect(wrapper.text()).toContain('Your session has ended');
    expect(sessionStorage).toHaveLength(0);
  });
});

describe('managing orders', () => {
  beforeEach(() => logInAs('manager'));

  test('creates an order and sends the quantity as a number', async () => {
    const requests = fakeApi(({ method, body }) =>
      method === 'POST'
        ? reply({ data: makeOrder({ ...body, id: 7 }) }, 201)
        : reply(makePage([makeOrder()])),
    );
    await openApp();
    await click('New order');
    await wrapper.get('[name=productName]').setValue('Gearbox');
    await wrapper.get('[name=quantity]').setValue('25');
    await wrapper.get('[name=dueDate]').setValue('2099-05-01');
    await wrapper.get('form:not([role=search])').trigger('submit');
    await flushPromises();

    expect(requests.find(({ method }) => method === 'POST').body).toEqual({
      productName: 'Gearbox',
      quantity: 25,
      dueDate: '2099-05-01',
    });
    expect(wrapper.get('[role=status]').text()).toBe('PO-0007 created, due 1 May 2099.');
    expect(wrapper.find('form:not([role=search])').exists()).toBe(false);
  });

  test('shows a validation message beside its field and goes to that field', async () => {
    const details = [{ field: 'dueDate', message: 'Due date cannot be in the past.' }];
    fakeApi(({ method }) =>
      method === 'POST' ? replyError(400, 'Some values are invalid.', details) : reply(makePage([])),
    );
    await openApp();
    await click('New order');
    await wrapper.get('form:not([role=search])').trigger('submit');
    await flushPromises();

    const input = wrapper.get('[name=dueDate]');
    expect(input.attributes('aria-invalid')).toBe('true');
    const message = document.getElementById(input.attributes('aria-describedby'));
    expect(message.textContent).toBe('Due date cannot be in the past.');
    expect(document.activeElement).toBe(input.element);
  });

  test('returns to the login page if the session ends while saving', async () => {
    fakeApi(({ method }) =>
      method === 'POST' ? replyError(401, 'Please log in to continue.') : reply(makePage([])),
    );
    await openApp();
    await click('New order');
    await wrapper.get('form:not([role=search])').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('Your session has ended');
  });

  test('starts an order and keeps keyboard focus on its row', async () => {
    let order = makeOrder();
    fakeApi(({ method, body }) => {
      if (method !== 'PATCH') return reply(makePage([order]));
      order = makeOrder({ status: body.status, nextStatuses: ['Pending', 'Completed'] });
      return reply({ data: order });
    });
    await openApp();
    await click('Start');

    expect(wrapper.get('[role=status]').text()).toBe('PO-0001 is now In Progress.');
    expect(wrapper.get('tbody tr').text()).toContain('In Progress');
    expect(document.activeElement.id).toBe('order-1');
  });

  test('shows totals for open work and updates them after a change', async () => {
    const summary = { openOrders: 3, lateOrders: 1, dueSoonOrders: 2, openUnits: 15000 };
    fakeApi(
      ({ method }) =>
        method === 'PATCH' ? reply({ data: makeOrder() }) : reply(makePage([makeOrder()])),
      { summary: () => summary },
    );
    await openApp();
    expect(wrapper.get('dl').text()).toContain('15,000');

    summary.openUnits = 14000;
    await click('Start');
    expect(wrapper.get('dl').text()).toContain('14,000');
  });

  test('asks before completing an order, because that is final', async () => {
    const order = makeOrder({ status: 'In Progress', nextStatuses: ['Pending', 'Completed'] });
    const requests = fakeApi(({ method }) =>
      method === 'PATCH' ? reply({ data: order }) : reply(makePage([order])),
    );
    const updates = () => requests.filter(({ method }) => method === 'PATCH');
    await openApp();

    await click('Complete');
    expect(updates()).toHaveLength(0);

    await click('Complete order');
    expect(updates()[0]).toMatchObject({ path: '/orders/1', body: { status: 'Completed' } });
  });

  test('refreshes the list when someone else changed the order first', async () => {
    const requests = fakeApi(({ method }) =>
      method === 'PATCH'
        ? replyError(409, 'This order was just changed by someone else.')
        : reply(makePage([makeOrder()])),
    );
    await openApp();
    await click('Start');

    expect(wrapper.get('[role=alert]').text()).toContain('someone else');
    expect(requests.at(-1).method).toBe('GET');
  });

  test('moves focus to the next order when a completed one drops down the list', async () => {
    const working = { status: 'In Progress', nextStatuses: ['Pending', 'Completed'] };
    let page = [makeOrder(working), makeOrder({ ...working, id: 2 }), makeOrder({ id: 3 })];
    fakeApi(({ method }) => {
      if (method !== 'PATCH') return reply(makePage(page));
      const done = makeOrder({ status: 'Completed', nextStatuses: [] });
      page = [...page.slice(1), done];
      return reply({ data: done });
    });
    await openApp();
    await click('Complete');
    await click('Complete order');
    expect(document.activeElement.id).toBe('order-2');
  });

  test('hides a success message after a while, but keeps an error until dismissed', async () => {
    vi.useFakeTimers();
    let isAllowed = true;
    fakeApi(({ method }) => {
      if (method !== 'PATCH') return reply(makePage([makeOrder()]));
      return isAllowed ? reply({ data: makeOrder() }) : replyError(409, 'Already changed.');
    });
    await openApp();
    await click('Start');
    expect(wrapper.get('[role=status]').text()).toContain('PO-0001');
    await vi.advanceTimersByTimeAsync(6000);
    expect(wrapper.get('[role=status]').text()).toBe('');

    isAllowed = false;
    await click('Start');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(wrapper.get('[role=alert]').text()).toContain('Already changed.');
    await click('Dismiss');
    expect(wrapper.find('[role=alert]').exists()).toBe(false);
  });

  test('searches once typing pauses, starting again from page 1', async () => {
    vi.useFakeTimers();
    const requests = fakeApi(() => reply(makePage([makeOrder()], { page: 2, totalPages: 2 })));
    await openApp();
    const field = wrapper.get('[name=search]');
    await field.setValue('ste');
    await field.setValue('steel');
    expect(requests).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(300);
    expect(requests).toHaveLength(2);
    expect(requests[1].path).toBe('/orders?page=1&limit=25&search=steel');
  });

  test('explains an empty search and offers a way back', async () => {
    const requests = fakeApi(({ path }) =>
      reply(makePage(path.includes('search') ? [] : [makeOrder()])),
    );
    await openApp();
    await wrapper.get('[name=search]').setValue('gearbox');
    await wrapper.get('form[role=search]').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('No orders match “gearbox”.');

    await click('Show all orders');
    expect(requests.at(-1).path).toBe('/orders?page=1&limit=25');
    expect(wrapper.get('[name=search]').element.value).toBe('');
  });

  test('returns to the top of the list after changing page', async () => {
    fakeApi(({ path }) =>
      path.includes('page=2')
        ? reply(makePage([makeOrder({ id: 26 })], { page: 2, limit: 25, total: 26, totalPages: 2 }))
        : reply(makePage([makeOrder()], { limit: 25, total: 26, totalPages: 2 })),
    );
    await openApp();
    await click('Next');
    expect(wrapper.text()).toContain('Showing 26 to 26 of 26 orders');
    expect(document.activeElement.tagName).toBe('H1');
  });

  test('filters by status, starting again from page 1', async () => {
    const requests = fakeApi(() => reply(makePage([makeOrder()], { page: 2, totalPages: 2 })));
    await openApp();
    await click('In Progress');
    expect(requests.at(-1).path).toBe('/orders?page=1&limit=25&status=In+Progress');
    expect(button('In Progress').attributes('aria-pressed')).toBe('true');
  });

  test('offers a retry when the server cannot be reached', async () => {
    let isOnline = false;
    fakeApi(() => {
      if (!isOnline) throw new TypeError('Failed to fetch');
      return reply(makePage([makeOrder()]));
    });
    await openApp();
    expect(wrapper.get('[role=alert]').text()).toContain('cannot be reached');

    isOnline = true;
    await click('Try again');
    expect(wrapper.find('[role=alert]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Steel Bracket');
  });
});
