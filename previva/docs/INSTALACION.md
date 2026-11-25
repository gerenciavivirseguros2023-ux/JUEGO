# Manual de instalación

## Requisitos

- Node.js 18 o superior (probado con Node 22) y npm.
- Un navegador moderno con WebGL (Chrome, Edge, Firefox, Safari). Sin WebGL se ofrece el *Modo sin 3D*.

## Pasos

```bash
npm install
```

```bash
npm run dev
```

Abra la dirección que muestra la terminal (por defecto `http://localhost:5173`).

## Logotipos oficiales

1. Abra el *Manual de marca – Vivir Seguros* y seleccione la variante para fondo claro y, si existe, la de fondo oscuro.
2. Copie los archivos **sin editarlos** en `public/brand/` como `logo-fondo-claro.png` y `logo-fondo-oscuro.png`.
   Si el original es JPG, puede convertirlo a PNG sin cambiar dimensiones, colores ni proporciones.
3. Ejecute `npm run build`.

No agregue logotipos de aseguradoras. `npm run check:brands` lo verifica.

## Compilación de producción

```bash
npm run build
```

```bash
npm run preview
```

`dist/` contiene solo archivos estáticos con rutas relativas (`base: './'`), por lo que funciona
en Firebase Hosting, en cualquier servidor web estático o en una subcarpeta.

## Pruebas

```bash
npm test
```

```bash
npm run test:e2e
```

La prueba e2e necesita Playwright con Chromium instalado (`npm i -D playwright` y `npx playwright install chromium` en un equipo nuevo).

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| Pantalla negra o muy lenta | Configuración → Calidad gráfica “Baja”. Verifique la aceleración por hardware del navegador. |
| “Tu navegador no tiene WebGL” | Use el *Modo sin 3D* o actualice el navegador o los controladores de video. |
| El progreso no se guarda | El navegador puede estar en modo privado o con el almacenamiento bloqueado. |
| No aparece el logo | Verifique los nombres de archivo en `public/brand/` y vuelva a compilar. |
