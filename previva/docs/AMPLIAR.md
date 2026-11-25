# Cómo ampliar PREVIVA

## Arquitectura en una página

```
game/   (lógica pura, sin 3D)          scene/ (3D con React Three Fiber)       ui/ (React DOM)
├─ types.ts      contratos de datos    ├─ City.tsx      ciudad abierta          ├─ HUD.tsx  HUD, minimapa, táctil
├─ scoring.ts    puntaje 0–100         ├─ HQ.tsx        Centro Vivir Seguros    ├─ HazardPanel.tsx  etapas 2–5
├─ riskModel.ts  P×C, jerarquía        ├─ Interior.tsx  genera cualquier sector ├─ ReportPanels.tsx etapa 6 + informe
├─ layout.ts     plano de interiores   ├─ Player.tsx    movimiento y cámara     ├─ Panels.tsx  bibliotecas y menús
├─ store.ts      estado + guardado     ├─ props.tsx     ~100 objetos low-poly   ├─ MapPanel.tsx  mapa y viaje rápido
├─ report.ts     informe HTML          └─ kit.tsx       geometrías/materiales   └─ TextMode.tsx  modo sin 3D
├─ lms/          adaptador SCORM 1.2
└─ content/      seguros, diálogos, sectors/*.ts
```

El 3D **no** contiene reglas de negocio: los interiores se generan a partir de los datos del sector.

## Agregar un sector nuevo (sin reescribir el juego)

1. Cree `src/game/content/sectors/<id>.ts` que exporte un `SectorDef` (copie `comercio.ts` como plantilla):
   - `kind`: `'building'` (edificio con pasillo central) o `'yard'` (instalación a cielo abierto).
   - `rooms`: salas al norte y al sur del pasillo, con su ancho. La profundidad la define `depth`.
   - `spots`: zonas inspeccionables. Coordenadas **relativas al centro de su sala**.
     `hazard: false` crea una “buena práctica” (distractor).
   - `controls`: opciones con nivel jerárquico (`eliminacion`, `sustitucion`, `ingenieria`, `administrativo`, `epp`, `inadecuado`) y `good`.
   - `insurance`: ids de `content/insurance.ts` con el porqué y las condiciones.
   - `npcs`: exactamente uno con `manager: true` (entrega la misión).
   - `decision`: dilema con una sola opción correcta.
2. Agregue el id a `SectorId` en `types.ts`.
3. Regístrelo en `content/sectors/index.ts` (`SECTOR_META` con su manzana `block`, colores,
   requisitos `unlockAfter` e insignia, y `LOADERS` con `import('./<id>')`).
   Las manzanas disponibles son múltiplos de 60 en x/z; para más edificios amplíe `ROADS` en `cityData.ts`.
4. Si necesita un objeto 3D nuevo, añádalo a `renderProp` y a `FOOTPRINT` en `scene/props.tsx`.
5. Ejecute `npm test`: valida ids, salas, seguros, que cada zona esté dentro de su sala, que una
   misión perfecta dé 100 y que todos los sectores sean desbloqueables.

## Agregar o editar un ramo de seguros

Edite `src/game/content/insurance.ts`. Mantenga los textos genéricos, sin marcas ni productos
comerciales, y con advertencias sobre límites, deducibles, exclusiones y disponibilidad.
`npm run check:brands` bloquea nombres de aseguradoras.

## Modelos glTF/GLB (opcional)

El juego usa geometría procedural (0 KB de modelos) para cumplir el presupuesto del plan Spark. Si
desea modelos propios, colóquelos en `public/models/`, comprímalos (por ejemplo con
`gltf-transform optimize --compress draco`) y cárguelos con `GLTFLoader` de three.js dentro de un
componente de `props.tsx`. Mantenga texturas ≤ 1024 px y reutilice materiales.

## Integración LMS (modo Academia)

- `src/game/scoring.ts` es puro y no depende de la interfaz.
- `src/game/lms/lmsAdapter.ts` define `LmsAdapter` y ya incluye `Scorm12Adapter`, que busca
  `window.API` en marcos padres y envía `cmi.core.score.raw`, `cmi.core.lesson_status` y `cmi.suspend_data`.
- **Pendiente** (función separada, no incluida ni probada): generar un paquete SCORM 1.2
  (`imsmanifest.xml` + copia de `dist/`) y probarlo en un Moodle real o en SCORM Cloud.
  Sin ese paquete, abrir la URL desde Moodle no registra notas.

## Rendimiento

- Calidad *Baja*: sin sombras, menor resolución interna, menos peatones y vehículos, sin nubes.
- Árboles con `InstancedMesh`; geometrías y materiales compartidos (`kit.tsx`).
- Cada sector es un chunk JS de 3–7 KB comprimido que se descarga al entrar.
