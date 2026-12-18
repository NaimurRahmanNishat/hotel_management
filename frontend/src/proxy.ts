// src/proxy.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify, JWTPayload } from 'jose';

interface HotelJWTPayload extends JWTPayload {
  user_id?: string;
  user_type?: 'GUEST' | 'STAFF';
  role?:
    | 'Admin'
    | 'GM'
    | 'FrontDesk'
    | 'HK'
    | 'Chef'
    | 'HR'
    | 'Accountant'
    | 'Guest';
  is_2fa_verified?: boolean;
  token_type?: 'access' | 'refresh';
}

const ROLE_ROUTE_PERMISSIONS: Record<string, string[]> = {
  '/admin': ['Admin', 'GM'],
  '/hr': ['Admin', 'GM', 'HR'],
  '/finance': ['Admin', 'GM', 'Accountant'],
  '/front-desk': ['Admin', 'GM', 'FrontDesk'],
  '/housekeeping': ['Admin', 'GM', 'FrontDesk', 'HK'],
  '/pos': ['Admin', 'GM', 'Chef', 'FrontDesk'],
  '/kitchen': ['Admin', 'GM', 'Chef'],
  '/inventory': ['Admin', 'GM', 'Accountant', 'Chef', 'HK'],
  '/dashboard': ['Admin', 'GM', 'FrontDesk', 'HK', 'Chef', 'HR', 'Accountant'],
};

const PUBLIC_PATHS = ['/', '/rooms', '/dining-spa', '/banquet', '/concierge', '/unauthorized'];
const AUTH_PAGES = ['/login', '/register'];

function getSecretKey() {
  const secret = process.env.JWT_SIGNING_KEY;
  if (!secret) {
    throw new Error('JWT_SIGNING_KEY is not defined in environment variables');
  }
  return new TextEncoder().encode(secret);
}

async function verifyToken(token: string): Promise<HotelJWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as HotelJWTPayload;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const twoFaPendingToken = request.cookies.get('2fa_pending_token')?.value;

  const accessPayload = accessToken ? await verifyToken(accessToken) : null;
  const refreshPayload =
    !accessPayload && refreshToken ? await verifyToken(refreshToken) : null;

  const isAuthenticated = Boolean(accessPayload || refreshPayload);
  const activePayload = accessPayload || refreshPayload;

  // ১. /2fa পেজ প্রোটেকশন (শুধু 2fa_pending_token থাকলে বা 2FA পেন্ডিং থাকলে ঢুকতে পারবে)
  if (pathname.startsWith('/2fa')) {
    if (isAuthenticated && activePayload?.is_2fa_verified === true) {
      const home =
        activePayload.user_type === 'STAFF' ? '/dashboard' : '/guest/bookings';
      return NextResponse.redirect(new URL(home, request.url));
    }
    if (twoFaPendingToken || activePayload?.is_2fa_verified === false) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // ২. লগইন করা থাকলে আবার /login বা /register-এ যেতে না দেওয়া
  if (AUTH_PAGES.some((path) => pathname.startsWith(path))) {
    if (isAuthenticated && activePayload) {
      const redirectUrl =
        activePayload.user_type === 'STAFF' ? '/dashboard' : '/guest/bookings';
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }
    return NextResponse.next();
  }

  // ৩. পাবলিক ওয়েবসাইট রুট হলে সরাসরি অ্যাক্সেস দেওয়া
  const isPublicRoute = PUBLIC_PATHS.some((path) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)
  );
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // ৪. প্রোটেক্টেড রুটে কোনো ভ্যালিড টোকেন না থাকলে /login-এ পাঠানো
  if (!isAuthenticated || !activePayload) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ৫. access_token মেয়াদোত্তীর্ণ হলেও valid refresh_token থাকলে পেজ লোড হতে দেওয়া
  //    যাতে RTK Query (baseQueryWithReauth) সাইলেন্টলি টোকেন রিফ্রেশ করতে পারে
  if (!accessPayload && refreshPayload) {
    return NextResponse.next();
  }

  // ৬. ক্রিটিক্যাল রোলের জন্য ২এফএ ভেরিফিকেশন চেক
  const rolesRequiring2FA = ['Admin', 'GM', 'HR', 'Accountant'];
  if (
    activePayload.role &&
    rolesRequiring2FA.includes(activePayload.role) &&
    activePayload.is_2fa_verified === false
  ) {
    return NextResponse.redirect(new URL('/2fa', request.url));
  }

  // ৭. Guest পোর্টাল রুট চেক (/guest/*)
  if (pathname.startsWith('/guest')) {
    if (activePayload.user_type !== 'GUEST' && activePayload.role !== 'Admin') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
    return NextResponse.next();
  }

  // ৮. Staff ERP ড্যাশবোর্ড রোল-বেজড অ্যাক্সেস চেক
  for (const [routePrefix, allowedRoles] of Object.entries(ROLE_ROUTE_PERMISSIONS)) {
    if (pathname.startsWith(routePrefix)) {
      if (
        activePayload.user_type !== 'STAFF' ||
        !activePayload.role ||
        !allowedRoles.includes(activePayload.role)
      ) {
        return NextResponse.redirect(new URL('/unauthorized', request.url));
      }
      break;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|\\.well-known|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
