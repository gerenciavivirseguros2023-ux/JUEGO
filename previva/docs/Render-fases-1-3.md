# Previva 3.4.1 · Iluminación y posproducción

Base revisada en GitHub y ZIP, commit 884494bc16abc09155c72b400292d725b92a61b9.
Se mantiene WebGL con React 18.3.1, Fiber 8.17.10, Three 0.170.0 y @pmndrs/assets 1.7.0. La instalación fija drei 9.122.0, @react-three/postprocessing 2.19.1 y postprocessing 6.36.6. npm advierte de la dependencia transitiva obsoleta three-mesh-bvh 0.7.8 de drei. Los componentes utilizados no usan BVH.

## Probar la rama

Desde previva/ con Node 20 o posterior, ejecutar en orden

```sh
npm ci
npm test
npm run build
npm run preview
```

Abrir la URL local que indica Vite. La compilación local sin configuración de Firebase usa el modo local previsto por game/auth.ts. La rama contiene archivos completos. Para aplicarlos sobre la base indicada, copiar juntos package.json, package-lock.json y los seis archivos de src/scene indicados abajo. Para revertir, volver a la rama original y repetir npm ci. No hay cambios de esquema de guardado.

## Diagnóstico

- environment.tsx ya cargaba los EXR city y lobby después de generar otros entornos por GPU. El mapa temporal duplicaba el trabajo al entrar y se generaba incluso en baja. La niebla lineal empezaba a 170 unidades en alta y media. El sol fijo daba pocas variaciones de temperatura.
- GameCanvas.tsx y environment.tsx combinaban en alta antialias del lienzo, un destino HDR con MSAA 4×, GTAO de 16 muestras y UnrealBloomPass. A DPR 2 hay cuatro veces los píxeles de DPR 1. La reducción de resolución solo actuaba por debajo de 28 FPS.
- common.tsx proyectaba sombras sobre 80 unidades con 4096² texeles en alta. La nueva proyección cubre 56 con 2048². El coste en texeles por mapa cae 75 %, con menor detalle por metro y menor cobertura. No equivale a 75 % más FPS.
- textures.ts genera albedo, normales y rugosidad. Cuando llega la foto, borra roughnessMap y asigna un escalar. cityKit.tsx fuerza rugosidad 0.75 y metalicidad cero en todas las piezas. El entorno EXR no refleja los vehículos en movimiento.
- City.tsx ya usa instancias y realTrees.tsx. En alta configura 34 personas en Crowd, 28 peatones y 18 vehículos de tráfico. Human.tsx combina primitivas por articulación, con colores de vértice y un material compartido. Su estimación de unas 16 llamadas por personaje depende de visibilidad y pases. La geometría se sigue percibiendo estilizada.

## Fase 1 implementada

1. src/scene/environment.tsx usa Environment con los EXR locales, sin descargar presets externos. Three prepara el mapa filtrado para reflejos. Si el EXR falla permanecen las luces directas y hemisféricas. El cielo visible es Sky, independiente de la foto de iluminación. FogExp2 aproxima bruma por distancia, sin dispersión volumétrica por ray marching.
2. src/scene/common.tsx sincroniza la dirección de luz con el cielo en un ciclo diurno de doce minutos. Movimiento reducido fija el mediodía. El reloj se reinicia al recrear Canvas. El HDR permanece estático. src/scene/Interior.tsx aplica luz exterior en patios.
3. src/scene/HQ.tsx captura ContactShadows una vez por montaje en recepción. Player.tsx mantiene su sombra radial móvil. No se vuelve a dibujar la ciudad para generar contactos en cada cuadro.
4. src/scene/GameCanvas.tsx configura PCFSoftShadowMap y elimina el MSAA del lienzo. Se conserva la gestión original de cámara, escenas y controles.

## Fase 3 implementada

src/scene/PostFX.tsx reemplaza el compositor previo. N8AO lee profundidad a media resolución en alta. Bloom actúa sobre valores HDR superiores a 1.35. Se reduce ligeramente la saturación y se aplica ACES Filmic una sola vez porque el compositor desactiva el mapeo del renderer mientras está montado. SMAA suaviza los bordes. Si falta EXT_color_buffer_float, se usa ACES directo sin compositor.

| Perfil | DPR máximo | Sombra solar | Efectos |
| --- | ---: | ---: | --- |
| Alta | 1.50 | 2048² | N8AO, Bloom, color, ACES y SMAA alto |
| Media | 1.15 | 1024² | Bloom, color, ACES y SMAA bajo |
| Baja | 0.85 | Desactivada | ACES directo |

La resolución baja 0.15 tras dos segundos por debajo de 51 FPS y recupera 0.05 tras seis segundos por encima de 58. El mínimo es 0.70 o 0.50 en baja, limitado por el DPR del dispositivo. Reducir píxeles tiene poco efecto si domina la CPU.

## Validación antes de publicar

Comparar la base y la rama en el mismo equipo a 1920 × 1080 y en un teléfono objetivo. Calentar cada escenario 15 segundos. Repetir tres recorridos de 60 segundos en HQ, City y Barranquilla con peatones y lluvia. Registrar mediana y percentil 95 del tiempo entre cuadros, DPR y memoria, separando carga de juego estable. Para 60 FPS el presupuesto es 16.67 ms por cuadro. Evaluar tirones al cruzar puertas y cambiar de calidad. Revisar objetivos, interacción, conducción, sombras a distancia y legibilidad de alertas. Medir llamadas de todos los pases con un perfilador, ya que el contador del último pase por sí solo es insuficiente.

## Fases pendientes de aprobación

- **2 · Superficies.** En textures.ts conservar el canal verde de rugosidad, usar rojo para AO y azul para metalicidad de un mapa ORM lineal, con albedo sRGB. Comprobar UV y repetición en edificios, pisos, vehicles.tsx y baqParts.tsx. Conservar parámetros de cada GLB en cityKit.tsx. Probar primero un charco delimitado en Barranquilla.tsx vinculado a baqRain, con captura de baja resolución y frecuencia limitada. Comparar contra el HDR estático antes de ampliar a cristales.
- **4 · Modelos.** Probar un GLB animado en Avatar.tsx conservando la interfaz HumanHandle, acciones, accesorios y colisiones. Usar personajes procedurales a distancia. Ampliar public/models/city-kit.glb mediante cityKit.tsx y KitInstances, con niveles de detalle en City.tsx y Barranquilla.tsx. Mantener pivotes de ruedas en vehicles.tsx y vegetación instanciada de realTrees.tsx. Incorporar desgaste y luminarias nocturnas por zonas tras medir el coste de cada grupo.
