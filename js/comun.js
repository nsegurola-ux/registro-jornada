/* =====================================================================
   Registro de jornada y partes de obra — utilidades comunes
   Power-Up de Trello. Sin dependencias (solo la librería de Trello).

   Dónde se guardan los datos:
   - Cada fichaje (entrada/salida de la jornada) es un COMENTARIO en la
     tarjeta «⏱ Registro de jornada» del tablero, escrito por el propio
     trabajador. Trello pone la fecha y el autor en el servidor, así que no
     se pueden falsear desde el móvil.
   - Cada parte de obra es un comentario en la tarjeta de su obra.
   - Los ajustes y el estado del botón van en el almacenamiento del
     Power-Up (pluginData), que solo hace de caché.
   ===================================================================== */
(function (w) {
  'use strict';

  const qs = new URLSearchParams(w.location.search);
  const KEY = (qs.get('key') || '').trim();
  const NOMBRE = 'Registro de jornada';
  const BASE = new URL('.', w.location.href).href;
  const H = 3600000;

  // ---------- URLs del propio Power-Up (siempre llevan la clave) ----------
  function url(pagina, extra) {
    const u = new URL(pagina, BASE);
    if (KEY) u.searchParams.set('key', KEY);
    if (extra) for (const k in extra) u.searchParams.set(k, extra[k]);
    return u.href;
  }
  function icono(nombre) { return new URL('img/' + nombre + '.svg', BASE).href; }

  function iframe() {
    return w.TrelloPowerUp.iframe({ appKey: KEY, appName: NOMBRE });
  }

  // ---------- Fechas ----------
  const pad = n => String(n).padStart(2, '0');
  function fFecha(ms) { const d = new Date(ms); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function fHora(ms) { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fFechaHora(ms) { return fFecha(ms) + ' ' + fHora(ms); }
  function dia(ms) { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function diaAms(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getTime(); }
  function fDia(s) { const p = s.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function fDur(ms) {
    if (ms == null || ms < 0) return '—';
    const m = Math.round(ms / 60000);
    return Math.floor(m / 60) + ' h ' + pad(m % 60) + ' min';
  }
  function hDec(ms) { return (Math.round(ms / H * 100) / 100).toFixed(2).replace('.', ','); }
  function aInputLocal(ms) { const d = new Date(ms); return dia(ms) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  // ---------- Texto seguro ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function limpiaLinea(s) { return String(s || '').replace(/[\r\n]+/g, ' ').replace(/[\[\]`]/g, '').trim().slice(0, 300); }

  // ---------- Base64 (UTF-8, apto para URL) ----------
  function aB64(obj) {
    const b = new TextEncoder().encode(JSON.stringify(obj));
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function deB64(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  }

  // ---------- API REST de Trello (con el token del propio usuario) ----------
  async function autorizado(t) {
    try { return await t.getRestApi().isAuthorized(); } catch (e) { return false; }
  }

  async function api(t, metodo, ruta, params, cuerpo) {
    if (!KEY) throw new Error('Falta la clave de API (?key=...) en la URL del conector del Power-Up.');
    let tok = null;
    try { tok = await t.getRestApi().getToken(); } catch (e) { tok = null; }
    if (!tok) { const e = new Error('Necesitas autorizar el Power-Up.'); e.sinAuth = true; throw e; }
    const u = new URL('https://api.trello.com/1/' + ruta);
    u.searchParams.set('key', KEY);
    u.searchParams.set('token', tok);
    if (params) for (const k in params) if (params[k] != null) u.searchParams.set(k, params[k]);
    const opc = { method: metodo };
    if (cuerpo) opc.body = cuerpo instanceof FormData ? cuerpo : new URLSearchParams(cuerpo);
    for (let i = 0; i < 4; i++) {
      const r = await fetch(u.href, opc);
      if (r.status === 429) { await new Promise(ok => setTimeout(ok, 1500 * (i + 1))); continue; }
      if (r.status === 401) {
        try { await t.getRestApi().clearToken(); } catch (e) { /* nada */ }
        const e = new Error('La autorización ha caducado. Vuelve a autorizar.'); e.sinAuth = true; throw e;
      }
      if (!r.ok) throw new Error('Trello respondió ' + r.status + ': ' + (await r.text()).slice(0, 200));
      return r.json();
    }
    throw new Error('Trello está limitando las peticiones. Inténtalo en un momento.');
  }

  function comentar(t, idCard, texto) {
    return api(t, 'POST', 'cards/' + idCard + '/actions/comments', null, { text: texto });
  }

  // Comentarios del tablero desde una fecha (con paginación)
  async function comentariosTablero(t, idBoard, desdeMs, hastaMs) {
    const out = [];
    let before = hastaMs ? new Date(hastaMs).toISOString() : null;
    for (let vuelta = 0; vuelta < 50; vuelta++) {
      const pag = await api(t, 'GET', 'boards/' + idBoard + '/actions', {
        filter: 'commentCard', limit: 1000, since: new Date(desdeMs).toISOString(), before: before,
        fields: 'data,date,idMemberCreator', memberCreator_fields: 'fullName,username'
      });
      out.push.apply(out, pag);
      if (pag.length < 1000) break;
      before = pag[pag.length - 1].id;
    }
    return out;
  }

  async function comentariosTarjeta(t, idCard) {
    return api(t, 'GET', 'cards/' + idCard + '/actions', {
      filter: 'commentCard', limit: 1000, fields: 'data,date,idMemberCreator', memberCreator_fields: 'fullName,username'
    });
  }

  // ---------- Formato de los fichajes ----------
  // Marca legible por máquina al final del comentario:
  //   [fichaje:v1:E]                       entrada normal
  //   [fichaje:v1:S:<ms>]                  salida con hora declarada (olvido/corrección)
  //   [fichaje:v1:E:<ms|->:<idMiembro>]    fichaje registrado por otra persona
  const RE_F = /\[fichaje:v1:([ES])(?::(\d+|-))?(?::([0-9a-f]{24}))?\]/;
  // Datos del parte dentro del comentario: formato nuevo (oculto en el enlace «Abrir el parte») o antiguo (código visible)
  const RE_P = /imprimir\.html#p=([A-Za-z0-9_-]+)\)|`parte:v1:([A-Za-z0-9_-]+)`/;
  const RE_NOTA = / · (Nota|Motivo): (.*?) \[fichaje:v1/;
  const RE_UBI = /maps\?q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/;

  function marca(tipo, declaradaMs, idMiembro) {
    let m = '[fichaje:v1:' + tipo;
    if (declaradaMs || idMiembro) m += ':' + (declaradaMs ? Math.round(declaradaMs) : '-');
    if (idMiembro) m += ':' + idMiembro;
    return m + ']';
  }

  function textoFichaje(o) {
    // o: { tipo, hora, declarada, nombre, porOtro, ubic, nota }
    const p = [o.tipo === 'E' ? '🟢 **ENTRADA**' : '🔴 **SALIDA**', fFechaHora(o.hora)];
    if (o.porOtro) p.push('Trabajador: ' + limpiaLinea(o.nombre) + ' (registrado por otra persona)');
    if (o.declarada) p.push('hora declarada, no es la del registro');
    if (o.ubic) p.push('📍 [ubicación](https://maps.google.com/maps?q=' + o.ubic.lat.toFixed(5) + ',' + o.ubic.lon.toFixed(5) + ') ±' + Math.round(o.ubic.prec) + ' m');
    if (o.nota) p.push((o.declarada || o.porOtro ? 'Motivo: ' : 'Nota: ') + limpiaLinea(o.nota));
    return p.join(' · ') + ' ' + marca(o.tipo, o.declarada ? o.hora : null, o.porOtro ? o.idMiembro : null);
  }

  function eventos(acciones) {
    const ev = [];
    for (const a of acciones || []) {
      const txt = (a.data && a.data.text) || '';
      const m = RE_F.exec(txt);
      if (!m || !a.data.card) continue;
      const declarada = m[2] && m[2] !== '-' ? Number(m[2]) : null;
      const idM = m[3] || a.idMemberCreator;
      const n = RE_NOTA.exec(txt);
      const u = RE_UBI.exec(txt);
      ev.push({
        id: a.id, tipo: m[1],
        t: declarada || Date.parse(a.date), tServidor: Date.parse(a.date),
        declarada: !!declarada,
        idMiembro: idM, idAutor: a.idMemberCreator,
        autor: a.memberCreator ? a.memberCreator.fullName : '',
        porOtro: idM !== a.idMemberCreator,
        idCard: a.data.card.id, obra: a.data.card.name,
        nota: n ? n[2] : '', ubic: u ? (u[1] + ',' + u[2]) : ''
      });
    }
    return ev.sort((x, y) => x.t - y.t || x.tServidor - y.tServidor);
  }

  // Empareja entradas y salidas de cada trabajador -> tramos de trabajo
  function tramos(evs, horasOlvido, ahora) {
    ahora = ahora || Date.now();
    const limite = (horasOlvido || 16) * H;
    const porM = {};
    for (const e of evs) (porM[e.idMiembro] = porM[e.idMiembro] || []).push(e);
    const out = [];
    const tramo = (e, s, aviso) => {
      const r = {
        idMiembro: (e || s).idMiembro, idCard: (e || s).idCard, obra: (e || s).obra,
        entrada: e ? e.t : null, salida: s ? s.t : null, ms: 0, avisos: [], notas: [], ev: [e, s].filter(Boolean)
      };
      if (e && s) r.ms = s.t - e.t;
      if (aviso) r.avisos.push(aviso);
      if (aviso === 'En curso') r.ms = ahora - e.t;
      for (const x of r.ev) {
        if (x.declarada) r.avisos.push((x.tipo === 'E' ? 'Entrada' : 'Salida') + ' con hora declarada (registrada el ' + fFechaHora(x.tServidor) + ')');
        if (x.porOtro) r.avisos.push((x.tipo === 'E' ? 'Entrada' : 'Salida') + ' registrada por ' + x.autor);
        if (x.nota) r.notas.push(x.nota);
      }
      if (e && s && r.ms > limite) r.avisos.push('Tramo de más de ' + (horasOlvido || 16) + ' h');
      return r;
    };
    for (const id in porM) {
      let abierto = null;
      for (const e of porM[id]) {
        if (e.tipo === 'E') {
          if (abierto) out.push(tramo(abierto, null, 'Entrada sin salida'));
          abierto = e;
        } else if (abierto) { out.push(tramo(abierto, e)); abierto = null; }
        else out.push(tramo(null, e, 'Salida sin entrada'));
      }
      if (abierto) out.push(tramo(abierto, null, ahora - abierto.t > limite ? 'Entrada sin salida' : 'En curso'));
    }
    return out.sort((a, b) => (a.entrada || a.salida) - (b.entrada || b.salida));
  }

  // Estado actual del usuario en este tablero (última entrada sin salida)
  async function miEstado(t, idBoard, idYo, horasOlvido) {
    const acc = await comentariosTablero(t, idBoard, Date.now() - 4 * 24 * H);
    const ev = eventos(acc).filter(e => e.idMiembro === idYo);
    const ult = ev[ev.length - 1];
    if (!ult || ult.tipo !== 'E') return null;
    ult.olvido = Date.now() - ult.t > (horasOlvido || 16) * H;
    return ult;
  }

  // Agrupa los tramos por trabajador y día (una jornada puede tener varios tramos: p. ej. pausa de comida)
  function jornadas(trs) {
    const g = {};
    for (const x of trs) {
      const k = x.idMiembro + '|' + dia(x.entrada || x.salida);
      (g[k] = g[k] || { idMiembro: x.idMiembro, dia: dia(x.entrada || x.salida), tramos: [], ms: 0, avisos: [], notas: [] });
      g[k].tramos.push(x);
      if (x.entrada && x.salida) g[k].ms += x.ms;
      g[k].avisos.push.apply(g[k].avisos, x.avisos);
      g[k].notas.push.apply(g[k].notas, x.notas);
    }
    return Object.keys(g).map(k => g[k]).sort((a, b) => a.dia.localeCompare(b.dia));
  }

  // Tarjeta donde se guardan los fichajes (una por tablero). Se crea sola si no existe.
  const NOMBRE_TARJETA = '⏱ Registro de jornada';
  async function tarjetaRegistro(t, aj) {
    const cards = await t.cards('id', 'name', 'idList');
    let c = aj.idCardRegistro && cards.find(x => x.id === aj.idCardRegistro);
    if (!c) c = cards.find(x => x.name.indexOf(NOMBRE_TARJETA) === 0);
    if (!c) {
      const lists = await t.lists('id', 'name');
      const idList = (aj.idListRegistro && lists.find(l => l.id === aj.idListRegistro) ? aj.idListRegistro : lists[0] && lists[0].id);
      if (!idList) throw new Error('El tablero no tiene listas donde crear la tarjeta del registro.');
      c = await api(t, 'POST', 'cards', null, {
        idList, pos: 'bottom', name: NOMBRE_TARJETA + ' (no borrar ni archivar)',
        desc: 'Aquí se guardan los fichajes de entrada y salida del Power-Up «Registro de jornada». ' +
          'Cada comentario es un fichaje. No borres esta tarjeta ni sus comentarios: es el registro legal de jornada (conservar 4 años).'
      });
    }
    if (c.id !== aj.idCardRegistro) {
      try { aj.idCardRegistro = c.id; await t.set('board', 'shared', 'ajustes', aj); } catch (e) { /* sin permiso: se busca por nombre */ }
    }
    return c.id;
  }

  // Caché rápida (pluginData) para el texto del botón
  async function guardarCache(t, estado) {
    try {
      if (estado) await t.set('member', 'private', 'abierto', { t: estado.t });
      else await t.remove('member', 'private', 'abierto');
    } catch (e) { /* caché no crítica */ }
  }

  // ---------- Partes de obra (mismo formato desde el ordenador y el móvil) ----------
  // Enlace que abre la hoja del parte (los datos van dentro del enlace)
  // f (opcional): las fotos reducidas (ver fotosEnlace), para que la hoja las enseñe y haga el PDF con ellas
  function enlaceParte(d, f) { return new URL('imprimir.html', BASE).href + '#p=' + aB64(d) + (f ? '&f=' + f : ''); }

  // Reduce las fotos para meterlas en el enlace del parte: «ancho.alto.base64url» separadas por «~».
  // Trello admite enlaces de adjunto muy largos (probado 1,5 MB); se apunta a no pasar de ~1 MB en total.
  async function fotosEnlace(imgs) {
    const una = (im, max, q) => new Promise(ok => {
      const i = new Image();
      i.onload = () => {
        const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
        c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        const b = c.toDataURL('image/jpeg', q).split(',')[1].replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        ok(c.width + '.' + c.height + '.' + b);
      };
      i.onerror = () => ok('');
      i.src = im.dataUrl;
    });
    let out = '';
    for (const [max, q] of [[1200, 0.6], [900, 0.5], [700, 0.45], [500, 0.4]]) {
      out = (await Promise.all(imgs.map(im => una(im, max, q)))).filter(Boolean).join('~');
      if (out.length < 1000000) break;
    }
    return out;
  }
  function leerFotosEnlace(f) {
    return String(f || '').split('~').filter(Boolean).map(x => {
      const [w, h, b] = x.split('.');
      let s = b.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
      return { w: +w, h: +h, dataUrl: 'data:image/jpeg;base64,' + s };
    });
  }
  // Nombre corto del parte, como aparece en la lista de la tarjeta
  function tituloParte(d) {
    return ('Parte ' + fDia(d.fecha) + (d.resp ? ' · ' + d.resp : '') + (d.fotos ? ' · 📷 ' + d.fotos : '')).replace(/[\[\]]/g, '');
  }
  // Comentario del parte: una sola línea con enlace, sin códigos a la vista.
  // Si el PDF está en Google Drive, el nombre abre el PDF con fotos y «hoja» abre la hoja (que guarda los datos).
  function textoParte(d) {
    if (d.driveUrl) return '📋 [' + tituloParte(d) + '](' + d.driveUrl + ') · [hoja](' + enlaceParte(d) + ')';
    return '📋 [' + tituloParte(d) + '](' + enlaceParte(d) + ')';
  }
  // Texto del elemento de la lista «📋 Partes de obra»: abre el PDF de Drive si lo hay
  function textoLista(d) { return '[' + tituloParte(d) + '](' + (d.driveUrl || enlaceParte(d)) + ')'; }

  // ---------- Google Drive: copia del PDF con un enlace que se abre sin sesión de Trello ----------
  const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
  async function gapi(token, metodo, url, cuerpo, tipo) {
    const opc = { method: metodo, headers: { Authorization: 'Bearer ' + token } };
    if (cuerpo) { opc.body = cuerpo; if (tipo) opc.headers['Content-Type'] = tipo; }
    const r = await fetch(url, opc);
    if (r.status === 401) { const e = new Error('La conexión con Google Drive ha caducado.'); e.sinGoogle = true; throw e; }
    if (!r.ok) throw new Error('Google Drive respondió ' + r.status + ': ' + (await r.text()).slice(0, 200));
    return r.json();
  }
  async function carpetaDrive(token, nombre, padre) {
    const q = "mimeType='application/vnd.google-apps.folder' and trashed=false and name='" + nombre.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "' and '" + (padre || 'root') + "' in parents";
    const r = await gapi(token, 'GET', 'https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q));
    if (r.files && r.files.length) return r.files[0].id;
    const meta = { name: nombre, mimeType: 'application/vnd.google-apps.folder' };
    if (padre) meta.parents = [padre];
    return (await gapi(token, 'POST', 'https://www.googleapis.com/drive/v3/files?fields=id', JSON.stringify(meta), 'application/json')).id;
  }
  // Sube el PDF a «Partes de obra / <obra>» y lo deja visible para quien tenga el enlace. Devuelve el enlace.
  async function subirDrive(token, blob, nombre, obra) {
    const raiz = await carpetaDrive(token, 'Partes de obra');
    const sub = await carpetaDrive(token, String(obra || 'Sin obra').replace(/[\/\\]/g, '-').slice(0, 120), raiz);
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify({ name: nombre, parents: [sub], mimeType: 'application/pdf' })], { type: 'application/json' }));
    fd.append('file', blob, nombre);
    const f = await gapi(token, 'POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', fd);
    await gapi(token, 'POST', 'https://www.googleapis.com/drive/v3/files/' + f.id + '/permissions', JSON.stringify({ role: 'reader', type: 'anyone' }), 'application/json');
    return 'https://drive.google.com/file/d/' + f.id + '/view';
  }
  // Ordenador (dentro de Trello): permiso de Google con su ventanita. Hay que llamarlo al pulsar un botón.
  let gTok = null, gExp = 0;
  function tokenGoogleVentana(clientId) {
    if (gTok && gExp - Date.now() > 120000) return Promise.resolve(gTok);
    return new Promise((ok, mal) => {
      const g = w.google && w.google.accounts && w.google.accounts.oauth2;
      if (!g) return mal(new Error('no se pudo cargar el acceso a Google'));
      g.initTokenClient({
        client_id: clientId, scope: DRIVE_SCOPE,
        callback: r => {
          if (r.error) return mal(new Error(r.error_description || r.error));
          gTok = r.access_token; gExp = Date.now() + (Number(r.expires_in) || 3600) * 1000; ok(gTok);
        },
        error_callback: e => mal(new Error((e && (e.message || e.type)) || 'se cerró la ventana de Google'))
      }).requestAccessToken();
    });
  }
  // Rehace el comentario y el elemento de la lista de un parte ya guardado (p. ej. al subirlo después a Drive)
  async function rehacerParte(llamar, idCard, idAccion, idItem, d) {
    if (idAccion) await llamar('PUT', 'actions/' + idAccion, null, { text: textoParte(d) });
    if (idItem) {
      // El enlace de un adjunto no se puede cambiar: se quita y se pone de nuevo
      try { await llamar('DELETE', 'cards/' + idCard + '/attachments/' + idItem); } catch (e) { if (e.sinAuth) throw e; }
      await apuntarParte(llamar, idCard, d);
    }
  }

  // Apunta el parte en «Adjuntos» de la tarjeta como un enlace con nombre («📋 Parte 18/12/2026 · …»).
  // En la app de Trello del móvil se abre al tocarlo y no enseña el enlace (una lista de comprobación
  // sí lo enseñaba al tocar, como texto para editar). llamar(metodo, ruta, params, cuerpo) hace la llamada a Trello.
  // Abre el PDF de Drive o, si no lo hay, la hoja del parte.
  // (Un enlace al PDF guardado en Trello no sirve: la app de Trello lo convierte en volver a abrir la tarjeta.)
  const LISTA_PARTES = '📋 Partes de obra';
  function nombreEnlace(d) { return '📋 ' + tituloParte(d); }
  // Ya no se apunta nada (2026-12-19: el usuario prefiere solo el PDF en «Adjuntos»). Se deja por compatibilidad.
  async function apuntarParte() { return null; }

  // ---------- Almacén de fotos de los partes ----------
  // Desde el navegador no se pueden descargar los adjuntos de Trello. Para poder MODIFICAR un parte y rehacer
  // su PDF con las fotos, se guarda una copia reducida en una tarjeta ARCHIVADA del tablero (no se ve),
  // como adjunto de enlace llamado «parte:<id del PDF>».
  const ALMACEN = '📷 Fotos de los partes (no borrar)';
  const almacenes = {};
  async function almacen(llamar, idCard, crear) {
    const c = await llamar('GET', 'cards/' + idCard, { fields: 'idBoard,idList' });
    if (almacenes[c.idBoard]) return almacenes[c.idBoard];
    const cs = await llamar('GET', 'boards/' + c.idBoard + '/cards/closed', { fields: 'name' });
    let a = cs.find(x => x.name === ALMACEN);
    if (!a && crear) {
      a = await llamar('POST', 'cards', null, { idList: c.idList, name: ALMACEN, pos: 'bottom',
        desc: 'Tarjeta archivada que usa el Power-Up «Registro de jornada» para guardar las fotos de los partes de obra y poder modificarlos. No la borres.' });
      await llamar('PUT', 'cards/' + a.id, null, { closed: 'true' });
    }
    return a ? (almacenes[c.idBoard] = a.id) : null;
  }
  async function guardarFotos(llamar, idCard, pdfId, imgs) {
    if (!pdfId || !imgs.length) return;
    const al = await almacen(llamar, idCard, true);
    const f = await fotosEnlace(imgs);
    await llamar('POST', 'cards/' + al + '/attachments', null, { url: new URL('imprimir.html', BASE).href + '#fotos&f=' + f, name: 'parte:' + pdfId });
  }
  async function buscarFotos(llamar, idCard, pdfId) {
    if (!pdfId) return null;
    const al = await almacen(llamar, idCard, false);
    if (!al) return null;
    const x = (await llamar('GET', 'cards/' + al + '/attachments', { fields: 'name' })).find(a => a.name === 'parte:' + pdfId);
    return x ? { al, id: x.id } : null;
  }
  // Fotos guardadas de un parte: [{dataUrl, w, h}] o null si no las hay
  async function leerFotos(llamar, idCard, pdfId) {
    const x = await buscarFotos(llamar, idCard, pdfId);
    if (!x) return null;
    const a = await llamar('GET', 'cards/' + x.al + '/attachments/' + x.id, { fields: 'url' });
    const i = (a.url || '').indexOf('&f=');
    return i > 0 ? leerFotosEnlace(a.url.slice(i + 3)) : null;
  }
  async function borrarFotos(llamar, idCard, pdfId) {
    const x = await buscarFotos(llamar, idCard, pdfId);
    if (x) await llamar('DELETE', 'cards/' + x.al + '/attachments/' + x.id);
  }

  // Guarda un parte nuevo o modificado en la tarjeta de la obra (lo usan el móvil y el ordenador).
  // o = { d, nuevas: [File], previas: [{dataUrl,w,h,id}], editando: parte anterior (de leerPartes) o null,
  //       idYo, autor, drive: async (blob, nombre) => enlace (opcional), avance: texto => {} }
  // Devuelve { d, pdf (Blob o null), accion, avisoPdf, nFotos }
  async function guardarParte(llamar, o) {
    const d = o.d, ed = o.editando, av = o.avance || (() => {});
    const dd = fDia(d.fecha).replace(/\//g, '-');
    const ids = [], imgs = [];
    for (const p of o.previas || []) { if (p.id) ids.push(p.id); imgs.push({ dataUrl: p.dataUrl, w: p.w, h: p.h }); }
    const desde = ed && ed.fotosIds ? ed.fotosIds.length : 0;
    const nuevas = o.nuevas || [];
    for (let i = 0; i < nuevas.length; i++) {
      av('Subiendo foto ' + (i + 1) + ' de ' + nuevas.length + '…');
      const c = await comprimir(nuevas[i]);
      const nombre = 'Parte ' + dd + ' - foto ' + (desde + i + 1) + '.jpg';
      const fd = new FormData(); fd.append('file', c.blob, nombre); fd.append('name', nombre);
      const at = await llamar('POST', 'cards/' + d.idCard + '/attachments', null, fd);
      if (at && at.id) ids.push(at.id);
      if (c.w) imgs.push({ dataUrl: await aDataUrl(c.blob), w: c.w, h: c.h });
    }
    if (ids.length) d.fotosIds = ids; else delete d.fotosIds;
    d.fotos = imgs.length;
    if (ed) d.modificado = Date.now();
    // PDF con las fotos dentro; al modificar, el PDF anterior se sustituye
    let pdf = null, avisoPdf = '';
    try {
      av('Creando el PDF del parte…');
      pdf = await pdfParte(d, imgs, o.autor);
      if (ed && ed.pdfId) { try { await llamar('DELETE', 'cards/' + d.idCard + '/attachments/' + ed.pdfId); } catch (e) { if (e.sinAuth) throw e; } }
      const usados = (await llamar('GET', 'cards/' + d.idCard + '/attachments', { fields: 'name' })).map(x => x.name);
      const nombrePdf = nombreLibre('Parte de obra ' + dd, '.pdf', usados);
      const fd = new FormData(); fd.append('file', pdf, nombrePdf); fd.append('name', nombrePdf); fd.append('mimeType', 'application/pdf');
      av('Adjuntando el PDF a la tarjeta…');
      const at = await llamar('POST', 'cards/' + d.idCard + '/attachments', null, fd);
      if (at && at.id) { d.pdfId = at.id; d.pdfNombre = nombrePdf; }
    } catch (e) { if (e.sinAuth) throw e; avisoPdf = e.message; }
    if (o.drive && pdf) d.driveUrl = await o.drive(pdf, d.pdfNombre || 'Parte de obra ' + dd + '.pdf');
    // Comentario: si el parte es mío se corrige el mismo; si no, se añade uno nuevo que sustituye al anterior
    av('Guardando parte…');
    let accion = null;
    if (ed && ed._id && ed._idMiembro && ed._idMiembro === o.idYo) {
      try { accion = await llamar('PUT', 'actions/' + ed._id, null, { text: textoParte(d) }); } catch (e) { if (e.sinAuth) throw e; accion = null; }
    }
    if (!accion) accion = await llamar('POST', 'cards/' + d.idCard + '/actions/comments', null, { text: textoParte(d) });
    // Copia de las fotos para poder volver a modificarlo
    try {
      if (ed && ed.pdfId) await borrarFotos(llamar, d.idCard, ed.pdfId);
      if (d.pdfId && imgs.length) { av('Guardando las fotos para poder modificarlo…'); await guardarFotos(llamar, d.idCard, d.pdfId, imgs); }
    } catch (e) { if (e.sinAuth) throw e; }
    return { d, pdf, accion, avisoPdf, nFotos: imgs.length };
  }

  // Reduce la foto a 1600 px en JPEG. Devuelve { blob, w, h } (w/h = 0 si no se pudo leer)
  function comprimir(file) {
    return new Promise(ok => {
      const img = new Image();
      img.onload = () => {
        const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => ok(b ? { blob: b, w: c.width, h: c.height } : { blob: file, w: 0, h: 0 }), 'image/jpeg', 0.82);
      };
      img.onerror = () => ok({ blob: file, w: 0, h: 0 });
      img.src = URL.createObjectURL(file);
    });
  }

  // ---------- PDF del parte (con las fotos dentro), que se adjunta a la tarjeta ----------
  let cargaJsPDF = null;
  function jsPDFlib() {
    if (w.jspdf) return Promise.resolve(w.jspdf.jsPDF);
    if (!cargaJsPDF) cargaJsPDF = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      s.onload = () => ok(w.jspdf.jsPDF);
      s.onerror = () => { cargaJsPDF = null; mal(new Error('no se pudo cargar el generador de PDF')); };
      document.head.appendChild(s);
    });
    return cargaJsPDF;
  }
  const aDataUrl = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
  // Las fuentes básicas del PDF solo admiten caracteres latinos: se quitan emojis y similares
  const lat = s => String(s == null ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/…/g, '...').replace(/[^\x09\x0A\x0D\x20-\xFF€]/g, '');

  async function pdfParte(d, imgs, autor) {
    const JsPDF = await jsPDFlib();
    const pdf = new JsPDF({ unit: 'mm', format: 'a4' });
    const M = 15, W = 210 - 2 * M, ALTO = 297 - M;
    let y = M;
    const salto = h => { if (y + h > ALTO) { pdf.addPage(); y = M; } };
    const fuente = (tam, negrita) => { pdf.setFontSize(tam); pdf.setFont('helvetica', negrita ? 'bold' : 'normal'); };
    const cabecera = titulo => {
      fuente(15, true); pdf.text(titulo, M, y + 5);
      fuente(10, false); pdf.text('Fecha: ' + fDia(d.fecha), M + W, y + 5, { align: 'right' });
      y += 10;
      const emp = [d.empresa, d.cif ? 'CIF ' + d.cif : ''].filter(Boolean).join(' · ');
      if (emp) { fuente(10, true); pdf.text(lat(emp), M, y + 1); y += 5; }
      pdf.setLineWidth(0.6); pdf.line(M, y, M + W, y); y += 6;
    };
    cabecera('PARTE DE OBRA');
    fuente(10, true); pdf.text('Obra:', M, y);
    fuente(10, false); const lo = pdf.splitTextToSize(lat(d.obra), W - 27); pdf.text(lo, M + 27, y); y += lo.length * 4.6;
    const linea = (et, v) => { if (!v) return; fuente(10, true); pdf.text(et, M, y); fuente(10, false); pdf.text(lat(v), M + 27, y); y += 5; };
    linea('Responsable:', d.resp); linea('Tiempo:', d.clima);
    y += 2;
    // Personal
    const col = [M, M + 95, M + 155, M + W];
    const fila = (cels, negrita, fondo) => {
      salto(7);
      if (fondo) { pdf.setFillColor(235, 235, 235); pdf.rect(M, y, W, 6.5, 'F'); }
      pdf.setLineWidth(0.2); pdf.rect(M, y, W, 6.5); pdf.line(col[1], y, col[1], y + 6.5); pdf.line(col[2], y, col[2], y + 6.5);
      fuente(9, negrita);
      pdf.text(pdf.splitTextToSize(lat(cels[0]), col[1] - col[0] - 3)[0] || '', col[0] + 1.5, y + 4.5);
      pdf.text(pdf.splitTextToSize(lat(cels[1]), col[2] - col[1] - 3)[0] || '', col[1] + 1.5, y + 4.5);
      pdf.text(lat(cels[2]), col[3] - 1.5, y + 4.5, { align: 'right' });
      y += 6.5;
    };
    fila(['Nombre', 'Empresa', 'Horas'], true, true);
    let tot = 0;
    for (const x of d.personal) { tot += x.h || 0; fila([x.n, x.emp, x.h != null ? x.h.toFixed(2).replace('.', ',') : ''], false); }
    fila(['', 'Total horas', tot.toFixed(2).replace('.', ',')], true, true);
    y += 4;
    // Apartados
    for (const [t, v] of [['TRABAJOS REALIZADOS', d.trabajos], ['MATERIALES EMPLEADOS', d.materiales], ['MAQUINARIA Y MEDIOS AUXILIARES', d.medios], ['INCIDENCIAS / SEGURIDAD', d.incidencias], ['OBSERVACIONES', d.observaciones]]) {
      fuente(10, false);
      const ls = v ? pdf.splitTextToSize(lat(v), W - 4) : [];
      salto(10);
      fuente(8.5, true); pdf.setTextColor(70); pdf.text(t, M, y); pdf.setTextColor(0); y += 1.5;
      fuente(10, false);
      let i = 0;
      do {
        const caben = Math.max(1, Math.floor((ALTO - y - 3) / 4.6));
        const trozo = ls.slice(i, i + caben);
        const h = Math.max(8, trozo.length * 4.6 + 3);
        pdf.setLineWidth(0.2); pdf.rect(M, y, W, h);
        if (trozo.length) pdf.text(trozo, M + 2, y + 5);
        y += h; i += caben;
        if (i < ls.length) { pdf.addPage(); y = M; }
      } while (i < ls.length);
      y += 4;
    }
    if (imgs.length) { fuente(9, false); pdf.text('Fotos: ' + imgs.length + ' (en las páginas siguientes)', M, y + 2); y += 6; }
    salto(28); y += 14;
    pdf.setLineWidth(0.3); pdf.line(M, y, M + 85, y); pdf.line(M + W - 85, y, M + W, y);
    fuente(8.5, false); pdf.text('Firma del responsable', M, y + 4); pdf.text('Conforme (cliente / dirección facultativa)', M + W - 85, y + 4);
    // Fotos: dos por página
    for (let i = 0; i < imgs.length; i++) {
      if (i % 2 === 0) { pdf.addPage(); y = M; cabecera('FOTOS DEL PARTE'); fuente(10, false); pdf.text(pdf.splitTextToSize(lat(d.obra), W)[0], M, y); y += 5; }
      const caja = (ALTO - M - 30) / 2 - 10, im = imgs[i];
      const s = Math.min(W / im.w, caja / im.h), w = im.w * s, h = im.h * s;
      pdf.addImage(im.dataUrl, 'JPEG', M + (W - w) / 2, y, w, h);
      y += h + 2; fuente(8, false); pdf.text('Foto ' + (i + 1), M, y + 2); y += 8;
    }
    const n = pdf.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i); fuente(7.5, false); pdf.setTextColor(110);
      pdf.text('Parte de obra ' + fDia(d.fecha) + ' · generado el ' + fFechaHora(Date.now()) + ' por ' + lat(autor || '') + ' · página ' + i + ' de ' + n, M, 297 - 8);
      pdf.setTextColor(0);
    }
    return pdf.output('blob');
  }

  // Nombre de archivo que no repita uno ya adjunto: «Parte de obra 18-12-2026.pdf», «… (2).pdf»…
  function nombreLibre(base, ext, usados) {
    const u = new Set(usados || []);
    let n = base + ext, i = 2;
    while (u.has(n)) n = base + ' (' + (i++) + ')' + ext;
    return n;
  }
  // Enlace de descarga del PDF del parte (adjunto en la tarjeta; Trello pide haber iniciado sesión)
  function urlPdf(p) {
    return 'https://trello.com/1/cards/' + p.idCard + '/attachments/' + p.pdfId + '/download/' + encodeURIComponent(p.pdfNombre || 'parte.pdf');
  }

  function leerPartes(acc) {
    const out = [];
    for (const a of acc || []) {
      const m = RE_P.exec((a.data && a.data.text) || '');
      if (!m) continue;
      try {
        const p = deB64(m[1] || m[2]);
        p._autor = a.memberCreator ? a.memberCreator.fullName : ''; p._cuando = Date.parse(a.date);
        p._id = a.id; p._idMiembro = a.idMemberCreator || (a.memberCreator && a.memberCreator.id) || '';
        out.push(p);
      } catch (e) { /* parte ilegible */ }
    }
    return out.sort((x, y) => y.fecha.localeCompare(x.fecha) || y._cuando - x._cuando);
  }

  // ---------- Ubicación (opcional) ----------
  function ubicacion() {
    return new Promise(ok => {
      if (!navigator.geolocation) return ok(null);
      const tm = setTimeout(() => ok(null), 9000);
      try {
        navigator.geolocation.getCurrentPosition(
          p => { clearTimeout(tm); ok({ lat: p.coords.latitude, lon: p.coords.longitude, prec: p.coords.accuracy }); },
          () => { clearTimeout(tm); ok(null); },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
      } catch (e) { clearTimeout(tm); ok(null); }
    });
  }

  // ---------- Ajustes, obras y miembros ----------
  const AJUSTES_DEF = { empresa: '', cif: '', centro: '', ubicacion: true, listas: [], horasOlvido: 16, idListRegistro: '', idCardRegistro: '', googleClientId: '' };
  async function ajustes(t) {
    try { return Object.assign({}, AJUSTES_DEF, await t.get('board', 'shared', 'ajustes', {})); }
    catch (e) { return Object.assign({}, AJUSTES_DEF); }
  }

  async function obras(t, aj) {
    const [cards, lists] = await Promise.all([t.cards('id', 'name', 'idList', 'closed'), t.lists('id', 'name')]);
    const filtro = aj && aj.listas && aj.listas.length ? new Set(aj.listas) : null;
    const grupos = [];
    for (const l of lists) {
      if (filtro && !filtro.has(l.id)) continue;
      const cs = cards.filter(c => c.idList === l.id && !c.closed);
      if (cs.length) grupos.push({ lista: l.name, cards: cs });
    }
    return grupos;
  }
  function opcionesObras(grupos, sel) {
    return grupos.map(g => '<optgroup label="' + esc(g.lista) + '">' +
      g.cards.map(c => '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
      '</optgroup>').join('');
  }

  async function miembros(t) {
    const b = await t.board('members');
    const m = {};
    for (const x of b.members || []) m[x.id] = x.fullName || x.username;
    return m;
  }

  // ---------- Pantalla de autorización ----------
  function pintarAutorizar(t, cont, despues, motivo) {
    if (!KEY) {
      cont.innerHTML = '<div class="aviso error">El Power-Up no está bien instalado: falta <code>?key=TU_CLAVE</code> al final de la URL del conector. Revisa el paso 3 de INSTALAR.</div>';
      return t.sizeTo && t.sizeTo(document.body).catch(() => {});
    }
    cont.innerHTML =
      '<p>' + esc(motivo || 'Para fichar y hacer partes, autoriza el Power-Up una sola vez.') + '</p>' +
      '<p class="suave">Los fichajes se guardan como comentarios tuyos en la tarjeta de cada obra.</p>' +
      '<button class="mod-primary" id="btnAutorizar">Autorizar</button><div id="errAut"></div>';
    document.getElementById('btnAutorizar').onclick = () => {
      t.getRestApi().authorize({ scope: 'read,write', expiration: 'never' })
        .then(() => despues())
        .catch(e => { document.getElementById('errAut').innerHTML = '<div class="aviso error">No se pudo autorizar: ' + esc(e && e.message || e) + '</div>'; });
    };
    if (t.sizeTo) t.sizeTo(document.body).catch(() => {});
  }

  function errorEn(cont, e, t, reintentar) {
    if (e && e.sinAuth && t) return pintarAutorizar(t, cont, reintentar, e.message);
    cont.insertAdjacentHTML('beforeend', '<div class="aviso error">' + esc(e && e.message || e) + '</div>');
    if (t && t.sizeTo) t.sizeTo(document.body).catch(() => {});
  }

  // ---------- CSV (Excel en español: ; y BOM) ----------
  function csv(filas) {
    return '\ufeff' + filas.map(f => f.map(v => {
      v = v == null ? '' : String(v);
      return /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }).join(';')).join('\r\n');
  }
  function descargar(nombre, texto, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo || 'text/csv;charset=utf-8' }));
    a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  w.PU = {
    KEY, NOMBRE, H, url, icono, iframe,
    fFecha, fHora, fFechaHora, dia, diaAms, fDia, fDur, hDec, aInputLocal, pad,
    esc, limpiaLinea, aB64, deB64,
    autorizado, api, comentar, comentariosTablero, comentariosTarjeta,
    RE_P, fotosEnlace, leerFotosEnlace, guardarParte, leerFotos, guardarFotos, borrarFotos, textoParte, textoLista, tituloParte, enlaceParte, apuntarParte, rehacerParte, DRIVE_SCOPE, subirDrive, tokenGoogleVentana, leerPartes, urlPdf, comprimir, aDataUrl, pdfParte, nombreLibre, textoFichaje, eventos, tramos, jornadas, miEstado, guardarCache, tarjetaRegistro,
    ubicacion, ajustes, obras, opcionesObras, miembros,
    pintarAutorizar, errorEn, csv, descargar
  };
})(window);
