/**
 * reportes.js — Conecta la vista de Reportes con la API (Google Apps Script)
 *
 * Requiere que js/api-config.js ya haya definido la constante
 * API_URL. Va después de api-config.js y app.js en reportes.html:
 *
 *   <script src="js/api-config.js"></script>
 *   <script src="js/app.js"></script>
 *   <script src="js/reportes.js"></script>
 */

const COLORES_TIPO = ["#0f2a4a", "#5c6b7a", "#e8a33d", "#8fa3b8", "#c3ccd6"];
const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

document.addEventListener("DOMContentLoaded", cargarReportes);

async function cargarReportes() {
  // Mostrar estado de carga inmediatamente para no dar sensación de lentitud
  mostrarEstadosDeCarga();

  try {
    const solicitudes = await obtenerSolicitudes();
    
    // Renderizado en bloque de los elementos gráficos
    pintarKpis(solicitudes);
    pintarTendenciaSemanal(solicitudes);
    pintarDonutEstados(solicitudes);
    pintarSolicitudesPorTipo(solicitudes);
    pintarTopResponsables(solicitudes);
  } catch (error) {
    console.error("Error cargando reportes:", error);
    mostrarErrorEnPantalla("No se pudieron cargar los datos de los reportes.");
  }
}

async function obtenerSolicitudes() {
  const respuesta = await fetch(`${API_URL}?ruta=solicitudes`);
  const datos = await respuesta.json();
  if (!datos.ok) throw new Error(datos.error || "Error desconocido de la API");
  return datos.solicitudes;
}

/* ---------------- Estados de Carga ---------------- */

function mostrarEstadosDeCarga() {
  const kpis = document.querySelectorAll(".kpi-card .val");
  kpis.forEach((val) => (val.textContent = "Cargando..."));

  const tarjetas = document.querySelectorAll(".card h3");
  
  const tarjetaTipo = Array.from(tarjetas).find(
    (h3) => h3.textContent.trim() === "Solicitudes por tipo"
  );
  if (tarjetaTipo && tarjetaTipo.nextElementSibling) {
    tarjetaTipo.nextElementSibling.innerHTML = `<p style="color:var(--gray-text,#6b7684)">Cargando tipos...</p>`;
  }

  const tarjetaResp = Array.from(tarjetas).find(
    (h3) => h3.textContent.trim() === "Top Responsables"
  );
  if (tarjetaResp && tarjetaResp.parentElement) {
    const contenedor = tarjetaResp.parentElement;
    contenedor.querySelectorAll(".responsable").forEach((el) => el.remove());
    let p = contenedor.querySelector(".loading-text");
    if (!p) {
      p = document.createElement("p");
      p.className = "loading-text";
      p.style.color = "var(--gray-text,#6b7684)";
      contenedor.appendChild(p);
    }
    p.textContent = "Cargando responsables...";
  }
}

function mostrarErrorEnPantalla(mensaje) {
  const kpis = document.querySelectorAll(".kpi-card .val");
  kpis.forEach((val) => (val.textContent = "Error"));
  
  const trends = document.querySelectorAll(".kpi-card .stat-trend");
  trends.forEach((t) => {
    t.textContent = mensaje;
    t.className = "stat-trend down";
  });
}

/* ---------------- Utilidades de fecha ---------------- */

function aFecha(texto) {
  if (!texto) return null;
  const partes = String(texto).split("-");
  if (partes.length !== 3) return null;
  return new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

function mismoMes(fecha, referencia) {
  return (
    fecha.getFullYear() === referencia.getFullYear() &&
    fecha.getMonth() === referencia.getMonth()
  );
}

function inicioDeSemana(fecha) {
  const copia = new Date(fecha);
  const dia = (copia.getDay() + 6) % 7; // 0 = lunes
  copia.setDate(copia.getDate() - dia);
  copia.setHours(0, 0, 0, 0);
  return copia;
}

/* ---------------- KPIs superiores ---------------- */

function pintarKpis(solicitudes) {
  const hoy = new Date();
  const mesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);

  const conFecha = solicitudes
    .map((s) => ({ s, fecha: aFecha(s["Fecha de creación"]) }))
    .filter((x) => x.fecha);

  const delMesActual = conFecha.filter((x) => mismoMes(x.fecha, hoy));
  const delMesAnterior = conFecha.filter((x) => mismoMes(x.fecha, mesAnterior));

  // --- Total solicitudes ---
  const total = solicitudes.length;
  const totalTrend = calcularTendenciaPorcentual(
    delMesActual.length,
    delMesAnterior.length
  );

  // --- Tiempo medio de respuesta (horas) ---
  const resueltasConFechas = solicitudes.filter(
    (s) => aFecha(s["Fecha de solicitud"]) && aFecha(s["Fecha de respuesta"])
  );
  const tiempoMedioActual = tiempoMedioHoras(
    resueltasConFechas.filter((s) => mismoMes(aFecha(s["Fecha de creación"]) || hoy, hoy))
  );
  const tiempoMedioAnterior = tiempoMedioHoras(
    resueltasConFechas.filter((s) =>
      mismoMes(aFecha(s["Fecha de creación"]) || hoy, mesAnterior)
    )
  );

  // --- Tasa de resolución ---
  const resueltas = solicitudes.filter((s) => s["Estado"] === "Resuelta").length;
  const tasaResolucion = total ? (resueltas / total) * 100 : 0;
  const tasaActual = tasaDeGrupo(delMesActual.map((x) => x.s));
  const tasaAnterior = tasaDeGrupo(delMesAnterior.map((x) => x.s));

  const kpis = document.querySelectorAll(".kpi-card");

  if (kpis[0]) {
    actualizarKpi(kpis[0], total.toLocaleString("es-CO"), totalTrend);
  }
  if (kpis[1]) {
    const texto = resueltasConFechas.length ? `${tiempoMedioActual.toFixed(1)} hrs` : "—";
    actualizarKpi(
      kpis[1],
      texto,
      calcularTendenciaHoras(tiempoMedioActual, tiempoMedioAnterior)
    );
  }
  if (kpis[2]) {
    actualizarKpi(
      kpis[2],
      `${tasaResolucion.toFixed(1)}%`,
      calcularTendenciaPorcentual(tasaActual, tasaAnterior, true)
    );
  }
}

