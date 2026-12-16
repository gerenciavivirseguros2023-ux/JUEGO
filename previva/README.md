# PREVIVA — Videojuego 3D de riesgos y seguros · Vivir Seguros

> **Explora · Identifica · Previene · Protege** — *¡Contigo siempre!*

PREVIVA es un videojuego web 3D de rol y exploración en tercera persona. El jugador es un
**Explorador de Riesgos de Vivir Seguros** que recorre una ciudad colombiana ficticia, entra a
empresas, conversa con personajes, identifica peligros, valora riesgos, elige controles
preventivos y relaciona soluciones de protección (ramos de seguros genéricos, sin marcas).

Es una aplicación **100 % estática** (debe servirse por HTTP: `npm run dev`, `npm run preview` o Firebase Hosting): no necesita servidor propio, base de datos, claves de IA ni
servicios de pago. Está preparada para **Firebase Hosting en el plan gratuito Spark**.

> Simulación educativa. No constituye una inspección oficial, cotización, asesoría jurídica ni
> garantía de cobertura. Vivir Seguros es una agencia de intermediación de seguros; no es una
> entidad aseguradora ni garantiza el pago de siniestros.

## Nombre

| Propuesta | Origen | Valoración |
|---|---|---|
| **PREVIVA** ✅ | *Prevención* + *Vivir* | 7 letras, fácil de pronunciar, une el propósito con la marca Vivir Seguros. |
| VIGÍA VS | “Vigía” (quien observa y alerta) | Buen concepto, pero la tilde y el espacio complican la URL. |
| RUTAVIVA | “Ruta” + “Vivir” | Suena a movilidad; encaja menos con hoteles, minas o clínicas. |

Una búsqueda web no mostró una marca evidente “Previva” en Colombia, pero **no sustituye** una
consulta formal en la Superintendencia de Industria y Comercio (SIC) antes de registrarla.
Ver [docs/DESPLIEGUE_FIREBASE.md](docs/DESPLIEGUE_FIREBASE.md) para elegir y verificar el
identificador de Firebase (no se pudo comprobar la disponibilidad desde el entorno de desarrollo).

## Versión 2 — Rediseño visual

Personajes humanos con rostro, manos y animaciones (reposo, caminar, correr, girar, interactuar, conversar e inspeccionar), Centro Vivir Seguros como oficina corporativa, ciudad con andenes, alumbrado, autos y peatones, materiales PBR con reflejos, cámara cinematográfica (conversación e inspección), interfaz translúcida con minimapa orientado y diálogos con retrato. Detalles en [docs/REDISENO_VISUAL.md](docs/REDISENO_VISUAL.md), licencias en [docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md) y comparación en `docs/capturas/v2/comparativa-antes-despues.png`. La versión 1 queda en la etiqueta `v1.0-respaldo`.

**v2.1:** avisos de misión al estilo mundo abierto (título que se desvanece, objetivos temporales cerrables con ✕ y reabribles con **J**, ayuda contextual, GPS en el minimapa y baliza de luz) y **3 misiones urbanas** nuevas: Calles Seguras, Evento Seguro y Ruta Escolar Segura.

