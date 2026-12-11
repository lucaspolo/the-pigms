// A grade do lote: as paredes nas arestas dos ladrilhos, os pisos, os móveis com o giro, o que cabe onde, por onde se anda
// e o que é dentro de casa. Puro, com testes (tests/unit/lote.test.js).
//
// Uma aresta horizontal fica na linha z, entre o ladrilho (x, z - 1) e o (x, z), e vai de x a x + 1: a chave é "hX,Z". Uma
// vertical fica na linha x, entre (x - 1, z) e (x, z), e vai de z a z + 1: "vX,Z". Em S.paredes cada aresta construída
// guarda { t: 'parede' | 'porta' | 'janela' }. A porta deixa passar; a parede e a janela, não.
import { LOTE, CATALOGO, OBRA, PISOS } from './dados.js';

export const W = LOTE.w, H = LOTE.h, HT = LOTE.h + LOTE.calcada;
export const chaveH = (x, z) => 'h' + x + ',' + z;
export const chaveV = (x, z) => 'v' + x + ',' + z;
export const tileKey = (x, z) => x + ',' + z;
export const noLote = (x, z) => x >= 0 && x < W && z >= 0 && z < H;
/** onde se anda: o lote e a calçada */
export const naArea = (x, z) => x >= 0 && x < W && z >= 0 && z < HT;

/** A aresta entre dois ladrilhos vizinhos (de lado), ou null. */
export function arestaEntre(ax, az, bx, bz){
  if (az === bz && bx === ax + 1) return chaveV(ax + 1, az);
  if (az === bz && bx === ax - 1) return chaveV(ax, az);
  if (ax === bx && bz === az + 1) return chaveH(ax, az + 1);
  if (ax === bx && bz === az - 1) return chaveH(ax, az);
  return null;
}
/** Os dois pontos (cantos da grade) das pontas de uma aresta. */
export function pontasDa(k){
  const [x, z] = k.slice(1).split(',').map(Number);
  return k[0] === 'h' ? [[x, z], [x + 1, z]] : [[x, z], [x, z + 1]];
}
/** A aresta existe dentro do lote (as da beirada também). */
export function arestaValida(k){
  const [x, z] = k.slice(1).split(',').map(Number);
  return k[0] === 'h' ? x >= 0 && x < W && z >= 0 && z <= H : x >= 0 && x <= W && z >= 0 && z < H;
}
/** As arestas de uma linha reta entre dois cantos da grade (só na horizontal ou na vertical; senão, a linha do eixo mais
 * comprido, a partir do primeiro ponto). */
export function linhaDeParede(x0, z0, x1, z1){
  const r = [];
  if (Math.abs(x1 - x0) >= Math.abs(z1 - z0)){ for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) r.push(chaveH(x, z0)); }
  else for (let z = Math.min(z0, z1); z < Math.max(z0, z1); z++) r.push(chaveV(x0, z));
  return r.filter(arestaValida);
}
/** As arestas da volta de um retângulo entre dois cantos da grade (a ferramenta Cômodo). */
export function comodo(x0, z0, x1, z1){
  const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
  if (a === b || c === d) return linhaDeParede(x0, z0, x1, z1);
  return [...linhaDeParede(a, c, b, c), ...linhaDeParede(a, d, b, d), ...linhaDeParede(a, c, a, d), ...linhaDeParede(b, c, b, d)];
}

/** Os ladrilhos de um retângulo entre dois ladrilhos (o piso), dentro do lote. */
export function retangulo(x0, z0, x1, z1){
  const r = [];
  for (let x = Math.max(0, Math.min(x0, x1)); x <= Math.min(W - 1, Math.max(x0, x1)); x++)
    for (let z = Math.max(0, Math.min(z0, z1)); z <= Math.min(H - 1, Math.max(z0, z1)); z++) r.push([x, z]);
  return r;
}

