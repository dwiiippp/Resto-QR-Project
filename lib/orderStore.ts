import { supabase } from './supabase';
import { getMenuItemById } from './menu';

export type PaymentMethod = 'online' | 'cashier';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface OrderItem {
  menuItemId: string;
  quantity: number;
}

export interface Order {
  id: string;
  restaurantId: string;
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

// In-memory fallback for tests when Supabase is unavailable
let memoryOrders: Order[] = [];
let memoryId = 1;

export function resetMemoryStore() {
  memoryOrders = [];
  memoryId = 1;
}

export class OrderStore {
  private restaurantId: string;
  private useMemory: boolean;

  constructor(restaurantId: string = 'test-restaurant', useMemory: boolean = false) {
    this.restaurantId = restaurantId;
    this.useMemory = useMemory || !process.env.NEXT_PUBLIC_SUPABASE_URL;
  }

  private async resolveMenuItems(menuItemIds: string[]): Promise<Map<string, any>> {
    const result = new Map<string, any>();

    if (this.useMemory) {
      for (const id of menuItemIds) {
        const item = getMenuItemById(id);
        if (item) result.set(id, item);
      }
      return result;
    }

    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .eq('restaurant_id', this.restaurantId)
      .in('id', menuItemIds);

    if (!error && data) {
      for (const item of data) {
        result.set(item.id, { ...item, available: item.available !== false });
      }
    }

    return result;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    if (input.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Calculate total using the real menu (DB in production, mock in memory mode)
    const menuItems = await this.resolveMenuItems(input.items.map((i) => i.menuItemId));

    let total = 0;
    for (const item of input.items) {
      const menuItem = menuItems.get(item.menuItemId);
      if (!menuItem) {
        throw new Error(`Unknown menu item: ${item.menuItemId}`);
      }
      if (!menuItem.available) {
        throw new Error(`Menu item not available: ${menuItem.name}`);
      }
      total += menuItem.price * item.quantity;
    }

    if (this.useMemory) {
      const order: Order = {
        id: `order-${memoryId++}`,
        restaurantId: this.restaurantId,
        tableId: input.tableId,
        items: input.items,
        paymentMethod: input.paymentMethod,
        status: 'pending',
        paid: false,
        total,
        createdAt: new Date(),
      };
      memoryOrders.push(order);
      return order;
    }

    // Insert order
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        restaurant_id: this.restaurantId,
        table_id: input.tableId,
        payment_method: input.paymentMethod,
        total,
        status: 'pending',
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Insert order items
    for (const item of input.items) {
      const { error: itemError } = await supabase
        .from('order_items')
        .insert({
          order_id: orderData.id,
          menu_item_id: item.menuItemId,
          quantity: item.quantity,
        });

      if (itemError) throw itemError;
    }

    return this.mapOrder(orderData, input.items);
  }

  async getOrders(): Promise<Order[]> {
    if (this.useMemory) {
      return [...memoryOrders];
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('restaurant_id', this.restaurantId);

    if (error) throw error;

    const orders: Order[] = [];
    for (const orderData of data || []) {
      const items = await this.getOrderItems(orderData.id);
      orders.push(this.mapOrder(orderData, items));
    }
    return orders;
  }

  async getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
    const orders = await this.getOrders();
    return orders.filter(o => o.status === status);
  }

  async getOrdersByTable(tableId: string): Promise<Order[]> {
    const orders = await this.getOrders();
    return orders.filter(o => o.tableId === tableId);
  }

  async getOrderById(id: string): Promise<Order | undefined> {
    if (this.useMemory) {
      return memoryOrders.find(o => o.id === id);
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return undefined;

    const items = await this.getOrderItems(id);
    return this.mapOrder(data, items);
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
    if (this.useMemory) {
      const order = memoryOrders.find(o => o.id === id);
      if (order) {
        order.status = status;
        return { ...order };
      }
      return undefined;
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date() })
      .eq('id', id)
      .select()
      .single();

    if (error) return undefined;

    const items = await this.getOrderItems(id);
    return this.mapOrder(data, items);
  }

  async markPaid(id: string): Promise<Order | undefined> {
    if (this.useMemory) {
      const order = memoryOrders.find(o => o.id === id);
      if (order) {
        order.paid = true;
        return { ...order };
      }
      return undefined;
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ paid: true, updated_at: new Date() })
      .eq('id', id)
      .select()
      .single();

    if (error) return undefined;

    const items = await this.getOrderItems(id);
    return this.mapOrder(data, items);
  }

  private async getOrderItems(orderId: string): Promise<OrderItem[]> {
    if (this.useMemory) {
      const order = memoryOrders.find(o => o.id === orderId);
      return order ? [...order.items] : [];
    }

    const { data, error } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    if (error) return [];

    return data.map((item: any) => ({
      menuItemId: item.menu_item_id,
      quantity: item.quantity,
    }));
  }

  private mapOrder(data: any, items: OrderItem[]): Order {
    return {
      id: data.id,
      restaurantId: data.restaurant_id || this.restaurantId,
      tableId: data.table_id,
      items,
      paymentMethod: data.payment_method,
      status: data.status,
      paid: data.paid,
      total: data.total,
      createdAt: new Date(data.created_at),
    };
  }
}
