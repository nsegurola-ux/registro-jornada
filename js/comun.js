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
    if (cuerpo) opc.body = new URLSearchParams(cuerpo);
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
  const RE_P = /`parte:v1:([A-Za-z0-9_-]+)`/;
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
  function textoParte(d) {
    const tot = d.personal.reduce((s, p) => s + (p.h || 0), 0);
    const l = ['📋 **PARTE DE OBRA — ' + fDia(d.fecha) + '**'];
    if (d.resp) l.push('**Responsable:** ' + d.resp);
    if (d.clima) l.push('**Tiempo:** ' + d.clima);
    if (d.personal.length) l.push('**Personal (' + d.personal.length + ', ' + tot.toFixed(2).replace('.', ',') + ' h):** ' +
      d.personal.map(p => p.n + (p.e ? ' ' + p.e + '–' + (p.s || '?') : '') + (p.h != null ? ' (' + String(p.h).replace('.', ',') + ' h)' : '')).join('; '));
    const sec = [['Trabajos realizados', d.trabajos], ['Materiales', d.materiales], ['Maquinaria y medios', d.medios], ['Incidencias', d.incidencias], ['Observaciones', d.observaciones]];
    for (const s of sec) if (s[1]) l.push('**' + s[0] + ':** ' + s[1]);
    if (d.fotos) l.push('**Fotos:** ' + d.fotos + ' (adjuntas en la tarjeta)');
    const copia = Object.assign({}, d); delete copia.empresa; delete copia.cif;
    l.push('`parte:v1:' + aB64(copia) + '`');
    return l.join('\n');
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
      try { const p = deB64(m[1]); p._autor = a.memberCreator ? a.memberCreator.fullName : ''; p._cuando = Date.parse(a.date); out.push(p); } catch (e) { /* parte ilegible */ }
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
  const AJUSTES_DEF = { empresa: '', cif: '', centro: '', ubicacion: true, listas: [], horasOlvido: 16, idListRegistro: '', idCardRegistro: '' };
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
    RE_P, textoParte, leerPartes, urlPdf, textoFichaje, eventos, tramos, jornadas, miEstado, guardarCache, tarjetaRegistro,
    ubicacion, ajustes, obras, opcionesObras, miembros,
    pintarAutorizar, errorEn, csv, descargar
  };
})(window);
