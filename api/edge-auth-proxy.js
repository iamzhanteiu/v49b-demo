export const config = { runtime: 'edge' };

export default async function handler(request) {
  const url = new URL(request.url);
  const targetUrl = url.searchParams.get('url');
  const authHeader = url.searchParams.get('auth');
  
  if (!targetUrl) {
    return new Response(JSON.stringify({ error: 'url param required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  
  const headers = {};
  if (authHeader) {
    headers['Authorization'] = 'Bearer ' + authHeader;
  }
  
  // Forward any custom headers from x-custom-* request headers
  request.headers.forEach((v, k) => {
    if (k.startsWith('x-custom-')) {
      headers[k.replace('x-custom-', '')] = v;
    }
  });
  
  try {
    const resp = await fetch(targetUrl, { 
      redirect: 'follow',
      headers: headers,
    });
    const body = await resp.text();
    const respHeaders = {};
    resp.headers.forEach((v, k) => { respHeaders[k] = v; });
    
    return new Response(JSON.stringify({
      status: resp.status,
      headers: respHeaders,
      body: body.slice(0, 50000),
      runtime: 'edge'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message, runtime: 'edge' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
