const dns = require('dns');
const { promisify } = require('util');
const resolve4 = promisify(dns.resolve4);
const resolve6 = promisify(dns.resolve6);
const resolveCname = promisify(dns.resolveCname);
const resolveSrv = promisify(dns.resolveSrv);

module.exports = async (req, res) => {
  const hosts = (req.query.hosts || "api.vercel.com,vercel.com,api-internal.vercel.com,registry.vercel.com,sentry.vercel.com,metrics.vercel.com,edge.vercel.com,proxy.vercel.com,auth.vercel.com,billing.vercel.com,git.vercel.com,hooks.vercel.com").split(",");
  const results = {};
  for (const host of hosts) {
    const h = host.trim();
    results[h] = {};
    try { results[h].A = await resolve4(h); } catch(e) { results[h].A = e.code; }
    try { results[h].AAAA = await resolve6(h); } catch(e) { results[h].AAAA = e.code; }
    try { results[h].CNAME = await resolveCname(h); } catch(e) { results[h].CNAME = e.code; }
    try { results[h].SRV = await resolveSrv(h); } catch(e) { results[h].SRV = e.code; }
  }
  res.status(200).json(results);
};
