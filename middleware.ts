import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  // Simple session check for admin paths
  const authHeader = request.headers.get('authorization');
  const path = request.nextUrl.pathname;

  if (path.startsWith('/admin') && !path.startsWith('/admin/login')) {
    // In production, verify Supabase cookie/token here
    // For MVP redirect if no auth attempt (handled client side via Supabase Auth)
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
