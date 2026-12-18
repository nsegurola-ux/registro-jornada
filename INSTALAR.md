# Power-Up «Registro de jornada» para Trello

Sirve para fichar la **jornada laboral** (entrada y salida de cada trabajador) y, por separado, hacer el **parte de obra** en cada tarjeta de obra de Trello.
Se instala en cualquier Trello: el vuestro o el de otra empresa.

## Qué hace

| Dónde | Qué aparece |
|---|---|
| Barra del tablero | **⏱ Fichar** (entrada/salida de la jornada, sin obra) y **Registro de jornada** (informe de todos) |
| Tarjeta de obra | Botón **Parte de obra** y sección «Partes de obra» con el último parte |
| Tarjeta «⏱ Registro de jornada» | La crea sola el Power-Up la primera vez que alguien ficha: ahí se guardan los fichajes |

- **Fichar**: entrada y salida de la jornada. Se puede fichar varias veces al día, por ejemplo para la pausa de comida. Si alguien olvida fichar, pone la hora real con un motivo obligatorio y queda marcado como «hora declarada».
- **Parte de obra**: se hace en la tarjeta de cada obra. Muestra como botones a quienes han fichado ese día, para añadirlos con un clic, y el encargado pone las horas que cada uno ha estado en esa obra. También se pueden añadir otras personas, como las subcontratas. Se rellenan los trabajos, materiales, medios, incidencias y observaciones, se guarda en la tarjeta y se puede **imprimir o guardar como PDF** con casillas de firma.
- **Registro de jornada**: filtros por fechas y trabajador. Muestra cada día las entradas, las salidas y el total, y avisa de olvidos. Exporta a **CSV (Excel)** y saca una **hoja por trabajador para firmar**. Desde aquí el encargado puede añadir fichajes olvidados.

### Dónde se guardan los datos
- Cada fichaje es un **comentario en la tarjeta «⏱ Registro de jornada»**, escrito por la propia persona. La fecha y el autor los pone el servidor de Trello, así que no se pueden falsear desde el móvil.
- Cada parte es un comentario en la **tarjeta de su obra**.
- No hace falta ninguna base de datos ni servidor propio. Los fichajes originales nunca se modifican: las correcciones se añaden como fichajes nuevos y quedan marcadas.
- **No archivéis ni borréis la tarjeta «⏱ Registro de jornada».** Se puede mover a otra lista.

---

## Instalación rápida en otro Trello (ya publicado)
Los archivos ya están publicados en `https://nsegurola-ux.github.io/registro-jornada/`. En el otro Trello basta con hacer los **pasos 2 a 7**, usando:
- URL del conector: `https://nsegurola-ux.github.io/registro-jornada/index.html?key=CLAVE_DE_ESE_TRELLO`
- Origen permitido: `https://nsegurola-ux.github.io`

Cada Trello necesita **su propio Power-Up y su propia clave**: no reutilices la clave de otro.
Si la otra empresa prefiere no depender de vuestro GitHub, puede publicar su copia siguiendo el paso 1.

## Instalación completa (unos 15 minutos, una sola vez)

### Paso 1 · Publicar los archivos en internet (HTTPS)
Trello carga el Power-Up desde una dirección web. **Un mismo alojamiento sirve para todos los Trello** en los que lo instaléis.

**Opción A: GitHub Pages (gratis)**
1. Crea una cuenta en github.com y un repositorio **público** llamado `registro-jornada`.
2. Pulsa *Add file → Upload files* y arrastra **todo el contenido** de esta carpeta (`index.html`, `fichar.html`… y las carpetas `js`, `css` e `img`). Pulsa *Commit*.
3. Ve a *Settings → Pages → Branch: main / (root) → Save*.
4. En un minuto tendrás la dirección: `https://TU-USUARIO.github.io/registro-jornada/`

**Opción B: Netlify Drop (gratis, sin cuenta de GitHub)**
Entra en https://app.netlify.com/drop y arrastra la carpeta. Te dará una dirección del tipo `https://nombre.netlify.app/`.

> Comprueba que `https://TU-DIRECCION/index.html` abre una página que dice «Este es el conector…».

### Paso 2 · Crear el Power-Up en el Trello de destino
Lo tiene que hacer un **administrador del Espacio de trabajo** de ese Trello.

1. Entra en https://trello.com/power-ups/admin
2. Pulsa **Nuevo**:
   - Nombre: `Registro de jornada`
   - Espacio de trabajo: el de la empresa
   - URL del conector iframe: `https://TU-DIRECCION/index.html` (por ahora sin la clave)
   - Rellena el correo y el contacto de soporte y pulsa **Crear**.

### Paso 3 · Clave de API y orígenes permitidos
1. Dentro del Power-Up, abre la pestaña **Clave de API** y pulsa **Generar una clave de API nueva**.
2. En **Orígenes permitidos** añade la dirección del alojamiento sin ruta, por ejemplo `https://tu-usuario.github.io` o `https://nombre.netlify.app`.
3. Copia la clave (32 letras y números).
4. Vuelve a **Información básica** y cambia la URL del conector por:
   `https://TU-DIRECCION/index.html?key=LA_CLAVE_COPIADA`
   y guarda.

### Paso 4 · Capacidades
En la pestaña **Capacidades** (o «Funcionalidades») activa estas 6:
- Board buttons (Botones del tablero)
- Card buttons (Botones de tarjeta)
- Card back section (Sección del reverso de la tarjeta)
- Show settings (Mostrar configuración)
- Authorization status (Estado de autorización)
- Show authorization (Mostrar autorización)

