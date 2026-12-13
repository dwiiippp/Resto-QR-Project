'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Clock, Smartphone, Star, MapPin, Utensils, 
  ChevronRight, Heart, Award, Truck, 
  Users, Coffee, ChefHat, MapPin as MapPinIcon,
  ArrowRight, Check, X, Menu, Loader2, Quote
} from 'lucide-react';

interface Restaurant {
  id: string;
  name: string;
  description: string;
  logo_url: string | null;
  address?: string;
  phone?: string;
  email?: string;
  opening_hours?: string;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available?: boolean;
  image_url?: string;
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
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showAll, setShowAll] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredTable, setHoveredTable] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: restData, error: restError } = await supabase
          .from('restaurants')
          .select('*')
          .single();

        if (restError) throw restError;
        setRestaurant(restData);

        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('*')
          .eq('available', true);

        if (menuError) throw menuError;
        setMenuItems(menuData || []);

        const { data: tableData, error: tableError } = await supabase
          .from('tables')
          .select('*')
          .order('table_number');

        if (tableError) throw tableError;
        setTables(tableData || []);
      } catch (err) {
        setError('Unable to load restaurant data. Please refresh the page.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSelectTable = (tableNumber: number) => {
    setSelectedTable(tableNumber);
    const table = tables.find(t => t.table_number === tableNumber);
    if (table) {
      setSelectedQR(table.qr_code_data_url);
    }
  };

  const categories = ['all', ...new Set(menuItems.map(m => m.category))];
  const filteredItems = activeCategory === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === activeCategory);
  
  const displayedItems = showAll ? filteredItems : filteredItems.slice(0, 6);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#b0b0b0] text-sm">Loading restaurant...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <X className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-400 mb-4 text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-[#d4af37] text-[#0a0a0a] rounded-lg font-semibold hover:bg-[#e6c547] transition"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]">
      {/* Navigation */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-[#0a0a0a]/95 backdrop-blur-md border-b border-[#333333] shadow-lg' : 'bg-transparent'
      }`}>
        <nav className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#c49a2a] rounded-lg flex items-center justify-center">
              <Utensils className="w-5 h-5 text-[#0a0a0a]" />
            </div>
            <span className="font-serif font-bold text-xl text-[#f5f5f5] hidden sm:block">
              {restaurant?.name || 'Restaurant'}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#about" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">About</a>
            <a href="#menu" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">Menu</a>
            <a href="#tables" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">Tables</a>
            <a href="#testimonials" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">Reviews</a>
            <a href="#contact" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">Contact</a>
          </div>
          <div className="flex items-center gap-4">
            <a href="/admin/login" className="hidden sm:block px-4 py-2 bg-[#2a2a2a] text-[#b0b0b0] rounded-lg text-sm font-medium border border-[#333333] hover:border-[#d4af37] hover:text-[#d4af37] transition">
              Login
            </a>
            {selectedTable && (
              <a 
                href={`/table/${tables.find(t => t.table_number === selectedTable)?.id}`}
                className="px-5 py-2.5 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-lg font-semibold text-sm hover:shadow-lg hover:shadow-[#d4af37]/30 transition"
              >
                Order Now
              </a>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="/images/interior.jpg" 
            alt="Restaurant interior" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/85 via-[#0a0a0a]/70 to-[#0a0a0a]/95"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#d4af37]/5 via-transparent to-transparent"></div>
        </div>

        <div className="relative z-10 px-6 py-32 max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-8 animate-fade-up">
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Est. 2024</span>
              <div className="w-1 h-1 bg-[#d4af37] rounded-full"></div>
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Premium Dining</span>
            </div>

            <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif font-bold leading-tight mb-6 animate-fade-up" style={{animationDelay: '0.1s'}}>
              {restaurant?.name || 'Golden Fork'}
            </h1>

            <p className="text-lg md:text-xl text-[#b0b0b0] max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-up" style={{animationDelay: '0.2s'}}>
              {restaurant?.description || 'Experience authentic Indonesian cuisine crafted with passion. Fresh ingredients, traditional recipes, and warm hospitality await you.'}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up" style={{animationDelay: '0.3s'}}>
              <a 
                href="#menu"
                className="px-8 py-4 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-lg font-semibold hover:shadow-xl hover:shadow-[#d4af37]/30 transition-all duration-300 group flex items-center gap-2 hover:scale-[1.02]"
              >
                Explore Menu
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
              </a>
              <a 
                href="#tables"
                className="px-8 py-4 bg-transparent border border-[#333333] text-[#f5f5f5] rounded-lg font-semibold hover:border-[#d4af37] hover:text-[#d4af37] hover:bg-[#1a1a1a] transition-all duration-300"
              >
                Reserve a Table
              </a>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 animate-fade-up" style={{animationDelay: '0.4s'}}>
              <StatCard icon={Heart} value="4.9" label="Rating" />
              <StatCard icon={Award} value="50+" label="Dishes" />
              <StatCard icon={Users} value="100+" label="Daily Guests" />
              <StatCard icon={ChefHat} value="15+" label="Years Exp." />
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
            <div className="w-6 h-10 border-2 border-[#333333] rounded-full flex justify-center pt-2">
              <div className="w-1.5 h-1.5 bg-[#d4af37] rounded-full animate-bounce" style={{animationDelay: '0.5s'}}></div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 px-6 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-6 w-fit">
                <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Our Story</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6 leading-tight">
                Tradition Meets Innovation
              </h2>
              <p className="text-lg text-[#b0b0b0] mb-6 leading-relaxed">
                Founded with a passion for authentic Indonesian flavors, our restaurant brings generations of family recipes to your table. Every dish tells a story of heritage, crafted with locally-sourced ingredients and time-honored techniques.
              </p>
              <p className="text-[#b0b0b0] mb-8 leading-relaxed">
                Our QR-based ordering system blends tradition with modern convenience — scan, order, and enjoy without the wait. Experience dining reimagined.
              </p>
              <div className="flex flex-wrap gap-4">
                <FeatureBadge icon={Coffee} text="Fresh Daily" />
                <FeatureBadge icon={Truck} text="Local Sourcing" />
                <FeatureBadge icon={Heart} text="Made with Love" />
              </div>
            </div>
            <div className="relative animate-fade-up" style={{animationDelay: '0.2s'}}>
              <div className="aspect-[4/3] rounded-2xl overflow-hidden relative">
                <img 
                  src="/images/hero.jpg" 
                  alt="Restaurant dining area" 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/60 to-transparent"></div>
              </div>
              <div className="absolute -bottom-6 -left-6 bg-[#d4af37] p-6 rounded-xl shadow-2xl">
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#0a0a0a] font-serif">4.9</p>
                  <p className="text-xs text-[#0a0a0a]/70 uppercase tracking-wide">Google Reviews</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="py-24 px-6 bg-[#111111]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-6 w-fit mx-auto">
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Our Menu</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4">Signature Dishes</h2>
            <p className="text-lg text-[#b0b0b0] max-w-2xl mx-auto">Handcrafted with premium ingredients and traditional recipes</p>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-3 mb-12 animate-fade-up" style={{animationDelay: '0.1s'}}>
            {categories.map((cat, idx) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${
                  activeCategory === cat
                    ? 'bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] shadow-lg shadow-[#d4af37]/30'
                    : 'bg-[#1a1a1a] text-[#b0b0b0] border border-[#333333] hover:border-[#d4af37] hover:text-[#d4af37]'
                }`}
                style={{animationDelay: `${idx * 0.05}s`}}
              >
                {cat === 'all' ? 'All Dishes' : cat}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
            {displayedItems.map((item, idx) => (
              <MenuCard 
                key={item.id} 
                item={item} 
                index={idx}
                imageMap={MENU_IMAGE_MAP}
              />
            ))}
          </div>

          {filteredItems.length === 0 && (
            <div className="text-center py-16 animate-fade-up">
              <Menu className="w-12 h-12 text-[#333333] mx-auto mb-4" />
              <p className="text-[#888]">No dishes available in this category</p>
            </div>
          )}

          {filteredItems.length > 6 && !showAll && (
            <div className="text-center mt-8 animate-fade-up" style={{animationDelay: '0.2s'}}>
              <button 
                onClick={() => setShowAll(true)}
                className="px-6 py-3 bg-[#d4af37] text-[#0a0a0a] rounded-xl font-semibold hover:bg-[#e6c547] transition"
              >
                View All Menu Items
              </button>
            </div>
          )}

          {showAll && filteredItems.length > 6 && (
            <div className="text-center mt-4 animate-fade-up" style={{animationDelay: '0.2s'}}>
              <button 
                onClick={() => setShowAll(false)}
                className="px-4 py-2 text-[#b0b0b0] text-sm hover:text-[#d4af37] transition"
              >
                Show Less
              </button>
            </div>
          )}

          <div className="text-center mt-12 animate-fade-up" style={{animationDelay: '0.2s'}}>
            <a href="#tables" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-lg font-semibold hover:shadow-xl hover:shadow-[#d4af37]/30 transition">
              Reserve Table to Order
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* Tables Section */}
      <section id="tables" className="py-24 px-6 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-6 w-fit mx-auto">
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Reservations</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4">Choose Your Table</h2>
            <p className="text-lg text-[#b0b0b0] max-w-2xl mx-auto">Select a table and scan the QR code to start ordering</p>
          </div>

          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 mb-12">
            {tables.map((table, idx) => (
              <TableButton
                key={table.id}
                table={table}
                selected={selectedTable === table.table_number}
                hovered={hoveredTable === table.table_number}
                onSelect={handleSelectTable}
                onHover={setHoveredTable}
                index={idx}
              />
            ))}
          </div>

          {selectedQR && (
            <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] rounded-2xl border border-[#333333] p-8 md:p-12 max-w-2xl mx-auto animate-fade-up shadow-2xl shadow-[#d4af37]/10">
              <div className="text-center mb-8">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-4">
                  <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Table Reserved</span>
                </div>
                <h3 className="text-5xl md:text-6xl font-serif font-bold text-[#d4af37] mb-2">Table {selectedTable}</h3>
                <p className="text-[#b0b0b0]">Your table is ready. Scan the QR code to view the full menu.</p>
              </div>
              <div className="bg-white p-6 rounded-xl mb-8 inline-block shadow-xl">
                <img src={selectedQR} alt={`Table ${selectedTable} QR Code`} className="w-48 h-48" />
              </div>
              <p className="text-sm text-[#888] mb-8">Open camera app and point at the code</p>
              <a
                href={`/table/${tables.find(t => t.table_number === selectedTable)?.id}`}
                className="inline-flex items-center justify-center gap-2 w-full bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] py-4 rounded-lg font-bold hover:shadow-xl hover:shadow-[#d4af37]/30 transition group"
              >
                Start Ordering
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-24 px-6 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-6 w-fit mx-auto">
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Testimonials</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4">What Our Guests Say</h2>
            <p className="text-lg text-[#b0b0b0] max-w-2xl mx-auto">Real experiences from real diners</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Sarah Wijaya', role: 'Food Blogger', text: 'The nasi goreng here is unmatched. The QR ordering made the experience seamless — no waiting for menus, just scan and order.', rating: 5 },
              { name: 'Budi Santoso', role: 'Regular Guest', text: 'Been coming here for years. The sate ayam is always perfectly charred, and the service is warm and attentive.', rating: 5 },
              { name: 'Maya Kusuma', role: 'First-time Visitor', text: 'Beautiful ambiance and incredible food. The digital ordering system is a game-changer for group dinners.', rating: 5 },
            ].map((t, idx) => (
              <div 
                key={idx}
                className="bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] border border-[#333333] rounded-2xl p-8 hover:border-[#d4af37]/40 transition-all duration-300 animate-fade-up"
                style={{animationDelay: `${idx * 0.1}s`}}
              >
                <Quote className="w-8 h-8 text-[#d4af37]/40 mb-4" />
                <p className="text-[#b0b0b0] leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-4 pt-4 border-t border-[#333333]">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#c49a2a] rounded-full flex items-center justify-center font-bold text-[#0a0a0a]">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-[#f5f5f5]">{t.name}</p>
                    <p className="text-xs text-[#888]">{t.role}</p>
                  </div>
                  <div className="ml-auto flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#d4af37] text-[#d4af37]" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-24 px-6 bg-[#111111]">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full mb-6 w-fit">
                <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider">Visit Us</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6">Visit Our Restaurant</h2>
              <p className="text-lg text-[#b0b0b0] mb-8 leading-relaxed">
                Experience the warmth of Indonesian hospitality in our elegant dining space. Perfect for intimate dinners, family gatherings, or business meetings.
              </p>
              <div className="space-y-6">
                <ContactItem icon={MapPinIcon} title="Address" text={restaurant?.address || 'Jl. Sudirman No. 123, Jakarta 10220'} />
                <ContactItem icon={Smartphone} title="Phone" text={restaurant?.phone || '+62 21 5555 1234'} />
                <ContactItem icon={Coffee} title="Hours" text={restaurant?.opening_hours || 'Daily 11:00 - 23:00'} />
                <ContactItem icon={Heart} title="Email" text={restaurant?.email || 'hello@goldenfork.id'} />
              </div>
            </div>
            <div className="animate-fade-up" style={{animationDelay: '0.2s'}}>
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a] border border-[#333333] relative">
                <img 
                  src="/images/interior.jpg" 
                  alt="Restaurant interior" 
                  className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity duration-500"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center p-8">
                    <div className="w-20 h-20 mx-auto mb-4 bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full flex items-center justify-center">
                      <MapPinIcon className="w-10 h-10 text-[#d4af37]" />
                    </div>
                    <p className="text-lg text-[#b0b0b0]">Find us on maps</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0a0a0a] border-t border-[#333333] px-6 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#c49a2a] rounded-lg flex items-center justify-center">
                  <Utensils className="w-5 h-5 text-[#0a0a0a]" />
                </div>
                <span className="font-serif font-bold text-xl text-[#f5f5f5]">{restaurant?.name || 'Golden Fork'}</span>
              </div>
              <p className="text-sm text-[#b0b0b0] leading-relaxed max-w-xs">
                {restaurant?.description || 'Authentic Indonesian cuisine crafted with passion. Fresh ingredients, traditional recipes, and warm hospitality.'}
              </p>
            </div>
            <div>
              <h4 className="font-serif font-bold text-lg mb-4 text-[#d4af37]">Quick Links</h4>
              <ul className="space-y-3 text-sm text-[#b0b0b0]">
                <li><a href="#about" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> About Us</a></li>
                <li><a href="#menu" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Menu</a></li>
                <li><a href="#tables" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Reserve Table</a></li>
                <li><a href="#contact" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-serif font-bold text-lg mb-4 text-[#d4af37]">Services</h4>
              <ul className="space-y-3 text-sm text-[#b0b0b0]">
                <li><a href="#" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Dine In</a></li>
                <li><a href="#" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Takeaway</a></li>
                <li><a href="/admin/login" className="hover:text-[#d4af37] transition flex items-center gap-2"><ChevronRight className="w-4 h-4" /> Admin Portal</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[#333333] pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-[#888]">&copy; {new Date().getFullYear()} {restaurant?.name || 'Golden Fork'}. All rights reserved.</p>
            <p className="text-sm text-[#888]">Powered by QR-Based Ordering System</p>
            <div className="flex gap-6">
              <a href="#" className="text-[#888] hover:text-[#d4af37] transition"><Heart className="w-5 h-5" /></a>
              <a href="#" className="text-[#888] hover:text-[#d4af37] transition"><Coffee className="w-5 h-5" /></a>
              <a href="#" className="text-[#888] hover:text-[#d4af37] transition"><MapPinIcon className="w-5 h-5" /></a>
            </div>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-up {
          animation: fade-up 0.8s ease-out forwards;
          opacity: 0;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce { animation: bounce 2s infinite; }
      `}</style>
    </div>
  );
}

// Components
function StatCard({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return (
    <div className="bg-[#1a1a1a]/30 border border-[#333333]/60 rounded-xl p-6 backdrop-blur-lg hover:border-[#d4af37]/80 hover:shadow-xl hover:shadow-[#d4af37]/40 transition-all duration-300 group">
      <div className="w-10 h-10 rounded-lg bg-[#d4af37]/15 flex items-center justify-center mb-4 group-hover:bg-[#d4af37]/30 transition">
        <Icon className="w-5 h-5 text-[#d4af37] group-hover:text-[#0a0a0a] transition" />
      </div>
      <p className="text-3xl font-bold font-serif text-[#f5f5f5] group-hover:text-[#d4af37] transition">{value}</p>
      <p className="text-sm text-[#888] uppercase tracking-wide font-medium group-hover:text-[#d4af37]/60 transition">{label}</p>
    </div>
  );
}

function FeatureBadge({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] border border-[#333333] rounded-lg hover:border-[#d4af37] transition">
      <Icon className="w-4 h-4 text-[#d4af37]" />
      <span className="text-sm font-medium text-[#f5f5f5]">{text}</span>
    </div>
  );
}

const MENU_IMAGE_MAP: Record<string, string> = {
  'Nasi Goreng Spesial': '/images/nasi-goreng.jpg',
  'Mie Goreng Jawa': '/images/mie-goreng.jpg',
  'Ayam Bakar Madu': '/images/ayam-bakar.jpg',
  'Sate Ayam': '/images/sate.jpg',
  'Gado-Gado': '/images/gado-gado.jpg',
  'Lumpia Semarang': '/images/lumpia.jpg',
  'Es Teh Manis': '/images/es-teh.jpg',
  'Es Jeruk': '/images/kopi.jpg',
  'Kopi Tubruk': '/images/kopi.jpg',
  'Pisang Goreng': '/images/pisang.jpg',
};

function MenuCard({ item, index, imageMap }: { item: any; index: number; imageMap: Record<string, string> }) {
  const itemImage = item.image_url || imageMap[item.name] || '';
  return (
    <article 
      className="group bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] rounded-2xl border border-[#333333] overflow-hidden hover:border-[#d4af37]/60 transition-all duration-500 hover:shadow-2xl hover:shadow-[#d4af37]/20 transform hover:-translate-y-2 animate-fade-up backdrop-blur-lg"
      style={{animationDelay: `${index * 0.08}s`}}
    >
      <div className="relative h-48 overflow-hidden">
        {itemImage ? (
          <img 
            src={itemImage} 
            alt={item.name} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2a2a2a] to-[#0a0a0a]">
            <Utensils className="w-12 h-12 text-[#333333]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/80 via-transparent to-transparent"></div>
        <div className="absolute bottom-4 left-4 right-4 flex justify-between">
          <span className="px-3 py-1 bg-[#0a0a0a]/80 backdrop-blur-sm rounded-full text-xs font-bold text-[#d4af37] uppercase tracking-wide">
            {item.category}
          </span>
          <Heart className="w-5 h-5 text-[#f87171] group-hover:opacity-100 group-hover:scale-125 transition-all opacity-0 duration-300" />
        </div>
      </div>
      <div className="p-6">
        <h3 className="font-serif font-bold text-lg mb-2 group-hover:text-[#d4af37] transition">{item.name}</h3>
        <p className="text-sm text-[#b0b0b0] mb-4 line-clamp-2 h-10">{item.description}</p>
        <div className="flex justify-between items-center pt-4 border-t border-[#333333]">
          <span className="text-[#d4af37] font-bold text-xl">Rp {Math.round(item.price / 100).toLocaleString('id-ID')}</span>
          <span className="px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold rounded-full border border-green-500/20">
            Available
          </span>
        </div>
      </div>
    </article>
  );
}

function TableButton({ table, selected, hovered, onSelect, onHover, index }: { 
  table: Table; 
  selected: boolean; 
  hovered: boolean;
  onSelect: (num: number) => void;
  onHover: (num: number | null) => void;
  index: number;
}) {
  return (
    <button
      onClick={() => onSelect(table.table_number)}
      onMouseEnter={() => onHover(table.table_number)}
      onMouseLeave={() => onHover(null)}
      className={`relative aspect-square rounded-xl border-2 transition-all duration-300 flex flex-col items-center justify-center group ${
        selected
          ? 'bg-gradient-to-br from-[#d4af37] to-[#c49a2a] border-[#d4af37] text-[#0a0a0a] shadow-xl shadow-[#d4af37]/30'
          : 'bg-[#1a1a1a] border-[#333333] text-[#f5f5f5] hover:border-[#d4af37] hover:bg-[#2a2a2a] hover:shadow-lg hover:shadow-[#d4af37]/10'
      }`}
      style={{animationDelay: `${index * 0.04}s`}}
    >
      <span className="text-3xl md:text-4xl font-bold font-serif transition-transform group-hover:scale-110">
        {table.table_number}
      </span>
      <span className={`text-xs font-semibold uppercase tracking-wider mt-2 transition-opacity ${
        selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
      }`}>
        {selected ? 'Selected' : 'Tap to select'}
      </span>
      {selected && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-[#d4af37] text-[#0a0a0a] rounded-full flex items-center justify-center animate-scale-in">
          <Check className="w-4 h-4" />
        </div>
      )}
    </button>
  );
}

function ContactItem({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="flex gap-4">
      <div className="w-12 h-12 bg-[#1a1a1a] border border-[#333333] rounded-xl flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-[#d4af37]" />
      </div>
      <div>
        <p className="text-xs text-[#888] uppercase tracking-wide font-semibold">{title}</p>
        <p className="text-[#f5f5f5]">{text}</p>
      </div>
    </div>
  );
}