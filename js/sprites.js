// Personajes y objetos. Cada personaje tiene 4 direcciones (0 frente, 1 derecha, 2 espalda, 3 izquierda) × 4 pasos.
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function spr(w, h, dibujar) { const c = lienzo(w, h); dibujar(c.getContext('2d')); return c; }
function miembro(g, x, y, largo, ang, ancho, color) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = color; g.fillRect(-ancho / 2, 0, ancho, largo); g.restore(); }
function elipse(g, x, y, rx, ry, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
// Genera las 4×4 imágenes de un personaje a partir de una función pintar(g, dir, paso) que dibuja en 64×160.
function animado(w, h, pintar) {
  const dirs = [];
  for (let d = 0; d < 4; d++) {
    const fr = [];
    for (let p = 0; p < 4; p++) fr.push(spr(w, h, g => { if (d === 3) { g.translate(w, 0); g.scale(-1, 1); } pintar(g, d === 3 ? 1 : d, p); }));
    dirs.push(fr);
  }
  return dirs;
}

// Humano genérico configurable.
function humano(cf) {
  return animado(64, 160, (g, dir, p) => {
    const sw = [0, 1, 0, -1][p], bob = p % 2 ? -2 : 0;
    g.translate(0, bob);
    const hip = cf.cadera || 104, sho = 58, hx = 32;
    // piernas
    if (cf.piernas === 'compas') {
      const col = '#a9b1b6';
      if (dir === 1) { miembro(g, hx, hip - 8, 62, .42 * sw, 4, col); miembro(g, hx, hip - 8, 62, -.42 * sw, 4, '#8d959a'); }
      else { const a = .2 + .06 * Math.abs(sw); miembro(g, hx, hip - 8, 62, a, 4, col); miembro(g, hx, hip - 8, 62, -a, 4, col); }
      elipse(g, hx, hip - 8, 5, 5, '#d8dde0'); elipse(g, hx, hip - 8, 2, 2, '#6c7075');
    } else {
      const lc = cf.pierna || '#2b2b30', zap = cf.zapato || '#151517';
      if (dir === 1) { for (const s of [-1, 1]) { const a = .38 * sw * s; miembro(g, hx, hip, 48, a, 10, s > 0 ? lc : shadeCol(lc)); g.save(); g.translate(hx, hip); g.rotate(a); g.fillStyle = zap; g.fillRect(-5, 46, 14, 7); g.restore(); } }
      else { for (const [x, s] of [[hx - 7, 1], [hx + 7, -1]]) { const l = 48 - (sw * s > 0 ? 5 : 0); g.fillStyle = lc; g.fillRect(x - 5, hip, 10, l); g.fillStyle = zap; g.fillRect(x - 6, hip + l, 12, 6); } }
    }
    // falda / abrigo / bata
    if (cf.bajo === 'falda') { g.fillStyle = cf.bajoCol; g.beginPath(); g.moveTo(hx - 15, hip - 6); g.lineTo(hx + 15, hip - 6); g.lineTo(hx + (dir === 1 ? 14 : 20), hip + 40); g.lineTo(hx - (dir === 1 ? 14 : 20), hip + 40); g.fill(); }
    if (cf.bajo === 'abrigo') { g.fillStyle = cf.torso; g.beginPath(); g.moveTo(hx - 16, sho); g.lineTo(hx + 16, sho); g.lineTo(hx + 19, hip + 2); g.lineTo(hx - 19, hip + 2); g.fill(); }
    // brazo trasero (lateral)
    const mano = cf.piel, manga = cf.manga || cf.torso;
    if (dir === 1) miembro(g, hx - 2, sho + 4, 40, .45 * sw, 9, shadeCol(manga));
    // torso
    const tw = dir === 1 ? 20 : 30;
    g.fillStyle = cf.torso; g.beginPath(); g.moveTo(hx - tw / 2, sho); g.lineTo(hx + tw / 2, sho); g.lineTo(hx + tw / 2 + 2, hip + 2); g.lineTo(hx - tw / 2 - 2, hip + 2); g.fill();
    if (cf.detalle) cf.detalle(g, dir, hx, sho, hip);
    if (cf.bajo === 'delantal' && dir !== 2) { g.fillStyle = cf.bajoCol; g.fillRect(hx - (dir === 1 ? 6 : 12), sho + 22, dir === 1 ? 14 : 24, hip - sho + 18); }
    // brazos
    if (dir === 1) { miembro(g, hx + 2, sho + 4, 40, -.45 * sw, 9, manga); g.save(); g.translate(hx + 2, sho + 4); g.rotate(-.45 * sw); elipse(g, 0, 42, 5, 5, cf.guante || mano); if (cf.objeto) cf.objeto(g, 1); g.restore(); }
    else for (const [x, s] of [[hx - tw / 2 - 4, 1], [hx + tw / 2 + 4, -1]]) {
      const a = (dir === 0 ? .08 : -.08) * s + .1 * sw * s * (dir === 2 ? -1 : 1);
      if (cf.dedo && dir === 0 && s < 0) { miembro(g, x, sho + 4, 22, .3, 9, manga); miembro(g, x - 6, sho + 24, 18, Math.PI - .2, 8, manga); continue; }
      miembro(g, x, sho + 4, 40, a, 9, manga); g.save(); g.translate(x, sho + 4); g.rotate(a); elipse(g, 0, 42, 5, 5, cf.guante || mano);
      if (s < 0 && cf.objeto && dir === 0) cf.objeto(g, 0); g.restore();
    }
    if (cf.cubo && dir !== 2) { const bx = dir === 1 ? hx - 30 : hx - 32; g.fillStyle = '#e8c22a'; g.beginPath(); g.moveTo(bx, 128); g.lineTo(bx + 18, 128); g.lineTo(bx + 15, 150); g.lineTo(bx + 3, 150); g.fill(); g.fillStyle = '#6fb6e0'; g.fillRect(bx + 1, 128, 16, 3); g.strokeStyle = '#8d8d92'; g.lineWidth = 1.5; g.beginPath(); g.arc(bx + 9, 128, 8, Math.PI, 0); g.stroke(); }
    // cabeza
    const hy = 34;
    elipse(g, hx + (dir === 1 ? 2 : 0), hy, dir === 1 ? 12 : 13, 15, cf.piel);
    if (dir === 1) { g.fillStyle = cf.piel; g.fillRect(hx + 12, hy, 4, 4); }
    if (cf.pelo) cf.pelo(g, dir, hx, hy);
    if (dir === 0) {
      if (cf.gafas) { g.strokeStyle = '#111'; g.lineWidth = 1.4; g.beginPath(); g.arc(hx - 6, hy - 1, 5, 0, 7); g.moveTo(hx + 11, hy - 1); g.arc(hx + 6, hy - 1, 5, 0, 7); g.moveTo(hx - 1, hy - 1); g.lineTo(hx + 1, hy - 1); g.stroke(); }
      if (cf.gafas === 'rojo') { elipse(g, hx - 6, hy - 1, 2.4, 2.4, '#ff2a1a'); elipse(g, hx + 6, hy - 1, 2.4, 2.4, '#ff2a1a'); } else { g.fillStyle = '#1a1a1a'; g.fillRect(hx - 7, hy - 2, 3, 3); g.fillRect(hx + 5, hy - 2, 3, 3); }
      g.fillStyle = cf.boca || '#5a2a22';
      if (cf.gesto === 'sonrisa') { g.strokeStyle = g.fillStyle; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, hy + 6, 5, .3, Math.PI - .3); g.stroke(); }
      else if (cf.gesto === 'shh') { g.fillRect(hx - 2, hy + 8, 4, 3); }
      else g.fillRect(hx - 5, hy + 9, 10, 1.6);
    } else if (dir === 1) {
      if (cf.gafas) { g.strokeStyle = '#111'; g.lineWidth = 1.4; g.beginPath(); g.arc(hx + 8, hy - 1, 4.5, 0, 7); g.moveTo(hx + 3, hy - 1); g.lineTo(hx - 6, hy - 3); g.stroke(); }
      if (cf.gafas === 'rojo') elipse(g, hx + 8, hy - 1, 2.2, 2.2, '#ff2a1a'); else { g.fillStyle = '#1a1a1a'; g.fillRect(hx + 7, hy - 2, 3, 3); }
      g.fillStyle = cf.boca || '#5a2a22'; g.fillRect(hx + 7, hy + 9, 6, 1.6);
    }
    if (cf.sombrero) cf.sombrero(g, dir, hx, hy);
  });
}
function shadeCol(hex) { const n = parseInt(hex.slice(1), 16), f = .78; return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join(''); }
const moño = col => (g, dir, hx, hy) => { elipse(g, hx + (dir === 1 ? -3 : 0), hy - 12, 13, 7, col); if (dir !== 0) elipse(g, hx + (dir === 1 ? -6 : 0), hy - 18, 8, 8, col); else elipse(g, hx, hy - 22, 7, 7, col); if (dir === 2) elipse(g, hx, hy, 13, 15, col); if (dir === 1) { g.fillStyle = col; g.fillRect(hx - 10, hy - 10, 8, 18); } };

