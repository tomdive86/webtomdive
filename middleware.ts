import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyAccessToken } from './lib/auth';

const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password'];
const authPaths = ['/bookings', '/profile']; // halaman yang butuh login
const adminPaths = ['/admin'];

// API routes yang boleh diakses publik (biasanya GET)
const publicApiPaths = [
  '/api/destinations',
  '/api/packages',
  '/api/gallery',
  '/api/blog',
  '/api/testimonials',
  '/api/newsletter',
  '/api/messages', // POST untuk kontak
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access_token')?.value;

  // ==== 1. Cek apakah rute publik ====
  const isPublicApi = publicApiPaths.some((p) => pathname.startsWith(p));
  const isAuthApi = pathname.startsWith('/api/auth');
  const isPublicPage = publicPaths.includes(pathname);

  // ==== 2. Jika API publik, izinkan langsung ====
  if (isPublicApi && !isAuthApi) {
    // Untuk semua method (termasuk POST di /api/messages), izinkan tanpa token
    return NextResponse.next();
  }

  // ==== 3. Redirect ke login jika akses halaman yang butuh auth ====
  const isAuthRequired = authPaths.some((p) => pathname.startsWith(p));
  if (!token && isAuthRequired) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (!token && pathname.startsWith('/admin')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // ==== 4. Verifikasi token jika ada ====
  if (token) {
    const payload = verifyAccessToken(token);
    if (!payload) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('access_token');
      response.cookies.delete('refresh_token');
      return response;
    }

    // Admin route only for admin
    if (pathname.startsWith('/admin') && payload.role !== 'ADMIN' && payload.role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // ==== 5. API protection untuk API non-publik ====
  if (pathname.startsWith('/api') && !isAuthApi && !isPublicApi) {
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const payload = verifyAccessToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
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
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};