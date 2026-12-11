// Todos los expedientes, documentos, correos y contactos de esta demo son ficticios.
export const titular = "Operadora de ejemplo";
export const familias = { "Incendio industrial": "Patrimoniales", "Transporte de carga": "Transporte de carga" };
export const resultados = ["Ganado", "Perdido", "Cancelado"];
export const respuestas = ["Acuse de recibo", "Solicita antecedentes", "En proceso de cotización", "Cotización recibida", "Declina", "No cotiza"];
export const estados = {
  Borrador: ["Borrador de reserva", "Revisar datos, compañías y contactos"],
  Preparando: ["Preparación en curso", "Revisar vista previa y documentos"],
  BorradoresGenerados: ["Borradores Outlook preparados", "Revisar los borradores y confirmar las detecciones"],
  ParcialmenteEnviada: ["Envío confirmado para algunas compañías", "Revisar compañías pendientes y detecciones"],
  Enviada: ["Envíos confirmados", "Revisar respuestas y seguimientos"],
  EnSeguimiento: ["Seguimiento en curso", "Revisar respuestas y seguimientos"],
  Cerrada: ["Reserva cerrada", "Consultar resultado e historial"],
};

export const catalogo = [
  { id: "niebla", nombre: "Niebla de Cobre Seguros", ramos: ["Incendio industrial"], contactos: [
    { nombre: "Elena Linar", email: "elena.niebla@example.com" },
    { nombre: "Mesa de reservas", email: "mesa.niebla@example.com" },
    { nombre: "Mesa de respaldo", email: "mesa.niebla@example.com" },
  ] },
  { id: "luma", nombre: "Meridiano de Luma", ramos: ["Incendio industrial", "Transporte de carga"], contactos: [
    { nombre: "Darío Senda", email: "dario.luma@example.com" },
    { nombre: "Equipo de suscripción", email: "equipo.luma@example.com" },
  ] },
  { id: "caleta", nombre: "Caleta Índigo Seguros", ramos: ["Transporte de carga"], contactos: [
    { nombre: "Inés Orla", email: "ines.caleta@example.com" },
    { nombre: "Equipo de carga", email: "carga.caleta@example.com" },
  ] },
];

export const compania = (id) => catalogo.find((item) => item.id === id);
export const opciones = (caso) => catalogo.filter((item) => item.ramos.includes(caso.ramo));

export function nuevoExpediente(codigo, datos, creado = new Date().toISOString()) {
  return {
    codigo, ...datos, creado, responsable: titular, relaciones: [], documentos: [], mensajes: [],
    cierre: null, historial: [{ fecha: creado, texto: "Reserva creada" }],
  };
}

export function relacion(id, roles) {
  return { id, roles: [...roles], borrador: null, envio: false, fechaEnvio: "", respuesta: "", primeraRespuesta: "", vence: "", seguimiento: null };
}

export function estado(caso) {
  const filas = caso.relaciones;
  if (caso.cierre) return "Cerrada";
  if (filas.some((fila) => fila.respuesta)) return "EnSeguimiento";
  if (filas.length && filas.every((fila) => fila.envio)) return "Enviada";
  if (filas.some((fila) => fila.envio)) return "ParcialmenteEnviada";
  if (filas.some((fila) => fila.borrador)) return "BorradoresGenerados";
  return filas.length ? "Preparando" : "Borrador";
}

export function destinatarios(fila) {
  const contactos = compania(fila.id).contactos;
  const correos = (rol) => [...new Set(contactos.filter((c, i) => fila.roles[i] === rol).map((c) => c.email))];
  const para = correos("Para");
  return { para, cc: correos("CC").filter((email) => !para.includes(email)) };
}

export function prepararCorreo(caso, fila) {
  const aseguradora = compania(fila.id).nombre;
  const docs = caso.documentos.filter((doc) => doc.adjuntar && (!doc.ambito || doc.ambito === fila.id))
    .map((doc) => doc.nombre + " · v" + doc.version);
  const asunto = `Solicitud de reserva · ${caso.codigo} · ${caso.cliente}`;
  const cuerpo = [
    "Equipo de " + aseguradora + ",",
    `Solicitamos la reserva de mercado para ${caso.cliente}, correspondiente al ramo ${caso.ramo}.`,
    `Referencia: ${caso.codigo}\nDatos del riesgo: ${caso.riesgo}\nSuma asegurada: ${caso.moneda} ${numero(caso.suma)}`,
    docs.length ? "Antecedentes para esta compañía:\n" + docs.map((doc) => "• " + doc).join("\n") : "Sin documentos seleccionados.",
    "Gracias,\nEquipo de colocación (ejemplo)",
  ].join("\n\n");
  return { ...destinatarios(fila), asunto, cuerpo, docs };
}

export function vencida(fila, ahora = Date.now()) {
  return Boolean(fila.vence) && Date.parse(fila.vence) <= ahora;
}
export function permiteSeguimiento(c, fila, ahora = Date.now()) {
  return !c.cierre && fila.envio && vencida(fila, ahora) && !fila.seguimiento
    && !["Cotización recibida", "Declina", "No cotiza"].includes(fila.respuesta);
}
export function numero(value) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(value);
}

export function anotar(caso, texto) {
  caso.historial.push({ fecha: new Date().toISOString(), texto });
}

const antes = (horas) => new Date(Date.now() - horas * 3600000).toISOString();

