/* Conector del Power-Up: declara botones y secciones en Trello
   - Tablero: «Fichar» (jornada, sin obra) y «Registro de jornada»
   - Tarjeta de obra: «Parte de obra» y sección con los partes de esa obra */
(function () {
  'use strict';

  function popupFichar(t, ev) {
    return t.popup({ title: 'Fichar jornada', url: PU.url('fichar.html'), height: 300, mouseEvent: ev });
  }
  function modalParte(t) {
    return t.modal({ title: 'Parte de obra', url: PU.url('parte.html'), fullscreen: false, height: 720 });
  }
  const esRegistro = nombre => (nombre || '').indexOf('⏱ Registro de jornada') === 0;

  TrelloPowerUp.initialize({
    'board-buttons': async function (t) {
      let texto = '⏱ Fichar';
      try {
        const ab = await t.get('member', 'private', 'abierto');
        if (ab && ab.t) texto = '⏱ Fichar · dentro desde ' + PU.fHora(ab.t);
      } catch (e) { /* sin caché */ }
      return [
        { icon: { dark: PU.icono('reloj-blanco'), light: PU.icono('reloj') }, text: texto, callback: t2 => popupFichar(t2) },
        {
          icon: { dark: PU.icono('tabla-blanco'), light: PU.icono('tabla') }, text: 'Registro de jornada',
          callback: t2 => t2.modal({ title: 'Registro de jornada', url: PU.url('registro.html'), fullscreen: true })
        }
      ];
    },

    'card-buttons': async function (t) {
      const c = await t.card('name');
      if (esRegistro(c.name)) return [{ icon: PU.icono('reloj'), text: 'Fichar', callback: t2 => popupFichar(t2) }];
      return [{ icon: PU.icono('parte'), text: 'Parte de obra', callback: modalParte }];
    },

    'card-back-section': async function (t) {
      const c = await t.card('name');
      if (esRegistro(c.name)) return null;
      return {
        title: 'Partes de obra',
        icon: PU.icono('parte'),
        content: { type: 'iframe', url: t.signUrl(PU.url('seccion.html')), height: 110 }
      };
    },

    'show-settings': function (t) {
      return t.popup({ title: 'Ajustes del registro de jornada', url: PU.url('ajustes.html'), height: 620 });
    },

    'authorization-status': function (t) {
      return PU.autorizado(t).then(a => ({ authorized: a }));
    },

    'show-authorization': function (t) {
      return t.popup({ title: 'Autorizar registro de jornada', url: PU.url('autorizar.html'), height: 180 });
    }
  }, { appKey: PU.KEY, appName: PU.NOMBRE });
})();
