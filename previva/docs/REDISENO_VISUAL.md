# Rediseño visual PREVIVA 3D

Rama de trabajo: `rediseno-visual`. Versión anterior conservada en la etiqueta git `v1.0-respaldo`
y en `entregables/v1/PREVIVA-v1.html` (archivo único funcional de la versión 1).

## 1. Auditoría de la versión anterior

| Área | Implementación anterior | Problema |
|---|---|---|
| Motor | three.js 0.170 + React Three Fiber, Vite, TypeScript | Adecuado: se conservó. |
| Personajes | `Avatar.tsx`: cajas con color plano y balanceo de extremidades | Figuras de cubos, sin rostro ni manos, una sola animación. |
| Escenarios | Primitivas (cajas, cilindros) con `MeshStandardMaterial` de color plano y `flatShading` | Sin texturas, sin reflejos, edificios-caja con ventanas dibujadas. |
| Iluminación | Luz hemisférica + direccional + ambiental | Sin mapa de entorno: los materiales no reflejan nada; aspecto plano. |
| Ciudad | Calles planas, edificios-caja, árboles de esfera | Sin andenes, alumbrado, mobiliario ni vehículos creíbles. |
| Centro Vivir Seguros | Sala blanca con quioscos de colores | No parecía una oficina corporativa. |
| Interfaz | Paneles blancos, minimapa fijo al norte, diálogo sin retrato | Funcional pero poco profesional; las ventanas tapaban la escena. |
| Cámara | Tercera persona con interpolación simple y anticolisión | Sin encuadres de conversación ni de inspección. |

Ubicación de sistemas que se conservaron sin cambios de lógica: misiones y contenido (`src/game/content`),
evaluación (`src/game/scoring.ts`), guardado (`src/game/store.ts`, clave `previva-save-v1`),
minimapa (`src/ui/HUD.tsx`), VIVA (`src/game/content/dialogs.ts`), controles (`src/App.tsx`, `src/scene/Player.tsx`).

## 2. Qué se reemplazó y qué se agregó

### Renderizado (`src/scene/environment.tsx`, `textures.ts`, `GameCanvas.tsx`)
- Iluminación basada en imagen sin descargas: `RoomEnvironment` en interiores y cielo físico `Sky` en exteriores, convertidos a mapa de entorno con PMREM.
- 18 superficies PBR procedurales con mapa de color, de normales y de rugosidad.
- Mapeo tonal ACES, espacio de color sRGB, sombras PCF suaves (4096 px en Alta), sombras de contacto bajo los personajes.
- Niebla por distancia según la calidad, resolución adaptativa por FPS y campo de visión configurable.
- Instancias (`InstancedMesh`) para árboles, alumbrado, mobiliario, edificios de relleno, libros, parteluces y andamios.
- Detalle facial que se oculta a más de 30 m (nivel de detalle).

### Personajes (`src/scene/Human.tsx`)
- Esqueleto jerárquico (pelvis, columna, cuello, cabeza, hombros, codos, muñecas, caderas, rodillas, tobillos).
- Cuerpo con proporciones anatómicas (hombre y mujer), rostro (ojos con iris, párpados, cejas, nariz, labios, orejas), manos con pulgar, calzado, cabello (corto, largo, recogido), casco y chaleco reflectivo.
- Atuendos: explorador de campo, asesor con traje y corbata verde institucional, casual, trabajo con EPP, bata y chef.
- Animaciones procedurales con transiciones suaves: reposo con respiración y cambio de apoyo, caminar, correr (inclinación y brazos flexionados), girar en el sitio, interactuar, conversar (gestos, asentimiento, boca), inspeccionar (agacharse), saludar y trabajar; parpadeo y mirada hacia el interlocutor.
- La cadencia de la zancada depende de la velocidad para reducir el deslizamiento de pies.

### Cámara (`src/scene/Player.tsx`)
- Seguimiento con amortiguación exponencial, anticolisión con paredes y edificios, zoom limitado.
- Encuadre de conversación sobre el hombro al hablar con un NPC; cámara de inspección que enfoca el peligro al abrir la inspección.
- Opción "Reducir animaciones y movimientos de cámara" (transiciones instantáneas).

