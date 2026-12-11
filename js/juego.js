// El Director Compás — lógica principal, dibujo 3D por raycasting, menús e interfaz.
{
const $ = id => document.getElementById(id);
const cv = $('scr'), ctx = cv.getContext('2d'), hc = $('hc'), hx = hc.getContext('2d');

/* ---------- opciones ---------- */
const opt = {sens: 1, vol: .5, mus: .4, dif: 1, fs: 1, cal: 0};
try { Object.assign(opt, JSON.parse(localStorage.getItem('compas-opt') || '{}')); } catch (e) {}
const guardarOpt = () => { try { localStorage.setItem('compas-opt', JSON.stringify(opt)); } catch (e) {} };
let mejor = null; try { mejor = +localStorage.getItem('compas-best') || null; } catch (e) {}
Sonido.volumen(opt.vol, opt.mus);

/* ---------- pantalla ---------- */
let H = 240, H2 = 120, W = 384, img, buf, zb, dpr = 1;
function medir() {
  H = opt.cal ? 360 : 240; H2 = H / 2;
  const a = innerWidth / Math.max(1, innerHeight);
  W = Math.max(300, Math.min(opt.cal ? 960 : 640, Math.round(H * a)));
  cv.width = W; cv.height = H; img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); zb = new Float32Array(W);
  dpr = Math.min(2, devicePixelRatio || 1); hc.width = innerWidth * dpr; hc.height = innerHeight * dpr;
}
medir(); addEventListener('resize', medir);

const sombra = (c, f) => (255 << 24 | ((c >> 16 & 255) * f) << 16 | ((c >> 8 & 255) * f) << 8 | ((c & 255) * f)) >>> 0;
const niebla = d => Math.min(1, 2.4 / (d + 1.2));
const TECHO = rgb(96, 92, 80), LAMPARA = rgb(232, 228, 200), ESTRELLA = rgb(240, 240, 220);
const CIELO_COL = Array.from({length: 200}, (_, i) => rgb(26 - Math.min(16, i / 8) | 0, 34 - Math.min(20, i / 7) | 0, 64 - Math.min(30, i / 5) | 0));
for (const P of PLANTAS) { P.REG = new Uint8Array(N); for (let i = 0; i < N; i++) P.REG[i] = P.ROOMS[P.RM[i]].r; P.DECO = Object.entries(P.props).map(([i, k]) => ({x: i % C + .5, y: (i / C | 0) + .5, im: DECORADO[k], h: k === 'arbol' ? 1.7 : k === 'telescopio' ? .9 : .55})); }
const SALAS_TOTAL = PLANTAS.reduce((s, p) => s + p.ROOMS.length - 1, 0);

/* ---------- estado ---------- */
let FL, P, D, J, K, B, Ck, Bl, Pj, Pz, st = 'menu', teclas = {}, col = 0, errores = 0, tiempo = 0, aliento = 1, extra = 0, zapas = 0;
let inv = [], mapa = false, luz = 1, msgT = 0, salaT = 0, quiz = null, ultSala = -1, pasoT = 0, charcoMsg = 0, flash = 0, fundido = 0, mirando = null, run;
const ent = (x, y, f, o = {}) => Object.assign({x: x + .5, y: y + .5, f, ph: 0, rp: 0, wp: null, tx: x + .5, ty: y + .5, fa: 0, mov: false}, o);
function reiniciar() {
  FL = PLANTAS.map(p => ({G: p.G.slice(), DO: new Float32Array(N), notas: p.notas.map(([x, y]) => ({x: x + .5, y: y + .5})), objetos: p.objetos.map(([x, y, k]) => ({x: x + .5, y: y + .5, k})), charcos: [], chicles: []}));
  P = {x: 24.5, y: 3.5, f: 0, a: Math.PI / 2, quieto: 0};
  D = ent(48, 12, 0, {on: false, modo: 'quieto', aturdido: 0, tic: 0, meta: null, paso: 0, visto: 0});
  J = ent(30, 32, 0, {gota: 0}); Ck = ent(9, 12, 0, {cd: 0}); Bl = {x: 25.5, y: 16.5, f: 0, vx: 3.1, vy: 2.2, cd: 0, ph: 0};
  B = {x: 31.5, y: 2.5, f: 0, cd: 0, fa: 0};
  K = ent(8, 4, 1, {cd: 12}); Pj = ent(41, 16, 1, {cd: 0}); Pz = ent(20, 36, 1, {cd: 15, caza: false});
  col = 0; errores = 0; tiempo = 0; aliento = 1; extra = 0; zapas = 0; inv = []; quiz = null; teclas = {}; ultSala = -1; mapa = false; flash = 0; fundido = 0;
  run = {usados: 0, visto: false, salas: new Set(), err0: 0};
  pintarInv(); hud();
}
const celda = (x, y) => x < 0 || y < 0 || x >= C || y >= R ? -1 : (y | 0) * C + (x | 0);
const opaco = (f, i) => { if (i < 0) return true; const c = FL[f].G[i]; return c !== 0 && c !== 8 && !(c === 4 && FL[f].DO[i] > 0); };
const pisable = (f, x, y) => { const i = celda(x, y); if (i < 0) return false; const c = FL[f].G[i]; return c === 0 || c === 3 || (c === 4 && FL[f].DO[i] > 0); };
const pasoDir = f => i => { const c = FL[f].G[i]; return c === 0 || c === 4; };
const pasoPasillo = f => i => FL[f].G[i] === 0 && PLANTAS[f].RM[i] === 0;

/* ---------- interfaz ---------- */
function decir(t, s = 3) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; msgT = s; }
const fmt = t => { t = t | 0; return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };
function hud() {
  $('hb').textContent = col + '/' + TOTAL; $('he').textContent = errores; $('hp').textContent = PLANTAS[P.f].nombre;
  $('hs').style.width = (aliento * 100) + '%'; $('hs').style.background = extra > 0 ? '#ffd34d' : zapas > 0 ? '#7fd0ff' : ''; $('ht').textContent = fmt(tiempo);
}
function pintarInv() {
  const el = $('inv'); el.textContent = '';
  for (let i = 0; i < 3; i++) {
    const k = inv[i], b = document.createElement('button');
    b.setAttribute('aria-label', k ? 'Usar ' + OBJETOS[k].n : 'Hueco vacío');
    const s = document.createElement('small'); s.textContent = i + 1; b.append(s);
    if (k) { const im = document.createElement('img'); im.alt = ''; im.src = OBJETOS[k].im.toDataURL(); b.append(im, OBJETOS[k].n); }
    b.onclick = () => usar(i); el.append(b);
  }
}
const dvel = () => Math.min(4.1, (1.1 + .2 * col + .28 * errores) * opt.dif);

/* ---------- pantalla completa y ratón ---------- */
const enFs = () => !!document.fullscreenElement;
function fsOn() { try { const p = document.documentElement.requestFullscreen?.(); p && p.catch && p.catch(() => {}); } catch (e) {} }
function fsCambiar() { if (enFs()) { try { document.exitFullscreen(); } catch (e) {} } else fsOn(); }
const tactil = () => matchMedia('(pointer:coarse)').matches;
// El ratón solo se suelta en la pausa: si se pierde la captura durante la partida, el juego se pausa,
// y para seguir hay que volver a capturarlo. Si el navegador no permite capturarlo, se juega arrastrando.
let sinBloqueo = false, clicCaptura = false;
function sinCaptura() { if (st !== 'captura' || !clicCaptura) return; sinBloqueo = true; $('captura').hidden = true; st = 'play'; decir('Este navegador no deja capturar el ratón: arrastra para girar.', 4); }
function bloquear() { if (tactil() || sinBloqueo) return; try { const p = cv.requestPointerLock(); p && p.catch && p.catch(sinCaptura); } catch (e) { sinCaptura(); } }
function capturar() {
  if (tactil() || sinBloqueo || document.pointerLockElement === cv) { $('captura').hidden = true; st = 'play'; return; }
  st = 'captura'; teclas = {}; clicCaptura = false; $('captura').hidden = false; bloquear();
}
document.addEventListener('pointerlockerror', sinCaptura);
function soltar() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }

