/* =========================================================
   MESA DE AYUDA HUN
   NUEVA SOLICITUD
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("solicitud-form");
  const selectTipo = document.getElementById("tipo-solicitud");
  const wrapTipoOtro = document.getElementById("tipo-otro-wrap");
  const inputTipoOtro = document.getElementById("tipo-otro");

  if (!form) {
    console.error("No se encontró #solicitud-form");
    return;
  }

  const botonSubmit = form.querySelector('button[type="submit"]');

  // 1. Cargar datos de la sesión como sugerencia inicial (editable)
  const usuarioSesion = obtenerUsuarioSesion();
  autocompletarUsuario(usuarioSesion);

  /* =====================================================
     MOSTRAR / OCULTAR CAMPO "OTRO"
     ===================================================== */
  if (selectTipo && wrapTipoOtro) {
    selectTipo.addEventListener("change", function () {
      if (selectTipo.value === "Otro") {
        wrapTipoOtro.hidden = false;
        if (inputTipoOtro) inputTipoOtro.setAttribute("required", "required");
      } else {
        wrapTipoOtro.hidden = true;
        if (inputTipoOtro) {
          inputTipoOtro.removeAttribute("required");
          inputTipoOtro.value = "";
        }
      }
    });
  }

  /* =====================================================
     ENVÍO DEL FORMULARIO
     ===================================================== */
  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    /* ---------------------------------------------------
       COMPROBAR CONEXIÓN CON LA API
       (ahora API_URL apunta al proxy propio /api/mesa-ayuda,
       no directo a script.google.com, así que solo validamos
       que exista, no el contenido de la URL)
       --------------------------------------------------- */
    const urlApi = typeof API_URL !== "undefined" ? API_URL : window.API_URL;

    if (!urlApi) {
      alert("No se ha configurado correctamente la conexión con el servidor.");
      console.error("API_URL no está configurada correctamente:", urlApi);
      return;
    }

    /* ---------------------------------------------------
       ARMAR PAYLOAD
       Lee directamente el valor actual ingresado en el input de nombre.
       --------------------------------------------------- */
    const payload = {
      accion: "nuevaSolicitud",
      idSolicitud: document.getElementById("id-solicitud")
        ? document.getElementById("id-solicitud").value.trim()
        : "",
      nombre: document.getElementById("nombre")
        ? document.getElementById("nombre").value.trim()
        : "",
      correo: usuarioSesion?.correo || "",
      tipo: selectTipo ? selectTipo.value : "",
      tipoOtro: inputTipoOtro ? inputTipoOtro.value.trim() : "",
      fechaSolicitud: document.getElementById("fecha-solicitud")
        ? document.getElementById("fecha-solicitud").value
        : new Date().toISOString().split("T")[0],
      especificaciones: document.getElementById("especificaciones")
        ? document.getElementById("especificaciones").value.trim()
        : "",
      observaciones: document.getElementById("observaciones")
        ? document.getElementById("observaciones").value.trim()
        : "",
      enlace: document.getElementById("enlace")
        ? document.getElementById("enlace").value.trim()
        : "",
      estado: "Pendiente"
    };

    /* ---------------------------------------------------
       VALIDACIÓN BÁSICA
       --------------------------------------------------- */
    if (!payload.nombre || !payload.tipo || !payload.fechaSolicitud || !payload.especificaciones) {
      alert("Por favor complete todos los campos obligatorios.");
      return;
    }

    /* ---------------------------------------------------
       ENVIAR A APPS SCRIPT
       --------------------------------------------------- */
    if (botonSubmit) {
      botonSubmit.disabled = true;
      botonSubmit.textContent = "Guardando...";
    }

    try {
      const response = await fetch(urlApi, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      const resultado = await response.json();

      if (!resultado || resultado.ok !== true) {
        alert(
          resultado && resultado.error
            ? resultado.error
            : "No fue posible registrar la solicitud."
        );
        return;
      }

      alert("Solicitud registrada correctamente.");
      form.reset();

      if (wrapTipoOtro) {
        wrapTipoOtro.hidden = true;
      }

      window.location.href = "solicitudes.html";
    } catch (error) {
      console.error("Error al registrar la solicitud:", error);
      alert("No fue posible conectar con el servidor. Verifique la conexión.");
    } finally {
      if (botonSubmit) {
        botonSubmit.disabled = false;
        botonSubmit.textContent = "Registrar solicitud";
      }
    }
  });

  /* =====================================================
     FUNCIONES AUXILIARES
     ===================================================== */
  function obtenerUsuarioSesion() {
    try {
      const crudo =
        sessionStorage.getItem("mesa_ayuda_session") ||
        localStorage.getItem("mesa_ayuda_usuario");
      return crudo ? JSON.parse(crudo) : null;
    } catch (e) {
      console.error("Error al leer la sesión del usuario:", e);
      return null;
    }
  }

  function autocompletarUsuario(usuario) {
    const inputNombre = document.getElementById("nombre");
    if (inputNombre) {
      // Si hay un nombre en la sesión, se precarga como sugerencia inicial
      if (usuario && usuario.nombre) {
        inputNombre.value = usuario.nombre;
      }
      // Habilita la edición libre del campo
      inputNombre.readOnly = false;
      inputNombre.style.backgroundColor = "";
    }

    const inputFecha = document.getElementById("fecha-solicitud");
    if (inputFecha && !inputFecha.value) {
      const hoy = new Date().toISOString().split("T")[0];
      inputFecha.value = hoy;
    }
  }
});