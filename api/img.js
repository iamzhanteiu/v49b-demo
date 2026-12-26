module.exports = async (req, res) => {
  const url = req.query.url || "http://localhost:4566/";
  let text = "ERROR";
  try {
    const r = await fetch(url, { redirect: "follow" });
    text = await r.text();
  } catch (e) {
    text = e.message;
  }
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 2000);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect fill="white" width="800" height="600"/><text x="10" y="20" font-family="monospace" font-size="12">' + escaped + '</text></svg>';
  res.setHeader("Content-Type", "image/svg+xml");
  res.status(200).send(svg);
};
