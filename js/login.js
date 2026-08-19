document.addEventListener("DOMContentLoaded", function () {

  const loginForm = document.getElementById("loginForm");
  const loginButton = document.getElementById("loginButton");
  const loginMessage = document.getElementById("loginMessage");

  const otpForm = document.getElementById("otpForm");
  const otpButton = document.getElementById("otpButton");
  const otpMessage = document.getElementById("otpMessage");
  const otpInput = document.getElementById("otp");
  const otpCorreoTexto = document.getElementById("otpCorreoTexto");
  const otpReenviarButton = document.getElementById("otpReenviarButton");
  const otpVolverButton = document.getElementById("otpVolverButton");

  if (!loginForm) {
    console.error("No se encontró #loginForm");
    return;
  }

  // Sin proxy: se llama directo a la URL de Apps Script definida en api-config.js.
  const ENDPOINT_API = API_URL;

  // Guardamos temporalmente los datos necesarios para el paso OTP.
  let sesionPendiente = null;

  /* =========================================================
     PASO 1: LOGIN (usuario + contraseña)
     ========================================================= */

  loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    ocultarMensaje(loginMessage);

    const nombre = document.getElementById("nombre").value.trim();
    const correo = document.getElementById("correo").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const rol = document.getElementById("rol").value;

    if (!nombre || !correo || !password || !rol) {
      mostrarMensaje(loginMessage, "Complete todos los campos.", "error");
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Verificando...";

    try {

      const resultado = await llamarApi({
        accion: "login",
        nombre: nombre,
        correo: correo,
        contrasena: password,
        rol: rol
      });

      if (!resultado || resultado.ok !== true) {
        mostrarMensaje(
          loginMessage,
          resultado && resultado.error ? resultado.error : "Correo, contraseña, nombre o rol incorrectos.",
          "error"
        );
        return;
      }

      if (resultado.requiereOtp) {

        sesionPendiente = { nombre: nombre, correo: resultado.correo || correo, rol: rol };

        otpCorreoTexto.textContent =
          "Ingresa el código que enviamos a " + sesionPendiente.correo;

        loginForm.style.display = "none";
        otpForm.style.display = "block";
        otpInput.value = "";
        otpInput.focus();

        mostrarMensaje(loginMessage, "", "success");
        ocultarMensaje(loginMessage);
        return;
      }

      // Por si el backend permite saltarse el OTP.
      if (resultado.usuario) {
        crearSesionYRedirigir(resultado.usuario);
      }

    } catch (error) {
      console.error("Error durante el login:", error);
      mostrarMensaje(
        loginMessage,
        "No fue posible conectar con el servidor. " + error.message,
        "error"
      );
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Iniciar sesión";
    }

  });

  /* =========================================================
     PASO 2: VERIFICAR OTP
     ========================================================= */

  otpForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    ocultarMensaje(otpMessage);

    if (!sesionPendiente) {
      mostrarMensaje(otpMessage, "Sesión expirada, inicia el proceso de nuevo.", "error");
      volverALogin();
      return;
    }

    const otp = otpInput.value.trim();

    if (!otp || otp.length !== 6) {
      mostrarMensaje(otpMessage, "Ingresa el código de 6 dígitos.", "error");
      return;
    }

    otpButton.disabled = true;
    otpButton.textContent = "Verificando...";

    try {

      const resultado = await llamarApi({
        accion: "verificarOtp",
        correo: sesionPendiente.correo,
        otp: otp
      });

      if (!resultado || resultado.ok !== true) {

        mostrarMensaje(
          otpMessage,
          resultado && resultado.error ? resultado.error : "Código incorrecto.",
          "error"
        );

        if (resultado && resultado.expirado) {
          volverALogin();
        }

        return;
      }

      if (!resultado.usuario) {
        mostrarMensaje(otpMessage, "El servidor no devolvió los datos del usuario.", "error");
        return;
      }

      crearSesionYRedirigir(resultado.usuario);

    } catch (error) {
      console.error("Error verificando OTP:", error);
      mostrarMensaje(otpMessage, "No fue posible conectar con el servidor.", "error");
    } finally {
      otpButton.disabled = false;
      otpButton.textContent = "Verificar código";
    }

  });

  /* =========================================================
     REENVIAR CÓDIGO
     ========================================================= */

  otpReenviarButton.addEventListener("click", async function () {

    if (!sesionPendiente) return;

    ocultarMensaje(otpMessage);
    otpReenviarButton.disabled = true;
    otpReenviarButton.textContent = "Enviando...";

    try {

      const resultado = await llamarApi({
        accion: "reenviarOtp",
        correo: sesionPendiente.correo
      });

      if (resultado && resultado.ok) {
        mostrarMensaje(otpMessage, "Se envió un nuevo código a tu correo.", "success");
      } else {
        mostrarMensaje(otpMessage, (resultado && resultado.error) || "No se pudo reenviar el código.", "error");
      }

    } catch (error) {
      console.error("Error reenviando OTP:", error);
      mostrarMensaje(otpMessage, "No fue posible conectar con el servidor.", "error");
    } finally {
      otpReenviarButton.disabled = false;
      otpReenviarButton.textContent = "Reenviar código";
    }

  });

  /* =========================================================
     VOLVER AL LOGIN
     ========================================================= */

  otpVolverButton.addEventListener("click", function () {
    volverALogin();
  });

  function volverALogin() {
    sesionPendiente = null;
    otpForm.style.display = "none";
    loginForm.style.display = "block";
    otpInput.value = "";
    ocultarMensaje(otpMessage);
  }

  /* =========================================================
     CREAR SESIÓN Y REDIRIGIR
     ========================================================= */

  function crearSesionYRedirigir(usuario) {

    const rolServidor = String(usuario.rol || "").trim().toLowerCase();

    if (rolServidor !== "usuario" && rolServidor !== "administrador") {
      mostrarMensaje(otpMessage, "El usuario no tiene un rol válido.", "error");
      console.error("Rol recibido del servidor:", usuario.rol);
      return;
    }

    const session = {
      autenticado: true,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      creadaEn: Date.now()
    };

    sessionStorage.setItem("mesa_ayuda_session", JSON.stringify(session));

    localStorage.setItem("mesa_ayuda_usuario", JSON.stringify({
      nombre: session.nombre,
      correo: session.correo,
      rol: session.rol
    }));

    mostrarMensaje(otpMessage, "Inicio de sesión correcto.", "success");

    setTimeout(function () {
      window.location.replace("inicio.html");
    }, 500);
  }

  /* =========================================================
     LLAMADA GENÉRICA A LA API (directo a Apps Script, sin proxy)
     ========================================================= */

  async function llamarApi(payload) {

    // Agrega el API_KEY como "secret" en cada petición, que es lo
    // que valida validarSecreto() en código.gs.
    const cuerpo = Object.assign({}, payload, {
      secret: (typeof API_KEY === "string" ? API_KEY : "")
    });

    const response = await fetch(ENDPOINT_API, {
      method: "POST",
      // text/plain evita el preflight OPTIONS que Apps Script no maneja.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(cuerpo)
    });

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    return await response.json();
  }

  /* =========================================================
     MENSAJES
     ========================================================= */

  function mostrarMensaje(elemento, texto, tipo) {
    if (!elemento) return;

    elemento.textContent = texto;
    elemento.style.display = texto ? "block" : "none";

    if (tipo === "success") {
      elemento.style.background = "#e8f5e9";
      elemento.style.color = "#1b5e20";
    } else {
      elemento.style.background = "#fdecec";
      elemento.style.color = "#a32626";
    }
  }

  function ocultarMensaje(elemento) {
    if (!elemento) return;
    elemento.textContent = "";
    elemento.style.display = "none";
  }

});