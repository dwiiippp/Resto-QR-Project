'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { fetchMenuItems } from '@/lib/menu';
import { 
  Clock, DollarSign, LogOut, ChefHat, AlertCircle, 
  CheckCircle, Package, Loader2, Menu as MenuIcon
} from 'lucide-react';

interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  menu_items?: {
    id: string;
    name: string;
    price: number;
  };
}

interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  status: string;
  payment_method: string;
  paid: boolean;
  total: number;
  created_at: string;
  order_items?: OrderItem[];
}

interface Table {
  id: string;
  table_number: number;
}

type FilterStatus = 'all' | 'pending' | 'preparing' | 'ready' | 'served';

function formatRp(cents: number) {
  return `Rp ${Math.round(cents / 100).toLocaleString('id-ID')}`;
}

function elapsedLabel(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diff / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

export default function CashierPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restaurantId, setRestaurantId] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const [menuItemsMap, setMenuItemsMap] = useState<Map<string, any>>(new Map());
  const channelRef = useRef<any>(null);

  const tableMap: Record<string, number> = tables.reduce((acc, t) => ({ ...acc, [t.id]: t.table_number }), {});

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const initData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.push('/admin/login'); return; }

        const { data: restData } = await supabase.from('restaurants').select('id').single();

        if (restData) {
          setRestaurantId(restData.id);

          const { data: tableData } = await supabase.from('tables').select('id, table_number').eq('restaurant_id', restData.id);
          if (tableData) setTables(tableData);

          const { data: orderData } = await supabase.from('orders').select(`
  *,
  order_items (*)
`).eq('restaurant_id', restData.id).order('created_at', { ascending: false });
          if (orderData) setOrders(orderData);

          const menuItems = await fetchMenuItems(restData.id);
          const menuMap = new Map(menuItems.map(item => [item.id, item]));
          setMenuItemsMap(menuMap);
        }
      } catch (err) {
        setError('Failed to load orders');
        console.error(err);
      } finally { setLoading(false); }
    };
    initData();
  }, [router]);

  useEffect(() => {
    if (!restaurantId) return;
    const channel = supabase
      .channel('orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurantId}` }, (payload: any) => {
        if (payload.eventType === 'INSERT') setOrders(prev => [payload.new, ...prev]);
        else if (payload.eventType === 'UPDATE') setOrders(prev => prev.map(o => o.id === payload.new.id ? payload.new : o));
      })
      .subscribe();
    channelRef.current = channel;
    return () => { channel.unsubscribe(); };
  }, [restaurantId]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    if (error) { setError('Failed to update order'); console.error(error); }
  };

  const handleMarkPaid = async (orderId: string) => {
    const { error } = await supabase.from('orders').update({ paid: true }).eq('id', orderId);
    if (error) { setError('Failed to mark as paid'); console.error(error); }
  };

  const handleLogout = async () => { await supabase.auth.signOut(); router.push('/admin/login'); };

  const filteredOrders = filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const counts: Record<string, number> = {
    pending: orders.filter(o => o.status === 'pending').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    ready: orders.filter(o => o.status === 'ready').length,
    served: orders.filter(o => o.status === 'served').length,
  };
  const activeCount = counts.pending + counts.preparing + counts.ready;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.paid ? o.total : 0), 0);
  const unpaidRevenue = orders.reduce((sum, o) => sum + (!o.paid ? o.total : 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#b0b0b0] text-sm">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0a0a0a] text-[#f5f5f5]">
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-[#0a0a0a] to-[#0a0a0a]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#d4af37]/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#c49a2a]/5 rounded-full blur-3xl"></div>
      </div>

      <header className="relative z-50 bg-[#141414]/95 backdrop-blur-xl border-b border-[#333333]/60 sticky top-0">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5">
            <div>
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#f5f5f5] tracking-tight">Cashier Dashboard</h1>
              <p className="text-sm text-[#a0a0a0] mt-1">Order management · real-time updates</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleLogout} className="hidden sm:flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl text-sm font-semibold hover:bg-red-500/20 transition">
                <LogOut className="w-4 h-4" /> Logout
              </button>
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 bg-[#2a2a2a] text-[#b0b0b0] border border-[#333333] rounded-xl hover:border-[#d4af37] transition">
                <MenuIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden pb-4 border-b border-[#333333]/60">
              <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 text-red-400 hover:bg-red-500/10 rounded-lg transition text-sm font-semibold">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8 pb-20">
        {error && (
          <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
            <button onClick={() => setError('')} className="ml-auto text-red-400/60 hover:text-red-400">×</button>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <StatCard icon={<DollarSign className="w-5 h-5" />} value={formatRp(totalRevenue)} label="Collected Revenue" />
          <StatCard icon={<AlertCircle className="w-5 h-5" />} value={formatRp(unpaidRevenue)} label="Pending Payment" />
          <StatCard icon={<Package className="w-5 h-5" />} value={orders.length.toString()} label="Total Orders" />
        </div>

        {/* Filter Bar */}
        <div className="mb-8 bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#888] uppercase tracking-wider">Filter:</span>
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'preparing', 'ready', 'served'] as const).map(status => {
                const statusLabels: Record<FilterStatus, string> = { all: 'All Orders', pending: 'Pending', preparing: 'Preparing', ready: 'Ready', served: 'Served' };
                return (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                      filter === status
                        ? 'bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] shadow-lg shadow-[#d4af37]/30'
                        : 'bg-[#0a0a0a] text-[#a0a0a0] border border-[#333333] hover:border-[#d4af37] hover:text-[#d4af37]'
                    }`}
                  >
                    {statusLabels[status]}
                    {status !== 'all' && <span className="text-xs px-2 py-0.5 rounded-full bg-black/40">{counts[status]}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-12 text-center">
            <Package className="w-12 h-12 text-[#333333] mx-auto mb-4" />
            <p className="text-[#888] text-lg font-serif">No orders to display</p>
            <p className="text-[#666] text-sm mt-1">New orders will appear here in real-time</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order, idx) => (
              <div
                key={order.id}
                className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6 backdrop-blur-lg hover:border-[#d4af37]/40 transition-all duration-300 hover:shadow-xl hover:shadow-[#d4af37]/10"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="grid md:grid-cols-3 gap-6 mb-6">
                  <div>
                    <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-2">Table</p>
                    <p className="text-4xl font-serif font-bold text-[#d4af37]">{tableMap[order.table_id] ?? '—'}</p>
                    <p className="text-xs text-[#666] mt-2">Order #{order.id.slice(0, 8)}</p>
                  </div>

                  <div>
                    <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-2">Total</p>
                    <p className="text-3xl font-bold text-[#d4af37] mb-2">{formatRp(order.total)}</p>
                    <button
                      onClick={() => handleMarkPaid(order.id)}
                      disabled={order.paid}
                      className={`text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-2 transition ${
                        order.paid
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30 cursor-pointer'
                      }`}
                    >
                      {order.paid ? <><CheckCircle className="w-3.5 h-3.5" /> Paid</> : <>⚠ Unpaid</>}
                    </button>
                  </div>

                  <div>
                    <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-2">Status</p>
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm border ${
                      order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                      order.status === 'preparing' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                      order.status === 'ready' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                      'bg-purple-500/20 text-purple-400 border-purple-500/30'
                    }`}>
                      {order.status === 'pending' && <Clock className="w-4 h-4" />}
                      {order.status === 'preparing' && <ChefHat className="w-4 h-4" />}
                      {order.status === 'ready' && <CheckCircle className="w-4 h-4" />}
                      {order.status === 'served' && <Package className="w-4 h-4" />}
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                {order.order_items && order.order_items.length > 0 && (
                  <div className="border-t border-[#333333]/50 pt-4 mt-4">
                    <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">Items</p>
                    <div className="space-y-2">
                      {order.order_items.map((item, idx) => {
                        const menuItem = menuItemsMap.get(item.menu_item_id);
                        return (
                          <div key={idx} className="flex justify-between items-center px-3 py-2 bg-[#0a0a0a]/50 rounded-lg border border-[#333333]/30">
                            <div>
                              <p className="text-sm font-semibold text-[#f5f5f5]">{menuItem?.name || 'Unknown Item'}</p>
                              <p className="text-xs text-[#888]">Qty: {item.quantity}</p>
                            </div>
                            <p className="text-sm font-bold text-[#d4af37]">{menuItem ? formatRp(menuItem.price * item.quantity) : '—'}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="border-t border-[#333333]/50 pt-4 mt-4">
                  <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">Update Status</p>
                  <div className="flex flex-wrap gap-2">
                    {(['pending', 'preparing', 'ready', 'served'] as const).map(newStatus => (
                      <button
                        key={newStatus}
                        onClick={() => handleStatusChange(order.id, newStatus)}
                        disabled={order.status === newStatus}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                          order.status === newStatus
                            ? 'bg-[#2a2a2a] text-[#666] border border-[#333333] cursor-not-allowed'
                            : 'bg-[#2a2a2a] text-[#b0b0b0] border border-[#333333] hover:border-[#d4af37] hover:text-[#d4af37]'
                        }`}
                      >
                        {newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[#333333]/50">
                  <p className="text-xs text-[#666]">
                    Placed {new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · {elapsedLabel(order.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ icon, value, label }: any) {
  return (
    <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6 backdrop-blur-lg hover:border-[#d4af37]/40 hover:shadow-xl hover:shadow-[#d4af37]/10 transition-all duration-300 group">
      <div className="w-10 h-10 rounded-xl bg-[#d4af37]/15 flex items-center justify-center mb-4 group-hover:bg-[#d4af37]/30 group-hover:text-[#0a0a0a] transition text-[#d4af37]">
        {icon}
      </div>
      <p className="text-3xl font-bold font-serif text-[#f5f5f5] group-hover:text-[#d4af37] transition mb-1">{value}</p>
      <p className="text-sm text-[#888] uppercase tracking-wide font-medium group-hover:text-[#d4af37]/60 transition">{label}</p>
    </div>
  );
}
