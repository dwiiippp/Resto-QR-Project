import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Login page is always accessible
  if (path.startsWith('/admin/login')) {
    return NextResponse.next();
  }

  // Check for Supabase session cookie (set by auth SDK)
  // If not present, redirect to login
  const hasSession = request.cookies.has('sb-access-token') || request.cookies.has('sb_session');

  if (!hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.searchParams.set('redirect', path);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
