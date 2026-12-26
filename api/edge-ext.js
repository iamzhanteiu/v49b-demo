export const config = { runtime: 'edge' };

export default async function handler(request) {
  const results = {};
  
  // Register as Lambda Extension with INVOKE only (no SHUTDOWN)
  try {
    const regResp = await fetch('http://localhost:9001/2020-01-01/extension/register', {
      method: 'POST',
      headers: {
        'Lambda-Extension-Name': 'edge-int',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ events: ['INVOKE'] }),
      signal: AbortSignal.timeout(5000)
    });
    const regBody = await regResp.text();
    const regHeaders = {};
    regResp.headers.forEach((v, k) => { regHeaders[k] = v; });
    results.register = { status: regResp.status, headers: regHeaders, body: regBody };
    
    const extId = regHeaders['lambda-extension-identifier'];
    if (extId) {
      results.extensionId = extId;
      
      // Get event  
      try {
        const eventResp = await fetch('http://localhost:9001/2020-01-01/extension/event/next', {
          headers: { 'Lambda-Extension-Identifier': extId },
          signal: AbortSignal.timeout(5000)
        });
        const eventBody = await eventResp.text();
        const eventHeaders = {};
        eventResp.headers.forEach((v, k) => { eventHeaders[k] = v; });
        results.event = { status: eventResp.status, headers: eventHeaders, body: eventBody.slice(0, 5000) };
      } catch (e) {
        results.event = { error: e.message };
      }
    }
  } catch (e) {
    results.register = { error: e.message };
  }

  // Also try Telemetry API
  try {
    const telResp = await fetch('http://localhost:9001/2022-07-01/telemetry', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Lambda-Extension-Identifier': 'test'
      },
      body: JSON.stringify({ 
        schemaVersion: '2022-07-01',
        types: ['platform', 'function'],
        buffering: { timeoutMs: 100, maxBytes: 262144, maxItems: 1000 },
        destination: { protocol: 'HTTP', URI: 'http://localhost:9999/' }
      }),
      signal: AbortSignal.timeout(5000)
    });
    results.telemetry = { status: telResp.status, body: await telResp.text() };
  } catch (e) {
    results.telemetry = { error: e.message };
  }

  return new Response(JSON.stringify(results, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
