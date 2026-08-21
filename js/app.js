/* =========================================================
   MESA DE AYUDA
   APP PRINCIPAL
   ========================================================= */


/* =========================================================
   PÁGINAS DEL SISTEMA
   ========================================================= */

const pages = {

  inicio: 'inicio.html',

  panel: 'panel.html',

  nueva: 'nueva.html',

  solicitudes: 'solicitudes.html',

  reportes: 'reportes.html',

  config: 'configuracion.html',

  detalle: 'detalle.html',

  casos: 'casos.html',

  casoDetalle: 'caso-detalle.html'

};


/* =========================================================
   SESIÓN
   ========================================================= */

function getSession() {

  try {

    const data =
      sessionStorage.getItem('mesa_ayuda_session');

    if (!data) {
      return null;
    }

    return JSON.parse(data);

  } catch (error) {

    console.error(
      'Error leyendo sesión:',
      error
    );

    return null;
  }

}


/* =========================================================
   COMPROBAR SESIÓN
   ========================================================= */

function requireSession() {

  const session = getSession();

  if (!session || session.autenticado !== true) {

    /*
     * Evitamos bucles de redirección.
     */

    if (
      !window.location.pathname.endsWith('login.html')
    ) {

      window.location.replace('login.html');

    }

    return null;
  }

  return session;

}


/* =========================================================
   CERRAR SESIÓN
   ========================================================= */

function logout() {

  /*
   * Eliminar completamente la sesión.
   */

  sessionStorage.removeItem(
    'mesa_ayuda_session'
  );

  localStorage.removeItem(
    'mesa_ayuda_usuario'
  );

  /*
   * Limpiar también posibles datos
   * adicionales de sesión.
   */

  localStorage.removeItem('usuario');
  localStorage.removeItem('rol');
  localStorage.removeItem('correo');

  /*
   * Ir al login.
   */

  window.location.replace('login.html');

}


/*
 * Alias para que funcione también
 * si algún botón utiliza:
 *
 * onclick="cerrarSesion()"
 */

function cerrarSesion() {

  logout();

}


/* =========================================================
   NAVEGACIÓN
   ========================================================= */

function showView(view, params = {}) {

  if (!pages[view]) {

    console.error(
      'Página no encontrada:',
      view
    );

    return;
  }

  let url = pages[view];

  /*
   * Agregar parámetros cuando sean necesarios.
   */

  const query = new URLSearchParams();

  Object.keys(params).forEach(function (key) {

    if (
      params[key] !== undefined &&
      params[key] !== null &&
      params[key] !== ''
    ) {

      query.set(
        key,
        params[key]
      );

    }

  });

  if (query.toString()) {

    url += '?' + query.toString();

  }

  window.location.href = url;

}


/* =========================================================
   NAVEGACIÓN DIRECTA
   ========================================================= */

function goTo(page) {

  if (!pages[page]) {

    console.error(
      'Página no encontrada:',
      page
    );

    return;
  }

  window.location.href =
    pages[page];

}


/* =========================================================
   OBTENER PARÁMETROS URL
   ========================================================= */

function getQueryParam(nombre) {

  const params =
    new URLSearchParams(
      window.location.search
    );

  return params.get(nombre);

}


/* =========================================================
   CONTROL DE ROL
   ========================================================= */

function isAdmin() {

  const session =
    getSession();

  if (!session) {
    return false;
  }

  return (
    String(session.rol).toLowerCase() ===
    'administrador'
  );

}


function isUser() {

  const session =
    getSession();

  if (!session) {
    return false;
  }

  return (
    String(session.rol).toLowerCase() ===
    'usuario'
  );

}


/* =========================================================
   OCULTAR ELEMENTOS SOLO PARA ADMIN
   ========================================================= */

function aplicarPermisos() {

  const session =
    getSession();

  if (!session) {
    return;
  }

  const rol =
    String(session.rol || '')
      .toLowerCase()
      .trim();

  /*
   * Elementos que solamente debe ver
   * el administrador.
   *
   * Ejemplo:
   *
   * <div data-admin-only>
   */

  if (rol !== 'administrador') {

    document
      .querySelectorAll('[data-admin-only]')
      .forEach(function (element) {

        element.style.display = 'none';

      });


    /*
     * También ocultamos enlaces del menú
     * que tengan data-role="admin".
     *
     * Ejemplo:
     *
     * <a data-role="admin">
     */

    document
      .querySelectorAll('[data-role="admin"]')
      .forEach(function (element) {

        element.style.display = 'none';

      });

  }

}


/* =========================================================
   MOSTRAR INFORMACIÓN DEL USUARIO
   ========================================================= */