/* ---------- menú ---------- */
const PANELES = ['pMain', 'pHow', 'pCast', 'pLog', 'pOpt', 'pRec'];
function panel(id) {
  for (const p of PANELES) $(p).hidden = p !== id;
  if (id === 'pRec') $('recTxt').textContent = mejor ? 'Mejor escape: ' + fmt(mejor) + '.' : 'Todavía nadie ha escapado.';
  if (id === 'pLog') { const l = Logros.lista(), ul = $('logros'); ul.textContent = ''; $('logCuenta').textContent = l.filter(x => x.ok).length + ' de ' + l.length;
    for (const x of l) { const li = document.createElement('li'); li.className = x.ok ? 'ok' : ''; const b = document.createElement('b'); b.textContent = x.n; const s = document.createElement('span'); s.textContent = x.d; li.append(b, s); ul.append(li); } }
  const f = $(id).querySelector(id === 'pMain' ? 'button' : 'h2,button'); if (f) { if (f.tagName === 'H2') f.tabIndex = -1; f.focus({preventScroll: true}); } $('menu').scrollTop = 0;
}
for (const b of document.querySelectorAll('[data-p]')) b.onclick = () => { Sonido.sfx('clic', {vol: .5}); panel(b.dataset.p); };
for (const b of document.querySelectorAll('.panel .back')) b.onclick = () => { Sonido.sfx('clic', {vol: .5}); panel('pMain'); };
for (const [c, n, d] of FICHAS) {
  const div = document.createElement('div'), k = document.createElement('canvas'), im = Array.isArray(c) ? (Array.isArray(c[0]) ? c[0][0] : c[0]) : c;
  k.width = im.width; k.height = im.height; k.getContext('2d').drawImage(im, 0, 0); k.dataset.n = n;
  const b = document.createElement('b'); b.textContent = n; const s = document.createElement('span'); s.textContent = d; div.append(k, b, s); $('cast').append(div);
}
let castT = 0; setInterval(() => { if ($('pCast').hidden) return; castT++; let i = 0; for (const k of $('cast').querySelectorAll('canvas')) { const c = FICHAS[i++][0]; const im = Array.isArray(c[0]) ? c[(castT >> 2) % 4][castT % 4] : Array.isArray(c) ? c[castT % 4] : c; const g = k.getContext('2d'); g.clearRect(0, 0, k.width, k.height); g.drawImage(im, 0, 0); } }, 220);
$('oSens').value = opt.sens; $('oVol').value = opt.vol; $('oMus').value = opt.mus;
$('oSens').oninput = e => { opt.sens = +e.target.value; guardarOpt(); };
$('oVol').oninput = e => { ponerVolumen(+e.target.value, null); Sonido.sfx('clic'); };
$('oMus').oninput = e => ponerVolumen(null, +e.target.value);
function seg(id, k, cb) { const g = $(id), pintar = () => { for (const b of g.children) b.setAttribute('aria-pressed', String(+b.dataset.v === +opt[k])); };
  for (const b of g.children) b.onclick = () => { opt[k] = +b.dataset.v; guardarOpt(); pintar(); cb && cb(); Sonido.sfx('clic', {vol: .5}); }; pintar(); }
seg('oDif', 'dif'); seg('oFs', 'fs'); seg('oCal', 'cal', medir);
function musicaMenu() { Sonido.iniciar(); Sonido.nivel('musica_menu', .8, 'mus'); }
document.addEventListener('pointerdown', () => { if (st === 'menu') musicaMenu(); }, {once: false});
document.addEventListener('sonido-listo', () => { if (st === 'menu') Sonido.nivel('musica_menu', .8, 'mus'); });
function alMenu() {
  st = 'menu'; soltar(); for (const o of ['pause', 'end', 'quiz', 'intro', 'captura']) $(o).hidden = true; $('game').hidden = true; $('menu').hidden = false; panel('pMain');
  Sonido.silenciarTodo(); Sonido.nivel('musica_menu', .8, 'mus');
}
$('bQuit').onclick = alMenu; $('bQuit2').onclick = alMenu;

/* ---------- introducción ---------- */
let introI = 0;
function verIntro(despues) {
  st = 'intro'; introI = 0; $('intro').hidden = false; $('menu').hidden = true; $('introSig').onclick = () => avanzar(despues); $('introSaltar').onclick = () => cerrarIntro(despues);
  pintarIntro(); $('introSig').focus();
}
function pintarIntro() {
  const e = INTRO[introI]; $('introT').textContent = e.t; $('introP').textContent = e.p; $('introD').innerHTML = DIBUJOS[e.d];
  $('introN').textContent = (introI + 1) + ' / ' + INTRO.length; $('introSig').textContent = introI < INTRO.length - 1 ? 'Siguiente' : 'Empezar';
  const c = $('introCard'); c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra');
  Sonido.sfx(introI === 2 ? 'tic' : 'clic', {vol: .6});
}
function avanzar(despues) { if (introI < INTRO.length - 1) { introI++; pintarIntro(); } else cerrarIntro(despues); }
function cerrarIntro(despues) { $('intro').hidden = true; try { localStorage.setItem('compas-intro', '1'); } catch (e) {} if (despues) despues(); else alMenu(); }
$('bHist').onclick = () => { musicaMenu(); verIntro(null); };

/* ---------- partida ---------- */
function empezar() {
  Sonido.iniciar(); Sonido.nivel('musica_menu', 0, 'mus');
  if (opt.fs && !enFs()) fsOn();
  reiniciar(); for (const o of ['pause', 'end', 'quiz', 'intro', 'captura']) $(o).hidden = true; $('menu').hidden = true; $('game').hidden = false; medir(); dibujar(); capturar();
  Sonido.nivel('zumbido', .5, 'amb');
  decir(tactil() ? 'Estás en la biblioteca. Busca 10 cuadernos rojos. Arrastra para girar.' : 'Estás en la biblioteca. Busca 10 cuadernos rojos. M abre el mapa.', 4.5);
}
$('bPlay').onclick = () => { let visto = false; try { visto = !!localStorage.getItem('compas-intro'); } catch (e) {} Sonido.iniciar(); if (visto) empezar(); else verIntro(empezar); };
$('again').onclick = empezar;
function pausa() { if (st !== 'play' && st !== 'captura') return; st = 'pause'; teclas = {}; soltar(); $('captura').hidden = true; $('pause').hidden = false; $('pVol').value = opt.vol; $('pMus').value = opt.mus; $('bResume').focus(); Sonido.silenciarTodo(); }
function seguir() { if (st !== 'pause') return; $('pause').hidden = true; clicCaptura = true; capturar(); }
$('bPause').onclick = pausa; $('bResume').onclick = seguir; $('bFs').onclick = fsCambiar; $('bMap').onclick = () => { mapa = !mapa; };
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === cv) { if (st === 'captura') { $('captura').hidden = true; st = 'play'; } }
  else if (st === 'play' && !sinBloqueo) pausa();
});
$('captura').addEventListener('click', () => { clicCaptura = true; bloquear(); });

