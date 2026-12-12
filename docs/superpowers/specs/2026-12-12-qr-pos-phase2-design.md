# Design: QR POS Restaurant — Phase 2: Landing Page, Admin Auth, Supabase Integration

**Date:** 2026-12-12  
**Status:** Design Review  
**Size:** Medium-large project (3 semi-independent tracks)

## Intent & Why

The MVP is live but bare: in-memory state, no persistence, plain UI. Phase 2 makes it production-ready by adding:
1. **Professional landing page** where restaurant admins showcase their menu and customers generate table QR codes
2. **Admin authentication** with session persistence (Supabase Auth)
3. **Real database** (Supabase PostgreSQL) so orders, menu, and sessions survive deployments

This converts a demo into a deployable system.

## Goals

- Orders and menu persist across deployments
- Admin can log in securely, stay logged in
- Customers see restaurant branding on landing page, generate QR codes for their table
- Dark, elegant restaurant aesthetic (DESIGN.md)
- Mobile-responsive, keyboard accessible

## Non-Goals

- Multi-restaurant tenants (single restaurant per deploy)
- Real payment processing (dummy QRIS/cashier flow OK)
- Real-time WebSocket sync between customer and admin (polling OK for MVP+1)

## Constraints

- Supabase free tier (500MB DB, auth included)
- Next.js 14 App Router (existing stack)
- In-memory state → Supabase queries (refactor OrderStore)
- Pre-generate 10 table QR codes at setup time

## Approaches Considered & Picked

### A. Database Schema Design

**Option 1: PostgreSQL tables (PICKED)**
- Tables: `restaurants`, `menu_items`, `orders`, `order_items`, `admin_sessions`, `tables`
- Pros: Row-level security (RLS) for access control, real transactions, familiar SQL
- Cons: Schema migration needed

**Option 2: Supabase Auth + built-on-top**
- Same as Option 1, just emphasizing Auth layer separately
- Not materially different

**Option 3: Supabase Realtime + subscriptions**
- Real-time order updates to admin dashboard
- Complexity: WebSocket connections, state sync
- Deferred to MVP+1

**Decision:** Option 1. Standard PostgreSQL, no Realtime for now.

### B. QR Code Generation

**Option 1: Client-side, `qrcode.react` per request**
- Generate fresh QR on each request
- Pros: Simple, no storage needed
- Cons: Doesn't match "pre-generate" requirement

**Option 2: API endpoint, store URLs**
- Generate on demand, cache the URLs in DB
- Pros: Reusable, cacheable
- Cons: Extra request

**Option 3: Pre-generate 10 tables, store in DB (PICKED)**
- At setup (or on first admin login), insert 10 pre-generated QR codes into `tables` table
- Each QR encodes: `https://qr-pos-restaurant.vercel.app/table/<id>`
- Pros: Fast, deterministic, matches the requirement
- Cons: Limited to 10 tables (acceptable for MVP)

**Decision:** Option 3. Pre-generate, store QR data as `qr_code_data_url` in DB.

### C. UI Theme

**Option 1: Dark restaurant, gold accents, serif (PICKED)**
- Dark bg, gold CTA buttons, serif headlines
- Pro: Premium, matches restaurant aesthetic
- Pros: DESIGN.md already written

**Option 2: Light & clean**
- Not picked

**Option 3: Reference design**
- Not picked

**Decision:** Option 1. See DESIGN.md.

## Implementation Plan (High Level)

### Phase 2a: Supabase Setup & Schema
- Create Supabase project, extract API keys
- Define schema: `restaurants`, `menu_items`, `orders`, `order_items`, `admin_sessions`, `tables`
- Set up RLS policies
- Pre-generate 10 table QR codes
- Create `.env.local` with Supabase URL & keys

### Phase 2b: Admin Auth
- Create `/admin/login` page (email/password form)
- Implement sign-up / login with Supabase Auth
- Store session in `admin_sessions` table (or Supabase Session)
- Protect `/admin` route with middleware

### Phase 2c: Landing Page
- Create `/` as restaurant landing page (replace plain stub)
- Display: restaurant name, description, featured menu items (grid)
- Add "Generate Table QR" section: input table number (1-10), show QR code
- Link to `/table/[id]` from QR

### Phase 2d: Database Integration
- Refactor `OrderStore` to use Supabase queries
- Move `MENU_DATA` to `menu_items` table
- Replace in-memory order state with Supabase inserts/updates
- Update `/table/[id]` to fetch menu from DB
- Update `/admin` to fetch orders from DB

### Phase 2e: Styling
- Apply DESIGN.md tokens to all pages
- Dark background, gold accents, serif typography
- Responsive design (mobile-first)
- Keyboard accessible forms

## What's Built

### Database Schema

```sql
-- Restaurants (single-restaurant setup)
CREATE TABLE restaurants (
  id uuid PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Menu Items
CREATE TABLE menu_items (
  id uuid PRIMARY KEY,
  restaurant_id uuid REFERENCES restaurants(id),
  name TEXT NOT NULL,
  description TEXT,
  price INT NOT NULL, -- in cents (IDR)
  category TEXT NOT NULL, -- Makanan, Minuman, Camilan
  available BOOLEAN DEFAULT true,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Tables (pre-generated, 1-10)
CREATE TABLE tables (
  id uuid PRIMARY KEY,
  restaurant_id uuid REFERENCES restaurants(id),
  table_number INT NOT NULL, -- 1-10
  qr_code_data_url TEXT NOT NULL, -- base64 data URL
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE (restaurant_id, table_number)
);

-- Orders
CREATE TABLE orders (
  id uuid PRIMARY KEY,
  restaurant_id uuid REFERENCES restaurants(id),
  table_id uuid REFERENCES tables(id),
  status TEXT DEFAULT 'pending', -- pending, preparing, ready, completed, cancelled
  payment_method TEXT NOT NULL, -- online, cashier
  paid BOOLEAN DEFAULT false,
  total INT NOT NULL, -- in cents
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Order Items
CREATE TABLE order_items (
  id uuid PRIMARY KEY,
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items(id),
  quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Admin Sessions (or use Supabase Auth)
CREATE TABLE admin_sessions (
  id uuid PRIMARY KEY,
  admin_id uuid REFERENCES auth.users(id),
  restaurant_id uuid REFERENCES restaurants(id),
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);
```

### Pages & Routes

| Route | Purpose | Auth |
|-------|---------|------|
| `/` | Landing page (restaurant profile + QR generator) | None |
| `/table/[id]` | Customer ordering page | None |
| `/admin/login` | Admin login form | None |
| `/admin` | Order dashboard | Admin only |

### New Env Vars

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxx... (server-side only)
```

### New Dependencies

- `@supabase/supabase-js` (Supabase client)
- `@supabase/auth-helpers-nextjs` (Auth middleware)
- `qrcode.react` (QR code generation)
- `js-cookie` (session handling, optional)

## Builder Calls (What We Left Open)

None. The design is complete and ready to build.

## What's Left to the Builder

1. Set up Supabase project (manual, 5 min)
2. Create schema and seed initial restaurant + pre-generate QR codes (1 task)
3. Implement login/auth flow (1 task)
4. Build landing page UI (1 task)
5. Refactor OrderStore to use Supabase (1 task)
6. Apply DESIGN.md styling to all pages (1 task)
7. Test auth, DB persistence, mobile responsive (1 task)

## Deferred to MVP+2

- Real-time order updates (Supabase Realtime)
- Multi-restaurant support
- Photo uploads for menu
- Advanced analytics
- Email notifications

---

**Next:** Approve this design, then invoke writing-plans to build.
