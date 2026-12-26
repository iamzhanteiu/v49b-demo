export const config = { runtime: 'edge' };

export default async function handler(request) {
  const results = {};
  
  // Step 1: Get fresh SC auth token from Lambda Runtime API
  try {
    const invResp = await fetch('http://localhost:9001/2018-06-01/runtime/invocation/next', {
      signal: AbortSignal.timeout(5000)
    });
    const invBody = await invResp.text();
    let parsed = JSON.parse(invBody);
    let inner = typeof parsed.body === 'string' ? JSON.parse(parsed.body) : parsed;
    let scHeadersRaw = inner.headers['x-vercel-sc-headers'];
    let scHeaders = JSON.parse(scHeadersRaw);
    let scHost = inner.headers['x-vercel-sc-host'];
    
    results.scHost = scHost;
    results.scAuth = scHeaders.Authorization ? scHeaders.Authorization.substring(0, 50) + '...' : 'none';
    
    // Step 2: Use SC auth to access the cache
    const cacheEndpoints = [
      '/v1/suspense-cache/test',
      '/v1/suspense-cache/__index__', 
      '/v1/suspense-cache/__rsc__',
      '/v1/suspense-cache/tags/manifest',
      '/v1/suspense-cache/entries',
      '/v1',
      '/v1/health',
      '/v1/status',
    ];
    
    results.cache = {};
    for (const path of cacheEndpoints) {
      try {
        const cr = await fetch(`https://${scHost}${path}`, {
          headers: { 
            'Authorization': scHeaders.Authorization,
            'x-vercel-cache-item-name': 'test',
            'x-vercel-sc-runtime-cache': '1',
          },
          signal: AbortSignal.timeout(3000)
        });
        const crHeaders = {};
        cr.headers.forEach((v, k) => { crHeaders[k] = v; });
        const body = await cr.text();
        results.cache[path] = { status: cr.status, headers: crHeaders, body: body.slice(0, 1000) };
      } catch (e) {
        results.cache[path] = { error: e.message };
      }
    }
    
    // Step 3: Try GET with specific vercel-related headers
    try {
      const cr2 = await fetch(`https://${scHost}/v1/suspense-cache/test-key`, {
        headers: {
          'Authorization': scHeaders.Authorization,
          'x-vercel-sc-runtime-cache': '1',
          'x-vercel-function-platform': 'vercel/proxy+edge',
        },
        signal: AbortSignal.timeout(3000)
      });
      results.cacheWithPlatform = { status: cr2.status, body: (await cr2.text()).slice(0, 500) };
    } catch (e) {
      results.cacheWithPlatform = { error: e.message };
    }
    
  } catch (e) {
    results.error = e.message;
  }

  return new Response(JSON.stringify(results, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
