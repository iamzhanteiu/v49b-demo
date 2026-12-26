module.exports = (req, res) => {
  const target = req.query.url || "http://localhost:4566/";
  res.writeHead(302, { Location: target });
  res.end();
};
