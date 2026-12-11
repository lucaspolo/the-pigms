// O modo Construir: o cômodo (arrastar um retângulo de paredes), a parede (uma linha reta), a porta e a janela (em cima
// de uma parede), o piso (arrastar um retângulo de ladrilhos) e o demolir (com reembolso). O tempo fica parado.
import { OBRA, PISOS } from '../nucleo/dados.js';
import { comodo, linhaDeParede, retangulo, arestaValida, arestaEntre, W, H, Mapa, pontasDa } from '../nucleo/lote.js';
import { fmt } from './viver.js';

export const FERRAMENTAS = {
  comodo: { nome: 'Cômodo', icone: '⬛', dica: 'Arraste de um canto ao outro para fazer um cômodo.' },
  parede: { nome: 'Parede', icone: '🧱', dica: 'Arraste para fazer uma parede reta.' },
  porta: { nome: 'Porta', icone: '🚪', dica: 'Toque numa parede para pôr uma porta.' },
  janela: { nome: 'Janela', icone: '🪟', dica: 'Toque ou arraste ao longo de uma parede para pôr janelas.' },
  piso: { nome: 'Piso', icone: '🟫', dica: 'Arraste para cobrir o chão.' },
  demolir: { nome: 'Demolir', icone: '🔨', dica: 'Toque ou arraste nas paredes para tirar. Porta e janela viram parede.' },
};

