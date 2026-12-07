# Informe de pruebas — PREVIVA

## Versión 3.3 — Capitales de Colombia y guía amarilla (30 de noviembre de 2026)

- **Resultados:** prueba de punta a punta **110/110** (11 nuevas); pruebas unitarias **60/60** (5 nuevas de las capitales); revisión de marcas OK.
- **Verificaciones nuevas:**
  - ciudad de inicio elegida en el creador de personaje (Quibdó);
  - guía amarilla hacia la siguiente parada en Barranquilla y en las capitales;
  - destino elegido desde el mapa de la ciudad;
  - selector de ciudades: viaje a Cali, centro comercial propio y regreso, oficina de aseguradora;
  - las 30 capitales departamentales cargan con sus personajes, centro comercial y punto de viajes;
  - insignia *Viajero por Colombia*.
- **Corregido:** en Barranquilla no había guía amarilla (no se calculaba un objetivo fuera de Bogotá).

## Versión 3.2 — Barranquilla (29 de noviembre de 2026)

- **Resultados:** prueba de punta a punta **99/99** (13 nuevas); pruebas unitarias **55/55** (5 nuevas de Barranquilla); revisión de marcas OK.
- **Verificaciones nuevas:**
  - viaje desde el mapa de Bogotá a Barranquilla y regreso;
  - paradas de la Ruta Barranquilla al conversar (malecón, electricista del mercado, vendedora de frutas);
  - aguacero simulado: el arroyo corre, arrastra un carro vacío y bloquea el paso;
  - bodega de Terminal Caribe Logística: presentación de SST, accidente de Ramón, 4 decisiones y liquidación comparada (al día, en mora, sin afiliar);
  - C.C. Brisas del Caribe y oficina de aseguradora, con regreso a Barranquilla;
  - avance de la ruta (7/10 en la prueba).
- **Corregido en esta versión:** la tecla E no avanzaba los diálogos de varias líneas que terminan en opciones (ahora avanza hasta la última línea).

## Versión 3.0 — Siniestros y asesoría (25 de noviembre de 2026)

- **Resultados:** prueba de punta a punta **86/86**; pruebas unitarias **50/50**, con 7 nuevas del motor de siniestros (deducible, infraseguro, exclusión, garantía, alcohol, ADRES); revisión de marcas OK.
- **Verificaciones nuevas:**
  - siniestro de cada misión en su escenario (hotel y mina);
  - agencia con 5 clientes;
  - protección personal;
  - accidente de tránsito completo: SOAT y ADRES, liquidación comparada, insignia;
  - SOAT falso detectado en el RUNT;
  - simulacro de sismo con evacuación y liquidación por Ley 675.
- **Limitaciones:**
  - Valores ilustrativos.
  - Las normas citadas deben validarse con el área jurídica; el texto del Código de Comercio no se pudo consultar desde el entorno.
  - Los siniestros de las demás misiones usan el mismo motor, pero en el navegador solo se probaron el del hotel y el de la mina.

## Versión 2.9 — Realismo fotográfico (25 de noviembre de 2026)

- **Cambios:**
  - 15 texturas fotográficas CC0 de Poly Haven: asfalto con grietas, andén de concreto, ladrillo a la vista, pañete, concreto, pasto, baldosa, mármol, madera, gravilla, tierra y roca.
  - Iluminación con cielos HDR fotográficos (CC0).
  - Árboles realistas con ez-tree (MIT): corteza fotográfica, follaje recortado y viento; en calidad Baja se mantienen los árboles sencillos.
  - Cordillera suave alrededor de la ciudad, con los cerros orientales más altos.
  - Carros con bordes más redondeados.
- **Resultados:** prueba de punta a punta **76/76**; pruebas unitarias **43/43**; revisión de marcas OK (ahora acepta solo recursos con licencia registrada).
- **Peso:** la carpeta `dist` pasó a 5,1 MB. Las texturas se cargan en segundo plano y no retrasan el inicio.
- **Pendiente:** medir la fluidez en un equipo con tarjeta gráfica real, porque los árboles realistas suman unos 7.000 a 11.000 triángulos cada uno.

