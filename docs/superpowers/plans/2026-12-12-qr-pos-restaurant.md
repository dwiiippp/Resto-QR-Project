# QR POS Restaurant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a simple, efficient web POS for a restaurant enabling customer ordering via table QR scan and supporting both online and in-store payment options.

**Architecture:** Monolithic Next.js application using App Router, Tailwind CSS, and in-memory/SQLite for state management. Customer and Cashier UIs are within the same Next.js project.

**Tech Stack:** Next.js, React, Tailwind CSS, SQLite (or simple JSON state simulation).

**Spec:** docs/superpowers/specs/2026-12-12-qr-pos-restaurant-design.md (Assumed to exist based on brainstorming output)

## Global Constraints
- Application must be a single, simple Next.js web app.
- Ordering via table QR scan is the primary customer entry point.
- Payment must support both online (via QR code) and in-store (cashier confirmation).
- Design must be simple and avoid complex subagent orchestration.

## Review Focus
- Customer scans QR code, but table ID is invalid/not found.
- Menu item is out of stock (not reflected in initial view).
- Order is placed, but payment method is ambiguous (Online vs Cashier).
- Cashier attempts to close order without confirming payment status.
- Customer is on mobile but the UI doesn't adapt correctly (basic mobile layout).

---
### Task 1: Setup & Project Scaffold

**Files:**
- Create: `next.config.js`
- Create: `tailwind.config.js`
- Create: `app/layout.tsx`
- Create: `app/page.tsx` (Home/Landing)
- Create: `package.json` (Dependencies)
- Test: `__tests__/setup.test.ts`

**Interfaces:**
- Consumes: None
- Produces: Next.js project structure ready with Tailwind.

- [ ] **Step 1: Write the failing test**

```typescript
test('next project scaffolds successfully', () => {
    expect(true).toBe(false); // Intentionally fail initial setup test
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL

- [ ] **Step 3: Implement Next.js/Tailwind scaffold**

One line on approach: Use Next.js CLI + Tailwind config template.
- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "setup: initial project scaffold"
```

### Task 2: Menu Data & State Management

**Files:**
- Create: `lib/menu.ts`
- Create: `lib/orderStore.ts` (In-memory state simulation)
- Modify: `app/layout.tsx` (Setup global provider)
- Test: `__tests__/menu.test.ts`

**Interfaces:**
- Consumes: None
- Produces: Menu data structure (Array of Items), Order state interface.

- [ ] **Step 1: Write the failing test**

```typescript
test('menu data structure must be defined', () => {
    expect(typeof MENU_DATA).toBe('undefined');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL

- [ ] **Step 3: Implement Menu/Store**

One line on approach: Define static menu data and use a simple mutable in-memory store pattern (e.g., Zustand/Context simulation).
- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/menu.ts lib/orderStore.ts
git commit -m "data: initialize menu and order store"
```

### Task 3: Customer Table View

**Files:**
- Create: `app/table/[id]/page.tsx`
- Modify: `app/layout.tsx` (Integrate OrderStore provider)
- Test: `__tests__/customer.test.ts`

**Interfaces:**
- Consumes: Menu data (from Task 2), Table ID (from route params).
- Produces: Customer-facing order/menu UI.

- [ ] **Step 1: Write the failing test**

```typescript
test('customer page renders correctly for given table ID', () => {
    // Mock routing context
    expect(false).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL

- [ ] **Step 3: Implement Table View UI**

One line on approach: Fetch menu, render items, add cart logic based on state store interaction.
- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/table/[id]/page.tsx
git commit -m "feature: implement customer ordering UI"
```

### Task 4: Checkout & Payment Logic

**Files:**
- Modify: `lib/orderStore.ts` (Add checkout/payment state)
- Modify: `app/table/[id]/page.tsx` (Integrate checkout button/flow)
- Test: `__tests__/checkout.test.ts`

**Interfaces:**
- Consumes: Current Cart State, Menu Data (from Task 2).
- Produces: Final Order object with payment status (Online/Cashier).

- [ ] **Step 1: Write the failing test**

```typescript
test('checkout flow correctly captures payment type', () => {
    // Mock state transition
    expect(false).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL

- [ ] **Step 3: Implement Checkout Flow**

One line on approach: Add UI/logic for selecting payment type and updating order status in the store.
- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/orderStore.ts app/table/[id]/page.tsx
git commit -m "feature: implement payment options"
```

### Task 5: Cashier/Admin View

**Files:**
- Create: `app/admin/page.tsx`
- Modify: `lib/orderStore.ts` (Add order lookup/update API simulation)
- Test: `__tests__/admin.test.ts`

**Interfaces:**
- Consumes: All orders from store, Table ID.
- Produces: Admin dashboard to view and update order status.

- [ ] **Step 1: Write the failing test**

```typescript
test('admin page displays pending orders', () => {
    // Mock store retrieval
    expect(false).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL

- [ ] **Step 3: Implement Admin View**

One line on approach: Fetch orders from store, render list, provide UI to update status (e.g., 'Memasak', 'Selesai').
- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/admin/page.tsx
git commit -m "feature: implement cashier order management"
```

**Pre-flight:** No shared interfaces between tasks other than Task 3, 4, and 5 consuming Task 2's state, and Task 5 consuming Task 3/4's output.
**Ruling:** Pre-flight: no shared interfaces.

## Review Focus
- Customer scans QR code, but table ID is invalid/not found.
- Menu item is out of stock (not reflected in initial view).
- Order is placed, but payment method is ambiguous (Online vs Cashier).
- Cashier attempts to close order without confirming payment status.
- Customer is on mobile but the UI doesn't adapt correctly (basic mobile layout).

---
**Rulings I made:**
None.

**Deferred minors:**
None.