const PERSONAJES = {
  director: humano({piernas: 'compas', cadera: 100, torso: '#101014', bajo: 'abrigo', piel: '#e7e2d2', gafas: 'rojo', guante: '#e7e2d2',
    detalle: (g, d, hx, sho) => { if (d === 0) { g.fillStyle = '#e9e4cf'; g.beginPath(); g.moveTo(hx - 5, sho); g.lineTo(hx, sho + 12); g.lineTo(hx + 5, sho); g.fill(); g.fillStyle = '#7a1620'; g.fillRect(hx - 1.5, sho + 2, 3, 12); g.fillStyle = '#c9a23a'; for (const y of [76, 88]) g.fillRect(hx - 1, y, 2, 2); } },
    objeto: (g, d) => { g.strokeStyle = '#e9e4cf'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 42); g.lineTo(d ? 26 : 6, d ? 12 : 2); g.stroke(); },
    sombrero: (g, d, hx, hy) => { g.fillStyle = '#0e0e10'; g.fillRect(hx - 11, hy - 18, 22, 7); g.beginPath(); if (d === 1) { g.moveTo(hx - 18, hy - 17); g.lineTo(hx + 20, hy - 21); g.lineTo(hx + 20, hy - 18); g.lineTo(hx - 18, hy - 14); } else { g.moveTo(hx - 20, hy - 19); g.lineTo(hx, hy - 26); g.lineTo(hx + 20, hy - 19); g.lineTo(hx, hy - 13); } g.fill();
      g.strokeStyle = '#c9a23a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx, hy - 20); g.lineTo(hx + 16, hy - 17); g.lineTo(hx + 16, hy - 6); g.stroke(); }}),
  fregona: humano({pierna: '#4a687f', torso: '#5d7f99', piel: '#d9b38c', guante: '#f2c230', cubo: true, pelo: moño('#8d8d92'),
    detalle: (g, d, hx, sho) => { if (d !== 2) { g.fillStyle = '#4a687f'; g.fillRect(hx - (d ? 6 : 10), sho + 16, d ? 12 : 20, 14); g.fillStyle = '#f4f0d8'; g.fillRect(hx + (d ? 0 : 4), sho + 6, 5, 3); } },
    objeto: (g, d) => { g.strokeStyle = '#8a5a33'; g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -12); g.lineTo(2, 60); g.stroke(); g.fillStyle = '#cfd2d6'; for (let i = 0; i < 7; i++) g.fillRect(-6 + i * 2, 58 + (i % 2), 2, 12); }}),
  silencio: humano({torso: '#6b3b7a', bajo: 'falda', bajoCol: '#244a3a', piel: '#e2c29c', gafas: true, gesto: 'shh', dedo: true, pelo: moño('#b9b9be'), zapato: '#111',
    detalle: (g, d, hx, sho, hip) => { if (d === 0) { g.fillStyle = '#e9e4cf'; g.fillRect(hx - 3, sho, 6, hip - sho - 4); g.fillStyle = '#c9a23a'; g.fillRect(hx - 1, sho + 3, 2, 2); } }}),
  cazuela: humano({torso: '#f4f2ea', bajo: 'delantal', bajoCol: '#e9e7de', piel: '#c98c64', gesto: 'sonrisa', pierna: '#2b2b30',
    detalle: (g, d, hx, sho) => { if (d !== 2) { g.fillStyle = '#c92b23'; g.fillRect(hx - (d ? 5 : 9), sho - 2, d ? 10 : 18, 6); g.fillStyle = '#9a9890'; if (!d) for (const y of [70, 80, 90]) { g.fillRect(hx - 6, y, 2, 2); g.fillRect(hx + 4, y, 2, 2); } } },
    objeto: (g, d) => { g.strokeStyle = '#a7acb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 40); g.lineTo(d ? 8 : 4, 4); g.stroke(); elipse(g, d ? 9 : 5, 2, 6, 5, '#a7acb0'); },
    sombrero: (g, d, hx, hy) => { g.fillStyle = '#f4f2ea'; g.fillRect(hx - 11, hy - 22, 22, 10); for (const [x, y] of [[-7, -26], [0, -30], [7, -26]]) elipse(g, hx + x, hy + y, 8, 7, '#f4f2ea'); g.fillStyle = '#d8d6cc'; g.fillRect(hx - 11, hy - 14, 22, 2); }})
};

// Tizón, el niño de tiza.
PERSONAJES.tizon = animado(40, 96, (g, dir, p) => {
  const sw = [0, 1, 0, -1][p], bob = p % 2 ? -2 : 0, w = dir === 1 ? 14 : 22, x0 = 20 - w / 2;
  g.translate(0, bob);
  g.strokeStyle = '#f4f2ea'; g.lineWidth = 3;
  if (dir === 1) { g.beginPath(); g.moveTo(20, 70); g.lineTo(20 + 8 * sw, 86); g.moveTo(20, 70); g.lineTo(20 - 8 * sw, 86); g.stroke(); }
  else { g.beginPath(); g.moveTo(15, 70); g.lineTo(15, 86 - (sw > 0 ? 3 : 0)); g.moveTo(25, 70); g.lineTo(25, 86 - (sw < 0 ? 3 : 0)); g.stroke(); }
  g.fillStyle = '#d8352a'; if (dir === 1) { g.fillRect(16 + 8 * sw, 85, 12, 6); g.fillRect(16 - 8 * sw, 85, 12, 6); } else { g.fillRect(9, 85 - (sw > 0 ? 3 : 0), 11, 6); g.fillRect(21, 85 - (sw < 0 ? 3 : 0), 11, 6); }
  g.fillStyle = '#f4f2ea'; g.beginPath(); g.roundRect ? g.roundRect(x0, 8, w, 64, 6) : g.rect(x0, 8, w, 64); g.fill();
  g.fillStyle = '#d8d6cc'; g.fillRect(x0 + w - 4, 10, 3, 60); g.fillStyle = '#e9e7dd'; g.fillRect(x0, 8, w, 6);
  g.strokeStyle = '#f4f2ea'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, 38); g.lineTo(x0 - 8, 38 + (dir === 1 ? 10 * sw : -12 + 4 * sw)); g.moveTo(x0 + w, 38); g.lineTo(x0 + w + 8, 38 + (dir === 1 ? -10 * sw : -12 - 4 * sw)); g.stroke();
  if (dir === 0) { g.fillStyle = '#111'; g.fillRect(14, 24, 4, 4); g.fillRect(23, 24, 4, 4); g.strokeStyle = '#c22'; g.lineWidth = 2; g.beginPath(); g.arc(20, 31, 6, .25, Math.PI - .25); g.stroke(); }
  else if (dir === 1) { g.fillStyle = '#111'; g.fillRect(23, 24, 3, 4); g.strokeStyle = '#c22'; g.lineWidth = 2; g.beginPath(); g.arc(22, 31, 4, .2, 1.6); g.stroke(); }
  else { g.fillStyle = '#c9c7bd'; g.font = 'bold 7px monospace'; g.fillText('TIZA', 12, 46); }
  g.fillStyle = '#ffffff66'; for (const [x, y, r] of [[6, 12, 3], [34, 18, 2], [4, 60, 2], [36, 50, 3]]) { g.beginPath(); g.arc(x, y - sw * 2, r, 0, 7); g.fill(); }
});

// Señor Pizarrín: una pizarra con patas que pone preguntas sorpresa.
PERSONAJES.pizarrin = animado(72, 128, (g, dir, p) => {
  const sw = [0, 1, 0, -1][p];
  g.strokeStyle = '#7a4a26'; g.lineWidth = 4;
  if (dir === 1) { g.beginPath(); g.moveTo(36, 84); g.lineTo(36 + 12 * sw, 126); g.moveTo(36, 84); g.lineTo(36 - 12 * sw, 126); g.stroke(); g.fillStyle = '#7a4a26'; g.fillRect(32, 10, 8, 80); g.fillStyle = '#5a3a20'; g.fillRect(34, 10, 2, 80); return; }
  g.beginPath(); g.moveTo(18, 84); g.lineTo(14 + 4 * sw, 126); g.moveTo(54, 84); g.lineTo(58 - 4 * sw, 126); g.stroke();
  g.fillStyle = '#5a3a20'; g.fillRect(2, 8, 68, 80);
  if (dir === 2) { g.fillStyle = '#7a4a26'; g.fillRect(6, 12, 60, 72); g.fillStyle = '#5a3a20'; for (let y = 20; y < 84; y += 12) g.fillRect(6, y, 60, 2); return; }
  g.fillStyle = '#234536'; g.fillRect(6, 12, 60, 72);
  g.strokeStyle = '#e8e6da'; g.lineWidth = 2; g.beginPath(); g.arc(24, 36, 6, 0, 7); g.moveTo(54, 36); g.arc(48, 36, 6, 0, 7); g.stroke();
  g.fillStyle = '#e8e6da'; g.fillRect(22, 35, 3, 3); g.fillRect(46, 35, 3, 3);
  g.beginPath(); g.moveTo(16, 26); g.lineTo(30, 29); g.moveTo(56, 26); g.lineTo(42, 29); g.stroke();
  g.font = 'bold 13px monospace'; g.fillText('2+?=', 16, 66); g.lineWidth = 1.5; g.beginPath(); g.moveTo(18, 74); g.lineTo(54, 74); g.stroke();
  g.fillStyle = '#5a3a20'; g.fillRect(8, 86, 56, 4); g.fillStyle = '#fff'; g.fillRect(12 + sw * 3, 84, 8, 3);
});

// Ojo de Diapositiva: un proyector sobre trípode.
PERSONAJES.ojo = animado(48, 88, (g, dir, p) => {
  const sw = [0, 1, 0, -1][p];
  g.strokeStyle = '#2b2d31'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(24, 46); g.lineTo(8 + sw * 2, 87); g.moveTo(24, 46); g.lineTo(40 - sw * 2, 87); g.moveTo(24, 46); g.lineTo(24, 87); g.stroke();
  g.fillStyle = '#5b6064'; g.fillRect(dir === 1 ? 8 : 6, 22, dir === 1 ? 34 : 36, 24); g.fillStyle = '#3a3d40'; g.fillRect(6, 42, 36, 4);
  if (dir === 1) { elipse(g, 14, 14, 9, 9, '#2b2d31'); elipse(g, 34, 14, 9, 9, '#2b2d31'); elipse(g, 14, 14, 3, 3, '#5b6064'); elipse(g, 34, 14, 3, 3, '#5b6064'); g.fillStyle = '#ffe98a'; g.fillRect(42, 28, 6, 12); return; }
  elipse(g, 15, 14, 8, 8, '#2b2d31'); elipse(g, 33, 14, 8, 8, '#2b2d31');
  if (dir === 0) { elipse(g, 24, 34, 9, 9, '#1b1d1f'); elipse(g, 24, 34, 7, 7, '#ffe98a'); elipse(g, 24, 34, 3.5, 3.5, '#fff'); }
  else { g.fillStyle = '#2b2d31'; for (let i = 0; i < 4; i++) g.fillRect(12, 26 + i * 4, 24, 2); }
});

// Balón Bote (gira, sin direcciones).
const BALON = [0, 1, 2, 3].map(f => spr(36, 36, g => {
  elipse(g, 18, 18, 17, 17, '#d8352a'); g.save(); g.translate(18, 18); g.rotate(f * Math.PI / 8); g.strokeStyle = '#a5261d'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 17, 6, 0, 0, 7); g.stroke(); g.restore();
  elipse(g, 12, 11, 5, 4, '#f06a5a'); g.fillStyle = '#fff'; g.fillRect(10, 15, 6, 5); g.fillRect(20, 15, 6, 5); g.fillStyle = '#111'; g.fillRect(12, 16, 3, 3); g.fillRect(22, 16, 3, 3);
  g.fillRect(8, 11, 9, 2.5); g.fillRect(19, 11, 9, 2.5); g.fillRect(13, 26, 10, 2.5);
}));

