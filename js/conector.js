/* Conector del Power-Up: declara botones, insignias y secciones en Trello */
(function () {
  'use strict';
  const H = PU.H;

  function popupFichar(t, ev) {
    return t.popup({ title: 'Fichaje', url: PU.url('fichar.html'), height: 360, mouseEvent: ev });
  }

  async function presentesVivos(t) {
    const aj = await PU.ajustes(t);
    const p = await t.get('card', 'shared', 'presentes', {});
    const lim = Date.now() - (aj.horasOlvido || 16) * H;
    return Object.keys(p).map(k => p[k]).filter(x => x && x.t > lim);
  }

  TrelloPowerUp.initialize({
    'board-buttons': function () {
      return [
        {
          icon: { dark: PU.icono('reloj-blanco'), light: PU.icono('reloj') },
          text: 'Fichar',
          callback: t => popupFichar(t)
        },
        {
          icon: { dark: PU.icono('tabla-blanco'), light: PU.icono('tabla') },
          text: 'Registro de jornada',
          callback: t => t.modal({ title: 'Registro de jornada', url: PU.url('registro.html'), fullscreen: true })
        }
      ];
    },

    'card-buttons': async function (t) {
      let texto = 'Fichar entrada';
      try {
        const ab = await t.get('member', 'private', 'abierto');
        const card = t.getContext().card;
        if (ab && ab.c === card) texto = 'Fichar salida';
        else if (ab) texto = 'Fichar (estás en otra obra)';
      } catch (e) { /* sin caché */ }
      return [
        { icon: PU.icono('reloj'), text: texto, callback: t2 => popupFichar(t2) },
        {
          icon: PU.icono('parte'), text: 'Parte de obra',
          callback: t2 => t2.modal({ title: 'Parte de obra', url: PU.url('parte.html'), fullscreen: false, height: 720 })
        }
      ];
    },

    'card-badges': async function (t) {
      const p = await presentesVivos(t);
      if (!p.length) return [];
      return [{ icon: PU.icono('casco'), text: String(p.length), color: 'green', title: 'Trabajando ahora: ' + p.map(x => x.n).join(', ') }];
    },

    'card-detail-badges': async function (t) {
      const p = await presentesVivos(t);
      if (!p.length) return [];
      return [{
        title: 'En obra ahora', color: 'green',
        text: p.map(x => x.n + ' (' + PU.fHora(x.t) + ')').join(', '),
        callback: t2 => popupFichar(t2)
      }];
    },

    'card-back-section': function (t) {
      return {
        title: 'Jornada y partes de obra',
        icon: PU.icono('reloj'),
        content: { type: 'iframe', url: t.signUrl(PU.url('seccion.html')), height: 140 }
      };
    },

    'show-settings': function (t) {
      return t.popup({ title: 'Ajustes del registro de jornada', url: PU.url('ajustes.html'), height: 520 });
    },

    'authorization-status': function (t) {
      return PU.autorizado(t).then(a => ({ authorized: a }));
    },

    'show-authorization': function (t) {
      return t.popup({ title: 'Autorizar registro de jornada', url: PU.url('autorizar.html'), height: 180 });
    }
  }, { appKey: PU.KEY, appName: PU.NOMBRE });
})();