/* ---------- problemas ---------- */
function problema(L) {
  const r = n => 1 + Math.random() * n | 0; let a, b, c;
  if (L < 3) { a = r(9 + 4 * L); b = r(9 + 4 * L); if (Math.random() < .5) { if (a < b) [a, b] = [b, a]; return [a + ' − ' + b + ' =', a - b]; } return [a + ' + ' + b + ' =', a + b]; }
  if (L < 6) { a = r(9) + 1; b = r(9) + 1; if (Math.random() < .3) { c = a * b; return [c + ' ÷ ' + a + ' =', b]; } return [a + ' × ' + b + ' =', a * b]; }
  a = r(9) + 1; b = r(9) + 1; c = r(a * b - 1); return Math.random() < .5 ? [a + ' × ' + b + ' − ' + c + ' =', a * b - c] : [a + ' × ' + b + ' + ' + c + ' =', a * b + c];
}
function abrirQuiz(nota, sorpresa) {
  st = 'quiz'; teclas = {};
  const n = sorpresa ? 1 : 3, t = sorpresa ? 8 : 12;
  quiz = {nota, sorpresa, i: 0, n, t0: t, t, m: '', p: Array.from({length: n}, () => problema(sorpresa ? Math.max(3, col) : col))};
  $('quiz').hidden = false; $('quiz').classList.toggle('sorpresa', !!sorpresa);
  $('qh').textContent = sorpresa ? '¡Pregunta sorpresa del Señor Pizarrín!' : 'Cuaderno ' + (col + 1) + ' de ' + TOTAL + ' · ' + PLANTAS[P.f].sala(celda(nota.x, nota.y)).n;
  Sonido.sfx(sorpresa ? 'tiza' : 'cuaderno', {vol: .8}); mostrarP();
}
function mostrarP() { $('qq').textContent = quiz.p[quiz.i][0]; $('ans').value = ''; $('qm').textContent = quiz.m; quiz.t = quiz.t0; setTimeout(() => $('ans').focus(), 30); }
function responder(v) {
  const ok = v !== null && v.trim() !== '' && +v === quiz.p[quiz.i][1];
  if (ok) { quiz.m += '✓ '; Sonido.sfx('acierto'); } else { quiz.m += '✗ '; errores++; Sonido.sfx('fallo'); }
  quiz.i++; if (quiz.i < quiz.n) { mostrarP(); return; }
  $('qm').textContent = quiz.m;
  const q = quiz;
  if (!q.sorpresa) { const L = FL[P.f].notas; L.splice(L.indexOf(q.nota), 1); col++; }
  setTimeout(() => {
    if (st !== 'quiz') return; $('quiz').hidden = true; quiz = null; hud(); capturar();
    const fallos = (q.m.match(/✗/g) || []).length;
    if (q.sorpresa) {
      if (fallos) { oir(P.x, P.y, P.f, 999); decir('Respuesta equivocada. Pizarrín chirría y el Director lo ha oído.', 3); }
      else { Logros.dar('sorpresa'); decir('¡Correcto! Pizarrín se aparta, satisfecho.', 2.5); }
      return;
    }
    if (col === TOTAL) { for (const fl of FL) for (let i = 0; i < N; i++) if (fl.G[i] === 2) fl.G[i] = 3; decir('¡Las dos SALIDAS de la planta baja están abiertas! Mira el mapa.', 5); Sonido.sfx('victoria', {vol: .7}); }
    else if (!D.on) { D.on = true; oir(P.x, P.y, P.f, 999); decir('Tic… tac… Algo se ha despertado en la Dirección.', 4); Sonido.sfx('tic', {vol: 1}); }
    else if (fallos) { oir(P.x, P.y, P.f, 999); decir('Un error. El Director sabe dónde estás.', 3); }
    else decir('Cuaderno guardado. Quedan ' + (TOTAL - col) + '.', 2.5);
  }, 550);
}
$('qf').addEventListener('submit', e => { e.preventDefault(); if (quiz && quiz.i < quiz.n) responder($('ans').value); });

/* ---------- movimiento de personajes ---------- */
const prev = new Int16Array(N), cola = [];
function bfs(s, t, pasa) {
  if (s === t) return -2; prev.fill(-1); cola.length = 0; cola.push(s); prev[s] = s;
  for (let i = 0; i < cola.length; i++) { const c = cola[i]; if (c === t) break; const cx = c % C;
    for (const n of [cx < C - 1 ? c + 1 : -1, cx > 0 ? c - 1 : -1, c + C < N ? c + C : -1, c - C]) if (n >= 0 && prev[n] < 0 && (n === t || pasa(n))) { prev[n] = c; cola.push(n); } }
  if (prev[t] < 0) return -1; let c = t; while (prev[c] !== s) c = prev[c]; return c;
}
function andar(e, vel, dt, pasa) {
  e.rp -= dt;
  if (e.rp <= 0 || !e.wp) { e.rp = .3; const n = bfs(celda(e.x, e.y), celda(e.tx, e.ty), pasa); e.wp = n === -2 ? {x: e.tx, y: e.ty} : n < 0 ? null : {x: n % C + .5, y: (n / C | 0) + .5}; }
  if (!e.wp) { e.mov = false; return true; }
  const vx = e.wp.x - e.x, vy = e.wp.y - e.y, l = Math.hypot(vx, vy), s = vel * dt;
  if (l > .01) e.fa = Math.atan2(vy, vx);
  const wi = celda(e.wp.x, e.wp.y); if (wi >= 0 && FL[e.f].G[wi] === 4 && l < 1.2) abrirPuerta(e.f, wi, 1);
  if (l <= s) { e.x = e.wp.x; e.y = e.wp.y; e.rp = 0; } else { e.x += vx / l * s; e.y += vy / l * s; }
  e.ph += vel * dt * 2.6; e.mov = true;
  return Math.hypot(e.tx - e.x, e.ty - e.y) < .35;
}
function alAzar(e) { const H = PLANTAS[e.f].HALLS, i = H[Math.random() * H.length | 0]; e.tx = i % C + .5; e.ty = (i / C | 0) + .5; e.wp = null; e.rp = 0; }
function vista(f, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), n = Math.ceil(l / .2); for (let i = 1; i < n; i++) if (opaco(f, celda(a.x + dx * i / n, a.y + dy * i / n))) return false; return true; }
function oir(x, y, f, r) {
  if (!D.on || D.aturdido > 0) return;
  if (r < 900 && (f !== D.f || Math.hypot(D.x - x, D.y - y) > r)) return;
  if (D.modo === 'caza' && D.f === P.f && vista(D.f, D, P)) return;
  D.modo = 'busca'; D.meta = {f, x, y}; D.wp = null; D.rp = 0;
}
function abrirPuerta(f, i, quien) {
  const fl = FL[f];
  if (fl.DO[i] <= 0) { Sonido.sfx('puerta_abre', {x: i % C + .5, y: (i / C | 0) + .5, planta: f, vol: .7}); if (!quien && !zapas) oir(i % C + .5, (i / C | 0) + .5, f, 8); }
  fl.DO[i] = Math.max(fl.DO[i], quien ? 1.4 : 2.4);
}
function chocar(i) {
  if (i < 0) return; const c = FL[P.f].G[i];
  if (c === 4) abrirPuerta(P.f, i, 0);
  else if (c === 5) { const k = inv.indexOf('llave'); if (k >= 0) { inv.splice(k, 1); pintarInv(); FL[P.f].G[i] = 4; abrirPuerta(P.f, i, 0); decir('Abriste el Gimnasio con la llave.', 3); Logros.dar('llave'); } else if (msgT <= 0) decir('Cerrado con llave. La llave estará en alguna oficina.', 2.5); }
  else if (c === 2 && msgT <= 0) decir('La SALIDA sigue cerrada. Faltan ' + (TOTAL - col) + ' cuadernos.', 2.5);
  else if (c === 10) { const e = ESCALERAS.find(e => e.y * C + e.x === i); if (e) cambiarPlanta(e); }
}
function cambiarPlanta(e) {
  const antes = P.f; P.f = 1 - P.f; P.x = e.ax; P.y = e.ay; P.a = e.a; fundido = 1; ultSala = -1;
  Sonido.sfx('escalera', {vol: .8}); decir(P.f ? 'Planta alta' : 'Planta baja', 1.8);
  if (D.on && (D.modo === 'caza' || D.visto > 0) && D.f === antes) { D.modo = 'busca'; D.meta = {f: P.f, x: P.x, y: P.y}; D.wp = null; }
  hud();
}
function usar(i) {
  if (st !== 'play') return; const k = inv[i]; if (!k) return;
  if (k === 'goma') { const d = Math.hypot(D.x - P.x, D.y - P.y); if (D.on && D.f === P.f && d < 8 && vista(P.f, P, D)) { D.aturdido = 4; Sonido.sfx('aturdido', {x: D.x, y: D.y, planta: D.f}); decir('¡Le acertaste con la goma! Está aturdido.', 2.5); Logros.dar('punteria'); } else { decir('No hay nadie a la vista para lanzarle la goma.', 2); return; } }
  else if (k === 'barrita') { aliento = 1; extra = 9; Sonido.sfx('coger', {vel: .8}); decir('¡Barrita! Aliento infinito unos segundos.', 2.5); }
  else if (k === 'chicle') { FL[P.f].chicles.push({x: P.x, y: P.y}); Sonido.sfx('chicle'); decir('Pegaste un chicle en el suelo.', 2); }
  else if (k === 'zapatillas') { zapas = 14; Sonido.sfx('zapatillas'); decir('¡Zapatillas! Corres más y sin hacer ruido.', 2.5); }
  else if (k === 'llave') { decir('Choca con la puerta del Gimnasio para usarla.', 2.5); return; }
  inv.splice(i, 1); run.usados++; pintarInv();
}
function interactuar() {
  if (mirando == null) return; const fl = FL[P.f];
  if (fl.G[mirando] === 6) {
    if (inv.length >= 3) { decir('Llevas las manos llenas.', 2); return; }
    fl.G[mirando] = 1; inv.push('barrita'); pintarInv(); Sonido.sfx('maquina', {x: mirando % C + .5, y: (mirando / C | 0) + .5, planta: P.f}); oir(P.x, P.y, P.f, 6); decir('La máquina suelta una barrita.', 2);
  } else if (fl.G[mirando] === 10) { const e = ESCALERAS.find(e => e.y * C + e.x === mirando); if (e) cambiarPlanta(e); }
}

