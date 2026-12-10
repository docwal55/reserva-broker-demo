"use strict";

const examples = [
  {
    id: "DEMO-101",
    title: "Renovación anual",
    line: "Incendio",
    subjectMatter: "Incendio industrial",
    context: "un depósito industrial de envases",
    companies: [
      { name: "Niebla de Cobre Seguros", email: "reservas.niebla@example.com" },
      { name: "Meridiano de Luma", email: "mercado.meridiano@example.com" },
    ],
    files: ["Informe de inspección", "Resumen de exposición", "Plano de sectores"],
  },
  {
    id: "DEMO-102",
    title: "Nueva colocación",
    line: "Transporte",
    subjectMatter: "Transporte de carga",
    context: "un traslado terrestre de equipamiento",
    companies: [
      { name: "Caleta Índigo Seguros", email: "reservas.caleta@example.com", initialFiles: ["Itinerario del traslado"] },
      { name: "Nacaral Coberturas", email: "transporte.nacaral@example.com" },
    ],
    files: ["Itinerario del traslado", "Inventario de carga", "Medidas de custodia"],
  },
  {
    id: "DEMO-103",
    title: "Ampliación de cobertura",
    line: "Construcción",
    subjectMatter: "Obra civil",
    context: "la ampliación de una nave logística",
    companies: [
      { name: "Junco Ámbar Seguros", email: "obra.junco@example.com", initialFiles: ["Memoria descriptiva", "Cronograma de obra"], prepared: true },
      { name: "Pórtico Veta Aseguradora", email: "reservas.portico@example.com", initialFiles: ["Memoria descriptiva"], prepared: true },
    ],
    files: ["Memoria descriptiva", "Cronograma de obra", "Plano de implantación"],
  },
];

const get = (id) => document.getElementById(id);
const search = get("buscar");
const line = get("ramo");
const statusFilter = get("estado");
const filters = get("filtros");
const filterButton = filters.querySelector("summary");
const companySelect = get("compania");
const attachments = get("antecedentes");
const draftBody = get("borrador-cuerpo");
const draftNotice = get("borrador-aviso");
const copyNotice = get("copiar-aviso");
const reuse = get("reutilizar");
let reservations;
let selected;

