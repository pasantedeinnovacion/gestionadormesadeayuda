export default async function handler(req, res) {
  // Configuración de cabeceras CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Responder a pre-solicitudes CORS
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Leer variables de entorno desde Vercel
  const GAS_URL = process.env.GAS_API_URL;
  const SECRET = process.env.GAS_APP_SECRET;

  // Validar configuración de variables de entorno
  if (!GAS_URL) {
    return res.status(500).json({
      ok: false,
      error: 'La variable de entorno GAS_API_URL no está configurada en Vercel.'
    });
  }

  try {
    // Petición GET
    if (req.method === 'GET') {
      const queryParams = new URLSearchParams({ ...req.query, secret: SECRET || '' });
      
      const response = await fetch(`${GAS_URL}?${queryParams}`, {
        method: 'GET',
        redirect: 'follow'
      });

      const data = await response.json();
      return res.status(200).json(data);
    }

    // Petición POST (Manejo de Login, OTP, etc.)
    if (req.method === 'POST') {
      // Garantiza que el body sea un objeto válido
      const bodyData = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const payload = { ...bodyData, secret: SECRET || '' };

      // IMPORTANTE: Se envía como text/plain para que e.postData.contents no llegue como undefined a Apps Script
      const response = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        redirect: 'follow'
      });

      const data = await response.json();
      return res.status(200).json(data);
    }

    return res.status(405).json({ ok: false, error: 'Método HTTP no permitido' });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Error en el Proxy Vercel: ' + error.message });
  }
}