/* ---------- actualización ---------- */
function actualizar(dt) {
  tiempo += dt;
  const fl = FL[P.f], PL = PLANTAS[P.f];
  const corre = (teclas.ShiftLeft || teclas.ShiftRight) && (aliento > 0 || extra > 0);
  const fw = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0), sd = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0);
  P.a += ((teclas.KeyE || teclas.ArrowRight ? 1 : 0) - (teclas.KeyQ || teclas.ArrowLeft ? 1 : 0)) * 2.6 * dt;
  P.quieto = Math.max(0, P.quieto - dt);
  const mueve = P.quieto > 0 ? 0 : (fw || sd), moja = fl.charcos.some(c => Math.hypot(c.x - P.x, c.y - P.y) < .6);
  const v = (corre && mueve ? 4.1 : 2.5) * (zapas > 0 ? 1.3 : 1) * (moja ? .55 : 1) * dt;
  if (moja && mueve && charcoMsg <= 0) { decir('Suelo mojado. Cuidado.', 1.5); charcoMsg = 8; } charcoMsg -= dt;
  extra = Math.max(0, extra - dt); zapas = Math.max(0, zapas - dt);
  aliento = Math.max(0, Math.min(1, aliento + (corre && mueve && !extra ? -.27 : .14) * dt));
  if (mueve) {
    const ca = Math.cos(P.a), sa = Math.sin(P.a), l = Math.hypot(fw, sd), mx = (ca * fw - sa * sd) / l * v, my = (sa * fw + ca * sd) / l * v, r = .22;
    const ex = P.x + mx + Math.sign(mx) * r, ey = P.y + my + Math.sign(my) * r;
    if (pisable(P.f, ex, P.y - r) && pisable(P.f, ex, P.y + r)) P.x += mx; else chocar(pisable(P.f, ex, P.y - r) ? celda(ex, P.y + r) : celda(ex, P.y - r));
    if (pisable(P.f, P.x - r, ey) && pisable(P.f, P.x + r, ey)) P.y += my; else chocar(pisable(P.f, P.x - r, ey) ? celda(P.x + r, ey) : celda(P.x - r, ey));
    pasoT -= dt;
    if (pasoT <= 0) { pasoT = corre ? .3 : .46; const pc = celda(P.x, P.y); Sonido.sfx('paso_' + PISADA[PL.REG[pc]] + '_' + (Math.random() * 2 | 0), {vol: zapas ? .15 : corre ? .55 : .35, vel: .9 + Math.random() * .2}); if (corre && !zapas) oir(P.x, P.y, P.f, 5); }
  }
  if (st !== 'play') return;
  const pc = celda(P.x, P.y), reg = PL.REG[pc];
  if (fl.G[pc] === 3) return terminar(true);
  const sala = PL.RM[pc];
  if (sala !== ultSala) { ultSala = sala; if (sala > 0) { $('room').textContent = PL.ROOMS[sala].n; $('room').style.opacity = 1; salaT = 2; run.salas.add(P.f + ':' + sala); if (reg === 16) Logros.dar('estrellas'); if (run.salas.size >= SALAS_TOTAL) Logros.dar('explorador'); } }
  if (salaT > 0 && (salaT -= dt) <= 0) $('room').style.opacity = 0;
  for (const n of fl.notas) if (Math.hypot(n.x - P.x, n.y - P.y) < .6) { abrirQuiz(n); return; }
  for (const o of fl.objetos) if (Math.hypot(o.x - P.x, o.y - P.y) < .6) {
    if (inv.length < 3) { fl.objetos.splice(fl.objetos.indexOf(o), 1); inv.push(o.k); pintarInv(); Sonido.sfx('coger'); decir('Cogiste: ' + OBJETOS[o.k].n + ' — ' + OBJETOS[o.k].d + '.', 3); }
    else if (msgT <= 0) decir('Inventario lleno (máximo 3).', 1.5);
    break;
  }
  const fi = celda(P.x + Math.cos(P.a) * .9, P.y + Math.sin(P.a) * .9);
  mirando = fi >= 0 && (fl.G[fi] === 6 || fl.G[fi] === 10) ? fi : null;
  $('prompt').textContent = mirando == null ? '' : (tactil() ? 'Usar' : 'Espacio') + (fl.G[mirando] === 6 ? ': sacar una barrita' : P.f ? ': bajar a la planta baja' : ': subir a la planta alta');
  for (let f = 0; f < 2; f++) { const F = FL[f]; for (let i = 0; i < N; i++) if (F.DO[i] > 0) { F.DO[i] -= dt; if (F.DO[i] <= 0) { for (const e of [P, D, J, K, Ck, Pj, Pz]) if (e.f === f && celda(e.x, e.y) === i) F.DO[i] = .2; if (F.DO[i] <= 0) Sonido.sfx('puerta_cierra', {x: i % C + .5, y: (i / C | 0) + .5, planta: f, vol: .5}); } } }
  FL[0].charcos = FL[0].charcos.filter(c => (c.t -= dt) > 0);
  personajes(dt, pc);
  if (st !== 'play') return;
  director(dt);
  if (st !== 'play') return;
  flash = Math.max(0, flash - dt * 2.5); fundido = Math.max(0, fundido - dt * 2.2);
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  // sonido ambiente
  Sonido.oyente(P.x, P.y, P.a, P.f);
  const fuera = CIELO.has(reg);
  Sonido.nivel('zumbido', fuera ? .05 : .45, 'amb'); Sonido.nivel('viento', fuera ? .6 : .06, 'amb');
  const dd = Math.hypot(D.x - P.x, D.y - P.y), mismo = D.on && D.f === P.f;
  Sonido.nivel('musica_persecucion', mismo && D.modo === 'caza' ? .95 : mismo && dd < 9 ? .3 : 0, 'mus');
  hud();
}

