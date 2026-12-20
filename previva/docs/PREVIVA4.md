# Previva 4.0 · Universidad de Prevención

Desde el menú, el mapa, el modo texto o el punto U de las capitales se accede a la Universidad. En el modo texto las decisiones están disponibles sin WebGL.

## Guía para el facilitador

1. En **Talleres**, abre Primeros auxilios. Pregunta qué haría el grupo antes de acercarse y qué daño podría sufrir la trabajadora.
2. En **Empresas** o **Primera infancia**, identifica quién resultó afectado, selecciona la protección y revisa la evidencia. Hay 34 casos distintos. Hogar comunitario figura en ambas secciones.
3. Cada caso exige resolver tres decisiones. Se conserva el error del primer intento aunque se corrija. Repetir sin errores da 60 XP una sola vez. La ruleta está en Carrera y el reto semanal cambia los lunes, hora colombiana.
4. En **Presupuesto**, compara el mismo imprevisto con diferentes amparos y vigencias. Los importes son ficticios. El contrato real y las obligaciones aplicables requieren revisión individual.
5. En **Aula y equipos**, elige el caso y la duración. Usa alias y pasa el dispositivo al siguiente equipo. Exporta la clasificación en XML para Excel antes de cerrar el aula. Imprime el informe o las constancias de participación guardando como PDF desde el navegador. Los reconocimientos del juego no acreditan competencia laboral.

## Misiones y Moodle

La nota para aprobar es 80 con mínimo de 20/25 en prevención y 12/15 en protección. Revisa en el informe los controles inseguros, peligros críticos pendientes y la decisión final. La nota máxima con pendientes es 79. Se conserva el historial anterior del navegador.

Ejecuta desde previva con Node 22.12 o posterior compatible y Python 3.

```sh
npm ci
npm test
npm run build
npm run check:brands
npm run build:scorm
```

Sube dist-single/Previva-Moodle.zip como actividad SCORM 1.2. Usa la condición de aprobado del paquete. La nota es el promedio de las mejores notas de ocho sectores, incluidos los pendientes como cero. Se requiere aprobar cada sector. La Universidad, la calle y las pausas son prácticas complementarias. En SCORM se recuperan las notas de los sectores para desbloquear misiones, sin guardar datos de los alumnos en el navegador. No se reanuda la posición 3D. Comprueba la integración con una cuenta de alumno en el LMS antes de usarla para calificar.

## Salas opcionales

Por defecto, la actividad por turnos es local. Para usar varios dispositivos, configura Firebase Auth y Firestore en el mismo proyecto. Revisa e integra el bloque previvaRooms de classroom/firestore.rules sin reemplazar las reglas existentes. Comprueba en el emulador que otro usuario no pueda listar notas, que solo se permita un resultado por cuenta y que caduque el acceso. Revisa otras reglas que puedan permitir accesos más amplios. Configura eliminación de salas y subcolecciones según tu política de conservación. La hora de vigencia limita el acceso, no borra los datos.

Compila con VITE_PREVIVA_AULA=1 npm run build tras validar los permisos. El anfitrión ve hasta 100 resultados por sala. Los resultados proceden del cliente y se destinan a prácticas, sin validación antifraude en servidor. Publicar solo Hosting no configura Firestore.
