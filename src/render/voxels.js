// Os cubinhos: o Vox do jogo de hoje (fazenda-joli-pig, src/jogo/003-voxels.js). build() só gera as faces à mostra e
// escurece os cantos (oclusão de ambiente).
import * as THREE from 'three';
import { luzComoR128 } from './luz-r128.js';

// o jogo foi pintado com a luz da r128: ela tem de valer antes do primeiro material
luzComoR128();

export function hash(x, y, z){
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const FACES = [
  { n:[1,0,0],  u:[0,1,0], v:[0,0,1] },
  { n:[-1,0,0], u:[0,0,1], v:[0,1,0] },
  { n:[0,1,0],  u:[0,0,1], v:[1,0,0] },
  { n:[0,-1,0], u:[1,0,0], v:[0,0,1] },
  { n:[0,0,1],  u:[1,0,0], v:[0,1,0] },
  { n:[0,0,-1], u:[0,1,0], v:[1,0,0] },
];
const AO = [0.56, 0.71, 0.86, 1];
export const AO_SUAVE = [0.88, 0.93, 0.97, 1];
const CANTOS = [[-1,-1],[1,-1],[1,1],[-1,1]];
// de cada canto de cada face, qual dos dois lados do cubinho em x, y e z (o lugar em LADOS), e a normal dele
const LADOS = new Float32Array(6), QUINAS = new Uint8Array(72), NORMAIS = new Float32Array(72);
FACES.forEach((f, i) => CANTOS.forEach(([su, sv], q) => f.n.forEach((n, e) => {
  const k = i * 12 + q * 3 + e;
  QUINAS[k] = e * 2 + (n + su * f.u[e] + sv * f.v[e] > 0 ? 1 : 0); NORMAIS[k] = n;
})));

// A chave de um cubinho é a da v1, (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512): dez bits por eixo. Na faixa (inteiro,
// de -511 a 510, com folga para os vizinhos), ela guarda a posição sem confundir dois lugares. 0 é o cubinho tirado, e SOLTO
// o que não tem chave (a coordenada quebrada, como num tufo de cabelo)
const SOLTO = -1;
const naFaixa = (x, y, z) => (x | 0) === x && (y | 0) === y && (z | 0) === z && x > -512 && x < 511 && y > -512 && y < 511 && z > -512 && z < 511;

// Os cubinhos de um desenho. Na v1 eles moram num Map (chave -> { x, y, z, c }), e quase todo desenho só põe e pergunta: abrir
// o jogo põe milhões deles. Então aqui eles ficam em listas de números, na ordem em que entraram (a chave em K, a cor em C),
// com uma tabela de espalhamento (T) para achar. O desenho que mexe no `m` direto, ou põe um cubinho fora da faixa, vira o Map
// da v1 na hora (get m) e segue nele.
export class Vox {
  constructor(){ this.mapa = null; this.n = 0; this.K = new Int32Array(128); this.C = new Int32Array(128); this.T = new Int32Array(256); this.giro = 24; }
  get m(){
    if (!this.mapa){
      const { K, C, n } = this, m = this.mapa = new Map();
      this.K = this.C = this.T = null;
      for (let i = 0; i < n; i++) if (K[i]) m.set(K[i], { x: (K[i] >> 20) - 512, y: (K[i] >> 10 & 1023) - 512, z: (K[i] & 1023) - 512, c: C[i] });
    }
    return this.mapa;
  }
  k(x, y, z){ return (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512); }
  // o lugar da chave na tabela: onde ela está, ou o vazio em que ela entraria
  lugar(k){
    const { K, T } = this, fim = T.length - 1;
    let h = Math.imul(k, 0x9e3779b1) >>> this.giro;
    while (T[h] && K[T[h] - 1] !== k) h = h + 1 & fim;
    return h;
  }
  crescer(){
    const { K, C, n } = this;
    this.K = new Int32Array(n * 4); this.K.set(K); this.C = new Int32Array(n * 4); this.C.set(C);
    this.T = new Int32Array(n * 8); this.giro -= 2;
    for (let i = 0; i < n; i++) if (K[i]) this.T[this.lugar(K[i])] = i + 1;
  }
  set(x, y, z, c){
    if (this.mapa || !naFaixa(x, y, z) || (c != null && (c | 0) !== c)) return this.noMapa(x, y, z, c);
    if (this.n === this.K.length) this.crescer();
    const k = this.k(x, y, z), h = this.lugar(k), i = this.T[h] - 1;
    if (i >= 0){ if (c == null) this.K[i] = 0; else this.C[i] = c; }
    else if (c != null){ this.K[this.n] = k; this.C[this.n] = c; this.T[h] = ++this.n; }
    return this;
  }
  noMapa(x, y, z, c){
    const m = this.m, k = this.k(x, y, z), e = m.get(k);
    if (c == null) m.delete(k); else if (e) e.c = c; else m.set(k, { x, y, z, c });
    return this;
  }
  has(x, y, z){ return this.mapa ? this.mapa.has(this.k(x, y, z)) : naFaixa(x, y, z) && this.T[this.lugar(this.k(x, y, z))] > 0; }
  box(x0, y0, z0, x1, y1, z1, c){
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
          this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
    return this;
  }
  ell(cx, cy, cz, rx, ry, rz, c, cond){
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++){
          const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1 && (!cond || cond(x, y, z))) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
        }
    return this;
  }
  // pinta o cubinho mais à frente (+z) na coluna (x, y)
  frente(x, y, c){ for (let z = 60; z >= -60; z--) if (this.has(x, y, z)){ this.set(x, y, z, c); return this; } return this; }
  build(s, opt){
    if (!this.mapa) return malhar(this.n, this.K, this.C, s, opt, [-512, -512, -512], null, this);
    // o Map volta para as listas, contando do canto do desenho; o cubinho que não cabe nelas vai solto
    const l = [...this.mapa.values()], n = l.length, K = new Int32Array(n), C = new Int32Array(n), soltos = [], canto = [Infinity, Infinity, Infinity];
    for (const e of l) if (Number.isInteger(e.x) && Number.isInteger(e.y) && Number.isInteger(e.z)){ canto[0] = Math.min(canto[0], e.x - 1); canto[1] = Math.min(canto[1], e.y - 1); canto[2] = Math.min(canto[2], e.z - 1); }
    const junto = l.every(e => !(e.x - canto[0] > 1022 || e.y - canto[1] > 1022 || e.z - canto[2] > 1022));
    l.forEach((e, i) => {
      C[i] = e.c;
      const x = e.x - canto[0], y = e.y - canto[1], z = e.z - canto[2];
      if (junto && Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z)) K[i] = x << 20 | y << 10 | z;
      else { K[i] = SOLTO; soltos.push(e); }
    });
    return malhar(n, K, C, s, opt, canto, soltos, this);
  }
}