function personajes(dt, pc) {
  const mismo = e => e.f === P.f, dist = e => Math.hypot(e.x - P.x, e.y - P.y);
  // Doña Fregona (planta baja, pasillos)
  if (andar(J, 1.2, dt, pasoPasillo(0))) alAzar(J);
  J.gota -= dt; if (J.gota <= 0) { J.gota = 1.4; const C0 = FL[0].charcos; if (!C0.some(c => Math.hypot(c.x - J.x, c.y - J.y) < .8) && C0.length < 30) C0.push({x: J.x, y: J.y, t: 24}); }
  if ((J.ph | 0) !== (J.u | 0)) { J.u = J.ph; if ((J.ph | 0) % 2 === 0) Sonido.sfx('paso_duro_' + ((J.ph | 0) % 4 > 1 ? 1 : 0), {x: J.x, y: J.y, planta: 0, vol: .25}); }
  // Señora Silencio (biblioteca)
  B.fa = Math.atan2(P.y - B.y, P.x - B.x); B.cd -= dt;
  if (B.cd <= 0 && P.f === 0 && PLANTAS[0].REG[pc] === 2 && (teclas.ShiftLeft || teclas.ShiftRight) && (teclas.KeyW || teclas.KeyS || teclas.KeyA || teclas.KeyD || teclas.ArrowUp || teclas.ArrowDown)) {
    B.cd = 6; Sonido.sfx('shh', {x: B.x, y: B.y, planta: 0}); decir('«¡SHHHH!» La Señora Silencio te ha delatado.', 3); if (D.on) { D.modo = 'busca'; D.meta = {f: 0, x: P.x, y: P.y}; D.wp = null; }
  }
  // Doña Cazuela (comedor y cocina)
  const COCINA = i => { const n = PLANTAS[0].sala(i).n; return (n === 'Comedor' || n === 'Cocina' || i === 18 * C + 9) && (FL[0].G[i] === 0 || FL[0].G[i] === 4); };
  Ck.cd -= dt; const enCocina = P.f === 0 && COCINA(pc);
  if (enCocina && Ck.cd <= 0) { Ck.tx = P.x; Ck.ty = P.y; }
  if (andar(Ck, enCocina && Ck.cd <= 0 ? 2.1 : 1, dt, COCINA) && !(enCocina && Ck.cd <= 0)) { const nom = Math.random() < .5 ? 'Comedor' : 'Cocina', r = PLANTAS[0].ROOMS.find(q => q.n === nom); Ck.tx = r.x0 + .5 + Math.random() * (r.x1 - r.x0); Ck.ty = r.y0 + .5 + Math.random() * (r.y1 - r.y0); Ck.wp = null; }
  if (mismo(Ck) && Ck.cd <= 0 && dist(Ck) < .7) { Ck.cd = 22; P.quieto = 3; Sonido.sfx('cucharon', {x: Ck.x, y: Ck.y, planta: 0}); decir('«¡Primero, la sopa!» Doña Cazuela no te deja ir.', 3); Logros.dar('sopa'); }
  // Balón Bote (planta baja)
  Bl.cd -= dt; Bl.ph += dt * 8;
  { const ok = (x, y) => pisable(0, x, y), nx = Bl.x + Bl.vx * dt, ny = Bl.y + Bl.vy * dt;
    if (ok(nx + Math.sign(Bl.vx) * .25, Bl.y)) Bl.x = nx; else { Bl.vx = -Bl.vx; Sonido.sfx('bote', {x: Bl.x, y: Bl.y, planta: 0, vol: .7}); }
    if (ok(Bl.x, ny + Math.sign(Bl.vy) * .25)) Bl.y = ny; else { Bl.vy = -Bl.vy; Sonido.sfx('bote', {x: Bl.x, y: Bl.y, planta: 0, vol: .7}); }
    if (Math.random() < .004) { const a = Math.atan2(Bl.vy, Bl.vx) + (Math.random() - .5) * 1.4; Bl.vx = Math.cos(a) * 3.8; Bl.vy = Math.sin(a) * 3.8; } }
  if (mismo(Bl) && Bl.cd <= 0 && dist(Bl) < .6) {
    Bl.cd = 3; const l = Math.hypot(Bl.vx, Bl.vy) || 1;
    for (let k = 0; k < 10; k++) { const nx = P.x + Bl.vx / l * .12, ny = P.y + Bl.vy / l * .12; if (pisable(P.f, nx, ny)) { P.x = nx; P.y = ny; } }
    aliento = Math.max(0, aliento - .5); Sonido.sfx('bote', {vol: 1.2, vel: .7}); decir('¡Pelotazo de Balón Bote!', 2); Bl.vx = -Bl.vx; Bl.vy = -Bl.vy;
  }
  // Tizón (planta alta)
  K.cd -= dt;
  if (andar(K, K.cd > 0 ? 2.2 : 3.1, dt, pasoPasillo(1)) || (K.cd <= 0 && Math.random() < .02)) {
    if (K.cd <= 0 && mismo(K) && dist(K) < 9 && pasoPasillo(1)(pc)) { K.tx = P.x; K.ty = P.y; K.wp = null; } else alAzar(K);
  }
  if (mismo(K) && K.cd <= 0 && dist(K) < .7) {
    K.cd = 25; alAzar(K); Sonido.sfx('risita', {x: K.x, y: K.y, planta: 1});
    if (inv.length) { const k = inv.splice(Math.random() * inv.length | 0, 1)[0]; pintarInv(); decir('¡Tizón te robó: ' + OBJETOS[k].n + '!', 3); } else { aliento = 0; decir('¡Tizón te llenó de tiza! Sin aliento.', 3); }
  }
  // Ojo de Diapositiva (planta alta)
  Pj.cd -= dt; if (andar(Pj, 1.3, dt, pasoPasillo(1))) alAzar(Pj);
  if (mismo(Pj) && Pj.cd <= 0) { let da = Math.atan2(P.y - Pj.y, P.x - Pj.x) - Pj.fa; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (dist(Pj) < 7 && Math.abs(da) < .6 && vista(1, Pj, P)) { Pj.cd = 9; flash = 1; Sonido.sfx('flash', {x: Pj.x, y: Pj.y, planta: 1}); decir('¡El Ojo de Diapositiva te iluminó! El Director viene.', 3); if (D.on) { D.modo = 'busca'; D.meta = {f: P.f, x: P.x, y: P.y}; D.wp = null; } } }
  // Señor Pizarrín (planta alta)
  Pz.cd -= dt;
  const ve = mismo(Pz) && Pz.cd <= 0 && dist(Pz) < 7 && vista(1, Pz, P);
  if (ve && !Pz.caza) { Pz.caza = true; Sonido.sfx('tiza', {x: Pz.x, y: Pz.y, planta: 1, vol: .7}); }
  if (ve) { Pz.tx = P.x; Pz.ty = P.y; } else if (Pz.caza && Pz.cd <= 0 && dist(Pz) > 9) Pz.caza = false;
  if (andar(Pz, Pz.caza ? 2.6 : 1.4, dt, pasoDir(1)) && !Pz.caza) alAzar(Pz);
  if ((Pz.ph | 0) !== (Pz.u | 0)) { Pz.u = Pz.ph; if ((Pz.ph | 0) % 2 === 0) Sonido.sfx('paso_madera_' + ((Pz.ph | 0) % 4 > 1 ? 1 : 0), {x: Pz.x, y: Pz.y, planta: 1, vol: .35}); }
  if (mismo(Pz) && Pz.cd <= 0 && dist(Pz) < .75) { Pz.cd = 30; Pz.caza = false; alAzar(Pz); abrirQuiz(null, true); }
}

