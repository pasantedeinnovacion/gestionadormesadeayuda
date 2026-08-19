document.addEventListener("DOMContentLoaded", inicializarPanel);

// Paleta para la dona: se usa en orden y se cicla si hay más tipos
// de los que hay colores (poco probable, pero por si acaso).
const COLORES_DONA = ["#0f2a4a", "#5c6b7a", "#e8a33d", "#8e44ad", "#16a085", "#c0392b", "#2980b9"];

async function inicializarPanel() {
  await Promise.all([
    cargarResumenPanel(),
    cargarSolicitudesPanel()
  ]);
}


/* =============================================================
   TARJETAS DE RESUMEN (?ruta=resumen)
   ============================================================= */

async function cargarResumenPanel() {
  try {
    const respuesta = await fetch(`${API_URL}?ruta=resumen`);
    if (!respuesta.ok) throw new Error("No fue posible consultar el resumen.");

    const datos = await respuesta.json();
    if (!datos.ok) throw new Error(datos.error || "Error al consultar el resumen.");

    setTexto("stat-total", datos.total);
    setTexto("stat-pendientes", datos.pendientes);
    setTexto("stat-proceso", datos.enProceso);
    setTexto("stat-resueltas", datos.resueltas);

  } catch (error) {
    console.error("Error cargando el resumen:", error);
    ["stat-total", "stat-pendientes", "stat-proceso", "stat-resueltas"].forEach(function (id) {
      setTexto(id, "—");
    });
  }
}

function setTexto(id, valor) {
  const el = document.getElementById(id);
  if (el) el.textContent = valor ?? "—";
}


/* =============================================================
   TABLA DE RECIENTES + DONA POR TIPO (?ruta=solicitudes)
   ============================================================= */

async function cargarSolicitudesPanel() {
  const tabla = document.getElementById("panel-table");

  if (tabla) {
    tabla.innerHTML = `
      <thead>
        <tr><th>ID</th><th>Nombre</th><th>Tipo</th><th>Fecha</th><th>Estado</th></tr>
      </thead>
      <tbody>
        <tr><td colspan="5" style="text-align:center;padding:20px;">Cargando solicitudes...</td></tr>
      </tbody>
    `;
  }

  try {
    const respuesta = await fetch(`${API_URL}?ruta=solicitudes`);
    if (!respuesta.ok) throw new Error("No fue posible consultar las solicitudes.");

    const datos = await respuesta.json();
    if (!datos.ok) throw new Error(datos.error || "Error al consultar solicitudes.");

    const solicitudes = datos.solicitudes || [];

    // Tabla: las 5 más recientes
    const recientes = solicitudes.slice().reverse().slice(0, 5);
    renderizarSolicitudesPanel(recientes);

    // Dona: distribución real por "Tipo de solicitud"
    renderizarDonaPorTipo(solicitudes);

  } catch (error) {
    console.error("Error cargando solicitudes:", error);

    if (tabla) {
      tabla.innerHTML = `
        <tbody>
          <tr><td colspan="5" style="text-align:center;padding:20px;color:#b42318;">
            No fue posible cargar las solicitudes.
          </td></tr>
        </tbody>
      `;
    }

    const legend = document.getElementById("donut-legend");
    if (legend) legend.innerHTML = `<div class="legend-row">No fue posible cargar los datos.</div>`;
  }
}


function renderizarSolicitudesPanel(solicitudes) {
  const tabla = document.getElementById("panel-table");
  if (!tabla) return;

  if (!solicitudes.length) {
    tabla.innerHTML = `
      <tbody>
        <tr><td colspan="5" style="text-align:center;padding:20px;">No hay solicitudes registradas.</td></tr>
      </tbody>
    `;
    return;
  }

  tabla.innerHTML = `
    <thead>
      <tr><th>ID</th><th>Nombre</th><th>Tipo</th><th>Fecha</th><th>Estado</th></tr>
    </thead>
    <tbody>
      ${solicitudes.map(function (solicitud) {
        const estado = String(solicitud["Estado"] || "Pendiente");
        return `
          <tr>
            <td><strong>${escaparHTML(solicitud["ID Solicitud"])}</strong></td>
            <td>${escaparHTML(solicitud["Nombre"])}</td>
            <td>${escaparHTML(solicitud["Tipo de solicitud"])}</td>
            <td>${escaparHTML(solicitud["Fecha de solicitud"])}</td>
            <td><span class="estado-badge ${obtenerClaseEstado(estado)}">${escaparHTML(estado)}</span></td>
          </tr>
        `;
      }).join("")}
    </tbody>
  `;
}


