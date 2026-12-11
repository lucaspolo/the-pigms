import { describe, it, expect } from 'vitest';
import { novoJogo, carregar, salvar } from '../../src/nucleo/estado.js';
import { Mapa, podeColocar, comodo, linhaDeParede, arestaEntre, dentroDeCasa, vagasNoMundo, pegada, paraMundo, valorDaCasa, W } from '../../src/nucleo/lote.js';
import { rota } from '../../src/nucleo/rota.js';
import { humor, decair, nota, treinar, urgencia, aplicar } from '../../src/nucleo/necessidades.js';
import { CATALOGO, ACOES, SALDO_INICIAL, horasDoNivel, NECESSIDADES } from '../../src/nucleo/dados.js';

describe('o lote', () => {
  it('a linha de parede e o cômodo dão as arestas certas', () => {
    expect(linhaDeParede(2, 3, 5, 3)).toEqual(['h2,3', 'h3,3', 'h4,3']);
    expect(linhaDeParede(2, 3, 2, 1)).toEqual(['v2,1', 'v2,2']);
    expect(comodo(0, 0, 3, 2)).toHaveLength(10);
    expect(arestaEntre(1, 1, 2, 1)).toBe('v2,1');
    expect(arestaEntre(1, 1, 1, 0)).toBe('h1,1');
  });
  it('o giro leva a frente do móvel para o lado certo e a pegada junto', () => {
    expect(pegada('sofa', 3, 3, 0)).toEqual([[3, 3], [4, 3]]);
    expect(pegada('sofa', 3, 3, 1)).toEqual([[3, 3], [3, 4]]);
    // a frente da geladeira (+z) girada uma vez olha para +x: a vaga fica à direita
    const o = { tipo: 'geladeira', x: 5, z: 5, rot: 1 };
    const [V] = vagasNoMundo(o);
    expect(V.acesso).toEqual([[6, 5]]);
    expect(V.p[0]).toBeGreaterThan(6);
    expect(paraMundo({ tipo: 'geladeira', x: 5, z: 5, rot: 0 }, 0.5, 0.5)).toEqual([5.5, 5.5]);
  });
  it('não deixa pôr móvel em cima de outro, fora do lote, atravessando parede ou na frente da porta', () => {
    const S = novoJogo({ porcos: [{ nome: 'Ed', modelo: 'ed' }] });
    expect(podeColocar(S, 'cama', 5, 5, 0).ok).toBe(true);
    S.objetos.push({ id: 99, tipo: 'cama', x: 5, z: 5, rot: 0 });
    expect(podeColocar(S, 'geladeira', 5, 6, 0).ok).toBe(false);
    expect(podeColocar(S, 'sofa', W - 1, 0, 0).ok).toBe(false);
    S.paredes['v9,5'] = { t: 'parede' };
    expect(podeColocar(S, 'sofa', 8, 5, 0).ok).toBe(false);
    S.paredes['h12,10'] = { t: 'porta' };
    expect(podeColocar(S, 'planta', 12, 10, 0).ok).toBe(false);
    // a geladeira de frente para a parede não tem como ser usada
    S.paredes['h3,12'] = { t: 'parede' };
    expect(podeColocar(S, 'geladeira', 3, 11, 0).ok).toBe(false);
    expect(podeColocar(S, 'geladeira', 3, 11, 2).ok).toBe(true);
  });
  it('dentro de casa é o que a parede fecha', () => {
    const S = novoJogo({ porcos: [{ nome: 'Ed' }] });
    for (const k of comodo(2, 2, 5, 5)) S.paredes[k] = { t: 'parede' };
    S.paredes['h3,5'] = { t: 'porta' };
    const d = dentroDeCasa(S);
    expect(d[3 + 3 * W]).toBe(1);
    expect(d[1 + 1 * W]).toBe(0);
    expect(d[6 + 6 * W]).toBe(0);
  });
});

describe('a rota', () => {
  it('dá a volta na parede e entra pela porta', () => {
    const S = novoJogo({ porcos: [{ nome: 'Ed' }] });
    for (const k of comodo(2, 2, 6, 6)) S.paredes[k] = { t: 'parede' };
    const M = new Mapa(S);
    expect(rota(M, [8, 8], [[4, 4]])).toBeNull();
    S.paredes['h4,6'] = { t: 'porta' };
    const r = rota(new Mapa(S), [8, 8], [[4, 4]]);
    expect(r).not.toBeNull();
    expect(r.at(-1)).toEqual([4, 4]);
    // passa pelo ladrilho de dentro da porta
    expect(r.some(([x, z]) => x === 4 && z === 5)).toBe(true);
  });
  it('não corta o canto de um móvel na diagonal', () => {
    const S = novoJogo({ porcos: [{ nome: 'Ed' }] });
    S.objetos.push({ id: 50, tipo: 'planta', x: 6, z: 6, rot: 0 });
    const r = rota(new Mapa(S), [5, 6], [[6, 7]]);
    expect(r.length).toBe(2);
  });
});

