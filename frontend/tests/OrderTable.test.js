import { expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderTable from '../src/components/OrderTable.vue';
import { makeOrder } from './helpers/fakeApi';

test('lists each order with its details', () => {
  const wrapper = mount(OrderTable, { props: { orders: [makeOrder(), makeOrder({ id: 2 })] } });

  expect(wrapper.findAll('tbody tr')).toHaveLength(2);
  const row = wrapper.find('tbody tr').text();
  for (const text of ['PO-0001', 'Steel Bracket', '5,000', 'Pending', '31 Jan 2099', '40']) {
    expect(row).toContain(text);
  }
});

test('offers only the status changes the API allows', async () => {
  const orders = [
    makeOrder({ status: 'In Progress', nextStatuses: ['Pending', 'Completed'] }),
    makeOrder({ id: 2, status: 'Completed', nextStatuses: [], priorityScore: null }),
  ];
  const wrapper = mount(OrderTable, { props: { orders } });
  const [openRow, completedRow] = wrapper.findAll('tbody tr');

  expect(openRow.findAll('button')).toHaveLength(2);
  expect(completedRow.find('button').exists()).toBe(false);

  await openRow.findAll('button')[1].trigger('click');
  expect(wrapper.emitted('change-status')).toEqual([[orders[0], 'Completed']]);
});

test('names the order in each button, for screen readers', () => {
  const wrapper = mount(OrderTable, { props: { orders: [makeOrder()] } });
  expect(wrapper.get('tbody button').text()).toMatch(/Start\s+PO-0001, Steel Bracket/);
});

test('marks open orders as late, but not completed ones', () => {
  const past = { dueDate: '2020-01-01' };
  const orders = [makeOrder(past), makeOrder({ ...past, id: 2, status: 'Completed' })];
  const [openRow, completedRow] = mount(OrderTable, { props: { orders } }).findAll('tbody tr');

  expect(openRow.text()).toContain('late');
  expect(completedRow.text()).not.toContain('late');
});
