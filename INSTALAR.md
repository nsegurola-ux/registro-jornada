# Power-Up «Registro de jornada» para Trello

Sirve para fichar la **jornada laboral** (entrada y salida de cada trabajador) y, por separado, hacer los **partes de obra con fotos** en cada tarjeta de obra de Trello.
Se puede instalar en cualquier Trello, el vuestro o el de otra empresa, y usarse desde el ordenador y desde el móvil (iPhone y Android).

## Qué hace

| Dónde | Qué aparece |
|---|---|
| Barra del tablero (ordenador) | **⏱ Fichar** (entrada y salida de la jornada, sin obra) y **Registro de jornada** (informe de todos) |
| Tarjeta de obra (ordenador) | Botón **Parte de obra** y sección «Partes de obra» con los partes de esa obra |
| Móvil: app «Jornada» | **⏱ Fichar**, **📋 Nuevo parte** y **📂 Ver partes** (compartir en PDF, modificar) |

- **Fichar**: entrada y salida de la jornada. Se puede fichar varias veces al día, por ejemplo para la pausa de comida. Si alguien olvida fichar, pone la hora real con un motivo obligatorio y queda marcado como «hora declarada».
- **Parte de obra**: el encargado elige la obra, toca los nombres de quienes han fichado ese día y pone sus horas en esa obra. También puede añadir otras personas, como las subcontratas. Rellena los trabajos, materiales, medios, incidencias y observaciones, y añade fotos. Al guardar, el **PDF del parte con sus fotos** se adjunta a la tarjeta de la obra.
- **Modificar un parte**: desde «Ver partes» (móvil) o desde el historial de la tarjeta (ordenador). El PDF se sustituye por el nuevo y el parte queda marcado como modificado.
- **Compartir**: en «Ver partes», **📤 Compartir PDF** envía el parte con fotos por correo o WhatsApp, o lo manda a imprimir.
- **Registro de jornada**: filtros por fechas y trabajador. Muestra cada día las entradas, las salidas y el total, y avisa de olvidos. Exporta a **CSV (Excel)** y saca una **hoja por trabajador para firmar**. Desde aquí el encargado puede añadir fichajes olvidados.

### Dónde se guardan los datos (todo dentro de Trello)
- Los fichajes son **comentarios en la tarjeta «⏱ Registro de jornada»**, cada uno escrito por la propia persona. La fecha y el autor los pone el servidor de Trello, así que no se pueden falsear desde el móvil. El Power-Up crea esta tarjeta la primera vez que alguien ficha.
- Los partes son un comentario en la **tarjeta de su obra**. En sus **Adjuntos** quedan el PDF («Parte de obra DD-MM-AAAA.pdf») y las fotos.
- La tarjeta archivada **«📷 Fotos de los partes (no borrar)»** guarda una copia reducida de las fotos de cada parte, para poder modificarlo y compartirlo. La crea sola.
- No hace falta ninguna base de datos ni servidor propio.
- **No borréis la tarjeta «⏱ Registro de jornada» ni la de «📷 Fotos de los partes».** La del registro se puede mover a otra lista, pero no se debe archivar. La de fotos ya está archivada y así debe quedarse.

---

## A · Instalar en otro Trello (lo normal: unos 10 minutos)
Los archivos ya están publicados en `https://nsegurola-ux.github.io/registro-jornada/` y sirven para **todos** los Trello. No hay que subir nada. En el Trello nuevo:

### Paso 1 · Crear el Power-Up
Lo tiene que hacer un **administrador del Espacio de trabajo** de ese Trello.
1. Entra en https://trello.com/power-ups/admin
2. Pulsa **Nuevo**:
   - Nombre: `Registro de jornada`
   - Espacio de trabajo: el de la empresa
   - URL del conector iframe: `https://nsegurola-ux.github.io/registro-jornada/index.html` (por ahora sin la clave)
   - Rellena el correo y el contacto de soporte y pulsa **Crear**.

### Paso 2 · Clave de API y orígenes permitidos
1. Dentro del Power-Up, abre la pestaña **Clave de API** y pulsa **Generar una clave de API nueva**.
2. En **Orígenes permitidos** añade: `https://nsegurola-ux.github.io`
3. Copia la clave (32 letras y números).
4. Vuelve a **Información básica** y cambia la URL del conector por
   `https://nsegurola-ux.github.io/registro-jornada/index.html?key=LA_CLAVE_COPIADA`
   y guarda.

Cada Trello necesita **su propio Power-Up y su propia clave**. No reutilices la clave de otro.

### Paso 3 · Capacidades
En la pestaña **Capacidades** (o «Funcionalidades») activa estas 6:
- Board buttons (Botones del tablero)
- Card buttons (Botones de tarjeta)
- Card back section (Sección del reverso de la tarjeta)
- Show settings (Mostrar configuración)
- Authorization status (Estado de autorización)
- Show authorization (Mostrar autorización)

### Paso 4 · Activarlo en el tablero de obras
En el tablero, abre **Power-Ups → Personalizados → Registro de jornada → Añadir**.
La primera vez, pulsa **Autorizar** cuando lo pida.

### Paso 5 · Ajustes (engranaje del Power-Up en el tablero)
- Empresa, CIF y centro de trabajo, que salen en el registro impreso y en los partes.
- **Lista donde se crea la tarjeta «⏱ Registro de jornada»** la primera vez.
- **Listas cuyas tarjetas son obras**, para que en el móvil solo salgan las obras.
- Pedir ubicación: sí o no. Horas para avisar de un olvido de salida (por defecto, 16).
- Pulsa **Guardar**.