### Centro Vivir Seguros (`src/scene/HQ.tsx`, `furniture.tsx`)
Oficina corporativa con porcelanato, muro de listones de madera con el logotipo (o el nombre en texto si aún no se entrega), recepción curva con LED verde y monitores, lámparas colgantes, ventanales con vista a la ciudad, puerta de vidrio automática, sala de espera (sofás, butacas, mesa de vidrio, tapete, lámpara), sala de capacitación vidriada con pantalla del método, sala de reuniones, oficina de asesores con escritorios y un asesor trabajando, biblioteca de seguros y riesgos, mesa con maqueta 3D de la ciudad, panel de misiones en vivo y plantas que se mecen. VIVA es una asesora con traje corporativo verde que mira al jugador y gesticula al hablar.

### Ciudad (`src/scene/City.tsx`, `buildings.tsx`, `cityKit.tsx`)
Calzadas de asfalto con demarcación, cebras, andenes elevados con bordillo, alumbrado público, semáforos, bancas, arbustos, hidrantes y canecas (KayKit CC0), edificios de relleno KayKit, árboles con copas irregulares, fuente animada, colinas. Edificios de misión con arquitectura propia: hotel con balcones y letrero vertical, clínica con aletas y acceso de urgencias, colegio con cerramiento y bandera, fábrica con cubierta en diente de sierra y chimenea, centro logístico con bodega abovedada, contenedores y camión, comercio con toldos, obra con estructura, andamio, malla y grúa giratoria, y mina con montaña rocosa, bocamina y castillete con rueda. Autos del kit con ruedas que giran y que frenan ante peatones; peatones con atuendos variados y grupos conversando.

### Hotel, mina y demás sectores (`src/scene/Interior.tsx`, `props.tsx`)
Pisos según la sala (mármol, madera, alfombra, baldosa de cocina, piedra de piscina, concreto), muros de estuco, marcos de puerta de madera, lámparas y luz cálida por sala, plantas, cuadros y tapetes automáticos, agua de piscina animada, charcos con reflejo real (piso mojado), camas, sofás, mesas y escritorios detallados. Mina y patios: terreno montañoso irregular, rocas de forma natural, postes de luz, partículas de polvo discretas y trabajadores con EPP. Las zonas de riesgo siguen integradas en el escenario y se descubren explorando.

### Interfaz (`src/ui/*`, `src/styles.css`)
Paneles translúcidos con desenfoque, tipografías Space Grotesk e Inter (incluidas localmente), tarjeta de jugador con anillo de nivel y barra de experiencia, rastreador de misión con objetivos marcables, minimapa que gira con la cámara con cono de visión, brújula e íconos por tipo, indicador de interacción, diálogo con retrato del interlocutor, efecto de escritura, indicador de progreso y opciones numeradas, avisos de logro animados, inspección en panel lateral que deja ver la escena y creador de personaje con hombre o mujer, atuendo y vista previa animada.

### Ambiente
Sonido ambiental sintetizado (tráfico y pájaros en la ciudad, murmullo de oficina, viento en la mina), puertas que se abren, plantas que se mecen, pantallas con contenido, grúa que gira, castillete en movimiento, semáforos y tránsito.

## 3. Cómo incorporar un personaje GLB riggeado (pendiente de descarga)

Los personajes CC0 de Quaternius no se pudieron descargar desde el entorno (ver `ASSET_LICENSES.md`). Para usarlos:

1. Descargue *Universal Base Characters* y *Universal Animation Library* (CC0) desde quaternius.com.
2. Exporte un GLB por personaje con sus animaciones `Idle`, `Walk`, `Run`, `Interact`, `Talk`, `Inspect` y comprímalo (`gltf-transform optimize`).
3. Colóquelo en `public/models/` y regístrelo en `ASSET_LICENSES.md`.
4. Cree un componente con `useGLTF`/`GLTFLoader` + `AnimationMixer` que implemente la interfaz `HumanHandle` (`setSpeed`, `setAction`, `lookAt`, `clearLook`). Como todos los sistemas (jugador, NPC, peatones, VIVA) usan esa interfaz, el reemplazo no requiere cambiar la lógica del juego.