/* =============================================================
   DONA "Solicitudes por tipo"
   ============================================================= */

// Agrupa por Tipo de solicitud, toma los 4 tipos más frecuentes y
// agrupa el resto como "Otros" (si sobran), y dibuja los <circle>
// del SVG con el mismo truco de stroke-dasharray/dashoffset que
// traía el mockup original.
function renderizarDonaPorTipo(solicitudes) {
  const total = solicitudes.length;
  document.getElementById("donut-total").textContent = total;

  const svg = document.getElementById("donut-svg");
  const legend = document.getElementById("donut-legend");
  if (!svg || !legend) return;

  // Quita círculos de datos previos (deja el círculo base gris y los textos)
  svg.querySelectorAll("circle[data-segmento]").forEach(function (c) { c.remove(); });

  if (total === 0) {
    legend.innerHTML = `<div class="legend-row">No hay solicitudes registradas.</div>`;
    return;
  }

  const conteos = {};
  solicitudes.forEach(function (s) {
    const tipo = String(s["Tipo de solicitud"] || "Sin tipo").trim() || "Sin tipo";
    conteos[tipo] = (conteos[tipo] || 0) + 1;
  });

  let entradas = Object.keys(conteos)
    .map(function (tipo) { return { tipo: tipo, cantidad: conteos[tipo] }; })
    .sort(function (a, b) { return b.cantidad - a.cantidad; });

  const MAX_SEGMENTOS = 4;
  if (entradas.length > MAX_SEGMENTOS) {
    const principales = entradas.slice(0, MAX_SEGMENTOS - 1);
    const resto = entradas.slice(MAX_SEGMENTOS - 1);
    const sumaResto = resto.reduce(function (acc, e) { return acc + e.cantidad; }, 0);
    entradas = principales.concat([{ tipo: "Otros", cantidad: sumaResto }]);
  }

  let acumulado = 0;
  const circleBase = svg.querySelector("circle");
  let legendHTML = "";

  entradas.forEach(function (entrada, i) {
    const porcentaje = (entrada.cantidad / total) * 100;
    const color = COLORES_DONA[i % COLORES_DONA.length];
    const offset = 25 - acumulado;

    const circulo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circulo.setAttribute("cx", "18");
    circulo.setAttribute("cy", "18");
    circulo.setAttribute("r", "15.9");
    circulo.setAttribute("fill", "none");
    circulo.setAttribute("stroke", color);
    circulo.setAttribute("stroke-width", "4");
    circulo.setAttribute("stroke-dasharray", `${porcentaje.toFixed(2)} ${(100 - porcentaje).toFixed(2)}`);
    circulo.setAttribute("stroke-dashoffset", offset.toFixed(2));
    circulo.setAttribute("data-segmento", entrada.tipo);
    circleBase.after(circulo);

    legendHTML += `
      <div class="legend-row">
        <span class="legend-label"><span class="legend-dot" style="background:${color}"></span>${escaparHTML(entrada.tipo)}</span>
        <span class="legend-val">${Math.round(porcentaje)}%</span>
      </div>
    `;

    acumulado += porcentaje;
  });

  legend.innerHTML = legendHTML;
}


function obtenerClaseEstado(estado) {
  const valor = estado.toLowerCase().trim();
  if (valor === "resuelta") return "estado-resuelta";
  if (valor === "en proceso") return "estado-proceso";
  return "estado-pendiente";
}


function escaparHTML(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}