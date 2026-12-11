import { catalogo, compania, numero, permiteSeguimiento } from "./reservas.js";
import { h } from "./vistas.js";

const hora = 3600000;
export const filtrosCartera = () => ({ broker: "", ramo: "", aseguradora: "", dias: "" });

function mediana(valores) {
  if (!valores.length) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 ? ordenados[mitad] : (ordenados[mitad - 1] + ordenados[mitad]) / 2;
}

export function resumirCartera(casos, filtros, ahora = Date.now()) {
  const corte = filtros.dias ? ahora - Number(filtros.dias) * 24 * hora : -Infinity;
  const visibles = casos.filter(c => (!filtros.broker || filtros.broker === c.responsable)
    && (!filtros.ramo || filtros.ramo === c.ramo) && Date.parse(c.creado) >= corte
    && (!filtros.aseguradora || c.relaciones.some(f => f.id === filtros.aseguradora)));
  const brokers = new Map();
  const companias = new Map();
  const tiempos = [];
  const atencion = [];
  let envios = 0, sinRespuesta = 0;

  for (const caso of visibles) {
    const broker = brokers.get(caso.responsable) ?? { nombre: caso.responsable, abiertas: 0, Ganado: 0, Perdido: 0, Cancelado: 0 };
    if (caso.cierre) broker[caso.cierre.resultado]++;
    else broker.abiertas++;
    brokers.set(broker.nombre, broker);

    for (const fila of caso.relaciones) {
      if (filtros.aseguradora && fila.id !== filtros.aseguradora) continue;
      if (!fila.envio) continue;
      const nombre = compania(fila.id).nombre;
      const grupo = companias.get(fila.id) ?? { nombre, envios: 0, respuestas: 0, tiempos: [], tipos: new Map() };
      grupo.envios++;
      envios++;
      if (fila.respuesta) {
        grupo.respuestas++;
        grupo.tipos.set(fila.respuesta, (grupo.tipos.get(fila.respuesta) ?? 0) + 1);
        const duracion = (Date.parse(fila.primeraRespuesta) - Date.parse(fila.fechaEnvio)) / hora;
        if (Number.isFinite(duracion) && duracion >= 0) {
          grupo.tiempos.push(duracion);
          tiempos.push(duracion);
        }
      } else sinRespuesta++;
      companias.set(fila.id, grupo);
      const vencido = permiteSeguimiento(caso, fila, ahora);
      if (!caso.cierre && (vencido || !fila.respuesta)) {
        atencion.push({ caso, nombre, vencido, fecha: fila.vence || fila.fechaEnvio, desde: fila.fechaEnvio, respuesta: fila.respuesta });
      }
    }
  }
  atencion.sort((a, b) => Number(b.vencido) - Number(a.vencido) || a.fecha.localeCompare(b.fecha));
  const mercados = [...companias.values()].map(g => ({ ...g, mediana: mediana(g.tiempos) }))
    .sort((a, b) => b.envios - a.envios || a.nombre.localeCompare(b.nombre, "es"));
  return { visibles, brokers: [...brokers.values()], mercados, atencion, envios, sinRespuesta, mediana: mediana(tiempos), muestra: tiempos.length };
}

const duracion = valor => valor === null ? "—" : numero(valor) + " h";
const enlaceCaso = (c, ruta = "demo") => `<a href="#${ruta}/${encodeURIComponent(c.codigo)}">${h(c.cliente)}</a>`;
const fecha = iso => new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function filtro(nombre, rotulo, opciones, elegido) {
  return `<div class="bi-campo"><label for="bi-filtro-${nombre}">${rotulo}</label><select id="bi-filtro-${nombre}" name="${nombre}" data-filtro-bi="${nombre}">${opciones.map(([valor, texto]) =>
    `<option value="${h(valor)}"${valor === elegido ? " selected" : ""}>${h(texto)}</option>`).join("")}</select></div>`;
}

export function panelCartera(casos, filtros) {
  const brokers = [...new Set(casos.map(c => c.responsable))];
  const ramos = [...new Set(casos.map(c => c.ramo))];
  return `<header class="heading bi-heading"><h1 tabindex="-1">Panel de cartera</h1>
    <p>Consultá qué cuentas necesitan seguimiento y cómo responde cada aseguradora.</p></header>
    <div class="bi-filtros" role="group" aria-label="Filtros de cartera">
      ${filtro("broker", "Broker", [["", "Todos"], ...brokers.map(v => [v, v])], filtros.broker)}
      ${filtro("ramo", "Ramo", [["", "Todos"], ...ramos.map(v => [v, v])], filtros.ramo)}
      ${filtro("aseguradora", "Aseguradora", [["", "Todas"], ...catalogo.map(c => [c.id, c.nombre])], filtros.aseguradora)}
      ${filtro("dias", "Reserva creada", [["", "Todo el período"], ["7", "Últimos 7 días"], ["30", "Últimos 30 días"], ["90", "Últimos 90 días"]], filtros.dias)}
      <button class="link-btn" data-accion="restablecer-bi" type="button">Restablecer</button>
    </div><div id="resultado-bi"></div>`;
}

