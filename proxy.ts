import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyAccessToken } from './lib/auth';

const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password'];
const authPaths = ['/bookings', '/profile']; 
const adminPaths = ['/admin'];

const publicApiPaths = [
  '/api/destinations',
  '/api/packages',
  '/api/gallery',
  '/api/blog',
  '/api/testimonials',
  '/api/newsletter',
  '/api/messages',
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access_token')?.value;

  // 1. Definisikan status akses
  const isPublicApi = publicApiPaths.some((p) => pathname.startsWith(p));
  const isAuthApi = pathname.startsWith('/api/auth');
  const isAuthRequired = authPaths.some((p) => pathname.startsWith(p)) || adminPaths.some((p) => pathname.startsWith(p));

  // 2. Jika API publik, izinkan langsung
  if (isPublicApi && !isAuthApi) {
    return NextResponse.next();
  }

  // 3. Verifikasi token (jika ada)
  let payload = null;
  if (token) {
    // Perbaikan: Tambahkan await di sini agar tidak error Promise
    payload = await verifyAccessToken(token);
  }

  // 4. Proteksi Halaman (Pages)
  if (!token && isAuthRequired) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (payload && pathname.startsWith('/admin') && payload.role !== 'ADMIN' && payload.role !== 'SUPER_ADMIN') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // 5. Proteksi API
  if (pathname.startsWith('/api') && !isAuthApi && !isPublicApi) {
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Tambahkan user info ke header
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);
    requestHeaders.set('x-user-role', payload.role);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};