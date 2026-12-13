'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { 
  LogOut, TrendingUp, DollarSign, Users, ChefHat, Plus, 
  Edit2, Trash2, AlertCircle, X, Loader2, Search, 
  Calendar, ArrowUpRight, Menu as MenuIcon
} from 'lucide-react';

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  image_url?: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'cashier';
  created_at: string;
}

interface Order {
  id: string;
  total: number;
  created_at: string;
  status: string;
}

type Tab = 'reports' | 'menu' | 'staff';

const CATEGORIES = ['Nasi Goreng', 'Mie Goreng', 'Ayam Bakar', 'Gado-Gado', 'Lumpia', 'Minuman'];
const STATUS_OPTIONS = ['pending', 'preparing', 'ready', 'served', 'cancelled'];

function formatRp(cents: number) {
  return `Rp ${Math.round(cents / 100).toLocaleString('id-ID')}`;
}

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('reports');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restaurantId, setRestaurantId] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month'>('today');

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', price: '', category: 'Nasi Goreng' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [showStaffForm, setShowStaffForm] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '', role: 'cashier' as 'cashier' | 'admin' });
  const [staffFormErrors, setStaffFormErrors] = useState<Record<string, string>>({});

  const [menuSearch, setMenuSearch] = useState('');
  const [staffSearch, setStaffSearch] = useState('');

  const loadOrders = async (rid: string) => {
    const { data } = await supabase.from('orders').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false });
    if (data) setOrders(data);
  };

  const loadMenuItems = async (rid: string) => {
    const { data } = await supabase.from('menu_items').select('*').eq('restaurant_id', rid).order('category');
    if (data) setMenuItems(data);
  };

  const loadStaff = async (rid: string) => {
    const { data } = await supabase.from('staff').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false });
    if (data) setStaff(data);
  };

  const loadData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/admin/login'); return; }
      const { data: restData } = await supabase.from('restaurants').select('id').single();
      if (restData) {
        setRestaurantId(restData.id);
        await Promise.all([loadOrders(restData.id), loadMenuItems(restData.id), loadStaff(restData.id)]);
      }
    } catch (err) {
      setError('Failed to load dashboard. Please refresh.');
      console.error(err);
    } finally { setLoading(false); }
  }, [router]);

  useEffect(() => { loadData(); }, [loadData]);

  const validateMenuForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Item name required';
    if (!formData.price || parseFloat(formData.price) <= 0) errors.price = 'Valid price required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStaffForm = () => {
    const errors: Record<string, string> = {};
    if (!staffForm.name.trim()) errors.name = 'Full name required';
    if (!staffForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffForm.email)) errors.email = 'Valid email required';
    if (!editingStaff && (!staffForm.password || staffForm.password.length < 6)) errors.password = 'Password min 6 characters';
    setStaffFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveMenuItem = async () => {
    if (!validateMenuForm()) return;
    try {
      setUploadingImage(true);
      const priceInCents = Math.round(parseFloat(formData.price) * 100);
      let imageUrl = editingItem?.image_url || null;

      if (imageFile) {
        const fileName = `${restaurantId}/${Date.now()}-${imageFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from('menu-images')
          .upload(fileName, imageFile, { upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('menu-images').getPublicUrl(fileName);
        imageUrl = data.publicUrl;
      }

      const payload = { name: formData.name.trim(), description: formData.description.trim(), price: priceInCents, category: formData.category, available: true, image_url: imageUrl };
      if (editingItem) {
        const { error } = await supabase.from('menu_items').update(payload).eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('menu_items').insert({ ...payload, restaurant_id: restaurantId });
        if (error) throw error;
      }
      await loadMenuItems(restaurantId);
      resetMenuForm();
    } catch (err: any) {
      setError(err.message || 'Failed to save menu item');
      console.error(err);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!confirm('Delete this menu item?')) return;
    try {
      const { error } = await supabase.from('menu_items').delete().eq('id', itemId);
      if (error) throw error;
      await loadMenuItems(restaurantId);
    } catch (err) { setError('Failed to delete item'); console.error(err); }
  };

  const resetMenuForm = () => { setEditingItem(null); setFormData({ name: '', description: '', price: '', category: 'Nasi Goreng' }); setFormErrors({}); setImageFile(null); setImagePreview(''); };

  const handleSaveStaff = async () => {
    if (!validateStaffForm()) return;
    try {
      if (editingStaff) {
        const { error } = await supabase.from('staff').update({ name: staffForm.name.trim(), email: staffForm.email.trim(), role: staffForm.role }).eq('id', editingStaff.id);
        if (error) throw error;
        await loadStaff(restaurantId);
        resetStaffForm();
      } else {
        const { data: authData, error: authError } = await supabase.auth.signUp({ email: staffForm.email, password: staffForm.password });
        if (authError) throw authError;
        if (authData.user) {
          const { error: staffError } = await supabase.from('staff').insert({
            user_id: authData.user.id,
            restaurant_id: restaurantId,
            name: staffForm.name.trim(),
            email: staffForm.email.trim(),
            role: staffForm.role,
          });
          if (staffError) throw staffError;
          await loadStaff(restaurantId);
          resetStaffForm();
        }
      }
    } catch (err: any) { setError(err.message || 'Failed to save staff'); console.error(err); }
  };

  const resetStaffForm = () => { setEditingStaff(null); setShowStaffForm(false); setStaffForm({ name: '', email: '', password: '', role: 'cashier' }); setStaffFormErrors({}); };

  const handleDeleteStaff = async (staffId: string) => {
    if (!confirm('Delete staff member? Cannot be undone.')) return;
    try {
      const { error } = await supabase.from('staff').delete().eq('id', staffId);
      if (error) throw error;
      await loadStaff(restaurantId);
    } catch (err) { setError('Failed to delete staff'); console.error(err); }
  };

  const handleLogout = async () => { await supabase.auth.signOut(); router.push('/admin/login'); };

  const now = new Date();
  const filteredOrders = orders.filter(o => {
    const orderDate = new Date(o.created_at);
    if (dateRange === 'today') return orderDate.toDateString() === now.toDateString();
    if (dateRange === 'week') return orderDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (dateRange === 'month') return orderDate >= new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    return true;
  });

  const totalRevenue = filteredOrders.reduce((sum, o) => sum + o.total, 0);
  const orderCount = filteredOrders.length;
  const avgOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

  const statusCounts = STATUS_OPTIONS.reduce((acc, status) => {
    acc[status] = filteredOrders.filter(o => o.status === status).length;
    return acc;
  }, {} as Record<string, number>);

  const topItems = [...menuItems].sort((a, b) => b.price - a.price).slice(0, 5);

  const filteredMenuItems = menuItems.filter(item =>
    item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
    item.category.toLowerCase().includes(menuSearch.toLowerCase())
  );

  const filteredStaff = staff.filter(member =>
    member.name.toLowerCase().includes(staffSearch.toLowerCase()) ||
    member.email.toLowerCase().includes(staffSearch.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#b0b0b0] text-sm font-medium">Loading dashboard...</p>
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
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#f5f5f5] tracking-tight">Owner Dashboard</h1>
              <p className="text-sm text-[#a0a0a0] mt-1">Business analytics · Menu & Staff management</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleLogout} className="hidden sm:flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl text-sm font-semibold hover:bg-red-500/20 transition">
                <LogOut className="w-4 h-4" /> Logout
              </button>
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 bg-[#2a2a2a] text-[#b0b0b0] border border-[#333333] rounded-xl hover:border-[#d4af37] hover:text-[#d4af37] transition">
                <MenuIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden pb-4 border-b border-[#333333]/60">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {(['reports', 'menu', 'staff'] as const).map(tab => (
                  <button key={tab} onClick={() => { setActiveTab(tab); setMobileMenuOpen(false); }} className={`flex-shrink-0 px-4 py-2 font-semibold text-sm transition rounded-lg capitalize ${activeTab === tab ? 'bg-[#d4af37] text-[#0a0a0a]' : 'bg-[#1a1a1a] text-[#888] border border-[#333333] hover:border-[#d4af37]'}`}>{tab}</button>
                ))}
              </div>
            </div>
          )}

          <div className="hidden md:block border-t border-[#333333]/60">
            <div className="flex gap-1">
              {(['reports', 'menu', 'staff'] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-4 font-semibold text-sm transition border-b-2 capitalize ${activeTab === tab ? 'border-[#d4af37] text-[#d4af37]' : 'border-transparent text-[#888] hover:text-[#b0b0b0]'}`}>
                  {tab === 'reports' && <TrendingUp className="w-4 h-4 inline mr-2 -ml-1" />}
                  {tab === 'menu' && <ChefHat className="w-4 h-4 inline mr-2 -ml-1" />}
                  {tab === 'staff' && <Users className="w-4 h-4 inline mr-2 -ml-1" />}
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8 pb-16">
        {error && (
          <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
            <button onClick={() => setError('')} className="ml-auto text-red-400/60 hover:text-red-400">×</button>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center gap-4 bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-xl p-4">
              <span className="text-xs font-semibold text-[#888] uppercase tracking-wider">Period:</span>
              {(['today', 'week', 'month'] as const).map(period => (
                <button key={period} onClick={() => setDateRange(period)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${dateRange === period ? 'bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] shadow-lg shadow-[#d4af37]/30' : 'bg-[#0a0a0a] text-[#a0a0a0] border border-[#333333] hover:border-[#d4af37] hover:text-[#d4af37]'}`}>
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard icon={<DollarSign className="w-5 h-5" />} value={formatRp(totalRevenue)} label="Total Revenue" />
              <StatCard icon={<TrendingUp className="w-5 h-5" />} value={orderCount.toString()} label="Total Orders" />
              <StatCard icon={<Calendar className="w-5 h-5" />} value={formatRp(avgOrderValue)} label="Avg Order Value" />
              <StatCard icon={<Users className="w-5 h-5" />} value={menuItems.length.toString()} label="Menu Items" />
            </div>

            <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6">
              <h3 className="text-lg font-serif font-semibold text-[#f5f5f5] mb-6">Order Status</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {STATUS_OPTIONS.map(status => (
                  <div key={status} className="text-center p-4 bg-[#0a0a0a]/50 rounded-xl border border-[#333333]/40 hover:border-[#d4af37]/40 transition">
                    <p className="text-3xl font-bold text-[#d4af37]">{statusCounts[status] || 0}</p>
                    <p className="text-xs text-[#888] uppercase tracking-wider mt-1 capitalize">{status}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6">
                <h3 className="text-lg font-serif font-semibold text-[#f5f5f5] mb-4 flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-[#d4af37]" /> Top Items by Price
                </h3>
                <div className="space-y-3">
                  {topItems.map((item, idx) => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-[#0a0a0a]/50 rounded-xl border border-[#333333]/40 hover:border-[#d4af37]/40 transition">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg bg-[#d4af37]/15 flex items-center justify-center text-xs font-bold text-[#d4af37]">{idx + 1}</span>
                        <div>
                          <p className="font-medium text-[#f5f5f5]">{item.name}</p>
                          <p className="text-xs text-[#888] capitalize">{item.category}</p>
                        </div>
                      </div>
                      <p className="text-[#d4af37] font-bold">{formatRp(item.price)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6">
                <h3 className="text-lg font-serif font-semibold text-[#f5f5f5] mb-4">Recent Orders</h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {filteredOrders.slice(0, 10).map(order => (
                    <div key={order.id} className="flex justify-between items-center p-3 bg-[#0a0a0a]/50 rounded-xl border border-[#333333]/40 hover:border-[#d4af37]/40 transition">
                      <div>
                        <p className="font-medium text-[#f5f5f5] text-sm">Order #{order.id.slice(0, 8)}</p>
                        <p className="text-xs text-[#888]">{new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#d4af37] font-bold text-sm">{formatRp(order.total)}</p>
                        <span className="text-xs px-2 py-0.5 rounded-full inline-block mt-1 capitalize bg-yellow-500/20 text-yellow-400">{order.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-[#f5f5f5]">Menu Management</h2>
                <p className="text-sm text-[#a0a0a0] mt-1">{menuItems.length} items</p>
              </div>
              <div className="relative max-w-xs w-full">
                <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666]" />
                <input type="text" placeholder="Search menu items..." value={menuSearch} onChange={e => setMenuSearch(e.target.value)} className="w-full pl-11 pr-4 py-2.5 bg-[#1a1a1a] border border-[#333333] rounded-xl text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition" />
              </div>
            </div>

            <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6">
              <h3 className="text-lg font-serif font-semibold text-[#f5f5f5] mb-4 flex items-center gap-2">
                {editingItem ? <>Edit Menu Item</> : <><Plus className="w-4 h-4" /> Add New Item</>}
              </h3>
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Item Name <span className="text-red-400">*</span></label>
                  <input type="text" placeholder="e.g., Nasi Goreng Spesial" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className={`w-full bg-[#0a0a0a]/90 border rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition ${formErrors.name ? 'border-red-500/50' : 'border-[#333333]'}`} />
                  {formErrors.name && <p className="text-red-400 text-xs mt-1">{formErrors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Category</label>
                  <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="w-full bg-[#0a0a0a]/90 border border-[#333333] rounded-xl px-4 py-3 text-[#f5f5f5] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition">
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Description</label>
                  <textarea placeholder="Describe the dish..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} className="w-full bg-[#0a0a0a]/90 border border-[#333333] rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition resize-none" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Price (Rp) <span className="text-red-400">*</span></label>
                  <input type="number" min="0" step="1000" placeholder="e.g., 25000" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} className={`w-full md:w-1/2 bg-[#0a0a0a]/90 border rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition ${formErrors.price ? 'border-red-500/50' : 'border-[#333333]'}`} />
                  {formErrors.price && <p className="text-red-400 text-xs mt-1">{formErrors.price}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Photo</label>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setImageFile(file);
                            const reader = new FileReader();
                            reader.onload = (evt) => setImagePreview(evt.target?.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                        disabled={uploadingImage}
                        className="w-full bg-[#0a0a0a]/90 border border-[#333333] rounded-xl px-4 py-3 text-[#f5f5f5] text-sm cursor-pointer hover:border-[#d4af37] transition disabled:opacity-50"
                      />
                    </div>
                    {(imagePreview || editingItem?.image_url) && (
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#d4af37]/30 bg-[#0a0a0a]">
                        <img src={imagePreview || editingItem?.image_url} alt="preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[#333333]/50">
                <button onClick={handleSaveMenuItem} disabled={uploadingImage} className="px-6 py-3 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-xl font-bold hover:shadow-lg hover:shadow-[#d4af37]/25 transition disabled:opacity-50 flex items-center gap-2">
                  {uploadingImage && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingItem ? 'Update Item' : 'Create Item'}
                </button>
                {editingItem && <button onClick={resetMenuForm} disabled={uploadingImage} className="px-6 py-3 bg-[#2a2a2a] text-[#b0b0b0] border border-[#333333] rounded-xl font-bold hover:border-[#d4af37] hover:text-[#d4af37] transition disabled:opacity-50">Cancel</button>}
              </div>
            </div>

            <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl overflow-hidden">
              {filteredMenuItems.length === 0 ? (
                <div className="p-12 text-center">
                  <ChefHat className="w-12 h-12 text-[#333333] mx-auto mb-4" />
                  <p className="text-[#888] text-lg font-serif">No menu items</p>
                </div>
              ) : (
                <div className="divide-y divide-[#333333]/40">
                  {filteredMenuItems.map(item => (
                    <div key={item.id} className="p-4 hover:bg-[#d4af37]/5 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#f5f5f5]">{item.name}</p>
                          <p className="text-sm text-[#888] mt-1">{item.description}</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <span className="text-xs bg-[#2a2a2a] text-[#b0b0b0] px-2 py-1 rounded-lg border border-[#333333]">{item.category}</span>
                            <span className="text-xs bg-[#d4af37]/15 text-[#d4af37] px-2 py-1 rounded-lg font-semibold">{formatRp(item.price)}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => { setEditingItem(item); setFormData({ name: item.name, description: item.description || '', price: String(Math.round(item.price / 100)), category: item.category }); if (item.image_url) setImagePreview(item.image_url); }} className="p-2.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-xl hover:bg-blue-500/20 transition">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteMenuItem(item.id)} className="p-2.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'staff' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-[#f5f5f5]">Staff Management</h2>
                <p className="text-sm text-[#a0a0a0] mt-1">{staff.length} team members</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666]" />
                  <input type="text" placeholder="Search staff..." value={staffSearch} onChange={e => setStaffSearch(e.target.value)} className="w-full pl-11 pr-4 py-2.5 bg-[#1a1a1a] border border-[#333333] rounded-xl text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition" />
                </div>
                <button onClick={() => { setEditingStaff(null); setStaffForm({ name: '', email: '', password: '', role: 'cashier' }); setShowStaffForm(!showStaffForm); }} className="px-4 py-2.5 bg-[#d4af37] text-[#0a0a0a] rounded-xl font-semibold text-sm flex items-center gap-2 hover:shadow-lg hover:shadow-[#d4af37]/25 transition min-h-[44px]">
                  <Plus className="w-4 h-4" /> {showStaffForm ? 'Cancel' : 'Add Staff'}
                </button>
              </div>
            </div>

            {showStaffForm && (
              <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl p-6">
                <h3 className="text-lg font-serif font-semibold text-[#f5f5f5] mb-4 flex items-center gap-2">
                  {editingStaff ? <>Edit Staff Member</> : <><Plus className="w-4 h-4" /> Add New Staff</>}
                </h3>
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Full Name <span className="text-red-400">*</span></label>
                    <input type="text" placeholder="Name" value={staffForm.name} onChange={e => setStaffForm({ ...staffForm, name: e.target.value })} className={`w-full bg-[#0a0a0a]/90 border rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition ${staffFormErrors.name ? 'border-red-500/50' : 'border-[#333333]'}`} />
                    {staffFormErrors.name && <p className="text-red-400 text-xs mt-1">{staffFormErrors.name}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Email <span className="text-red-400">*</span></label>
                    <input type="email" placeholder="email@example.com" value={staffForm.email} onChange={e => setStaffForm({ ...staffForm, email: e.target.value })} className={`w-full bg-[#0a0a0a]/90 border rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition ${staffFormErrors.email ? 'border-red-500/50' : 'border-[#333333]'}`} />
                    {staffFormErrors.email && <p className="text-red-400 text-xs mt-1">{staffFormErrors.email}</p>}
                  </div>

                  {!editingStaff && (
                    <div>
                      <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Password <span className="text-red-400">*</span></label>
                      <input type="password" placeholder="Min 6 characters" value={staffForm.password} onChange={e => setStaffForm({ ...staffForm, password: e.target.value })} className={`w-full bg-[#0a0a0a]/90 border rounded-xl px-4 py-3 text-[#f5f5f5] placeholder-[#555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition ${staffFormErrors.password ? 'border-red-500/50' : 'border-[#333333]'}`} />
                      {staffFormErrors.password && <p className="text-red-400 text-xs mt-1">{staffFormErrors.password}</p>}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider">Role</label>
                    <select value={staffForm.role} onChange={e => setStaffForm({ ...staffForm, role: e.target.value as 'cashier' | 'admin' })} className="w-full bg-[#0a0a0a]/90 border border-[#333333] rounded-xl px-4 py-3 text-[#f5f5f5] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition">
                      <option value="cashier">Cashier — Order handling</option>
                      <option value="admin">Admin — Full access</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-[#333333]/50">
                  <button onClick={handleSaveStaff} className="px-6 py-3 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-xl font-bold hover:shadow-lg hover:shadow-[#d4af37]/25 transition flex items-center gap-2">
                    {editingStaff ? 'Save Changes' : 'Create Account'}
                  </button>
                  <button onClick={resetStaffForm} className="px-6 py-3 bg-[#2a2a2a] text-[#b0b0b0] border border-[#333333] rounded-xl font-bold hover:border-[#d4af37] hover:text-[#d4af37] transition">Cancel</button>
                </div>
              </div>
            )}

            <div className="bg-[#1a1a1a]/50 border border-[#333333]/60 rounded-2xl overflow-hidden">
              {filteredStaff.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-12 h-12 text-[#333333] mx-auto mb-4" />
                  <p className="text-[#888] text-lg font-serif">No staff members</p>
                </div>
              ) : (
                <div className="divide-y divide-[#333333]/40">
                  {filteredStaff.map(member => (
                    <div key={member.id} className="p-4 hover:bg-[#d4af37]/5 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d4af37] to-[#c49a2a] flex items-center justify-center font-bold text-[#0a0a0a]">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-[#f5f5f5]">{member.name}</p>
                            <p className="text-sm text-[#888]">{member.email}</p>
                            <span className={`text-xs px-3 py-1 rounded-full font-semibold inline-block mt-1 ${member.role === 'admin' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                              {member.role}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => { setEditingStaff(member); setStaffForm({ name: member.name, email: member.email, password: '', role: member.role }); setShowStaffForm(true); }} className="p-2.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-xl hover:bg-blue-500/20 transition">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteStaff(member.id)} className="p-2.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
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
