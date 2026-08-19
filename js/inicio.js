/**
 * inicio.js — Conecta la vista de Inicio con la API (Google Apps Script)
 *
 * Requiere que js/api-config.js ya haya definido la constante
 * API_URL antes de que se cargue este archivo.
 */

document.addEventListener("DOMContentLoaded", cargarInicio);

async function cargarInicio() {
  const contenedorStats = document.querySelector(".stat-grid");
  const tabla = document.getElementById("inicio-table");

  // 1. Obtener la sesión activa
  const sesionTexto = sessionStorage.getItem("mesa_ayuda_session");
  const sesion = sesionTexto ? JSON.parse(sesionTexto) : null;

  if (!sesion || !sesion.autenticado) {
    window.location.replace("login.html");
    return;
  }

  // 2. Determinar el rol y datos del usuario
  const rolUsuario = String(sesion.rol || sesion.usuario?.rol || "").trim().toLowerCase();
  const esAdmin = rolUsuario === "admin" || rolUsuario === "administrador";
  
  const usuarioNombre = String(sesion.nombre || sesion.usuario?.nombre || "").trim().toLowerCase();
  const usuarioCorreo = String(sesion.correo || sesion.usuario?.correo || "").trim().toLowerCase();

  try {
    const solicitudes = await obtenerSolicitudes();

    // 3. Filtrar solicitudes: si no es admin, solo sus propias solicitudes (por correo o nombre)
    const solicitudesUsuario = esAdmin
      ? solicitudes
      : solicitudes.filter((s) => {
          const correoSol = String(s["Correo"] || s["correo"] || "").trim().toLowerCase();
          const nombreSol = String(s["Nombre"] || s["nombre"] || "").trim().toLowerCase();

          const coincideCorreo = usuarioCorreo && correoSol === usuarioCorreo;
          const coincideNombre = usuarioNombre && nombreSol === usuarioNombre;

          return coincideCorreo || coincideNombre;
        });

    pintarEstadisticas(solicitudesUsuario, contenedorStats);
    pintarTablaReciente(solicitudesUsuario, tabla);
  } catch (error) {
    console.error("Error cargando inicio:", error);
    if (tabla) {
      tabla.innerHTML = `<tr><td colspan="4">No se pudieron cargar los datos. Intenta de nuevo más tarde.</td></tr>`;
    }
  }
}

async function obtenerSolicitudes() {
  const respuesta = await fetch(`${API_URL}?ruta=solicitudes`);
  const datos = await respuesta.json();
  if (!datos.ok) throw new Error(datos.error || "Error desconocido de la API");
  return datos.solicitudes;
}

function hoyISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, "0");
  const d = String(hoy.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function pintarEstadisticas(solicitudes, contenedor) {
  if (!contenedor) return;

  const hoy = hoyISO();

  const creadasHoy = solicitudes.filter(
    (s) => (s["Fecha de creación"] || "").startsWith(hoy)
  ).length;

  const sinAsignar = solicitudes.filter((s) => !s["Responsable"]).length;

  const resueltasHoy = solicitudes.filter(
    (s) => s["Estado"] === "Resuelta" && s["Fecha de respuesta"] === hoy
  ).length;

  const pendientesTotal = solicitudes.filter(
    (s) => s["Estado"] === "Pendiente"
  ).length;

  const valores = contenedor.querySelectorAll(".stat-card .value");
  if (valores[0]) valores[0].textContent = creadasHoy;
  if (valores[1]) valores[1].textContent = sinAsignar;
  if (valores[2]) valores[2].textContent = pendientesTotal;
  if (valores[3]) valores[3].textContent = resueltasHoy;
}

function pintarTablaReciente(solicitudes, tabla) {
  if (!tabla) return;

  const recientes = [...solicitudes]
    .sort((a, b) =>
      (b["Fecha de creación"] || "").localeCompare(a["Fecha de creación"] || "")
    )
    .slice(0, 5);

  const filasHtml = recientes
    .map(
      (s) => `
    <tr>
      <td>${escaparHtml(s["ID Solicitud"])}</td>
      <td>${escaparHtml(s["Nombre"])}</td>
      <td>${escaparHtml(s["Tipo de solicitud"])}</td>
      <td>${escaparHtml(s["Estado"])}</td>
    </tr>`
    )
    .join("");

  tabla.innerHTML = `
    <thead>
      <tr>
        <th>ID</th>
        <th>Nombre</th>
        <th>Tipo</th>
        <th>Estado</th>
      </tr>
    </thead>
    <tbody>
      ${filasHtml || `<tr><td colspan="4">Sin solicitudes recientes.</td></tr>`}
    </tbody>
  `;
}

function escaparHtml(valor) {
  const texto = String(valor ?? "");
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}