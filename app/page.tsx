'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { QRCodeSVG } from 'qrcode.react';

interface Restaurant {
  id: string;
  name: string;
  description: string;
  logo_url: string | null;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available?: boolean;
}

interface Table {
  id: string;
  table_number: number;
  qr_code_data_url: string;
}

export default function LandingPage() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [selectedQR, setSelectedQR] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch restaurant
        const { data: restData, error: restError } = await supabase
          .from('restaurants')
          .select('*')
          .single();

        if (restError) throw restError;
        setRestaurant(restData);

        // Fetch menu items
        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('*')
          .eq('available', true);

        if (menuError) throw menuError;
        setMenuItems(menuData || []);

        // Fetch tables
        const { data: tableData, error: tableError } = await supabase
          .from('tables')
          .select('*');

        if (tableError) throw tableError;
        setTables(tableData || []);
      } catch (err) {
        setError('Failed to load data. Please refresh the page.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSelectTable = async (tableNumber: number) => {
    setSelectedTable(tableNumber);
    const table = tables.find(t => t.table_number === tableNumber);
    if (table) {
      setSelectedQR(table.qr_code_data_url);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <p className="text-[#b0b0b0]">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  const categories = [...new Set(menuItems.map(m => m.category))];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]">
      {/* Header */}
      <header className="bg-[#1a1a1a] border-b border-[#333333] p-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-serif font-bold mb-2">{restaurant?.name || 'Restaurant'}</h1>
          <p className="text-[#b0b0b0]">{restaurant?.description}</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {/* QR Generator Section */}
        <section className="mb-12">
          <h2 className="text-3xl font-serif font-bold mb-6">Generate Table QR Code</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Table Selection */}
            <div>
              <label className="block text-sm font-semibold mb-4">Select Your Table</label>
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                  <button
                    key={num}
                    onClick={() => handleSelectTable(num)}
                    className={`py-3 px-4 rounded-lg font-semibold transition ${
                      selectedTable === num
                        ? 'bg-[#d4af37] text-[#0a0a0a]'
                        : 'bg-[#2a2a2a] border border-[#333333] text-[#f5f5f5] hover:bg-[#333333]'
                    }`}
                  >
                    Table {num}
                  </button>
                ))}
              </div>
            </div>

            {/* QR Display */}
            {selectedQR && (
              <div className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-6 flex flex-col items-center">
                <p className="text-sm text-[#b0b0b0] mb-4">Scan to Order</p>
                <img src={selectedQR} alt={`Table ${selectedTable} QR`} className="w-48 h-48" />
                <p className="text-sm text-[#b0b0b0] mt-4">Table {selectedTable}</p>
              </div>
            )}
          </div>
        </section>

        {/* Menu Section */}
        <section>
          <h2 className="text-3xl font-serif font-bold mb-8">Menu</h2>
          {categories.map(category => (
            <div key={category} className="mb-10">
              <h3 className="text-xl font-serif font-semibold text-[#d4af37] mb-6">{category}</h3>
              <div className="grid md:grid-cols-2 gap-6">
                {menuItems
                  .filter(m => m.category === category)
                  .map(item => (
                    <div key={item.id} className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-6">
                      <h4 className="text-lg font-serif font-semibold mb-2">{item.name}</h4>
                      <p className="text-sm text-[#b0b0b0] mb-3">{item.description}</p>
                      <p className="text-lg font-semibold text-[#d4af37]">
                        Rp {(item.price / 100).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </section>

        {/* CTA */}
        <section className="mt-12 text-center">
          <div className="bg-gradient-to-r from-[#1a1a1a] to-[#2a2a1a] rounded-lg border border-[#333333] p-8">
            <h3 className="text-2xl font-serif font-bold mb-4">Ready to Order?</h3>
            <p className="text-[#b0b0b0] mb-6">Select your table above and scan the QR code with your phone</p>
            {selectedTable ? (
              <a
                href={`/table/${tables.find(t => t.table_number === selectedTable)?.id}`}
                className={`inline-block px-8 py-3 rounded-lg font-semibold transition ${
                  selectedTable
                    ? 'bg-[#d4af37] text-[#0a0a0a] hover:bg-[#e6c547]'
                    : 'bg-[#333333] text-[#b0b0b0] cursor-not-allowed'
                }`}
              >
                Start Ordering
              </a>
            ) : (
              <div className="mt-4 text-sm text-[#888]">Select a table first</div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] border-t border-[#333333] p-6 mt-12">
        <div className="max-w-6xl mx-auto text-center text-[#b0b0b0] text-sm">
          <p>&copy; 2026 {restaurant?.name || 'Restaurant'}. All rights reserved.</p>
          <p>
            <a href="/admin/login" className="text-[#d4af37] hover:text-[#e6c547]">
              Admin Login
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}