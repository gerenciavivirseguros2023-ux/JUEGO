# Previva · Materiales y detalle urbano

Esta rama conserva el flujo de juego, las colisiones y las acciones de HumanHandle. Los cambios se superponen al trabajo de iluminación y postprocesado de la rama previva-fases-1-3. No se ha preparado ningún despliegue a producción.

## Comparación

En una sesión con Node 22.12 o posterior y Firebase CLI autenticada, ejecutar desde previva/ el comando `bash tools/preview.sh`. El único destino del script es el canal temporal previva-arte-24 del proyecto previva-neg. Caduca en siete días. El canal tiene una URL propia y comparte el servicio de autenticación del proyecto. Firebase puede agregar el dominio de vista previa a los autorizados para iniciar sesión. Las partidas son locales al navegador y al origen. Comparar con https://previva-neg.web.app/ usando el mismo dispositivo, calidad y encuadre.

Para probar sin servidor, ejecutar `npm run build:single && node tools/offline.mjs` después de instalar las dependencias. Abrir dist-single/Previva-Prueba.html en Chrome o Edge. El archivo incluye texturas, modelos y logotipos. Usa la modalidad local que ya ofrece el juego sin Firebase. No verifica el inicio de sesión de Google.

| Recorrido | Qué comprobar |
| --- | --- |
| Sede | Normal y rugosidad de pisos, mobiliario y conversaciones con personajes |
| Ciudad | Bancas instanciadas y ruedas del automóvil del jugador al conducir |
| Barranquilla | Palmas y bancas en el Malecón. En alta, reflejo sobre la avenida del Río frente al punto de llegada y cristal del centro comercial |
| Aguacero | Oscurecimiento progresivo y cambio de rugosidad del pavimento. Verificar el arroyo y el recorrido de seguridad |
| URL con ?hora=noche | Iluminación nocturna de exteriores, ventanas y luminarias. Volver a la URL normal para el ciclo diurno |
| URL con ?lab=rostros | Revisión cercana de facciones, tonos y animación |

## Fase 2

- textures.ts empaqueta AO, rugosidad y máscara metálica en RGB lineal. La oclusión y la variación de rugosidad fotográficas se estiman con normales, no se han medido en laboratorio. Las superficies dieléctricas mantienen metalicidad cero. Se conserva el sombreado Lambert en baja.
- cityKit.tsx respeta los factores originales de glTF. vehicles.tsx corrige la doble conversión sRGB y afina el barniz. Barranquilla.tsx separa su pavimento del material compartido para evitar mojar otros mapas.
- Reflections.tsx usa dos superficies planas localizadas de 256², con descarte por distancia y un máximo de ocho actualizaciones por segundo por plano. No simula reflejos en todos los cristales. La baja frecuencia puede percibirse al girar con rapidez.

## Fase 4

- tools/art.mjs regenera public/models/previva-detail.glb con Node, Three y GLTFExporter. Es un modelo original modular. details.tsx carga el recurso una vez y conserva geometría de respaldo. En baja se omite la carga.
- Human.tsx integra una superficie de rostro continua en el avatar y los personajes de conversación. Se conservan parpadeo, boca, vestimenta, cascos, accesorios y esqueleto procedural. Las multitudes mantienen la geometría simplificada. No se ha sustituido el personaje por un humano escaneado.
- Las ruedas de aleación se limitan al vehículo del jugador. Las bancas del Malecón y City se dibujan por instancias. baqParts.tsx añade folíolos y cornisas. cityLife.tsx incorpora persianas y ventanas nocturnas.
- Para medir rendimiento usar el protocolo de Render-fases-1-3.md. La frecuencia de una GPU física y el comportamiento de todos los recorridos requieren validación antes de fusionar.
