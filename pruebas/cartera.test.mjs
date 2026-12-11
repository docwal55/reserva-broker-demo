import test from "node:test";
import assert from "node:assert/strict";
import { ejemplos } from "../docs/reservas.js";
import { filtrosCartera, resumirCartera } from "../docs/cartera.js";

test("una reserva puede sumar varios envíos y solo un negocio por broker", () => {
  const r = resumirCartera(ejemplos(), filtrosCartera());
  assert.equal(r.visibles.length, 6);
  assert.equal(r.envios, 7);
  assert.equal(r.sinRespuesta, 2);
  assert.equal(r.mediana, 24);
  assert.equal(r.muestra, 5);
  assert.equal(r.atencion.length, 3);
  assert.equal(r.brokers.reduce((n, b) => n + b.abiertas + b.Ganado + b.Perdido + b.Cancelado, 0), 6);
});

test("las filas y los indicadores usan los mismos filtros de aseguradora, ramo, broker y antigüedad", () => {
  const casos = ejemplos();
  const filtros = { ...filtrosCartera(), dias: "7", ramo: "Transporte de carga", aseguradora: "caleta", broker: casos[1].responsable };
  const r = resumirCartera(casos, filtros);
  assert.deepEqual(r.visibles.map(c => c.codigo), ["DEMO-102"]);
  assert.equal(r.envios, 1);
  assert.equal(r.sinRespuesta, 1);
  assert.equal(r.mediana, null);
  assert.equal(r.mercados.length, 1);
  assert.equal(resumirCartera(casos, { ...filtros, broker: casos[2].responsable }).visibles.length, 0);
});

test("la primera respuesta mide la fecha del mensaje y el tipo refleja la última clasificación", () => {
  const casos = ejemplos(), caso = casos.find(c => c.codigo === "DEMO-102");
  const f = caso.relaciones[0];
  f.primeraRespuesta = new Date(Date.parse(f.fechaEnvio) + 8 * 3600000).toISOString();
  f.respuesta = "Cotización recibida";
  const r = resumirCartera([caso], filtrosCartera());
  assert.equal(r.mediana, 8);
  assert.equal(r.sinRespuesta, 0);
  assert.equal(r.mercados[0].tipos.get("Cotización recibida"), 1);
  assert.equal(r.atencion.length, 0);
});

test("una confirmación sin fechas comparables cuenta como respuesta y queda fuera de la mediana", () => {
  const caso = ejemplos()[1], f = caso.relaciones[0];
  f.respuesta = "Acuse de recibo";
  const r = resumirCartera([caso], filtrosCartera());
  assert.equal(r.mercados[0].respuestas, 1);
  assert.equal(r.muestra, 0);
  assert.equal(r.mediana, null);
});
