import { NextRequest, NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  verifyInternalPdfTokenEdge,
  verifySessionTokenEdge,
} from '@/lib/authEdge';

const INTERNAL_PDF_HEADER = 'x-labwise-pdf-render';

const PUBLIC_EXACT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/mobile-cert',
  '/api/backup/google/callback',
  '/api/license/status',
  '/license-required',
]);

function isStaticAssetPath(pathname: string): boolean {
  if (pathname.startsWith('/api/')) {
    return false;
  }
  if (
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return true;
  }
  return /\.(?:png|jpe?g|gif|svg|ico|webp|woff2?|ttf|css|js|map)$/i.test(pathname);
}

function buildPublicUrl(path: string, request: NextRequest): URL {
  const directHost = request.headers.get('host')?.trim();
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const isLoopbackUpstream =
    request.nextUrl.hostname === '127.0.0.1' || request.nextUrl.hostname === 'localhost';
  // Only honor x-forwarded-* when upstream arrived via the local loopback proxy without overriding a distinct Host header.
  const host = directHost || (isLoopbackUpstream ? forwardedHost : undefined);
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const proto =
    isLoopbackUpstream && (forwardedProto === 'https' || forwardedProto === 'http')
      ? forwardedProto
      : request.nextUrl.protocol.replace(/:$/, '') || 'http';

  if (host && /^[a-zA-Z0-9._:\[\]-]+$/.test(host)) {
    return new URL(path, `${proto}://${host}`);
  }
  return new URL(path, request.url);
}

function forwardWithCleanHeaders(request: NextRequest, isPdfRender = false): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(INTERNAL_PDF_HEADER);
  if (isPdfRender) {
    requestHeaders.set(INTERNAL_PDF_HEADER, '1');
  }
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isStaticAssetPath(pathname)) {
    return NextResponse.next();
  }

  if (PUBLIC_EXACT_PATHS.has(pathname)) {
    return forwardWithCleanHeaders(request, false);
  }

  // Allow server-side headless Chrome to render /reports/[orderId] only with a valid short-lived HMAC token.
  const reportMatch = pathname.match(/^\/reports\/([^/]+)$/);
  if (reportMatch && reportMatch[1] !== 'batch') {
    const pdfToken = request.nextUrl.searchParams.get('__pdf_token');
    if (pdfToken) {
      const validPdfToken = await verifyInternalPdfTokenEdge(pdfToken, decodeURIComponent(reportMatch[1]));
      if (validPdfToken) {
        return forwardWithCleanHeaders(request, true);
      }
    }
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionTokenEdge(rawCookie);

  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(buildPublicUrl('/', request));
    }
    return forwardWithCleanHeaders(request, false);
  }

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'يرجى تسجيل الدخول أولاً (Authentication required)' },
        { status: 401 }
      );
    }

    const loginUrl = buildPublicUrl('/login', request);
    const nextPath = `${pathname}${search}`;
    if (nextPath && nextPath !== '/') {
      loginUrl.searchParams.set('next', nextPath);
    }
    const response = NextResponse.redirect(loginUrl);
    if (rawCookie) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  return forwardWithCleanHeaders(request, false);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
