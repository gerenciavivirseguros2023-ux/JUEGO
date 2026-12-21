# Recursos gráficos, sonoros y tipográficos — origen y licencias

Revisado el 14 de noviembre de 2026. Cada recurso se verificó individualmente. Ningún recurso
proviene de GTA, Rockstar Games ni de otros videojuegos comerciales. No hay logotipos de aseguradoras.

## Recursos externos incluidos en el proyecto

| Recurso | Archivo en el proyecto | Origen | Licencia | Atribución |
|---|---|---|---|---|
| KayKit City Builder Bits 1.0 (edificios de relleno, autos, alumbrado, semáforos, bancas, arbustos, hidrantes, canecas, tanque de agua) | `public/models/city-kit.glb` | Kay Lousberg — repositorio público `github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0` (www.kaylousberg.com) | **CC0 1.0** (dominio público). El archivo LICENSE del paquete dice: "free to use in personal, educational and commercial projects". | No obligatoria. Se agradece: *KayKit City Builder Bits por Kay Lousberg (www.kaylousberg.com)*. |
| Tipografía Inter (variable) | `node_modules/@fontsource-variable/inter` → `dist/assets/*.woff2` | Rasmus Andersson, paquete npm `@fontsource-variable/inter` | SIL Open Font License 1.1 | Incluida la licencia OFL en el paquete. |
| Tipografía Space Grotesk | `node_modules/@fontsource/space-grotesk` → `dist/assets/*.woff2` | Florian Karsten, paquete npm `@fontsource/space-grotesk` | SIL Open Font License 1.1 | Incluida la licencia OFL en el paquete. |

### Cómo se procesó el kit KayKit

Se tomaron 22 modelos glTF del paquete original (sin modificar su diseño) y se combinaron en un
solo GLB con `@gltf-transform` (deduplicación, eliminación de datos no usados y cuantización de
vértices `KHR_mesh_quantization`). Tamaño: 525 KB (≈141 KB comprimido con gzip). La textura es la
paleta original de 1024×1024 del paquete (20 KB).

## Recursos generados por el proyecto (licencia propia de Vivir Seguros)

| Recurso | Cómo se genera |
|---|---|
| Personajes humanos (jugador, VIVA, NPC, peatones) y sus animaciones (reposo, caminar, correr, girar, interactuar, conversar, inspeccionar, saludar, trabajar) | Procedural en `src/scene/Human.tsx`: esqueleto jerárquico, geometría de cuerpo, rostro, manos, cabello y vestimenta; animación procedural con mezcla de estados. |
| Mobiliario y arquitectura (sofás, sillas, escritorios, monitores, plantas, lámparas, estanterías, vidrios, puertas automáticas, ventanales, recepción curva, mesa-maqueta) | Procedural en `src/scene/furniture.tsx` y `src/scene/HQ.tsx`. |
| Fachadas de los edificios de misión y del Centro Vivir Seguros | Procedural en `src/scene/buildings.tsx`. |
| Vehículos (particulares, taxi, bus, Policía, Tránsito, Ambulancia, Bomberos, Defensa Civil) | Procedural en `src/scene/vehicles.tsx` (desde la v2.3 reemplazan a los autos del kit en el tránsito y el vehículo del jugador). |
| Locales comerciales, centro comercial, torres de vidrio y paraderos (nombres de negocios ficticios) | Procedural en `src/scene/cityLife.tsx`. |
| Aseguradoras de la ciudad (nombres, colores y portafolios ficticios, sin logos) | Contenido propio en `src/game/content/insurers.ts`. |
| Texturas PBR (porcelanato, mármol, madera, alfombra, estuco, concreto, asfalto, adoquín, césped, tierra, roca, baldosa, metal, tela) con mapas de color, normales y rugosidad | Generadas en el navegador con Canvas en `src/scene/textures.ts` (0 KB descargados). |
| Cielo y mapas de entorno (iluminación basada en imagen) | Cielo físico `Sky` (Preetham) y `RoomEnvironment` de los ejemplos de three.js (licencia MIT), convertidos a mapa de entorno con PMREM en tiempo de ejecución. |
| Retratos de diálogo | SVG generado a partir de la apariencia del personaje (`src/ui/Portrait.tsx`). |
| Sonidos (interfaz, pasos, ambiente de ciudad, oficina y mina, trinos) | Sintetizados con Web Audio API (`src/game/audio.ts`). |

## Bibliotecas de código (licencias permisivas)

three.js (MIT), React y React DOM (MIT), @react-three/fiber (MIT), zustand (MIT), Vite (MIT).
Herramientas de desarrollo: TypeScript (Apache-2.0), Vitest (MIT), @gltf-transform (MIT, solo para preparar el GLB).

## Recursos evaluados y pendientes (NO incluidos)