## Versión 2.8 — Mejoras tras jugar la versión publicada en Firebase (25 de noviembre de 2026)

- **Prueba de juego en https://previva-neg.web.app:** el menú cargó en 1,3 s, el Centro en 0,3 s y la ciudad en 1,5 s, sin errores de consola ni de red.
- **Problemas encontrados y corregidos:**
  - el logo del menú tardaba en aparecer (254 KB → 21 KB, con precarga);
  - el mapa no mostraba el metro, el centro comercial, la escuela de conducción ni las aseguradoras (agregados con viaje rápido y leyenda);
  - las etiquetas del mapa se superponían;
  - el creador de personaje no ofrecía los cabellos rizado y rapado ni la barba;
  - al salir del Centro, el jugador aparecía de frente a la fuente y chocaba con ella;
  - la bienvenida de VIVA no mencionaba las novedades.
- **Resultados:** prueba de punta a punta **76/76**; pruebas unitarias **43/43**.

## Versión 2.7 — Viaje de un minuto y locales visitables (24 de noviembre de 2026)

- **Resultados:** prueba de punta a punta **76/76**; pruebas unitarias **43/43**; revisión de marcas OK.
- **Viaje en metro:** duró **59 s** medidos, con parada intermedia a los 31 s, y llegó a la estación elegida.
- **Centro comercial:**
  - Los 7 locales verificados (droguería, Ceiba, Arrayán, Orquídea, consultorio médico, consultorio odontológico y laboratorio) tienen su personal.
  - El jugador entra a la oficina de Ceiba Seguros y su asesora le abre el panel de la aseguradora.
  - El consultorio médico da consejos sobre la EPS y la ARL.
- **Revisión visual:** se tomaron capturas desde la ventana del tren (fachadas, torres y andén de la estación intermedia) y del interior de los locales.
- **Rendimiento:** la ciudad del viaje se genera por tramos para limitar la cantidad de objetos, pero no se midió en un equipo con tarjeta gráfica real.

## Versión 2.6 — Metro y centro comercial (24 de noviembre de 2026)

- **Resultados:** prueba de punta a punta **71/71**; pruebas unitarias **43/43**; revisión de marcas OK.
- **Verificaciones nuevas:** se entra a la estación por la torre; el tren llega y se aborda; hay viaje en curso dentro del vagón; se llega a Guayacán Plaza; se sale a la calle; se entra al centro comercial (asesora Vivir Seguros, brigadista y salida) y se vuelve a salir.
- **Pendiente:** jugar con el teclado el trayecto completo entre las tres estaciones en un equipo con tarjeta gráfica real.

## Versión 2.5 — Rostros, entorno escolar, metro, recicladores y vendedores (24 de noviembre de 2026)

- **Resultados:**
  - Prueba de punta a punta: **65/65**.
  - Pruebas unitarias: **43/43**; las dos misiones urbanas nuevas se validan automáticamente.
  - Revisión de marcas: OK.
- **Verificaciones nuevas:**
  - Las misiones "Recreo Seguro" y "Trabajo Informal Protegido" están disponibles, con 6 zonas cada una.
  - Aparecen los vendedores ambulantes, los recicladores y el guía del metro.
  - Los 2 trenes del metro se desplazan.
  - El reciclador explica el derecho a la ARL.
- **Revisión visual:** con capturas de primeros planos de rostros, del patio escolar, del metro y de los vendedores.
- **Pendiente:**
  - Las dos misiones nuevas no se jugaron de punta a punta en el navegador. Usan el mismo motor ya probado con "Calles Seguras".
  - Faltan pruebas de jugabilidad con usuarios reales.

## Versión 2.4 — Logos, sirena y realismo (18 de noviembre de 2026)

- **Resultados:**
  - Prueba de punta a punta: **61/61**.
  - Pruebas unitarias: **41/41**.
  - Revisión de marcas: OK.
