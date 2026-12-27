const { createOrderService } = require('../src/services/orderService');

describe('order service', () => {
  test('reports a conflict when the order changes between reading and saving', async () => {
    const service = createOrderService({
      findById: async () => ({ id: 1, status: 'Pending' }),
      updateStatus: async () => null, // Another request got there first.
    });

    await expect(service.updateOrderStatus(1, 'In Progress')).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('someone else'),
    });
  });
});
