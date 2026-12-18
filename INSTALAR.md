# Power-Up «Registro de jornada» para Trello

Sirve para fichar la entrada y la salida y para hacer el **parte de obra** desde las tarjetas de obra de Trello.
Se instala en cualquier Trello: el vuestro o el de otra empresa.

## Qué hace

| Dónde | Qué aparece |
|---|---|
| Tarjeta de obra | Botón **Fichar entrada / salida** y botón **Parte de obra** |
| Tarjeta (frente) | Casco verde con el número de personas trabajando ahí ahora |
| Tarjeta (dentro) | Sección «Jornada y partes de obra» con los fichajes de hoy y el último parte |
| Barra del tablero | **Fichar** (eliges la obra) y **Registro de jornada** (informe de todos) |

- **Fichaje**: entrada, salida y cambio de obra (cierra una y abre otra). Si se olvida un fichaje, se pone la hora real con un motivo obligatorio y queda marcado como «hora declarada».
- **Parte de obra**: carga solo el personal y las horas de los fichajes de ese día en esa obra. Se rellenan los trabajos, materiales, medios, incidencias y observaciones. Se guarda en la tarjeta y se puede **imprimir o guardar como PDF** con casillas de firma.
- **Registro de jornada**: filtros por fechas, trabajador y obra. Muestra los totales y avisa de olvidos (entrada sin salida y tramos demasiado largos). Exporta a **CSV (Excel)** y saca una **hoja por trabajador para firmar**. Desde aquí el encargado puede añadir fichajes olvidados.

### Dónde se guardan los datos
Cada fichaje y cada parte es un **comentario en la tarjeta de la obra** escrito por la propia persona. La fecha y el autor los pone el servidor de Trello, así que no se pueden falsear desde el móvil. No hace falta ninguna base de datos ni servidor propio.
Los fichajes originales nunca se modifican. Las correcciones se añaden como fichajes nuevos y quedan marcadas.

---

## Instalación (unos 15 minutos, una sola vez)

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
En la pestaña **Capacidades** activa:
- Board buttons
- Card buttons
- Card badges
- Card detail badges
- Card back section
- Show settings
- Authorization status
- Show authorization

### Paso 5 · Activarlo en el tablero de obras
En el tablero, abre **Power-Ups → Personalizados → Registro de jornada → Añadir**.

### Paso 6 · Ajustes (engranaje del Power-Up en el tablero)
- Empresa, CIF y centro de trabajo, que salen en el registro impreso.
- **Listas que son obras**: por ejemplo «4 Obra». Así, al fichar desde la barra del tablero, solo salen esas tarjetas.
- Pedir ubicación: sí o no.
- Horas para avisar de un olvido de salida (por defecto, 16).

### Paso 7 · Cada trabajador
- Tiene que ser **miembro del tablero**.
- La primera vez que pulse *Fichar*, le saldrá **Autorizar**. Solo se hace una vez por dispositivo y navegador.

---

## Uso diario
1. Al llegar: abre la tarjeta de la obra → **Fichar entrada**. También puede hacerlo desde la barra del tablero: **Fichar** → elige la obra.
2. Si cambia de obra: abre la otra tarjeta → **Cambiar a esta obra**.
3. Al irse: **Fichar salida**, desde cualquier tarjeta o desde el tablero.
4. Al final del día, el encargado abre **Parte de obra** en la tarjeta. El personal y las horas ya vienen cargados: completa los trabajos, guarda e imprime si hace falta.
5. A final de mes: **Registro de jornada** → fechas del mes → **Informe para firmar / PDF** y **CSV**. Guárdalos.

## A tener en cuenta
- **Móvil**: la app de Trello para móvil no muestra todos los botones de los Power-Ups personalizados. Si en vuestros móviles no aparece «Fichar», abrid **trello.com en el navegador del móvil** y añadidlo a la pantalla de inicio. Probadlo antes de ponerlo en marcha.
- **Ubicación**: depende del navegador. Si no da permiso, se ficha igual, sin ubicación. Si la usáis, informad a los trabajadores (protección de datos) o desactivadla en Ajustes.
- **Conservación legal (4 años)**: los comentarios los puede borrar su autor. Por eso conviene **guardar cada mes el PDF y el CSV** del registro en vuestra carpeta. Los trabajadores y sus representantes deben poder consultar su registro.
- **Varios Trello**: en cada Trello nuevo repite los pasos 2 a 7. El paso 1 (alojamiento) se aprovecha.
- **Actualizar**: sube los archivos nuevos al mismo sitio. Todos los Trello que lo usan se actualizan solos.