| Recurso | Licencia declarada | Estado |
|---|---|---|
| Quaternius — *Universal Base Characters* y *Universal Animation Library* (personajes humanos glTF riggeados con más de 120 animaciones) | CC0 1.0 | **Pendiente.** La copia accesible está en Codeberg (`jamesonBradfield/Quaternius_IK_Rigged_with_animations`) y en quaternius.com / itch.io. Desde el entorno de desarrollo no se obtuvo permiso para descargarla, por lo que **no se ha descargado ni incluido**. El código está preparado para sustituir el personaje procedural por un GLB riggeado (ver `docs/REDISENO_VISUAL.md`). |
| Poly Haven (texturas y HDRI fotográficos) | CC0 1.0 | No accesible desde el entorno (red bloqueada). Se reemplazó por texturas PBR procedurales. |
| Modelos de ejemplo de three.js derivados de Mixamo (Xbot, Michelle, Soldier) | Términos de Adobe Mixamo, no CC0 | Descartados para evitar ambigüedad de licencia. |

## Logotipos

Solo se usan los logotipos oficiales de Vivir Seguros que se coloquen en `public/brand/`
(aún no entregados). Mientras tanto se muestra el nombre "Vivir Seguros" en texto plano.
`npm run check:brands` verifica que no existan marcas de aseguradoras ni imágenes fuera de esa carpeta,
y que todo modelo 3D esté registrado en este archivo (por ejemplo `city-kit.glb`).


## Logotipos de Vivir Seguros

Archivos oficiales entregados por Vivir Seguros (18-11-2026) en `public/brand/`: `logo-fondo-claro.png` (horizontal), `logo-vertical.png` y `logo-ltda-neg.png` (archivado). Propiedad de Vivir Seguros; uso exclusivo en este juego. Solo se eliminó el fondo y se redujo el tamaño.


## Recursos fotográficos para realismo (v2.9)

| Recurso | Fuente | Licencia | Uso |
|---|---|---|---|
| 15 texturas fotográficas (`public/textures/*_diff.webp` y `*_nor.webp`): asphalt_02, concrete_pavement, painted_plaster_wall, brushed_concrete, leafy_grass, large_floor_tiles_02, marble_01, wood_floor, wood_floor_worn, floor_tiles_06, patterned_paving, gravel, dirt, rock_wall_08 y red_brick_03 | Poly Haven, https://polyhaven.com | CC0 | Calles, andenes, fachadas de ladrillo y pañete, pisos interiores y terreno. Reducidas a 512 px en WebP. |
| Cielos HDR `city` y `lobby` | Paquete npm `@pmndrs/assets` 1.7.0 (originales de Poly Haven) | CC0 | Iluminación basada en imagen, exterior e interior. |
| Generador de árboles (`src/vendor/ez-tree`) | ez-tree © 2024 Daniel Greenheck, https://github.com/dgreenheck/ez-tree | MIT (licencia incluida en `src/vendor/ez-tree/LICENSE`) | Árboles realistas con viento. Modificado: soporte de instancias y solo texturas de roble y fresno. |
| Corteza de roble (`src/vendor/ez-tree/assets/bark`) | Poly Haven, bark_brown_02 | CC0 | Troncos y ramas. |
| Hojas de roble y fresno (`src/vendor/ez-tree/assets/leaves`) | Repositorio ez-tree | MIT | Follaje. |

## Recursos de la versión visual del 19 de diciembre de 2026

- `public/models/previva-detail.glb` se modeló para Previva con el generador original `tools/art.mjs` y Three.js. Incluye malla facial, banca y rin de aleación. Se distribuye como parte del proyecto.
- `src/art/bogota.webp` es una representación de Bogotá generada con IA para la portada y las ventanas de la sede. Es una imagen de ambientación, sin atribución fotográfica ni logotipos.

## Centro de pausas activas

Los archivos MP3 de `src/art/pausas/` y `src/art/pausas/guia/` contienen guiones originales
narrados mediante Kokoro-82M v1.0 (ONNX q8, voz ef_dora de kokoro-js 1.2.1).
Se generaron fuera del navegador con fonética es-419 y pausas entre indicaciones.
Solo se distribuyen los audios finales. La voz del dispositivo sirve de respaldo.

- https://huggingface.co/hexgrad/Kokoro-82M
- https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX

Referencias educativas:

- https://intranet.cali.gov.co/pausas-activas/
- https://www.nhs.uk/live-well/exercise/sitting-exercises/

### Instructora de pausas activas
- `public/models/laura.glb` fue creado para PREVIVA a partir de la malla, aparejo, expresiones, texturas y vestuario de MakeHuman, distribuidos bajo CC0 1.0 en ara3d-data 1.3.1 (assets/LICENSE.txt). Procedencia https://www.makehumancommunity.org/about/license.html y https://www.npmjs.com/package/ara3d-data/v/1.3.1
- Generado fuera del navegador con Ara3D CLI 0.30.0. Se optimizaron las texturas, los atributos de vértices y siete expresiones faciales. Se retiraron todos los clips de animación de la exportación. Las poses se calculan en PREVIVA con el reloj de cada rutina. La apertura de la boca usa la intensidad de los audios de Laura a 24 muestras por segundo.
