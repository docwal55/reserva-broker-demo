# Reserva Broker

Caso de estudio de Tomás Pagniez sobre la gestión de reservas de mercado. La demo reproduce con datos ficticios un recorrido del producto, desde el alta de una solicitud hasta el registro del resultado. La interfaz pública se implementó para este sitio.

[Probar la demo](https://docwal55.github.io/reserva-broker-demo/)

## Recorrido

- **Inicio** abre en Mis reservas. Se puede buscar por cliente o código y ampliar la vista a Todas las reservas. El detalle reúne los datos, las aseguradoras, los contactos y los documentos de la operación.
- **Nueva reserva** permite probar el alta a partir de una solicitud ficticia. El código confirmado identifica todo el recorrido.
- En **Aseguradoras y destinatarios** se eligen compañías del ramo y se guardan los contactos con rol Para, CC o No incluir. Cada compañía necesita al menos un Para.
- En **Vista previa y documentos** se revisan las fichas de los archivos generales y específicos de cada aseguradora. Una confirmación prepara un borrador por compañía con sus propios destinatarios y documentos. En el producto, los borradores se revisan y envían manualmente desde Outlook.
- **Seguimiento** permite buscar mensajes de ejemplo, revisar los candidatos de envío o respuesta, confirmar o descartar cada uno y preparar un borrador de seguimiento si corresponde. **Cerrar reserva** registra el resultado y la fecha y permite consultar el historial.

**Talleres Nube de Tiza** tiene una selección guardada para probar la revisión y los borradores. **Fletes Luna de Papel** tiene correos ficticios previos y un seguimiento vencido. La búsqueda usa exclusivamente esos mensajes de ejemplo. Los datos y las fichas documentales viven en la pestaña hasta que se recarga o reinicia la demo.

## Ejecutar localmente

Desde la raíz del repositorio, iniciá un servidor estático.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abrí `http://127.0.0.1:8000/`. En Windows podés usar `py -3.13` en lugar de `python`.

El sitio utiliza HTML, CSS y módulos JavaScript que se sirven desde el mismo origen. La portada para compartir se generó desde el Inicio ficticio. [Avisos de las fuentes tipográficas](docs/assets/fonts/)
