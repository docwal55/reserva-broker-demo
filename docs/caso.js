const tareas = [
  { nombre: "Preparar borradores", veces: 45, minutos: 10 },
  { nombre: "Consultar el estado de una cuenta", veces: 30, minutos: 5 },
  { nombre: "Preparar un informe recurrente", veces: 4, minutos: 30 },
];

export function casoProfesional() {
  return `<header class="heading"><h1 tabindex="-1">Tomás Pagniez</h1>
    <p>Diseñé Reserva Broker para que el trabajo de una mesa de colocación deje información que el equipo pueda consultar durante la gestión.</p></header>
    <section class="panel"><h2>Una consulta que antes terminaba en un correo</h2>
    <p>Para saber qué cuenta necesitaba atención, alguien tenía que recorrer la casilla, cotejar la planilla y preparar una respuesta. Reuní la reserva, sus aseguradoras, los destinatarios y el historial en un expediente. El ejecutivo revisa los borradores en Outlook y confirma los mensajes que corresponden a cada negocio.</p>
    <p>El recorrido operativo toma como referencia el diseño compacto de Power Apps Canvas 154. El producto usa SharePoint para los registros y documentos, Power Automate para los flujos y Outlook para las comunicaciones. En esta web recreé el recorrido y agregué un panel BI ilustrativo que se puede explorar con las mismas cuentas ficticias.</p>
    <div class="actions"><a class="btn primary" href="#seguimiento/DEMO-102">Probar un seguimiento</a><a class="btn secondary" href="https://github.com/docwal55/reserva-broker-demo">Ver el proyecto en GitHub</a></div></section>
    <section class="panel" id="estimador"><h2>Estimá el tiempo administrativo</h2>
    <p>Cambiá el volumen mensual y los minutos de trabajo que se liberarían en cada tarea. Contá por separado las consultas puntuales y las incluidas en informes.</p>
    <div class="escenario">${tareas.map((t, i) => `<fieldset><legend>${t.nombre}</legend>
    <label>Veces al mes<input data-volumen="${i}" type="number" min="0" max="100000" step="1" value="${t.veces}"></label>
    <label>Minutos ahorrados por vez<input data-minutos="${i}" type="number" min="0" max="1440" step="0.5" value="${t.minutos}"></label></fieldset>`).join("")}</div>
    <p class="total-escenario"><span>Tiempo que se liberaría al mes</span><output id="horas-ahorro" aria-live="polite"></output></p>
    <small>Escenario ilustrativo. El cálculo de preparación parte de 45 solicitudes y 10 minutos por solicitud. Para las consultas se suponen 6 minutos frente a 1, y para los informes 35 frente a 5. La estimación cubre tiempo activo del equipo. La espera de la aseguradora se mide en el panel.</small></section>`;
}

export function actualizarAhorro(raiz) {
  const salida = raiz.querySelector("#horas-ahorro");
  let total = 0;
  for (const [i] of tareas.entries()) {
    const volumen = raiz.querySelector('[data-volumen="' + i + '"]');
    const minutos = raiz.querySelector('[data-minutos="' + i + '"]');
    if ([volumen, minutos].some(input => !input.validity.valid || !Number.isFinite(input.valueAsNumber))) {
      salida.value = "Revisá las cantidades";
      return;
    }
    total += volumen.valueAsNumber * minutos.valueAsNumber;
  }
  const redondeado = Math.round(total);
  salida.value = Math.floor(redondeado / 60) + " h " + (redondeado % 60) + " min";
}
