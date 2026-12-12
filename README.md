# QR POS Restaurant

Production-ready QR-based POS system for restaurants. Customers scan table QR codes to order. Admins manage menu, orders, and payments in real-time.

## Features

- **Customer UI**: Table QR scan → menu selection → checkout (cash or online)
- **Admin Dashboard**: Real-time orders, menu management, photo uploads, payment tracking
- **Multi-tenant**: Support multiple restaurants via tenant isolation (RLS)
- **Real-time**: Supabase Realtime for live order updates
- **Photo uploads**: Menu item and restaurant logo storage in Supabase
- **Dark/gold theme**: Tailwind CSS with `#0a0a0a` bg, `#d4af37` accents

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime, Storage)
- **Testing**: Jest 29
- **Deployment**: Vercel

## Setup

### Prerequisites

- Node.js 18+
- Supabase account (create free project at https://supabase.com)

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/qr-pos-restaurant.git
cd qr-pos-restaurant
npm install
```

### 2. Create Supabase Project

1. Go to https://supabase.com and create a new project
2. Wait for it to initialize (5-10 min)
3. Copy your project URL and anon key from **Settings > API**

### 3. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**To get keys:**
- Go to Supabase dashboard → **Settings > API**
- Copy `anon public` (NEXT_PUBLIC_SUPABASE_ANON_KEY)
- Copy `service_role secret` (SUPABASE_SERVICE_ROLE_KEY)

### 4. Run Database Migrations

#### Phase 1-2: Core Schema (required)

Go to Supabase dashboard → **SQL Editor** → paste contents of:

```bash
cat docs/supabase-schema.sql
```

Click "Run" (Ctrl+Enter).

#### Phase 3: Realtime + Multi-tenant + Storage (required for Phase 3 features)

Paste contents of:

```bash
cat docs/supabase-schema-phase3.sql
```

Click "Run".

### 5. Seed Initial Data (Optional)

```bash
npm run seed
```

This creates:
- 1 restaurant (Warung Makan)
- 10 tables
- 5 menu items
- 1 admin user (admin@restaurant.com / test123)

### 6. Start Dev Server

```bash
npm run dev
```

Open http://localhost:3000

## Routes

| Route | Purpose | Access |
|-------|---------|--------|
| `/` | Landing page (table QR, menu preview) | Public |
| `/table/[id]` | Customer ordering interface | Public |
| `/admin` | Admin dashboard (orders + menu management) | Auth required |
| `/admin/login` | Admin login | Public |

## Admin Login

Default credentials (from seed):
- **Email**: admin@restaurant.com
- **Password**: test123

(Create new admin users in Supabase dashboard → Authentication → Users)

## Development

### Run Tests

```bash
npm test
```

(30 tests passing)

### Build for Production

```bash
npm run build
npm start
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Connect repo to Vercel
3. Add environment variables (Settings > Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY .next ./.next
COPY public ./public
EXPOSE 3000
CMD ["npm", "start"]
```

## Architecture

### Database Schema

**restaurants**: Multi-tenant root
**menu_items**: Items per restaurant (with `image_url`)
**tables**: Seating + QR data
**orders**: Orders per restaurant (RLS enforced)
**order_items**: Line items per order
**admin_sessions**: Auth sessions

### Storage

Bucket: `restaurant-images`
- Paths: `{restaurant_id}/{menu|logo}/{unique-timestamp}.{ext}`
- Public read, authenticated write

### Real-time

Supabase Realtime channels subscribe to `orders` table changes filtered by `restaurant_id`. Admin dashboard updates live.

## Features by Phase

### Phase 1-2 (Merged ✓)
- Landing page with restaurant profile
- Customer ordering UI
- Admin auth + dashboard
- Dark/gold theme

### Phase 3 (Merged ✓)
- Real-time order subscriptions
- Multi-tenant RLS isolation
- Image uploads (Supabase Storage)
- Menu management (admin)

### Phase 4 (Planned)
- Sales reports
- Kitchen display system
- Inventory tracking
- Table reservation

## Troubleshooting

### "Failed to load orders" on admin page

**Cause**: Supabase environment not configured or database not seeded.

**Fix**:
1. Verify `.env.local` has correct Supabase credentials
2. Run migrations: paste `docs/supabase-schema.sql` in Supabase SQL Editor
3. Seed data: `npm run seed`

### "Public read access for restaurant images" policy fails

**Cause**: Storage bucket or policies not created.

**Fix**: Run `docs/supabase-schema-phase3.sql` in Supabase SQL Editor.

### Image upload returns 403

**Cause**: RLS policy blocks upload.

**Fix**: Verify you are logged in and storage bucket policies allow authenticated uploads. Check Supabase dashboard → Storage → restaurant-images → Policies.

## Contributing

1. Create feature branch: `git checkout -b feature/my-feature`
2. Write tests first (TDD)
3. Commit: `git commit -m "feature: description"`
4. Push: `git push -u origin feature/my-feature`
5. Open PR

## License

MIT
