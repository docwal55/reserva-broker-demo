import { idMedicion, tokenProducto, regionProducto } from "./config-visitas.js";

const configurado = document.querySelector("#tag-simple") !== null ||
  /^G-[A-Z0-9]{4,20}$/.test(idMedicion) ||
  (/^phc_[A-Za-z0-9]+$/.test(tokenProducto) && ["us", "eu"].includes(regionProducto));
const rechazoPrevio = document.cookie.split(/;\s*/).includes("rb_preferencia_visitas=no");
const pendientes = new Set(), entregados = new Set();
let marco, listo = false;

function contexto() {
  const query = new URLSearchParams(location.search);
  const datos = {};
  datos.noEncontrada = document.body.dataset.estado === "404";
  const codigos = { utm_source: ["linkedin"], utm_medium: ["social"], utm_campaign: ["cartera_broker"], utm_content: ["cartera", "seguimiento", "metodo"] };
  for (const [k, permitidos] of Object.entries(codigos)) {
    if (permitidos.includes(query.get(k))) datos[k] = query.get(k);
  }
  try { if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(new URL(document.referrer).hostname)) datos.origen = "linkedin"; }
  catch { /* Una visita directa carece de referente. */ }
  return datos;
}

function enviarPendientes() {
  if (!listo) return;
  for (const evento of pendientes) {
    marco.contentWindow.postMessage({ tipo: "rb-evento", evento, contexto: contexto() }, location.origin);
    entregados.add(evento);
  }
  pendientes.clear();
}

export function medir(evento) {
  if (!marco || entregados.has(evento)) return;
  pendientes.add(evento);
  enviarPendientes();
}

export function medirSeccion(ruta) {
  const evento = { cartera: "panel_consultado", demo: "expediente_abierto", seguimiento: "seguimiento_consultado", caso: "caso_profesional_visto" }[ruta];
  if (evento) medir(evento);
}

if (configurado && !rechazoPrevio) {
  marco = document.createElement("iframe");
  marco.title = "Medición de visitas";
  marco.hidden = true;
  marco.referrerPolicy = "no-referrer";
  marco.src = new URL("medicion.html", import.meta.url).href;
  window.addEventListener("message", ({ origin, source, data }) => {
    if (origin === location.origin && source === marco.contentWindow && data?.tipo === "rb-listo") {
      listo = true;
      enviarPendientes();
    }
  });
  document.body.append(marco);
  medir("page_view");
}
