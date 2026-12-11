import { compania, destinatarios, estado, estados, familias, numero, opciones, prepararCorreo, respuestas, resultados, titular, permiteSeguimiento, vencida } from "./reservas.js";

export function h(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
const es = (valor, elegido) => valor === elegido ? " selected" : "";
const marcado = (valor) => valor ? " checked" : "";
const opcion = (valor, elegido, texto = valor) => `<option value="${h(valor)}"${es(valor, elegido)}>${h(texto)}</option>`;
const enlace = (ruta, texto, clase = "secondary") => `<a class="btn ${clase}" href="#${ruta}">${h(texto)}</a>`;
const boton = (accion, texto, clase = "secondary") => `<button type="button" data-accion="${accion}" class="btn ${clase}">${h(texto)}</button>`;
const fecha = (iso) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
export const editable = (c) => c.responsable === titular && !c.cierre;
export const preparable = (c) => editable(c) && !c.relaciones.some((f) => f.borrador);
const ambito = (doc) => doc.ambito ? compania(doc.ambito).nombre : "Toda la reserva";
const info = (label, value) => `<div><dt>${h(label)}</dt><dd>${h(value)}</dd></div>`;
const problema = () => '<p id="error-form" class="error" role="alert"></p>';
const titulo = (titulo, descripcion = "") => `<div class="heading"><h1 tabindex="-1">${h(titulo)}</h1>${descripcion ? `<p>${h(descripcion)}</p>` : ""}</div>`;
const badge = (text) => `<span class="badge">${h(text)}</span>`;
const contrato = `<details class="context"><summary>Sobre el proyecto original</summary><p>Tomás Pagniez reunió la solicitud y sus comunicaciones en un expediente. Power Apps Canvas presenta las operaciones, SharePoint conserva los registros y documentos, y Power Automate prepara los borradores en Outlook. La persona revisa el correo, decide el envío y confirma qué mensajes pertenecen a cada reserva. Esta recreación usa ejemplos locales.</p></details>`;

export function etapas(indice) {
  const items = ["Datos de la reserva", "Aseguradoras y destinatarios", "Revisar y crear borradores"];
  return '<ol class="steps" aria-label="Recorrido de reserva">' + items.map((nombre, i) => {
    const actual = i === indice ? ' aria-current="step"' : "";
    return '<li' + actual + '><span aria-hidden="true">' + (i + 1) + '</span>' + nombre + '</li>';
  }).join("") + '</ol>';
}

export function inicio(filtros, casos) {
  return `<header class="view-head home-head"><div>
    <p class="eyebrow">Gestión de reservas de mercado<span class="byline-mobile"> · Tomás Pagniez</span></p>
    ${titulo("Inicio", "Registrá la solicitud una vez, prepará un borrador por aseguradora y confirmá los envíos y respuestas en el expediente de la reserva.")}
    </div><div class="actions">${enlace("nueva", "Nueva reserva", "primary")}${enlace("demo", "Probar la demo")}</div></header>
    <div id="indicadores" class="metrics" aria-label="Resumen de reservas"></div>
    <section class="panel" aria-labelledby="list-title"><div class="panel-head"><h2 id="list-title">Reservas y pendientes</h2>
    <button type="button" class="link-btn" data-accion="limpiar">Limpiar filtros</button></div>
    <div class="filters">
      <label>Cliente o código<input type="search" id="buscar" value="${h(filtros.query)}" placeholder="Buscar reserva" autocomplete="off"></label>
      <label>Estado<select id="estado">${opcion("", filtros.estado, "Todos")}${Object.entries(estados).map(([key, pair]) => opcion(key, filtros.estado, pair[0])).join("")}</select></label>
      <label>Vista<select id="vista">${opcion("mis", filtros.vista, "Mis reservas")}${opcion("todas", filtros.vista, "Todas las reservas")}</select></label>
      <label>Responsable<select id="responsable"${filtros.vista === "mis" ? " disabled" : ""}>${opcion("",filtros.responsable,filtros.vista === "mis" ? "Mi responsabilidad" : "Todos")}${[...new Set(casos.map((c) => c.responsable))].map((r) => opcion(r,filtros.responsable)).join("")}</select></label>
    </div><div id="resultados"></div></section>
    <p class="footnote">El caso de Talleres Nube de Tiza está listo para revisar los destinatarios. Fletes Luna de Papel tiene envíos y respuestas de ejemplo para el seguimiento.</p>${contrato}`;
}

const simplificar = (valor) => valor.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export function lista(casos, seleccionado, filtros) {
  const casosVisibles = casos.filter((c) => (filtros.vista === "todas" || c.responsable === titular)
    && (!filtros.estado || estado(c) === filtros.estado) && (!filtros.responsable || c.responsable === filtros.responsable)
    && simplificar(c.cliente + " " + c.codigo).includes(simplificar(filtros.query)));
  const fila = (c) => {
    const [etiqueta, siguiente] = estados[estado(c)];
    return `<li class="result"><div><span class="ref">${h(c.codigo)}</span><strong>${h(c.cliente)}</strong></div>
      <div>${badge(etiqueta)}<small>${h(siguiente)}</small></div>
      <button class="btn secondary" data-abrir="${h(c.codigo)}" aria-label="Abrir reserva ${h(c.codigo)} de ${h(c.cliente)}">Abrir reserva</button></li>`;
  };
  const indicador = (label, val, note = "") => `<div><span>${h(label)}</span><strong>${val}</strong>${note ? `<small>${h(note)}</small>` : ""}</div>`;
  return {
    indicadores: indicador("Reservas", casosVisibles.length, filtros.vista === "mis" ? "En Mis reservas" : "En Todas las reservas")
      + indicador("Pendientes de reserva", seleccionado.mensajes.filter((m) => m.detectado && !m.revision).length, "En " + seleccionado.codigo)
      + indicador("Seguimientos vencidos", casosVisibles.filter((c) => !c.cierre && c.relaciones.some(vencida)).length, "En la vista actual"),
    filas: casosVisibles.length ? `<ul class="results">${casosVisibles.map(fila).join("")}</ul>` : '<p class="empty">No hay reservas que coincidan con la búsqueda y los filtros.</p>',
    cantidad: casosVisibles.length,
  };
}

export function alta() {
  return `${titulo("Nueva reserva", "El ejemplo trae los datos de una solicitud ficticia. Revisalos y guardá la reserva para obtener su código.")}<form id="alta" class="panel narrow" novalidate>
    <h2>Datos de la reserva</h2><div class="form-grid">
    <label>Cliente<input name="cliente" required maxlength="80" value="Hilandería Bruma Clara"></label>
    <label>Operación<select name="operacion"><option>Nuevo negocio</option><option>Renovación</option></select></label>
    <label class="wide">Datos del riesgo<input name="riesgo" required maxlength="160" value="Existencias de un taller textil"></label>
    <label>Ramo<select name="ramo">${Object.keys(familias).map((r) => opcion(r, "")).join("")}</select></label>
    <dl class="readout"><dt>Familia</dt><dd id="familia">Patrimoniales</dd></dl>
    <label>Subtipo opcional<input name="subtipo" maxlength="60" placeholder="Sin subtipo"></label>
    <label>Suma asegurada<input type="number" name="suma" min="0.01" step="0.01" required value="180000"></label>
    <label>Moneda<select name="moneda"><option>USD</option><option>CLP</option><option>EUR</option><option>UF</option></select></label>
    </div>${problema()}<div class="actions"><button class="btn primary" type="submit">Crear reserva</button>${enlace("inicio","Volver a Inicio","text")}</div></form>`;
}

function tablaDocumentos(c, editar) {
  if (!c.documentos.length) return '<p class="empty">Esta reserva todavía no tiene documentos.</p>';
  return `<ul class="plain">${c.documentos.map((d, i) => `<li class="record"><div><strong>${h(d.nombre)}</strong><small>${h(ambito(d))} · Versión ${h(d.version)}</small></div>${editar ? `<label class="check"><input type="checkbox" data-doc="${i}"${marcado(d.adjuntar)}>Adjuntar</label>` : badge(d.adjuntar ? "Para adjuntar" : "Solo consulta")}</li>`).join("")}</ul>`;
}

export function detalle(c) {
  const [texto, siguiente] = estados[estado(c)];
  const acceso = preparable(c) ? enlace("aseguradoras", "Elegir aseguradoras y destinatarios", "primary") : "";
  const revisar = c.relaciones.length ? enlace("vista-previa", "Ver comunicación guardada", acceso ? "secondary" : "primary") : "";
  const filas = c.relaciones.map((f) => {
    const d = destinatarios(f);
    return `<details class="row-detail"><summary>Ver contactos de ${h(compania(f.id).nombre)}</summary><dl class="mail-headers">${info("Para", d.para.join(", "))}${info("CC", d.cc.join(", ") || "Sin copias")}</dl></details>`;
  }).join("");
  return `<div class="view-head">${titulo("Detalle de la reserva", c.cliente)}${badge(texto)}</div>
    <div class="two-col"><section class="panel"><h2>Datos de la reserva</h2><dl class="facts">
    ${info("Código",c.codigo)}${info("Cliente",c.cliente)}${info("Operación",c.operacion)}${info("Ramo", c.ramo)}
    ${info("Familia",familias[c.ramo])}${info("Subtipo",c.subtipo || "Sin subtipo")}${info("Suma asegurada",c.moneda+" "+numero(c.suma))}${info("Responsable",c.responsable)}
    </dl><p class="hint">${h(c.riesgo)}</p></section>
    <section class="panel next"><h2>Próximo paso</h2><p>${h(siguiente)}.</p><div class="stack">${acceso}${revisar}${enlace("seguimiento","Ver envíos y respuestas","text")}${editable(c) ? enlace("cierre","Cerrar reserva","text") : ""}</div>
    ${c.cierre ? `<p class="notice">${h(c.cierre.resultado)} · ${h(fecha(c.cierre.fecha))}</p>` : ""}</section></div>
    <div class="two-col compact"><section class="panel"><h2>Aseguradoras y contactos</h2>${filas || '<p class="empty">Todavía no hay compañías guardadas.</p>'}</section>
    <section class="panel"><h2>Documentos</h2><details class="row-detail"><summary>Consultar documentos</summary>${tablaDocumentos(c,false)}</details></section></div>
    <details class="context"><summary>Ver historial de la reserva</summary>${historial(c)}</details>`;
}

export function aseguradoras(c, seleccion) {
  return `${titulo("Aseguradoras y destinatarios", "Elegí las aseguradoras del catálogo para este ramo. En el siguiente paso podés asignar los destinatarios de cada una.")}<form id="aseguradoras" class="panel narrow" novalidate>
    <h2>Aseguradoras disponibles</h2><p class="hint">${h(c.ramo)}</p><div class="checks">${opciones(c).map((a) => `<label class="pick"><input name="empresa" type="checkbox" value="${a.id}"${marcado(a.id in seleccion)}><span>${h(a.nombre)}</span></label>`).join("")}</div>
    ${problema()}<div class="actions"><button class="btn primary" type="submit">Revisar destinatarios</button>${enlace("demo","Volver al detalle","text")}</div></form>`;
}

export function contactos(c, seleccion) {
  const bloques = opciones(c).filter((a) => a.id in seleccion).map((a) => `<fieldset class="contact-box"><legend>${h(a.nombre)}</legend>${a.contactos.map((contacto, i) => `<label class="contact"><span><strong>${h(contacto.nombre)}</strong><small>${h(contacto.email)}</small></span><select aria-label="Rol de ${h(contacto.nombre)} en ${h(a.nombre)}" data-rol="${a.id}" data-indice="${i}">${["Para","CC","NoIncluir"].map((rol) => opcion(rol,seleccion[a.id][i],rol === "NoIncluir" ? "No incluir" : rol)).join("")}</select></label>`).join("")}</fieldset>`);
  return `${titulo("Destinatarios por aseguradora", "Asigná al menos un Para por compañía. Guardar confirma la selección para la vista previa.")}<form id="destinatarios" class="panel" novalidate>
    <div class="contact-grid">${bloques.join("")}</div>${problema()}<div class="actions"><button type="submit" class="btn primary">Guardar y revisar comunicación</button>${enlace("aseguradoras","Volver a aseguradoras","text")}</div></form>`;
}

function correo(c,f,guardado) {
  const mail = guardado ? f.borrador : prepararCorreo(c,f);
  if (!mail) return "";
  return `<article class="mail"><h3>${h(compania(f.id).nombre)}</h3><dl class="mail-headers">${info("Para",mail.para.join(", "))}${info("CC",mail.cc.join(", ") || "Sin copias")}${info("Asunto",mail.asunto)}</dl>
    <details class="row-detail"><summary>${guardado ? "Abrir texto del borrador" : "Revisar texto y documentos"}</summary><p class="body-mail">${h(mail.cuerpo)}</p></details>
    ${guardado ? `<button type="button" class="link-btn" data-copiar="${f.id}">Copiar borrador de ${h(compania(f.id).nombre)}</button>` : ""}</article>`;
}

export function previsualizar(c) {
  const editar = preparable(c);
  return `${titulo("Vista previa y documentos", "Cada aseguradora recibe la documentación general marcada para adjuntar y la que le corresponde a su compañía.")}<section class="panel"><h2>Archivos y alcance</h2>
    ${tablaDocumentos(c,editar)}
    ${editar ? `<details class="row-detail"><summary>Agregar documento de ejemplo</summary><form id="documento" class="doc-form">
    <label>Documento<select name="nombre"><option>Ficha de la solicitud.pdf</option><option>Detalle complementario.pdf</option></select></label>
    <label>Alcance<select name="ambito">${opcion("","","Toda la reserva")}${c.relaciones.map((f) => opcion(f.id,"",compania(f.id).nombre)).join("")}</select></label>
    <button class="btn secondary" type="submit">Agregar al expediente</button><p class="hint">Se agrega una ficha ficticia con su versión.</p></form></details>` : ""}
    </section><section class="panel"><h2>Vista previa por aseguradora</h2><div id="comunicaciones" class="mail-grid">${comunicaciones(c)}</div></section>
    <div class="actions">${c.relaciones.length ? enlace("borradores", editar ? "Continuar a revisión final" : "Consultar borradores guardados", "primary") : ""}${enlace("demo","Volver al detalle","text")}</div>`;
}

export const comunicaciones = (c) => c.relaciones.map((f) => correo(c,f,Boolean(f.borrador))).join("") || '<p class="empty">Guardá la selección de aseguradoras y contactos para ver la comunicación.</p>';

export function borradores(c, generado) {
  const preparados = c.relaciones.filter((f) => f.borrador);
  const crear = preparable(c) && c.relaciones.length;
  return `${titulo("Revisar y crear borradores", "Revisá destinatarios, contenido y documentos. En la aplicación los borradores quedan en Outlook para revisión y envío manual.")}<section class="panel">
    <h2>${preparados.length ? "Resultado por aseguradora" : "Revisión final"}</h2>${generado ? '<p class="notice" role="status">Borrador generado. No se envió ningún correo.</p>' : ""}
    <div class="mail-grid">${comunicaciones(c)}</div>
    ${crear ? `<form id="generar" novalidate><label class="check confirm"><input type="checkbox" name="revision">Revisé los destinatarios, el contenido y los documentos.</label>${problema()}
    <button type="submit" class="btn primary">Crear borradores de ejemplo</button></form>` : ""}
    ${preparados.length ? `<p class="hint">${preparados.length === 1 ? "1 borrador de ejemplo guardado" : preparados.length + " borradores de ejemplo guardados"} en esta página.</p>` : ""}
    <p id="copia" role="status" class="hint"></p></section><div class="actions">${enlace("seguimiento","Ir a envíos y respuestas",preparados.length ? "primary" : "secondary")}${enlace("vista-previa","Volver a documentos","text")}</div>`;
}

const historial = (c) => `<ol class="events">${[...c.historial].reverse().map((e) => `<li><time datetime="${h(e.fecha)}">${h(fecha(e.fecha))}</time><span>${h(e.texto)}</span></li>`).join("")}</ol>`;

function filaSeguimiento(c, f) {
  const nombre = compania(f.id).nombre;
  const envio = f.envio ? "Envío confirmado" : (f.borrador ? "Borrador generado" : "Envío pendiente");
  const boton = editable(c) && permiteSeguimiento(c, f)
    ? '<button type="button" class="btn secondary" data-recordar="' + f.id + '">Crear borrador de seguimiento</button>' : "";
  const previo = f.seguimiento
    ? '<details class="row-detail"><summary>Revisar borrador de seguimiento</summary><dl class="mail-headers">'
      + info("Para", f.seguimiento.para.join(", ")) + info("CC", f.seguimiento.cc.join(", ") || "Sin copias") + info("Asunto", f.seguimiento.asunto)
      + '</dl><p class="body-mail">' + h(f.seguimiento.cuerpo) + '</p></details>' : "";
  return '<li class="follow-row"><div class="record"><div><strong>' + h(nombre) + '</strong><small>' + envio + ' · ' + h(f.respuesta || "Sin respuesta confirmada") + '</small>'
    + (f.prima != null ? '<small>Prima: ' + h(f.moneda) + ' ' + h(numero(f.prima)) + '</small>' : "")
    + (f.condiciones ? '<small>' + h(f.condiciones) + '</small>' : "")
    + (vencida(f) && !c.cierre ? '<small>Seguimiento vencido · ' + h(fecha(f.vence)) + '</small>' : "") + '</div>' + boton + '</div>' + previo + '</li>';
}

function candidato(m) {
  const etiqueta = m.tipo === "Envío" ? "Envío detectado" : "Respuesta detectada";
  return `<article class="candidate"><div class="panel-head"><h3>${h(compania(m.empresa).nombre)}</h3>${badge(etiqueta)}</div>
    <strong>${h(m.asunto)}</strong><small>${h(fecha(m.fecha))}</small>${m.texto ? `<p>${h(m.texto)}</p>` : ""}
    ${m.tipo === "Respuesta" && !m.preparada ? `<div class="actions"><button class="btn secondary" type="button" data-preparar="${m.id}">Preparar respuesta recibida</button></div>` : `<form data-candidato="${m.id}" novalidate>${m.tipo === "Respuesta" ? `<label>Resultado recibido<select name="respuesta">${opcion("","","Elegí una respuesta")}${respuestas.map((r) => opcion(r,"")).join("")}</select></label>
    <div class="form-grid quote"><label>Prima opcional<input name="prima" type="number" min="0" step="any"></label><label>Moneda de prima<select name="moneda"><option>USD</option><option>CLP</option><option>EUR</option><option>UF</option></select></label></div>
    <label>Condiciones opcionales<input name="condiciones" maxlength="150" autocomplete="off"></label>` : ""}
    <p class="error" role="alert"></p><button class="btn secondary" type="submit">${m.tipo === "Envío" ? "Confirmar envío detectado" : "Confirmar respuesta recibida"}</button></form>`}
    <details class="row-detail"><summary>Revisar rechazo</summary><form data-rechazar="${m.id}"><label>Motivo del rechazo<select name="motivo" required>${opcion("","","Elegí un motivo")}<option>Corresponde a otra gestión</option><option>Mensaje ajeno a esta reserva</option></select></label><button class="link-btn" type="submit">Confirmar rechazo con motivo</button></form></details></article>`;
}

export function seguimiento(c, buscado) {
  const pendientes = c.mensajes.filter((m) => m.detectado && !m.revision);
  const sinCorreos = buscado ? "No hay correos pendientes de confirmar para esta reserva." : "La búsqueda muestra los posibles envíos y respuestas de esta reserva.";
  return `${titulo("Seguimiento", "La aplicación busca en Outlook posibles envíos y respuestas. La persona revisa cada coincidencia y confirma a qué aseguradora corresponde.")}<section class="panel"><div class="panel-head"><h2>Candidatos detectados</h2>${editable(c) ? boton("buscar-mensajes","Buscar envíos y respuestas (7 días)") : ""}</div>
    <p class="hint">La búsqueda de la demo usa mensajes de ejemplo ya existentes.</p>
    ${pendientes.length && editable(c) ? `<div class="mail-grid">${pendientes.map(candidato).join("")}</div>` : `<p class="empty">${c.cierre ? "La reserva está cerrada." : sinCorreos}</p>`}
    ${!c.mensajes.length && editable(c) && c.codigo !== "DEMO-102" ? boton("ejemplo-seguimiento","Abrir DEMO-102 con correos de ejemplo","text") : ""}</section>
    <section class="panel"><h2>Estado de las aseguradoras</h2><ul class="plain">${c.relaciones.map((f) => filaSeguimiento(c,f)).join("") || '<li class="empty">Sin aseguradoras guardadas.</li>'}</ul></section>
    <details class="context"><summary>Ver estado e historial</summary>${historial(c)}</details>
    <div class="actions">${editable(c) ? enlace("cierre","Cerrar reserva","primary") : ""}${enlace("cartera","Ver el panel de cartera")}${enlace("demo","Volver al detalle","text")}</div>`;
}

export function cierre(c) {
  if (c.cierre) return `${titulo("Reserva cerrada", c.cliente)}<section class="panel narrow"><h2>Resultado registrado</h2><dl class="facts">${info("Código",c.codigo)}${info("Resultado final",c.cierre.resultado)}${info("Fecha de cierre",fecha(c.cierre.fecha))}</dl>${historial(c)}</section>
    <div class="actions">${enlace("cartera","Ver el resultado en cartera","primary")}${enlace("inicio","Volver a mis reservas")}${enlace("demo","Consultar detalle","text")}</div>`;
  return `${titulo("Cerrar reserva", "El cierre registra el resultado y la fecha de esta reserva.")}<form id="cerrar" class="panel narrow" novalidate>
    <h2>Resultado de la reserva</h2><div class="form-grid"><label>Resultado final<select name="resultado" required>${opcion("","","Seleccioná resultado")}${resultados.map((r) => opcion(r,"")).join("")}</select></label>
    <label>Fecha y hora de cierre (UTC)<input name="fecha" required value="${new Date().toISOString()}"></label></div>
    <label class="check confirm"><input type="checkbox" name="confirmar">Confirmo el cierre de ${h(c.codigo)}.</label>${problema()}
    <div class="actions"><button class="btn primary" type="submit">Confirmar cierre</button>${enlace("demo","Cancelar cierre","text")}</div></form>`;
}
