// Texturas de pared (128×128) dibujadas por código, con luz, suciedad y grano.
const TS = 128, TM = TS - 1;
const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;

function textura(dibujar, opc = {}) {
  const c = document.createElement('canvas'); c.width = c.height = TS;
  const g = c.getContext('2d'); g.save(); g.scale(2, 2); g.font = '9px monospace'; dibujar(g); g.restore();
  if (!opc.limpia) {
    const l = g.createLinearGradient(0, 0, 0, TS); l.addColorStop(0, 'rgba(255,255,240,.10)'); l.addColorStop(.6, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(20,12,0,.28)');
    g.fillStyle = l; g.fillRect(0, 0, TS, TS);
    g.fillStyle = 'rgba(30,20,10,.08)';
    for (let i = 0; i < 26; i++) { const x = Math.random() * TS, y = 70 + Math.random() * 58; g.fillRect(x, y, 1 + Math.random() * 3, 2 + Math.random() * 8); }
  }
  const d = g.getImageData(0, 0, TS, TS);
  for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() * 10 - 5) | 0; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  return new Uint32Array(d.data.buffer);
}
const zocalo = (g, arriba, abajo, linea) => { g.fillStyle = arriba; g.fillRect(0, 0, 64, 64); g.fillStyle = abajo; g.fillRect(0, 40, 64, 24); g.fillStyle = linea; g.fillRect(0, 38, 64, 3); g.fillStyle = '#262420'; g.fillRect(0, 58, 64, 6); };
const ladrillo = (g, c1, c2) => { g.fillStyle = c1; g.fillRect(0, 0, 64, 64); g.fillStyle = c2; for (let y = 0; y < 64; y += 8) { g.fillRect(0, y, 64, 1); for (let x = (y / 8 % 2) * 8; x < 64; x += 16) g.fillRect(x, y, 1, 8); } };