- **Ajuste a la prueba:** el aviso de objetivo se oculta solo a los 9 s y, con más contenido en la ciudad, el render por software llegaba tarde al clic. La prueba ahora lo vuelve a mostrar con J antes de cerrarlo.
- **Revisión visual:** con capturas en calidad Media, se ven los logos en el tótem, en la recepción y en la barra superior, además de los árboles nuevos y el postproceso.
- **Limitaciones:**
  - El postproceso (GTAO) es exigente: en este entorno sin GPU una captura tarda minutos, pero en una tarjeta gráfica real debería ser fluido.
  - Si un equipo va lento, la calidad Baja lo desactiva.
  - No se pudo medir el rendimiento en hardware real.

## Versión 2.3 — Ciudad moderna, emergencias y aseguradoras ficticias (16 de noviembre de 2026)

- **Error reportado:** "al subir al carro la pantalla queda en verde".
  - Se reprodujo con el archivo de una sola página: el auto no aparecía y la cámara quedaba fija.
  - Causa: el auto dependía del modelo descargable de la ciudad y la cámara no se actualizaba sin él.
  - Corrección: vehículos generados por código.
  - Nueva verificación automática: la cámara queda a 7,5 m detrás del auto al subir.
- **Prueba de punta a punta: 61/61** sin errores de JavaScript. Las 6 verificaciones nuevas cubren:
  - la cámara al subir al auto;
  - que circulen ambulancia, bomberos, policía y tránsito, con sirena;
  - que los vehículos se desplacen (9 de 10 en movimiento);
  - las 6 oficinas de aseguradoras ficticias;
  - que una aseguradora sin SOAT lo indique y muestre su portafolio;
  - que el comparador no contenga marcas reales.
- **Pruebas unitarias: 41/41**. Las 3 nuevas validan los portafolios y que los nombres ficticios no coincidan con marcas reales.
- **Revisión de marcas: OK** (105 archivos).
- **Limitaciones:**
  - Las cifras de FPS de las pruebas (render por software, sin GPU) no representan un equipo real.
  - La ciudad tiene ahora muchos más personajes y vehículos. En celulares de gama baja conviene usar la calidad **Baja**, que reduce la cantidad de personas y autos.
  - Los personajes siguen siendo procedurales (no son modelos escaneados). Son más realistas que en la v2.2, pero no fotorrealistas.

## Versión 2.2 — Escuela de conducción (15 de noviembre de 2026)

- **Prueba de punta a punta: 55/55** sobre la compilación de producción, sin errores de JavaScript. Se agregaron 13 verificaciones de conducción:
  - el instructor inicia la lección y muestra los documentos;
  - con el SOAT vencido, el juego envía al jugador a la oficina de seguros;
  - se compra el SOAT y se ofrece el seguro de autos voluntario, cuyo texto no menciona ninguna aseguradora;
  - el jugador sube al vehículo;
  - arrancar sin cinturón muestra el aviso con su explicación;
  - el cinturón y las luces hacen avanzar la lección;
  - se detecta el exceso de velocidad en la ciudad;
  - se pasa de la ciudad a la carretera;
  - el agente detiene el vehículo en el retén; se seleccionan los documentos y la prueba de alcoholemia da negativo;
  - el retén queda superado;
  - al regresar a la ciudad se genera el informe con puntaje.
- **Pruebas unitarias: 38/38**, 4 de ellas nuevas para las reglas de conducción:
  - los semáforos nunca están en verde en ambos ejes;
  - el lado derecho de la vía;
  - los límites de 50/30 km/h;
  - el trazado y los límites de la carretera.
- **Revisión de marcas (`check-brands`)**: OK. El nombre de la aseguradora pedida solo aparece en la lista de nombres bloqueados de la propia prueba.
- **Errores corregidos durante las pruebas:**
  - referencias nulas mientras cargaba el modelo del auto;
  - un edificio de relleno tapaba el final de la avenida que sale a la carretera, lo que provocaba un choque al regresar;
  - el vehículo seguía rodando con una ventana abierta;
  - el título de "lección completada" quedaba encima del informe;
  - el tránsito de IA circulaba por el carril izquierdo; ahora va por la derecha y respeta semáforos, PARE y el auto estacionado del jugador;
  - una verificación de la prueba era intermitente por tiempos de dibujo.
