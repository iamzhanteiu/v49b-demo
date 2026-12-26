module.exports = async (req, res) => {
  const url = req.query.url || "http://localhost:4566/";
  try {
    const r = await fetch(url, { redirect: "follow" });
    const body = await r.text();
    const headers = {};
    r.headers.forEach((v, k) => { headers[k] = v; });
    res.status(200).json({
      status: r.status,
      headers: headers,
      body: body.slice(0, 50000)
    });
  } catch (e) {
    res.status(500).json({ error: e.message, stack: e.stack });
  }
};
