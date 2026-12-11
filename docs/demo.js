import { anotar, compania, destinatarios, ejemplos, familias, nuevoExpediente, opciones, prepararCorreo, relacion, respuestas, resultados, permiteSeguimiento } from "./reservas.js";
import { alta, aseguradoras, borradores, cierre, comunicaciones, contactos, detalle, editable, etapas, h, inicio, lista, preparable, previsualizar, seguimiento } from "./vistas.js";
import { filtrosCartera, panelCartera, resultadosCartera } from "./cartera.js";
import { casoProfesional, actualizarAhorro } from "./caso.js";
import { medir, medirSeccion } from "./visitas.js";

const pantalla = document.querySelector("#pantalla");
const aviso = document.querySelector("#aviso");
const filtrosIniciales = () => ({ query: "", vista: "mis", estado: "", responsable: "" });
const nombres = { inicio: "Inicio", nueva: "Nueva reserva", demo: "Detalle", aseguradoras: "Aseguradoras y destinatarios", destinatarios: "Destinatarios", "vista-previa": "Vista previa y documentos", borradores: "Revisar y crear borradores", seguimiento: "Seguimiento", cierre: "Cierre" };
const aliases = { bandeja: "inicio", preparacion: "demo", decisiones: "inicio", arquitectura: "inicio" };
Object.assign(nombres, { cartera: "Panel de cartera", caso: "Sobre el caso" });
const globales = new Set(["inicio", "nueva", "cartera", "caso"]);
let casos, actual, filtros, seleccion, ruta;
let filtrosBI;
let buscados, recienGenerado;
let pendiente = "";

function iniciar() {
  casos = ejemplos();
  actual = casos[0];
  filtros = filtrosIniciales();
  filtrosBI = filtrosCartera();
  seleccion = null;
  buscados = new Set();
  recienGenerado = "";
}
function elegir(caso) {
  actual = caso;
  seleccion = null;
  recienGenerado = "";
}
function seleccionGuardada() {
  return Object.fromEntries(actual.relaciones.map((f) => [f.id, [...f.roles]]));
}
function hashDestino(destino) {
  return "#" + destino + (globales.has(destino) ? "" : "/" + actual.codigo);
}
function ir(destino, mensaje = "") {
  pendiente = mensaje;
  if (location.hash === hashDestino(destino)) mostrar();
  else location.hash = hashDestino(destino);
}
function anunciar(mensaje) {
  aviso.textContent = mensaje;
}
function error(form, texto, campo) {
  const salida = form.querySelector(".error");
  if (salida) salida.textContent = texto;
  if (campo) {
    campo.setAttribute("aria-invalid", "true");
    campo.focus();
  }
}

function refrescarInicio() {
  const resultado = lista(casos, actual, filtros);
  document.querySelector("#indicadores").innerHTML = resultado.indicadores;
  document.querySelector("#resultados").innerHTML = resultado.filas;
  anunciar(resultado.cantidad + (resultado.cantidad === 1 ? " reserva encontrada." : " reservas encontradas."));
}