function makeNode(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function subjectFor(reservation, company) {
  const subject = reservation.title + " · " + reservation.id;
  return company ? subject + " · " + company.name : subject;
}

function makeDraft(reservation, company) {
  const evidence = company.files.length
    ? "Antecedentes seleccionados para revisión:\n" + company.files.map((file) => "• " + file).join("\n")
    : "No se incluyeron antecedentes en esta consulta.";
  const body = [
    "Equipo de " + company.name + ",",
    "Les consulto por la reserva de mercado para " + reservation.context + ". La referencia del expediente es " + reservation.id + ".",
    evidence,
    "Gracias,\nEquipo de intermediación (demo)",
  ].join("\n\n");
  return { to: company.email, subject: subjectFor(reservation, company), body };
}

function startVisit() {
  reservations = examples.map((example) => {
    const companies = example.companies.map((item) => {
      const company = { name: item.name, email: item.email, files: [...(item.initialFiles || [])], started: Boolean(item.initialFiles), draft: null };
      if (item.prepared) company.draft = makeDraft(example, company);
      return company;
    });
    return { ...example, companies, activeEmail: "" };
  });
  selected = reservations[0];
}

function activeCompany() {
  return selected.companies.find((company) => company.email === selected.activeEmail);
}

function readyCount(reservation) {
  return reservation.companies.filter((company) => company.draft).length;
}

function reservationStatus(reservation) {
  if (readyCount(reservation) === reservation.companies.length) return "Para revisar";
  return reservation.companies.some((company) => company.started) ? "En preparación" : "Pendiente";
}

function companyStatus(company) {
  if (company.draft) return "Para revisar";
  return company.started ? "En preparación" : "Pendiente";
}

function statusMark(status) {
  const mark = makeNode("span", "status-mark", status);
  if (status === "Para revisar") mark.classList.add("ready");
  if (status === "En preparación") mark.classList.add("started");
  return mark;
}

function searchKey(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function openReservation(reservation) {
  selected = reservation;
  renderEditor();
  filters.open = false;
  get("reserva-titulo").focus();
  get("demo").scrollIntoView({ block: "start" });
}

function renderInbox() {
  const filterCount = [line.value, statusFilter.value].filter(Boolean).length;
  filterButton.textContent = filterCount ? "Filtros (" + filterCount + ")" : "Filtros";
  const query = searchKey(search.value);
  const matches = reservations.filter((reservation) => {
    const terms = [reservation.title, reservation.subjectMatter, reservation.id, reservation.line].join(" ");
    return searchKey(terms).includes(query)
      && (!line.value || reservation.line === line.value)
      && (!statusFilter.value || reservationStatus(reservation) === statusFilter.value);
  });
  const rows = matches.map((reservation) => {
    const item = makeNode("li");
    const button = makeNode("button", "case-button");
    button.type = "button";
    button.setAttribute("aria-pressed", String(reservation === selected));
    button.setAttribute("aria-label", "Abrir " + reservation.id + ", " + reservation.title + ", " + reservationStatus(reservation) + ", " + readyCount(reservation) + " de " + reservation.companies.length + " borradores listos");
    const info = makeNode("span", "case-info");
    info.append(makeNode("span", "ref", reservation.id), makeNode("strong", "case-name", reservation.title), statusMark(reservationStatus(reservation)));
    const count = makeNode("span", "fraction", readyCount(reservation) + "/" + reservation.companies.length);
    const arrow = makeNode("span", "row-arrow", "→");
    arrow.setAttribute("aria-hidden", "true");
    button.append(info, count, arrow);
    button.addEventListener("click", () => openReservation(reservation));
    item.append(button);
    return item;
  });
  get("reservas").replaceChildren(...rows);
  get("sin-resultados").hidden = rows.length > 0;
  get("resultados-aviso").textContent = rows.length === reservations.length
    ? rows.length + " expedientes"
    : rows.length + " de " + reservations.length + " expedientes";
}

function clearFilters() {
  search.value = line.value = statusFilter.value = "";
  filters.open = false;
  renderInbox();
  search.focus();
}

function renderMail(company, notice) {
  const draft = company?.draft;
  get("borrador-para").textContent = company?.email || "Se completa al elegir la compañía";
  get("borrador-asunto").textContent = subjectFor(selected, company);
  draftBody.hidden = !draft;
  draftBody.textContent = draft?.body || "";
  get("borrador-vacio").hidden = Boolean(draft);
  get("copiar").hidden = !draft;
  draftNotice.textContent = notice;
  copyNotice.textContent = "";
}

function reuseSource(company) {
  if (!company || company.files.length || company.draft) return undefined;
  return selected.companies.find((other) => other !== company && other.draft && other.files.length);
}

function fileCount(count) {
  return count === 1 ? "1 antecedente" : count + " antecedentes";
}

function openCompany(company) {
  selected.activeEmail = company.email;
  company.started = true;
  renderEditor();
  const entry = company.draft ? get("borrador-titulo") : companySelect;
  entry.focus();
  entry.scrollIntoView({ block: "center" });
}

function renderLedger() {
  const ready = readyCount(selected);
  get("seguimiento-expediente").textContent = selected.id + " · " + selected.title;
  get("seguimiento-conteo").textContent = ready + " de " + selected.companies.length + " borradores listos";
  get("progreso").max = selected.companies.length;
  get("progreso").value = ready;
  const rows = selected.companies.map((company) => {
    const item = makeNode("li", "ledger-row");
    const info = makeNode("div", "ledger-info");
    const meta = makeNode("div", "ledger-meta");
    meta.append(statusMark(companyStatus(company)), makeNode("span", "", fileCount(company.files.length)));
    info.append(makeNode("strong", "", company.name), meta);
    const caption = company.draft ? "Revisar" : (company.started ? "Continuar" : "Preparar");
    const button = makeNode("button", "ledger-action", caption);
    button.type = "button";
    button.setAttribute("aria-label", caption + " borrador de " + company.name);
    button.addEventListener("click", () => openCompany(company));
    item.append(info, button);
    return item;
  });
  get("seguimiento-companias").replaceChildren(...rows);
}

function refreshProgress(notice = "") {
  const company = activeCompany();
  const source = reuseSource(company);
  reuse.hidden = !source;
  reuse.textContent = source ? "Reutilizar antecedentes de " + source.name : "";
  renderMail(company, notice);
  renderInbox();
  renderLedger();
}

function renderEditor() {
  const company = activeCompany();
  get("reserva-titulo").textContent = selected.title;
  get("reserva-codigo").textContent = selected.id + " · " + selected.line;
  companySelect.replaceChildren(new Option("Elegí una compañía", ""), ...selected.companies.map((item) => new Option(item.name, item.email)));
  companySelect.value = selected.activeEmail;
  companySelect.removeAttribute("aria-invalid");
  get("compania-error").textContent = "";
  get("reuso-aviso").textContent = "";
  get("elegir-compania").hidden = Boolean(company);
  const controls = selected.files.map((name) => {
    const label = makeNode("label", "attachment");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = name;
    check.checked = company?.files.includes(name) || false;
    check.disabled = !company;
    label.append(check, document.createTextNode(name));
    return label;
  });
  attachments.replaceChildren(...controls);
  refreshProgress();
}

filters.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && filters.open) {
    filters.open = false;
    filterButton.focus();
  }
});
document.addEventListener("click", (event) => {
  if (filters.open && !filters.contains(event.target)) filters.open = false;
});

