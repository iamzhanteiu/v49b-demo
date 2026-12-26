import { NextResponse } from 'next/server';

export async function middleware(request) {
  const url = new URL(request.url);
  
  if (url.pathname.startsWith('/edge-proxy/')) {
    const targetUrl = url.searchParams.get('url');
    if (!targetUrl) {
      return new NextResponse(JSON.stringify({ error: 'url param required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    try {
      const resp = await fetch(targetUrl, { redirect: 'follow' });
      const body = await resp.text();
      const headers = {};
      resp.headers.forEach((v, k) => { headers[k] = v; });
      
      return new NextResponse(JSON.stringify({
        status: resp.status,
        headers: headers,
        body: body.slice(0, 50000),
        edge: true
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (e) {
      return new NextResponse(JSON.stringify({ error: e.message, edge: true }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/edge-proxy/:path*',
};
