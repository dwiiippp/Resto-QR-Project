'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/cart';
import { MenuManagement } from '@/components/MenuManagement';

interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  status: string;
  payment_method: string;
  paid: boolean;
  total: number;
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'orders' | 'menu'>('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restaurantId, setRestaurantId] = useState<string>('');
  const [liveStatus, setLiveStatus] = useState('connected');

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      // Auth guard: redirect to login if not authenticated
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/admin/login');
        return;
      }

      try {
        const { data: restData, error: restError } = await supabase.from('restaurants').select('id').single();
        if (restError) throw restError;
        setRestaurantId(restData.id);

        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .eq('restaurant_id', restData.id);

        if (orderError) throw orderError;
        setOrders(orderData || []);

        const channel = supabase
          .channel(`orders:${restData.id}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restData.id}` },
            (payload: any) => {
              const event = (payload.eventType || 'INSERT').toUpperCase();
              if (event === 'DELETE') {
                setOrders(prev => prev.filter(o => o.id !== payload.old.id));
              } else if (event === 'UPDATE') {
                setOrders(prev => prev.map(o => (o.id === payload.new.id ? payload.new : o)));
              } else {
                setOrders(prev => [payload.new, ...prev]);
              }
              setLiveStatus('live');
            }
          )
          .subscribe((status: string) => {
            setLiveStatus(status === 'SUBSCRIBED' ? 'connected' : 'disconnected');
          });

        return () => {
          supabase.removeChannel(channel);
        };
      } catch (err) {
        setError('Failed to load orders');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetch();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/admin/login');
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus, updated_at: new Date() })
      .eq('id', orderId);

    if (!error) {
      setOrders(orders.map(o => (o.id === orderId ? { ...o, status: newStatus } : o)));
    }
  };

  const handleMarkPaid = async (orderId: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ paid: true })
      .eq('id', orderId);

    if (!error) {
      setOrders(orders.map(o => (o.id === orderId ? { ...o, paid: true } : o)));
    }
  };

  const filteredOrders = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    preparing: 'bg-blue-100 text-blue-800',
    ready: 'bg-green-100 text-green-800',
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const statusLabels: Record<string, string> = {
    pending: 'Menunggu',
    preparing: 'Diproses',
    ready: 'Siap',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  };

  if (loading) return <div className="p-8 text-center text-[#f5f5f5]">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-400">{error}</div>;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="bg-[#1a1a1a] text-[#f5f5f5] p-4 border-b border-[#333333]">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-serif font-bold">Admin Dashboard</h1>
            <p className="text-sm text-[#b0b0b0]">Kelola restoran & pesanan secara real-time</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#888]">Status: {liveStatus}</p>
            <p className="text-xs text-[#d4af37]">{orders.length} pesanan aktif</p>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-semibold border border-[#d4af37] text-[#d4af37] rounded hover:bg-[#d4af37] hover:text-[#0a0a0a] transition"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="flex gap-4 mt-4 border-t border-[#333333] pt-3">
          <button
            onClick={() => setActiveTab('orders')}
            className={`font-semibold pb-1 border-b-2 transition ${
              activeTab === 'orders' ? 'border-[#d4af37] text-[#d4af37]' : 'border-transparent text-[#888]'
            }`}
          >
            Pesanan
          </button>
          <button
            onClick={() => setActiveTab('menu')}
            className={`font-semibold pb-1 border-b-2 transition ${
              activeTab === 'menu' ? 'border-[#d4af37] text-[#d4af37]' : 'border-transparent text-[#888]'
            }`}
          >
            Menu & Foto
          </button>
        </div>
      </div>

      <div className="p-4 max-w-6xl mx-auto">
        {activeTab === 'menu' ? (
          <MenuManagement restaurantId={restaurantId} />
        ) : (
          <>
            <div className="mb-4 flex gap-2 flex-wrap">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded font-semibold ${
                  filter === 'all' ? 'bg-[#d4af37] text-[#0a0a0a]' : 'bg-[#2a2a2a] text-[#f5f5f5] border border-[#333333]'
                }`}
              >
                Semua
              </button>
              {['pending', 'preparing', 'ready', 'completed'].map(s => (
                <button
                  key={s}
                  onClick={() => setFilter(s)}
                  className={`px-4 py-2 rounded font-semibold ${
                    filter === s ? 'bg-[#d4af37] text-[#0a0a0a]' : 'bg-[#2a2a2a] text-[#f5f5f5] border border-[#333333]'
                  }`}
                >
                  {statusLabels[s]}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-8 text-center text-[#b0b0b0]">
                Tidak ada pesanan
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map(order => (
                  <div key={order.id} className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="font-bold text-lg text-[#f5f5f5]">Meja</span>
                        <span className="ml-2 text-sm text-[#b0b0b0]">{order.table_id}</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${statusColors[order.status]}`}>
                        {statusLabels[order.status]}
                      </span>
                    </div>

                    <div className="flex justify-between items-center border-t border-[#333333] pt-3">
                      <div className="flex gap-2 items-center">
                        <span className="font-bold text-[#d4af37]">{formatPrice(order.total)}</span>
                        <span
                          className={`text-xs px-2 py-1 rounded ${
                            order.paid ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'
                          }`}
                        >
                          {order.paid ? 'Lunas' : 'Belum Bayar'}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        {!order.paid && (
                          <button
                            onClick={() => handleMarkPaid(order.id)}
                            className="px-3 py-1 bg-[#d4af37] text-[#0a0a0a] rounded text-sm font-semibold hover:bg-[#e6c550]"
                          >
                            Tandai Lunas
                          </button>
                        )}
                        <select
                          value={order.status}
                          onChange={e => handleStatusChange(order.id, e.target.value)}
                          className="bg-[#2a2a2a] text-[#f5f5f5] border border-[#333333] rounded px-2 py-1 text-sm"
                        >
                          {['pending', 'preparing', 'ready', 'completed', 'cancelled'].map(s => (
                            <option key={s} value={s}>
                              {statusLabels[s]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