Si también tienes activadas Card badges y Card detail badges, no pasa nada: ya no se usan.

### Paso 5 · Activarlo en el tablero de obras
En el tablero, abre **Power-Ups → Personalizados → Registro de jornada → Añadir**.

### Paso 6 · Ajustes (engranaje del Power-Up en el tablero)
- Empresa, CIF y centro de trabajo, que salen en el registro impreso.
- **Lista donde se crea la tarjeta «⏱ Registro de jornada»** la primera vez. Después se puede mover.
- Pedir ubicación: sí o no.
- Horas para avisar de un olvido de salida (por defecto, 16).

### Paso 7 · Cada trabajador
- Tiene que ser **miembro del tablero**.
- La primera vez que pulse *Fichar*, le saldrá **Autorizar**. Solo se hace una vez por dispositivo y navegador.

### Paso 8 (opcional) · Google Drive, para abrir los partes con fotos desde Trello
La app de Trello del móvil no abre los archivos guardados en Trello desde un enlace. Con este paso, el PDF de cada parte (con sus fotos) se guarda también en Google Drive, en la carpeta «Partes de obra / *obra*». La lista «📋 Partes de obra» de la tarjeta abre ese PDF.

1. Entra en https://console.cloud.google.com con la cuenta de Google donde queréis guardar los partes.
2. Crea un proyecto: arriba, en el selector de proyectos, elige **Proyecto nuevo**, ponle el nombre «Partes de obra» y pulsa **Crear**. Déjalo seleccionado.
3. En el buscador de arriba escribe **Google Drive API**, ábrela y pulsa **Habilitar**.
4. Menú ☰ → **APIs y servicios → Pantalla de consentimiento de OAuth** (o **Google Auth Platform**) → **Comenzar**.
   - Nombre de la aplicación: «Partes de obra». Correo de asistencia: el tuyo.
   - Público: **Externo**. Correo de contacto: el tuyo. Acepta y pulsa **Crear**.
5. En **Público**, pulsa **Publicar aplicación** y confirma. Si no lo haces, solo funciona con las cuentas que añadas como «usuarios de prueba».
6. En **Clientes**, pulsa **Crear cliente** y elige el tipo **Aplicación web**.
   - **Orígenes de JavaScript autorizados:** `https://nsegurola-ux.github.io`
   - **URI de redireccionamiento autorizados:** `https://nsegurola-ux.github.io/registro-jornada/movil.html`
   - Pulsa **Crear**.
7. Copia el **ID de cliente**, que acaba en `.apps.googleusercontent.com`. En Trello, abre los Ajustes del Power-Up, pégalo en **Google Drive — ID de cliente** y pulsa **Guardar**.

Después, en el móvil, «Nuevo parte» muestra **☁️ Conectar con Google Drive**: se elige la cuenta y se pulsa **Permitir**. La conexión dura una hora; cuando caduca, la app la pide otra vez con un toque. En el ordenador, la primera vez que se guarda un parte se abre una ventanita de Google para dar el permiso.

Los PDF quedan en el Drive de la cuenta con la que se conecta cada persona. Cualquiera que tenga el enlace de un parte puede verlo.

---

## Uso diario
1. Al empezar la jornada: en la barra del tablero, **⏱ Fichar → Fichar ENTRADA**.
2. Al terminar, o al salir a comer: **⏱ Fichar → Fichar SALIDA**. Al volver, otra entrada.
3. En cada obra, el encargado abre la tarjeta → **Parte de obra**. Pulsa los nombres de quienes han estado, pone sus horas en esa obra, completa los trabajos, guarda e imprime si hace falta.
4. A final de mes: **Registro de jornada** → fechas del mes → **Informe para firmar / PDF** y **CSV**. Guárdalos.

## A tener en cuenta
- **Móvil**: la app de Trello para móvil no muestra los botones de los Power-Ups personalizados. Para el móvil hay una **página propia, incluida en esta misma instalación**, con dos pestañas: **⏱ Fichar** y **📋 Parte de obra**. En el parte se pueden hacer fotos, que se adjuntan a la tarjeta de la obra. En Ajustes, marca las listas que son obras para que solo salgan esas.
  - En los **Ajustes** del Power-Up, en «📱 Fichar desde el móvil», copia el enlace y envíaselo a cada trabajador.
  - El trabajador lo abre en el móvil, pulsa **Conectar con Trello** una vez y lo añade a la pantalla de inicio. En Android: menú ⋮ → *Añadir a pantalla de inicio*. En iPhone: compartir → *Añadir a pantalla de inicio*.
  - Guarda en la misma tarjeta «⏱ Registro de jornada». Aquí el móvil sí puede añadir la ubicación.
- **Ubicación**: depende del navegador. Si no da permiso, se ficha igual, sin ubicación. Si la usáis, informad a los trabajadores (protección de datos) o desactivadla en Ajustes.
- **Conservación legal (4 años)**: los comentarios los puede borrar su autor. Por eso conviene **guardar cada mes el PDF y el CSV** del registro en vuestra carpeta. Los trabajadores y sus representantes deben poder consultar su registro.
- **Varios Trello**: en cada Trello nuevo repite los pasos 2 a 7. El paso 1 (alojamiento) se aprovecha.
- **Actualizar**: sube los archivos nuevos al mismo sitio. Todos los Trello que lo usan se actualizan solos.
