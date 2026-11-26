# Manual de despliegue gratuito — Firebase Hosting (plan Spark)

PREVIVA es una aplicación estática. Solo usa **Firebase Hosting tradicional**. **No** usa App
Hosting, Cloud Functions, Cloud Run, Cloud Storage, bases de datos ni APIs de pago, por lo que no
requiere el plan Blaze ni tarjeta de crédito.

## 1. Elegir y verificar el identificador

La URL final será `https://<ID-DEL-SITIO>.web.app`. El identificador del proyecto (y del sitio
por defecto) es **único a nivel mundial**.

Sugerencias, en orden de preferencia: `previva`, `previva-vs`, `previva-vivirseguros`, `previva-co`.

> **No se verificó la disponibilidad** de estos nombres: el entorno de desarrollo no tenía acceso
> de red a `*.web.app`. Verifíquelo usted así:
>
> 1. Abra `https://previva.web.app` en el navegador. Si aparece la página de Firebase
>    *“Site Not Found”*, el sitio no está publicado (es una buena señal, pero no lo garantiza).
> 2. La comprobación definitiva es crear el proyecto (paso 3): si el ID está ocupado, Firebase lo rechaza y usted prueba el siguiente.

## 2. Instalar la CLI e iniciar sesión

```bash
npm install -g firebase-tools
```

```bash
firebase login
```

## 3. Crear el proyecto (sin tarjeta, plan Spark)

Opción A — consola: https://console.firebase.google.com → *Agregar proyecto* → escriba el ID elegido → desactive Google Analytics si no lo necesita.

Opción B — terminal:

```bash
firebase projects:create previva-vs --display-name "PREVIVA Vivir Seguros"
```

Luego reemplace el marcador en `.firebaserc`:

```json
{ "projects": { "default": "previva-vs" } }
```

O ejecute:

```bash
firebase use --add
```

## 4. Compilar

```bash
npm install
```

```bash
npm run build
```

## 5. (Opcional) `firebase init hosting`

El repositorio **ya incluye** `firebase.json` configurado. Si ejecuta `firebase init hosting`,
responda así para no sobrescribirlo de forma incorrecta:

- *Public directory*: `dist`
- *Configure as a single-page app (rewrite all urls to /index.html)?*: **Yes**
- *Set up automatic builds and deploys with GitHub?*: No (opcional)
- *File dist/index.html already exists. Overwrite?*: **No**

## 6. Desplegar

```bash
firebase deploy --only hosting
```

La CLI mostrará la URL `https://<ID>.web.app` (y `https://<ID>.firebaseapp.com`).

## Qué configura `firebase.json`

- `public: dist` y reescritura SPA hacia `/index.html`.
- `assets/**` (archivos con huella en el nombre): `Cache-Control: public, max-age=31536000, immutable`.
- `index.html`: `no-cache`, para que cada despliegue se vea de inmediato.
- `brand/**`: caché de 1 día.
- Encabezados de seguridad básicos (`X-Content-Type-Options`, `Referrer-Policy`).

## Consumo estimado (ejecute `npm run size`)

| Concepto | Valor medido |
|---|---|
| Compilación total | ≈ 1,2 MB sin comprimir · ≈ 350 KB comprimida |
| Primera visita (motor 3D + interfaz + 8 sectores) | ≈ 350 KB transferidos |
| Visitas siguientes | ≈ 2 KB (los assets versionados se sirven desde la caché) |
| Cuota de transferencia Hosting en Spark | 360 MB/día → ≈ 1.000 primeras visitas por día |
| Almacenamiento usado | ≈ 1,2 MB de 10 GB |

Si agrega logotipos, súmelos (un PNG típico pesa 20–200 KB). Revise las cuotas vigentes en
https://firebase.google.com/pricing antes de una campaña masiva.

## Volver atrás un despliegue

En la consola de Firebase → Hosting → *Historial de lanzamientos* → *Revertir*.

## Uso desde Moodle (modo Academia)

