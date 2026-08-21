// =============================================================
//  CONFIGURACIÓN DE LA API — Mesa de Ayuda HUN
// =============================================================
//
// El frontend ya NO le pega directamente a Google Apps Script.
// Le pega a esta ruta relativa de tu propio sitio (/api/mesa-ayuda),
// que es un Vercel Serverless Function (ver api/mesa-ayuda.js) que
// reenvía la petición al backend real. Así la URL de Apps Script
// nunca queda visible en el inspector del navegador.
//
// La URL real de Apps Script vive SOLO en la variable de entorno
// GAS_URL, configurada en el dashboard de Vercel — nunca en este
// archivo ni en ningún otro archivo del frontend.

const API_URL = "/api/mesa-ayuda";

if (typeof API_URL !== "string" || !API_URL) {
  console.error("API_URL no está configurada correctamente:", API_URL);
}