- **Limitaciones:**
  - En las pruebas automáticas, algunas posiciones del vehículo se fijan por código (tramo de velocidad, salida, retén y regreso) porque la prueba corre sin GPU, a unos 4–6 FPS. La conducción completa con teclado se revisó solo de forma parcial.
  - La física es arcade (modelo de bicicleta), no una simulación realista de vehículo.
  - Las normas citadas deben validarse con el área jurídica antes de usar el juego en formación formal.

## Versión 2.1 — Avisos de misión y misiones urbanas (15 de noviembre de 2026)

- **Prueba de punta a punta: 42/42** sobre la compilación de producción, sin errores de JavaScript. Además de las 37 verificaciones de la v2, valida:
  - misión urbana "Calles Seguras": la responsable entrega la misión; aparece el título "Calles Seguras" y el objetivo como aviso temporal;
  - el objetivo se cierra con ✕ y la tecla J lo vuelve a mostrar;
  - existe un destino GPS activo;
  - las 6 zonas se inspeccionan desde la interfaz, el informe da **100/100** y aparece el aviso "MISIÓN SUPERADA".
- **Pruebas unitarias: 34/34**, incluidas las 3 misiones urbanas (contenido válido y misión perfecta = 100).
- Revisión visual de "Evento Seguro", "Ruta Escolar Segura" y del mapa con los responsables. Estas dos misiones no se jugaron de punta a punta en el navegador: comparten el código validado con "Calles Seguras".
- Corrección hallada por la prueba: una opción de seguro de la prueba coincidía parcialmente con otro nombre ("Accidentes personales" frente a "Accidentes personales estudiantiles"). Se ajustó la prueba; el juego estaba correcto.
- Limitación: no se pudo ver el video de referencia (YouTube bloqueado en el entorno). La interfaz sigue las convenciones generales de los juegos de mundo abierto.


## Versión 2 — Rediseño visual (14 de noviembre de 2026, rama `rediseno-visual`)

Mismo entorno de prueba que la versión 1: contenedor Linux **sin GPU**, Chromium con WebGL por software
(ANGLE + SwiftShader). La prueba e2e corre sobre la compilación de producción (`dist/`) servida por HTTP.

### Resultado

- **Prueba de punta a punta: 37/37 verificaciones** (`tests/output/e2e-results.json`), sin errores de JavaScript.
  Incluye: inicio, creación de personaje (mujer con traje corporativo), bienvenida de VIVA, movimiento con WASD y Shift,
  giro de cámara, menús (M, I, Esc), estaciones del Centro, práctica, salida a la ciudad, bloqueo de la mina,
  ingreso al hotel, diálogos con NPC, **misión del hotel completa (12/12 zonas, 99/100)**, informe HTML,
  insignias, XP, **guardado tras recargar**, **misión de la mina completa (15/15 zonas, 99/100)**,
  carga de los otros 6 sectores, modo sin 3D, joystick móvil, botón contextual y movimiento por puntos.
- **Pruebas unitarias: 31/31** (`npm test`).
- **Marcas: OK** (`npm run check:brands`, 88 archivos; los modelos 3D deben estar registrados en `ASSET_LICENSES.md`).
- **Firebase Hosting (emulador oficial)**: `/` → 200 `no-cache`; ruta SPA → `index.html`; `models/city-kit.glb` → 200 `model/gltf-binary`; tipografías `font/woff2` con caché `immutable`.

### Verificaciones específicas del rediseño (sección 17)