function mostrar(inicial = false) {
  const [fragmento, codigo] = location.hash.slice(1).split("/");
  ruta = Object.hasOwn(nombres, fragmento) ? fragmento : (Object.hasOwn(aliases, fragmento) ? aliases[fragmento] : "cartera");
  if (codigo && !globales.has(ruta)) {
    const encontrado = casos.find((c) => c.codigo === codigo);
    if (!encontrado) {
      pendiente = "Este expediente ya no está en la sesión. Podés abrir un ejemplo de Mis reservas.";
      ruta = "inicio";
      history.replaceState(null, "", "#inicio");
    } else if (actual !== encontrado) elegir(encontrado);
  }
  if (["aseguradoras","destinatarios"].includes(ruta) && !preparable(actual)) ruta = "demo";
  if (["aseguradoras","destinatarios"].includes(ruta)) seleccion ??= seleccionGuardada();
  if (ruta === "destinatarios" && !Object.keys(seleccion).length) ruta = "aseguradoras";
  if (["vista-previa","borradores"].includes(ruta) && !actual.relaciones.length) ruta = "demo";
  if (ruta === "cierre" && !editable(actual) && !actual.cierre) ruta = "demo";

  const breadcrumb = document.querySelector("#ruta");
  breadcrumb.hidden = ["inicio", "caso", "cartera"].includes(ruta);
  if (!breadcrumb.hidden) {
    const expediente = !["nueva","demo"].includes(ruta) ? `<span aria-hidden="true">/</span><a href="#demo">${h(actual.codigo)} · ${h(actual.cliente)}</a>` : "";
    breadcrumb.innerHTML = `<a href="#inicio">Inicio</a>${expediente}<span aria-hidden="true">/</span><span aria-current="page">${h(nombres[ruta])}</span>`;
  }
  for (const link of document.querySelectorAll(".nav-compacta a")) {
    const destino = link.dataset.seccion;
    const activa = destino === ruta || (destino === "inicio" && !["cartera", "caso", "seguimiento"].includes(ruta));
    if (activa) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
    if (destino === "seguimiento") link.href = "#seguimiento/" + (globales.has(ruta) ? "DEMO-102" : actual.codigo);
  }
  pantalla.dataset.ruta = ruta;
  switch (ruta) {
    case "cartera":
      pantalla.innerHTML = panelCartera(casos, filtrosBI);
      document.querySelector("#resultado-bi").innerHTML = resultadosCartera(casos, filtrosBI);
      break;
    case "caso": pantalla.innerHTML = casoProfesional(); actualizarAhorro(pantalla); break;
    case "inicio": pantalla.innerHTML = inicio(filtros, casos); refrescarInicio(); break;
    case "nueva": pantalla.innerHTML = alta(); break;
    case "demo": pantalla.innerHTML = detalle(actual); break;
    case "aseguradoras": pantalla.innerHTML = aseguradoras(actual, seleccion); break;
    case "destinatarios": pantalla.innerHTML = contactos(actual, seleccion); break;
    case "vista-previa": pantalla.innerHTML = previsualizar(actual); break;
    case "borradores": pantalla.innerHTML = borradores(actual, recienGenerado === actual.codigo); break;
    case "seguimiento": pantalla.innerHTML = seguimiento(actual, buscados.has(actual.codigo)); break;
    case "cierre": pantalla.innerHTML = cierre(actual); break;
  }
  const paso = { nueva: 0, aseguradoras: 1, destinatarios: 1, "vista-previa": 2, borradores: 2 }[ruta];
  if (paso !== undefined) pantalla.querySelector(".heading").insertAdjacentHTML("afterend", etapas(paso));
  if (!globales.has(ruta)) {
    for (const a of document.querySelectorAll('#ruta a[href^="#"], #pantalla a[href^="#"]')) {
      const siguiente = a.getAttribute("href").slice(1);
      if (nombres[siguiente]) a.setAttribute("href", hashDestino(siguiente));
    }
  }
  if (pendiente) {
    const nota = document.createElement("p");
    nota.className = "notice action-result";
    nota.textContent = pendiente;
    pantalla.querySelector("h1").closest(".heading").after(nota);
    anunciar(pendiente);
    pendiente = "";
  } else if (ruta !== "inicio") anunciar("");
  if (!inicial) {
    pantalla.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  medirSeccion(ruta);
}

function crearReserva(form) {
  const datos = Object.fromEntries(new FormData(form));
  datos.cliente = datos.cliente.trim();
  datos.riesgo = datos.riesgo.trim();
  datos.subtipo = datos.subtipo.trim();
  datos.suma = Number(datos.suma);
  if (!datos.cliente) return error(form, "Completá el cliente de ejemplo.", form.elements.cliente);
  if (!datos.riesgo) return error(form, "Completá los datos del riesgo.", form.elements.riesgo);
  if (!Number.isFinite(datos.suma) || datos.suma <= 0) return error(form, "La suma asegurada debe ser mayor que cero.", form.elements.suma);
  const codigo = "DEMO-" + (101 + casos.length);
  const nuevo = nuevoExpediente(codigo, datos);
  casos.push(nuevo);
  elegir(nuevo);
  ir("aseguradoras", "Reserva creada. El código confirmado es " + codigo + ".");
}

function elegirAseguradoras(form) {
  const marcadas = new FormData(form).getAll("empresa");
  if (!marcadas.length) return error(form, "Elegí al menos una aseguradora para continuar.", form.querySelector("input"));
  seleccion = Object.fromEntries(marcadas.map((id) => {
    const roles = seleccion[id] || compania(id).contactos.map(() => "NoIncluir");
    return [id, roles];
  }));
  ir("destinatarios");
}
function guardarDestinatarios(form) {
  for (const [id, roles] of Object.entries(seleccion)) {
    if (!roles.includes("Para")) {
      return error(form, "Elegí al menos un destinatario Para en " + compania(id).nombre + ".", form.querySelector('[data-rol="' + id + '"]'));
    }
  }
  actual.relaciones = opciones(actual).filter((a) => a.id in seleccion).map((a) => relacion(a.id, seleccion[a.id]));
  seleccion = null;
  anotar(actual, "Aseguradoras y destinatarios guardados");
  ir("vista-previa", "Selección guardada para " + actual.codigo + ".");
}
function agregarDocumento(form) {
  const campos = new FormData(form);
  const nombre = campos.get("nombre");
  const ambito = campos.get("ambito");
  const existente = actual.documentos.find((d) => d.nombre === nombre && d.ambito === ambito);
  if (existente) {
    form.querySelector(".hint").textContent = "Ese documento ya figura en este ámbito.";
    return;
  }
  actual.documentos.push({ nombre, ambito, version: 1, adjuntar: true });
  anotar(actual, "Documento agregado · " + nombre + " · " + (ambito ? compania(ambito).nombre : "Toda la reserva"));
  ir("vista-previa", "Documento de ejemplo agregado al expediente.");
}

function generar(form) {
  if (!form.elements.revision.checked) return error(form, "Confirmá la revisión antes de crear los borradores.", form.elements.revision);
  for (const fila of actual.relaciones) fila.borrador = prepararCorreo(actual, fila);
  recienGenerado = actual.codigo;
  anotar(actual, "Borradores preparados · " + actual.relaciones.map((f) => compania(f.id).nombre).join(", "));
  ir("borradores");
}

async function copiar(id) {
  const mail = actual.relaciones.find((f) => f.id === id)?.borrador;
  if (!mail) return;
  const texto = ["Para: " + mail.para.join(", "), "CC: " + (mail.cc.join(", ") || "—"), "Asunto: " + mail.asunto, "", mail.cuerpo].join("\n");
  const boton = pantalla.querySelector('[data-copiar="' + id + '"]');
  const destino = boton.closest(".mail");
  try {
    await navigator.clipboard.writeText(texto);
    if (boton.isConnected) {
      const etiqueta = "Borrador copiado · " + compania(id).nombre;
      let recibo = destino.querySelector(".copy-note");
      if (!recibo) {
        recibo = document.createElement("p");
        recibo.className = "hint copy-note";
        destino.append(recibo);
      }
      recibo.textContent = etiqueta;
      anunciar(etiqueta);
    }
  } catch {
    if (!boton.isConnected) return;
    let campo = destino.querySelector("textarea");
    if (!campo) {
      campo = document.createElement("textarea");
      campo.readOnly = true;
      campo.setAttribute("aria-label", "Borrador seleccionado para copiar");
      destino.append(campo);
    }
    campo.value = texto;
    campo.focus();
    campo.select();
    anunciar("Texto seleccionado. Podés copiarlo desde el teclado o el menú del dispositivo.");
  }
}

function confirmarMensaje(form, rechazar) {
  const id = rechazar ? form.dataset.rechazar : form.dataset.candidato;
  const mensaje = actual.mensajes.find((m) => m.id === id && m.detectado && !m.revision);
  if (!mensaje) return;
  const fila = actual.relaciones.find((f) => f.id === mensaje.empresa);
  let texto;
  if (rechazar) {
    if (!form.elements.motivo.value) return;
    mensaje.revision = "Rechazado";
    texto = "Candidato rechazado · " + form.elements.motivo.value;
  } else {
    if (mensaje.tipo === "Respuesta") {
      if (!mensaje.preparada) return;
      if (!respuestas.includes(form.elements.respuesta.value)) return error(form, "Elegí el resultado que comunica la aseguradora.", form.elements.respuesta);
      const campoPrima = form.elements.prima;
      if (campoPrima.validity.badInput || (campoPrima.value && (!Number.isFinite(campoPrima.valueAsNumber) || campoPrima.valueAsNumber < 0))) {
        return error(form, "La prima debe ser cero o mayor.", campoPrima);
      }
      if (campoPrima.value !== "") {
        fila.prima = campoPrima.valueAsNumber;
        fila.moneda = form.elements.moneda.value;
      }
      if (form.elements.condiciones.value.trim()) fila.condiciones = form.elements.condiciones.value.trim();
      fila.respuesta = form.elements.respuesta.value;
      medir("respuesta_confirmada");
      if (!fila.primeraRespuesta || mensaje.fecha < fila.primeraRespuesta) fila.primeraRespuesta = mensaje.fecha;
      fila.vence = "";
      texto = "Respuesta confirmada · " + fila.respuesta;
    } else {
      fila.envio = true;
      if (!fila.fechaEnvio || mensaje.fecha < fila.fechaEnvio) fila.fechaEnvio = mensaje.fecha;
      texto = "Envío confirmado";
    }
    mensaje.revision = "Confirmado";
  }
  texto += " · " + compania(fila.id).nombre;
  anotar(actual, texto);
  ir("seguimiento", texto + ".");
}

function cerrar(form) {
  const { resultado, fecha, confirmar } = form.elements;
  if (!resultados.includes(resultado.value)) return error(form, "Elegí el resultado de la reserva.", resultado);
  const valor = Date.parse(fecha.value);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha.value) || !Number.isFinite(valor) || valor < Date.parse(actual.creado) || valor > Date.now()) {
    return error(form, "Ingresá una fecha válida con zona horaria, entre la creación de la reserva y ahora.", fecha);
  }
  if (!confirmar.checked) return error(form, "Marcá la confirmación para registrar el cierre.", confirmar);
  actual.cierre = { resultado: resultado.value, fecha: new Date(valor).toISOString() };
  anotar(actual, "Reserva cerrada · " + resultado.value);
  ir("cierre", "Se registró el cierre de " + actual.codigo + ".");
}

