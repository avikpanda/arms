// @ts-nocheck
import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req: any) {
    const isLoggedIn = !!req.nextauth?.token;
    const isOnDashboard = req.nextUrl.pathname.startsWith('/dashboard');
    const isOnAuth = req.nextUrl.pathname.startsWith('/login') || req.nextUrl.pathname.startsWith('/register');

    if (isOnAuth) {
      if (isLoggedIn) {
        return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
      }
      return NextResponse.next();
    }

    if (isOnDashboard) {
      if (!isLoggedIn) {
        return NextResponse.redirect(new URL('/login', req.nextUrl));
      }
      return NextResponse.next();
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }: any) => !!token,
    },
  }
);

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register'],
};