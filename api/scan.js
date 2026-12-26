const net = require('net');

module.exports = async (req, res) => {
  const host = req.query.host || "127.0.0.1";
  const ports = (req.query.ports || "80,443,3000,4566,5432,6379,8080,8443,9090,9200,11211,27017").split(",").map(Number);
  const timeout = parseInt(req.query.timeout) || 1000;
  const results = {};
  
  const scanPort = (h, p) => new Promise(resolve => {
    const sock = new net.Socket();
    sock.setTimeout(timeout);
    sock.on('connect', () => { results[p] = 'open'; sock.destroy(); resolve(); });
    sock.on('timeout', () => { results[p] = 'timeout'; sock.destroy(); resolve(); });
    sock.on('error', (e) => { results[p] = e.code; sock.destroy(); resolve(); });
    sock.connect(p, h);
  });
  
  await Promise.all(ports.map(p => scanPort(host, p)));
  res.status(200).json({ host, results });
};
