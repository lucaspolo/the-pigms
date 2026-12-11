// O save: a família nova (com o terreno vazio ou a casinha pronta), carregar com conserto e salvar. Puro, com testes.
import { VERSAO, SALDO_INICIAL, CATALOGO, PISOS, OBRA, LISTA_NEC, CARREIRAS, HABILIDADES } from './dados.js';
import { comodo, retangulo, chaveH, chaveV, podeColocar, arestaValida, valorDaCasa } from './lote.js';
import { necessidadesNovas, limita } from './necessidades.js';

/** a hora do começo: segunda, 8h */
export const COMECO = 8 * 60;

/**
 * Uma família nova. porcos: [{ nome, modelo, cor }] (modelo: a chave da família da Joli; cor: a do macacão de um novo).
 * casinha: começa com a casinha pronta, paga com o saldo.
 */
export function novoJogo({ familia = 'Família Joli', porcos = [{ nome: 'Ed', modelo: 'ed' }], casinha = false, sorte = Math.random } = {}){
  const S = {
    versao: VERSAO, familia, dinheiro: SALDO_INICIAL, min: COMECO, paredes: {}, pisos: {}, objetos: [], porcos: [], proxId: 1,
    contas: [], proxContas: COMECO - 8 * 60 + 3 * 1440 + 9 * 60, pizzas: [], opcoes: { autonomia: true, acelerar: true, paredes: 'recortadas' },
    stats: { gasto: 0, ganho: 0 },
  };
  porcos.slice(0, 4).forEach((p, i) => S.porcos.push(novoPorco(S, p, [8 + i, 16], sorte)));
  for (const a of S.porcos) for (const b of S.porcos) if (a !== b) a.amizade[b.id] = 25;
  colocar(S, 'caixaCorreio', 2, 15, 0);
  if (casinha) S.dinheiro -= montarCasinha(S);
  return S;
}

export function novoPorco(S, { nome, modelo = null, cor = null }, pos, sorte = Math.random){
  return {
    id: S.proxId++, nome: String(nome || 'Porquinho').slice(0, 16), modelo, cor, pos: [pos[0] + 0.5, pos[1] + 0.5], ang: Math.PI,
    nec: necessidadesNovas(sorte), hab: Object.fromEntries(Object.keys(HABILIDADES).map(h => [h, 0])),
    habP: Object.fromEntries(Object.keys(HABILIDADES).map(h => [h, 0])), emprego: null, amizade: {},
  };
}

/** Põe um móvel (sem conferir nem cobrar); devolve o objeto. */
export function colocar(S, tipo, x, z, rot = 0){
  const o = { id: S.proxId++, tipo, x, z, rot };
  S.objetos.push(o);
  return o;
}

// A casinha pronta: sala com cozinha na frente, quarto e banheiro atrás, com os móveis do básico (as camas pelo tamanho
// da família). Devolve quanto custou.
export function montarCasinha(S){
  const antes = valorDaCasa(S);
  for (const k of [...comodo(4, 4, 14, 12), ...comodo(4, 4, 14, 8), ...comodo(10, 4, 10, 8)]) S.paredes[k] = { t: 'parede' };
  for (const k of [chaveH(8, 12), chaveH(6, 8), chaveH(12, 8)]) S.paredes[k] = { t: 'porta' };
  for (const k of [chaveH(5, 12), chaveH(6, 12), chaveH(11, 12), chaveH(12, 12), chaveH(6, 4), chaveH(7, 4), chaveH(12, 4), chaveV(4, 6), chaveV(4, 10), chaveV(14, 10)]) S.paredes[k] = { t: 'janela' };
  const piso = (x0, z0, x1, z1, t) => { for (const [x, z] of retangulo(x0, z0, x1, z1)) S.pisos[x + ',' + z] = t; };
  piso(4, 4, 9, 7, 'madeira'); piso(10, 4, 13, 7, 'ceramica'); piso(4, 8, 9, 11, 'madeira'); piso(10, 8, 13, 11, 'xadrez');
  const n = S.porcos.length;
  const moveis = [
    ['geladeira', 13, 8, 3], ['fogao', 13, 9, 3], ['bancada', 13, 10, 3], ['mesa', 10, 10, 0], ['cadeira', 10, 9, 0], ['cadeira', 11, 9, 0],
    ['sofa', 4, 9, 1], ['tv', 7, 9, 3], ['estante', 5, 8, 0], ['telefone', 4, 11, 1], ['planta', 8, 8, 0],
    ['privada', 10, 4, 0], ['pia', 11, 4, 0], ['chuveiro', 13, 4, 0],
    n === 1 ? ['cama', 4, 4, 0] : ['camaCasal', 4, 4, 0], ['guardaRoupa', 4, 7, 1],
  ];
  if (n >= 3) moveis.push(['cama', 8, 4, 0]);
  if (n >= 4) moveis.push(['cama', 9, 4, 0]);
  if (n >= 3) moveis.push(['cadeira', 10, 11, 2]);
  if (n >= 4) moveis.push(['cadeira', 11, 11, 2]);
  for (const [t, x, z, r] of moveis) if (podeColocar(S, t, x, z, r).ok) colocar(S, t, x, z, r);
  return valorDaCasa(S) - antes;
}