## Inicio rápido

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run build      # compilación de producción en dist/
npm run preview    # servir dist/ localmente
```

## Qué incluye

- **Taller Posipedia para madres comunitarias** (v3.4): en el Hogar Comunitario Los Girasoles (se llega desde el
  Centro Vivir Seguros o con el botón 🎓 del mapa) la jugadora ayuda a Doña Marleny a inscribirse en el curso
  virtual de 50 horas del SG-SST: buscar el curso en Posipedia (Edúcate → cursos virtuales → Cursos del SG-SST 20 y 50
  horas → Ver más → Inscríbete), ordenar las cuatro secciones del formulario, llenarlo con datos ficticios, detectar el
  correo mal confirmado, enviar y reconocer las dos señales de confirmación. Sigue las etapas y tiempos del taller,
  termina con los enlaces oficiales y una guía imprimible. Es una simulación: no recoge datos reales.

- **Las 32 capitales de Colombia** (v3.3): Bogotá, Barranquilla y las otras 30 capitales departamentales, con
  selector de ciudad (al crear el personaje, desde el mapa o en el punto de viajes de cada ciudad). Cada capital tiene
  sus sitios emblemáticos (por ejemplo, Cristo Rey y el Gato del Río en Cali; Metrocable y Plaza Botero en Medellín;
  la catedral sobre el Atrato en Quibdó; el volcán Galeras en Pasto; la Torre del Reloj y las murallas en Cartagena),
  su entorno (río, mar, montaña, volcán, selva o sabana), su clima, su gente y tres personajes con lecciones de
  prevención y seguros según los riesgos del lugar. La **guía amarilla** (minimapa, baliza y mapa) lleva a la siguiente
  parada o al destino que se elija en el mapa. Insignia *Viajero por Colombia* al visitar 10 ciudades.
- **Barranquilla** (v3.2), con viaje entre ciudades desde el mapa o el punto de viajes.
  Barranquilla tiene el Gran Malecón sobre el río Magdalena, el puerto con grúas y contenedores, el Paseo
  Bolívar, el mercado público con ventas informales, una calle de arroyo con aguacero simulado, la Ventana
  al Mundo, el C.C. Brisas del Caribe y oficinas de aseguradoras. En la bodega de **Terminal Caribe
  Logística** (empresa ficticia) se vive un accidente de trabajo y la gestión con la ARL. La **Ruta
  Barranquilla** (10 paradas) da la insignia *Explorador del Caribe*.

- **Ciudad 3D abierta** con avenidas, cebras, semáforos, señales, árboles, colinas, nubes,
  peatones con rutas predefinidas y vehículos que **frenan ante las personas** (sin atropellos).
- **Centro Vivir Seguros** (punto de inicio): recepción con **VIVA — tu guía de prevención**,
  sala de entrenamiento con puntos de práctica, mapa de sectores, panel de misiones, biblioteca
  de riesgos, biblioteca de soluciones aseguradoras, panel de desempeño e historial de visitas.
- **8 mundos jugables**, cada uno un módulo de datos independiente con carga progresiva:

| Mundo | Misión | Zonas (peligros + buenas prácticas) |
|---|---|---|
| Hotel | Hotel en Alerta | 10 + 2 |
| Mina | Operación Minera Segura | 13 + 2 |
| Construcción | Obra Segura | 6 + 1 |
| Colegio | Comunidad Educativa Protegida | 6 + 1 |
| Transporte | Ruta Segura | 6 + 1 |
| Fábrica | Producción Protegida | 6 + 1 |
| Clínica | Protección Integral | 6 + 1 |
| Comercio | Negocio Seguro | 6 + 1 |

- **Escuela de conducción** (v2.2): el jugador habla con el instructor, revisa los documentos,
  compra el **SOAT** en una oficina de seguros genérica (que además ofrece un seguro de autos
  voluntario, sin ninguna marca), conduce por la ciudad con **semáforos, señales de PARE y
  límites de 50/30 km/h** y luego por una **carretera de montaña** con límites de 90/60 km/h,
  línea amarilla continua y un **retén** con revisión de documentos y prueba de alcoholemia.
  Cada error (velocidad, semáforo en rojo, PARE, cinturón, direccionales, contravía, andén,
  choque, adelantar en línea continua, peatones, SOAT vencido) se explica con la norma colombiana.
- **Ciudad moderna** (v2.3):
  - 36 locales comerciales y el Centro Comercial Guayacán Plaza, torres de vidrio y gente en las aceras.
  - Tránsito con taxis, buses, **ambulancias, bomberos, policía, agentes de tránsito y Defensa Civil** con luces y sirena.
  - **Seis aseguradoras ficticias** con oficinas y portafolios, más un comparador. No usan nombres ni logos reales.
- **Bogotá D.C.** (v2.5):
  - Metro elevado (Línea 1) con trenes y estación.
  - Patio escolar con la misión **"Recreo Seguro"** sobre accidentes escolares.
  - Recicladores de oficio y vendedores ambulantes, con la misión **"Trabajo Informal Protegido"** sobre su derecho a la ARL.
  - Personas con facciones naturales.
- **Metro y centro comercial** (v2.6–2.7): viaje de un minuto viendo la ciudad por la ventana; locales visitables (tiendas, aseguradoras ficticias y consultorios).
  Antes (v2.6): se aborda el metro elevado y se viaja entre 3 estaciones; el Centro Comercial Guayacán Plaza tiene interior de dos niveles con locales, plazoleta de comidas y un punto de asesoría Vivir Seguros.
- **Siniestros y asesoría** (v3.0):
  - Accidente de tránsito en la vía pública con todo el procedimiento: dónde empiezan a actuar el SOAT y el seguro de autos, y qué pasa si estaban vencidos o no existían.
  - Siniestros de cada misión en su escenario.
  - SOAT falso con verificación en el RUNT.
  - Agencia con 5 clientes.
  - Simulacro de sismo (Ley 675).
  - Microseguros y "Mi protección personal".
- **Método de 6 etapas** en cada misión: Explorar → Identificar → Valorar → Prevenir → Proteger → Informar.
- **Puntaje 0–100** por misión (aprobación 80), XP, niveles, insignias y zonas desbloqueables.
- **Informe por empresa** imprimible y descargable como HTML autónomo, con logo (si está
  disponible) y la aclaración legal obligatoria.
- **Biblioteca de 26 ramos** genéricos, cada uno con riesgos, ejemplo, qué protege, prevención
  vs. transferencia, posibles exclusiones y advertencias; diferencia obligatorios y voluntarios.
- **Controles**: PC (WASD, mouse, E, M, I, Esc, Shift, Q/R), celular (joystick virtual, cámara
  táctil, botones contextuales) y **movimiento por puntos** (accesibilidad).
- **Modo sin 3D**: alternativa accesible y para equipos sin WebGL, con las mismas misiones.
- **Persistencia local** (localStorage) y **adaptador SCORM 1.2 desacoplado** para un futuro paquete LMS.
- Sonidos sintetizados con Web Audio API (sin archivos de audio).

## Logotipos (pendiente de entregar)

Los archivos de marca no estaban en el entorno de desarrollo. Copie las versiones oficiales,
**sin modificarlas**, en `public/brand/` con estos nombres (ver `public/brand/LEEME.txt`):

- `logo-fondo-claro.png` — para fondos blancos/claros.
- `logo-fondo-oscuro.png` — para fondos verdes/oscuros, si el manual define esa variante.

Mientras no existan, el juego muestra “Vivir Seguros” en texto plano (no un logo redibujado).
El logo se escala manteniendo sus proporciones originales.

## Documentación

- [Manual de instalación](docs/INSTALACION.md)
- [Manual de despliegue gratuito en Firebase Hosting](docs/DESPLIEGUE_FIREBASE.md)
- [Cómo ampliar el juego (nuevos sectores, contenidos, LMS)](docs/AMPLIAR.md)
- [Informe de pruebas](docs/INFORME_PRUEBAS.md)
- [Referencias normativas y criterios de contenido](docs/CONTENIDO_Y_NORMATIVA.md)
- [Rediseño visual v2](docs/REDISENO_VISUAL.md)
- [Licencias de recursos gráficos](docs/ASSET_LICENSES.md)

## Estructura

```
src/
  game/              lógica pura (sin 3D): tipos, puntaje, modelo de riesgo, estado, informes, LMS
    content/         contenido educativo: seguros, diálogos, práctica y sectors/<mundo>.ts
  scene/             escenas 3D (React Three Fiber): ciudad, centro, interiores, jugador, objetos
  ui/                interfaz: HUD, minimapa, paneles, inspección, informes, menús, modo sin 3D
tests/               e2e en navegador real, verificación de marcas, informe de tamaño
public/brand/        ÚNICA ubicación permitida para logos (oficiales de Vivir Seguros)
firebase.json        Hosting estático (dist/, SPA, caché de recursos versionados)
```

## Scripts

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Verificación de tipos + compilación estática en `dist/` |
| `npm test` | Pruebas unitarias (contenido, puntaje, geometría, desbloqueos) |
| `npm run test:e2e` | Prueba de punta a punta en Chromium sobre `dist/` (requiere Playwright) |
| `npm run check:brands` | Verifica que no haya marcas de aseguradoras ni imágenes fuera de `public/brand` |
| `npm run size` | Tamaño de la compilación y estimación de transferencia por sesión |