function director(dt) {
  if (!D.on) return;
  const fl = FL[D.f];
  for (const t of fl.chicles) if (Math.hypot(t.x - D.x, t.y - D.y) < .5) { D.aturdido = 5; fl.chicles.splice(fl.chicles.indexOf(t), 1); if (D.f === P.f) decir('¡El Director pisó el chicle!', 2.5); Sonido.sfx('chicle', {x: D.x, y: D.y, planta: D.f}); Logros.dar('pegajoso'); break; }
  if (D.aturdido > 0) { D.aturdido -= dt; D.mov = false; return; }
  const d = Math.hypot(D.x - P.x, D.y - P.y), ve = D.f === P.f && d < 16 && vista(D.f, D, P);
  D.visto = Math.max(0, D.visto - dt);
  if (ve) { if (D.modo !== 'caza') { D.wp = null; D.rp = 0; } D.modo = 'caza'; D.meta = {f: P.f, x: P.x, y: P.y}; D.visto = 2; run.visto = true; }
  let meta = D.meta;
  if (D.modo === 'paseo' || !meta) meta = D.meta = meta || {f: D.f, x: D.x, y: D.y};
  if (meta.f !== D.f) { let mejorE = ESCALERAS[0], md = 1e9; for (const e of ESCALERAS) { const m = Math.hypot(e.ax - D.x, e.ay - D.y); if (m < md) { md = m; mejorE = e; } } D.tx = mejorE.ax; D.ty = mejorE.ay; }
  else { D.tx = meta.x; D.ty = meta.y; }
  const vel = dvel() * (D.modo === 'caza' ? 1 : D.modo === 'busca' ? .9 : .6);
  const llego = andar(D, vel, dt, pasoDir(D.f));
  if (llego) {
    if (meta.f !== D.f) { D.f = meta.f; D.wp = null; D.rp = 0; Sonido.sfx('escalera', {x: D.x, y: D.y, planta: D.f, vol: .9}); if (D.f === P.f) decir('Oyes pasos metálicos en la escalera…', 2.5); }
    else if (!ve) { D.modo = 'paseo'; if (Math.random() < .2) { const f = 1 - D.f, H = PLANTAS[f].HALLS, i = H[Math.random() * H.length | 0]; D.meta = {f, x: i % C + .5, y: (i / C | 0) + .5}; } else { const H = PLANTAS[D.f].HALLS, i = H[Math.random() * H.length | 0]; D.meta = {f: D.f, x: i % C + .5, y: (i / C | 0) + .5}; } }
  }
  if ((D.ph | 0) !== (D.u | 0)) { D.u = D.ph; Sonido.sfx('compas', {x: D.x, y: D.y, planta: D.f, vol: .5}); }
  D.tic -= dt;
  if (D.tic <= 0) { D.tic = Math.max(.22, .85 - .14 * vel); D.tt = !D.tt; Sonido.sfx(D.tt ? 'tic' : 'tac', {x: D.x, y: D.y, planta: D.f, vol: .7}); }
  luz = D.f === P.f && d < 5 && Math.random() < .08 ? .55 : 1;
  if (D.f === P.f && d < .5) terminar(false);
}

function terminar(gano) {
  st = gano ? 'win' : 'dead'; soltar(); $('prompt').textContent = ''; Sonido.silenciarTodo();
  if (gano) {
    if (!mejor || tiempo < mejor) { mejor = tiempo; try { localStorage.setItem('compas-best', String(tiempo)); } catch (e) {} }
    if (errores === 0) Logros.dar('honor'); if (tiempo < 540) Logros.dar('veloz'); if (opt.dif > 1) Logros.dar('insomnio'); if (run.usados === 0) Logros.dar('manos'); if (!run.visto) Logros.dar('sigilo');
    Sonido.sfx('victoria');
  } else Sonido.sfx('atrapado');
  const [t, p] = finalDe({gano, cuadernos: col, errores});
  $('eh').textContent = t; $('ep').textContent = p;
  $('eStats').textContent = 'Tiempo ' + fmt(tiempo) + ' · ' + col + '/' + TOTAL + ' cuadernos · ' + errores + (errores === 1 ? ' error' : ' errores') + ' · ' + run.salas.size + ' de ' + SALAS_TOTAL + ' salas';
  const nuevos = Logros.vaciarNuevos(), ul = $('eLog'); ul.textContent = '';
  for (const id of nuevos) { const l = LOGROS.find(x => x[0] === id); const li = document.createElement('li'); li.textContent = 'Logro: ' + l[1]; ul.append(li); }
  $('end').classList.toggle('perdio', !gano);
  setTimeout(() => { if (st === 'win' || st === 'dead') { $('end').hidden = false; $('again').focus(); } }, gano ? 300 : 900);
}

