import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'QR POS Restaurant',
  description: 'Restaurant POS system with QR code ordering',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
