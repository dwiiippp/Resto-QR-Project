'use client';

import { useState } from 'react';
import { MENU_DATA, getMenuByCategory } from '@/lib/menu';
import { CartState, EMPTY_CART, addToCart, removeFromCart, calculateCartTotal, formatPrice } from '@/lib/cart';
import { OrderStore, PaymentMethod } from '@/lib/orderStore';

const orderStore = new OrderStore();
const categoryMap = getMenuByCategory();

export default function TablePage({ params }: { params: { id: string } }) {
  const tableId = params.id;
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [selectedCategory, setSelectedCategory] = useState<string>('Makanan');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cashier');
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);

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

  const handlePlaceOrder = () => {
    if (cart.items.length === 0) {
      alert('Keranjang kosong, tambahkan item terlebih dahulu');
      return;
    }

    const order = orderStore.createOrder({
      tableId,
      items: cart.items.map(item => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
      paymentMethod,
    });

    setOrderPlaced(true);
    setCart(EMPTY_CART);
    setTimeout(() => {
      alert(`Pesanan berhasil dibuat! ID: ${order.id}\nTotal: ${formatPrice(order.total)}`);
      setOrderPlaced(false);
    }, 500);
  };

  const total = calculateCartTotal(cart);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4">
        <h1 className="text-3xl font-bold">Meja {tableId}</h1>
        <p className="text-sm">Pesan makanan dan minuman di sini</p>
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
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-800 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Menu Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {itemsInCategory.map(item => (
              <div key={item.id} className="bg-white rounded-lg shadow p-4">
                <h3 className="font-bold text-lg mb-1">{item.name}</h3>
                <p className="text-gray-600 text-sm mb-2">{item.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-blue-600 font-semibold">{formatPrice(item.price)}</span>
                  <button
                    onClick={() => handleAddToCart(item.id)}
                    disabled={!item.available}
                    className={`px-3 py-1 rounded text-white font-semibold transition ${
                      item.available
                        ? 'bg-green-500 hover:bg-green-600'
                        : 'bg-gray-400 cursor-not-allowed'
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
          <div className="bg-white rounded-lg shadow p-4 sticky top-4">
            <h2 className="text-2xl font-bold mb-4">Keranjang</h2>

            {/* Cart Items */}
            <div className="max-h-96 overflow-y-auto mb-4">
              {cart.items.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Keranjang kosong</p>
              ) : (
                <div className="space-y-3">
                  {cart.items.map(item => (
                    <div key={item.menuItemId} className="border-b pb-2">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-semibold text-sm">{item.name}</span>
                        <button
                          onClick={() => handleRemoveFromCart(item.menuItemId)}
                          className="text-red-500 text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex justify-between text-xs text-gray-600">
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
            <div className="border-t pt-3 mb-4">
              <div className="flex justify-between items-center font-bold text-lg">
                <span>Total:</span>
                <span className="text-blue-600">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="mb-4 pb-4 border-b">
              <label className="block text-sm font-semibold mb-2">Metode Pembayaran:</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              >
                <option value="cashier">Kasir (Bayar di Tempat)</option>
                <option value="online">QRIS (Online)</option>
              </select>
            </div>

            {/* Place Order Button */}
            <button
              onClick={handlePlaceOrder}
              disabled={cart.items.length === 0 || orderPlaced}
              className={`w-full py-3 rounded font-bold text-white transition ${
                cart.items.length === 0 || orderPlaced
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-green-500 hover:bg-green-600'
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
