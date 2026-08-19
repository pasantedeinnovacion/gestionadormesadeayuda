export default async function handler(req, res) {
  // Permite llamadas desde tu frontend (CORS)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Variables de entorno configuradas en Vercel
  const GAS_URL = process.env.GAS_API_URL;
  const SECRET = process.env.GAS_APP_SECRET;

  try {
    if (req.method === 'GET') {
      const queryParams = new URLSearchParams({ ...req.query, secret: SECRET });
      const response = await fetch(`${GAS_URL}?${queryParams}`);
      const data = await response.json();
      return res.status(200).json(data);
    } 

    if (req.method === 'POST') {
      // Si el body viene en String o JSON
      const bodyData = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const payload = { ...bodyData, secret: SECRET };

      const response = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      return res.status(200).json(data);
    }

    return res.status(405).json({ ok: false, error: 'Método no permitido' });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Error proxy: ' + error.message });
  }
}