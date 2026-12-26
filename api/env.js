module.exports = (req, res) => {
  const dns = require('dns');
  const os = require('os');
  const net = os.networkInterfaces();
  const info = {
    env_keys: Object.keys(process.env).filter(k => !k.match(/AWS_SECRET|AWS_SESSION|TOKEN|SECRET|KEY|PASSWORD/i)),
    hostname: os.hostname(),
    network: {},
    dns_servers: dns.getServers(),
    platform: os.platform(),
    arch: os.arch(),
    uptime: os.uptime()
  };
  for (const [name, addrs] of Object.entries(net)) {
    info.network[name] = addrs.map(a => ({address: a.address, family: a.family, internal: a.internal}));
  }
  // Get specific env vars
  info.aws_region = process.env.AWS_REGION;
  info.aws_execution_env = process.env.AWS_EXECUTION_ENV;
  info.vercel_region = process.env.VERCEL_REGION;
  info.vercel_env = process.env.VERCEL_ENV;
  info.vercel_url = process.env.VERCEL_URL;
  res.status(200).json(info);
};
