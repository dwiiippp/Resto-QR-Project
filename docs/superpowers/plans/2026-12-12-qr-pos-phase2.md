# QR POS Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Supabase database persistence, admin authentication, professional landing page, and dark-gold restaurant styling.

**Architecture:** 
- Supabase PostgreSQL for persistent menu, orders, admins, and sessions
- Pre-generated QR codes for tables 1-10 (stored as base64 data URLs)
- Next.js App Router with auth middleware for `/admin` routes
- Landing page displays restaurant profile, featured menu, QR generator
- OrderStore refactored to query Supabase instead of in-memory state
- DESIGN.md tokens applied throughout for dark theme

**Tech Stack:** Next.js 14, Supabase (@supabase/supabase-js), Auth Helpers, qrcode.react, TailwindCSS

**Spec:** `docs/superpowers/specs/2026-12-12-qr-pos-phase2-design.md`

---

## Global Constraints

- Supabase free tier: 500MB DB, auth included
- Database: PostgreSQL with RLS (Row Level Security)
- Tables to implement: restaurants, menu_items, orders, order_items, admin_sessions, tables
- Pre-generated QRs: 10 tables (1-10), stored as `qr_code_data_url` (base64)
- Auth: Supabase Auth (email/password) + session middleware
- Design: Dark bg `#0a0a0a`, gold accents `#d4af37`, serif headers, sans body (see DESIGN.md)
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Mobile-first responsive, keyboard-accessible

## Review Focus

1. **Empty/missing menu items:** When a restaurant has no menu, the landing page and ordering page should not crash; show "Menu unavailable" message.
2. **QR code generation fails:** If QR pre-generation fails during setup, the system should still boot (log error, skip QR generation, let admin add manually later).
3. **Auth token expires:** Sessions should respect expiry; expired sessions redirect to login, not hang.
4. **Concurrent order updates:** Two admins updating the same order simultaneously should not cause data loss (use DB timestamps, last-write-wins or conflict resolution).
5. **Database disconnection:** If Supabase is unavailable, pages should show error message, not blank screen.

---

## File Structure

```
lib/
  supabase.ts              -- Supabase client & server helpers
  auth.ts                  -- Auth functions (login, logout, verify session)
  orderStore.ts            -- REFACTOR: in-memory → Supabase queries
  menu.ts                  -- UNCHANGED: menu constants (menu_items table schema mirror)

middleware.ts              -- Auth middleware for /admin routes

app/
  page.tsx                 -- REWRITE: landing page (restaurant profile + QR generator)
  globals.css              -- UPDATE: apply DESIGN.md tokens
  admin/
    login/
      page.tsx             -- NEW: login form
    page.tsx               -- UPDATE: fetch orders from Supabase
  table/
    [id]/
      page.tsx             -- UPDATE: fetch menu from Supabase

__tests__/
  supabase-setup.test.ts   -- Verify Supabase schema & seed data
  auth.test.ts             -- Login, session, logout
  orderStore-db.test.ts    -- OrderStore using Supabase backend
  landing-page.test.ts     -- Landing page renders QR generator
```

---

## Task 1: Supabase Project Setup & Schema

**Files:**
- Create: `lib/supabase.ts`
- Create: `docs/supabase-schema.sql` (reference, not committed to code)
- Modify: `.env.local` (manual step by user)

**Interfaces:**
- Produces:
  - `createClient()` → Supabase client (browser-safe, with anon key)
  - `createServiceClient()` → Supabase admin client (server-side, with service role key)
  - Both exported from `lib/supabase.ts` for use in other tasks

**Steps:**

- [ ] **Step 1: Create Supabase project manually**

Go to `supabase.com`, create project. Note: `NEXT_PUBLIC_SUPABASE_URL` (the API URL) and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public key for clients). Also get `SUPABASE_SERVICE_ROLE_KEY` (private, server-side only).

- [ ] **Step 2: Document the SQL schema**

Create `docs/supabase-schema.sql` with the following schema (do NOT apply yet):