// o que o malhar usa enquanto monta um desenho, o mesmo de um para o outro: a caixa de ocupação (1 onde tem cubinho, com uma
// folga em volta; cada desenho apaga o que marcou), onde cada cubinho fica nela e as faces dele à mostra
const GRADE_MAX = 1 << 23;
let GRADE = new Uint8Array(1 << 18), CELAS = new Int32Array(1 << 14), ABERTAS = new Uint8Array(1 << 14);
const VIZINHOS = new Uint8Array(27), passosDe = (px, py) => Int32Array.from(FACES.flatMap(f => [f.n, f.u, f.v].map(([a, b, d]) => a * px + b * py + d))), PASSOS_SOLTO = passosDe(9, 3);

// (à parte, e não dentro do malhar: uma função que pega as variáveis do laço deixa ele bem mais lento)
const abertasDoSolto = ({ x, y, z }, vox) => FACES.reduce((m, f, j) => vox.has(x + f.n[0], y + f.n[1], z + f.n[2]) ? m : m | 1 << j, 0);
const todosSoltos = (K, [x, y, z], soltos, q = 0) => Array.from(K.filter(k => k), k => k === SOLTO ? soltos[q++] : { x: (k >> 20) + x, y: (k >> 10 & 1023) + y, z: (k & 1023) + z });

