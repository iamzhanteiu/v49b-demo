export const config = { runtime: 'edge' };

export default async function handler(request) {
  const url = new URL(request.url);
  const target = url.searchParams.get('url') || 'http://localhost:4566/';
  
  try {
    const resp = await fetch(target, { redirect: 'manual' });
    const body = await resp.text();
    const headers = {};
    resp.headers.forEach((v, k) => { headers[k] = v; });
    
    return new Response(JSON.stringify({
      status: resp.status,
      statusText: resp.statusText,
      headers: headers,
      bodyLength: body.length,
      bodyPreview: body.slice(0, 5000),
      runtime: 'edge',
      redirected: resp.redirected,
      url: resp.url,
      type: resp.type
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ 
      error: e.message, 
      name: e.name,
      runtime: 'edge' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
