import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import App from '../src/App.vue';
import { fakeApi, logInAs, makeOrder, makePage, reply, replyError } from './helpers/fakeApi';

let wrapper;
beforeEach(() => sessionStorage.clear());
afterEach(() => wrapper.unmount());

async function openApp() {
  wrapper = mount(App, { global: { plugins: [createPinia()] }, attachTo: document.body });
  await flushPromises();
}

// Buttons in the table also name their order, e.g. "Start PO-0001, Steel Bracket".
const button = (name) =>
  wrapper.findAll('button').find((item) => {
    const text = item.text().replace(/\s+/g, ' ');
    return text === name || text.startsWith(`${name} PO-`);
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
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(requests.find(({ method }) => method === 'POST').body).toEqual({
      productName: 'Gearbox',
      quantity: 25,
      dueDate: '2099-05-01',
    });
    expect(wrapper.get('[role=status]').text()).toBe('PO-0007 created, due 1 May 2099.');
    expect(wrapper.find('form').exists()).toBe(false);
  });

  test('shows a validation message beside its field and keeps the form open', async () => {
    const details = [{ field: 'dueDate', message: 'Due date cannot be in the past.' }];
    fakeApi(({ method }) =>
      method === 'POST' ? replyError(400, 'Some values are invalid.', details) : reply(makePage([])),
    );
    await openApp();
    await click('New order');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    const input = wrapper.get('[name=dueDate]');
    expect(input.attributes('aria-invalid')).toBe('true');
    const message = document.getElementById(input.attributes('aria-describedby'));
    expect(message.textContent).toBe('Due date cannot be in the past.');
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

  test('filters by status, starting again from page 1', async () => {
    const requests = fakeApi(() => reply(makePage([makeOrder()], { page: 2, totalPages: 2 })));
    await openApp();
    await click('In Progress');
    expect(requests.at(-1).path).toBe('/orders?page=1&limit=10&status=In+Progress');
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
