// js/api-config.js

const API_URL = "/api/proxy"; // Llama a la Serverless Function de Vercel

async function apiGet(ruta, params = {}) {
  const query = new URLSearchParams({ ruta, ...params }).toString();
  const response = await fetch(`${API_URL}?${query}`);
  return await response.json();
}

async function apiPost(data) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  return await response.json();
}