/** O save que chega (do aparelho) consertado: o que não se conhece sai, o que falta volta. null se não dá para usar. */
export function carregar(txt){
  let S;
  try { S = typeof txt === 'string' ? JSON.parse(txt) : txt; } catch { return null; }
  if (!S || typeof S !== 'object' || S.versao !== VERSAO || !Array.isArray(S.porcos) || !S.porcos.length) return null;
  const num = (v, d) => Number.isFinite(v) ? v : d;
  const R = novoJogo({ porcos: [] });
  R.objetos = []; R.proxId = 1;
  R.familia = String(S.familia || 'Família Joli').slice(0, 30);
  R.dinheiro = Math.round(num(S.dinheiro, 0));
  R.min = Math.max(0, num(S.min, COMECO));
  R.proxContas = num(S.proxContas, R.min + 3 * 1440);
  R.opcoes = { ...R.opcoes, ...(S.opcoes || {}) };
  R.stats = { ...R.stats, ...(S.stats || {}) };
  for (const k in S.paredes || {}) if (arestaValida(k) && OBRA[S.paredes[k]?.t]) R.paredes[k] = { t: S.paredes[k].t };
  for (const k in S.pisos || {}) if (PISOS[S.pisos[k]] && S.pisos[k] !== 'grama') R.pisos[k] = S.pisos[k];
  let maior = 0;
  for (const o of S.objetos || []){
    if (!CATALOGO[o?.tipo] || !Number.isInteger(o.x) || !Number.isInteger(o.z)) continue;
    const rot = ((o.rot | 0) % 4 + 4) % 4;
    if (!podeColocar(R, o.tipo, o.x, o.z, rot).ok) continue;
    R.objetos.push({ id: o.id | 0, tipo: o.tipo, x: o.x, z: o.z, rot }); maior = Math.max(maior, o.id | 0);
  }
  if (!R.objetos.some(o => o.tipo === 'caixaCorreio')) R.objetos.push({ id: ++maior, tipo: 'caixaCorreio', x: 2, z: 15, rot: 0 });
  for (const p of S.porcos.slice(0, 4)){
    const P = {
      id: p.id | 0, nome: String(p.nome || 'Porquinho').slice(0, 16), modelo: typeof p.modelo === 'string' ? p.modelo : null, cor: Number.isFinite(p.cor) ? p.cor : null,
      pos: Array.isArray(p.pos) ? [num(p.pos[0], 8.5), num(p.pos[1], 16.5)] : [8.5, 16.5], ang: num(p.ang, 0),
      nec: Object.fromEntries(LISTA_NEC.map(n => [n, limita(num(p.nec?.[n], 70))])),
      hab: Object.fromEntries(Object.keys(HABILIDADES).map(h => [h, Math.max(0, Math.min(10, num(p.hab?.[h], 0) | 0))])),
      habP: Object.fromEntries(Object.keys(HABILIDADES).map(h => [h, Math.max(0, num(p.habP?.[h], 0))])),
      emprego: null, amizade: {},
    };
    const e = p.emprego;
    if (e && CARREIRAS[e.carreira] && CARREIRAS[e.carreira].cargos[e.cargo]) P.emprego = { carreira: e.carreira, cargo: e.cargo | 0, desempenho: num(e.desempenho, 0), dias: num(e.dias, 0), ultimo: num(e.ultimo, 0) };
    for (const k in p.amizade || {}) P.amizade[k] = Math.max(-100, Math.min(100, num(p.amizade[k], 0)));
    maior = Math.max(maior, P.id);
    R.porcos.push(P);
  }
  R.contas = (S.contas || []).filter(c => Number.isFinite(c?.valor) && Number.isFinite(c?.chegou)).map(c => ({ valor: Math.round(c.valor), chegou: c.chegou }));
  R.pizzas = (S.pizzas || []).filter(p => Number.isFinite(p?.chega)).map(p => ({ chega: p.chega, porco: p.porco | 0 }));
  R.proxId = Math.max(num(S.proxId, 1), maior + 1);
  return R;
}

export function salvar(S){ return JSON.stringify(S); }
