/* =========================================================
   MESA DE AYUDA HUN
   CASOS (agrupados por persona)
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

  const tabla = document.getElementById("casos-table");
  const pie = document.getElementById("casos-foot");

  const inputBuscar = document.getElementById("fc-buscar");
  const selectEstado = document.getElementById("fc-estado");
  const inputFecha = document.getElementById("fc-fecha-solicitud");

  const botonFiltrar = document.querySelector('[data-action="filtrar-casos"]');
  const botonLimpiar = document.querySelector('[data-action="limpiar-casos"]');

  if (!tabla) {
    console.error("No se encontró #casos-table");
    return;
  }

  // Guarda qué casos están expandidos (por nombre) y su detalle ya
  // cargado, para no tener que volver a pedirlo si se vuelve a abrir.
  const detalleCache = {};
  const expandido = new Set();

  /* =======================================================
     SESIÓN
     ======================================================= */

  const sesionTexto = sessionStorage.getItem("mesa_ayuda_session");
  const sesion = sesionTexto ? JSON.parse(sesionTexto) : null;

  if (!sesion || !sesion.autenticado) {
    window.location.replace("login.html");
    return;
  }

  /* =======================================================
     CERRAR SESIÓN (por si app.js todavía no la define)
     ======================================================= */

  if (typeof window.cerrarSesion !== "function") {
    window.cerrarSesion = function () {
      sessionStorage.removeItem("mesa_ayuda_session");
      localStorage.removeItem("mesa_ayuda_usuario");
      window.location.replace("login.html");
    };
  }

  /* =======================================================
     CARGA INICIAL
     ======================================================= */

  cargarCasos();

  if (botonFiltrar) {
    botonFiltrar.addEventListener("click", function () {
      cargarCasos();
    });
  }

  if (botonLimpiar) {
    botonLimpiar.addEventListener("click", function () {
      inputBuscar.value = "";
      selectEstado.value = "Todos los estados";
      inputFecha.value = "";
      cargarCasos();
    });
  }

  /* =======================================================
     CARGAR LISTA DE CASOS
     ======================================================= */

  async function cargarCasos() {

    mostrarCargando();

    const params = new URLSearchParams();
    params.set("ruta", "casos");

    if (inputBuscar && inputBuscar.value.trim()) {
      params.set("q", inputBuscar.value.trim());
    }

    if (selectEstado && selectEstado.value && selectEstado.value !== "Todos los estados") {
      params.set("estado", selectEstado.value);
    }

    if (inputFecha && inputFecha.value) {
      params.set("fechaSolicitud", inputFecha.value);
    }

    try {

      const respuesta = await fetch(API_URL + "?" + params.toString());

      if (!respuesta.ok) {
        throw new Error("HTTP " + respuesta.status);
      }

      const resultado = await respuesta.json();

      if (!resultado || resultado.ok !== true) {
        mostrarError(resultado && resultado.error ? resultado.error : "No fue posible cargar los casos.");
        return;
      }

      poblarFiltroEstado(resultado.casos);
      renderizarTabla(resultado.casos);

    } catch (error) {
      console.error("Error cargando casos:", error);
      mostrarError("No fue posible conectar con el servidor.");
    }
  }

  /* =======================================================
     RENDER DE LA TABLA
     ======================================================= */

  function renderizarTabla(casos) {

    if (!casos || casos.length === 0) {
      tabla.innerHTML = "<tr><td class='vacio'>No se encontraron casos.</td></tr>";
      if (pie) pie.textContent = "Mostrando 0 resultados";
      return;
    }

    let html = "";

    html += "<thead><tr>";
    html += "<th></th>";
    html += "<th>Persona</th>";
    html += "<th>Total mesas</th>";
    html += "<th>Pendientes</th>";
    html += "<th>Estado</th>";
    html += "<th>Última actividad</th>";
    html += "</tr></thead>";

    html += "<tbody>";

    casos.forEach(function (caso) {

      const abierto = expandido.has(caso.nombre);

      html += filaCaso(caso, abierto);

      if (abierto) {
        html += filaDetalle(caso.nombre);
      }

    });

    html += "</tbody>";

    tabla.innerHTML = html;

    if (pie) {
      pie.textContent = "Mostrando " + casos.length + " resultado" + (casos.length === 1 ? "" : "s");
    }

    // Listeners de expandir/colapsar.
    tabla.querySelectorAll("[data-toggle-caso]").forEach(function (fila) {
      fila.addEventListener("click", function () {
        alternarCaso(fila.getAttribute("data-toggle-caso"));
      });
    });

    // Si algún caso ya estaba expandido y su detalle ya se había
    // cargado antes, lo pintamos de una vez.
    expandido.forEach(function (nombre) {
      if (detalleCache[nombre]) {
        pintarDetalle(nombre, detalleCache[nombre]);
      } else {
        cargarDetalle(nombre);
      }
    });
  }

  function filaCaso(caso, abierto) {
    const claseEstado = "badge-estado " + claseParaEstado(caso.estado);

    return (
      "<tr class='fila-caso' data-toggle-caso='" + escaparAtributo(caso.nombre) + "' style='cursor:pointer;'>" +
        "<td class='celda-flecha'>" + (abierto ? "▾" : "▸") + "</td>" +
        "<td>" + escaparHtml(caso.nombre) + "</td>" +
        "<td>" + caso.totalMesas + "</td>" +
        "<td>" + caso.pendientes + "</td>" +
        "<td><span class='" + claseEstado + "'>" + escaparHtml(caso.estado) + "</span></td>" +
        "<td>" + escaparHtml(caso.ultimaActividad || "—") + "</td>" +
      "</tr>"
    );
  }

  function filaDetalle(nombre) {
    return (
      "<tr class='fila-detalle-contenedor' data-detalle-de='" + escaparAtributo(nombre) + "'>" +
        "<td colspan='6'>" +
          "<div class='detalle-mesas' data-detalle-body='" + escaparAtributo(nombre) + "'>" +
            "<p class='cargando-mesas'>Cargando mesas…</p>" +
          "</div>" +
        "</td>" +
      "</tr>"
    );
  }

  /* =======================================================
     EXPANDIR / COLAPSAR UN CASO
     ======================================================= */

  function alternarCaso(nombre) {

    if (expandido.has(nombre)) {
      expandido.delete(nombre);
    } else {
      expandido.add(nombre);
    }

    // Volvemos a pintar la fila de flecha y a insertar/quitar la
    // fila de detalle sin recargar toda la tabla.
    const filaCasoEl = tabla.querySelector('[data-toggle-caso="' + cssEscape(nombre) + '"]');
    if (!filaCasoEl) return;

    const flecha = filaCasoEl.querySelector(".celda-flecha");
    const yaAbierto = expandido.has(nombre);

    if (flecha) flecha.textContent = yaAbierto ? "▾" : "▸";

    const filaDetalleExistente = tabla.querySelector('[data-detalle-de="' + cssEscape(nombre) + '"]');

    if (yaAbierto) {

      if (!filaDetalleExistente) {
        filaCasoEl.insertAdjacentHTML("afterend", filaDetalle(nombre));
      }

      if (detalleCache[nombre]) {
        pintarDetalle(nombre, detalleCache[nombre]);
      } else {
        cargarDetalle(nombre);
      }

    } else {

      if (filaDetalleExistente) {
        filaDetalleExistente.remove();
      }
    }
  }

  /* =======================================================
     CARGAR MESAS DE UNA PERSONA (DETALLE)
     ======================================================= */

  async function cargarDetalle(nombre) {

    const params = new URLSearchParams();
    params.set("ruta", "casos");
    params.set("nombre", nombre);

    try {

      const respuesta = await fetch(API_URL + "?" + params.toString());

      if (!respuesta.ok) {
        throw new Error("HTTP " + respuesta.status);
      }

      const resultado = await respuesta.json();

      if (!resultado || resultado.ok !== true) {
        pintarErrorDetalle(nombre, resultado && resultado.error ? resultado.error : "No fue posible cargar las mesas.");
        return;
      }

      detalleCache[nombre] = resultado.mesas || [];
      pintarDetalle(nombre, detalleCache[nombre]);

    } catch (error) {
      console.error("Error cargando el detalle del caso:", error);
      pintarErrorDetalle(nombre, "No fue posible conectar con el servidor.");
    }
  }

  function pintarDetalle(nombre, mesas) {

    const contenedor = tabla.querySelector('[data-detalle-body="' + cssEscape(nombre) + '"]');
    if (!contenedor) return;

    if (!mesas || mesas.length === 0) {
      contenedor.innerHTML = "<p class='vacio-mesas'>Esta persona no tiene mesas de ayuda registradas.</p>";
      return;
    }

    let html = "<table class='tabla-mesas'>";
    html += "<thead><tr>";
    html += "<th>ID</th>";
    html += "<th>Tipo</th>";
    html += "<th>Fecha solicitud</th>";
    html += "<th>Fecha montaje</th>";
    html += "<th>Fecha respuesta</th>";
    html += "<th>Estado</th>";
    html += "<th>Responsable</th>";
    html += "</tr></thead><tbody>";

    mesas.forEach(function (mesa) {

      const claseEstado = "badge-estado " + claseParaEstado(mesa["Estado"]);
      const idSolicitud = mesa["ID Solicitud"] || "";

      html += "<tr class='fila-mesa' data-ir-a-solicitud='" + escaparAtributo(idSolicitud) + "' style='cursor:pointer;'>";
      html += "<td>" + escaparHtml(idSolicitud) + "</td>";
      html += "<td>" + escaparHtml(mesa["Tipo de solicitud"] || "") + "</td>";
      html += "<td>" + escaparHtml(mesa["Fecha de solicitud"] || "—") + "</td>";
      html += "<td>" + escaparHtml(mesa["Fecha de montaje"] || "—") + "</td>";
      html += "<td>" + escaparHtml(mesa["Fecha de respuesta"] || "—") + "</td>";
      html += "<td><span class='" + claseEstado + "'>" + escaparHtml(mesa["Estado"] || "") + "</span></td>";
      html += "<td>" + escaparHtml(mesa["Responsable"] || "—") + "</td>";
      html += "</tr>";
    });

    html += "</tbody></table>";

    contenedor.innerHTML = html;

    // Clic en una mesa individual -> ir al detalle de esa solicitud.
    contenedor.querySelectorAll("[data-ir-a-solicitud]").forEach(function (fila) {
      fila.addEventListener("click", function (evento) {
        evento.stopPropagation();
        const id = fila.getAttribute("data-ir-a-solicitud");
        if (id) {
          window.location.href = "detalle.html?id=" + encodeURIComponent(id);
        }
      });
    });
  }

  function pintarErrorDetalle(nombre, mensaje) {
    const contenedor = tabla.querySelector('[data-detalle-body="' + cssEscape(nombre) + '"]');
    if (!contenedor) return;
    contenedor.innerHTML = "<p class='vacio-mesas'>" + escaparHtml(mensaje) + "</p>";
  }

  /* =======================================================
     FILTRO DE ESTADO (poblado dinámicamente)
     ======================================================= */

  function poblarFiltroEstado(casos) {

    if (!selectEstado) return;

    // No lo repoblamos si el usuario ya tiene algo distinto a la
    // opción por defecto seleccionado, para no perder su filtro.
    if (selectEstado.dataset.poblado === "1") return;

    const estados = new Set();
    (casos || []).forEach(function (c) {
      if (c.estado) estados.add(c.estado);
    });

    estados.forEach(function (estado) {
      const opcion = document.createElement("option");
      opcion.value = estado;
      opcion.textContent = estado;
      selectEstado.appendChild(opcion);
    });

    selectEstado.dataset.poblado = "1";
  }

  /* =======================================================
     ESTADOS VISUALES
     ======================================================= */

  function claseParaEstado(estado) {
    const e = String(estado || "").trim().toLowerCase();
    if (e === "resuelta") return "badge-resuelta";
    if (e === "en proceso") return "badge-proceso";
    if (e === "pendiente") return "badge-pendiente";
    return "badge-neutro";
  }

  /* =======================================================
     ESTADOS DE CARGA / ERROR DE LA TABLA
     ======================================================= */

  function mostrarCargando() {
    tabla.innerHTML = "<tr><td class='vacio'>Cargando casos…</td></tr>";
    if (pie) pie.textContent = "Cargando…";
  }

  function mostrarError(mensaje) {
    tabla.innerHTML = "<tr><td class='vacio'>" + escaparHtml(mensaje) + "</td></tr>";
    if (pie) pie.textContent = "Error al cargar";
  }

  /* =======================================================
     UTILIDADES
     ======================================================= */

  function escaparHtml(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escaparAtributo(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Equivalente sencillo a CSS.escape() para usar dentro de
  // querySelector con nombres que pueden traer espacios, tildes,
  // comillas, etc.
  function cssEscape(texto) {
    if (window.CSS && CSS.escape) {
      return CSS.escape(texto);
    }
    return String(texto).replace(/["\\]/g, "\\$&");
  }

});