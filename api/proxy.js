export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const GAS_URL = process.env.GAS_API_URL;
  const SECRET = process.env.GAS_APP_SECRET;

  // Validación de variables antes de intentar la petición
  if (!GAS_URL) {
    return res.status(500).json({ 
      ok: false, 
      error: 'La variable de entorno GAS_API_URL no está configurada en Vercel.' 
    });
  }

  try {
    if (req.method === 'GET') {
      const queryParams = new URLSearchParams({ ...req.query, secret: SECRET || '' });
      
      const response = await fetch(`${GAS_URL}?${queryParams}`, {
        method: 'GET',
        redirect: 'follow' // Fuerza a Node/Vercel a seguir la redirección 302 de Google Apps Script
      });

      const data = await response.json();
      return res.status(200).json(data);
    } 

    if (req.method === 'POST') {
      const bodyData = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const payload = { ...bodyData, secret: SECRET || '' };

      const response = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Usar text/plain evita bloqueos CORS de Google
        body: JSON.stringify(payload),
        redirect: 'follow' // Fuerza a seguir la redirección 302
      });

      const data = await response.json();
      return res.status(200).json(data);
    }

    return res.status(405).json({ ok: false, error: 'Método no permitido' });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Error proxy: ' + error.message });
  }
}