/**
 * Os n cubinhos numa geometria, na ordem da lista: só as faces à mostra, com os cantos escurecidos. K tem a chave de cada um
 * (dez bits por eixo, contando do `canto`; 0 é um lugar vago) e C a cor. O build do Vox passa por aqui, e o chão (terreno.js)
 * chama direto.
 *
 * É a conta do build da v1 feita depressa, porque abrir o jogo monta centenas de desenhos: a ocupação numa caixa de bytes, em
 * vez de uma pergunta ao Map por vizinho, e as faces contadas antes, para escrever direto nas listas do tamanho certo. ⚠️ O
 * resultado tem de continuar igual ao dela, bit por bit (tests/unit/voxels.test.js).
 *
 * Os `soltos` (os cubinhos de chave SOLTO, na ordem) têm coordenada quebrada e não cabem na caixa: só encostam uns nos outros,
 * e a vizinhança de cada um vem do `vox`.
 */
export function malhar(n, K, C, s, opt = {}, canto = [-512, -512, -512], soltos = null, vox = null){
  const jitter = opt.jitter == null ? 0.045 : opt.jitter, ao = opt.ao || AO, so = opt.so, semFundo = opt.semFundo ? ~8 : ~0, [bx, by, bz] = canto;
  let a0 = 1024, b0 = 1024, d0 = 1024, a1 = -1, b1 = -1, d1 = -1;
  for (let i = 0; i < n; i++){
    const k = K[i];
    if (k <= 0) continue;
    const a = k >> 20, b = k >> 10 & 1023, d = k & 1023;
    if (a < a0) a0 = a; if (a > a1) a1 = a;
    if (b < b0) b0 = b; if (b > b1) b1 = b;
    if (d < d0) d0 = d; if (d > d1) d1 = d;
  }
  let o = opt.origin;
  if (!o){
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, z0 = Infinity, z1 = -Infinity;
    if (a1 >= 0){ x0 = a0 + bx; x1 = a1 + bx; y0 = b0 + by; z0 = d0 + bz; z1 = d1 + bz; }
    for (const e of soltos || []){ x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y); z0 = Math.min(z0, e.z); z1 = Math.max(z1, e.z); }
    o = [(x0 + x1 + 1) / 2, y0, (z0 + z1 + 1) / 2];
  }
  // o passo de um ladrilho da caixa em y e em x (em z é 1)
  const py = d1 - d0 + 3, px = py * (b1 - b0 + 3), tam = a1 < 0 ? 0 : px * (a1 - a0 + 3);
  // cubinhos espalhados demais para a caixa: vão todos soltos
  if (tam > GRADE_MAX) return malhar(n, K.map(k => k && SOLTO), C, s, opt, canto, todosSoltos(K, canto, soltos), vox);
  if (GRADE.length < tam) GRADE = new Uint8Array(tam);
  if (CELAS.length < n){ CELAS = new Int32Array(n * 2); ABERTAS = new Uint8Array(n * 2); }
  const G = GRADE, celas = CELAS, abertas = ABERTAS;
  for (let i = 0; i < n; i++){ const k = K[i]; if (k > 0) G[celas[i] = ((k >> 20) - a0 + 1) * px + ((k >> 10 & 1023) - b0 + 1) * py + (k & 1023) - d0 + 1] = 1; }
  // as faces à mostra de cada cubinho, uma por bit, na ordem de FACES. opt.so: monta só os cubinhos dessas cores (o brilho
  // das janelas e lâmpadas), com a mesma origem do modelo inteiro
  let faces = 0;
  for (let i = 0, q = 0; i < n; i++){
    let m = 0;
    if (K[i] > 0){ const k = celas[i]; m = (G[k + px] | G[k - px] << 1 | G[k + py] << 2 | G[k - py] << 3 | G[k + 1] << 4 | G[k - 1] << 5) ^ 63; }
    else if (K[i] === SOLTO) m = abertasDoSolto(soltos[q++], vox);
    if (m && so && !so.has(C[i])) m = 0;
    abertas[i] = m &= semFundo;
    for (; m; m &= m - 1) faces++;
  }
  // com 65.536 pontas o índice já é de 32 bits: o 65535 fica de fora do de 16 (arrayNeedsUint32 do three.js)
  const nv = faces * 4, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(faces * 6);
  const passos = passosDe(px, py);
  for (let i = 0, v = 0, w = 0, ii = 0, q = 0; i < n; i++){
    const solto = K[i] === SOLTO ? soltos[q++] : null, m = abertas[i];
    if (!m) continue;
    let x, y, z, k, V = G, P = passos;
    if (solto){
      ({ x, y, z } = solto); k = 13; V = VIZINHOS; P = PASSOS_SOLTO;
      for (let a = -1, j = 0; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) V[j++] = vox.has(x + a, y + b, z + d) ? 1 : 0;
    } else { x = (K[i] >> 20) + bx; y = (K[i] >> 10 & 1023) + by; z = (K[i] & 1023) + bz; k = celas[i]; }
    const c = C[i], r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, j = 1 + (hash(x, y, z) - 0.5) * 2 * jitter;
    // os dois lados do cubinho em cada eixo (na ordem da conta da v1: com a coordenada quebrada, x + 1 arredondaria outro)
    LADOS[0] = (x + 0.5 - 0.5 - o[0]) * s; LADOS[1] = (x + 0.5 + 0.5 - o[0]) * s;
    LADOS[2] = (y + 0.5 - 0.5 - o[1]) * s; LADOS[3] = (y + 0.5 + 0.5 - o[1]) * s;
    LADOS[4] = (z + 0.5 - 0.5 - o[2]) * s; LADOS[5] = (z + 0.5 + 0.5 - o[2]) * s;
    for (let f = 0; f < 6; f++){
      if (!(m >> f & 1)) continue;
      // os oito vizinhos em volta da face, no andar de fora: os dois lados e a ponta de cada canto dizem quanto ele escurece
      const a = k + P[f * 3], du = P[f * 3 + 1], dv = P[f * 3 + 2], u0 = V[a - du], u1 = V[a + du], v0 = V[a - dv], v1 = V[a + dv];
      const a0 = u0 & v0 ? 0 : 3 - u0 - v0 - V[a - du - dv], a1 = u1 & v0 ? 0 : 3 - u1 - v0 - V[a + du - dv];
      const a2 = u1 & v1 ? 0 : 3 - u1 - v1 - V[a + du + dv], a3 = u0 & v1 ? 0 : 3 - u0 - v1 - V[a - du + dv];
      for (let q = 0; q < 4; q++){
        const t = w + q * 3, e = f * 12 + q * 3, l = ao[q === 0 ? a0 : q === 1 ? a1 : q === 2 ? a2 : a3] * j, cr = r * l, cg = g * l, cb = b * l;
        pos[t] = LADOS[QUINAS[e]]; pos[t + 1] = LADOS[QUINAS[e + 1]]; pos[t + 2] = LADOS[QUINAS[e + 2]];
        nor[t] = NORMAIS[e]; nor[t + 1] = NORMAIS[e + 1]; nor[t + 2] = NORMAIS[e + 2];
        col[t] = cr < 1 ? cr : 1; col[t + 1] = cg < 1 ? cg : 1; col[t + 2] = cb < 1 ? cb : 1;
      }
      if (a0 + a2 < a1 + a3){ idx[ii] = v + 1; idx[ii + 1] = v + 2; idx[ii + 2] = v + 3; idx[ii + 3] = v + 1; idx[ii + 4] = v + 3; idx[ii + 5] = v; }
      else { idx[ii] = v; idx[ii + 1] = v + 1; idx[ii + 2] = v + 2; idx[ii + 3] = v; idx[ii + 4] = v + 2; idx[ii + 5] = v + 3; }
      v += 4; w += 12; ii += 6;
    }
  }
  for (let i = 0; i < n; i++) if (K[i] > 0) G[celas[i]] = 0;
  return geometria(pos, nor, col, idx);
}
/** A geometria com as listas prontas, e a caixa e a esfera pelas contas do three.js, que andam ponta por ponta com um Vector3. */
export function geometria(pos, nor, col, idx){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (!pos.length){ g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, longe = 0;
  for (let i = 0; i < pos.length; i += 3){
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  for (let i = 0; i < pos.length; i += 3){
    const dx = cx - pos[i], dy = cy - pos[i + 1], dz = cz - pos[i + 2], d = dx * dx + dy * dy + dz * dz;
    if (d > longe) longe = d;
  }
  g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(longe));
  return g;
}
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

// cada desenho vira geometria uma vez só: a mesma chave devolve a mesma geometria
const GEO = new Map();
export function geo(chave, fazer){
  if (!GEO.has(chave)) GEO.set(chave, fazer());
  return GEO.get(chave);
}
export function malha(g, sombra = true){ const m = new THREE.Mesh(g, MAT); m.castShadow = sombra; m.receiveShadow = true; return m; }
