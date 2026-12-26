const net = require('net');

module.exports = async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const targetHost = url.searchParams.get('host') || '13.229.243.188';
  const targetPort = parseInt(url.searchParams.get('port') || '43108');
  const results = {};
  
  // Test 1: Try raw TCP connect from Node.js runtime
  const tcpResult = await new Promise((resolve) => {
    const sock = new net.Socket();
    sock.setTimeout(5000);
    
    sock.on('connect', () => {
      resolve({ connected: true, localAddr: sock.localAddress, localPort: sock.localPort });
      sock.destroy();
    });
    sock.on('error', (e) => resolve({ connected: false, error: e.message, code: e.code }));
    sock.on('timeout', () => { resolve({ connected: false, error: 'timeout' }); sock.destroy(); });
    
    sock.connect(targetPort, targetHost);
  });
  results.tcp_connect = tcpResult;
  
  // Test 2: Try HTTP fetch to the callback IP from Node.js
  for (const proto of ['http', 'https']) {
    const testUrl = `${proto}://${targetHost}:${targetPort}/`;
    try {
      const r = await fetch(testUrl, { signal: AbortSignal.timeout(5000) });
      const b = await r.text();
      results[`${proto}_fetch`] = { status: r.status, body: b.slice(0, 500) };
    } catch (e) {
      results[`${proto}_fetch`] = { error: e.message };
    }
  }
  
  // Test 3: Try HTTP to various ports on that host
  for (const p of [80, 443, 8080, 9001]) {
    try {
      const r = await fetch(`http://${targetHost}:${p}/`, { signal: AbortSignal.timeout(3000) });
      const b = await r.text();
      results[`http_port_${p}`] = { status: r.status, body: b.slice(0, 200) };
    } catch (e) {
      results[`http_port_${p}`] = { error: e.message };
    }
  }
  
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(results, null, 2));
};