/* ---------- dibujo 3D ---------- */
function dirSprite(e) { const ang = Math.atan2(e.y - P.y, e.x - P.x); let r = e.fa - ang; r = Math.atan2(Math.sin(r), Math.cos(r)); const a = Math.abs(r); return a < Math.PI / 4 ? 2 : a > 3 * Math.PI / 4 ? 0 : r > 0 ? 1 : 3; }
const marco = (anim, e, parado) => anim[dirSprite(e)][parado || !e.mov ? 0 : (e.ph | 0) % 4];
function dibujar() {
  const PL = PLANTAS[P.f], fl = FL[P.f], G = fl.G, REG = PL.REG;
  const k = .41 * W / H, dx = Math.cos(P.a), dy = Math.sin(P.a), px = -dy * k, py = dx * k, rx0 = dx - px, ry0 = dy - py, rx1 = dx + px, ry1 = dy + py;
  for (let y = H2 + 1; y < H; y++) {
    const rd = H2 / (y - H2), f = niebla(rd) * luz, sx = rd * (rx1 - rx0) / W, sy = rd * (ry1 - ry0) / W; let wx = P.x + rd * rx0, wy = P.y + rd * ry0; const o = y * W, oc = (H - 1 - y) * W, cy0 = y - H2;
    for (let x = 0; x < W; x++) {
      const cx = wx | 0, cy = wy | 0, fx = wx - cx, fy = wy - cy, i = cx >= 0 && cy >= 0 && cx < C && cy < R ? cy * C + cx : 0, r = REG[i], F = SUELOS[r], p = F[2];
      const a = p === 0 ? ((wx * 2 | 0) + (wy * 2 | 0)) & 1 : p === 1 ? (wx * 4 | 0) & 1 : p === 3 ? ((wx * 4 | 0) + (wy * 4 | 0)) & 1 : (((wx * 7 | 0) + (wy * 7 | 0) * 3) % 5) === 0;
      buf[o + x] = sombra(a ? F[0] : F[1], f);
      if (CIELO.has(r)) { const h = (((wx * 5 | 0) * 73856093) ^ ((wy * 5 | 0) * 19349663)) >>> 0; buf[oc + x] = h % 89 === 0 ? ESTRELLA : CIELO_COL[cy0]; }
      else { const lamp = (cx + cy) % 3 === 0 && fx > .25 && fx < .75 && fy > .12 && fy < .88; buf[oc + x] = lamp ? sombra(LAMPARA, Math.min(1, f * 1.5)) : sombra(TECHO, f); }
      wx += sx; wy += sy;
    }
  }
  for (let x = 0; x < W; x++) {
    const cam = 2 * x / W - 1, rx = dx + px * cam, ry = dy + py * cam; let mx = P.x | 0, my = P.y | 0; const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry);
    let stx, sty, sdx, sdy, lado = 0, i = 0;
    if (rx < 0) { stx = -1; sdx = (P.x - mx) * ddx; } else { stx = 1; sdx = (mx + 1 - P.x) * ddx; } if (ry < 0) { sty = -1; sdy = (P.y - my) * ddy; } else { sty = 1; sdy = (my + 1 - P.y) * ddy; }
    for (let n = 0; n < 90; n++) { if (sdx < sdy) { sdx += ddx; mx += stx; lado = 0; } else { sdy += ddy; my += sty; lado = 1; } i = celda(mx, my); if (opaco(P.f, i)) break; }
    const perp = Math.max(1e-4, lado ? sdy - ddy : sdx - ddx); let wxp = lado ? P.x + perp * rx : P.y + perp * ry; wxp -= Math.floor(wxp);
    let tx = wxp * TS | 0; if (!lado && rx < 0 || lado && ry > 0) tx = TM - tx;
    const c = i < 0 ? 1 : G[i]; let T;
    if (c === 10) T = P.f ? TX.bajar : TX.subir; else if (TEX_CELDA[c]) T = TEX_CELDA[c];
    else { const pi = lado ? celda(mx, my - sty) : celda(mx - stx, my), L = PAREDES[pi >= 0 ? REG[pi] : 0]; T = L[(mx * 31 + my * 17 + lado * 7) % L.length]; }
    const lh = H / perp, top = H2 - lh / 2, f = c === 3 ? 1 : niebla(perp) * luz * (lado ? .8 : 1);
    const y0 = Math.max(0, top | 0), y1 = Math.min(H, (top + lh) | 0);
    for (let y = y0; y < y1; y++) buf[y * W + x] = sombra(T[((((y - top) * TS / lh) | 0) & TM) * TS + tx], f);
    zb[x] = perp;
  }
  ctx.putImageData(img, 0, 0);
  const inv2 = 1 / (px * dy - dx * py), sp = [];
  for (const c of fl.charcos) sp.push({x: c.x, y: c.y, im: CHARCO, h: .06, lift: 0});
  for (const c of fl.chicles) sp.push({x: c.x, y: c.y, im: CHICLE_SUELO, h: .05, lift: 0});
  for (const n of fl.notas) sp.push({x: n.x, y: n.y, im: CUADERNO, h: .34, lift: .22 + Math.sin(tiempo * 3 + n.x) * .05});
  for (const o of fl.objetos) sp.push({x: o.x, y: o.y, im: OBJETOS[o.k].im, h: .16, lift: .12 + Math.sin(tiempo * 3 + o.y) * .04});
  for (const t of PL.DECO) sp.push({x: t.x, y: t.y, im: t.im, h: t.h, lift: 0});
  if (P.f === 0) {
    sp.push({x: J.x, y: J.y, im: marco(PERSONAJES.fregona, J), h: .95, lift: 0}, {x: B.x, y: B.y, im: PERSONAJES.silencio[0][0], h: 1.0, lift: 0},
      {x: Ck.x, y: Ck.y, im: marco(PERSONAJES.cazuela, Ck), h: .98, lift: 0}, {x: Bl.x, y: Bl.y, im: BALON[(Bl.ph | 0) % 4], h: .32, lift: Math.abs(Math.sin(Bl.ph * .6)) * .35});
  } else {
    sp.push({x: K.x, y: K.y, im: marco(PERSONAJES.tizon, K), h: .6, lift: 0}, {x: Pj.x, y: Pj.y, im: marco(PERSONAJES.ojo, Pj), h: .72, lift: 0}, {x: Pz.x, y: Pz.y, im: marco(PERSONAJES.pizarrin, Pz), h: .95, lift: 0});
  }
  if (D.f === P.f) sp.push({x: D.x, y: D.y, im: D.aturdido > 0 ? PERSONAJES.director[0][0] : marco(PERSONAJES.director, D), h: 1.12, lift: 0, dir: 1});
  for (const s of sp) s.d = (s.x - P.x) ** 2 + (s.y - P.y) ** 2; sp.sort((a, b) => b.d - a.d);
  for (const s of sp) {
    const ox = s.x - P.x, oy = s.y - P.y, tx = inv2 * (dy * ox - dx * oy), ty = inv2 * (-py * ox + px * oy); if (ty < .15) continue;
    const sc = H / ty, sh = sc * s.h, sw = sh * s.im.width / s.im.height, cx = W / 2 * (1 + tx / ty), bot = H2 + sc / 2 - sc * s.lift, top = bot - sh, l = cx - sw / 2;
    ctx.filter = 'brightness(' + (niebla(ty) * luz).toFixed(2) + ')';
    for (let x = Math.max(0, l | 0); x < Math.min(W, l + sw); x++) if (zb[x] > ty) { const t = ((x - l) / sw * s.im.width) | 0; ctx.drawImage(s.im, t, 0, 1, s.im.height, x, top, 1, sh); }
    if (s.dir && D.aturdido > 0) { ctx.filter = 'none'; ctx.fillStyle = '#ffd34d'; for (let a = 0; a < 3; a++) { const an = tiempo * 4 + a * 2.1; ctx.fillRect(cx + Math.cos(an) * sw * .4, top - 4 + Math.sin(an) * 3, 2, 2); } }
  }
  ctx.filter = 'none';
  const g = ctx.createRadialGradient(W / 2, H2, H * .35, W / 2, H2, W * .62); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (flash > 0) { ctx.fillStyle = 'rgba(255,250,220,' + flash.toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
  if (D.on && D.f === P.f) { const d = Math.hypot(D.x - P.x, D.y - P.y); if (d < 6) { ctx.fillStyle = 'rgba(120,0,0,' + ((1 - d / 6) * .35).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); } }
  if (fundido > 0) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, fundido).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
}

