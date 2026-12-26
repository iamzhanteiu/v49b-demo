export const config = { runtime: 'edge' };

export default async function handler(request) {
  const url = new URL(request.url);
  const targetUrl = url.searchParams.get('url');
  
  if (!targetUrl) {
    return new Response(JSON.stringify({ error: 'url param required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  
  try {
    const resp = await fetch(targetUrl, { redirect: 'follow' });
    const body = await resp.text();
    const headers = {};
    resp.headers.forEach((v, k) => { headers[k] = v; });
    
    return new Response(JSON.stringify({
      status: resp.status,
      headers: headers,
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
// deploy-trigger-1798315055
// imds probe 1798319715
// probe 1798320439
