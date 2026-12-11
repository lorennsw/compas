// Mapas de la Escuela Nº 7: planta baja y planta alta (61×41 celdas cada una).
// Celdas: 0 suelo, 1 pared, 2 salida cerrada, 3 salida abierta, 4 puerta, 5 puerta con llave,
// 6 máquina de chuches, 7 fuente, 8 objeto sólido (árbol, planta, telescopio), 9 estantería, 10 escalera.
// Tipos de sala (aspecto y sonido): 0 pasillo, 1 aula, 2 biblioteca, 3 comedor, 4 oficina, 5 gimnasio, 6 patio,
// 7 baños, 8 música, 9 informática, 10 almacén, 11 auditorio, 12 arte, 13 cocina, 14 enfermería,
// 15 laboratorio, 16 azotea, 17 invernadero, 18 proyecciones, 19 sala de profesores, 20 archivo.
const C = 61, R = 41, N = C * R;
const CIELO = new Set([6, 16, 17]);
// Las escaleras están en el mismo sitio en las dos plantas; al chocar con ellas cambias de planta.
const ESCALERAS = [{x: 0, y: 20, ax: 1.5, ay: 20.5, a: 0}, {x: 60, y: 16, ax: 58.5, ay: 16.5, a: Math.PI}];

function crearPlanta(nombre, construir) {
  const P = {nombre, G: new Uint8Array(N).fill(1), RM: new Int16Array(N), ROOMS: [{n: 'Pasillo', r: 0}], props: {}, notas: [], objetos: []};
  const carve = (x0, y0, x1, y1, n, r) => {
    let id = 0;
    if (n) { id = P.ROOMS.length; P.ROOMS.push({n, r, x0, y0, x1, y1}); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { P.G[y * C + x] = 0; P.RM[y * C + x] = id; }
  };
  const set = (x, y, v) => { P.G[y * C + x] = v; };
  const prop = (x, y, im) => { P.G[y * C + x] = 8; P.props[y * C + x] = im; };
  construir(carve, set, prop, P);
  for (const e of ESCALERAS) set(e.x, e.y, 10);
  P.HALLS = []; for (let i = 0; i < N; i++) if (P.G[i] === 0 && P.RM[i] === 0) P.HALLS.push(i);
  P.sala = i => P.ROOMS[P.RM[i]];
  return P;
}

const PLANTAS = [
  crearPlanta('Planta baja', (carve, set, prop, P) => {
    carve(1, 7, 59, 8); carve(1, 9, 2, 33); carve(1, 32, 59, 33);
    carve(16, 10, 42, 11); carve(16, 27, 42, 28); carve(16, 12, 17, 26); carve(41, 12, 42, 26);
    carve(16, 9, 17, 9); carve(28, 9, 30, 9); carve(41, 9, 42, 9); carve(16, 29, 17, 31); carve(41, 29, 42, 31);
    carve(43, 16, 59, 17); carve(28, 12, 30, 12); carve(28, 26, 30, 26); carve(18, 18, 18, 20); carve(40, 18, 40, 20);
    carve(1, 1, 9, 5, 'Aula 1', 1); carve(11, 1, 19, 5, 'Aula 2', 1); carve(21, 1, 33, 5, 'Biblioteca', 2); carve(35, 1, 43, 5, 'Música', 8); carve(45, 1, 52, 5, 'Arte', 12); carve(54, 1, 59, 5, 'Baños', 7);
    carve(4, 10, 14, 17, 'Comedor', 3); carve(4, 19, 14, 23, 'Cocina', 13); carve(4, 25, 14, 30, 'Aula 3', 1);
    carve(19, 13, 39, 25, 'Patio', 6);
    carve(44, 10, 51, 14, 'Dirección', 4); carve(53, 10, 59, 14, 'Secretaría', 4); carve(44, 19, 50, 23, 'Enfermería', 14); carve(52, 19, 59, 23, 'Informática', 9); carve(44, 25, 59, 30, 'Almacén', 10);
    carve(1, 35, 9, 39, 'Aula 4', 1); carve(11, 35, 26, 39, 'Auditorio', 11); carve(28, 35, 43, 39, 'Gimnasio', 5); carve(45, 35, 51, 39, 'Aula 5', 1); carve(53, 35, 59, 39, 'Conserjería', 4);
    for (const [x, y] of [[5,6],[15,6],[24,6],[30,6],[39,6],[48,6],[56,6],[3,13],[15,14],[9,18],[3,27],[15,27],[52,12],[47,15],[56,15],[47,18],[55,18],[43,27],[57,31],[5,34],[15,34],[22,34],[48,34],[56,34]]) set(x, y, 4);
    set(35, 34, 5); for (const [x, y] of [[10,6],[44,6],[27,31],[10,34]]) set(x, y, 6); set(0, 7, 2); set(60, 33, 2);
    for (let y = 18; y <= 20; y++) for (let x = 28; x <= 30; x++) set(x, y, 7);
    for (const [x, y] of [[22,15],[36,15],[22,23],[36,23],[25,19],[33,19]]) prop(x, y, 'arbol');
    for (let y = 25; y <= 28; y++) { set(46, y, 9); set(52, y, 9); } for (let y = 27; y <= 30; y++) { set(49, y, 9); set(55, y, 9); }
    P.notas = [[40,3],[6,21],[24,24],[57,21],[58,26],[40,37],[13,38]];
    P.objetos = [[17,4,'goma'],[45,22,'goma'],[12,12,'barrita'],[47,3,'barrita'],[55,37,'barrita'],[6,28,'chicle'],[49,37,'chicle'],[45,30,'chicle'],[58,13,'llave'],[3,3,'zapatillas']];
  }),
  crearPlanta('Planta alta', (carve, set, prop, P) => {
    carve(1, 3, 59, 4); carve(1, 36, 59, 37); carve(1, 5, 2, 35); carve(58, 5, 59, 35); carve(3, 16, 57, 17); carve(29, 5, 31, 35);
    carve(4, 6, 14, 14, 'Laboratorio', 15); carve(16, 6, 27, 14, 'Aula 6', 1); carve(33, 6, 44, 14, 'Sala de profesores', 19); carve(46, 6, 56, 14, 'Aula 7', 1);
    carve(4, 19, 14, 26, 'Archivo', 20); carve(16, 19, 27, 26, 'Aula 8', 1); carve(4, 28, 27, 34, 'Azotea', 16);
    carve(33, 19, 44, 26, 'Proyecciones', 18); carve(46, 19, 56, 26, 'Aula 9', 1); carve(33, 28, 56, 34, 'Invernadero', 17);
    for (const [x, y] of [[9,5],[9,15],[21,5],[28,10],[38,15],[32,10],[51,5],[57,10],[3,22],[9,18],[21,18],[28,23],[15,35],[28,31],[38,18],[32,23],[51,18],[57,23],[44,35],[57,31]]) set(x, y, 4);
    for (const [x, y] of [[20,2],[40,2],[30,38]]) set(x, y, 6);
    for (let y = 19; y <= 24; y++) { set(6, y, 9); set(12, y, 9); set(9, y + 2, 9); }
    prop(12, 31, 'telescopio'); prop(20, 30, 'maceta'); prop(24, 33, 'maceta');
    for (const [x, y, k] of [[36,30,'helecho'],[40,32,'cactus'],[44,30,'helecho'],[48,32,'cactus'],[52,30,'helecho'],[38,33,'cactus'],[50,29,'cactus']]) prop(x, y, k);
    P.notas = [[6, 8], [13, 25], [7, 33]];
    P.objetos = [[42,12,'goma'],[54,8,'barrita'],[54,24,'chicle'],[18,24,'zapatillas'],[35,32,'barrita']];
  })
];
const TOTAL = PLANTAS.reduce((s, p) => s + p.notas.length, 0);
