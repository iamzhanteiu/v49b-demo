const net = require('net');
const fs = require('fs');
const http = require('http');

module.exports = async (req, res) => {
  const results = {};
  
  // Check IPC path
  const ipcPath = process.env.VERCEL_IPC_PATH;
  results.ipc_path = ipcPath;
  
  if (ipcPath) {
    try {
      const stat = fs.statSync(ipcPath);
      results.ipc_exists = true;
      results.ipc_type = stat.isSocket() ? 'socket' : stat.isFile() ? 'file' : 'other';
    } catch(e) {
      results.ipc_exists = false;
      results.ipc_error = e.message;
    }
    
    // Try connecting
    try {
      const response = await new Promise((resolve, reject) => {
        const sock = net.createConnection(ipcPath, () => {
          sock.write('GET / HTTP/1.1\r\nHost: localhost\r\n\r\n');
        });
        let data = '';
        sock.on('data', (chunk) => { data += chunk; if (data.length > 5000) sock.destroy(); });
        sock.on('end', () => resolve(data));
        sock.on('error', (e) => reject(e));
        setTimeout(() => { sock.destroy(); resolve(data); }, 2000);
      });
      results.ipc_response = response.slice(0, 5000);
    } catch(e) {
      results.ipc_connect_error = e.message;
    }
  }
  
  // List /proc info
  try { results.proc_net_tcp = fs.readFileSync('/proc/net/tcp', 'utf8').slice(0, 2000); } catch(e) {}
  try { results.proc_net_tcp6 = fs.readFileSync('/proc/net/tcp6', 'utf8').slice(0, 2000); } catch(e) {}
  
  // Check /etc/hosts
  try { results.etc_hosts = fs.readFileSync('/etc/hosts', 'utf8'); } catch(e) {}
  
  // Check /etc/resolv.conf
  try { results.resolv_conf = fs.readFileSync('/etc/resolv.conf', 'utf8'); } catch(e) {}
  
  // Interesting env vars
  results.aws_lambda_runtime_api = process.env.AWS_LAMBDA_RUNTIME_API;
  results.vercel_handler = process.env.VERCEL_HANDLER;
  results.ld_preload = process.env.LD_PRELOAD;
  results.node_options = process.env.NODE_OPTIONS;
  
  res.status(200).json(results);
};