describe('a casinha e o save', () => {
  it('a casinha cabe toda, custa menos que o saldo e todo móvel tem uma vaga que se alcança da calçada', () => {
    for (const n of [1, 2, 3, 4]){
      const S = novoJogo({ porcos: Array.from({ length: n }, (_, i) => ({ nome: 'P' + i })), casinha: true });
      const custo = SALDO_INICIAL - S.dinheiro;
      expect(custo).toBeGreaterThan(5000);
      expect(custo).toBeLessThan(12000);
      expect(S.objetos.filter(o => o.tipo.startsWith('cama')).length).toBe(n === 1 ? 1 : n === 2 ? 1 : n - 1);
      const M = new Mapa(S);
      for (const o of S.objetos){
        if (!CATALOGO[o.tipo].vagas.length) continue;
        const alvos = vagasNoMundo(o).flatMap(V => V.acesso);
        expect(rota(M, [8, 16], alvos), o.tipo).not.toBeNull();
      }
      expect(valorDaCasa(S)).toBe(custo);
    }
  });
  it('salva e carrega igual, e conserta o save estragado', () => {
    const S = novoJogo({ porcos: [{ nome: 'Ed', modelo: 'ed' }, { nome: 'Lilo', cor: 0x8fd18a }], casinha: true });
    S.porcos[0].emprego = { carreira: 'market', cargo: 1, desempenho: 30, dias: 2, ultimo: 0 };
    const R = carregar(salvar(S));
    expect(R.objetos.length).toBe(S.objetos.length);
    expect(R.porcos[1].cor).toBe(0x8fd18a);
    expect(R.porcos[0].emprego.cargo).toBe(1);
    expect(Object.keys(R.paredes).length).toBe(Object.keys(S.paredes).length);
    expect(carregar('{quebrado')).toBeNull();
    const ruim = JSON.parse(salvar(S)); ruim.objetos.push({ tipo: 'foguete', x: 1, z: 1 }); ruim.porcos[0].nec.fome = 'x'; ruim.paredes['h99,99'] = { t: 'parede' };
    const C = carregar(ruim);
    expect(C.objetos.length).toBe(S.objetos.length);
    expect(C.porcos[0].nec.fome).toBe(70);
    expect(C.paredes['h99,99']).toBeUndefined();
  });
});

describe('as necessidades', () => {
  it('caem com o tempo, e dormindo a energia não cai', () => {
    const n = { fome: 80, energia: 80, conforto: 80, higiene: 80, bexiga: 80, diversao: 80, social: 80 };
    decair(n, 2);
    expect(n.fome).toBe(80 - 2 * NECESSIDADES.fome.cai); expect(n.energia).toBe(80 - 2 * NECESSIDADES.energia.cai);
    const d = { ...n }; decair(d, 2, { dormindo: true });
    expect(d.energia).toBe(n.energia); expect(d.fome).toBe(n.fome - 2 * NECESSIDADES.fome.cai * 0.5);
    aplicar(d, { energia: 10 }, 1, 2);
    expect(d.energia).toBe(n.energia + 20);
  });
  it('o humor vai de -100 a 100 e a fome no zero puxa para baixo', () => {
    const cheio = { fome: 100, energia: 100, conforto: 100, higiene: 100, bexiga: 100, diversao: 100, social: 100 };
    expect(humor(cheio)).toBe(100);
    expect(humor({ ...cheio, fome: 0 })).toBeLessThan(humor({ ...cheio, fome: 40 }) - 10);
  });
  it('o livre-arbítrio prefere o que falta mais e o que está perto', () => {
    const n = { fome: 15, energia: 90, conforto: 80, higiene: 80, bexiga: 80, diversao: 50, social: 80 };
    expect(nota(n, ACOES.lanche.anuncio)).toBeGreaterThan(nota(n, ACOES.tv.anuncio));
    expect(nota(n, ACOES.lanche.anuncio, 2)).toBeGreaterThan(nota(n, ACOES.lanche.anuncio, 20));
    expect(urgencia(10)).toBeGreaterThan(urgencia(30) * 2);
  });
  it('o treino sobe a habilidade de nível em nível', () => {
    const P = { hab: { logica: 0 }, habP: { logica: 0 } };
    expect(treinar(P, 'logica', horasDoNivel(0) - 0.1)).toBeNull();
    expect(treinar(P, 'logica', 0.2)).toBe(1);
  });
});