/* ---------- mapas ---------- */
const COLS = ['#7d8f82', '#9b7b55', '#7a2624', '#cfcdc2', '#2f3f6a', '#c4965c', '#3f7a3a', '#8fb6c4', '#5a3f78', '#6a6d74', '#7a766c', '#6e1820', '#c9a98a', '#a84a3e', '#d8d6ce', '#d9dcdc', '#6d6a62', '#8aa07a', '#2a262e', '#6e5236', '#7a6a50'];
function pintarMapa(f, ox, oy, s, cx0, cy0, cw, ch, rotulos) {
  const X = x => ox + (x - cx0) * s, Y = y => oy + (y - cy0) * s, fl = FL[f], PL = PLANTAS[f];
  for (let y = Math.max(0, cy0 | 0); y < Math.min(R, cy0 + ch); y++) for (let x = Math.max(0, cx0 | 0); x < Math.min(C, cx0 + cw); x++) {
    const i = y * C + x, c = fl.G[i];
    hx.fillStyle = c === 0 || c === 8 ? COLS[PL.REG[i]] : c === 4 ? '#c8873e' : c === 5 ? '#9aa0a8' : c === 6 ? '#e2402f' : c === 3 ? '#bff09a' : c === 2 ? '#ff5a3c' : c === 7 ? '#5d8fb8' : c === 9 ? '#4f4c46' : c === 10 ? '#ffd34d' : '#141a17';
    hx.fillRect(X(x), Y(y), s + .5, s + .5);
  }
  if (rotulos) {
    hx.font = Math.max(10, s * .8) + 'px "Patrick Hand",sans-serif'; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineWidth = 3; hx.strokeStyle = '#000c'; hx.fillStyle = '#fff';
    const t = (s2, x, y) => { hx.strokeText(s2, x, y); hx.fillText(s2, x, y); };
    for (const r of PL.ROOMS) if (r.x0 !== undefined) t(r.n, X((r.x0 + r.x1 + 1) / 2), Y((r.y0 + r.y1 + 1) / 2));
    for (const e of ESCALERAS) t(f ? 'Bajar' : 'Subir', X(e.x + (e.x ? -1 : 2)), Y(e.y - .9));
    if (f === 0) { t('SALIDA', X(3), Y(6.2)); t('SALIDA', X(58), Y(34.8)); }
  }
  const punto = (x, y, c, r) => { if (x < cx0 || y < cy0 || x > cx0 + cw || y > cy0 + ch) return; hx.fillStyle = c; hx.beginPath(); hx.arc(X(x), Y(y), r, 0, 7); hx.fill(); };
  for (const n of fl.notas) punto(n.x, n.y, '#ff3b2b', Math.max(2.5, s * .45)); for (const o of fl.objetos) punto(o.x, o.y, '#ffd34d', Math.max(2, s * .3));
  if (f === P.f) { const px = X(P.x), py = Y(P.y), z = Math.max(5, s * .9); hx.fillStyle = '#fff'; hx.strokeStyle = '#000'; hx.lineWidth = 1.5; hx.beginPath(); hx.moveTo(px + Math.cos(P.a) * z, py + Math.sin(P.a) * z); hx.lineTo(px + Math.cos(P.a + 2.4) * z * .6, py + Math.sin(P.a + 2.4) * z * .6); hx.lineTo(px + Math.cos(P.a - 2.4) * z * .6, py + Math.sin(P.a - 2.4) * z * .6); hx.closePath(); hx.stroke(); hx.fill(); }
}
function pintarHud() {
  const w = hc.width, h = hc.height; hx.clearRect(0, 0, w, h); hx.save();
  if (mapa) {
    hx.fillStyle = '#050b08e0'; hx.fillRect(0, 0, w, h);
    const lado = w / h > 1.25, mx = 30 * dpr, top = 70 * dpr, bot = 100 * dpr;
    const s = lado ? Math.min((w - mx * 3) / (2 * C), (h - top - bot) / R) : Math.min((w - mx * 2) / C, (h - top - bot - mx) / (2 * R));
    for (let f = 0; f < 2; f++) {
      const ox = lado ? (w - s * C * 2 - mx) / 2 + f * (s * C + mx) : (w - s * C) / 2, oy = lado ? top + (h - top - bot - s * R) / 2 : top + f * (s * R + mx);
      pintarMapa(f, ox, oy, s, 0, 0, C, R, true);
      hx.font = 'bold ' + 16 * dpr + 'px "Special Elite",serif'; hx.textAlign = 'left'; hx.textBaseline = 'bottom'; hx.fillStyle = f === P.f ? '#fff' : '#a9b8ac'; hx.fillText(PLANTAS[f].nombre + (f === P.f ? ' · estás aquí' : ''), ox, oy - 6 * dpr);
    }
  } else {
    const s = 9 * dpr, n = 15, ox = w - n * s - 18 * dpr, oy = 66 * dpr;
    hx.fillStyle = '#000b'; hx.fillRect(ox - 4, oy - 4, n * s + 8, n * s + 8); hx.beginPath(); hx.rect(ox, oy, n * s, n * s); hx.clip();
    pintarMapa(P.f, ox, oy, s, P.x - n / 2, P.y - n / 2, n + 1, n + 1, false);
  }
  hx.restore();
}

let ultimo = 0;
function bucle(t) {
  const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
  if (st === 'play') { actualizar(dt); if (st === 'play') { dibujar(); pintarHud(); } }
  if (st === 'quiz' && quiz && quiz.i < quiz.n) { quiz.t -= dt; $('qt').style.width = Math.max(0, quiz.t / quiz.t0 * 100) + '%'; if (quiz.t <= 0) responder(null); }
  requestAnimationFrame(bucle);
}

/* ---------- controles ---------- */
const JUEGO = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'Tab'];
addEventListener('keydown', e => {
  if (st === 'intro') { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); $('introSig').click(); } else if (e.code === 'Escape') $('introSaltar').click(); return; }
  if (st === 'quiz' || st === 'menu') return;
  if (e.code === 'KeyF') { fsCambiar(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (st === 'play') pausa(); else if (st === 'pause' && e.code === 'KeyP') seguir(); return; }
  if (st !== 'play') return; if (JUEGO.includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM' || e.code === 'Tab') mapa = !mapa; else if (e.code === 'Space' && !e.repeat) interactuar(); else if (/^Digit[123]$/.test(e.code)) usar(+e.code[5] - 1);
  teclas[e.code] = true;
});
addEventListener('keyup', e => { teclas[e.code] = false; });
addEventListener('blur', () => { teclas = {}; pausa(); });
cv.addEventListener('click', () => { if ((st === 'play' || st === 'captura') && !document.pointerLockElement) { clicCaptura = true; bloquear(); } });
// Volumen: en Opciones, en la pausa y con las teclas − y + durante la partida.
function ponerVolumen(v, m) {
  if (v != null) opt.vol = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
  if (m != null) opt.mus = Math.round(Math.max(0, Math.min(1, m)) * 20) / 20;
  guardarOpt(); Sonido.volumen(opt.vol, opt.mus);
  for (const [a, b] of [['oVol', 'pVol'], ['oMus', 'pMus']]) { $(a).value = a === 'oVol' ? opt.vol : opt.mus; $(b).value = $(a).value; }
}
$('pVol').oninput = e => { ponerVolumen(+e.target.value, null); Sonido.sfx('clic'); };
$('pMus').oninput = e => ponerVolumen(null, +e.target.value);
addEventListener('keydown', e => {
  if (st !== 'play' && st !== 'pause') return;
  const k = e.code === 'Minus' || e.code === 'NumpadSubtract' ? -1 : e.code === 'Equal' || e.code === 'NumpadAdd' ? 1 : 0;
  if (!k) return; e.preventDefault(); ponerVolumen(opt.vol + k * .1, null); Sonido.sfx('clic'); if (st === 'play') decir('Volumen ' + Math.round(opt.vol * 100) + ' %', 1.2);
});
addEventListener('mousemove', e => { if (st === 'play' && document.pointerLockElement === cv) P.a += e.movementX * .0026 * opt.sens; });
let arrastre = null;
cv.addEventListener('pointerdown', e => { if (document.pointerLockElement !== cv) arrastre = e.clientX; });
addEventListener('pointermove', e => { if (arrastre !== null && st === 'play') { P.a += (e.clientX - arrastre) * .008 * opt.sens; arrastre = e.clientX; } });
addEventListener('pointerup', () => { arrastre = null; });
for (const b of document.querySelectorAll('.pad button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); teclas[k] = true; if (k === 'Space') interactuar(); b.setPointerCapture(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { teclas[k] = false; });
}
if (location.hash === '#prueba') window.__prueba = {estado: () => ({P, D, st, col, errores, quiz, FL}), ir: (x, y, f, a) => { P.x = x; P.y = y; if (f != null) P.f = f; if (a != null) P.a = a; }, despertar: () => { D.on = true; }, quiz: () => quiz};
reiniciar(); panel('pMain'); requestAnimationFrame(bucle);
}
