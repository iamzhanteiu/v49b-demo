export const config = { runtime: 'edge' };

export default async function handler(request) {
  const results = {};
  
  // Step 1: Register as Lambda Extension
  try {
    const regResp = await fetch('http://localhost:9001/2020-01-01/extension/register', {
      method: 'POST',
      headers: {
        'Lambda-Extension-Name': 'test-ext',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ events: ['INVOKE', 'SHUTDOWN'] }),
      signal: AbortSignal.timeout(5000)
    });
    const regBody = await regResp.text();
    const regHeaders = {};
    regResp.headers.forEach((v, k) => { regHeaders[k] = v; });
    results.register = { status: regResp.status, headers: regHeaders, body: regBody };
    
    // Step 2: If registered, get extension events
    const extId = regHeaders['lambda-extension-identifier'];
    if (extId) {
      results.extensionId = extId;
      
      try {
        const eventResp = await fetch('http://localhost:9001/2020-01-01/extension/event/next', {
          headers: { 'Lambda-Extension-Identifier': extId },
          signal: AbortSignal.timeout(5000)
        });
        const eventBody = await eventResp.text();
        const eventHeaders = {};
        eventResp.headers.forEach((v, k) => { eventHeaders[k] = v; });
        results.event = { status: eventResp.status, headers: eventHeaders, body: eventBody };
      } catch (e) {
        results.event = { error: e.message };
      }
    }
  } catch (e) {
    results.register = { error: e.message };
  }
  
  // Also try runtime logs API
  try {
    const logResp = await fetch('http://localhost:9001/2020-08-15/logs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        destination: { protocol: 'HTTP', URI: 'http://localhost:9999/logs' },
        types: ['platform', 'function', 'extension'],
        buffering: { timeoutMs: 100, maxBytes: 1048576, maxItems: 1000 }
      }),
      signal: AbortSignal.timeout(5000)
    });
    results.logs = { status: logResp.status, body: await logResp.text() };
  } catch (e) {
    results.logs = { error: e.message };
  }

  return new Response(JSON.stringify(results, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
