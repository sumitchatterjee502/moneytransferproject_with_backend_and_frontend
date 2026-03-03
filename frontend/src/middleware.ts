// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Disable admin routes when ADMIN_ROUTES_ENABLED is set to "false"
  if (pathname.startsWith('/admin')) {
    const adminRoutesEnabled = process.env.ADMIN_ROUTES_ENABLED;
    if (adminRoutesEnabled === 'false' || adminRoutesEnabled === '0') {
      return new NextResponse(null, { status: 404 });
    }
  }

  // Define protected routes (customize as needed)
  const protectedPaths = [
    '/dashboard',
    '/profile',
    '/change-password',
    '/update-profile',
    '/send-airtime',
    '/send-money',
    '/electricity-bill',
    '/transaction-history',
    '/update-kyc',
    '/wallet',
    '/admin/dashboard',
    '/admin/customers',
    '/admin/user-transaction',
    '/admin/operator-management',
    '/admin/business-settings',
    '/admin/operator-management',
    // add more as needed
  ];

  // Check if the current path is protected
  const isProtected = protectedPaths.some((path) =>
    pathname.startsWith(path)
  );

  // Example: Check for a session token in cookies
  const token = request.cookies.get('next-auth.session-token')?.value
    || request.cookies.get('__Secure-next-auth.session-token')?.value;

  if (isProtected && !token) {
    // Redirect to signin if not authenticated
    const url = request.nextUrl.clone();
    console.log(url);
    if (pathname.startsWith('/admin') && !token) {
      url.pathname = '/admin/login';
      return NextResponse.redirect(url);
    }
    url.pathname = '/signin';
    return NextResponse.redirect(url);
  }

  // Allow request to proceed
  return NextResponse.next();
}

// Optionally, limit middleware to specific routes
export const config = {
  matcher: [
    '/admin/:path*', // must run for all /admin routes when disabling admin
    '/dashboard/:path*',
    '/profile/:path*',
    '/change-password/:path*',
    '/update-profile/:path*',
    '/send-airtime/:path*',
    '/send-money/:path*',
    '/electricity-bill/:path*',
    '/transaction-history/:path*',
    '/update-kyc/:path*',
    '/wallet/:path*',
    '/payment/:path*',
    '/receipt/:path*',
    '/admin/dashboard/:path*',
    '/admin/customers/:path*',
    '/admin/user-transaction/:path*',
    '/admin/operator-management/:path*',
    '/admin/business-settings/:path*',
    '/admin/operator-management/:path*',
    // add more as needed
  ],
};
