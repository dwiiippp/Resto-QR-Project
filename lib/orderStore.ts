import { getMenuItemById } from './menu';

export type PaymentMethod = 'online' | 'cashier';

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface OrderItem {
  menuItemId: string;
  quantity: number;
}

export interface Order {
  id: string;
  tableId: string;
  items: OrderItem[];
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  paid: boolean;
  total: number;
  createdAt: Date;
}

export interface CreateOrderInput {
  tableId: string;
  items: OrderItem[];
  paymentMethod: PaymentMethod;
}

export class OrderStore {
  private orders: Order[] = [];
  private nextId = 1;

  createOrder(input: CreateOrderInput): Order {
    if (input.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    const total = input.items.reduce((sum, item) => {
      const menuItem = getMenuItemById(item.menuItemId);
      if (!menuItem) {
        throw new Error(`Unknown menu item: ${item.menuItemId}`);
      }
      if (!menuItem.available) {
        throw new Error(`Menu item not available: ${menuItem.name}`);
      }
      return sum + menuItem.price * item.quantity;
    }, 0);

    const order: Order = {
      id: `order-${this.nextId++}`,
      tableId: input.tableId,
      items: [...input.items],
      paymentMethod: input.paymentMethod,
      status: 'pending',
      paid: false,
      total,
      createdAt: new Date(),
    };

    this.orders.push(order);
    return order;
  }

  getOrders(): Order[] {
    return [...this.orders];
  }

  getOrdersByTable(tableId: string): Order[] {
    return this.orders.filter(order => order.tableId === tableId);
  }

  getOrdersByStatus(status: OrderStatus): Order[] {
    return this.orders.filter(order => order.status === status);
  }

  getOrderById(id: string): Order | undefined {
    return this.orders.find(order => order.id === id);
  }

  updateStatus(id: string, status: OrderStatus): Order | undefined {
    const order = this.getOrderById(id);
    if (order) {
      order.status = status;
    }
    return order;
  }

  markPaid(id: string): Order | undefined {
    const order = this.getOrderById(id);
    if (order) {
      order.paid = true;
    }
    return order;
  }
}
