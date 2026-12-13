# QR POS Restaurant Setup Guide

## Prerequisites
- Node.js 18+ and npm installed
- Supabase account (https://supabase.com)

## Step 1: Create Supabase Project
1. Go to https://supabase.com
2. Click "New Project"
3. Name: `qr-pos-restaurant`
4. Region: Choose closest to your users
5. Click "Create Project"

## Step 2: Get Supabase Keys
After project creation:
1. Go to Project Settings → API
2. Copy these 3 values:
   - URL (e.g., https://xyz12345.supabase.co)
   - anon key (public key)
   - service role key (private key)

## Step 3: Configure Environment Variables
Create `.env.local` file in project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Step 4: Run SQL Migrations
### Phase 1-2 Schema
Run in Supabase SQL Editor:

```sql
-- Paste contents of docs/supabase-schema.sql
```

### Phase 3 Schema (Real-time, Storage, RLS)
Run in Supabase SQL Editor:

```sql
-- Paste contents of docs/supabase-schema-phase3.sql
```

## Step 5: Seed Database
```bash
npm run seed
```

## Step 6: Start Development Server
```bash
npm run dev
```

## Step 7: Verify E2E Flow
1. Open http://localhost:3000
2. Test:
   - Landing page with restaurant profile
   - Table QR generation
   - Admin login (use seed credentials: admin@restaurant.com / test123)
   - Create order with table QR
   - Verify real-time updates

## Admin Credentials
- Email: admin@restaurant.com
- Password: test123

## Troubleshooting
- If seed fails: verify `.env.local` has correct keys
- If dev server fails: check Supabase connection in browser console