const TX = {
  taquillas: textura(g => { g.fillStyle = '#5d6a63'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) { const x = i * 16; g.fillStyle = '#3f6f86'; g.fillRect(x + 1, 5, 14, 51); g.fillStyle = '#4c82a0'; g.fillRect(x + 2, 5, 1, 51); g.fillStyle = '#2c5163'; g.fillRect(x + 14, 5, 1, 51);
      g.fillStyle = '#22404f'; for (let v = 0; v < 4; v++) g.fillRect(x + 4, 9 + v * 3, 8, 1); g.fillStyle = '#c9c9b8'; g.fillRect(x + 11, 29, 2, 7); g.fillStyle = '#e8e6da'; g.fillRect(x + 4, 44, 4, 2); }
    g.fillStyle = '#262420'; g.fillRect(0, 56, 64, 8); }),
  tablon: textura(g => { zocalo(g, '#c9bfa3', '#5f7d68', '#4a6555'); g.fillStyle = '#8a5a33'; g.fillRect(8, 6, 48, 30); g.fillStyle = '#b98a5a'; g.fillRect(10, 8, 44, 26);
    for (const [x, y, c] of [[13, 10, '#f4f0d8'], [30, 11, '#ffd34d'], [42, 16, '#9fd0ff'], [20, 20, '#ffb3c1'], [34, 23, '#c7f0b0']]) { g.fillStyle = c; g.fillRect(x, y, 10, 11); g.fillStyle = '#555'; g.fillRect(x + 2, y + 4, 6, 1); g.fillRect(x + 2, y + 6, 5, 1); g.fillStyle = '#d33'; g.fillRect(x + 4, y, 2, 2); } }),
  pasillo: textura(g => zocalo(g, '#c9bfa3', '#5f7d68', '#4a6555')),
  trofeos: textura(g => { zocalo(g, '#c9bfa3', '#5f7d68', '#4a6555'); g.fillStyle = '#5a3a20'; g.fillRect(8, 4, 48, 36); g.fillStyle = '#1b2a33'; g.fillRect(10, 6, 44, 32); g.fillStyle = '#5a3a20'; g.fillRect(10, 21, 44, 2);
    g.fillStyle = '#e0b53a'; for (const x of [14, 28, 42]) { g.fillRect(x, 9, 7, 5); g.fillRect(x + 2, 14, 3, 4); g.fillRect(x + 1, 18, 5, 2); }
    g.fillStyle = '#c0c4c8'; g.beginPath(); g.arc(20, 30, 4, 0, 7); g.fill(); g.fillStyle = '#b87333'; g.beginPath(); g.arc(40, 30, 4, 0, 7); g.fill(); g.fillStyle = '#ffffff30'; g.fillRect(12, 7, 3, 30); }),
  aula: textura(g => zocalo(g, '#d8cfae', '#9b7b55', '#7d6042')),
  pizarra: textura(g => { zocalo(g, '#d8cfae', '#9b7b55', '#7d6042'); g.fillStyle = '#5a3a20'; g.fillRect(3, 7, 58, 33); g.fillStyle = '#234536'; g.fillRect(5, 9, 54, 29);
    g.fillStyle = '#e8e6da'; g.fillText('7×8=?', 9, 19); g.fillText('½+¼=¾', 9, 31); g.strokeStyle = '#e8e6da'; g.lineWidth = .7; g.beginPath(); g.arc(48, 28, 7, Math.PI, 0); g.moveTo(41, 28); g.lineTo(55, 28); g.stroke(); g.fillStyle = '#5a3a20'; g.fillRect(10, 40, 30, 2); g.fillStyle = '#fff'; g.fillRect(14, 39, 4, 1); }),
  ventana: textura(g => { zocalo(g, '#d8cfae', '#9b7b55', '#7d6042'); g.fillStyle = '#0b1530'; g.fillRect(9, 6, 46, 31); g.fillStyle = '#18264a'; g.fillRect(9, 26, 46, 11);
    g.fillStyle = '#f3efcf'; g.beginPath(); g.arc(44, 14, 4, 0, 7); g.fill(); g.fillStyle = '#0b1530'; g.beginPath(); g.arc(46, 13, 3.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(16, 11, 1, 1); g.fillRect(27, 17, 1, 1); g.fillRect(36, 9, 1, 1);
    g.fillStyle = '#0a0f1c'; g.beginPath(); g.moveTo(9, 37); g.lineTo(18, 28); g.lineTo(25, 33); g.lineTo(34, 25); g.lineTo(46, 31); g.lineTo(55, 27); g.lineTo(55, 37); g.fill();
    g.fillStyle = '#ecebe1'; g.fillRect(31, 6, 2, 31); g.fillRect(9, 21, 46, 2); g.strokeStyle = '#ecebe1'; g.lineWidth = 2; g.strokeRect(9, 6, 46, 31); }),
  libros: textura(g => { g.fillStyle = '#4a2d17'; g.fillRect(0, 0, 64, 64); const cs = ['#8e2b22', '#2b5b8e', '#c99a2e', '#2e7a4a', '#6b3b7a', '#d1c7a7', '#3a3a3a'];
    for (let s = 0; s < 4; s++) { let x = 2; while (x < 62) { const w = 2 + Math.random() * 4 | 0, h = 9 + Math.random() * 5 | 0; g.fillStyle = cs[Math.random() * 7 | 0]; g.fillRect(x, s * 16 + 15 - h, w, h); g.fillStyle = '#ffffff22'; g.fillRect(x, s * 16 + 15 - h + 2, w, 1); x += w + (Math.random() < .1 ? 3 : 1); } g.fillStyle = '#2e1b0d'; g.fillRect(0, s * 16 + 14, 64, 2); } }),
  azulejo: textura(g => { g.fillStyle = '#e9e7dd'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c4c2b8'; for (let i = 0; i < 64; i += 8) { g.fillRect(i, 0, .5, 64); g.fillRect(0, i, 64, .5); } g.fillStyle = '#3f7a8a'; g.fillRect(0, 44, 64, 4); }),
  menu: textura(g => { g.fillStyle = '#e9e7dd'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5a3a20'; g.fillRect(5, 5, 54, 42); g.fillStyle = '#22382c'; g.fillRect(7, 7, 50, 38);
    g.fillStyle = '#ecebe1'; g.fillText('MENÚ', 21, 16); g.font = '7px monospace'; g.fillText('Lunes  lentejas', 9, 26); g.fillText('Martes macarrones', 9, 33); g.fillText('Viernes ¿pescado?', 9, 40); }),
  madera: textura(g => { g.fillStyle = '#6d4426'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 16) { g.fillStyle = '#5a361d'; g.fillRect(x, 0, 2, 64); g.strokeStyle = '#7f5532'; g.lineWidth = 1; g.strokeRect(x + 4, 6, 8, 22); g.strokeRect(x + 4, 34, 8, 22); g.fillStyle = '#ffffff10'; g.fillRect(x + 5, 7, 1, 20); } }),
  retrato: textura(g => { g.fillStyle = '#6d4426'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c9a23a'; g.fillRect(16, 8, 32, 30); g.fillStyle = '#1a1a1e'; g.fillRect(18, 10, 28, 26);
    g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(32, 21, 6, 7, 0, 0, 7); g.fill(); g.fillStyle = '#0e0e10'; g.beginPath(); g.moveTo(24, 15); g.lineTo(32, 11); g.lineTo(40, 15); g.lineTo(32, 18); g.fill(); g.fillRect(24, 28, 16, 8);
    g.fillStyle = '#e2402f'; g.fillRect(28, 20, 2, 2); g.fillRect(34, 20, 2, 2); g.fillStyle = '#c9a23a'; g.fillRect(26, 40, 12, 3); }),
  archivadores: textura(g => { g.fillStyle = '#6d4426'; g.fillRect(0, 0, 64, 64); for (const x of [4, 34]) { g.fillStyle = '#8d9196'; g.fillRect(x, 8, 26, 52); for (let y = 12; y < 58; y += 12) { g.fillStyle = '#6c7075'; g.fillRect(x + 2, y + 10, 22, 1); g.fillStyle = '#d9d2b8'; g.fillRect(x + 10, y + 3, 6, 3); g.fillStyle = '#4b4f54'; g.fillRect(x + 11, y + 7, 4, 1); } } }),
  colchonetas: textura(g => { g.fillStyle = '#b3402f'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2e5fa8'; g.fillRect(0, 16, 64, 48); g.fillStyle = '#244c88'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 16, 2, 48); g.fillStyle = '#ffffff18'; for (let x = 3; x < 64; x += 16) g.fillRect(x, 17, 1, 46); }),
  canasta: textura(g => { g.fillStyle = '#b3402f'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2e5fa8'; g.fillRect(0, 42, 64, 22); g.fillStyle = '#f1efe6'; g.fillRect(16, 4, 32, 22); g.strokeStyle = '#e2402f'; g.lineWidth = 1; g.strokeRect(25, 12, 14, 10);
    g.strokeStyle = '#ff7a1a'; g.beginPath(); g.ellipse(32, 28, 8, 2, 0, 0, 7); g.stroke(); g.strokeStyle = '#ddd'; g.lineWidth = .5; for (let i = -6; i <= 6; i += 3) { g.beginPath(); g.moveTo(32 + i, 29); g.lineTo(32 + i * .6, 36); g.stroke(); } }),
  ladrillo: textura(g => ladrillo(g, '#7a3b2a', '#5e2b1e')),
  ladrilloVentana: textura(g => { ladrillo(g, '#7a3b2a', '#5e2b1e'); g.fillStyle = '#d9d2b8'; g.fillRect(12, 8, 40, 32); g.fillStyle = '#f2d675'; g.fillRect(14, 10, 36, 28); g.fillStyle = '#e6c35a'; g.fillRect(14, 30, 36, 8); g.fillStyle = '#d9d2b8'; g.fillRect(31, 10, 2, 28); g.fillRect(14, 23, 36, 2); }),
  enredadera: textura(g => { ladrillo(g, '#7a3b2a', '#5e2b1e'); g.fillStyle = '#2c5a2e'; for (let i = 0; i < 70; i++) { const x = 20 + Math.sin(i * .7) * 14 + Math.random() * 10, y = i * .9; g.beginPath(); g.arc(x, y, 2 + Math.random() * 2, 0, 7); g.fill(); } }),
  fuente: textura(g => { g.fillStyle = '#8d9196'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6c7075'; for (let y = 0; y < 64; y += 12) g.fillRect(0, y, 64, 2); for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 1, 64); g.fillStyle = '#4f88b8'; g.fillRect(0, 26, 64, 12); g.fillStyle = '#9fd0ff'; g.fillRect(6, 29, 20, 1); g.fillRect(36, 33, 16, 1); }),
  azulBano: textura(g => { g.fillStyle = '#9cc7d6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7aa9ba'; for (let i = 0; i < 64; i += 8) { g.fillRect(i, 0, .5, 64); g.fillRect(0, i, 64, .5); } }),
  cubiculo: textura(g => { g.fillStyle = '#9cc7d6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d1d6d9'; g.fillRect(6, 4, 52, 56); g.fillStyle = '#aeb5ba'; g.fillRect(31, 4, 2, 56); g.fillStyle = '#e2402f'; g.fillRect(24, 30, 4, 4); g.fillStyle = '#3fa34d'; g.fillRect(36, 30, 4, 4); g.fillStyle = '#0005'; g.fillRect(6, 56, 52, 4); }),
  espejo: textura(g => { g.fillStyle = '#9cc7d6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b9ccd6'; g.fillRect(10, 6, 44, 28); g.fillStyle = '#ffffff55'; g.fillRect(14, 8, 5, 24); g.fillRect(22, 8, 2, 24); g.fillStyle = '#e9e7dd'; g.fillRect(6, 40, 52, 10); g.fillStyle = '#8d9196'; g.fillRect(30, 36, 4, 6); }),
  blanco: textura(g => { g.fillStyle = '#e6e4dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#bfbdb4'; g.fillRect(0, 44, 64, 2); }),
  cruz: textura(g => { g.fillStyle = '#e6e4dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e2402f'; g.fillRect(26, 8, 12, 32); g.fillRect(16, 18, 32, 12); g.fillStyle = '#bfbdb4'; g.fillRect(0, 44, 64, 2); }),
  camilla: textura(g => { g.fillStyle = '#e6e4dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#9ec6c0'; g.fillRect(0, 0, 64, 20); g.fillStyle = '#c0c4c8'; g.fillRect(6, 40, 52, 3); g.fillRect(8, 43, 2, 18); g.fillRect(54, 43, 2, 18); g.fillStyle = '#f7f6f0'; g.fillRect(6, 34, 52, 6); g.fillStyle = '#fff'; g.fillRect(8, 30, 12, 5); }),
  musica: textura(g => { g.fillStyle = '#4b3466'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e9e4cf'; for (let i = 0; i < 5; i++) g.fillRect(4, 12 + i * 4, 56, .6);
    for (const [x, y] of [[12, 24], [22, 20], [32, 26], [42, 16], [52, 22]]) { g.beginPath(); g.ellipse(x, y, 2.2, 1.6, -.4, 0, 7); g.fill(); g.fillRect(x + 1.6, y - 10, .8, 10); } g.fillStyle = '#3a2850'; g.fillRect(0, 44, 64, 20); }),
  piano: textura(g => { g.fillStyle = '#4b3466'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#16121c'; g.fillRect(2, 12, 60, 48); g.fillStyle = '#2a2232'; g.fillRect(4, 14, 56, 16); g.fillStyle = '#f2efe2'; g.fillRect(4, 33, 56, 11);
    g.fillStyle = '#16121c'; for (let x = 4; x < 60; x += 4) g.fillRect(x, 33, .5, 11); for (let x = 6; x < 58; x += 8) { g.fillRect(x, 33, 2, 7); g.fillRect(x + 4, 33, 2, 7); } }),
  ordenadores: textura(g => { g.fillStyle = '#b9b7ad'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6d6f73'; g.fillRect(0, 40, 64, 6);
    for (const x of [4, 34]) { g.fillStyle = '#2b2d31'; g.fillRect(x, 12, 26, 21); g.fillStyle = '#1c3d5e'; g.fillRect(x + 2, 14, 22, 16); g.fillStyle = '#9fe3ff'; g.fillRect(x + 4, 16, 10, 1.5); g.fillRect(x + 4, 19, 16, 1); g.fillRect(x + 4, 21, 12, 1); g.fillStyle = '#2b2d31'; g.fillRect(x + 11, 33, 4, 7); g.fillStyle = '#d9d7cd'; g.fillRect(x + 3, 37, 20, 3); } }),
  cajas: textura(g => { g.fillStyle = '#6e6a62'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4f4c46'; for (const y of [20, 42]) g.fillRect(0, y, 64, 3);
    for (const [x, y, w, h] of [[4, 6, 18, 14], [24, 10, 14, 10], [42, 4, 18, 16], [6, 26, 22, 16], [32, 30, 26, 12], [4, 48, 24, 14], [34, 50, 22, 12]]) { g.fillStyle = '#b08a55'; g.fillRect(x, y, w, h); g.fillStyle = '#8a6a3e'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillStyle = '#c9a26c'; g.fillRect(x, y, w, 1); } }),
  telon: textura(g => { g.fillStyle = '#7a1620'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#5a0e16'; g.fillRect(x, 0, 3, 64); g.fillStyle = '#9a2430'; g.fillRect(x + 5, 0, 1, 64); } g.fillStyle = '#c9a23a'; g.fillRect(0, 0, 64, 5); g.fillStyle = '#e0b53a'; for (let x = 2; x < 64; x += 6) g.fillRect(x, 5, 2, 3); }),
  pintura: textura(g => { g.fillStyle = '#e3dccb'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#5a3a20'; g.lineWidth = 2; g.strokeRect(6, 6, 52, 44); g.fillStyle = '#f4f0e2'; g.fillRect(7, 7, 50, 42);
    for (const [x, y, r, c] of [[16, 18, 7, '#e2402f'], [40, 14, 6, '#3f74c9'], [30, 32, 8, '#f2c230'], [48, 38, 5, '#3fa34d'], [14, 40, 5, '#8e4ad1']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillRect(x - 1, y, 2, r + 4); } }),
  acero: textura(g => { g.fillStyle = '#a7acb0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8b9094'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 1, 64); g.fillStyle = '#d4d8db'; g.fillRect(0, 36, 64, 3); g.fillStyle = '#5b6064'; g.fillRect(6, 44, 8, 3); g.fillRect(38, 44, 8, 3);
    g.fillStyle = '#7d8286'; for (const x of [8, 22, 44]) { g.fillRect(x, 8, 1, 10); g.beginPath(); g.ellipse(x, 22, 3, 5, 0, 0, 7); g.fill(); } }),
  fogones: textura(g => { g.fillStyle = '#a7acb0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a3d40'; g.fillRect(4, 22, 56, 40); g.fillStyle = '#e2402f'; g.beginPath(); g.arc(20, 29, 5, 0, 7); g.arc(44, 29, 5, 0, 7); g.fill(); g.fillStyle = '#3a3d40'; g.beginPath(); g.arc(20, 29, 2.5, 0, 7); g.arc(44, 29, 2.5, 0, 7); g.fill();
    g.fillStyle = '#1b1d1f'; g.fillRect(12, 40, 40, 18); g.fillStyle = '#ff8a3a33'; g.fillRect(14, 42, 36, 14); g.fillStyle = '#b9b7ad'; g.fillRect(10, 2, 44, 12); g.fillStyle = '#8b9094'; g.fillRect(12, 4, 40, 2); }),
  laboratorio: textura(g => { g.fillStyle = '#e6e4dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5a6b78'; g.fillRect(0, 40, 64, 24); g.fillStyle = '#2b2d31'; g.fillRect(0, 38, 64, 3);
    g.fillStyle = '#8d9196'; g.fillRect(4, 22, 56, 2); for (const [x, c, h] of [[8, '#7fd06a', 10], [18, '#e2402f', 7], [28, '#3f74c9', 12], [40, '#f2c230', 8], [50, '#b07ad9', 11]]) { g.fillStyle = '#d9eef2'; g.fillRect(x, 22 - h - 2, 6, h + 2); g.fillStyle = c; g.fillRect(x + 1, 22 - h * .6, 4, h * .6); } }),
  tablaElementos: textura(g => { g.fillStyle = '#e6e4dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5a6b78'; g.fillRect(0, 40, 64, 24); g.fillStyle = '#f7f6ef'; g.fillRect(6, 4, 52, 32);
    const cs = ['#ffb3a7', '#ffe08a', '#b7e3a1', '#a7d3ff', '#d9b7ff']; for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) if (!(r < 2 && c > 0 && c < 10)) { g.fillStyle = cs[(c + r) % 5]; g.fillRect(8 + c * 4, 6 + r * 5.5, 3.4, 4.6); } }),
  cristal: textura(g => { g.fillStyle = '#c9d3cf'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#0e1c2c'; for (const [x, y] of [[3, 3], [33, 3], [3, 33], [33, 33]]) g.fillRect(x, y, 28, 28);
    g.fillStyle = '#ffffff22'; g.beginPath(); g.moveTo(5, 30); g.lineTo(28, 5); g.lineTo(31, 5); g.lineTo(8, 30); g.fill(); g.fillStyle = '#fff'; g.fillRect(12, 12, 1, 1); g.fillRect(45, 40, 1, 1); g.fillRect(50, 10, 1, 1); g.fillStyle = '#2c5a2e'; g.fillRect(0, 52, 64, 12); }),
  parapeto: textura(g => { g.fillStyle = '#0d1530'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) g.fillRect(Math.random() * 64, Math.random() * 30, .8, .8);
    ladrilloBajo(g); }, {limpia: true}),
  pantalla: textura(g => { g.fillStyle = '#111114'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8e8e0'; g.fillRect(6, 8, 52, 30); g.fillStyle = '#c9c9c0'; g.fillRect(6, 36, 52, 2); g.fillStyle = '#9aa0a8'; g.beginPath(); g.ellipse(32, 23, 10, 8, 0, 0, 7); g.fill(); g.fillStyle = '#e8e8e0'; g.fillRect(28, 18, 3, 3); g.fillRect(34, 18, 3, 3); }),
  oscuro: textura(g => { g.fillStyle = '#16141a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#0e0c12'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64); }),
  papelPintado: textura(g => { g.fillStyle = '#7a6a4a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a7a56'; for (let y = 0; y < 40; y += 8) for (let x = (y / 8 % 2) * 4; x < 64; x += 8) { g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); } g.fillStyle = '#4a3520'; g.fillRect(0, 40, 64, 24); g.fillStyle = '#5c4228'; g.fillRect(0, 38, 64, 3); }),
  cafetera: textura(g => { g.fillStyle = '#7a6a4a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a3520'; g.fillRect(0, 34, 64, 30); g.fillStyle = '#2b2b30'; g.fillRect(20, 12, 20, 22); g.fillStyle = '#e2402f'; g.fillRect(36, 16, 2, 2); g.fillStyle = '#d9eef2'; g.fillRect(25, 24, 10, 9); g.fillStyle = '#5a3a20'; g.fillRect(26, 28, 8, 5); g.fillStyle = '#f4f2ea'; for (const x of [8, 46, 52]) g.fillRect(x, 28, 5, 6); }),
  estanteria: textura(g => { g.fillStyle = '#4f4c46'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2e2c28'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y + 14, 64, 2); for (let y = 0; y < 64; y += 16) for (let x = 2; x < 62; x += 14) { g.fillStyle = '#b08a55'; g.fillRect(x, y + 3, 11, 11); g.fillStyle = '#8a6a3e'; g.fillRect(x + 5, y + 3, 1, 11); } }),
  puerta: textura(g => { g.fillStyle = '#c9bfa3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7a4a26'; g.fillRect(12, 3, 40, 58); g.fillStyle = '#8c5a30'; g.fillRect(14, 30, 36, 1); g.fillStyle = '#5c361a'; g.fillRect(12, 3, 2, 58); g.fillRect(50, 3, 2, 58);
    g.fillStyle = '#0d1411'; g.fillRect(22, 9, 20, 15); g.fillStyle = '#ffffff22'; g.fillRect(23, 10, 3, 13); g.fillStyle = '#d9b44a'; g.fillRect(44, 32, 5, 3); g.fillStyle = '#f4f0d8'; g.fillRect(26, 40, 12, 7); g.fillStyle = '#555'; g.fillRect(28, 42, 8, 1); g.fillRect(28, 44, 6, 1); }),
  cerrada: textura(g => { g.fillStyle = '#c9bfa3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5b5f66'; g.fillRect(12, 3, 40, 58); g.strokeStyle = '#2a2c30'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 18); g.lineTo(52, 44); g.moveTo(52, 18); g.lineTo(12, 44); g.stroke();
    g.fillStyle = '#d9b44a'; g.fillRect(27, 30, 10, 9); g.strokeStyle = '#d9b44a'; g.lineWidth = 2; g.beginPath(); g.arc(32, 30, 4, Math.PI, 0); g.stroke(); g.fillStyle = '#fff'; g.font = '6px monospace'; g.fillText('GIMNASIO', 18, 10); }),
  maquina: textura(g => { g.fillStyle = '#c9bfa3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b8281f'; g.fillRect(8, 2, 48, 60); g.fillStyle = '#d33a2f'; g.fillRect(8, 2, 48, 3); g.fillStyle = '#10161a'; g.fillRect(12, 7, 30, 40);
    const cs = ['#ffd34d', '#7fd0ff', '#ff8fb1', '#9be07a']; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = cs[(r + c) % 4]; g.fillRect(14 + c * 7, 10 + r * 9, 5, 6); g.fillStyle = '#c0c4c8'; g.fillRect(14 + c * 7, 16 + r * 9, 5, 1); }
    g.fillStyle = '#ffffff20'; g.fillRect(13, 8, 3, 38); g.fillStyle = '#222'; g.fillRect(12, 50, 30, 8); g.fillStyle = '#ffd34d'; g.fillRect(46, 10, 6, 10); g.fillStyle = '#222'; g.fillRect(47, 24, 4, 14); }),
  salida: textura(g => { g.fillStyle = '#4a1712'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7c241a'; g.fillRect(8, 12, 48, 50); g.fillStyle = '#2d0d0a'; for (let y = 20; y < 62; y += 8) g.fillRect(8, y, 48, 2); g.fillStyle = '#9aa0a8'; g.fillRect(6, 34, 52, 4); g.fillRect(30, 30, 6, 12);
    g.fillStyle = '#1b5e2a'; g.fillRect(14, 1, 36, 9); g.fillStyle = '#d9ffd0'; g.font = 'bold 8px monospace'; g.fillText('SALIDA', 17, 8); }),
  abierta: textura(g => { const r = g.createRadialGradient(32, 34, 4, 32, 34, 40); r.addColorStop(0, '#fffbe0'); r.addColorStop(1, '#c8f0a0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1b5e2a'; g.fillRect(14, 1, 36, 9); g.fillStyle = '#d9ffd0'; g.font = 'bold 8px monospace'; g.fillText('SALIDA', 17, 8); }, {limpia: true}),
  subir: textura(g => escaleraTex(g, 'SUBIR ↑')),
  bajar: textura(g => escaleraTex(g, 'BAJAR ↓'))
};
function ladrilloBajo(g) { g.fillStyle = '#7a3b2a'; g.fillRect(0, 36, 64, 28); g.fillStyle = '#5e2b1e'; for (let y = 36; y < 64; y += 7) { g.fillRect(0, y, 64, 1); for (let x = (y % 2) * 8; x < 64; x += 16) g.fillRect(x, y, 1, 7); } g.fillStyle = '#9a9690'; g.fillRect(0, 34, 64, 3); }
function escaleraTex(g, txt) { g.fillStyle = '#c9bfa3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3c3a36'; g.fillRect(6, 14, 52, 50);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#8a8378' : '#9e978b'; g.fillRect(6 + i * 3, 60 - i * 7, 52 - i * 6, 7); g.fillStyle = '#5b574f'; g.fillRect(6 + i * 3, 60 - i * 7, 52 - i * 6, 1); }
  g.strokeStyle = '#c9a23a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, 50); g.lineTo(26, 16); g.stroke(); g.fillStyle = '#1b3e6e'; g.fillRect(12, 2, 40, 10); g.fillStyle = '#fff'; g.font = 'bold 7px monospace'; g.fillText(txt, 15, 9); }

// Paredes por tipo de sala (se elige una de la lista según la posición).
const PAREDES = [
  [TX.taquillas, TX.taquillas, TX.tablon, TX.taquillas, TX.pasillo, TX.trofeos, TX.taquillas, TX.pasillo],
  [TX.aula, TX.pizarra, TX.aula, TX.ventana, TX.aula],
  [TX.libros], [TX.azulejo, TX.azulejo, TX.menu, TX.azulejo], [TX.madera, TX.archivadores, TX.retrato, TX.madera],
  [TX.colchonetas, TX.colchonetas, TX.canasta], [TX.ladrillo, TX.ladrilloVentana, TX.enredadera, TX.ladrillo],
  [TX.azulBano, TX.cubiculo, TX.cubiculo, TX.espejo], [TX.musica, TX.piano, TX.musica], [TX.ordenadores], [TX.cajas],
  [TX.telon], [TX.pintura, TX.aula, TX.pintura], [TX.acero, TX.fogones, TX.acero], [TX.blanco, TX.cruz, TX.camilla, TX.blanco],
  [TX.laboratorio, TX.tablaElementos, TX.laboratorio], [TX.parapeto], [TX.cristal], [TX.oscuro, TX.pantalla, TX.oscuro], [TX.papelPintado, TX.cafetera, TX.libros], [TX.archivadores, TX.madera]
];
// Suelos: [color A, color B, patrón] — 0 ajedrez, 1 tablas, 2 moteado, 3 baldosa pequeña.
const SUELOS = [
  [rgb(92,106,94), rgb(70,82,72), 0], [rgb(128,94,60), rgb(112,80,50), 1], [rgb(122,38,36), rgb(104,30,30), 2], [rgb(220,218,206), rgb(60,62,64), 0], [rgb(40,56,96), rgb(34,48,84), 2],
  [rgb(196,150,92), rgb(178,134,80), 1], [rgb(58,104,52), rgb(46,88,42), 2], [rgb(200,214,220), rgb(150,180,192), 3], [rgb(84,58,110), rgb(70,46,94), 2], [rgb(96,98,104), rgb(82,84,90), 2],
  [rgb(120,118,112), rgb(100,98,92), 2], [rgb(110,24,32), rgb(90,18,26), 2], [rgb(206,198,180), rgb(214,80,60), 2], [rgb(170,60,50), rgb(220,214,200), 3], [rgb(226,224,216), rgb(196,206,214), 0],
  [rgb(230,230,226), rgb(200,204,206), 3], [rgb(120,118,110), rgb(96,94,88), 2], [rgb(160,150,130), rgb(120,112,96), 3], [rgb(28,26,32), rgb(22,20,26), 2], [rgb(90,60,40), rgb(110,74,48), 1], [rgb(100,84,64), rgb(86,72,54), 1]
];
const TEX_CELDA = {2: TX.salida, 3: TX.abierta, 4: TX.puerta, 5: TX.cerrada, 6: TX.maquina, 7: TX.fuente, 9: TX.estanteria};
// Sonido de los pasos según el suelo.
const PISADA = ['duro', 'madera', 'alfombra', 'duro', 'alfombra', 'madera', 'hierba', 'duro', 'alfombra', 'alfombra', 'duro', 'alfombra', 'madera', 'duro', 'duro', 'duro', 'hierba', 'duro', 'alfombra', 'madera', 'madera'];