| # | Verificación | Resultado |
|---|---|---|
| 1 | El personaje camina y gira | ✅ e2e: 4,42 m con WASD + Shift; joystick 3,88 m |
| 2 | La cámara no atraviesa paredes | ✅ Rayo de anticolisión contra muros (Centro, interiores) y edificios (ciudad); revisado en capturas |
| 3 | Los diálogos funcionan | ✅ e2e (VIVA, jefa de cocina, responsables de hotel y mina) |
| 4 | VIVA conserva su contenido | ✅ Mismos textos (`content/dialogs.ts` sin cambios); e2e verifica la bienvenida |
| 5 | Las misiones anteriores siguen operativas | ✅ Hotel y mina de punta a punta; 6 sectores cargan con sus 7 zonas |
| 6 | Guardado de progreso | ✅ Recarga conserva puntaje 99 (misma clave `previva-save-v1`, compatible con partidas v1) |
| 7 | Minimapa | ✅ Gira con la cámara, muestra brújula, cono de visión y marcadores; revisado en capturas |
| 8 | Texturas ausentes | ✅ Sin errores de carga en consola; texturas procedurales, no hay archivos que puedan faltar |
| 9 | Objetos flotantes o atravesados | ⚠️ Revisión visual por capturas: se corrigieron ventanales dentro del muro, letreros invertidos y personajes hundidos en andenes. Pueden quedar casos menores no detectados |
| 10 | Sombras e iluminación | ✅ Revisado en capturas (Media). Alta no se pudo capturar por lentitud del render por software |
| 11 | FPS en escenas principales | ⚠️ Medido solo sin GPU (ver tabla). **No se verificó el objetivo de 30 FPS en hardware real** |
| 12 | Compilación de producción | ✅ `npm run build` |
| 13 | Capturas antes y después | ✅ `docs/capturas/v2/comparativa-antes-despues.png` |
| 14 | Recursos documentados | ✅ `docs/ASSET_LICENSES.md` |
| 15 | Compatible con Firebase Hosting | ✅ Emulador oficial |

### Rendimiento medido sin GPU (Chromium + SwiftShader, 1280×800)

| Escena | Llamadas de dibujo v2 (antes de agrupar → después) | Triángulos | FPS Baja | FPS Media |
|---|---|---|---|---|
| Centro Vivir Seguros | 441 → 172 | 75 000 | 11 | 2 |
| Ciudad | 241 → 146 | 140 000 | 4 | 1 |
| Hotel | 587 → 210 | 82 000 | 3 | 1 |
| Mina | 239 → 157 | 63 000 | 5 | 2 |

Interpretación honesta: en este entorno todo el render lo hace la CPU, por lo que estas cifras no
representan una GPU real. La v1 (geometría de cajas, sin texturas) daba 48 FPS en Baja en la ciudad con este mismo
render por software; la v2 es mucho más exigente en sombreado por píxel. Medidas aplicadas: agrupación estática
de mallas, instancias, subpasos de movimiento independientes de los FPS, sombreado simplificado y sin mapa de entorno
en Baja, menos edificios de relleno en Baja y resolución adaptativa. **Antes de publicar, pruebe en 2–3 equipos
reales (un portátil con gráficos integrados y un celular de gama media)** activando "Mostrar FPS" en Configuración.

### Tamaño y transferencia

| Concepto | v1 | v2 |
|---|---|---|
| Compilación (comprimida) | 350 KB | 802 KB |
| Modelo del kit urbano | — | 525 KB (141 KB comprimido), solo al entrar a la ciudad |
| Primera visita estimada | ≈ 350 KB | ≈ 800 KB (cota superior: incluye todas las variantes de tipografía, el navegador solo descarga las latinas) |
| Cuota Spark (360 MB/día) | ≈ 1.000 primeras visitas/día | ≈ 460 primeras visitas/día |

### Errores encontrados y corregidos en la v2

1. El personaje avanzaba más lento que el tiempo real con FPS bajos → integración por subpasos.
2. Con calidad Baja el hotel y la mina no se dibujaban (el agua usaba un mapa normal inexistente en el material simplificado).
3. La ventana de la ciudad quedaba dentro del muro, los letreros de patio se leían al revés y los NPC se hundían en andenes elevados.
4. Selector ambiguo en la prueba por el nuevo botón "Asesor (traje corporativo)".

### Limitaciones de la v2