search.addEventListener("input", renderInbox);
line.addEventListener("change", renderInbox);
statusFilter.addEventListener("change", renderInbox);
get("limpiar-filtros").addEventListener("click", clearFilters);
get("mostrar-todas").addEventListener("click", clearFilters);

companySelect.addEventListener("change", () => {
  selected.activeEmail = companySelect.value;
  const company = activeCompany();
  if (company) company.started = true;
  renderEditor();
});

attachments.addEventListener("change", () => {
  const company = activeCompany();
  const needsUpdate = Boolean(company.draft);
  company.files = Array.from(attachments.querySelectorAll("input:checked"), (input) => input.value);
  company.draft = null;
  get("reuso-aviso").textContent = "";
  refreshProgress(needsUpdate ? "Cambiaste los antecedentes. Generá el borrador actualizado para revisarlo." : "");
});

reuse.addEventListener("click", () => {
  const company = activeCompany();
  const source = reuseSource(company);
  if (!source) return;
  company.files = [...source.files];
  renderEditor();
  get("reuso-aviso").textContent = "Se copiaron los antecedentes de " + source.name + ". Podés ajustar la selección.";
  attachments.querySelector("input:checked").focus();
});

get("expediente").addEventListener("submit", (event) => {
  event.preventDefault();
  const company = activeCompany();
  if (!company) {
    companySelect.setAttribute("aria-invalid", "true");
    get("compania-error").textContent = "Elegí una compañía para generar el borrador.";
    companySelect.focus();
    return;
  }
  company.draft = makeDraft(selected, company);
  refreshProgress("Borrador generado. No se envió ningún correo.");
  get("borrador-titulo").focus();
});

get("copiar").addEventListener("click", async () => {
  const draft = activeCompany()?.draft;
  if (!draft) return;
  try {
    await navigator.clipboard.writeText("Para: " + draft.to + "\nAsunto: " + draft.subject + "\n\n" + draft.body);
    if (activeCompany()?.draft === draft) copyNotice.textContent = "Borrador copiado.";
  } catch {
    if (activeCompany()?.draft !== draft) return;
    const range = document.createRange();
    range.selectNodeContents(get("borrador-texto"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyNotice.textContent = "Borrador seleccionado. Podés copiarlo con el teclado o desde el menú del dispositivo.";
  }
});

get("reiniciar").addEventListener("click", () => {
  startVisit();
  clearFilters();
  renderEditor();
  get("reserva-titulo").focus();
  get("demo").scrollIntoView({ block: "start" });
});

startVisit();
renderEditor();
document.querySelectorAll(".js-panel").forEach((panel) => { panel.hidden = false; });