// Decorado y objetos.
const DECORADO = {
  arbol: spr(64, 128, g => { g.fillStyle = '#4a2d17'; g.fillRect(27, 60, 10, 68); g.fillStyle = '#3a2210'; g.fillRect(27, 60, 3, 68);
    for (const [x, y, r, c] of [[32, 30, 26, '#1f4a2a'], [16, 44, 16, '#1f4a2a'], [48, 44, 16, '#1f4a2a'], [32, 52, 18, '#1f4a2a'], [24, 24, 8, '#2c6239'], [40, 34, 7, '#2c6239'], [20, 46, 6, '#2c6239'], [44, 20, 5, '#2c6239']]) elipse(g, x, y, r, r, c); }),
  telescopio: spr(56, 96, g => { g.strokeStyle = '#2b2d31'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(28, 52); g.lineTo(10, 95); g.moveTo(28, 52); g.lineTo(46, 95); g.moveTo(28, 52); g.lineTo(28, 95); g.stroke();
    g.save(); g.translate(28, 46); g.rotate(-.6); g.fillStyle = '#c9c4b8'; g.fillRect(-26, -7, 46, 14); g.fillStyle = '#c9a23a'; g.fillRect(16, -8, 6, 16); g.fillRect(-12, -7, 3, 14); g.fillStyle = '#1b1d1f'; g.fillRect(-28, -4, 3, 8); g.restore(); }),
  maceta: spr(40, 56, g => { g.fillStyle = '#b5552e'; g.beginPath(); g.moveTo(8, 34); g.lineTo(32, 34); g.lineTo(28, 56); g.lineTo(12, 56); g.fill(); for (const [x, y, r] of [[20, 20, 12], [12, 26, 8], [28, 26, 8]]) elipse(g, x, y, r, r, '#2f6b35'); elipse(g, 17, 16, 4, 4, '#e2402f'); }),
  helecho: spr(48, 64, g => { g.fillStyle = '#7a6a4a'; g.fillRect(14, 46, 20, 18); g.strokeStyle = '#3d8a3f'; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(24, 46); g.quadraticCurveTo(24 + i * 6, 20, 24 + i * 9, 10 + Math.abs(i) * 6); g.stroke(); } }),
  cactus: spr(40, 64, g => { g.fillStyle = '#b5552e'; g.fillRect(10, 48, 20, 16); g.fillStyle = '#4f8a3a'; g.fillRect(15, 10, 10, 40); g.fillRect(5, 22, 6, 14); g.fillRect(5, 30, 10, 5); g.fillRect(29, 16, 6, 16); g.fillRect(25, 26, 10, 5); g.fillStyle = '#f2efe2'; for (let y = 14; y < 48; y += 6) g.fillRect(19, y, 1, 2); elipse(g, 20, 9, 4, 3, '#ff8fb1'); })
};
const CUADERNO = spr(24, 28, g => { g.fillStyle = '#b8281f'; g.fillRect(4, 2, 18, 24); g.fillStyle = '#d33a2f'; g.fillRect(4, 2, 18, 2); g.fillStyle = '#f2efe2'; g.fillRect(8, 9, 11, 7); g.fillStyle = '#555'; g.fillRect(9, 11, 8, 1); g.fillRect(9, 13, 6, 1); g.fillStyle = '#7a1610'; g.fillRect(20, 2, 2, 24); g.fillStyle = '#ccc'; for (let y = 4; y < 26; y += 4) g.fillRect(2, y, 4, 2); });
const OBJETOS = {
  goma: {n: 'Goma', d: 'aturde al Director 4 s si está a la vista', im: spr(28, 16, g => { g.fillStyle = '#ff9fb4'; g.fillRect(2, 3, 14, 10); g.fillStyle = '#3f74c9'; g.fillRect(16, 3, 10, 10); g.fillStyle = '#fff'; g.fillRect(4, 5, 8, 2); g.fillStyle = '#0002'; g.fillRect(2, 11, 24, 2); })},
  barrita: {n: 'Barrita', d: 'aliento infinito unos segundos', im: spr(28, 16, g => { g.fillStyle = '#f2c230'; g.fillRect(3, 4, 22, 8); g.fillStyle = '#c92b23'; g.fillRect(10, 4, 8, 8); g.fillStyle = '#b38a1a'; g.fillRect(0, 5, 3, 6); g.fillRect(25, 5, 3, 6); g.fillStyle = '#fff'; g.fillRect(12, 6, 4, 1); })},
  chicle: {n: 'Chicle', d: 'trampa: el Director se queda pegado', im: spr(28, 16, g => { elipse(g, 14, 9, 9, 6, '#ff6fae'); elipse(g, 11, 7, 3, 2, '#ffb3d3'); })},
  llave: {n: 'Llave', d: 'abre el Gimnasio', im: spr(28, 16, g => { g.strokeStyle = '#e0b53a'; g.lineWidth = 2.5; g.beginPath(); g.arc(7, 8, 4.5, 0, 7); g.moveTo(11, 8); g.lineTo(25, 8); g.moveTo(21, 8); g.lineTo(21, 13); g.moveTo(24, 8); g.lineTo(24, 12); g.stroke(); })},
  zapatillas: {n: 'Zapatillas', d: 'corres más rápido y sin hacer ruido', im: spr(28, 16, g => { g.fillStyle = '#3f74c9'; g.beginPath(); g.moveTo(3, 12); g.lineTo(5, 4); g.lineTo(14, 4); g.lineTo(25, 9); g.lineTo(25, 12); g.fill(); g.fillStyle = '#fff'; g.fillRect(3, 12, 22, 3); g.fillRect(8, 6, 1, 4); g.fillRect(11, 6, 1, 4); })}
};
const CHARCO = spr(40, 10, g => { g.fillStyle = 'rgba(120,190,255,.55)'; g.beginPath(); g.ellipse(20, 5, 19, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(10, 3, 8, 1); });
const CHICLE_SUELO = spr(20, 8, g => elipse(g, 10, 4, 9, 3, '#ff6fae'));

// Fichas para el menú de personajes.
const FICHAS = [
  [PERSONAJES.director, 'Director Compás', 'Te persigue por las dos plantas. Oye las puertas, las carreras y cada error.'],
  [PERSONAJES.fregona, 'Doña Fregona', 'La conserje. Friega los pasillos de abajo y el suelo mojado te frena.'],
  [PERSONAJES.tizon, 'Tizón', 'Un niño de tiza que corretea por la planta alta. Si te toca, te roba un objeto.'],
  [PERSONAJES.silencio, 'Señora Silencio', 'La bibliotecaria. Si corres en la biblioteca, grita y te delata.'],
  [PERSONAJES.cazuela, 'Doña Cazuela', 'La cocinera. Si te atrapa en el comedor, no te deja ir sin la sopa.'],
  [BALON, 'Balón Bote', 'Un balón furioso que rebota por el patio y los pasillos. Pelotazo garantizado.'],
  [PERSONAJES.ojo, 'Ojo de Diapositiva', 'Un proyector que patrulla arriba. Si te ilumina, el Director sabrá dónde estás.'],
  [PERSONAJES.pizarrin, 'Señor Pizarrín', 'Una pizarra con patas. Si te alcanza, te pone una pregunta sorpresa.']
];