// ---- os móveis e o giro -----------------------------------------------------------------------------------------
// O giro é o do three.js (rotation.y = rot · 90°): a frente do desenho (+z) vira +x com rot 1, -z com 2 e -x com 3.
/** largura e profundidade já giradas */
export const dims = (M, rot) => rot % 2 ? [M.d, M.w] : [M.w, M.d];
const girar = (x, z, rot) => {
  const t = rot * Math.PI / 2, c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t));
  return [x * c + z * s, -x * s + z * c];
};
/** O ponto do desenho sem giro (lx, lz, em ladrilhos a partir do canto) no mundo. */
export function paraMundo(o, lx, lz){
  const M = CATALOGO[o.tipo], [w, d] = dims(M, o.rot), [rx, rz] = girar(lx - M.w / 2, lz - M.d / 2, o.rot);
  return [o.x + w / 2 + rx, o.z + d / 2 + rz];
}
/** O ladrilho do desenho sem giro (i, j) no mundo. */
export function ladrilhoNoMundo(o, i, j){ const [x, z] = paraMundo(o, i + 0.5, j + 0.5); return [Math.floor(x), Math.floor(z)]; }
/** Uma direção do desenho (frente, tras, esq, dir) no mundo, como ângulo do porquinho (o focinho olha para +z com 0). */
export function anguloNoMundo(o, olha){
  const [lx, lz] = { frente: [0, 1], tras: [0, -1], esq: [-1, 0], dir: [1, 0] }[olha] || [0, 1];
  const [x, z] = girar(lx, lz, o.rot);
  return Math.atan2(x, z);
}
/** O centro do móvel no mundo. */
export function centro(o){ const [w, d] = dims(CATALOGO[o.tipo], o.rot); return [o.x + w / 2, o.z + d / 2]; }
/** Os ladrilhos que o móvel ocupa. */
export function pegada(tipo, x, z, rot){
  const [w, d] = dims(CATALOGO[tipo], rot), r = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) r.push([x + i, z + j]);
  return r;
}
/** As vagas do móvel no mundo: o ponto, os ladrilhos de acesso (os que estão na área), o ângulo, o modo e o ponto do encosto. */
export function vagasNoMundo(o){
  const M = CATALOGO[o.tipo];
  return M.vagas.map((V, i) => ({
    i, modo: V.modo, altura: V.altura, p: paraMundo(o, V.p[0], V.p[1]), ang: anguloNoMundo(o, V.olha),
    encosto: V.encosto == null ? null : V.olha === 'esq' || V.olha === 'dir' ? paraMundo(o, V.encosto, V.p[1]) : paraMundo(o, V.p[0], V.encosto),
    acesso: V.acesso.map(([a, b]) => ladrilhoNoMundo(o, a, b)).filter(([x, z]) => naArea(x, z)),
  }));
}

// ---- a grade de agora ------------------------------------------------------------------------------------------------
/** O que ocupa cada ladrilho e por onde se anda, montado do save. Refaça (new Mapa(S)) a cada mudança na casa. */
export class Mapa {
  constructor(S){
    this.S = S;
    this.dono = new Int32Array(W * HT).fill(-1);
    for (const o of S.objetos){
      if (CATALOGO[o.tipo].passavel) continue;
      for (const [x, z] of pegada(o.tipo, o.x, o.z, o.rot)) if (naArea(x, z)) this.dono[x + z * W] = o.id;
    }
  }
  ocupante(x, z){ return naArea(x, z) ? this.dono[x + z * W] : -1; }
  livre(x, z){ return naArea(x, z) && this.dono[x + z * W] < 0; }
  parede(k){ return this.S.paredes[k]; }
  /** a aresta não deixa passar (parede ou janela) */
  fecha(k){ const p = this.S.paredes[k]; return !!p && p.t !== 'porta'; }
  /** dá para dar um passo de lado de a para b (vizinhos) */
  passa(ax, az, bx, bz){ return naArea(bx, bz) && !this.fecha(arestaEntre(ax, az, bx, bz)); }
  /** dá para dar o passo de a para b, também na diagonal, sem cortar canto de parede nem de móvel */
  podeIr(ax, az, bx, bz, livre = (x, z) => this.livre(x, z)){
    if (!livre(bx, bz)) return false;
    const dx = bx - ax, dz = bz - az;
    if (!dx || !dz) return this.passa(ax, az, bx, bz);
    return livre(ax + dx, az) && livre(ax, az + dz) && this.passa(ax, az, ax + dx, az) && this.passa(ax + dx, az, bx, bz) && this.passa(ax, az, ax, az + dz) && this.passa(ax, az + dz, bx, bz);
  }
  /** O ladrilho livre mais perto de (x, z), andando (a quem ficou dentro de um móvel novo ou de uma parede fechada). */
  livreMaisPerto(x, z){
    x = Math.max(0, Math.min(W - 1, Math.floor(x))); z = Math.max(0, Math.min(HT - 1, Math.floor(z)));
    if (this.livre(x, z)) return [x, z];
    const visto = new Set([tileKey(x, z)]), fila = [[x, z]];
    while (fila.length){
      const [a, b] = fila.shift();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
        const nx = a + dx, nz = b + dz, k = tileKey(nx, nz);
        if (!naArea(nx, nz) || visto.has(k)) continue;
        visto.add(k);
        if (this.livre(nx, nz)) return [nx, nz];
        fila.push([nx, nz]);
      }
    }
    return [0, HT - 1];
  }
}