function tasaDeGrupo(grupo) {
  if (!grupo.length) return 0;
  const resueltas = grupo.filter((s) => s["Estado"] === "Resuelta").length;
  return (resueltas / grupo.length) * 100;
}

function tiempoMedioHoras(lista) {
  if (!lista.length) return 0;
  const totalHoras = lista.reduce((suma, s) => {
    const ini = aFecha(s["Fecha de solicitud"]);
    const fin = aFecha(s["Fecha de respuesta"]);
    return suma + (fin - ini) / (1000 * 60 * 60);
  }, 0);
  return totalHoras / lista.length;
}

function calcularTendenciaPorcentual(actual, anterior, esPuntosPorcentuales) {
  if (!anterior) {
    return { texto: "Sin datos del mes anterior", clase: "flat" };
  }
  const cambio = ((actual - anterior) / anterior) * 100;
  const unidad = esPuntosPorcentuales ? "pts" : "%";
  const valorMostrado = esPuntosPorcentuales ? actual - anterior : cambio;
  if (Math.abs(valorMostrado) < 0.1) {
    return { texto: "→ Sin cambios significativos", clase: "flat" };
  }
  const signo = valorMostrado > 0 ? "↗ +" : "↘ ";
  return {
    texto: `${signo}${valorMostrado.toFixed(1)}${unidad} vs mes anterior`,
    clase: valorMostrado > 0 ? "up" : "down",
  };
}

function calcularTendenciaHoras(actual, anterior) {
  if (!anterior) return { texto: "Sin datos del mes anterior", clase: "flat" };
  const diferencia = actual - anterior;
  if (Math.abs(diferencia) < 0.1) {
    return { texto: "→ Sin cambios significativos", clase: "flat" };
  }
  const signo = diferencia < 0 ? "↘ " : "↗ +";
  return {
    texto: `${signo}${Math.abs(diferencia).toFixed(1)} hrs vs mes anterior`,
    clase: diferencia < 0 ? "up" : "down",
  };
}

function actualizarKpi(kpiCard, valor, tendencia) {
  const val = kpiCard.querySelector(".val");
  const trend = kpiCard.querySelector(".stat-trend");
  if (val) val.textContent = valor;
  if (trend) {
    trend.textContent = tendencia.texto;
    trend.classList.remove("up", "down", "flat");
    trend.classList.add(tendencia.clase);
  }
}

/* ---------------- Tendencia semanal (línea) ---------------- */

function pintarTendenciaSemanal(solicitudes) {
  const svg = document.querySelector(".card svg[viewBox='0 0 620 260']");
  if (!svg) return;

  const inicio = inicioDeSemana(new Date());
  const conteos = new Array(7).fill(0);

  solicitudes.forEach((s) => {
    const fecha = aFecha(s["Fecha de creación"]);
    if (!fecha) return;
    const dias = Math.floor((fecha - inicio) / (1000 * 60 * 60 * 24));
    if (dias >= 0 && dias < 7) conteos[dias]++;
  });

  const max = Math.max(...conteos, 1);
  const anchoX = 620 / 6;
  const puntos = conteos.map((c, i) => {
    const x = Math.round(i * anchoX);
    const y = Math.round(220 - (c / max) * 170);
    return `${x},${y}`;
  });

  const polyline = svg.querySelector("polyline");
  const polygon = svg.querySelector("polygon");
  if (polyline) polyline.setAttribute("points", puntos.join(" "));
  if (polygon) {
    polygon.setAttribute(
      "points",
      `${puntos.join(" ")} 620,260 0,260`
    );
  }
}

/* ---------------- Dona de estados ---------------- */

