// O modo Comprar: escolher no catálogo, o fantasma que segue o mouse (no celular, o primeiro toque leva o fantasma e o
// segundo no mesmo lugar põe), girar, pôr, e com um móvel escolhido: girar, mudar de lugar e vender. O tempo fica parado.
import { CATALOGO, REVENDA } from '../nucleo/dados.js';
import { podeColocar, dims, Mapa } from '../nucleo/lote.js';
import { fmt } from './viver.js';

export function criarComprar(J){
  const st = { tipo: null, rot: 0, x: 0, z: 0, movendo: null, escolhido: null, ok: false };
  const S = () => J.S;
  const lugar = (tipo, rot, p) => { const [w, d] = dims(CATALOGO[tipo], rot); return [Math.round(p.x - w / 2), Math.round(p.z - d / 2)]; };
  function conferir(){
    const s = S(), M = CATALOGO[st.tipo];
    const r = podeColocar(s, st.tipo, st.x, st.z, st.rot, st.movendo ? st.movendo.id : -1);
    const preco = st.movendo ? 0 : M.preco;
    st.ok = r.ok && preco <= s.dinheiro;
    st.motivo = !r.ok ? r.motivo : preco > s.dinheiro ? `Faltam ${fmt(preco - s.dinheiro)}.` : null;
    J.mundo.fantasmaMovel(st.tipo, st.x, st.z, st.rot, st.ok);
  }
  function escolher(o){
    st.escolhido = o; J.mundo.realcar(o); J.ui.movelEscolhido(o);
  }
  function soltarEscolha(){ st.escolhido = null; J.mundo.limparFantasma(); J.ui.movelEscolhido(null); }

  return {
    st,
    /** pega um móvel do catálogo para pôr */
    pegar(tipo){ soltarEscolha(); st.tipo = tipo; st.movendo = null; st.rot = 0; st.posta = false; J.ui.colocando(tipo); },
    girar(){
      if (st.tipo){ st.rot = (st.rot + 1) % 4; if (st.posta) conferir(); return; }
      const o = st.escolhido; if (!o) return;
      for (let d = 1; d <= 3; d++){
        const rot = (o.rot + d) % 4, [w0, d0] = dims(CATALOGO[o.tipo], o.rot), [w1, d1] = dims(CATALOGO[o.tipo], rot);
        const x = o.x + Math.round((w0 - w1) / 2), z = o.z + Math.round((d0 - d1) / 2);
        if (podeColocar(S(), o.tipo, x, z, rot, o.id).ok){ J.viver.largarMovel(o.id); o.rot = rot; o.x = x; o.z = z; J.casaMudou(); escolher(o); return; }
      }
      J.ui.aviso('Não tem espaço para girar aí.', 'ruim');
    },
    mudar(){
      const o = st.escolhido; if (!o) return;
      J.viver.largarMovel(o.id);
      st.tipo = o.tipo; st.rot = o.rot; st.movendo = o; st.x = o.x; st.z = o.z; st.posta = true;
      J.ui.movelEscolhido(null); J.ui.colocando(o.tipo, true); conferir();
    },
    vender(){
      const o = st.escolhido; if (!o || CATALOGO[o.tipo].fixo) return;
      const v = Math.round(CATALOGO[o.tipo].preco * REVENDA);
      J.viver.largarMovel(o.id);
      S().objetos = S().objetos.filter(x => x !== o);
      S().dinheiro += v; J.ui.dinheiro(v);
      soltarEscolha(); J.casaMudou();
    },
    cancelar(){ st.tipo = null; st.movendo = null; st.posta = false; J.mundo.limparFantasma(); J.ui.colocando(null); soltarEscolha(); },
    sair(){ this.cancelar(); },
    /** com um móvel na mão, o arrastar leva o fantasma; sem, move a câmera */
    capturaArrasto: () => !!st.tipo && J.toque,
    inicio(p){ this.mover(p, true); },
    mover(p){
      if (!st.tipo || !p) return;
      const [x, z] = lugar(st.tipo, st.rot, p);
      if (x !== st.x || z !== st.z || !st.posta){ st.x = x; st.z = z; st.posta = true; conferir(); }
    },
    fim(){},
    tocar(p, ev){
      if (st.tipo){
        if (!p) return;
        const [x, z] = lugar(st.tipo, st.rot, p);
        // no celular o primeiro toque leva o fantasma, e o segundo no mesmo lugar põe
        if (J.toque && (x !== st.x || z !== st.z || !st.posta)){ st.x = x; st.z = z; st.posta = true; conferir(); return; }
        st.x = x; st.z = z; conferir();
        if (!st.ok){ J.ui.aviso(st.motivo || 'Não dá para pôr aí.', 'ruim'); return; }
        const s = S();
        if (st.movendo){ Object.assign(st.movendo, { x, z, rot: st.rot }); const o = st.movendo; this.cancelar(); J.casaMudou(); escolher(o); return; }
        const M = CATALOGO[st.tipo];
        s.dinheiro -= M.preco; s.stats.gasto += M.preco; J.ui.dinheiro(-M.preco);
        s.objetos.push({ id: s.proxId++, tipo: st.tipo, x, z, rot: st.rot });
        J.casaMudou(); conferir();
        return;
      }
      // sem nada na mão: escolhe o móvel tocado
      const id = J.objetoTocado(ev);
      if (id != null){ const o = S().objetos.find(x => x.id === id); if (o && !CATALOGO[o.tipo].passavel){ escolher(o); return; } }
      if (p){ const dono = new Mapa(S()).ocupante(Math.floor(p.x), Math.floor(p.z)); if (dono >= 0){ escolher(S().objetos.find(x => x.id === dono)); return; } }
      soltarEscolha();
    },
  };
}