Enlazar la URL pública desde un curso de Moodle **solo abre el juego**: Moodle **no registra
calificaciones** por abrir un enlace externo. Para registrar notas se necesita un paquete SCORM
(función futura y separada). Ver `docs/AMPLIAR.md`.


## Publicación automática desde GitHub (GitHub Actions)

El archivo `.github/workflows/firebase-hosting.yml` compila, prueba y publica el juego cada vez que se sube un cambio a la rama `main`. Antes de compilar, corre las pruebas unitarias y la revisión de marcas.

1. **Subir el proyecto a GitHub:** cree un repositorio (puede ser privado) y suba esta carpeta, rama `main`.
2. **Cuenta de servicio:**
   - Entre a https://console.cloud.google.com con la cuenta de Vivir Seguros y elija el proyecto de Firebase.
   - Vaya a *IAM y administración → Cuentas de servicio → Crear cuenta de servicio*, por ejemplo `github-deploy`.
   - Asígnele los roles **Administrador de Firebase Hosting**, **Visualizador de claves de API** y **Visualizador de Cloud Run**.
   - Abra la cuenta y entre a *Claves → Agregar clave → Crear clave nueva → JSON*. Se descarga un archivo: guárdelo en un lugar seguro y **no lo suba al repositorio**.
3. **Configuración en GitHub** (*Settings → Secrets and variables → Actions*):
   - Pestaña *Secrets*, botón *New repository secret*: nombre `FIREBASE_SERVICE_ACCOUNT`; valor, todo el contenido del archivo JSON.
   - Pestaña *Variables*, botón *New repository variable*: nombre `FIREBASE_PROJECT_ID`; valor, el ID del proyecto (por ejemplo `previva-vs`).
4. **Primera publicación:** en GitHub, abra *Actions → Publicar en Firebase Hosting → Run workflow*, o suba cualquier cambio a `main`. Al terminar, el registro muestra la dirección `https://<id>.web.app`.

**Alternativa automática:** en su computador, dentro de la carpeta del proyecto, ejecute `firebase init hosting:github`. Este comando crea la cuenta de servicio y el secreto por usted, con el nombre `FIREBASE_SERVICE_ACCOUNT_<ID>`, y genera sus propios archivos de flujo. Si lo usa, borre `.github/workflows/firebase-hosting.yml` para no publicar dos veces.

## Inicio de sesión con Google (v3.1)

El juego exige ingresar con una cuenta de Google cuando se abre desde Firebase Hosting
(`https://previva-neg.web.app`). Usa Firebase Authentication, que es gratuito en el plan Spark.

- **Configuración:** el juego lee la configuración pública del proyecto en tiempo de ejecución desde
  `/__/firebase/init.json`, que Firebase Hosting sirve solo. No hay claves en el código.
- **Activación (una sola vez, en la consola de Firebase):** *Authentication → Comenzar → Método de acceso → Google →
  Habilitar*, elegir el correo de asistencia del proyecto y *Guardar*.
- **Dominios autorizados:** `previva-neg.web.app` y `previva-neg.firebaseapp.com` vienen autorizados por defecto
  (*Authentication → Configuración → Dominios autorizados*). Si se usa un dominio propio, hay que agregarlo allí.
- **Partidas:** cada cuenta tiene su propia partida guardada en el navegador del dispositivo. La primera cuenta que
  ingresa en un dispositivo conserva la partida previa sin cuenta.
- **Datos personales:** el juego solo recibe nombre, correo y foto de perfil. No los envía a ningún otro servicio.
  Se muestran en el menú junto al botón *Cerrar sesión*. Antes de una campaña, Vivir Seguros debe publicar o
  enlazar su política de tratamiento de datos (Ley 1581 de 2012).
- **Sin inicio de sesión:** en desarrollo local, en las pruebas automáticas, o en la versión de un solo archivo, el juego
  funciona sin cuenta (allí no existe `/__/firebase/init.json`).