export function criarConstruir(J){
  const st = { ferr: 'comodo', piso: 'madeira', ini: null, arestas: [], ladrilhos: [] };
  const S = () => J.S;
  /** o canto da grade mais perto do ponto do chão */
  const canto = p => [Math.max(0, Math.min(W, Math.round(p.x))), Math.max(0, Math.min(H, Math.round(p.z)))];
  const ladrilho = p => [Math.floor(p.x), Math.floor(p.z)];
  /** a aresta mais perto do ponto do chão (para a porta, a janela e o demolir) */
  function arestaPerto(p){
    const zh = Math.round(p.z), xv = Math.round(p.x);
    const kh = 'h' + Math.floor(p.x) + ',' + zh, kv = 'v' + xv + ',' + Math.floor(p.z);
    const dh = Math.abs(p.z - zh), dv = Math.abs(p.x - xv);
    const k = dh <= dv ? kh : kv;
    return arestaValida(k) && Math.min(dh, dv) < 0.4 ? k : null;
  }
  // a parede não corta um móvel ao meio
  const cortaMovel = k => {
    const m = new Mapa(S()), [x, z] = k.slice(1).split(',').map(Number);
    const [a, b] = k[0] === 'h' ? [[x, z - 1], [x, z]] : [[x - 1, z], [x, z]];
    const da = m.ocupante(...a), db = m.ocupante(...b);
    return da >= 0 && da === db;
  };
  // nem fica colada num móvel quando vira porta
  const portaBloqueada = k => {
    const m = new Mapa(S()), [x, z] = k.slice(1).split(',').map(Number);
    const [a, b] = k[0] === 'h' ? [[x, z - 1], [x, z]] : [[x - 1, z], [x, z]];
    return m.ocupante(...a) >= 0 || m.ocupante(...b) >= 0;
  };

  function custo(){
    const s = S();
    if (st.ferr === 'comodo' || st.ferr === 'parede') return st.arestas.filter(k => !s.paredes[k]).length * OBRA.parede;
    if (st.ferr === 'porta' || st.ferr === 'janela') return st.arestas.filter(k => s.paredes[k] && s.paredes[k].t !== st.ferr).length * OBRA[st.ferr];
    if (st.ferr === 'piso') return st.ladrilhos.filter(([x, z]) => s.pisos[x + ',' + z] !== st.piso).length * (PISOS[st.piso].preco || 0);
    return 0;
  }
  function validas(){
    const s = S();
    if (st.ferr === 'comodo' || st.ferr === 'parede') return st.arestas.filter(k => !cortaMovel(k));
    if (st.ferr === 'porta') return st.arestas.filter(k => s.paredes[k] && !portaBloqueada(k));
    if (st.ferr === 'janela') return st.arestas.filter(k => s.paredes[k]);
    if (st.ferr === 'demolir') return st.arestas.filter(k => s.paredes[k]);
    return st.arestas;
  }
  function mostrar(){
    const c = custo(), ok = c <= S().dinheiro;
    if (st.ferr === 'piso') J.mundo.fantasmaLadrilhos(st.ladrilhos, ok);
    else J.mundo.fantasmaParedes(validas(), ok && validas().length > 0, st.ferr === 'demolir' ? 'parede' : st.ferr === 'comodo' ? 'parede' : st.ferr);
    J.ui.custoObra(st.ferr === 'demolir' ? -reembolso() : c);
  }
  function reembolso(){
    const s = S();
    return validas().reduce((v, k) => v + (s.paredes[k].t === 'parede' ? OBRA.parede : OBRA[s.paredes[k].t]), 0);
  }
  function aplicar(){
    const s = S(), c = custo();
    if (st.ferr !== 'demolir' && c > s.dinheiro){ J.ui.aviso(`Faltam ${fmt(c - s.dinheiro)} para essa obra.`, 'ruim'); return; }
    let mudou = false;
    if (st.ferr === 'comodo' || st.ferr === 'parede'){
      const v = validas(); if (v.length < st.arestas.length) J.ui.aviso('A parede não pode cortar um móvel ao meio.', 'ruim');
      for (const k of v) if (!s.paredes[k]){ s.paredes[k] = { t: 'parede' }; mudou = true; }
    } else if (st.ferr === 'porta' || st.ferr === 'janela'){
      const v = validas();
      if (!v.length) J.ui.aviso(st.ferr === 'porta' && st.arestas.some(k => s.paredes[k]) ? 'Tire o móvel da frente para pôr a porta.' : 'Ponha em cima de uma parede.', 'ruim');
      for (const k of v) if (s.paredes[k].t !== st.ferr){ s.paredes[k] = { t: st.ferr }; mudou = true; }
    } else if (st.ferr === 'piso'){
      for (const [x, z] of st.ladrilhos){ const k = x + ',' + z; if (st.piso === 'grama'){ if (s.pisos[k]){ s.dinheiro += PISOS[s.pisos[k]].preco; delete s.pisos[k]; mudou = true; } } else if (s.pisos[k] !== st.piso){ if (s.pisos[k]) s.dinheiro += PISOS[s.pisos[k]].preco; s.pisos[k] = st.piso; mudou = true; } }
    } else if (st.ferr === 'demolir'){
      const r = reembolso();
      for (const k of validas()){ if (s.paredes[k].t === 'parede') delete s.paredes[k]; else s.paredes[k] = { t: 'parede' }; }
      if (r){ s.dinheiro += r; J.ui.dinheiro(r); mudou = true; }
    }
    if (mudou && st.ferr !== 'demolir'){ s.dinheiro -= c; s.stats.gasto += c; if (c) J.ui.dinheiro(-c); }
    if (mudou) J.casaMudou();
  }
  function limpar(){ st.ini = null; st.arestas = []; st.ladrilhos = []; J.mundo.limparFantasma(); J.ui.custoObra(null); }

  return {
    st,
    escolher(f, piso){ st.ferr = f; if (piso) st.piso = piso; limpar(); J.ui.aviso(FERRAMENTAS[f].dica, 'dica', 2.6); },
    sair: limpar,
    /** o arrastar é da ferramenta (e não da câmera) */
    capturaArrasto: () => true,
    inicio(p){
      if (!p) return;
      st.ini = st.ferr === 'piso' ? ladrilho(p) : st.ferr === 'comodo' || st.ferr === 'parede' ? canto(p) : null;
      st.arestas = []; st.ladrilhos = [];
      this.mover(p, true);
    },
    mover(p, apertado){
      if (!p) return;
      if (!apertado){
        // passando o mouse: mostra onde a ferramenta pega
        if (st.ferr === 'porta' || st.ferr === 'janela' || st.ferr === 'demolir'){ st.arestas = [arestaPerto(p)].filter(Boolean); mostrar(); }
        else if (st.ferr === 'piso'){ st.ladrilhos = retangulo(...ladrilho(p), ...ladrilho(p)); mostrar(); }
        else { const [x, z] = canto(p); J.mundo.fantasmaLadrilhos([], true); J.mundo.cursorAresta(null, true); J.ui.custoObra(null); void x; void z; }
        return;
      }
      if (st.ferr === 'comodo') st.arestas = comodo(...st.ini, ...canto(p));
      else if (st.ferr === 'parede') st.arestas = linhaDeParede(...st.ini, ...canto(p));
      else if (st.ferr === 'piso') st.ladrilhos = retangulo(...st.ini, ...ladrilho(p));
      else { const k = arestaPerto(p); if (k && !st.arestas.includes(k) && (st.ferr !== 'porta' || !st.arestas.length)) st.arestas.push(k); }
      mostrar();
    },
    fim(){ if (st.arestas.length || st.ladrilhos.length) aplicar(); limpar(); },
    tocar(p){ this.inicio(p); this.fim(); },
    arestaPerto, pontasDa, arestaEntre,
  };
}
