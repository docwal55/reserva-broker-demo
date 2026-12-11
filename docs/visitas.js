import { idMedicion, tokenProducto, regionProducto } from "./config-visitas.js";

const proveedores = [];
if (/^G-[A-Z0-9]{4,20}$/.test(idMedicion)) proveedores.push("Google Analytics");
if (/^phc_[A-Za-z0-9]+$/.test(tokenProducto) && ["us", "eu"].includes(regionProducto)) proveedores.push("PostHog");
if (document.querySelector("#tag-simple")) proveedores.push("Simple Analytics");
const configurado = proveedores.length > 0;
const rutaCookie = new URL(".", import.meta.url).pathname;
const clave = "rb_preferencia_visitas";
const panel = document.querySelector("#preferencias");
const boton = document.querySelector("#abrir-preferencias");
const aviso = document.querySelector("#texto-visitas");
const opciones = document.querySelector("#opciones-visitas");
const seleccion = () => document.cookie.split(/;\s*/).find(p => p.startsWith(clave + "="))?.split("=")[1];
let marco, listo = false, habilitado = false, seccion = "";
const pendientes = new Set(), entregados = new Set();

function cookie(nombre, valor, segundos) {
  document.cookie = nombre + "=" + valor + "; Path=" + rutaCookie + "; Max-Age=" + segundos + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
}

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

function vaciar() {
  if (!listo || !habilitado) return;
  for (const evento of pendientes) {
    marco.contentWindow.postMessage({ tipo: "rb-evento", evento, contexto: contexto() }, location.origin);
    entregados.add(evento);
  }
  pendientes.clear();
}

export function medir(evento) {
  if (!habilitado || entregados.has(evento)) return;
  pendientes.add(evento);
  vaciar();
}

export function medirSeccion(ruta) {
  seccion = ruta;
  const evento = { cartera: "panel_consultado", demo: "expediente_abierto", seguimiento: "seguimiento_consultado", caso: "caso_profesional_visto" }[ruta];
  if (evento) medir(evento);
}

function habilitar() {
  if (!configurado || habilitado) return;
  habilitado = true;
  marco = document.createElement("iframe");
  marco.title = "Medición de visitas";
  marco.hidden = true;
  marco.referrerPolicy = "no-referrer";
  marco.src = new URL("medicion.html", import.meta.url).href;
  document.body.append(marco);
  medir("page_view");
  medirSeccion(seccion);
}

function deshabilitar() {
  habilitado = listo = false;
  pendientes.clear();
  marco?.remove();
  marco = null;
  for (const parte of document.cookie.split(/;\s*/)) {
    const nombre = parte.split("=")[0];
    if (/^rbcartera_|^rb_ph_sesion$/.test(nombre)) cookie(nombre, "", 0);
  }
}

window.addEventListener("message", ({ origin, source, data }) => {
  if (origin === location.origin && marco && source === marco.contentWindow && data?.tipo === "rb-listo") {
    listo = true;
    vaciar();
  }
});

function preferencias(abiertoPorUsuario) {
  panel.hidden = false;
  opciones.hidden = !configurado;
  const preferencia = seleccion();
  const estado = preferencia === "si" ? "Aceptaste medir las visitas." : preferencia === "no" ? "Elegiste continuar sin medición." : "";
  aviso.textContent = configurado
    ? [estado, "Con tu permiso medimos visitas y pasos de la demo con " + new Intl.ListFormat("es").format(proveedores) + ". Simple Analytics cuenta visitas sin cookies. Los demás servicios habilitados pueden usar cookies propias. Podés retirar el permiso acá."].filter(Boolean).join(" ")
    : "La medición de audiencia está desactivada. Podés explorar toda la demo.";
  boton.setAttribute("aria-expanded", "true");
  if (abiertoPorUsuario) document.querySelector("#titulo-preferencias").focus();
}
function ocultar(foco) {
  panel.hidden = true;
  boton.setAttribute("aria-expanded", "false");
  if (foco) boton.focus();
}
boton.addEventListener("click", () => preferencias(true));
panel.addEventListener("click", ({ target }) => {
  const eleccion = target.closest("[data-eleccion]")?.dataset.eleccion;
  if (!eleccion) return;
  if (eleccion !== "cerrar" && configurado) {
    cookie(clave, eleccion, 15552000);
    if (eleccion === "si") habilitar();
    else deshabilitar();
  }
  ocultar(true);
});
panel.addEventListener("keydown", e => { if (e.key === "Escape") ocultar(true); });
if (configurado && seleccion() === "si") habilitar();
else if (configurado && seleccion() !== "no") preferencias(false);
