module.exports = (req, res) => {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    env[k] = v;
  }
  res.json(env);
};
// 1798314869
