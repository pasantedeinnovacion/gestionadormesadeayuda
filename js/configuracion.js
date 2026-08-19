/* =========================================================
   MESA DE AYUDA HUN
   CONFIGURACIÓN
   -------------------------------------------------------------
   IMPORTANTE: el backend (Código.gs) todavía no tiene ninguna
   hoja ni acción para guardar configuración. Por eso, por ahora,
   estas preferencias se guardan en localStorage: funcionan y se
   recuerdan en ESTE navegador, pero no viajan entre dispositivos
   ni entre usuarios. Si más adelante se agrega un endpoint tipo
   "guardarConfig" en el backend, solo hay que cambiar las
   funciones guardarPreferencias() / cargarPreferencias() de aquí
   abajo por llamadas a la API.
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

  const CLAVE_STORAGE = "mesa_ayuda_config";

  /* =======================================================
     SESIÓN
     ======================================================= */

  const sesionTexto = sessionStorage.getItem("mesa_ayuda_session");
  const sesion = sesionTexto ? JSON.parse(sesionTexto) : null;

  if (!sesion || !sesion.autenticado) {
    window.location.replace("login.html");
    return;
  }

  if (typeof window.cerrarSesion !== "function") {
    window.cerrarSesion = function () {
      sessionStorage.removeItem("mesa_ayuda_session");
      localStorage.removeItem("mesa_ayuda_usuario");
      window.location.replace("login.html");
    };
  }

  /* =======================================================
     PREFERENCIAS POR DEFECTO
     ======================================================= */

  const PREFERENCIAS_POR_DEFECTO = {
    alertasCorreo: true,
    avisoSla: true,
    resumenDiario: false,
    idioma: "Español (Colombia)",
    zonaHoraria: "América/Bogotá (UTC-5)"
  };

  const OPCIONES_IDIOMA = ["Español (Colombia)", "English (US)"];
  const OPCIONES_ZONA_HORARIA = [
    "América/Bogotá (UTC-5)",
    "América/Ciudad de México (UTC-6)",
    "América/Nueva York (UTC-5/UTC-4)"
  ];

  let preferencias = cargarPreferencias();

  /* =======================================================
     ELEMENTOS DEL DOM
     ======================================================= */

  const filas = document.querySelectorAll(".config-row");

  // Mapeamos cada fila por el texto de su título (c-title), así no
  // dependemos de que existan ids en el HTML.
  const filasPorTitulo = {};
  filas.forEach(function (fila) {
    const titulo = fila.querySelector(".c-title");
    if (titulo) {
      filasPorTitulo[titulo.textContent.trim()] = fila;
    }
  });

  /* =======================================================
     SWITCHES (Notificaciones)
     ======================================================= */

  const MAPA_SWITCHES = {
    "Alertas por correo": "alertasCorreo",
    "Aviso de SLA por vencer": "avisoSla",
    "Resumen diario": "resumenDiario"
  };

  Object.keys(MAPA_SWITCHES).forEach(function (titulo) {

    const fila = filasPorTitulo[titulo];
    if (!fila) return;

    const switchEl = fila.querySelector(".switch");
    if (!switchEl) return;

    const clave = MAPA_SWITCHES[titulo];

    // Estado inicial según lo guardado.
    pintarSwitch(switchEl, preferencias[clave]);

    switchEl.style.cursor = "pointer";
    switchEl.setAttribute("role", "switch");
    switchEl.setAttribute("aria-checked", String(!!preferencias[clave]));
    switchEl.tabIndex = 0;

    switchEl.addEventListener("click", function () {
      preferencias[clave] = !preferencias[clave];
      pintarSwitch(switchEl, preferencias[clave]);
      guardarPreferencias(preferencias);
    });

    // Accesibilidad: también con teclado (Enter / Espacio).
    switchEl.addEventListener("keydown", function (evento) {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        switchEl.click();
      }
    });
  });

  function pintarSwitch(switchEl, activo) {
    switchEl.classList.toggle("on", !!activo);
    switchEl.setAttribute("aria-checked", String(!!activo));
  }

  /* =======================================================
     IDIOMA Y ZONA HORARIA (links "Cambiar")
     ======================================================= */

  configurarSelectorEnLinea("Idioma", "idioma", OPCIONES_IDIOMA);
  configurarSelectorEnLinea("Zona horaria", "zonaHoraria", OPCIONES_ZONA_HORARIA);

  function configurarSelectorEnLinea(titulo, clave, opciones) {

    const fila = filasPorTitulo[titulo];
    if (!fila) return;

    const subtitulo = fila.querySelector(".c-sub");
    const link = fila.querySelector(".link");
    if (!subtitulo || !link) return;

    subtitulo.textContent = preferencias[clave];
    link.style.cursor = "pointer";

    link.addEventListener("click", function () {
      abrirSelector();
    });

    function abrirSelector() {

      // Si ya hay un select abierto en esta fila, no duplicar.
      if (fila.querySelector("select[data-selector-en-linea]")) return;

      const select = document.createElement("select");
      select.dataset.selectorEnLinea = "1";
      select.style.marginTop = "4px";
      select.style.padding = "4px 8px";
      select.style.borderRadius = "6px";
      select.style.border = "1px solid #dcdde3";

      opciones.forEach(function (opcion) {
        const option = document.createElement("option");
        option.value = opcion;
        option.textContent = opcion;
        if (opcion === preferencias[clave]) option.selected = true;
        select.appendChild(option);
      });

      subtitulo.style.display = "none";
      link.style.display = "none";
      fila.querySelector("div").appendChild(select);

      select.focus();

      function confirmarCambio() {
        preferencias[clave] = select.value;
        subtitulo.textContent = select.value;
        guardarPreferencias(preferencias);

        select.remove();
        subtitulo.style.display = "";
        link.style.display = "";
      }

      select.addEventListener("change", confirmarCambio);

      // Si el usuario hace clic afuera sin cambiar nada, cerramos
      // el select y dejamos todo como estaba.
      select.addEventListener("blur", function () {
        setTimeout(function () {
          if (document.body.contains(select)) {
            select.remove();
            subtitulo.style.display = "";
            link.style.display = "";
          }
        }, 150);
      });
    }
  }

  /* =======================================================
     PERSISTENCIA (localStorage)
     ======================================================= */

  function cargarPreferencias() {
    try {
      const guardado = localStorage.getItem(CLAVE_STORAGE);
      if (!guardado) return Object.assign({}, PREFERENCIAS_POR_DEFECTO);
      return Object.assign({}, PREFERENCIAS_POR_DEFECTO, JSON.parse(guardado));
    } catch (error) {
      console.error("Error leyendo preferencias guardadas:", error);
      return Object.assign({}, PREFERENCIAS_POR_DEFECTO);
    }
  }

  function guardarPreferencias(prefs) {
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(prefs));
    } catch (error) {
      console.error("Error guardando preferencias:", error);
    }
  }

});