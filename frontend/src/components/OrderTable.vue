<script setup>
import { computed } from 'vue';
import {
  describeDueDate,
  formatDate,
  formatDateTime,
  formatNumber,
  formatOrderId,
} from '../utils/format';
import PriorityMeter from './PriorityMeter.vue';
import StatusActions from './StatusActions.vue';
import StatusLabel from './StatusLabel.vue';

const props = defineProps({
  orders: { type: Array, required: true },
  updatingId: { type: Number, default: null },
  /** The order that was just created or updated, to point it out. */
  changedId: { type: Number, default: null },
});
defineEmits(['change-status']);

/** Completed orders have nothing left to be late for. */
const rows = computed(() =>
  props.orders.map((order) => ({
    order,
    due: order.status === 'Completed' ? null : describeDueDate(order.dueDate),
  })),
);
</script>

<!--
  Smaller screens show each row as a card. Changing `display` can remove a table's
  meaning for screen readers, so the roles are written out.
-->
<template>
  <table role="table">
    <caption class="visually-hidden">
      Production orders, open ones first, by due date
    </caption>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col">Order ID</th>
        <th role="columnheader" scope="col">Product Name</th>
        <th role="columnheader" scope="col" class="number">Quantity</th>
        <th role="columnheader" scope="col">Status</th>
        <th role="columnheader" scope="col">Due Date</th>
        <th role="columnheader" scope="col">Due In</th>
        <th role="columnheader" scope="col">Priority</th>
        <th role="columnheader" scope="col" class="updated">Last Updated</th>
        <th role="columnheader" scope="col"><span class="visually-hidden">Actions</span></th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr
        v-for="{ order, due } in rows"
        :id="`order-${order.id}`"
        :key="`${order.id} ${order.updatedAt}`"
        :class="{ changed: order.id === changedId }"
        role="row"
        tabindex="-1"
      >
        <td role="cell" class="id">{{ formatOrderId(order.id) }}</td>
        <th role="rowheader" scope="row" class="product">{{ order.productName }}</th>
        <td role="cell" class="number quantity" data-label="Quantity">
          {{ formatNumber(order.quantity) }}
        </td>
        <td role="cell" class="status-cell"><StatusLabel :status="order.status" /></td>
        <td role="cell" class="due-date" data-label="Due date">{{ formatDate(order.dueDate) }}</td>
        <td role="cell" class="due-in" :class="{ late: due?.isLate }" data-label="Due in">
          {{ due?.text ?? '–' }}
        </td>
        <td role="cell" class="priority" data-label="Priority">
          <PriorityMeter :score="order.priorityScore" />
        </td>
        <td role="cell" class="updated" data-label="Last updated">
          {{ formatDateTime(order.updatedAt) }}
        </td>
        <td role="cell" class="row-actions">
          <StatusActions
            :order="order"
            :is-updating="updatingId === order.id"
            @change="$emit('change-status', order, $event)"
          />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
/* Separate borders, because collapsed ones do not move with a sticky header. */
table {
  width: 100%;
  border: solid var(--line);
  border-width: 1px 0 0 1px;
  border-spacing: 0;
  background: var(--surface);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

/* Old rows stay readable while new ones load. The delay avoids a flicker on fast replies. */
table[aria-busy='true'] {
  opacity: 0.6;
  transition: opacity 0.2s 0.25s;
}

th,
td {
  padding: 0.1875rem 0.625rem;
  border: solid var(--line);
  border-width: 0 1px 1px 0;
  text-align: left;
  white-space: nowrap;
}

thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding-block: 0.375rem;
  background: var(--chrome);
  font-weight: 600;
}

tbody tr:nth-child(even) {
  background: var(--stripe);
}

tbody tr:hover {
  background: #e3eee9;
}

tbody tr:focus-visible {
  outline-offset: -3px;
}

tbody tr.changed {
  animation: point-out 2.5s ease-out;
}

@keyframes point-out {
  from {
    background: #f8e3a6;
  }
}

.product {
  font-weight: 600;
  white-space: normal;
}

.number {
  text-align: right;
}

td.updated {
  color: var(--muted);
}

/* Smaller laptops have no room for every column, so the least urgent one goes. */
@media (max-width: 71.99rem) {
  .updated {
    display: none;
  }
}

.late {
  background: var(--alarm-tint);
  color: var(--alarm);
  font-weight: 680;
}

@media (max-width: 61.99rem) {
  table,
  tbody {
    display: block;
    border: 0;
    background: none;
    font-size: 0.9375rem;
  }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  tbody tr {
    display: grid;
    grid-template:
      'id       status'
      'product  product'
      'quantity due-date'
      'priority due-in'
      'actions  actions' / 1fr 1fr;
    gap: 0.5rem 1rem;
    margin-bottom: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }

  tbody tr,
  tbody tr:nth-child(even),
  tbody tr:hover {
    background: var(--surface);
  }

  tbody th,
  tbody td {
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
  }

  .number,
  .late {
    background: none;
    text-align: left;
  }

  /* The empty text after the slash stops screen readers repeating the column name. */
  td[data-label]::before {
    content: attr(data-label);
    content: attr(data-label) / '';
    display: block;
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 400;
  }

  .id {
    grid-area: id;
    color: var(--muted);
  }

  .status-cell {
    grid-area: status;
    justify-self: end;
  }

  .product {
    grid-area: product;
    font-size: 1rem;
  }

  .quantity {
    grid-area: quantity;
  }

  .due-date {
    grid-area: due-date;
  }

  .due-in {
    grid-area: due-in;
  }

  .priority {
    grid-area: priority;
  }

  .row-actions {
    grid-area: actions;
  }

  .row-actions:not(:has(button)) {
    display: none;
  }
}

@media (min-width: 40rem) and (max-width: 61.99rem) {
  tbody tr {
    grid-template:
      'id       product  product  status'
      'quantity due-date due-in   priority'
      'actions  actions  actions  actions' / 1fr 1fr 1fr 8rem;
  }
}
</style>
