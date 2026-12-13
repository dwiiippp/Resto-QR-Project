import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const allCookies = request.cookies.getAll();
  console.log('[MIDDLEWARE]', request.nextUrl.pathname, '| Cookies received:', allCookies.map(c => c.name).join(', '));

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  console.log('[MIDDLEWARE] getUser result:', { userId: user?.id, error: userError?.message });

  // Protect admin/owner routes
  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');
  const isCashierRoute = request.nextUrl.pathname.startsWith('/cashier');
  const isLoginPage = request.nextUrl.pathname === '/admin/login';

  if (isAdminRoute && !isLoginPage) {
    if (!user) {
      console.log('[MIDDLEWARE] No user on /admin, redirecting to login');
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .select('role')
      .eq('user_id', user.id)
      .single();

    console.log('[MIDDLEWARE] Staff query:', { role: staff?.role, error: staffError?.message });

    if (staffError || !staff || staff.role !== 'admin') {
      console.log('[MIDDLEWARE] Admin check failed, redirecting to login');
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    
    console.log('[MIDDLEWARE] Admin authorized');
  }

  // Protect cashier routes
  if (isCashierRoute) {
    if (!user) {
      console.log('[MIDDLEWARE] No user on /cashier, redirecting to login');
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .select('role')
      .eq('user_id', user.id)
      .single();

    console.log('[MIDDLEWARE] Cashier staff query:', { role: staff?.role, error: staffError?.message });

    if (staffError || !staff || (staff.role !== 'cashier' && staff.role !== 'admin')) {
      console.log('[MIDDLEWARE] Cashier check failed, redirecting to login');
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    
    console.log('[MIDDLEWARE] Cashier authorized');
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/cashier/:path*'],
};
