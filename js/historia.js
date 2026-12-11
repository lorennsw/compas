// Historia: introducción, finales según el resultado y logros.
const INTRO = [
  {t: 'Viernes, 21:47.', p: 'Te quedaste dormido sobre un libro de problemas en la biblioteca de la Escuela Nº 7.', d: 'reloj'},
  {t: 'Las luces zumban.', p: 'La puerta principal tiene cadenas. Los pasillos están vacíos. Nadie sabe que sigues aquí.', d: 'puerta'},
  {t: 'Casi nadie.', p: 'En la Dirección, un compás empieza a marcar el tiempo. Tic. Tac. Tic. Tac.', d: 'ojos'},
  {t: 'La única salida.', p: 'Dicen que el Director deja marchar a quien entrega los 10 cuadernos de examen. Dicen también que no soporta un error.', d: 'cuaderno'}
];
const DIBUJOS = {
  reloj: '<circle cx="100" cy="90" r="60"/><path d="M100 90V50M100 90l28 16"/><path d="M60 170h80M75 170l-10 20M125 170l10 20"/>',
  puerta: '<path d="M50 190V40h100v150"/><path d="M50 90l100 40M150 90L50 130"/><rect x="88" y="100" width="24" height="22"/><path d="M92 100a8 8 0 0 1 16 0"/>',
  ojos: '<path d="M40 180l40-90h40l40 90"/><path d="M70 60l30-14 30 14-30 12z"/><circle cx="88" cy="96" r="9"/><circle cx="112" cy="96" r="9"/><circle class="rojo" cx="88" cy="96" r="4"/><circle class="rojo" cx="112" cy="96" r="4"/>',
  cuaderno: '<rect x="55" y="40" width="90" height="120" rx="4"/><path d="M70 70h60M70 90h60M70 110h40"/><path d="M48 55h14M48 75h14M48 95h14M48 115h14M48 135h14"/><text x="100" y="150" text-anchor="middle">×10</text>'
};

function finalDe(r) {
  if (!r.gano) {
    if (r.cuadernos === 0) return ['Castigado antes de empezar', 'Ni un solo cuaderno. El Director te sienta en la primera fila… para siempre.'];
    if (r.cuadernos < TOTAL / 2) return ['Castigado en la Dirección', 'Llevabas ' + r.cuadernos + ' cuadernos. El tic-tac te acompañará en sueños.'];
    return ['Tan cerca…', 'Tenías ' + r.cuadernos + ' de ' + TOTAL + ' cuadernos. La salida estaba a un par de pasillos.'];
  }
  if (r.errores === 0) return ['Matrícula de honor', 'Ningún error. El Director te abre la puerta él mismo, con una reverencia que da más miedo que su persecución.'];
  if (r.errores <= 3) return ['Aprobado', 'Sales al aire de la noche con ' + r.errores + (r.errores === 1 ? ' error' : ' errores') + '. A lo lejos, el tic-tac se detiene.'];
  return ['Aprobado por los pelos', r.errores + ' errores. Sales corriendo sin mirar atrás. Mejor no saber qué nota te pondrá el lunes.'];
}

const LOGROS = [
  ['honor', 'Matrícula de honor', 'Escapa sin ningún error.'],
  ['veloz', 'Campana de salida', 'Escapa en menos de 9 minutos.'],
  ['punteria', 'Puntería', 'Aturde al Director con una goma.'],
  ['pegajoso', 'Pegajoso', 'Haz que el Director pise un chicle.'],
  ['explorador', 'Explorador', 'Visita todas las salas de las dos plantas.'],
  ['estrellas', 'Mirar las estrellas', 'Sube a la azotea.'],
  ['insomnio', 'Insomnio', 'Escapa en dificultad Pesadilla.'],
  ['sopa', 'Sopa obligatoria', 'Deja que Doña Cazuela te atrape.'],
  ['manos', 'Manos limpias', 'Escapa sin usar ningún objeto.'],
  ['llave', 'Llave maestra', 'Abre el Gimnasio.'],
  ['sorpresa', 'Respuesta rápida', 'Acierta una pregunta sorpresa del Señor Pizarrín.'],
  ['sigilo', 'Pies de algodón', 'Escapa sin que el Director te vea nunca.']
];
const Logros = (() => {
  let hechos = {};
  try { hechos = JSON.parse(localStorage.getItem('compas-logros') || '{}'); } catch (e) {}
  const nuevos = [];
  function dar(id) {
    if (hechos[id]) return;
    hechos[id] = Date.now(); nuevos.push(id);
    try { localStorage.setItem('compas-logros', JSON.stringify(hechos)); } catch (e) {}
    const l = LOGROS.find(x => x[0] === id); if (!l) return;
    const t = document.getElementById('toast'); t.querySelector('b').textContent = l[1]; t.querySelector('span').textContent = l[2];
    t.classList.remove('ver'); void t.offsetWidth; t.classList.add('ver');
    Sonido.sfx('victoria', {vol: .35, vel: 1.5});
  }
  return {dar, tiene: id => !!hechos[id], lista: () => LOGROS.map(l => ({id: l[0], n: l[1], d: l[2], ok: !!hechos[l[0]]})), vaciarNuevos: () => nuevos.splice(0)};
})();
