/**
 * solicitudes.js
 * Carga, filtra y pagina las solicitudes de Mesa de Ayuda.
 *
 * Ajustado al backend real (código.gs):
 *  - GET { API_URL }?ruta=solicitudes -> { ok, solicitudes: [...], total }
 *  - Cada fila usa las llaves EXACTAS de ENCABEZADOS_SOLICITUDES.
 *
 * VISIBILIDAD POR ROL:
 *  - Un usuario con rol "Administrador" ve todas las solicitudes.
 *  - Cualquier otro rol solo ve las solicitudes donde "Nombre" o "Correo"
 *    coinciden con la sesión activa.
 */

(function () {
  const FILAS_POR_PAGINA = 10;

  let todasLasSolicitudes = [];
  let solicitudesFiltradas = [];
  let paginaActual = 1;
  let usuarioSesion = null;

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    usuarioSesion = obtenerUsuarioSesion();
    cablearEventos();
    await cargarSolicitudes();
  }

  function obtenerUsuarioSesion() {
    try {
      const crudo =
        sessionStorage.getItem("mesa_ayuda_session") ||
        localStorage.getItem("mesa_ayuda_usuario");
      return crudo ? JSON.parse(crudo) : null;
    } catch (e) {
      console.error("No se pudo leer la sesión del usuario:", e);
      return null;
    }
  }

  function esAdmin() {
    if (!usuarioSesion) return false;
    const rol = String(usuarioSesion.rol || usuarioSesion.role || "")
      .trim()
      .toLowerCase();
    return rol === "administrador" || rol === "admin";
  }

  function normalizarTexto(texto) {
    return String(texto || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""); // Remueve tildes para evitar descalificaciones arbitrarias
  }

  function cablearEventos() {
    const btnFiltrar = document.querySelector('[data-action="filtrar"]');
    const btnLimpiar = document.querySelector('[data-action="limpiar"]');

    if (btnFiltrar)
      btnFiltrar.addEventListener("click", () => {
        paginaActual = 1;
        aplicarFiltros();
      });

    if (btnLimpiar) btnLimpiar.addEventListener("click", limpiarFiltros);

    const buscar = document.getElementById("f-buscar");
    if (buscar)
      buscar.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          paginaActual = 1;
          aplicarFiltros();
        }
      });
  }

  async function cargarSolicitudes() {
    const tabla = document.getElementById("solicitudes-table");
    tabla.innerHTML = `<tr><td colspan="8" style="padding:16px;text-align:center;color:var(--gray-500,#888)">Cargando solicitudes…</td></tr>`;

    try {
      const url = typeof API_URL !== "undefined" ? API_URL : window.API_URL;
      if (!url) throw new Error("API_URL no está definida (revisa js/api-config.js)");

      const resp = await fetch(`${url}?ruta=solicitudes`, { method: "GET" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();

      if (!data || data.ok === false) {
        throw new Error(data && data.error ? data.error : "Respuesta inválida del servidor");
      }

      let solicitudes = data.solicitudes || [];

      // --- FILTRO DE VISIBILIDAD POR ROL ---
      if (!esAdmin()) {
        const nombreSesion = normalizarTexto(
          usuarioSesion?.nombre || usuarioSesion?.nombreCompleto || usuarioSesion?.usuario
        );
        const correoSesion = normalizarTexto(usuarioSesion?.correo || usuarioSesion?.email);

        solicitudes = solicitudes.filter((s) => {
          const nombreSolicitud = normalizarTexto(s["Nombre"] || s["Solicitante"]);
          const correoSolicitud = normalizarTexto(s["Correo"] || s["Email"]);

          // Coincide por nombre o por correo electrónico
          const coincideNombre = nombreSesion && nombreSolicitud === nombreSesion;
          const coincideCorreo = correoSesion && correoSolicitud === correoSesion;

          return coincideNombre || coincideCorreo;
        });
      }

      todasLasSolicitudes = solicitudes;
      poblarFiltros(todasLasSolicitudes);
      solicitudesFiltradas = [...todasLasSolicitudes];
      renderTabla();
    } catch (err) {
      console.error("Error cargando solicitudes:", err);
      tabla.innerHTML = `<tr><td colspan="8" style="padding:16px;text-align:center;color:var(--red,#c0392b)">
        No se pudieron cargar las solicitudes. ${err.message || ""}
      </td></tr>`;
    }
  }

  function poblarFiltros(solicitudes) {
    const tipos = [...new Set(solicitudes.map((s) => s["Tipo de solicitud"]).filter(Boolean))];
    const estados = [...new Set(solicitudes.map((s) => s["Estado"]).filter(Boolean))];

    llenarSelect("f-tipo", "Todos los tipos", tipos);
    llenarSelect("f-estado", "Todos los estados", estados);
  }

  function llenarSelect(id, textoDefault, valores) {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML =
      `<option value="">${textoDefault}</option>` +
      valores.map((v) => `<option value="${v}">${v}</option>`).join("");
  }

  function aplicarFiltros() {
    const buscar = normalizarTexto(document.getElementById("f-buscar")?.value);
    const tipo = document.getElementById("f-tipo")?.value;
    const estado = document.getElementById("f-estado")?.value;
    const fSolicitud = document.getElementById("f-fecha-solicitud")?.value;
    const fMontaje = document.getElementById("f-fecha-montaje")?.value;
    const fRespuesta = document.getElementById("f-fecha-respuesta")?.value;

    solicitudesFiltradas = todasLasSolicitudes.filter((s) => {
      if (buscar) {
        const coincideId = normalizarTexto(s["ID Solicitud"]).includes(buscar);
        const coincideNombre = normalizarTexto(s["Nombre"]).includes(buscar);
        if (!coincideId && !coincideNombre) return false;
      }
      if (tipo && s["Tipo de solicitud"] !== tipo) return false;
      if (estado && s["Estado"] !== estado) return false;
      if (fSolicitud && s["Fecha de solicitud"] !== fSolicitud) return false;
      if (fMontaje && s["Fecha de montaje"] !== fMontaje) return false;
      if (fRespuesta && s["Fecha de respuesta"] !== fRespuesta) return false;
      return true;
    });

    renderTabla();
  }

  function limpiarFiltros() {
    const ids = ["f-buscar", "f-tipo", "f-estado", "f-fecha-solicitud", "f-fecha-montaje", "f-fecha-respuesta"];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });

    paginaActual = 1;
    solicitudesFiltradas = [...todasLasSolicitudes];
    renderTabla();
  }

  function renderTabla() {
    const tabla = document.getElementById("solicitudes-table");
    const total = solicitudesFiltradas.length;
    const totalPaginas = Math.max(1, Math.ceil(total / FILAS_POR_PAGINA));
    paginaActual = Math.min(paginaActual, totalPaginas);

    const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
    const pagina = solicitudesFiltradas.slice(inicio, inicio + FILAS_POR_PAGINA);

    if (total === 0) {
      tabla.innerHTML = `<tr><td colspan="8" style="padding:16px;text-align:center;color:var(--gray-500,#888)">
        No se encontraron solicitudes asociadas a su cuenta.
      </td></tr>`;
    } else {
      tabla.innerHTML = `
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Tipo de solicitud</th>
            <th>Estado</th>
            <th>Fecha de solicitud</th>
            <th>Fecha de montaje</th>
            <th>Fecha de respuesta</th>
            <th>Responsable</th>
          </tr>
        </thead>
        <tbody>
          ${pagina.map(filaHTML).join("")}
        </tbody>
      `;

      tabla.querySelectorAll("tbody tr[data-id]").forEach((tr) => {
        tr.addEventListener("click", () => {
          window.location.href = `detalle.html?id=${encodeURIComponent(tr.dataset.id)}`;
        });
      });
    }

    actualizarPie(total, inicio, pagina.length, totalPaginas);
  }

  function filaHTML(s) {
    const id = s["ID Solicitud"] ?? "";
    return `
      <tr data-id="${id}" style="cursor:pointer">
        <td>${id}</td>
        <td>${s["Nombre"] ?? ""}</td>
        <td>${s["Tipo de solicitud"] ?? ""}</td>
        <td><span class="badge-estado">${s["Estado"] ?? ""}</span></td>
        <td>${formatearFecha(s["Fecha de solicitud"])}</td>
        <td>${formatearFecha(s["Fecha de montaje"])}</td>
        <td>${formatearFecha(s["Fecha de respuesta"])}</td>
        <td>${s["Responsable"] ?? ""}</td>
      </tr>
    `;
  }

  function formatearFecha(valor) {
    if (!valor) return "—";
    const partes = String(valor).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return valor;
  }

  function actualizarPie(total, inicio, filasEnPagina, totalPaginas) {
    const span = document.querySelector(".table-foot span");
    if (span) {
      const desde = total === 0 ? 0 : inicio + 1;
      const hasta = inicio + filasEnPagina;
      span.textContent = `Mostrando ${desde} a ${hasta} de ${total} resultados`;
    }

    const pager = document.querySelector(".pager");
    if (!pager) return;

    let botones = `<button data-page="prev" ${paginaActual === 1 ? "disabled" : ""}>‹</button>`;
    for (let i = 1; i <= totalPaginas; i++) {
      botones += `<button class="${i === paginaActual ? "cur" : ""}" data-page="${i}">${i}</button>`;
    }
    botones += `<button data-page="next" ${paginaActual === totalPaginas ? "disabled" : ""}>›</button>`;
    pager.innerHTML = botones;

    pager.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.page;
        if (p === "prev") paginaActual = Math.max(1, paginaActual - 1);
        else if (p === "next") paginaActual = Math.min(totalPaginas, paginaActual + 1);
        else paginaActual = Number(p);
        renderTabla();
      });
    });
  }
})();