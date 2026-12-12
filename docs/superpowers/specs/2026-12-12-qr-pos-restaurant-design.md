# QR POS Restaurant Design

**Intent:** Simple QR POS web app for a restaurant to improve ordering efficiency.

**Why:** Customers scan a QR code on the table to order, reducing wait times and manual order entry.

**Goals:**
- Customers can scan QR code per table to view menu and place orders.
- Support both online payment and in-store (cashier) payment.
- Cashier can view and manage orders.

**Non-goals:**
- Inventory management.
- Advanced reporting.
- Multi-location support.

**Anti-goals:**
- Overly complex UI.
- Requiring native mobile app.

**Approach:** Monolithic Next.js (App Router) + Tailwind CSS + SQLite (or in-memory store).

**Features:**
- Table-specific QR code landing page (`/table/[id]`).
- Menu display and cart functionality.
- Checkout with payment method selection (Online vs Cashier).
- Cashier/Admin dashboard (`/admin`) to view and update order status.

**Constraints:**
- Single Next.js project.
- Simple and minimal.

**Builder check:** Not required for small change.