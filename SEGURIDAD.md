# Seguridad de la demo pública

## Protección de la publicación

Para integrar en `main`, GitHub exige un pull request actualizado con la rama y el resultado satisfactorio de `empaquetar`, emitido por GitHub Actions. La regla bloquea el borrado y los cambios forzados. Se aplica también a los administradores. La revisión humana adicional es opcional. [Regla activa en GitHub](https://github.com/docwal55/reserva-broker-demo/rules/29287918)

El control se ejecuta en todos los PR a `main`, incluidos los que solo editan el README. Ejecuta las pruebas de cartera y empaqueta la demo. Al integrar un cambio del sitio, de las pruebas, de `package.json` o del propio workflow, Pages publica tras ese control. [Workflow de publicación](.github/workflows/pages.yml)

## Especificaciones para una próxima etapa

### S2. Aislar las etiquetas de analítica

**Objetivo.** El código de terceros de Google y Simple Analytics debe poder medir la visita sin acceso a los formularios, al panel ni al expediente. Evaluar un origen dedicado para el documento de medición y retirar su lectura de `parent.document`. Mantener el envío explícito de eventos a PostHog, que hoy hace el código propio.

**Aceptación.** Comprobar el aislamiento entre ambos documentos. El canal debe verificar el origen y la ventana emisora y aceptar solo los eventos y campos previstos. Con datos de ejemplo, comprobar qué reciben los tres colectores al abrir la demo, filtrar y consultar Seguimiento. Las peticiones deben conservar la ruta pública y las campañas permitidas, y omitir nombres de clientes, contactos, texto libre y datos del expediente. Verificar la atribución y el alcance de las cookies en la configuración elegida.

### S3. Aplicar una política de seguridad de contenido (CSP)

**Objetivo.** Definir las fuentes que requiere cada documento y quién puede enmarcarlo. La portada y la página de error deben impedir que las enmarquen sitios ajenos. El documento de medición debe admitir al origen autorizado de la demo.

**Aceptación.** Identificar una opción de alojamiento que entregue las cabeceras en la URL pública. Ensayar primero la política en modo de informe y después en modo obligatorio en un entorno de prueba. Leer las cabeceras HTTP de la portada, de una respuesta 404 real y del documento de medición. Verificar en cada respuesta la directiva de enmarcado y probar la navegación, los filtros y la medición con la política activa. La directiva `frame-ancestors` requiere una cabecera HTTP. [Referencia de la directiva](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)

### S4. Ampliar las alertas de seguridad en GitHub

**Objetivo.** Activar las alertas de Dependabot y sus actualizaciones de seguridad para dependencias compatibles. Incluir las acciones de GitHub en la revisión de actualizaciones y conservar la fijación a SHA completos. Configurar análisis estático para JavaScript.

**Aceptación.** Verificar el estado de las alertas y actualizaciones en GitHub. Registrar una primera ejecución de análisis completada sobre un SHA de `main`, la fecha y el resultado, incluso si hay cero alertas. Verificar que sigan activas la detección de secretos y la protección al subir cambios.

## Prueba de medición para cada cambio

En un perfil de navegador nuevo, abrir la URL pública y registrar las respuestas de los colectores antes del primer clic. GA4 debe aceptar un único `page_view`, PostHog debe aceptar `visita_demo` y `panel_consultado`, y Simple Analytics debe aceptar una vista de la ruta de la demo. Al filtrar, ir a Seguimiento y volver, verificar los eventos de PostHog y que GA4 y Simple Analytics conserven una vista cada uno. En un perfil separado, verificar que se respete un rechazo guardado de una versión anterior. Registrar el SHA desplegado junto con el resultado.