function pintarDonutEstados(solicitudes) {
  const donut = document.querySelector(".donut-wrap");
  if (!donut) return;

  const total = solicitudes.length || 1;
  const conteo = { Resuelta: 0, "En proceso": 0, Pendiente: 0 };
  solicitudes.forEach((s) => {
    const estado = s["Estado"];
    if (conteo[estado] !== undefined) conteo[estado]++;
  });

  const segmentos = [
    { estado: "Resuelta", color: "#0f2a4a" },
    { estado: "En proceso", color: "#e8a33d" },
    { estado: "Pendiente", color: "#c3ccd6" },
  ].map((seg) => ({
    ...seg,
    cantidad: conteo[seg.estado],
    porcentaje: (conteo[seg.estado] / total) * 100,
  }));

  const circulos = donut.querySelectorAll("svg circle");
  let offsetAcumulado = 25;
  segmentos.forEach((seg, i) => {
    const circulo = circulos[i + 1];
    if (!circulo) return;
    circulo.setAttribute("stroke", seg.color);
    circulo.setAttribute(
      "stroke-dasharray",
      `${seg.porcentaje.toFixed(1)} ${(100 - seg.porcentaje).toFixed(1)}`
    );
    circulo.setAttribute("stroke-dashoffset", offsetAcumulado.toFixed(1));
    offsetAcumulado -= seg.porcentaje;
  });

  const activos = conteo.Pendiente + conteo["En proceso"];
  const textoCentro = donut.querySelector("svg text");
  if (textoCentro) textoCentro.textContent = activos;

  const filasLegend = donut.querySelectorAll(".legend-row");
  segmentos.forEach((seg, i) => {
    const fila = filasLegend[i];
    if (!fila) return;
    const label = fila.querySelector(".legend-label");
    const val = fila.querySelector(".legend-val");
    if (label) {
      label.innerHTML = `<span class="legend-dot" style="background:${seg.color}"></span>${seg.estado}`;
    }
    if (val) val.textContent = `${seg.porcentaje.toFixed(0)}%`;
  });
}

/* ---------------- Solicitudes por tipo ---------------- */

function pintarSolicitudesPorTipo(solicitudes) {
  const tarjetas = document.querySelectorAll(".card h3");
  const tarjetaTipo = Array.from(tarjetas).find(
    (h3) => h3.textContent.trim() === "Solicitudes por tipo"
  );
  if (!tarjetaTipo) return;
  const contenedor = tarjetaTipo.nextElementSibling;
  if (!contenedor) return;

  const total = solicitudes.length || 1;
  const conteoPorTipo = {};
  solicitudes.forEach((s) => {
    const tipo = String(s["Tipo de solicitud"] || "Sin tipo").trim();
    conteoPorTipo[tipo] = (conteoPorTipo[tipo] || 0) + 1;
  });

  const tipos = Object.entries(conteoPorTipo)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  contenedor.innerHTML = tipos
    .map(([tipo, cantidad], i) => {
      const porcentaje = ((cantidad / total) * 100).toFixed(0);
      const color = COLORES_TIPO[i % COLORES_TIPO.length];
      return `
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:6px">
            <span>${tipo}</span><b>${porcentaje}%</b>
          </div>
          <div style="height:8px;background:var(--gray-soft);border-radius:6px">
            <div style="width:${porcentaje}%;height:100%;background:${color};border-radius:6px"></div>
          </div>
        </div>`;
    })
    .join("");

  if (!tipos.length) {
    contenedor.innerHTML = `<p style="color:var(--gray-text,#6b7684)">Aún no hay solicitudes registradas.</p>`;
  }
}

/* ---------------- Top responsables ---------------- */

function pintarTopResponsables(solicitudes) {
  const tarjetas = document.querySelectorAll(".card h3");
  const tarjetaResp = Array.from(tarjetas).find(
    (h3) => h3.textContent.trim() === "Top Responsables"
  );
  if (!tarjetaResp) return;
  const contenedor = tarjetaResp.parentElement;

  const conteoPorResponsable = {};
  solicitudes.forEach((s) => {
    if (s["Estado"] !== "Resuelta") return;
    const nombre = String(s["Responsable"] || "").trim();
    if (!nombre) return;
    conteoPorResponsable[nombre] = (conteoPorResponsable[nombre] || 0) + 1;
  });

  const top = Object.entries(conteoPorResponsable)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  contenedor.querySelectorAll(".responsable, .loading-text").forEach((el) => el.remove());

  if (!top.length) {
    const p = document.createElement("p");
    p.style.color = "var(--gray-text,#6b7684)";
    p.textContent = "Aún no hay solicitudes resueltas.";
    contenedor.appendChild(p);
    return;
  }

  top.forEach(([nombre, cantidad]) => {
    const iniciales = nombre
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");

    const fila = document.createElement("div");
    fila.className = "responsable";
    fila.innerHTML = `
      <div class="resp-left">
        <div class="avatar">${iniciales}</div>
        <div><div class="resp-name">${nombre}</div></div>
      </div>
      <div class="resp-count">${cantidad} res.</div>`;
    contenedor.appendChild(fila);
  });
}