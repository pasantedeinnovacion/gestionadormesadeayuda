/**
 * sesion.js
 * Verifica que la sesión guardada por login.js no haya expirado
 * (1 hora desde el inicio de sesión). Si expiró o no existe,
 * limpia el storage y redirige al login.
 *
 * IMPORTANTE: agrégalo en TODAS las páginas protegidas (inicio,
 * panel, solicitudes, nueva, casos, reportes, configuracion),
 * ANTES de app.js:
 *
 *   <script src="js/api-config.js"></script>
 *   <script src="js/sesion.js"></script>
 *   <script src="js/app.js"></script>
 *
 * Ajusta PAGINA_LOGIN abajo si tu archivo de login no se llama
 * "index.html".
 */

(function () {
  const DURACION_SESION_MS = 60 * 60 * 1000; // 1 hora
  const PAGINA_LOGIN = "login.html";

  const crudo = sessionStorage.getItem("mesa_ayuda_session");

  if (!crudo) {
    irALogin();
    return;
  }

  let session;
  try {
    session = JSON.parse(crudo);
  } catch (e) {
    irALogin();
    return;
  }

  if (!session.creadaEn || (Date.now() - session.creadaEn) > DURACION_SESION_MS) {
    irALogin();
    return;
  }

  function irALogin() {
    sessionStorage.removeItem("mesa_ayuda_session");
    localStorage.removeItem("mesa_ayuda_usuario");
    window.location.replace(PAGINA_LOGIN);
  }
})();