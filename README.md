# Reserva Broker

Caso profesional de Tomás Pagniez sobre el seguimiento de reservas de mercado. La página abre con un panel BI de ejemplo y permite pasar del indicador al expediente que lo explica. El recorrido de la aplicación toma como referencia el diseño compacto de Power Apps Canvas 154. El panel y los seis expedientes se simulan en el navegador.

[Probar la demo](https://docwal55.github.io/reserva-broker-demo/)

[Reglas de publicación y especificaciones de seguridad](SEGURIDAD.md)

## Explorar la cartera

1. En **Panel de cartera**, filtrá por ejecutivo responsable, ramo, aseguradora o fecha de creación de la reserva. Cada negocio se cuenta una sola vez. Los envíos y las respuestas se cuentan por pareja reserva–aseguradora.
2. Abrí **Fletes Luna de Papel**, buscá sus mensajes y confirmá el acuse de recibo de Caleta Índigo. Al volver al panel cambian los pendientes, la distribución de respuestas y la mediana calculada desde las fechas de los mensajes confirmados. Una respuesta candidata requiere confirmación para entrar en el cálculo.
3. En **Negocios por broker**, abrí los expedientes que explican el resultado. En **Sobre el caso**, ajustá el volumen y los minutos por tarea para explorar un escenario de ahorro. Los resultados de esa calculadora son estimaciones.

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

Con una versión actual de Node.js, `npm test` ejecuta las pruebas de cálculo. El sitio utiliza HTML, CSS y módulos JavaScript. La portada para compartir se obtiene del panel con datos de ejemplo. [Avisos de las fuentes tipográficas](docs/assets/fonts/)

## Medición de visitas

GA4 mide visitas y campañas. PostHog mide el recorrido de uso con eventos explícitos. Simple Analytics ofrece un recuento independiente de páginas y errores 404. Las cuentas pertenecen al titular. En GitHub, **GA4_MEASUREMENT_ID** recibe el ID público `G-…` del flujo web. **POSTHOG_PROJECT_TOKEN** y **POSTHOG_REGION** reciben la clave pública de proyecto y la región (`us` o `eu`). Pages las incorpora al empaquetar el sitio. GA4 y PostHog pueden habilitarse por separado. Simple Analytics identifica el sitio por su dominio. Al cambiar las variables, ejecutar de nuevo el workflow **Publicar demo en GitHub Pages** sobre `main`.

Al abrir la cartera o una página 404 se inicia la medición automáticamente. GA4 envía una sola vista por carga. Recorrer otras secciones y cambiar los filtros conserva esa vista. Las cookies de audiencia de GA4 se limitan a la ruta de la demo. Las funciones publicitarias de Google están desactivadas.

PostHog registra el recorrido con un identificador aleatorio en una cookie de sesión de la demo. El embudo de ejemplo es `visita_demo → panel_consultado → seguimiento_consultado → respuesta_confirmada`. También se registran `cartera_filtrada`, `expediente_abierto` y `caso_profesional_visto`. Cada paso se envía como máximo una vez por carga. El panel de BI se calcula en el navegador con los expedientes de ejemplo.

La demo respeta un rechazo que todavía esté guardado de una versión anterior. En visitas nuevas empieza a medir directamente, sin guardar una elección de privacidad. Los proveedores reciben la ruta pública, los nombres de evento y, cuando corresponden, etiquetas de campaña permitidas. Los datos del expediente y los campos de los formularios permanecen en la pestaña.

El script oficial de Simple Analytics usa `data-collect-dnt="true"` y `data-detect-404="true"`. Esta configuración incluye visitas de navegadores que envían Do Not Track. Cuenta visitas sin cookies propias del proveedor. Para consultarlas, usar el sitio `docwal55.github.io` y filtrar por la ruta `/reserva-broker-demo/`. La página de error agrupa las rutas inexistentes en `/reserva-broker-demo/404.html`. Los tres informes usan unidades distintas y se leen por separado. [Opciones del script](https://docs.simpleanalytics.com/script)