function ejemploEnviado(caso, id, haceHoras, demora, tipo, vence = "") {
  const fila = relacion(id, compania(id).contactos.map((_, indice) => indice === 0 ? "Para" : "NoIncluir"));
  fila.borrador = prepararCorreo(caso, fila);
  fila.envio = true;
  fila.fechaEnvio = antes(haceHoras);
  fila.vence = vence;
  caso.historial.push({ fecha: fila.fechaEnvio, texto: "Envío confirmado · " + compania(id).nombre });
  if (demora !== null) {
    fila.primeraRespuesta = antes(haceHoras - demora);
    fila.respuesta = tipo;
    caso.historial.push({ fecha: fila.primeraRespuesta, texto: "Respuesta confirmada · " + tipo + " · " + compania(id).nombre });
  }
  caso.relaciones.push(fila);
}

export function ejemplos() {
  const uno = nuevoExpediente("DEMO-101", { cliente: "Talleres Nube de Tiza", riesgo: "Taller de fabricación de envases", ramo: "Incendio industrial", subtipo: "", operacion: "Renovación", suma: 240000, moneda: "USD" }, antes(48));
  uno.relaciones = [relacion("niebla", ["Para", "CC", "NoIncluir"]), relacion("luma", ["Para", "NoIncluir"])];
  uno.documentos = [
    { nombre: "Solicitud de renovación.pdf", ambito: "", version: 1, adjuntar: true },
    { nombre: "Anexo para Niebla.pdf", ambito: "niebla", version: 2, adjuntar: true },
    { nombre: "Inventario para Meridiano.pdf", ambito: "luma", version: 1, adjuntar: false },
  ];
  uno.historial.push({ fecha: antes(25), texto: "Aseguradoras y destinatarios guardados" });

  const dos = nuevoExpediente("DEMO-102", { cliente: "Fletes Luna de Papel", riesgo: "Traslado de maquinaria embalada", ramo: "Transporte de carga", subtipo: "", operacion: "Nuevo negocio", suma: 86000, moneda: "USD" }, antes(138));
  dos.relaciones = [relacion("caleta", ["Para", "CC"]), relacion("luma", ["Para", "NoIncluir"])];
  dos.documentos = [{ nombre: "Detalle de carga.pdf", ambito: "", version: 1, adjuntar: true }];
  dos.relaciones.forEach((fila) => { fila.borrador = prepararCorreo(dos, fila); });
  dos.relaciones[0].envio = true;
  dos.relaciones[0].fechaEnvio = antes(120);
  dos.relaciones[0].vence = antes(6);
  dos.historial.push({ fecha: antes(123), texto: "Borradores preparados para ambas aseguradoras" }, { fecha: antes(120), texto: "Envío confirmado · Caleta Índigo Seguros" });
  dos.mensajes = [
    { id: "salida", tipo: "Envío", empresa: "luma", asunto: "Solicitud de reserva · DEMO-102 · Fletes Luna de Papel", fecha: antes(30), revision: "", detectado: false },
    { id: "entrada", tipo: "Respuesta", empresa: "caleta", asunto: "Re: Solicitud de reserva · DEMO-102", fecha: antes(5), texto: "Recibimos los antecedentes de la reserva. Todavía no emitimos una cotización.", revision: "", detectado: false },
  ];

  const tres = nuevoExpediente("DEMO-103", { cliente: "Envases Veta Clara", riesgo: "Existencias en depósito", ramo: "Incendio industrial", subtipo: "", operacion: "Renovación", suma: 130000, moneda: "USD" }, antes(200));
  tres.responsable = "Segundo operador de ejemplo";
  ejemploEnviado(tres, "niebla", 182, 16, "Declina");
  ejemploEnviado(tres, "luma", 181, 40, "No cotiza");
  tres.cierre = { resultado: "Perdido", fecha: antes(32) };
  tres.historial.push({ fecha: tres.cierre.fecha, texto: "Reserva cerrada · Perdido" });

  const cuatro = nuevoExpediente("DEMO-104", { cliente: "Imprenta Faro de Arcilla", riesgo: "Equipos de impresión", ramo: "Incendio industrial", subtipo: "", operacion: "Nuevo negocio", suma: 175000, moneda: "USD" }, antes(480));
  ejemploEnviado(cuatro, "niebla", 150, 12, "Solicita antecedentes", antes(18));
  ejemploEnviado(cuatro, "luma", 149, 48, "Cotización recibida");

  const cinco = nuevoExpediente("DEMO-105", { cliente: "Transportes Río de Lino", riesgo: "Carga en tránsito", ramo: "Transporte de carga", subtipo: "", operacion: "Renovación", suma: 95000, moneda: "USD" }, antes(1080));
  cinco.responsable = tres.responsable;
  ejemploEnviado(cinco, "caleta", 1000, 24, "Cotización recibida");
  cinco.cierre = { resultado: "Ganado", fecha: antes(800) };
  cinco.historial.push({ fecha: cinco.cierre.fecha, texto: "Reserva cerrada · Ganado" });

  const seis = nuevoExpediente("DEMO-106", { cliente: "Depósitos Duna de Tinta", riesgo: "Mercadería en almacén", ramo: "Incendio industrial", subtipo: "", operacion: "Renovación", suma: 210000, moneda: "USD" }, antes(132));
  seis.responsable = tres.responsable;
  ejemploEnviado(seis, "luma", 90, null, "", antes(12));
  const casos = [uno, dos, tres, cuatro, cinco, seis];
  for (const caso of casos) caso.historial.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return casos;
}
