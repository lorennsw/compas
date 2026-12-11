// Motor de sonido: decodifica los MP3 de sonido-datos.js, sonido posicional (HRTF), ambientes y música por capas.
const Sonido = (() => {
  let ac = null, master, bSfx, bMus, bAmb, listo = false, plantaOyente = 0;
  const buf = {}, loops = {};
  let volGeneral = .5, volMusica = .4;
  const TOPE = .45, TOPE_MUS = .7; // el 100 % del control ya es un volumen moderado

  function iniciar() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor(); comp.connect(master);
    bSfx = ac.createGain(); bSfx.connect(comp);
    bMus = ac.createGain(); bMus.connect(comp);
    bAmb = ac.createGain(); bAmb.connect(comp);
    aplicarVolumen();
    const nombres = Object.keys(SONIDOS_DATOS);
    let pend = nombres.length;
    for (const n of nombres) {
      const bin = atob(SONIDOS_DATOS[n]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      ac.decodeAudioData(u.buffer).then(b => { buf[n] = b; }).catch(() => {}).finally(() => { if (--pend === 0) { listo = true; document.dispatchEvent(new Event('sonido-listo')); } });
    }
  }
  function aplicarVolumen() {
    if (!ac) return;
    master.gain.value = volGeneral * TOPE;
    bMus.gain.value = volMusica * TOPE_MUS;
  }
  function volumen(g, m) { if (g != null) volGeneral = g; if (m != null) volMusica = m; aplicarVolumen(); }

  // Oyente: el mundo 2D (x, y) se mapea a (x, z) del audio.
  function oyente(x, y, a, planta) {
    if (!ac) return; plantaOyente = planta;
    const L = ac.listener, t = ac.currentTime;
    if (L.positionX) {
      L.positionX.setValueAtTime(x, t); L.positionY.setValueAtTime(0, t); L.positionZ.setValueAtTime(y, t);
      L.forwardX.setValueAtTime(Math.cos(a), t); L.forwardY.setValueAtTime(0, t); L.forwardZ.setValueAtTime(Math.sin(a), t);
      L.upX.setValueAtTime(0, t); L.upY.setValueAtTime(1, t); L.upZ.setValueAtTime(0, t);
    } else { L.setPosition(x, 0, y); L.setOrientation(Math.cos(a), 0, Math.sin(a), 0, 1, 0); }
  }

  // Reproduce un efecto. o = {x, y, planta, vol, vel}; sin x/y suena "en la cabeza" (interfaz).
  function sfx(n, o = {}) {
    if (!ac || !buf[n]) return null;
    const s = ac.createBufferSource(); s.buffer = buf[n];
    s.playbackRate.value = o.vel || 1;
    const g = ac.createGain(); g.gain.value = o.vol == null ? 1 : o.vol;
    let nodo = s;
    if (o.planta != null && o.planta !== plantaOyente) {
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; nodo.connect(f); nodo = f; g.gain.value *= .45;
    }
    if (o.x != null) {
      const p = ac.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.4; p.rolloffFactor = 1.3; p.maxDistance = 40;
      if (p.positionX) { p.positionX.value = o.x; p.positionY.value = 0; p.positionZ.value = o.y; } else p.setPosition(o.x, 0, o.y);
      nodo.connect(p); nodo = p;
    }
    nodo.connect(g); g.connect(bSfx); s.start();
    return s;
  }

  // Bucles (ambiente y música) con volumen que se puede fundir.
  function bucle(n, bus, vol = 0) {
    if (!ac || !buf[n]) return;
    if (loops[n]) { loops[n].g.gain.setTargetAtTime(vol, ac.currentTime, .4); return; }
    const s = ac.createBufferSource(); s.buffer = buf[n]; s.loop = true;
    const L = SONIDOS_LOOP[n];
    if (L) { s.loopStart = .1; s.loopEnd = .1 + L; }
    const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, .4);
    s.connect(g); g.connect(bus === 'mus' ? bMus : bAmb); s.start(0, L ? .1 : 0);
    loops[n] = {s, g};
  }
  function nivel(n, vol, bus) {
    if (!ac) return;
    if (!loops[n]) { if (vol > 0) bucle(n, bus, vol); return; }
    loops[n].g.gain.setTargetAtTime(vol, ac.currentTime, .35);
  }
  function silenciarTodo() { for (const n in loops) loops[n].g.gain.setTargetAtTime(0, ac.currentTime, .2); }

  return {iniciar, volumen, oyente, sfx, nivel, silenciarTodo, get listo() { return listo; }, get activo() { return !!ac; }};
})();