## 4. Ejecución local

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm run preview
```

El juego ya no depende de abrir el HTML desde el explorador de archivos: carga `models/city-kit.glb` y tipografías como archivos aparte, así que debe servirse por HTTP (`npm run dev`, `npm run preview` o Firebase Hosting). `npm run build:single` sigue generando un HTML único para pruebas, pero el modelo de la ciudad se descarga aparte y por eso requiere servidor.

## 5. Versión 2.1 — Interfaz de misión de mundo abierto y misiones urbanas

Referencia solicitada: un video de YouTube que no se pudo abrir desde el entorno de desarrollo (red bloqueada).
Se aplicó la presentación habitual de los juegos de mundo abierto en tercera persona, con diseño original:

| Elemento | Comportamiento |
|---|---|
| Título de misión | "NUEVA MISIÓN" + nombre grande al iniciar, "MISIÓN SUPERADA" / "MISIÓN COMPLETADA" al terminar. Se desvanece solo (4–5 s) o con un clic. No captura los controles. |
| Objetivo | Subtítulo inferior breve ("▸ Inspecciona las zonas…"). Se oculta a los 9 s, se cierra con ✕ y reaparece con la tecla **J**. Se actualiza al registrar peligros y al completar la inspección. |
| Ayuda contextual | Cuadro pequeño arriba a la izquierda la primera vez que se entra a cada tipo de escenario. Se oculta a los 10 s o con ✕. |
| Rastreador | Lista de objetivos que se colapsa a una etiqueta a los 10 s; se expande con clic o J. |
| Diálogos | Formato subtítulo compacto con retrato pequeño, avance automático según el tiempo de lectura, botón continuar y ✕ para cerrar. |
| GPS | Ruta amarilla por las calles en el minimapa hacia el objetivo actual, ícono de destino en el borde y baliza de luz vertical en el mundo 3D. |
| Marcadores | Íconos circulares tipo "blip" (!, ?, ★, ✓) que escalan con la distancia. |
| Inspección | Panel lateral más angosto y sin oscurecer la escena. |

### Misiones urbanas nuevas (`src/game/content/street.ts`)

Se juegan en la calle, sin cambiar de escenario, con el mismo método de 6 etapas, la misma evaluación e informe.

| Misión | Responsable | Zonas | Desbloqueo |
|---|---|---|---|
| Calles Seguras | Diana Ríos, agente de movilidad (plaza del Centro) | Alcantarilla destapada, cable colgante, semáforo peatonal apagado, andamio sobre andén, domiciliario sin SOAT ni casco + 1 reporte falso | Desde el inicio |
| Evento Seguro | Paula Gómez, coordinadora del evento (plaza del Centro) | Tarima sin anclar, planta eléctrica con cables, puesto de comida con gas, vallas bloqueando la salida + punto de primeros auxilios | Tras el Hotel |
| Ruta Escolar Segura | Álvaro Pineda, representante de padres (junto al Colegio) | Cebra borrada, camión que tapa el cruce, andén levantado, transporte escolar informal + señal de zona escolar | Tras Calles Seguras |

Cada misión otorga su propia insignia y aparece en el panel de misiones, en el mapa y en el historial.

### Realismo adicional en la ciudad
Nubes que se desplazan, autos estacionados junto a los andenes y más peatones (6 / 12 / 18 según la calidad).


## 6. Versión 2.2 — Escuela de conducción (ciudad, carretera, retén y SOAT)

### Recorrido
1. **Instructor Carlos Medina** (junto a la avenida, al este de la Clínica): explica las reglas de oro e inicia la lección.
2. **Documentos** (`DocsPanel`): licencia de conducción B1, licencia de tránsito, SOAT (**vencido**), revisión técnico-mecánica (no aplica antes del 6.º año) y cédula. Nota sobre el RUNT.
3. **Oficina de seguros** (escena `aseguradora`, `src/scene/InsuranceOffice.tsx`): la asesora Laura Méndez explica qué atiende y qué **no** cubre el SOAT. Se compra sin mostrar precios ("tarifa regulada"). Después ofrece un **seguro de autos voluntario de "una aseguradora aliada"**: coberturas habituales "según la póliza", deducibles y exclusiones. **No aparece ningún nombre ni logo de aseguradora**; `tests/check-brands.mjs` lo verifica.
4. **Vehículo** (`src/scene/PlayerCar.tsx`): F para subir y bajar, B cinturón, L luces, Z/C direccionales, W/S/A/D y Espacio. Física tipo bicicleta con colisiones contra edificios, frenado automático ante peatones (nunca hay atropellos) y cámara de persecución.
5. **Ciudad** (`src/scene/cityDrive.tsx`): semáforos con fases por eje en las 4 intersecciones centrales, PARE con línea de pare en las demás, 50 km/h en general y 30 km/h en la zona escolar. El tránsito de IA circula por la derecha, respeta semáforos y PARE y guarda distancia.
6. **Carretera** (escena `carretera`, `src/scene/Highway.tsx`, `src/game/highway.ts`): vía de doble sentido de 4,6 km entre montañas y cafetales, con bermas, defensas, línea amarilla continua en curvas y señales de 90/60/30 km/h.
7. **Retén** (`RetenPanel`): el agente pide los documentos; el jugador elige los correctos (la póliza voluntaria y la factura no son exigibles). Luego viene la prueba de alcoholemia (mantener presionado para soplar) con la tabla de grados de la Ley 1696 de 2013.
8. **Informe** (`DriveReportPanel`): puntaje sobre 100 (cada infracción resta puntos) e insignia **Conductor Responsable** con 80 o más y el retén atendido.

### Avisos de infracción
Aparecen arriba a la derecha y se ocultan solos a los 8 s; también se cierran con ✕. Muestran qué pasó, por qué es peligroso y la norma. No bloquean la vista ni los controles.

### Normas usadas (verificadas por búsqueda web; validar con el área jurídica)
- Ley 769 de 2002 (Código Nacional de Tránsito): semáforo, PARE, cinturón, carril derecho, andenes, prelación del peatón, agentes de tránsito.
- Ley 2251 de 2022: 50 km/h en vías urbanas y 30 km/h en zonas escolares y residenciales.
- Ley 1696 de 2013: grados de alcoholemia (cero: 20–39; primero: 40–99; segundo: 100–149; tercero: 150 o más mg de etanol/100 ml) y sanciones según grado y reincidencia.
- SOAT: obligatorio, atiende a las víctimas (gastos médicos, incapacidad, muerte, transporte) y no cubre daños materiales. No se inventan valores ni topes.
- En carretera se usan los límites señalizados (90 y 60 km/h). Llevar las luces encendidas se presenta como recomendación, no como obligación legal.


## 7. Versión 2.3 — Ciudad moderna, emergencias y aseguradoras ficticias

### Corrección: pantalla congelada o verde al subir al carro
**Causa:** el auto del jugador dependía del modelo 3D descargable de la ciudad (`city-kit`). Mientras ese archivo cargaba, o si fallaba (pasa con frecuencia en el artefacto web, donde se usa el JSON de respaldo, que es más pesado), el auto no se dibujaba. Además, la cámara dejaba de actualizarse y quedaba fija mirando a cualquier lado: el pasto o un muro.

**Solución:** todos los vehículos se generan ahora por código (`src/scene/vehicles.tsx`), sin descargas. La física y la cámara de persecución funcionan siempre. Una prueba automática verifica que, al subir, la cámara quede detrás del auto.

### Vehículos y tránsito
- **Modelos procedurales** con carrocería extruida, guardabarros, ruedas con rin que giran, luces y rótulos: automóvil, hatchback, camioneta, taxi amarillo con franja de cuadros, bus urbano, platón, **Policía**, **Agentes de tránsito**, **Ambulancia**, **Bomberos** (con escalera) y **Defensa Civil**. Las barras de luces parpadean.
- **Tránsito:**
  - 10 rutas que cubren toda la retícula, con 10 a 26 vehículos según la calidad.
  - Los vehículos circulan por la derecha y respetan semáforos y PARE.
  - Las emergencias con sirena cruzan despacio con precaución, y los demás se orillan para cederles el paso.
- **Sirena** sintetizada (Web Audio), con volumen según la distancia.
- **Nueva infracción educativa:** no ceder el paso a un vehículo de emergencia (Ley 769 de 2002, art. 64). El juego avisa cuando la emergencia viene detrás.

### Ciudad moderna (`src/scene/cityLife.tsx`)
- **36 locales comerciales** con vitrina iluminada, productos, toldo a rayas, letrero y dos o tres pisos de vivienda con balcones. Todos los nombres son ficticios: panadería, droguería, café, ferretería, óptica, heladería, etc.
- **Centro Comercial Guayacán Plaza:** fachada de vidrio, marquesina, claraboya, plazoleta y parqueadero con autos.
- **Torres de vidrio** en los bordes este y oeste, con ventanas iluminadas al azar.
- **Más personas:**
  - Hasta 28 peatones caminando y unas 40 personas frente a las vitrinas o conversando.
  - Los personajes lejanos se ocultan automáticamente, para cuidar el rendimiento.
- **Más luz de relleno** (los personajes ya no se ven como siluetas negras a contraluz) y menos neblina.

### Aseguradoras ficticias (`src/game/content/insurers.ts`)
Seis compañías inventadas, cada una con su color y un portafolio que representa un *tipo* de aseguradora del mercado colombiano. No llevan logos ni nombres reales, y sus productos son genéricos:

| Aseguradora (ficticia) | Perfil | SOAT | Autos |
|---|---|---|---|
| Ceiba Seguros | Integral: generales, personas, salud y riesgos laborales | Sí | Sí |
| Arrayán Seguros Generales | SOAT, cumplimiento y responsabilidad civil | Sí | Sí |
| Frailejón Riesgos Laborales y Vida | Riesgos laborales y seguros de personas | No | No |
| Guadua Seguros Cooperativos | Pymes, hogar y sector solidario | Sí | Sí |
| Orquídea Seguros de Personas | Vida, salud y accidentes | No | No |
| Cordillera Seguros Empresariales | Ingeniería, maquinaria, transporte, RC profesional, ambiental y ciber | No | No |

- **Ubicación en el juego:**
  - Las oficinas están en la manzana de la Clínica, junto a la escuela de conducción.
  - Cada una tiene su propia oficina interior: letrero, colores y asesor.
  - Donde no se expide SOAT, la oficina lo indica y dice dónde comprarlo.
- **Comparador:**
  - Hay un comparador de portafolios (pausa → *Aseguradoras (ficticias)*, o desde la biblioteca de seguros).
  - Incluye la aclaración de que son entidades inventadas.
- **Revisión de marcas:** `tests/check-brands.mjs` y la prueba unitaria `insurers.test.ts` verifican que no aparezca el nombre de ninguna aseguradora real.

### Personajes más realistas (`src/scene/Human.tsx`)
- Sombreado de volumen (oclusión ambiental por vértice) y material de piel y tela más mate, menos plástico.
- Rodillas y codos continuos y piernas más proporcionadas.
- Cabello con flequillo y patillas; nuevos estilos **rizado** y **rapado**; **barba** opcional.
- Ojos con iris de color y párpados; cinturón con hebilla; manga corta con brazo descubierto en ropa casual.


## 8. Versión 2.4 — Logos oficiales, sonido y realismo

- **Logos oficiales de Vivir Seguros**, entregados el 18 de noviembre de 2026 (`public/brand/`).
  - **Usos:**
    - **Horizontal:** menú, barra superior del juego (sobre una placa blanca), pantalla de carga, informes, fachada y muro de recepción del Centro.
    - **Vertical:** tótem de acceso en la entrada, por ambas caras.
    - **Versión "Ltda N.E.G":** archivada, sin uso.
  - **Procesamiento:**
    - No se redibujaron ni deformaron.
    - Solo se volvió transparente el fondo exterior y los huecos de las letras, y se redujo el tamaño.
    - Se conserva el interior blanco del círculo.
- **Sirena:**
  - Volumen máximo unas 6 veces menor, tono senoidal filtrado (menos estridente) y alcance de 60 m.
  - Se silencia junto con el sonido ambiental en Configuración.
- **Realismo:**
  - **Postproceso** en calidad Media y Alta: oclusión ambiental (GTAO), con sombras de contacto en esquinas, bajo autos y personas, y un resplandor suave solo en luces y letreros.
  - **Árboles** con copas de varios racimos, textura de hojas con borde irregular, sombreado de volumen y troncos con ramas.
  - **Autos** con pintura de barniz (clearcoat) y vidrios que reflejan el cielo.
  - **Exposición** ajustada, con menos luz plana.


## 9. Versión 2.5 — Rostros naturales, accidentes escolares, metro, recicladores y vendedores

- **Rostros con facciones naturales** (`Human.tsx`):
  - Frente, arco superciliar, pómulos, mandíbula y mentón (más suaves en mujeres); tabique, punta y aletas de la nariz; labios superior e inferior con color propio.
  - Cejas en arco; ojos con esclerótica, iris de color según el tono de piel, pupila, brillo y párpados superior e inferior, más pestañas en mujeres.
  - Orejas con concha, cuello más corto y hombros menos abultados.
  - Laboratorio de revisión: `?lab=rostros`.
- **Entorno de accidentes escolares (misión urbana "Recreo Seguro")**:
  - Patio del colegio con placa, cancha múltiple, malla, columpios y niños uniformados jugando (de 3 a 10 según la calidad).
  - Seis zonas: rodadero con baranda rota sobre piso duro, arco de fútbol sin anclar, gradas sin baranda, piso mojado en los lavamanos, malla rota junto a la calle y, como buena práctica, el punto de primeros auxilios.
  - Ramos asociados: accidentes personales estudiantiles, RC, ARL para docentes y SOAT.
- **Metro elevado de Bogotá (Línea 1)**:
  - Viaducto sobre la avenida occidental, con pilas y vigas cabezal.
  - Estación "Distrito Vivir" con andenes, línea amarilla, cubierta, torre de acceso y puente.
  - Dos trenes de 3 vagones que se detienen 9 s en la estación.
  - Un guía de cultura ciudadana da consejos de seguridad.
  - Es un nombre genérico, sin logos oficiales.
- **Recicladores de oficio**:
  - Dos recicladores recorren las aceras empujando su carreta y explican que pueden afiliarse a una ARL como independientes o por medio de su organización.
  - La misión **"Trabajo Informal Protegido"** (líder: Rosa Elvira) incluye:
    - vidrio roto sin guantes;
    - carreta en contravía sin reflectivos;
    - cilindro de gas junto a la freidora;
    - carga pesada de un vendedor de tinto;
    - conexión eléctrica ilegal de un puesto de minutos;
    - como buena práctica, una recicladora con ARL al día.
- **Vendedores ambulantes** (con diálogo):
  - Frutas (mango biche), tinto junto al metro, arepas en la plazoleta del centro comercial, y minutos y recargas.
  - Cada uno comparte una práctica segura y su afiliación como independiente.
- **Ubicación en la HUD:** "Bogotá D.C. · Distrito Vivir".

**Normas citadas** (validar con el área jurídica):
- Ley 1562 de 2012.
- Decreto 1563 de 2016: afiliación voluntaria de independientes, individual o colectiva. Está compilado en el Decreto 1072 de 2015, y el Ministerio del Trabajo menciona a los vendedores ambulantes entre los beneficiarios.
- Decreto 596 de 2016: recicladores de oficio.
- Anuncio del Gobierno sobre un modelo de afiliación a la ARL a través de las organizaciones de recicladores. Se presenta como "verifica la norma vigente".
- Ley 1620 de 2013 y NTC 4595 (infraestructura escolar).


## 10. Versión 2.6 — Viajar en metro y centro comercial con interior

- **Metro (escenario `metro`, `src/scene/MetroScene.tsx`)**:
  - Tres estaciones en la Línea 1, sobre el viaducto x = -90: **Guayacán Plaza** (junto al centro comercial), **Distrito Vivir** y **Colegio Nuevo Horizonte**. Cada una tiene en la ciudad su andén, su cubierta y su torre de acceso con puerta.
  - **Andén elevado:** desde ahí se ve la ciudad abajo. Tiene línea amarilla, pantallas con la cuenta regresiva del próximo tren, bancas, pasajeros esperando y un guía de cultura ciudadana.
  - **Llegada del tren:** frena hasta detenerse y abre las puertas corredizas. Con **E** se aborda y se elige el destino.
  - **Viaje:** dentro del vagón, con sillas, barras e indicador de próxima estación. La ciudad y el viaducto pasan por las ventanas y se anuncia la llegada. El jugador baja en la estación de destino y sale a la calle por las escaleras.
  - **Seguridad:** si el jugador pasa la línea amarilla con el tren en movimiento, aparece una advertencia.
  - **Trenes de la ciudad:** se detienen en las tres estaciones.
- **Centro comercial (escenario `centrocomercial`, `src/scene/MallInterior.tsx`)**:
  - Se entra por la puerta principal de Guayacán Plaza.
  - Dos niveles alrededor de un atrio con claraboya, baranda de vidrio y fuente.
  - Unos 22 locales con vitrina iluminada (nombres ficticios), escaleras eléctricas, kiosco y plazoleta de comidas con mesas y personas.
  - Compradores caminando: de 4 a 12 según la calidad.
  - **Punto de asesoría Vivir Seguros** con el logo oficial. La asesora abre la biblioteca de seguros o el comparador de aseguradoras ficticias.
  - **Seguridad:** brigadista de emergencias (evacuación, niños perdidos, escaleras eléctricas), guarda de seguridad, salidas de emergencia, extintores, plano de evacuación y punto de encuentro.


## 11. Versión 2.7 — Viaje de un minuto con vista de la ciudad y locales visitables

- **Viaje en metro** (`src/scene/MetroRide.tsx`):
  - Dura **60 segundos** (con reloj real) y tiene una **parada intermedia**. Si se viaja entre los extremos, para en la estación del medio; si no, en "Parque Central".
  - **Por las ventanas se ve la ciudad**, generada por tramos de 100 m que se reciclan: avenida con carros y buses en movimiento, locales con vivienda, torres de vidrio, parques de barrio, árboles, las pilas del viaducto y, al fondo, los **cerros orientales**.
  - El vagón tiene pasajeros de pie y sentados, sillas, barras, asientos preferenciales y un letrero de próxima estación.
  - Se puede **mirar alrededor** arrastrando el mouse o con Q/R; la vista se acerca a la ventana hacia la que se mira.
  - Un **indicador en pantalla** muestra la línea, la próxima estación, el tiempo restante y una barra de progreso.
- **Locales visitables en el centro comercial** (`src/scene/mallStores.tsx`):
  - Hay 11 locales con puerta, interior y personal.
  - **Tiendas:** droguería (medicamentos con fórmula y riesgos de una farmacia), ropa (probadores, riesgo de incendio, multirriesgo y lucro cesante), óptica (gafas de seguridad, regla 20-20-20), celulares (protección de datos, ciberseguro) y panadería (quemaduras, ARL, multirriesgo).
  - **Aseguradoras ficticias:** Ceiba, Arrayán y Orquídea. El asesor abre la oficina de esa aseguradora: SOAT, seguro de autos, portafolio y comparador.
  - **Consultorios:** medicina general (EPS, seguros complementarios y reporte de accidentes a la ARL), odontológico (bioseguridad y RC profesional) y laboratorio clínico (riesgo biológico y ARL).


## 12. Versión 3.0 — Siniestros y asesoría (el seguro en acción)

**Motor de siniestros** (`src/game/claims.ts`): liquida cada pérdida según la póliza.
- **Estado:** al día, vencida (sin contrato vigente, no paga) o inexistente.
- **Exclusiones**, por ejemplo conducir bajo efecto del alcohol.
- **Garantías incumplidas**, por ejemplo extintores o cerraduras.
- **Infraseguro:** regla proporcional cuando el valor asegurado es menor que el real.
- **Deducible:** porcentaje con un mínimo.
- **Quién paga si no hay seguro:** el responsable, los propietarios o la ADRES con recobro.
- Valores ilustrativos en pesos.

**1. Siniestro vial en la vía pública** (`src/scene/accidentScene.tsx`, avenida norte). Un carro choca con un motociclista domiciliario, que queda herido en la calzada. El procedimiento se hace en el sitio:
1. Asegurar la escena: luces de parqueo y triángulos.
2. Verificar heridos sin moverlos (con heridos ya no es un choque simple).
3. Llamar al 123.
4. Llega la ambulancia: **aquí empieza a actuar el SOAT**, que paga la atención de la víctima sin importar la culpa. Si no hay SOAT o está vencido, atiende la ADRES y luego cobra al propietario.
5. Llega el agente de tránsito: IPAT, alcoholemia y verificación del SOAT en el RUNT.
6. Aviso a la aseguradora: **aquí empieza a actuar el seguro de autos** (asistencia, grúa, responsabilidad civil y daños), con pruebas y sin aceptar responsabilidad en el sitio.
7. Liquidación comparada entre seis escenarios: todo al día, SOAT vencido, sin seguro de autos, seguro de autos vencido, sin ningún seguro y conductor con alcohol. Incluye las consecuencias legales de cada uno.

Se encuentra en el mapa como **"Siniestro vial (práctica)"** y se puede repetir. Insignia: **Gestor de Siniestros**.

**2. Siniestros de las misiones** (`src/game/content/missionClaims.ts`). Desde el informe de cada misión, "¿Y si ocurre el siniestro?" muestra el evento **en su escenario**, con fuego, humo o polvo y sacudida en el lugar del peligro.
- **Los eventos, uno por misión (13):**
  - incendio en la cocina del hotel;
  - derrumbe en la mina;
  - caída de altura en la obra;
  - columpio roto en el colegio;
  - volcamiento del camión;
  - incendio en la bodega de la fábrica;
  - caída de un paciente en la clínica;
  - hurto en el comercio;
  - alcantarilla destapada;
  - corto circuito en el evento;
  - ruta escolar informal;
  - arco de fútbol que se vuelca;
  - atropellamiento de un reciclador.
- **Cómo se liquida:**
  - Los seguros que el jugador eligió en la misión se consideran contratados; los demás aparecen como "No tiene".
  - Si propuso controles para ese peligro, la pérdida se reduce (valor de la prevención) y se cumple la garantía.
  - Se puede comparar con las pólizas vencidas.

**3. SOAT falso y vencimiento.** Un vendedor callejero ofrece un "SOAT barato".
- Los documentos del vehículo y el agente del retén lo verifican en el RUNT: no registra, no hay cobertura, hay multa e inmovilización, y puede haber consecuencias penales.
- El SOAT legítimo muestra que es vigente por un año y que debe renovarse.

**4. Agencia Vivir Seguros.** El asesor senior Hernán Ruiz, en el Centro, presenta cinco clientes:
- una familia con apartamento en propiedad horizontal;
- una tienda de barrio (infraseguro);
- un transportador (el SOAT no cubre la carga);
- una copropiedad (Ley 675);
- una asociación de recicladores (ARL colectiva y microseguros).

El jugador elige los ramos imprescindibles y los recomendables y responde una pregunta clave. Insignia: **Asesor Integral**.

**5. Simulacro de sismo.** Desde el mapa:
1. La ciudad tiembla, con sacudida de cámara y polvo.
2. El jugador aplica "agáchate, cúbrete y sujétate" y evacúa al punto de encuentro.
3. Liquidación de la copropiedad: bienes comunes obligatorios (Ley 675), infraseguro, deducible de terremoto y seguro de hogar.

**6. Microseguros.** Aparecen en el caso de los recicladores, en el siniestro del reciclador y en los diálogos: accidentes personales, exequias y vida grupo de bajo costo.

**7. Mi protección personal.** Desde la pausa o el mapa, el jugador arma su protección (lo obligatorio y lo voluntario, con costo mensual ilustrativo) y simula un año de imprevistos con y sin seguros.

**Normas citadas (validar con el área jurídica):**
- ADRES y el recobro al propietario de un vehículo sin SOAT (Decreto 780 de 2016).
- Choque simple sin heridos y uso del IPAT (Ley 2251 de 2022 y circular del Ministerio de Transporte).
- Ley 675 de 2001, art. 15.
- Código de Comercio: aviso oportuno del siniestro, demostración de la ocurrencia y la cuantía, plazo de pago e infraseguro. No se pudo consultar el texto oficial desde el entorno de desarrollo; los artículos se presentan como principios generales.
- Ley 1696 de 2013 (alcohol).