/** Os ladrilhos de dentro de casa: os que não se alcançam de fora sem atravessar parede, porta ou janela. Devolve um
 * Uint8Array de W × H (1 = dentro). */
export function dentroDeCasa(S){
  // a busca começa fora do lote, numa volta de um ladrilho em torno dele (sem paredes)
  const L = W + 2, A = H + 2, fora = new Uint8Array(L * A), fila = [[-1, -1]];
  const idx = (x, z) => (x + 1) + (z + 1) * L;
  fora[idx(-1, -1)] = 1;
  while (fila.length){
    const [x, z] = fila.pop();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
      const nx = x + dx, nz = z + dz;
      if (nx < -1 || nx > W || nz < -1 || nz > H || fora[idx(nx, nz)]) continue;
      if (S.paredes[arestaEntre(x, z, nx, nz)]) continue;
      fora[idx(nx, nz)] = 1; fila.push([nx, nz]);
    }
  }
  const r = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) for (let z = 0; z < H; z++) r[x + z * W] = fora[idx(x, z)] ? 0 : 1;
  return r;
}

/** Pode pôr o móvel ali? { ok, motivo }. ignorar: o id do móvel que está sendo mudado de lugar. */
export function podeColocar(S, tipo, x, z, rot, ignorar = -1){
  const M = CATALOGO[tipo], P = pegada(tipo, x, z, rot), aqui = new Set(P.map(([a, b]) => tileKey(a, b)));
  if (P.some(([a, b]) => !noLote(a, b))) return { ok: false, motivo: 'Fora do lote.' };
  const ocupado = new Map();
  for (const o of S.objetos){
    if (o.id === ignorar) continue;
    for (const [a, b] of pegada(o.tipo, o.x, o.z, o.rot)) ocupado.set(tileKey(a, b), o);
  }
  if (P.some(([a, b]) => ocupado.has(tileKey(a, b)))) return { ok: false, motivo: 'Já tem coisa aí.' };
  // nenhuma parede no meio do móvel
  for (const [a, b] of P) for (const [dx, dz] of [[1, 0], [0, 1]])
    if (aqui.has(tileKey(a + dx, b + dz)) && S.paredes[arestaEntre(a, b, a + dx, b + dz)]) return { ok: false, motivo: 'Tem uma parede no meio.' };
  // nem colado numa porta (dos dois lados)
  for (const [a, b] of P) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
    const p = S.paredes[arestaEntre(a, b, a + dx, b + dz)];
    if (p && p.t === 'porta') return { ok: false, motivo: 'Na frente da porta não dá.' };
  }
  // pelo menos uma vaga com um acesso livre, sem parede entre ele e o móvel
  if (M.vagas.length){
    const o = { tipo, x, z, rot };
    const algum = vagasNoMundo(o).some(V => V.acesso.some(([a, b]) => {
      if (aqui.has(tileKey(a, b)) || ocupado.has(tileKey(a, b)) && !CATALOGO[ocupado.get(tileKey(a, b)).tipo].passavel) return false;
      const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [a + dx, b + dz]).filter(([c, d]) => aqui.has(tileKey(c, d)));
      return !viz.length || viz.some(([c, d]) => { const p = S.paredes[arestaEntre(a, b, c, d)]; return !p || p.t === 'porta'; });
    }));
    if (!algum) return { ok: false, motivo: 'Não sobra lugar para usar.' };
  }
  return { ok: true };
}

/** O que custa construir as arestas (só as que ainda não existem) com aquele tipo. */
export function custoParedes(S, arestas, t = 'parede'){
  return arestas.filter(k => !S.paredes[k]).length * OBRA[t];
}
/** O valor da casa: obras, pisos e móveis (o que as contas olham). */
export function valorDaCasa(S){
  let v = 0;
  for (const k in S.paredes) v += OBRA[S.paredes[k].t] + (S.paredes[k].t === 'parede' ? 0 : OBRA.parede);
  for (const k in S.pisos) v += PISOS[S.pisos[k]]?.preco || 0;
  for (const o of S.objetos) v += CATALOGO[o.tipo].preco || 0;
  return v;
}
