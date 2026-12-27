const { z } = require('zod');
const { ORDER_STATUS } = require('../services/orderStatus');
const { today } = require('../dates');

const MAX_QUANTITY = 1_000_000;
const MAX_PAGE_SIZE = 100;

const status = z.enum(Object.values(ORDER_STATUS), {
  error: `Status must be one of: ${Object.values(ORDER_STATUS).join(', ')}.`,
});

const createOrderBody = z.strictObject({
  productName: z
    .string({ error: 'Product name is required.' })
    .trim()
    .min(1, 'Product name is required.')
    .max(120, 'Product name must be 120 characters or fewer.'),
  quantity: z
    .int({ error: 'Quantity must be a whole number.' })
    .positive('Quantity must be greater than zero.')
    .max(MAX_QUANTITY, `Quantity must be ${MAX_QUANTITY} or less.`),
  dueDate: z.iso
    .date({ error: 'Due date must be a real date in YYYY-MM-DD format.', abort: true })
    // ISO dates sort alphabetically, so a string comparison is enough.
    .refine((date) => date >= today(), 'Due date cannot be in the past.'),
});

const updateOrderBody = z.strictObject({ status });

const orderParams = z.object({
  id: z.coerce
    .number({ error: 'Order ID must be a positive whole number.' })
    .int('Order ID must be a positive whole number.')
    .positive('Order ID must be a positive whole number.'),
});

const listOrdersQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
  status: status.optional(),
  search: z.string().trim().max(120).optional(),
});

module.exports = { createOrderBody, updateOrderBody, orderParams, listOrdersQuery };
