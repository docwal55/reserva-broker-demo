"use strict";

const reservations = [
  {
    id: "DEMO-101",
    title: "Incendio industrial",
    line: "Incendio",
    status: "En análisis",
    context: "un depósito industrial de envases",
    companies: [
      { name: "Niebla de Cobre Seguros", email: "reservas.niebla@example.com" },
      { name: "Meridiano de Luma", email: "mercado.meridiano@example.com" },
    ],
    files: ["Informe de inspección", "Resumen de exposición", "Plano de sectores"],
  },
  {
    id: "DEMO-102",
    title: "Transporte de carga",
    line: "Transporte",
    status: "Pendiente",
    context: "un traslado terrestre de equipamiento",
    companies: [
      { name: "Caleta Índigo Seguros", email: "reservas.caleta@example.com" },
      { name: "Nacaral Coberturas", email: "transporte.nacaral@example.com" },
    ],
    files: ["Itinerario del traslado", "Inventario de carga", "Medidas de custodia"],
  },
  {
    id: "DEMO-103",
    title: "Obra civil",
    line: "Construcción",
    status: "En revisión",
    context: "la ampliación de una nave logística",
    companies: [
      { name: "Junco Ámbar Seguros", email: "obra.junco@example.com" },
      { name: "Pórtico Veta Aseguradora", email: "reservas.portico@example.com" },
    ],
    files: ["Memoria descriptiva", "Cronograma de obra", "Plano de implantación"],
  },
];

const search = document.querySelector("#buscar");
const line = document.querySelector("#ramo");
const status = document.querySelector("#estado");
const list = document.querySelector("#reservas");
const resultNotice = document.querySelector("#resultados-aviso");
const emptyList = document.querySelector("#sin-resultados");
const clearFilters = document.querySelector("#limpiar-filtros");
const emptyDetail = document.querySelector("#elegir-reserva");
const form = document.querySelector("#expediente");
const title = document.querySelector("#reserva-titulo");
const code = document.querySelector("#reserva-codigo");
const company = document.querySelector("#compania");
const companyError = document.querySelector("#compania-error");
const attachments = document.querySelector("#antecedentes");
const reset = document.querySelector("#reiniciar");
const draftPanel = document.querySelector("#borrador");
const draftStatus = document.querySelector("#borrador-aviso");
const draftTo = document.querySelector("#borrador-para");
const draftSubject = document.querySelector("#borrador-asunto");
const draftBody = document.querySelector("#borrador-cuerpo");
const copy = document.querySelector("#copiar");
const copyStatus = document.querySelector("#copiar-aviso");

let selected = reservations[0];
let draft = null;

const rows = reservations.map((reservation) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "case-button";

  const name = document.createElement("span");
  name.className = "case-name";
  name.textContent = reservation.title;

  const meta = document.createElement("span");
  meta.className = "case-meta";
  meta.textContent = reservation.id + " · " + reservation.status;

  button.append(name, meta);
  item.append(button);
  list.append(item);

  button.addEventListener("click", () => {
    if (selected !== reservation) {
      selectReservation(reservation);
      renderResults();
    }
    if (window.matchMedia("(max-width: 50rem)").matches) {
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: "start" });
    }
  });
  return { reservation, item, button };
});

function searchKey(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function renderResults() {
  const query = searchKey(search.value);
  let count = 0;
  let selectedVisible = false;
  for (const { reservation, item, button } of rows) {
    const matches = searchKey(reservation.title + " " + reservation.id).includes(query)
      && (!line.value || reservation.line === line.value)
      && (!status.value || reservation.status === status.value);
    item.hidden = !matches;
    button.setAttribute("aria-pressed", String(matches && reservation === selected));
    if (matches) {
      count += 1;
      selectedVisible ||= reservation === selected;
    }
  }
  list.hidden = count === 0;
  emptyList.hidden = count !== 0;
  form.hidden = !selectedVisible;
  emptyDetail.hidden = count === 0 || selectedVisible;
  resultNotice.textContent = count === 1 ? "1 reserva encontrada." : count + " reservas encontradas.";
}

function clearCompanyError() {
  company.removeAttribute("aria-invalid");
  companyError.textContent = "";
}

function clearDraft(message = "") {
  draft = null;
  draftPanel.hidden = true;
  draftStatus.textContent = message;
  copyStatus.textContent = "";
}

function selectReservation(reservation) {
  selected = reservation;
  title.textContent = reservation.title;
  code.textContent = reservation.id + " · " + reservation.status;

  const placeholder = new Option("Elegí una compañía", "");
  company.replaceChildren(placeholder, ...reservation.companies.map(({ name, email }) => new Option(name, email)));

  const fileControls = reservation.files.map((name) => {
    const label = document.createElement("label");
    label.className = "attachment";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = name;
    label.append(check, document.createTextNode(name));
    return label;
  });
  attachments.replaceChildren(...fileControls);
  clearCompanyError();
  clearDraft();
}

function resetFilters() {
  search.value = "";
  line.value = "";
  status.value = "";
}

search.addEventListener("input", renderResults);
line.addEventListener("change", renderResults);
status.addEventListener("change", renderResults);
clearFilters.addEventListener("click", () => {
  resetFilters();
  renderResults();
  search.focus();
});

company.addEventListener("change", clearCompanyError);
form.addEventListener("change", () => {
  if (draft) {
    clearDraft("La selección cambió. Volvé a generar el borrador.");
  }
});

reset.addEventListener("click", () => {
  resetFilters();
  selectReservation(reservations[0]);
  renderResults();
  title.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const recipient = selected.companies.find(({ email }) => email === company.value);
  if (!recipient) {
    company.setAttribute("aria-invalid", "true");
    companyError.textContent = "Elegí una compañía para generar el borrador.";
    company.focus();
    return;
  }

  const files = Array.from(attachments.querySelectorAll("input:checked"), (input) => input.value);
  const evidence = files.length
    ? "Antecedentes seleccionados para revisión:\n" + files.map((file) => "• " + file).join("\n")
    : "El expediente todavía no tiene antecedentes seleccionados.";
  const subject = "Reserva de mercado · " + selected.title + " (" + selected.id + ")";
  const body = [
    "Equipo de " + recipient.name + ",",
    "Les consulto por la reserva de mercado para " + selected.context + ". La referencia del expediente es " + selected.id + ".",
    evidence,
    "Gracias,\nEquipo de intermediación (demo)",
  ].join("\n\n");

  draft = "Para: " + recipient.email + "\nAsunto: " + subject + "\n\n" + body;
  draftTo.textContent = recipient.email;
  draftSubject.textContent = subject;
  draftBody.textContent = body;
  draftPanel.hidden = false;
  copyStatus.textContent = "";
  draftStatus.textContent = "Borrador generado. No se envió ningún correo.";
});

copy.addEventListener("click", async () => {
  const text = draft;
  if (!text) {
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (draft === text) {
      copyStatus.textContent = "Borrador copiado.";
    }
  } catch {
    if (draft === text) {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector("#borrador-texto"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "Borrador seleccionado. Podés copiarlo con el teclado o desde el menú del dispositivo.";
    }
  }
});

selectReservation(selected);
renderResults();
document.querySelector("#demo-panel").hidden = false;