pantalla.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === "alta") return crearReserva(form);
  if (!editable(actual)) return;
  if (form.id === "cerrar") return cerrar(form);
  if (form.dataset.candidato) return confirmarMensaje(form, false);
  if (form.dataset.rechazar) return confirmarMensaje(form, true);
  if (!preparable(actual)) return;
  switch (form.id) {
    case "aseguradoras": elegirAseguradoras(form); break;
    case "destinatarios": guardarDestinatarios(form); break;
    case "documento": agregarDocumento(form); break;
    case "generar": generar(form); break;
  }
});

pantalla.addEventListener("input", (event) => {
  if (event.target.closest("#estimador")) actualizarAhorro(pantalla);
  if (event.target.id === "buscar") {
    filtros.query = event.target.value;
    refrescarInicio();
  }
});
pantalla.addEventListener("change", (event) => {
  const campo = event.target;
  campo.removeAttribute("aria-invalid");
  if (ruta === "cartera" && Object.hasOwn(filtrosBI, campo.dataset.filtroBi)) {
    filtrosBI[campo.dataset.filtroBi] = campo.value;
    document.querySelector("#resultado-bi").innerHTML = resultadosCartera(casos, filtrosBI);
    medir("cartera_filtrada");
    anunciar("Se actualizó el panel con los filtros elegidos.");
  } else if (ruta === "inicio" && ["vista","responsable","estado"].includes(campo.id)) {
    filtros[campo.id] = campo.value;
    if (campo.id === "vista") {
      const responsable = document.querySelector("#responsable");
      filtros.responsable = "";
      responsable.value = "";
      responsable.disabled = campo.value === "mis";
      responsable.options[0].textContent = responsable.disabled ? "Mi responsabilidad" : "Todos";
    }
    refrescarInicio();
  } else if (ruta === "nueva" && campo.name === "ramo") {
    document.querySelector("#familia").textContent = familias[campo.value];
  } else if (campo.dataset.rol && preparable(actual)) {
    seleccion[campo.dataset.rol][Number(campo.dataset.indice)] = campo.value;
  } else if (campo.hasAttribute("data-doc") && preparable(actual)) {
    actual.documentos[Number(campo.dataset.doc)].adjuntar = campo.checked;
    document.querySelector("#comunicaciones").innerHTML = comunicaciones(actual);
    anunciar("Se actualizó la vista previa según el alcance y la selección del documento.");
  }
});