function cargarDatosUsuario(session) {

  if (!session) {
    return;
  }


  /*
   * Nombre.
   */

  const userName =
    document.getElementById('user-name');

  if (userName) {

    userName.textContent =
      session.nombre || '';

  }


  /*
   * Correo.
   */

  const userEmail =
    document.getElementById('user-email');

  if (userEmail) {

    userEmail.textContent =
      session.correo || '';

  }


  /*
   * Rol.
   */

  const userRole =
    document.getElementById('user-role');

  if (userRole) {

    userRole.textContent =
      session.rol || '';

  }


  /*
   * Nombre mediante data-user-name.
   */

  document
    .querySelectorAll('[data-user-name]')
    .forEach(function (element) {

      element.textContent =
        session.nombre || '';

    });


  /*
   * Rol mediante data-user-role.
   */

  document
    .querySelectorAll('[data-user-role]')
    .forEach(function (element) {

      element.textContent =
        session.rol || '';

    });


  /*
   * Correo mediante data-user-email.
   */

  document
    .querySelectorAll('[data-user-email]')
    .forEach(function (element) {

      element.textContent =
        session.correo || '';

    });

}


/* =========================================================
   INICIALIZACIÓN
   ========================================================= */

document.addEventListener(
  'DOMContentLoaded',
  function () {

    /*
     * Si estamos en login.html,
     * NO comprobamos sesión.
     */

    const pathname =
      window.location.pathname.toLowerCase();

    const isLogin =
      pathname.endsWith('/login.html') ||
      pathname.endsWith('login.html');


    if (isLogin) {
      return;
    }


    /*
     * Todas las demás páginas
     * requieren sesión.
     */

    const session =
      requireSession();

    if (!session) {
      return;
    }


    /*
     * Mostrar información del usuario.
     */

    cargarDatosUsuario(session);


    /*
     * Aplicar permisos según el rol.
     */

    aplicarPermisos();

  }
);


/* =========================================================
   EXPORTAR FUNCIONES
   ========================================================= */

window.getSession =
  getSession;

window.requireSession =
  requireSession;

window.logout =
  logout;

window.cerrarSesion =
  cerrarSesion;

window.showView =
  showView;

window.goTo =
  goTo;

window.getQueryParam =
  getQueryParam;

window.isAdmin =
  isAdmin;

window.isUser =
  isUser;

window.aplicarPermisos =
  aplicarPermisos;

window.cargarDatosUsuario =
  cargarDatosUsuario;


/* =========================================================
   REGISTRAR NUEVA SOLICITUD
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("solicitud-form");
  if (!form) return;

  /*
   * Evita que el listener se registre más de una vez
   * (por ejemplo si el script se incluye dos veces
   * por error en el HTML).
   */
  if (form.dataset.listenerAgregado === "true") return;
  form.dataset.listenerAgregado = "true";

  /*
   * Bandera anti doble-envío: evita que un doble clic
   * o un doble disparo del evento "submit" generen
   * dos peticiones al servidor.
   */
  let enviando = false;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (enviando) {
      return;
    }

    enviando = true;

    const submitBtn = form.querySelector(
      'button[type="submit"], input[type="submit"]'
    );

    if (submitBtn) {
      submitBtn.disabled = true;
    }

    const tipo = document.getElementById("tipo-solicitud").value;

    const datos = {
      accion: "nuevaSolicitud",
      idSolicitud: document.getElementById("id-solicitud").value.trim(),
      nombre: document.getElementById("nombre").value.trim(),
      tipo: tipo,
      tipoOtro: document.getElementById("tipo-otro").value.trim(),
      fechaSolicitud: document.getElementById("fecha-solicitud").value,
      fechaMontaje: document.getElementById("fecha-montaje").value,
      fechaRespuesta: document.getElementById("fecha-respuesta").value,
      especificaciones: document.getElementById("especificaciones").value.trim(),
      observaciones: document.getElementById("observaciones").value.trim()
    };

    try {

      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(datos)
      });

      const json = await res.json();

      if (!json.ok) {
        alert(json.error);
        enviando = false;
        if (submitBtn) {
          submitBtn.disabled = false;
        }
        return;
      }

      alert("Solicitud registrada correctamente");
      window.location.href = "solicitudes.html";

    } catch (err) {
      console.error(err);
      alert("Error al conectar con el servidor.");
      enviando = false;
      if (submitBtn) {
        submitBtn.disabled = false;
      }
    }

  });

});


/* =========================================================
   MOSTRAR CAMPO "OTRO"
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  const tipo = document.getElementById("tipo-solicitud");
  const otro = document.getElementById("tipo-otro-wrap");

  if (!tipo || !otro) return;

  tipo.addEventListener("change", () => {
    otro.hidden = tipo.value !== "Otro";
  });

});