### Paso 6 · Los trabajadores
- Cada trabajador necesita **cuenta de Trello** y ser **miembro del tablero**: invítalos desde *Compartir* en el tablero.
- **Ordenador**: la primera vez que pulse *Fichar*, le saldrá **Autorizar**. Se hace una vez por navegador.
- **Móvil**: en los Ajustes del Power-Up, sección «📱 Fichar y partes desde el móvil», pulsa **Copiar mensaje con instrucciones** y envíaselo por WhatsApp o correo. El mensaje lleva su enlace y la guía para instalar la app (ver apartado C).

---

## B · Publicar vuestra propia copia (solo si la otra empresa no quiere depender de este GitHub)
1. Crea una cuenta en github.com y un repositorio **público** llamado `registro-jornada`.
2. Pulsa *Add file → Upload files* y arrastra **todo el contenido** de esta carpeta (los archivos `.html`, `manifest.json`, `version.txt` y las carpetas `js`, `css` e `img`). Pulsa *Commit*.
3. Ve a *Settings → Pages → Branch: main / (root) → Save*.
4. En un minuto tendrás la dirección: `https://TU-USUARIO.github.io/registro-jornada/`
   Comprueba que `…/index.html` abre una página que dice «Este es el conector…».
5. Sigue el apartado A, cambiando `https://nsegurola-ux.github.io` por tu dirección.

---

## C · Instalar la app «Jornada» en cada móvil
La app de Trello del móvil no muestra los botones de los Power-Ups personalizados. Por eso hay una app web propia, incluida en esta misma instalación, que se añade a la pantalla de inicio. No se descarga de ninguna tienda.

Guía paso a paso para el trabajador (se puede enviar por WhatsApp): `https://nsegurola-ux.github.io/registro-jornada/guia-movil.html`

**iPhone**
1. Abrir el enlace recibido **en Safari**: mantener pulsado el enlace y elegir *Abrir en Safari*. Desde WhatsApp o Chrome no se puede añadir a la pantalla de inicio.
2. **Conectar con Trello**, entrar con su cuenta y pulsar **Permitir**.
3. Botón **Compartir** ⬆️ → **Añadir a pantalla de inicio** → **Añadir**.
4. Abrir el icono «Jornada». La primera vez pide otra vez **Conectar con Trello**: es normal.

**Android**
1. Abrir el enlace con **Chrome**.
2. **Conectar con Trello** → **Permitir**.
3. Menú ⋮ → **Añadir a pantalla de inicio** (o **Instalar aplicación**).

La app se actualiza sola cuando se publican cambios. Si una persona trabaja en dos empresas con Trellos distintos, el móvil se queda con el último enlace que abrió.

---

## Paso opcional · Google Drive (copia de los PDF en Drive)
No hace falta para que todo funcione. Sirve para que, además, el PDF de cada parte se guarde en Google Drive, en la carpeta «Partes de obra / *obra*».

1. Entra en https://console.cloud.google.com con la cuenta de Google donde queréis guardar los partes.
2. Crea un proyecto: en el selector de proyectos, elige **Proyecto nuevo**, nombre «Partes de obra», **Crear**. Déjalo seleccionado.
3. En el buscador de arriba escribe **Google Drive API**, ábrela y pulsa **Habilitar**.
4. Menú ☰ → **APIs y servicios → Pantalla de consentimiento de OAuth** (o **Google Auth Platform**) → **Comenzar**.
   - Nombre de la aplicación: «Partes de obra». Correo de asistencia: el tuyo.
   - Público: **Externo**. Correo de contacto: el tuyo. Acepta y pulsa **Crear**.
5. En **Público**, pulsa **Publicar aplicación** y confirma. Si no, solo funciona con las cuentas añadidas como «usuarios de prueba».
6. En **Clientes**, pulsa **Crear cliente**, tipo **Aplicación web**:
   - **Orígenes de JavaScript autorizados:** `https://nsegurola-ux.github.io`
   - **URI de redireccionamiento autorizados:** `https://nsegurola-ux.github.io/registro-jornada/movil.html`
   - Pulsa **Crear**.
7. Copia el **ID de cliente** (acaba en `.apps.googleusercontent.com`). En los Ajustes del Power-Up, pégalo en **Google Drive — ID de cliente** y pulsa **Guardar**.

Después, en el móvil, «Nuevo parte» muestra **☁️ Conectar con Google Drive**. La conexión dura una hora y se renueva con un toque.

---

## Uso diario
1. Al empezar la jornada: **⏱ Fichar → Fichar ENTRADA**.
2. Al terminar o al salir a comer: **Fichar SALIDA**. Al volver, otra entrada.
3. En cada obra, el encargado hace el **parte** (móvil: 📋 Nuevo parte; ordenador: tarjeta de la obra → Parte de obra).
4. A final de mes: **Registro de jornada** → fechas del mes → **Informe para firmar / PDF** y **CSV**. Guárdalos.

## A tener en cuenta
- **Ubicación**: depende del navegador. Si no da permiso, se ficha igual, sin ubicación. Si la usáis, informad a los trabajadores (protección de datos) o desactivadla en Ajustes.
- **Conservación legal (4 años)**: los comentarios los puede borrar su autor. Por eso conviene **guardar cada mes el PDF y el CSV** del registro en vuestra carpeta. Los trabajadores y sus representantes deben poder consultar su registro.
- **Actualizar**: se suben los archivos nuevos al mismo sitio y se cambia `version.txt` (y `VERSION` en `movil.html`). Todos los Trello y móviles se actualizan solos.
