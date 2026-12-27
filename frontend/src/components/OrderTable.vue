<script setup>
import { describeDueDate, formatDate, formatNumber, formatOrderId } from '../utils/format';
import PriorityMeter from './PriorityMeter.vue';
import StatusActions from './StatusActions.vue';
import StatusLabel from './StatusLabel.vue';

defineProps({
  orders: { type: Array, required: true },
  updatingId: { type: Number, default: null },
  /** The order that was just created or updated, to point it out. */
  changedId: { type: Number, default: null },
});
defineEmits(['change-status']);

const isOpen = (order) => order.status !== 'Completed';
</script>

<!--
  Narrow screens show each row as a card. Changing `display` can remove a table's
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
        <th role="columnheader" scope="col">Priority</th>
        <th role="columnheader" scope="col"><span class="visually-hidden">Actions</span></th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr
        v-for="order in orders"
        :id="`order-${order.id}`"
        :key="`${order.id} ${order.updatedAt}`"
        :class="{ changed: order.id === changedId }"
        role="row"
        tabindex="-1"
      >
        <td role="cell" class="id">{{ formatOrderId(order.id) }}</td>
        <th role="rowheader" scope="row" class="product">{{ order.productName }}</th>
        <td role="cell" class="number" data-label="Quantity">{{ formatNumber(order.quantity) }}</td>
        <td role="cell" data-label="Status"><StatusLabel :status="order.status" /></td>
        <td role="cell" data-label="Due date">
          <span class="due">
            <span class="date">{{ formatDate(order.dueDate) }}</span>
            <span
              v-if="isOpen(order)"
              class="relative"
              :class="{ late: describeDueDate(order.dueDate).isLate }"
            >
              {{ describeDueDate(order.dueDate).text }}
            </span>
          </span>
        </td>
        <td role="cell" data-label="Priority"><PriorityMeter :score="order.priorityScore" /></td>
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
table {
  width: 100%;
  border-collapse: collapse;
  border-radius: var(--radius);
  background: var(--surface);
}

/* Old rows stay readable while new ones load. The delay avoids a flicker on fast replies. */
table[aria-busy='true'] {
  opacity: 0.6;
  transition: opacity 0.2s 0.25s;
}

tbody tr:hover {
  background: #f5f8f7;
}

.changed {
  animation: point-out 2.5s ease-out;
}

@keyframes point-out {
  from {
    background: #f8e3a6;
  }
}

th,
td {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--line);
  text-align: left;
}

th:first-child,
td:first-child {
  padding-left: 1.25rem;
}

th:last-child,
td:last-child {
  padding-right: 1.25rem;
}

thead th {
  padding-block: 0.75rem;
  color: var(--muted);
  font-size: 0.9375rem;
  font-weight: 600;
}

.product {
  font-weight: 600;
}

.id,
.number,
.date {
  font-variant-numeric: tabular-nums;
}

.id,
.date {
  white-space: nowrap;
}

.number {
  text-align: right;
}

.due {
  display: inline-grid;
}

.relative {
  color: var(--muted);
  font-size: 0.875rem;
}

.late {
  color: var(--alarm);
  font-weight: 680;
}

/* As a table, keep the buttons on one line and let long product names wrap instead. */
.row-actions :deep(.actions) {
  flex-wrap: nowrap;
}

@media (max-width: 70rem) {
  table,
  tbody {
    display: block;
    background: none;
  }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  tbody tr,
  tbody tr:hover {
    background: var(--surface);
  }

  tr {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem 1rem;
    margin-bottom: 0.75rem;
    padding: 1rem;
    border-radius: var(--radius);
  }

  tbody th,
  tbody td,
  tbody th:first-child,
  tbody td:first-child,
  tbody th:last-child,
  tbody td:last-child {
    padding: 0;
    border: 0;
    text-align: left;
  }

  /* The empty text after the slash stops screen readers repeating the column name. */
  td[data-label]::before {
    content: attr(data-label);
    content: attr(data-label) / '';
    display: block;
    color: var(--muted);
    font-size: 0.875rem;
  }

  .id,
  .product,
  .row-actions {
    grid-column: 1 / -1;
  }

  .number {
    text-align: left;
  }

  .id {
    margin-bottom: -0.75rem;
    color: var(--muted);
  }

  .product {
    font-size: 1.125rem;
  }

  .row-actions :deep(.actions) {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .row-actions:not(:has(button)) {
    display: none;
  }
}

@media (min-width: 40rem) and (max-width: 70rem) {
  tr {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