function indicador(titulo, valor, detalle) {
  return `<div><dt>${titulo}</dt><dd>${h(valor)}</dd><small>${h(detalle)}</small></div>`;
}

export function resultadosCartera(casos, filtros) {
  const r = resumirCartera(casos, filtros);
  const kpis = `<dl class="bi-metricas">
    ${indicador("Reservas", r.visibles.length, "Negocios únicos")}
    ${indicador("Envíos confirmados", r.envios, "Pares reserva–aseguradora")}
    ${indicador("Sin respuesta", r.sinRespuesta, "Sobre los envíos confirmados")}
    ${indicador("Primera respuesta", duracion(r.mediana), "Mediana · " + r.muestra + " con tiempo conocido")}
    </dl>`;
  if (!r.visibles.length) return kpis + '<p class="empty">No hay reservas para esta combinación. Cambiá los filtros o restablecé la vista.</p>';

  const agenda = r.atencion.map(item => `<li><div>${enlaceCaso(item.caso, "seguimiento")}
    <small>${h(item.nombre)} · ${h(item.caso.responsable)}</small></div>
    <div><strong class="${item.vencido ? "demora" : ""}">${item.vencido ? "Seguimiento vencido" : "Espera respuesta"}</strong>
    <small>${item.respuesta ? h(item.respuesta) : "Enviado " + h(fecha(item.desde))}</small></div></li>`).join("");
  const aseguradoras = r.mercados.map(g => {
    const proporcion = Math.round(g.respuestas * 100 / g.envios);
    const detalle = [...g.tipos].map(([tipo, n]) => `<span>${h(tipo)} · ${n}</span>`).join("");
    return `<article class="bi-mercado"><div><strong>${h(g.nombre)}</strong><span>${duracion(g.mediana)} <small>mediana</small></span></div>
      <div class="bi-barra" aria-hidden="true"><i style="width:${proporcion}%"></i></div>
      <small>${g.respuestas} de ${g.envios} con respuesta · ${g.envios - g.respuestas} ${g.envios - g.respuestas === 1 ? "pendiente" : "pendientes"}</small>
      ${detalle ? `<div class="bi-tipos">${detalle}</div>` : ""}</article>`;
  }).join("");
  const filasBroker = r.brokers.map(b => `<tr><th scope="row">${h(b.nombre)}</th><td data-label="Abiertos">${b.abiertas}</td><td data-label="Ganados">${b.Ganado}</td><td data-label="Perdidos">${b.Perdido}</td><td data-label="Cancelados">${b.Cancelado}</td></tr>`).join("");
  const expedientes = r.visibles.map(c => `<li>${enlaceCaso(c)} <small>${h(c.codigo)} · ${h(c.ramo)}</small></li>`).join("");
  const movimientos = r.visibles.flatMap(c => c.historial.map(e => e.fecha)).sort();
  return kpis + `<div class="bi-columnas"><section class="panel"><h2>Seguimientos por atender</h2>
      ${agenda ? `<ul class="bi-agenda">${agenda}</ul>` : '<p class="empty">Sin esperas ni gestiones vencidas para estos filtros.</p>'}
    </section><section class="panel"><h2>Respuesta por aseguradora</h2>
      ${aseguradoras || '<p class="empty">Todavía no hay envíos confirmados.</p>'}</section></div>
    <section class="panel bi-brokers"><h2>Negocios por broker</h2><div class="bi-tabla" tabindex="0" role="region" aria-label="Resultados por broker">
      <table><thead><tr><th scope="col">Responsable</th><th scope="col">Abiertos</th><th scope="col">Ganados</th><th scope="col">Perdidos</th><th scope="col">Cancelados</th></tr></thead><tbody>${filasBroker}</tbody></table></div>
      <details><summary>Ver los ${r.visibles.length} expedientes de esta consulta</summary><ul class="bi-origen">${expedientes}</ul></details></section>
    <p class="bi-nota">Simulación con datos ficticios de esta pestaña. Último movimiento del conjunto filtrado: ${h(fecha(movimientos.at(-1)))}.</p>
    <details class="context"><summary>Cómo se calculan los indicadores</summary><p>El broker es el ejecutivo responsable. Cada negocio se cuenta una vez, aunque se consulte a varias compañías. El período corresponde al alta de la reserva. Los tiempos se calculan en horas corridas desde el envío hasta la primera respuesta confirmada. Las pendientes siguen visibles y cada tipo corresponde a la última respuesta confirmada.</p></details>`;
}
