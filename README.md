# Reserva Broker

Caso de estudio de Tomás Pagniez sobre el trabajo administrativo de una reserva de mercado. La bandeja muestra qué expediente abrir. La preparación reutiliza la referencia, el contacto de cada compañía y los antecedentes elegidos. El seguimiento permite revisar cada borrador y retomar las consultas pendientes.

[Probar la demo publicada](https://docwal55.github.io/reserva-broker-demo/)

## Probar el recorrido

1. Abrí **Renovación anual**, elegí una compañía y marcá los antecedentes que le corresponden.
2. Generá el borrador. Desde el seguimiento abrí la segunda compañía y reutilizá la selección de la primera. Podés ajustarla para ese destinatario.
3. Volvé al seguimiento para revisar o copiar cualquiera de los dos borradores.

Los tres expedientes son ficticios. La demo corre en el navegador y el avance dura hasta que recargás o cerrás la página. **Reiniciar demo** restaura los tres ejemplos. La revisión y el envío del correo quedan a cargo de la persona en el proceso original.

## Ejecutar localmente

Desde la raíz del repositorio, iniciá un servidor estático.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abrí `http://127.0.0.1:8000/`. En Windows también podés ejecutar `py -3.13 -m http.server 8000 --bind 127.0.0.1 --directory docs`.

La vista previa para compartir muestra la bandeja de esta demo. Las familias Instrument Sans e Instrument Serif se sirven localmente bajo SIL Open Font License. [Avisos de las fuentes](docs/assets/fonts/)
