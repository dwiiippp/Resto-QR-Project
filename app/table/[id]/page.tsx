'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { MENU_DATA, getMenuByCategory } from '@/lib/menu';
import { CartState, EMPTY_CART, addToCart, removeFromCart, calculateCartTotal, formatPrice } from '@/lib/cart';
import { OrderStore, PaymentMethod } from '@/lib/orderStore';

export default function TablePage({ params }: { params: { id: string } }) {
  const tableId = params.id;
  const [orderStore, setOrderStore] = useState<OrderStore | null>(null);
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [selectedCategory, setSelectedCategory] = useState<string>('Makanan');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cashier');
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  const [restaurantId, setRestaurantId] = useState<string>('');

  useEffect(() => {
    const fetchRestaurant = async () => {
      const { data, error } = await supabase.from('restaurants').select('id').single();
      if (!error && data) {
        setRestaurantId(data.id);
        setOrderStore(new OrderStore(data.id));
      }
    };
    fetchRestaurant();
  }, []);

  const menuItems = MENU_DATA;
  const categoryMap = menuItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof MENU_DATA>);
  const categories = Object.keys(categoryMap);
  const itemsInCategory = categoryMap[selectedCategory] || [];

  const handleAddToCart = (menuItemId: string) => {
    const item = MENU_DATA.find(m => m.id === menuItemId);
    if (item) {
      setCart(addToCart(cart, { menuItemId, name: item.name, price: item.price }));
    }
  };

  const handleRemoveFromCart = (menuItemId: string) => {
    setCart(removeFromCart(cart, menuItemId));
  };

  const handlePlaceOrder = async () => {
    if (cart.items.length === 0 || !orderStore) {
      alert('Keranjang kosong, tambahkan item terlebih dahulu');
      return;
    }

    setOrderPlaced(true);
    try {
      const order = await orderStore.createOrder({
        tableId,
        items: cart.items.map(item => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
        paymentMethod,
      });

      setCart(EMPTY_CART);
      alert(`Pesanan berhasil dibuat! ID: ${order.id}\nTotal: ${formatPrice(order.total)}`);
    } catch (error) {
      alert('Error creating order');
      console.error(error);
    } finally {
      setOrderPlaced(false);
    }
  };

  const total = calculateCartTotal(cart);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="bg-[#1a1a1a] text-[#f5f5f5] p-4 border-b border-[#333333]">
        <h1 className="text-3xl font-serif font-bold">Meja {params.id}</h1>
        <p className="text-sm text-[#b0b0b0]">Pesan makanan dan minuman di sini</p>
      </div>

      <div className="p-4 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Menu */}
        <div className="md:col-span-2">
          {/* Category Tabs */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-[#d4af37] text-[#0a0a0a]'
                    : 'bg-[#2a2a2a] text-[#f5f5f5] border border-[#333333] hover:bg-[#333333]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Menu Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {itemsInCategory.map(item => (
              <div key={item.id} className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-4">
                <h3 className="font-serif font-bold text-lg mb-1">{item.name}</h3>
                <p className="text-[#b0b0b0] text-sm mb-2">{item.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-[#d4af37] font-semibold">{formatPrice(item.price)}</span>
                  <button
                    onClick={() => handleAddToCart(item.id)}
                    disabled={!item.available}
                    className={`px-3 py-1 rounded text-white font-semibold transition ${
                      item.available
                        ? 'bg-[#d4af37] text-[#0a0a0a] hover:bg-[#e6c547]'
                        : 'bg-[#333333] cursor-not-allowed'
                    }`}
                  >
                    {item.available ? 'Tambah' : 'Habis'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-4 sticky top-4">
            <h2 className="text-2xl font-serif font-bold mb-4">Keranjang</h2>

            {/* Cart Items */}
            <div className="max-h-96 overflow-y-auto mb-4">
              {cart.items.length === 0 ? (
                <p className="text-[#b0b0b0] text-center py-8">Keranjang kosong</p>
              ) : (
                <div className="space-y-3">
                  {cart.items.map(item => (
                    <div key={item.menuItemId} className="border-b border-[#333333] pb-2">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-semibold text-sm">{item.name}</span>
                        <button
                          onClick={() => handleRemoveFromCart(item.menuItemId)}
                          className="text-[#f87171] text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex justify-between text-xs text-[#b0b0b0]">
                        <span>
                          {item.quantity}x @ {formatPrice(item.price)}
                        </span>
                        <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Total */}
            <div className="border-t border-[#333333] pt-3 mb-4">
              <div className="flex justify-between items-center font-bold text-lg">
                <span>Total:</span>
                <span className="text-[#d4af37]">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="mb-4 pb-4 border-b border-[#333333]">
              <label className="block text-sm font-semibold mb-2">Metode Pembayaran:</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full"
              >
                <option value="cashier">Kasir (Bayar di Tempat)</option>
                <option value="online">QRIS (Online)</option>
              </select>
            </div>

            {/* Place Order Button */}
            <button
              onClick={handlePlaceOrder}
              disabled={cart.items.length === 0 || orderPlaced}
              className={`w-full py-3 rounded font-bold text-[#0a0a0a] transition ${
                cart.items.length === 0 || orderPlaced
                  ? 'bg-[#333333] cursor-not-allowed'
                  : 'bg-[#d4af37] hover:bg-[#e6c547]'
              }`}
            >
              {orderPlaced ? 'Memproses...' : 'Pesan Sekarang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}