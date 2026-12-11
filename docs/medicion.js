import { idMedicion, tokenProducto, regionProducto } from "./config-visitas.js";

const google = /^G-[A-Z0-9]{4,20}$/.test(idMedicion);
const producto = /^phc_[A-Za-z0-9]+$/.test(tokenProducto) && ["us", "eu"].includes(regionProducto);
const eventos = new Set(["page_view", "panel_consultado", "cartera_filtrada", "expediente_abierto", "seguimiento_consultado", "respuesta_confirmada", "caso_profesional_visto"]);
let instalado = false;
let sesion = "";

function ubicacionPublica(contexto) {
  const base = new URL(".", import.meta.url);
  const ubicacion = new URL(base);
  if (contexto.noEncontrada) ubicacion.pathname += "404.html";
  // Solo se admiten los códigos de las publicaciones del plan personal.
  for (const [key, valores] of Object.entries({
    utm_source: ["linkedin"], utm_medium: ["social"], utm_campaign: ["cartera_broker"],
    utm_content: ["cartera", "seguimiento", "metodo"],
  })) {
    if (valores.includes(contexto[key])) ubicacion.searchParams.set(key, contexto[key]);
  }
  return ubicacion;
}

function iniciarGoogle(ubicacion, contexto) {
  const origen = contexto.origen === "linkedin" ? "https://www.linkedin.com/" : "";
  window.dataLayer = [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  // La etiqueta puede emitir una vista al iniciarse. La demo envía su propia vista tras el consentimiento.
  window.gtag("set", {
    send_page_view: false,
    cookie_domain: "none", cookie_path: new URL(".", import.meta.url).pathname, cookie_prefix: "rbcartera",
  });
  window.gtag("js", new Date());
  window.gtag("config", idMedicion, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: ubicacion.href, page_title: "Reserva Broker", page_referrer: origen,
    cookie_domain: "none", cookie_path: new URL(".", import.meta.url).pathname, cookie_prefix: "rbcartera", cookie_expires: 15552000,
    cookie_flags: location.protocol === "https:" ? "SameSite=Lax;Secure" : "SameSite=Lax",
  });
  const tag = document.createElement("script");
  tag.async = true;
  tag.referrerPolicy = "no-referrer";
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + idMedicion;
  document.head.append(tag);
  instalado = true;
}

function enviarProducto(evento, ubicacion) {
  if (!sesion) {
    const anterior = document.cookie.split(/;\s*/).find(c => c.startsWith("rb_ph_sesion="))?.slice("rb_ph_sesion=".length);
    sesion = /^[a-f0-9-]{36}$/.test(anterior ?? "") ? anterior : crypto.randomUUID();
    document.cookie = "rb_ph_sesion=" + sesion + "; Path=" + new URL(".", import.meta.url).pathname + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  }
  const captura = {
    api_key: tokenProducto, event: evento === "page_view" ? "visita_demo" : evento, distinct_id: sesion,
    properties: { ...Object.fromEntries(ubicacion.searchParams), $process_person_profile: false, $geoip_disable: true },
  };
  fetch("https://" + regionProducto + ".i.posthog.com/i/v0/e/", {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
    referrerPolicy: "no-referrer", keepalive: true, body: JSON.stringify(captura),
  }).catch(() => { /* La demo sigue operativa si se bloquea el colector. */ });
}

function activarSimple(ubicacion, contexto) {
  const original = parent.document.querySelector("#tag-simple")?.content.querySelector("script");
  if (!original || document.querySelector("#sa-activo")) return;
  // El documento aislado conserva la URL pública depurada y se destruye al retirar el permiso.
  history.replaceState(null, "", ubicacion);
  document.title = contexto.noEncontrada ? "404 · Reserva Broker" : "Reserva Broker";
  const script = document.createElement("script");
  for (const attr of original.attributes) script.setAttribute(attr.name, attr.value);
  script.id = "sa-activo";
  script.referrerPolicy = "no-referrer";
  script.dataset.ignoreMetrics = "timeonpage,scrolled,screensize,viewportsize,querykeys";
  if (contexto.origen === "linkedin") script.dataset.referrer = "https://www.linkedin.com/";
  document.head.append(script);
}

if (window.parent !== window) {
  window.addEventListener("message", ({ origin, source, data }) => {
    if (origin !== location.origin || source !== parent || data?.tipo !== "rb-evento" || !eventos.has(data.evento)) return;
    const contexto = data.contexto ?? {};
    const ubicacion = ubicacionPublica(contexto);
    if (data.evento === "page_view") activarSimple(ubicacion, contexto);
    if (google && data.evento === "page_view") {
      if (!instalado) iniciarGoogle(ubicacion, contexto);
      window.gtag("event", "page_view", { send_to: idMedicion });
    }
    if (producto) enviarProducto(data.evento, ubicacion);
  });
  parent.postMessage({ tipo: "rb-listo" }, location.origin);
}
