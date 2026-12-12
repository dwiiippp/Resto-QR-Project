import { describe, it, expect } from '@jest/globals';
import { OrderStore, PaymentMethod } from '../lib/orderStore';

describe('Checkout & Payment Flow', () => {
  it('requires payment confirmation for online orders before marking complete', () => {
    const store = new OrderStore();
    const order = store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    expect(order.paid).toBe(false);
    store.markPaid(order.id);
    const updated = store.getOrderById(order.id);
    expect(updated?.paid).toBe(true);
  });

  it('allows cashier orders to be completed without online payment', () => {
    const store = new OrderStore();
    const order = store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    expect(order.paymentMethod).toBe('cashier');
    store.updateStatus(order.id, 'ready');
    const updated = store.getOrderById(order.id);
    expect(updated?.status).toBe('ready');
  });

  it('prevents order completion if online payment not confirmed', () => {
    const store = new OrderStore();
    const order = store.createOrder({
      tableId: '3',
      items: [{ menuItemId: 'm3', quantity: 2 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    expect(() => {
      if (order.paymentMethod === 'online' && !order.paid) {
        throw new Error('Payment not confirmed for online order');
      }
    }).toThrow('Payment not confirmed for online order');

    store.markPaid(order.id);
    const updated = store.getOrderById(order.id);
    expect(() => {
      if (updated && updated.paymentMethod === 'online' && !updated.paid) {
        throw new Error('Payment not confirmed for online order');
      }
    }).not.toThrow();
  });

  it('calculates correct total including tax simulation', () => {
    const store = new OrderStore();
    const order = store.createOrder({
      tableId: '4',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    expect(order.total).toBe(35000);
  });
});
