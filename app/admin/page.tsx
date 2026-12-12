'use client';

import { useState, useEffect } from 'react';
import { OrderStore, Order, OrderStatus } from '@/lib/orderStore';
import { formatPrice } from '@/lib/cart';
import { MENU_DATA } from '@/lib/menu';

const globalStore = new OrderStore();

export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');

  const refreshOrders = () => {
    const all = globalStore.getOrders();
    if (filter === 'all') {
      setOrders(all);
    } else {
      setOrders(globalStore.getOrdersByStatus(filter));
    }
  };

  useEffect(() => {
    refreshOrders();
    const interval = setInterval(refreshOrders, 5000);
    return () => clearInterval(interval);
  }, [filter]);

  const handleStatusChange = (orderId: string, status: OrderStatus) => {
    globalStore.updateStatus(orderId, status);
    refreshOrders();
  };

  const handleMarkPaid = (orderId: string) => {
    globalStore.markPaid(orderId);
    refreshOrders();
  };

  const getMenuItemName = (id: string) => {
    return MENU_DATA.find(m => m.id === id)?.name || id;
  };

  const statusColors: Record<OrderStatus, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    preparing: 'bg-blue-100 text-blue-800',
    ready: 'bg-green-100 text-green-800',
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const statusLabels: Record<OrderStatus, string> = {
    pending: 'Menunggu',
    preparing: 'Diproses',
    ready: 'Siap',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-blue-800 text-white p-4">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-sm">Kelola pesanan restoran</p>
      </div>

      <div className="p-4 max-w-6xl mx-auto">
        <div className="mb-4 flex gap-2 flex-wrap">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded font-semibold ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-white border'}`}
          >
            Semua
          </button>
          {(['pending', 'preparing', 'ready', 'completed'] as OrderStatus[]).map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded font-semibold ${filter === s ? 'bg-blue-600 text-white' : 'bg-white border'}`}
            >
              {statusLabels[s]}
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
            Tidak ada pesanan
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => (
              <div key={order.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="font-bold text-lg">Meja {order.tableId}</span>
                    <span className="ml-2 text-sm text-gray-500">{order.id}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${statusColors[order.status]}`}>
                    {statusLabels[order.status]}
                  </span>
                </div>

                <div className="mb-3">
                  <ul className="text-sm space-y-1">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>{getMenuItemName(item.menuItemId)} x{item.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex justify-between items-center border-t pt-3">
                  <div className="flex gap-2 items-center">
                    <span className="font-bold text-blue-600">{formatPrice(order.total)}</span>
                    <span className={`text-xs px-2 py-1 rounded ${order.paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {order.paid ? 'Lunas' : 'Belum Bayar'}
                    </span>
                    <span className="text-xs px-2 py-1 rounded bg-gray-100">
                      {order.paymentMethod === 'online' ? 'QRIS' : 'Kasir'}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    {!order.paid && (
                      <button
                        onClick={() => handleMarkPaid(order.id)}
                        className="px-3 py-1 bg-green-500 text-white rounded text-sm font-semibold hover:bg-green-600"
                      >
                        Tandai Lunas
                      </button>
                    )}
                    <select
                      value={order.status}
                      onChange={e => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className="border rounded px-2 py-1 text-sm"
                    >
                      {(['pending', 'preparing', 'ready', 'completed', 'cancelled'] as OrderStatus[]).map(s => (
                        <option key={s} value={s}>{statusLabels[s]}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