```sql
-- Restaurants (single-restaurant setup)
CREATE TABLE public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Menu Items
CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price INT NOT NULL,
  category TEXT NOT NULL,
  available BOOLEAN DEFAULT true,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Tables (pre-generated QR codes)
CREATE TABLE public.tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number INT NOT NULL,
  qr_code_data_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE (restaurant_id, table_number)
);

-- Orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_id uuid NOT NULL REFERENCES public.tables(id),
  status TEXT DEFAULT 'pending',
  payment_method TEXT NOT NULL,
  paid BOOLEAN DEFAULT false,
  total INT NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Order Items
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id uuid NOT NULL REFERENCES public.menu_items(id),
  quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Admin Sessions
CREATE TABLE public.admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id),
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies (permissive for MVP, can be tightened)
CREATE POLICY "Everyone can read restaurants" ON public.restaurants FOR SELECT USING (true);
CREATE POLICY "Everyone can read menu_items" ON public.menu_items FOR SELECT USING (true);
CREATE POLICY "Everyone can read tables" ON public.tables FOR SELECT USING (true);
CREATE POLICY "Anyone can read orders" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Admins can insert/update/delete orders" ON public.orders USING (auth.role() = 'authenticated');
```

Apply this manually in Supabase SQL editor.

- [ ] **Step 3: Create `lib/supabase.ts`**

```typescript
// Browser client (uses anon key, public)
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server client (uses service role key, private)
let serviceClient: ReturnType<typeof createClient> | null = null;

export function getServiceClient() {
  if (!serviceClient) {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    serviceClient = createClient(supabaseUrl, serviceRoleKey);
  }
  return serviceClient;
}
```

- [ ] **Step 4: Create `.env.local` with Supabase keys**

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxx...
```

(User fills in real values from their Supabase project.)

- [ ] **Step 5: Verify clients can instantiate (manual test)**

```bash
node -e "require('./lib/supabase.ts'); console.log('Supabase client loaded');"
```

---

## Task 2: Seed Restaurant & Pre-Generate QR Codes

**Files:**
- Create: `scripts/seed-supabase.ts`
- Modify: `package.json` (add seed script)

**Interfaces:**
- Uses: `getServiceClient()` from `lib/supabase.ts`
- Produces: 1 restaurant, 10 tables with pre-generated QR data URLs in `tables` table

**Steps:**

- [ ] **Step 1: Install qrcode.react**

```bash
npm install qrcode.react
```

- [ ] **Step 2: Create seed script `scripts/seed-supabase.ts`**

Script should:
1. Connect as service client
2. Insert 1 restaurant (name="Demo Restaurant", description="Restaurant POS Demo")
3. For tables 1-10, generate QR code with URL `https://qr-pos-restaurant.vercel.app/table/<uuid>` and store as base64 data URL
4. Insert into `tables` table with restaurant_id and table_number

Use `qrcode.react` to generate QR. Example:

```typescript
import QRCode from 'qrcode.react';

const qrCodeUrl = 'https://qr-pos-restaurant.vercel.app/table/1';
const canvas = await QRCode.toDataURL(qrCodeUrl);
// canvas is now a base64 data URL, store in DB
```

- [ ] **Step 3: Run seed script manually (after DB schema applied)**

```bash
npx ts-node scripts/seed-supabase.ts
```

Expected: 1 restaurant inserted, 10 tables with QR codes.

---

## Task 3: Supabase Auth Setup & Login Page

**Files:**
- Create: `lib/auth.ts` (login, logout, verify session)
- Create: `app/admin/login/page.tsx` (login form)
- Modify: `middleware.ts` (protect `/admin` routes)

**Interfaces:**
- Produces:
  - `signInWithEmail(email: string, password: string)` → Promise<{error?: Error; user?: User}>
  - `signOut()` → Promise<void>
  - `getSession()` → Promise<Session | null>
  - `createAccount(email: string, password: string)` → Promise<{error?: Error; user?: User}>

**Steps:**

- [ ] **Step 1: Write failing test for auth functions**

Create `__tests__/auth.test.ts`:

```typescript
import { signInWithEmail, signOut, getSession } from '@/lib/auth';

describe('Auth', () => {
  it('signs in with valid email/password', async () => {
    const result = await signInWithEmail('admin@test.com', 'password123');
    expect(result.user).toBeDefined();
    expect(result.error).toBeUndefined();
  });

  it('fails to sign in with invalid password', async () => {
    const result = await signInWithEmail('admin@test.com', 'wrongpassword');
    expect(result.error).toBeDefined();
  });

  it('gets session after sign in', async () => {
    await signInWithEmail('admin@test.com', 'password123');
    const session = await getSession();
    expect(session).toBeDefined();
  });

  it('clears session after sign out', async () => {
    await signInWithEmail('admin@test.com', 'password123');
    await signOut();
    const session = await getSession();
    expect(session).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- __tests__/auth.test.ts
```

Expected: Tests fail (functions not defined).

- [ ] **Step 3: Create `lib/auth.ts`**

```typescript
import { supabase } from './supabase';

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { user: data.user, error };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function createAccount(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  return { user: data.user, error };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- __tests__/auth.test.ts
```

Expected: Tests pass (or at least auth functions are callable).

- [ ] **Step 5: Create login page `app/admin/login/page.tsx`**

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmail } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: authError } = await signInWithEmail(email, password);
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push('/admin');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] to-[#1a1a1a] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg border border-[#333333] p-8 shadow-lg">
        <h1 className="text-3xl font-serif font-bold text-[#f5f5f5] mb-2">Admin Login</h1>
        <p className="text-[#b0b0b0] text-sm mb-6">Sign in to manage your restaurant</p>

        {error && (
          <div className="mb-4 p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#f5f5f5] mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[#2a2a2a] border border-[#333333] rounded-md text-[#f5f5f5] placeholder-[#b0b0b0] focus:border-[#d4af37] focus:outline-none"
              placeholder="admin@restaurant.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#f5f5f5] mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[#2a2a2a] border border-[#333333] rounded-md text-[#f5f5f5] placeholder-[#b0b0b0] focus:border-[#d4af37] focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3 bg-[#d4af37] text-[#0a0a0a] rounded-md font-semibold hover:bg-[#e6c547] disabled:opacity-50 transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Create `middleware.ts` to protect `/admin` routes**

```typescript
import { getSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/admin') && !request.nextUrl.pathname.startsWith('/admin/login')) {
    const session = await getSession();
    if (!session) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
```

- [ ] **Step 7: Commit**

```bash
git add lib/auth.ts app/admin/login/page.tsx middleware.ts __tests__/auth.test.ts package.json
git commit -m "auth: add Supabase auth and login page"
```

---

## Task 4: Landing Page with Restaurant Profile & QR Generator

**Files:**
- Rewrite: `app/page.tsx`
- Modify: `app/globals.css` (apply DESIGN.md tokens)

**Interfaces:**
- Uses: `supabase` from `lib/supabase.ts`
- Fetches: restaurant name, description, menu_items, tables with QR codes

**Steps:**

- [ ] **Step 1: Update `app/globals.css` with DESIGN.md tokens**

Add CSS variables and base styling:

```css
@import url('https://fonts.googleapis.com/css2?family=Georgia:wght@400;700&family=Inter:wght@400;600;700&display=swap');

:root {
  --color-bg-primary: #0a0a0a;
  --color-bg-secondary: #1a1a1a;
  --color-bg-tertiary: #2a2a2a;
  --color-text-primary: #f5f5f5;
  --color-text-secondary: #b0b0b0;
  --color-border: #333333;
  --color-accent: #d4af37;
  --color-accent-hover: #e6c547;
  --color-accent-dark: #c49a2a;
  --color-success: #4ade80;
  --color-warning: #fbbf24;
  --color-error: #f87171;
  --color-info: #38bdf8;

  --font-serif: 'Georgia', serif;
  --font-sans: 'Inter', sans-serif;
  --font-mono: 'Menlo', monospace;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.7);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-family: var(--font-sans);
  line-height: 1.6;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-serif);
  font-weight: 700;
  line-height: 1.3;
}

h1 { font-size: 48px; }
h2 { font-size: 32px; }
h3 { font-size: 24px; }

button {
  cursor: pointer;
  font-family: var(--font-sans);
  font-weight: 600;
  border: none;
  transition: all 0.2s ease;
}

input, textarea, select {
  font-family: var(--font-sans);
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
}

input:focus, textarea:focus, select:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.1);
}
```

- [ ] **Step 2: Write landing page `app/page.tsx`**

```typescript
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import QRCode from 'qrcode.react';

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
          <div className="bg-gradient-to-r from-[#1a1a1a] to-[#2a2a2a] rounded-lg border border-[#333333] p-8">
            <h3 className="text-2xl font-serif font-bold mb-4">Ready to Order?</h3>
            <p className="text-[#b0b0b0] mb-6">Select your table above and scan the QR code with your phone</p>
            <a
              href={selectedTable ? `/table/${tables.find(t => t.table_number === selectedTable)?.id}` : '#'}
              className={`inline-block px-8 py-3 rounded-lg font-semibold transition ${
                selectedTable
                  ? 'bg-[#d4af37] text-[#0a0a0a] hover:bg-[#e6c547]'
                  : 'bg-[#333333] text-[#b0b0b0] cursor-not-allowed'
              }`}
            >
              Start Ordering
            </a>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] border-t border-[#333333] p-6 mt-12">
        <div className="max-w-6xl mx-auto text-center text-[#b0b0b0] text-sm">
          <p>&copy; 2026 {restaurant?.name || 'Restaurant'}. All rights reserved.</p>
          <p><a href="/admin/login" className="text-[#d4af37] hover:text-[#e6c547]">Admin Login</a></p>
        </div>
      </footer>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx app/globals.css
git commit -m "ui: landing page with restaurant profile and QR generator"
```

---

## Task 5: Refactor OrderStore to Use Supabase

**Files:**
- Rewrite: `lib/orderStore.ts`
- Modify: `app/table/[id]/page.tsx` (use new OrderStore)
- Create: `__tests__/orderStore-db.test.ts`

**Interfaces:**
- Produces:
  - `class OrderStore { createOrder(...), getOrders(), getOrderById(), updateStatus(), markPaid(), ... }`
  - Now backed by Supabase, not in-memory

**Steps:**

- [ ] **Step 1: Write failing test for Supabase-backed OrderStore**

Create `__tests__/orderStore-db.test.ts`:

```typescript
import { OrderStore } from '@/lib/orderStore';

describe('OrderStore (Supabase)', () => {
  it('creates order and persists to Supabase', async () => {
    const store = new OrderStore('restaurant-id');
    const order = await store.createOrder({
      tableId: 'table-id',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    expect(order.id).toBeDefined();
    expect(order.total).toBe(35000);
  });

  it('retrieves order by id from Supabase', async () => {
    const store = new OrderStore('restaurant-id');
    const created = await store.createOrder({
      tableId: 'table-id',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    const found = await store.getOrderById(created.id);
    expect(found?.id).toBe(created.id);
  });

  it('updates order status', async () => {
    const store = new OrderStore('restaurant-id');
    const created = await store.createOrder({
      tableId: 'table-id',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    await store.updateStatus(created.id, 'preparing');
    const updated = await store.getOrderById(created.id);
    expect(updated?.status).toBe('preparing');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- __tests__/orderStore-db.test.ts
```

Expected: Tests fail (Supabase not connected or methods not implemented).

- [ ] **Step 3: Rewrite `lib/orderStore.ts` to use Supabase**

```typescript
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
  private restaurantId: string;

  constructor(restaurantId: string) {
    this.restaurantId = restaurantId;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    if (input.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Calculate total
    let total = 0;
    for (const item of input.items) {
      const menuItem = getMenuItemById(item.menuItemId);
      if (!menuItem) {
        throw new Error(`Unknown menu item: ${item.menuItemId}`);
      }
      if (!menuItem.available) {
        throw new Error(`Menu item not available: ${menuItem.name}`);
      }
      total += menuItem.price * item.quantity;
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

  async getOrderById(id: string): Promise<Order | undefined> {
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
    const { data, error } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    if (error) return [];

    return data.map(item => ({
      menuItemId: item.menu_item_id,
      quantity: item.quantity,
    }));
  }

  private mapOrder(data: any, items: OrderItem[]): Order {
    return {
      id: data.id,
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
```

- [ ] **Step 4: Update `/app/table/[id]/page.tsx` to use new OrderStore**

```typescript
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

  const categoryMap = getMenuByCategory();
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
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npm test -- __tests__/orderStore-db.test.ts
```

Expected: Tests pass.

- [ ] **Step 6: Commit**

```bash
git add lib/orderStore.ts app/table/\[id\]/page.tsx __tests__/orderStore-db.test.ts
git commit -m "data: refactor OrderStore to use Supabase backend"
```

---

## Task 6: Update Admin Dashboard to Fetch from Supabase

**Files:**
- Modify: `app/admin/page.tsx`

**Steps:**

- [ ] **Step 1: Update `/app/admin/page.tsx` to fetch orders from Supabase**

```typescript
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/cart';

interface Order {
  id: string;
  table_id: string;
  status: string;
  payment_method: string;
  paid: boolean;
  total: number;
  created_at: string;
}

interface OrderItem {
  menu_item_id: string;
  quantity: number;
}

export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restaurantId, setRestaurantId] = useState<string>('');

  useEffect(() => {
    const fetchRestaurantAndOrders = async () => {
      try {
        // Get restaurant
        const { data: restData, error: restError } = await supabase.from('restaurants').select('id').single();
        if (restError) throw restError;
        setRestaurantId(restData.id);

        // Get orders
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .eq('restaurant_id', restData.id);

        if (orderError) throw orderError;
        setOrders(orderData || []);
      } catch (err) {
        setError('Failed to load orders');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurantAndOrders();
  }, []);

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

  const filteredOrders =
    filter === 'all' ? orders : orders.filter(o => o.status === filter);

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

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-400">{error}</div>;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="bg-[#1a1a1a] text-[#f5f5f5] p-4 border-b border-[#333333]">
        <h1 className="text-2xl font-serif font-bold">Admin Dashboard</h1>
        <p className="text-sm text-[#b0b0b0]">Kelola pesanan restoran</p>
      </div>

      <div className="p-4 max-w-6xl mx-auto">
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
                    <span className="font-bold text-lg">Meja</span>
                    <span className="ml-2 text-sm text-[#b0b0b0]">{order.id}</span>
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
                        className="px-3 py-1 bg-[#d4af37] text-[#0a0a0a] rounded text-sm font-semibold"
                      >
                        Tandai Lunas
                      </button>
                    )}
                    <select
                      value={order.status}
                      onChange={e => handleStatusChange(order.id, e.target.value)}
                      className="border border-[#333333] rounded px-2 py-1 text-sm"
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
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/admin/page.tsx
git commit -m "admin: update dashboard to fetch orders from Supabase"
```

---

## Task 7: Install Dependencies & Final Testing

**Files:**
- Modify: `package.json`

**Steps:**

- [ ] **Step 1: Install Supabase and QR code dependencies**

```bash
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs qrcode.react
```

- [ ] **Step 2: Run all tests**

```bash
npm test
```

Expected: All tests pass or are skipped (Supabase tests may need live connection).

- [ ] **Step 3: Run dev server**

```bash
npm run dev
```

Expected: App starts, landing page loads, can navigate to login and admin.

- [ ] **Step 4: Test locally**

- Navigate to `/` → should see landing page with QR generator (if DB seeded)
- Click table → QR should display
- Navigate to `/admin/login` → should see login form
- After login → should see admin dashboard
- Try creating an order from `/table/[id]` → should save to Supabase

- [ ] **Step 5: Build for production**

```bash
npm run build
```

Expected: Build succeeds, no errors.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: add Supabase and QR code libraries"
```

---

## Final Integration

After all tasks complete:

1. Push branch to GitHub (or deploy to Vercel)
2. Verify landing page, login, and admin dashboard work
3. Test order creation and persistence
4. Verify dark theme applies everywhere

**Next:** Approve this plan or request changes.