- **Personajes**: son humanos procedurales originales (cuerpo, rostro, manos y animaciones), no modelos riggeados con captura de movimiento. Los personajes CC0 de Quaternius quedaron pendientes porque no se obtuvo permiso para descargarlos desde el entorno (ver `ASSET_LICENSES.md` y `REDISENO_VISUAL.md`).
- **Texturas**: procedurales (Poly Haven no fue accesible). No hay KTX2, porque no se usan texturas descargadas.
- **Kit urbano** de estilo low-poly estilizado (KayKit), coherente pero menos realista que fotogrametría.
- **No se implementó** postprocesado (SSAO o bloom) por su costo; se usan sombras de contacto y emisivos.
- **Archivo único**: `npm run build:single` ya no es totalmente autónomo, porque el modelo de la ciudad requiere servidor HTTP. Sin él, la ciudad funciona pero sin edificios de relleno, autos ni alumbrado.

---

## Versión 1

**Fecha:** 12 de noviembre de 2026 · **Compilación:** `npm run build` (Vite 5, three.js 0.170, React 18)

## Entorno de prueba

- Contenedor Linux sin GPU. Chromium (Playwright) con WebGL por software (ANGLE + SwiftShader).
- La prueba e2e sirve `dist/` con un servidor HTTP estático equivalente a Hosting (archivos + reescritura SPA).
- Validación de `firebase.json` con el **emulador oficial de Firebase Hosting** (firebase-tools 15.0.0, proyecto `demo-previva`, sin iniciar sesión).
- No se probó en celulares ni GPUs físicas: la prueba móvil emula un Pixel 7 (pantalla, táctil y user agent).

## Resultados por requisito (sección 21)

| # | Verificación | Resultado | Evidencia |
|---|---|---|---|
| 1 | El juego inicia | ✅ | e2e “el juego inicia”; `capturas/01-menu.png` |
| 2 | El personaje se desplaza | ✅ | WASD + Shift: ≈ 2,1 m en 1,4 s (con FPS bajos por render por software) |
| 3 | Funciona la cámara | ✅ | Arrastre del mouse: Δyaw −0,80 rad; la cámara se acerca para no atravesar paredes ni edificios |
| 4 | Ingreso a establecimientos | ✅ | Centro → ciudad → hotel → ciudad → mina → ciudad; puertas bloqueadas respetan el desbloqueo |
| 5 | Los NPC responden | ✅ | VIVA, Doña Rocío (cocina), responsables de hotel y mina, peatones de la ciudad |
| 6 | Los riesgos se pueden identificar | ✅ | Hotel 12/12 zonas, mina 15/15 zonas, completadas a través de la interfaz |
| 7 | Las decisiones afectan el puntaje | ✅ | Unitarias: decisión errada, hallazgo omitido y correcciones reducen el total; e2e: 1 corrección = 99/100 |
| 8 | Se puede finalizar cada misión | ✅ hotel y mina de punta a punta · ✅ los 8 sectores con misión perfecta = 100 (unitarias) | Los 6 sectores restantes se cargaron en 3D con sus 7 zonas; su flujo completo se verificó en las pruebas unitarias, no en el navegador |
| 9 | Se generan informes | ✅ | HTML descargado con la aclaración legal: `capturas/ejemplo-informe-hotel.html` |
| 10 | El progreso se guarda | ✅ | Tras recargar, el puntaje 99 persiste (localStorage) |
| 11 | Los menús funcionan | ✅ | M (mapa), I (maletín), Esc (pausa), estaciones del centro, panel de misiones con viaje rápido |
| 12 | Móviles compatibles | ✅ (emulado) | Joystick virtual: ≈ 2,1 m; botón contextual “E” abre la estación; `capturas/11-movil.png` |
| 13 | Sin marcas de aseguradoras | ✅ | `npm run check:brands`: 66 archivos revisados (src, public, dist) |
| 14 | Solo logos autorizados | ✅ | Las únicas imágenes permitidas están en `public/brand/` (vacía hasta recibir los logos) + `favicon.svg` genérico |
| 15 | La compilación genera archivos estáticos | ✅ | `dist/`: 17 archivos, 1,19 MB (350 KB gzip) |
| 16 | Funciona desde un servidor web estático | ✅ | Toda la e2e corre contra `dist/` en un servidor estático |
| 17 | Configuración válida de Firebase Hosting | ✅ | Emulador: `/` → 200 `no-cache`; `/ruta/inexistente` → 200 `index.html` (SPA); `/assets/*.js` → `max-age=31536000, immutable` |
| 18 | Rutas relativas | ✅ | `base: './'`; `index.html` referencia `./assets/...` |

