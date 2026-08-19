/* =========================================================
   MESA DE AYUDA HUN
   DETALLE DE SOLICITUD (ver y editar - Corregido Fechas)
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

  const cargando = document.getElementById("d-cargando");
  const errorBox = document.getElementById("d-error");
  const contenido = document.getElementById("d-contenido");

  const elId = document.getElementById("d-id");
  const elBadge = document.getElementById("d-badge");
  const elBadgeTexto = document.getElementById("d-badge-texto");
  const elSummary = document.getElementById("d-summary");
  const elFechaCreacion = document.getElementById("d-fecha");

  const btnEditar = document.getElementById("btnEditar");
  const btnGuardar = document.getElementById("btnGuardar");
  const btnCancelar = document.getElementById("btnCancelar");
  const mensajeGuardado = document.getElementById("d-guardado-mensaje");

  const CAMPOS_TEXTO = ["Nombre"];
  const CAMPOS_FECHA = ["Fecha de solicitud", "Fecha de montaje", "Fecha de respuesta"];
  const CAMPOS_TEXTAREA = ["Especificaciones", "Observaciones"];
  const CAMPOS_URL = ["Enlace"];
  const CAMPOS_SELECT = {
    "Tipo de solicitud": ["Software", "Hardware", "Red", "Impresoras", "Cuentas de usuario", "Otro"],
    "Estado": ["Pendiente", "En proceso", "Resuelta"]
  };
  const CAMPOS_LIBRES = ["Responsable"];

  // Mapeo alternativo por si el backend responde con camelCase o minusculas
  const CLAVES_ALTERNATIVAS = {
    "Fecha de solicitud": ["Fecha de solicitud", "fechaSolicitud", "fecha_solicitud", "FechaSolicitud"],
    "Fecha de montaje": ["Fecha de montaje", "fechaMontaje", "fecha_montaje", "FechaMontaje"],
    "Fecha de respuesta": ["Fecha de respuesta", "fechaRespuesta", "fecha_respuesta", "FechaRespuesta"],
    "Fecha de creación": ["Fecha de creación", "fechaCreacion", "fecha_creacion", "FechaCreacion"],
    "ID Solicitud": ["ID Solicitud", "idSolicitud", "id_solicitud", "id"]
  };

  const TODOS_LOS_CAMPOS = CAMPOS_TEXTO
    .concat(CAMPOS_FECHA)
    .concat(CAMPOS_TEXTAREA)
    .concat(CAMPOS_URL)
    .concat(Object.keys(CAMPOS_SELECT))
    .concat(CAMPOS_LIBRES);

  const ID_POR_CAMPO = {
    "Nombre": "d-nombre",
    "Tipo de solicitud": "d-tipo",
    "Fecha de solicitud": "d-fecha-solicitud",
    "Fecha de montaje": "d-fecha-montaje",
    "Fecha de respuesta": "d-fecha-respuesta",
    "Especificaciones": "d-desc",
    "Observaciones": "d-observaciones",
    "Enlace": "d-enlace",
    "Estado": "d-estado",
    "Responsable": "d-responsable"
  };

  const CLASE_POR_CAMPO = {
    "Especificaciones": "detail-box",
    "Observaciones": "detail-box"
  };

  if (!contenido) {
    console.error("No se encontró #d-contenido");
    return;
  }

  /* =======================================================
     SESIÓN Y CONTROL DE ACCESO / ROL
     ======================================================= */

  const sesionTexto = sessionStorage.getItem("mesa_ayuda_session");
  const sesion = sesionTexto ? JSON.parse(sesionTexto) : null;

  if (!sesion || !sesion.autenticado) {
    window.location.replace("login.html");
    return;
  }

  const rolUsuario = String(sesion.rol || sesion.usuario?.rol || "").trim().toLowerCase();
  const esAdmin = rolUsuario === "admin" || rolUsuario === "administrador";

  if (typeof window.cerrarSesion !== "function") {
    window.cerrarSesion = function () {
      sessionStorage.removeItem("mesa_ayuda_session");
      localStorage.removeItem("mesa_ayuda_usuario");
      window.location.replace("login.html");
    };
  }

  /* =======================================================
     OBTENER ID DE LA URL
     ======================================================= */

  const idSolicitud = new URLSearchParams(window.location.search).get("id");

  if (!idSolicitud) {
    mostrarError("No se especificó ninguna solicitud (falta '?id=' en la URL).");
    return;
  }

  let solicitudActual = null;

  cargarSolicitud();

  /* =======================================================
     CARGAR SOLICITUD
     ======================================================= */

  async function cargarSolicitud() {
    cargando.style.display = "block";
    errorBox.style.display = "none";
    contenido.style.display = "none";

    const params = new URLSearchParams();
    params.set("ruta", "solicitudes");
    params.set("id", idSolicitud);

    try {
      const respuesta = await fetch(API_URL + "?" + params.toString());

      if (!respuesta.ok) {
        throw new Error("HTTP " + respuesta.status);
      }

      const resultado = await respuesta.json();

      if (!resultado || resultado.ok !== true || !resultado.solicitud) {
        mostrarError(resultado && resultado.error ? resultado.error : "No se encontró la solicitud.");
        return;
      }

      solicitudActual = resultado.solicitud;

      cargando.style.display = "none";
      contenido.style.display = "block";

      renderizarVista(solicitudActual);

    } catch (error) {
      console.error("Error cargando la solicitud:", error);
      mostrarError("No fue posible conectar con el servidor.");
    }
  }

  function mostrarError(mensaje) {
    cargando.style.display = "none";
    contenido.style.display = "none";
    errorBox.textContent = mensaje;
    errorBox.style.display = "block";
  }

  /* =======================================================
     OBTENER VALOR DE CAMPO FLEXIBLE
     ======================================================= */

  function obtenerValorCampo(objeto, nombreCampo) {
    if (!objeto) return undefined;
    if (objeto[nombreCampo] !== undefined && objeto[nombreCampo] !== null) {
      return objeto[nombreCampo];
    }
    const alias = CLAVES_ALTERNATIVAS[nombreCampo];
    if (alias) {
      for (let i = 0; i < alias.length; i++) {
        if (objeto[alias[i]] !== undefined && objeto[alias[i]] !== null) {
          return objeto[alias[i]];
        }
      }
    }
    return undefined;
  }

  /* =======================================================
     RECONSTRUIR ELEMENTOS DE LECTURA
     ======================================================= */

  function asegurarElementosDeLectura() {
    TODOS_LOS_CAMPOS.forEach(function (campo) {
      const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
      if (!el) return;

      if (el.tagName === "DIV" || el.tagName === "SPAN" || el.tagName === "P") return;

      const div = document.createElement("div");
      if (ID_POR_CAMPO[campo]) div.id = ID_POR_CAMPO[campo];
      div.className = CLASE_POR_CAMPO[campo] || "info-val";
      div.dataset.campo = campo;
      div.textContent = "—";

      el.replaceWith(div);
    });
  }

  /* =======================================================
     RENDER — MODO LECTURA
     ======================================================= */

  function renderizarVista(solicitud) {
    asegurarElementosDeLectura();

    const idVal = obtenerValorCampo(solicitud, "ID Solicitud") || idSolicitud;
    const tipoVal = obtenerValorCampo(solicitud, "Tipo de solicitud");
    const fechaCreaVal = obtenerValorCampo(solicitud, "Fecha de creación") || obtenerValorCampo(solicitud, "Fecha de solicitud");

    if (elId) elId.textContent = "Solicitud " + (idVal || "");
    if (elSummary) elSummary.textContent = tipoVal || "—";
    if (elFechaCreacion) elFechaCreacion.textContent = formatearFechaParaMostrar(fechaCreaVal);

    pintarBadgeEstado(obtenerValorCampo(solicitud, "Estado"));

    TODOS_LOS_CAMPOS.forEach(function (campo) {
      const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
      if (!el) return;

      const valor = obtenerValorCampo(solicitud, campo);
      const sinValor = (valor === undefined || valor === null || String(valor).trim() === "");

      if (CAMPOS_FECHA.includes(campo)) {
        el.textContent = sinValor ? "—" : formatearFechaParaMostrar(valor);
        return;
      }

      if (campo === "Enlace") {
        el.textContent = "";
        if (sinValor) {
          el.textContent = "—";
        } else {
          const a = document.createElement("a");
          a.href = String(valor).startsWith("http") ? valor : "https://" + valor;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = valor;
          el.appendChild(a);
        }
        return;
      }

      if (CAMPOS_TEXTAREA.includes(campo)) {
        el.style.whiteSpace = "pre-wrap";
      }

      el.textContent = sinValor ? "—" : valor;
    });

    if (!esAdmin) {
      if (btnEditar) btnEditar.style.display = "none";
      if (btnGuardar) btnGuardar.style.display = "none";
      if (btnCancelar) btnCancelar.style.display = "none";
    } else {
      if (btnEditar) btnEditar.style.display = "inline-flex";
      if (btnGuardar) btnGuardar.style.display = "none";
      if (btnCancelar) btnCancelar.style.display = "none";
    }
  }

  function pintarBadgeEstado(estado) {
    if (!elBadge || !elBadgeTexto) return;
    const e = String(estado || "").trim().toLowerCase();

    elBadge.className = "badge";
    if (e === "resuelta") elBadge.classList.add("resuelta");
    else if (e === "en proceso") elBadge.classList.add("proceso");
    else if (e === "pendiente") elBadge.classList.add("pendiente");

    elBadgeTexto.textContent = estado || "—";
  }

  /* =======================================================
     ENTRAR EN MODO EDICIÓN
     ======================================================= */

  if (btnEditar) {
    btnEditar.addEventListener("click", function () {
      entrarModoEdicion();
    });
  }

  function entrarModoEdicion() {
    if (!solicitudActual || !esAdmin) return;

    asegurarElementosDeLectura();
    ocultarMensajeGuardado();

    CAMPOS_TEXTO.concat(CAMPOS_LIBRES).forEach(campo => reemplazarPorInput(campo, "text"));
    CAMPOS_URL.forEach(campo => reemplazarPorInput(campo, "url"));
    CAMPOS_FECHA.forEach(campo => reemplazarPorInput(campo, "date"));
    CAMPOS_TEXTAREA.forEach(campo => reemplazarPorTextarea(campo));

    Object.keys(CAMPOS_SELECT).forEach(campo => {
      reemplazarPorSelect(campo, CAMPOS_SELECT[campo]);
    });

    if (btnEditar) btnEditar.style.display = "none";
    if (btnGuardar) btnGuardar.style.display = "inline-flex";
    if (btnCancelar) btnCancelar.style.display = "inline-flex";
  }

  function reemplazarPorInput(campo, tipo) {
    const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
    if (!el) return;

    const valorActual = obtenerValorCampo(solicitudActual, campo) || "";
    const input = document.createElement("input");
    input.type = tipo;
    input.value = tipo === "date" ? normalizarFechaParaInput(valorActual) : valorActual;
    input.dataset.campo = campo;
    input.className = "input-edicion";
    input.style.width = "100%";

    el.replaceWith(input);
  }

  function reemplazarPorTextarea(campo) {
    const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
    if (!el) return;

    const valorActual = obtenerValorCampo(solicitudActual, campo) || "";
    const textarea = document.createElement("textarea");
    textarea.value = valorActual;
    textarea.dataset.campo = campo;
    textarea.className = "input-edicion";
    textarea.rows = 4;
    textarea.style.width = "100%";

    el.replaceWith(textarea);
  }

  function reemplazarPorSelect(campo, opciones) {
    const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
    if (!el) return;

    const valorActual = obtenerValorCampo(solicitudActual, campo) || "";
    const select = document.createElement("select");
    select.dataset.campo = campo;
    select.className = "input-edicion";
    select.style.width = "100%";

    let opcionesFinales = opciones.slice();
    if (valorActual && !opcionesFinales.includes(valorActual)) {
      opcionesFinales.unshift(valorActual);
    }

    opcionesFinales.forEach(function (opcion) {
      const option = document.createElement("option");
      option.value = opcion;
      option.textContent = opcion;
      if (opcion === valorActual) option.selected = true;
      select.appendChild(option);
    });

    el.replaceWith(select);
  }

  /* =======================================================
     MANEJO Y NORMALIZACIÓN DE FECHAS
     ======================================================= */

  function normalizarFechaParaInput(valor) {
    if (!valor) return "";
    const str = String(valor).trim();

    // Formato ISO/Estándar: YYYY-MM-DD
    const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      const yyyy = isoMatch[1];
      const mm = isoMatch[2].padStart(2, "0");
      const dd = isoMatch[3].padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }

    // Formato Latino: DD/MM/YYYY o DD-MM-YYYY
    const latMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (latMatch) {
      const dd = latMatch[1].padStart(2, "0");
      const mm = latMatch[2].padStart(2, "0");
      const yyyy = latMatch[3];
      return `${yyyy}-${mm}-${dd}`;
    }

    // Intento con Date parse
    const dateObj = new Date(str);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toISOString().split("T")[0];
    }

    return "";
  }

  function formatearFechaParaMostrar(valor) {
    const fechaISO = normalizarFechaParaInput(valor);
    if (!fechaISO) return String(valor || "—");

    // Convertir de YYYY-MM-DD a formato legible DD/MM/YYYY
    const partes = fechaISO.split("-");
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  /* =======================================================
     CANCELAR Y GUARDAR
     ======================================================= */

  if (btnCancelar) {
    btnCancelar.addEventListener("click", function () {
      renderizarVista(solicitudActual);
    });
  }

  if (btnGuardar) {
    btnGuardar.addEventListener("click", async function () {
      if (!solicitudActual || !esAdmin) return;

      const cambios = { idSolicitud: obtenerValorCampo(solicitudActual, "ID Solicitud") || idSolicitud };

      TODOS_LOS_CAMPOS.forEach(function (campo) {
        const el = document.querySelector('[data-campo="' + cssEscape(campo) + '"]');
        if (!el) return;
        cambios[campo] = el.value;
      });

      const payload = {
        accion: "actualizarSolicitud",
        idSolicitud: cambios.idSolicitud,
        nombre: cambios["Nombre"],
        tipoSolicitud: cambios["Tipo de solicitud"],
        estado: cambios["Estado"],
        responsable: cambios["Responsable"],
        especificaciones: cambios["Especificaciones"],
        observaciones: cambios["Observaciones"],
        enlace: cambios["Enlace"],
        fechaSolicitud: cambios["Fecha de solicitud"],
        fechaMontaje: cambios["Fecha de montaje"],
        fechaRespuesta: cambios["Fecha de respuesta"]
      };

      btnGuardar.disabled = true;
      btnGuardar.textContent = "Guardando...";

      try {
        const respuesta = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });

        if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);

        const resultado = await respuesta.json();

        if (!resultado || resultado.ok !== true) {
          mostrarMensajeGuardado(resultado?.error || "No fue posible guardar los cambios.", "error");
          return;
        }

        solicitudActual = resultado.solicitud || Object.assign({}, solicitudActual, cambios);
        renderizarVista(solicitudActual);
        mostrarMensajeGuardado("Cambios guardados correctamente.", "success");

      } catch (error) {
        console.error("Error guardando la solicitud:", error);
        mostrarMensajeGuardado("No fue posible conectar con el servidor.", "error");
      } finally {
        btnGuardar.disabled = false;
        btnGuardar.textContent = "💾 Guardar cambios";
      }
    });
  }

  function mostrarMensajeGuardado(texto, tipo) {
    if (!mensajeGuardado) return;
    mensajeGuardado.textContent = texto;
    mensajeGuardado.style.display = "block";
    mensajeGuardado.style.background = tipo === "success" ? "#e8f5e9" : "#fdecec";
    mensajeGuardado.style.color = tipo === "success" ? "#1b5e20" : "#a32626";
  }

  function ocultarMensajeGuardado() {
    if (mensajeGuardado) {
      mensajeGuardado.textContent = "";
      mensajeGuardado.style.display = "none";
    }
  }

  function cssEscape(texto) {
    if (window.CSS && CSS.escape) return CSS.escape(texto);
    return String(texto).replace(/["\\]/g, "\\$&");
  }

});