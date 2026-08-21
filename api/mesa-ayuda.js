// =============================================================
//  PROXY — Vercel Serverless Function
// =============================================================
//
// Esta función corre en el SERVIDOR de Vercel, no en el navegador.
// El frontend le pega a ESTA ruta (/api/mesa-ayuda), y esta función
// es la que internamente reenvía la petición a la URL real de
// Google Apps Script. Así, la URL de Apps Script nunca aparece en
// el Network tab del inspector del navegador del usuario.
//
// -------------------------------------------------------------
// CONFIGURACIÓN NECESARIA EN VERCEL
// -------------------------------------------------------------
// 1. En el dashboard de Vercel de tu proyecto: Settings > Environment
//    Variables.
// 2. Crea una variable llamada GAS_URL con el valor de tu URL real
//    de Apps Script (la que termina en /exec).
// 3. Vuelve a desplegar (redeploy) para que tome la variable.
//
// En local, para probar con `vercel dev`, crea un archivo .env.local
// (NO lo subas a git) con:
//   GAS_URL=https://script.google.com/macros/s/TU_ID_REAL/exec
// =============================================================

export default async function handler(req, res) {
  const GAS_URL = process.env.GAS_URL;

  if (!GAS_URL) {
    return res.status(500).json({
      ok: false,
      error: "GAS_URL no está configurada en las variables de entorno del servidor."
    });
  }

  try {
    if (req.method === "GET") {
      // Reconstruye los query params (?ruta=..., &id=..., etc.)
      const params = new URLSearchParams(req.query).toString();
      const url = params ? `${GAS_URL}?${params}` : GAS_URL;

      const respuesta = await fetch(url, { method: "GET" });
      const texto = await respuesta.text();

      res.setHeader("Content-Type", "application/json");
      return res.status(200).send(texto);
    }

    if (req.method === "POST") {
      // Cuando el frontend manda Content-Type: text/plain (para evitar
      // el preflight OPTIONS), Vercel NO parsea el body como JSON —
      // req.body llega como string crudo. Si ya viene parseado como
      // objeto (Content-Type: application/json), lo dejamos igual.
      let payload = req.body;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch (parseError) {
          return res.status(400).json({
            ok: false,
            error: "No se pudo interpretar el cuerpo de la petición."
          });
        }
      }

      const respuesta = await fetch(GAS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {})
      });
      const texto = await respuesta.text();

      res.setHeader("Content-Type", "application/json");
      return res.status(200).send(texto);
    }

    return res.status(405).json({ ok: false, error: "Método no permitido." });

  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: "Error al conectar con el backend: " + error.message
    });
  }
}