Prueba automatizada: **37/37 verificaciones** (`tests/output/e2e-results.json`), sin errores de JavaScript en la consola.
Pruebas unitarias: **31/31** (`npm test`): integridad de contenidos de los 8 sectores, zonas y NPC dentro de su sala,
puntaje, matriz de riesgo, rutas por puntos y cadena de desbloqueos.

## Otras funciones verificadas

- Sala de entrenamiento: el punto de práctica se evalúa sin afectar puntajes.
- Modo sin 3D (alternativa sin WebGL y accesible): se carga el colegio, se recibe la misión y se abre la inspección.
- Movimiento por puntos: “Ir a → Biblioteca de seguros” desde el mapa lleva al personaje al radio de interacción.
- Insignias “Explorador de Riesgos” y “Guardián del Hotel” otorgadas; XP acumulada (448 XP tras el hotel).

## Rendimiento medido (orientativo)

FPS en la ciudad con Chromium **sin GPU** (render por software, el peor caso):

| Calidad | FPS |
|---|---|
| Baja | 48 |
| Media | 5 |
| Alta | 1 |

Con base en esto, el juego elige **calidad Baja automáticamente** en celulares y cuando detecta
render por software; *Media* usa sombras más baratas (PCF) y *Alta* sombras suaves. En equipos con
GPU se espera un rendimiento mucho mayor, pero **no se midió** en hardware real y **no se promete
60 FPS** en todos los equipos. Recomendación: probar en 2–3 celulares de gama media antes del lanzamiento.

## Tamaño y transferencia (`npm run size`)

| Concepto | Valor |
|---|---|
| Carga inicial (motor 3D, interfaz, ciudad) | 318 KB gzip |
| 8 sectores (descarga al entrar a cada uno) | 32 KB gzip en total |
| Primera visita completa | ≈ 350 KB |
| Visitas siguientes | ≈ 2 KB (caché `immutable`) |

## Errores encontrados y corregidos durante las pruebas

1. **El progreso no se guardaba**: el adaptador de almacenamiento se declaraba después de crear el estado. Corregido y verificado tras recargar.
2. **Ventanas más altas que la pantalla** no permitían ver los botones inferiores. Corregido (`max-height` en unidades de viewport).
3. **Cámara dentro del edificio del Centro** al salir a la ciudad (tinte verdoso). Corregido: los edificios de la ciudad ahora bloquean la cámara.
4. **“Ir a” estaciones del Centro** dejaba al jugador a 2,05 m (fuera del radio de 2 m). Corregido.

## Limitaciones conocidas

- Los **logotipos oficiales no estaban disponibles** en el entorno: se muestra “Vivir Seguros” en texto plano hasta copiarlos a `public/brand/`.
- **Disponibilidad del dominio `*.web.app` no verificada** (la red del entorno bloquea ese host). Ver `DESPLIEGUE_FIREBASE.md`.
- **No se hizo el despliegue** en Firebase: requiere la cuenta y la autorización de Vivir Seguros.
- Celulares probados **solo por emulación**; FPS medidos solo con render por software.
- Los 6 sectores de expansión tienen 6 peligros + 1 buena práctica cada uno (menos contenido que hotel y mina). Su flujo de misión comparte el código ya probado de punta a punta en hotel y mina.
- No se incluye un vehículo conducible (opcional en el requerimiento).
- No se incluye un **paquete SCORM**: solo el adaptador desacoplado, sin probar en un LMS.
- Las referencias normativas requieren **validación profesional** (ver `CONTENIDO_Y_NORMATIVA.md`).
- La accesibilidad se trabajó con teclado, texto grande, reducción de animaciones, movimiento por puntos y modo sin 3D, pero no se hizo una auditoría WCAG formal.

## Cómo repetir

```bash
npm test
```

```bash
npm run build && npm run test:e2e
```

```bash
npm run check:brands && npm run size
```
