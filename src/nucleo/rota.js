// A rota dos porquinhos: A* nos ladrilhos do lote e da calçada, em oito direções, sem atravessar parede, janela nem móvel
// (a porta deixa passar) e sem cortar canto. Com testes (tests/unit/rota.test.js).
import { W, HT, naArea } from './lote.js';

const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

/**
 * O caminho do ladrilho `de` até o mais perto dos `alvos` (lista de ladrilhos). Devolve a lista de ladrilhos (o de saída
 * fora dela, o de chegada dentro) ou null. O ladrilho de saída pode estar ocupado (quem está sentado no sofá sai dele).
 * livreExtra(x, z): deixa passar um ladrilho a mais (o do móvel em que ele vai entrar, por exemplo).
 */
export function rota(mapa, de, alvos, livreExtra = null){
  const [sx, sz] = de.map(Math.floor);
  const meta = new Set(alvos.filter(([x, z]) => naArea(x, z)).map(([x, z]) => x + z * W));
  if (!meta.size || !naArea(sx, sz)) return null;
  const ini = sx + sz * W;
  if (meta.has(ini)) return [];
  const livre = (x, z) => (x + z * W === ini) || mapa.livre(x, z) || (livreExtra && livreExtra(x, z)) || false;
  const metas = [...meta].map(i => [i % W, Math.floor(i / W)]);
  const h = (x, z) => { let m = Infinity; for (const [a, b] of metas){ const dx = Math.abs(a - x), dz = Math.abs(b - z); m = Math.min(m, Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)); } return m; };
  const N = W * HT, g = new Float32Array(N).fill(Infinity), de_ = new Int32Array(N).fill(-1), fechado = new Uint8Array(N);
  // a fila de prioridade: um monte binário simples (a grade é pequena)
  const monte = [];
  const por = (i, f) => { monte.push([f, i]); let k = monte.length - 1; while (k > 0){ const p = (k - 1) >> 1; if (monte[p][0] <= monte[k][0]) break; [monte[p], monte[k]] = [monte[k], monte[p]]; k = p; } };
  const tira = () => { const t = monte[0], u = monte.pop(); if (monte.length){ monte[0] = u; let k = 0; for (;;){ const a = 2 * k + 1, b = a + 1; let m = k; if (a < monte.length && monte[a][0] < monte[m][0]) m = a; if (b < monte.length && monte[b][0] < monte[m][0]) m = b; if (m === k) break; [monte[m], monte[k]] = [monte[k], monte[m]]; k = m; } } return t; };
  g[ini] = 0; por(ini, h(sx, sz));
  while (monte.length){
    const [, i] = tira();
    if (fechado[i]) continue;
    fechado[i] = 1;
    if (meta.has(i)){
      const r = [];
      for (let k = i; k !== ini; k = de_[k]) r.push([k % W, Math.floor(k / W)]);
      return r.reverse();
    }
    const x = i % W, z = Math.floor(i / W);
    for (const [dx, dz, c] of D8){
      const nx = x + dx, nz = z + dz;
      if (!naArea(nx, nz)) continue;
      const j = nx + nz * W;
      if (fechado[j] || !mapa.podeIr(x, z, nx, nz, livre)) continue;
      const ng = g[i] + c;
      if (ng < g[j]){ g[j] = ng; de_[j] = i; por(j, ng + h(nx, nz)); }
    }
  }
  return null;
}

/** O comprimento da rota em ladrilhos (para o livre-arbítrio preferir o que está perto). */
export function comprimento(r){
  let s = 0;
  for (let i = 1; i < r.length; i++) s += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
  return s + (r.length ? 1 : 0);
}