pantalla.addEventListener("click", (event) => {
  const b = event.target.closest("button, a");
  if (!b) return;
  if (b.dataset.abrir) {
    elegir(casos.find((c) => c.codigo === b.dataset.abrir));
    return ir("demo");
  }
  if (b.dataset.copiar) return copiar(b.dataset.copiar);
  if (b.dataset.preparar && editable(actual)) {
    const mensaje = actual.mensajes.find((m) => m.id === b.dataset.preparar && m.tipo === "Respuesta" && m.detectado && !m.revision);
    if (!mensaje) return;
    actual.mensajes.forEach((m) => { m.preparada = m === mensaje; });
    mostrar();
    pantalla.querySelector('[name="respuesta"]').focus();
    return;
  }
  if (b.dataset.recordar) {
    const fila = actual.relaciones.find((f) => f.id === b.dataset.recordar);
    if (!fila || !editable(actual) || !permiteSeguimiento(actual, fila)) return;
    const nombre = compania(fila.id).nombre;
    fila.seguimiento = {
      ...destinatarios(fila), asunto: "Seguimiento de reserva · " + actual.codigo + " · " + actual.cliente,
      cuerpo: "Equipo de " + nombre + ",\n\nLes consulto si tienen novedades sobre la reserva " + actual.codigo + " de " + actual.cliente + ".\n\nGracias.",
    };
    anotar(actual, "Borrador de seguimiento preparado · " + nombre);
    return ir("seguimiento", "Borrador de seguimiento listo para revisión · " + nombre + ".");
  }
  if (ruta === "inicio" && b.getAttribute("href") === "#demo") elegir(casos[0]);
  if (b.getAttribute("href")?.split("/")[0] === "#aseguradoras" && ruta === "demo") seleccion = seleccionGuardada();
  switch (b.dataset.accion) {
    case "restablecer-bi":
      filtrosBI = filtrosCartera();
      mostrar();
      pantalla.querySelector("[data-filtro-bi]").focus();
      anunciar("Se restablecieron los filtros de la cartera.");
      break;
    case "limpiar":
      filtros = filtrosIniciales();
      mostrar();
      document.querySelector("#buscar").focus();
      break;
    case "buscar-mensajes": {
      if (!editable(actual)) return;
      const limite = Date.now() - 7 * 86400000;
      for (const m of actual.mensajes) if (Date.parse(m.fecha) >= limite) m.detectado = true;
      buscados.add(actual.codigo);
      const n = actual.mensajes.filter((m) => m.detectado && !m.revision).length;
      ir("seguimiento", n === 1 ? "1 candidato pendiente de revisión." : n + " candidatos pendientes de revisión.");
      break;
    }
    case "ejemplo-seguimiento":
      elegir(casos.find((c) => c.codigo === "DEMO-102"));
      ir("seguimiento");
      break;
  }
});

document.querySelector("#reiniciar").addEventListener("click", () => {
  iniciar();
  ir("cartera", "Se restauraron los expedientes de ejemplo.");
});
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  document.querySelector("#contenido").focus();
});
window.addEventListener("hashchange", () => mostrar());
iniciar();
if (location.hash === "#seguimiento") elegir(casos[1]);
mostrar(true);
