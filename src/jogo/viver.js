// O modo Viver: o relógio, as necessidades, a fila de ações de cada porquinho, o livre-arbítrio, o social, o emprego,
// as contas e a pizza.
//
// Cada ação é um gerador (function*) que entrega ordens ao laço: { ir: ladrilhos } anda pela rota até o mais perto deles
// (devolve false se não há caminho), { andar: [x, z] } anda reto até o ponto (entrar na vaga), { fazer: {...} } fica
// fazendo (com os efeitos por hora, até o tempo acabar ou a necessidade encher) e { minutos: n } espera. Cancelar a ação
// é o return() do gerador: o finally dele larga a vaga e levanta o porquinho.
import { Porco } from './porco.js';
import { CATALOGO, ACOES, SOCIAIS, NECESSIDADES, LISTA_NEC, CARREIRAS, TRABALHO, CONTAS, PIZZA, FILA_MAX, RECLAMA, AMIGOS_DE_FORA, MOEDA, HABILIDADES, diaDeTrabalho, REVENDA } from '../nucleo/dados.js';
import { vagasNoMundo, centro, pegada, W, HT, tileKey, noLote, arestaEntre } from '../nucleo/lote.js';
import { rota } from '../nucleo/rota.js';
import { decair, aplicar, humor, nota, treinar, limita } from '../nucleo/necessidades.js';
import { valorDaCasa } from '../nucleo/lote.js';

export const fmt = v => MOEDA + ' ' + Math.round(v).toLocaleString('pt-BR');
const sorteio = l => l[Math.floor(Math.random() * l.length)];
const PAPO = ['☕', '🌽', '⚽', '🐷', '🚜', '🍰', '✈️', '🎵', '🌻', '💡', '🍓', '🐔', '🏠', '🎈'];
/** onde quem vai trabalhar some (andando pela calçada até sair da tela) */
const SAIDA = [W + 4, HT - 0.5];

export function criarViver(J){
  const R = new Map();   // id -> o porquinho vivo: { P, b (o boneco), atual, fila, cmd, res, ... }
  const vagas = new Map(); // "obj:vaga" -> id de quem está nela (ou indo para ela)
  const ligados = new Set(); // as telas acesas (TV, computador)
  let proxAcao = 1;
  const S = () => J.S;

  // ---- os porquinhos ----
  function montar(){
    for (const r of R.values()) J.cena.scene.remove(r.b.g);
    R.clear(); vagas.clear(); ligados.clear();
    for (const P of S().porcos){
      const b = new Porco(P);
      J.cena.scene.add(b.g);
      R.set(P.id, { P, b, atual: null, fila: [], cmd: null, res: undefined, ocioso: 0, reclamou: -999, fora: false, dormindo: false, sentado: 0 });
    }
  }
  const vivo = id => R.get(id);
  const lista = () => [...R.values()];
  const objeto = id => S().objetos.find(o => o.id === id);
  const fala = (r, txt, seg) => J.ui.falar(r.b, txt, seg);

  // ---- as ações e a fila ----
  function novaAcao(r, def){ return { id: proxAcao++, ...def }; }
  /** O jogador manda (doJogador) ou o livre-arbítrio escolhe. A ação escolhida sozinho cede a vez à do jogador. */
  function mandar(id, def, doJogador = true){
    const r = vivo(id); if (!r) return false;
    if (r.fora){ J.ui.aviso(`${r.P.nome} está no trabalho.`, 'ruim'); return false; }
    const A = novaAcao(r, { ...def, doJogador });
    if (doJogador && r.atual && !r.atual.doJogador && !r.atual.fixa){ cancelar(r, r.atual); r.fila.unshift(A); }
    else {
      if (r.fila.length + (r.atual ? 1 : 0) >= FILA_MAX){ J.ui.aviso('A fila está cheia.', 'ruim'); return false; }
      r.fila.push(A);
    }
    J.ui.filaMudou();
    return true;
  }
  function cancelar(r, A){
    // no trabalho não dá para chamar de volta
    if (A.tipo === 'trabalho' && r.fora) { J.ui.aviso(`${r.P.nome} volta do trabalho às ${CARREIRAS[r.P.emprego.carreira].cargos[r.P.emprego.cargo].ate}h.`); return; }
    if (r.atual === A){
      try { A.gen?.return(); } catch (e) { console.error(e); }
      if (A.aoCancelar) A.aoCancelar();
      soltar(r); r.atual = null; r.cmd = null;
    } else r.fila = r.fila.filter(x => x !== A);
    J.ui.filaMudou();
  }
  function cancelarTudo(r, mesmoDoJogador = true){
    for (const A of [...r.fila]) if (mesmoDoJogador || !A.doJogador) cancelar(r, A);
    if (r.atual && (mesmoDoJogador || !r.atual.doJogador)) cancelar(r, r.atual);
  }
  /** larga a vaga, levanta e sai de dentro do móvel (quem está sentado no sofá vai para o ladrilho do lado) */
  function soltar(r){
    for (const [k, v] of vagas) if (v === r.P.id) vagas.delete(k);
    if (r.tela){ ligados.delete(r.tela); r.tela = null; }
    r.b.gesto = null; r.b.peca(null); r.dormindo = false; r.sentado = 0;
    if (r.b.modo !== 'pe'){ r.b.levantar(); }
    const tx = Math.floor(r.b.pos.x), tz = Math.floor(r.b.pos.y);
    if (!r.fora && !J.mapa.livre(tx, tz) && tz < HT){
      const [x, z] = r.saida && J.mapa.livre(...r.saida) ? r.saida : J.mapa.livreMaisPerto(tx, tz);
      r.b.parar(); r.b.colocar(x + 0.5, z + 0.5);
    }
    r.saida = null;
  }
  const registro = [];
  function comecar(r, A){
    registro.push([Math.round(S().min), r.P.nome, A.nome]); if (registro.length > 400) registro.shift();
    r.atual = A; r.cmd = null; r.res = undefined;
    A.gen = A.fazer(r, A);
    J.ui.filaMudou();
  }
  function terminar(r){
    const A = r.atual;
    soltar(r); r.atual = null; r.cmd = null; r.ocioso = 0;
    if (A?.aoFim) A.aoFim();
    J.ui.filaMudou();
  }

  // as ordens que os geradores entregam
  function iniciarCmd(r, c){
    if (c.ir){
      const alvos = c.ir.filter(([x, z]) => J.mapa.livre(x, z) || (Math.floor(r.b.pos.x) === x && Math.floor(r.b.pos.y) === z));
      const cam = rota(J.mapa, [r.b.pos.x, r.b.pos.y], alvos);
      if (!cam) return { pronto: false };
      r.b.seguir(cam.map(([x, z]) => [x + 0.5, z + 0.5]));
      if (!cam.length){ const [x, z] = alvos.find(([x, z]) => Math.floor(r.b.pos.x) === x && Math.floor(r.b.pos.y) === z) || alvos[0]; r.b.seguir([[x + 0.5, z + 0.5]]); }
      return { tipo: 'andar' };
    }
    if (c.andar){ r.b.seguir([c.andar]); return { tipo: 'andar' }; }
    if (c.fazer) return { tipo: 'fazer', ...c.fazer, t: 0 };
    if (c.minutos != null) return { tipo: 'fazer', dur: c.minutos, gesto: c.gesto, ef: {}, t: 0 };
    return { pronto: true };
  }
  function rodarCmd(r, c, dt){
    if ('pronto' in c) return c.pronto;
    if (c.tipo === 'andar') return r.b.andando ? undefined : true;
    // fazer: os efeitos por hora, a habilidade, o fim pelo tempo ou pela necessidade cheia
    const h = dt / 60;
    if (c.gesto !== undefined) r.b.gesto = c.gesto;
    r.dormindo = !!c.dormindo; r.sentado = c.sentado || (r.b.modo === 'senta' ? 30 : 0);
    if (c.ef) aplicar(r.P.nec, c.ef, h, c.q || 1);
    for (const k in c.ef || {}) if (HABILIDADES[k]){ const n = treinar(r.P, k, c.ef[k] * h); if (n){ J.ui.aviso(`${r.P.nome} subiu para o nível ${n} em ${HABILIDADES[k].nome}!`, 'bom'); r.b.pular(); } }
    if (c.cada) c.cada(h);
    c.t += dt;
    if (c.ate && r.P.nec[c.ate] >= 99.5) return true;
    if (c.enquanto && !c.enquanto()) return true;
    return c.t >= c.dur ? true : undefined;
  }
  function passoAcao(r, dt){
    let voltas = 0;
    while (voltas++ < 12){
      if (!r.atual){
        if (!r.fila.length) return;
        comecar(r, r.fila.shift());
      }
      if (!r.cmd){
        let v;
        try { v = r.atual.gen.next(r.res); } catch (e) { console.error(e); v = { done: true }; }
        r.res = undefined;
        if (v.done){ terminar(r); continue; }
        r.cmd = iniciarCmd(r, v.value);
      }
      const fim = rodarCmd(r, r.cmd, dt);
      if (fim === undefined) return;
      r.res = fim; r.cmd = null; dt = 0;
    }
  }

  // ---- as peças das ações ----
  const livreVaga = (o, i, id) => { const v = vagas.get(o.id + ':' + i); return v == null || v === id; };
  /** a vaga livre do móvel mais perto do porquinho, com acesso; reserva ela */
  function pegarVaga(r, o, filtro = null){
    const V = vagasNoMundo(o).filter(v => livreVaga(o, v.i, r.P.id) && v.acesso.length && (!filtro || filtro(v)));
    if (!V.length) return null;
    V.sort((a, b) => Math.hypot(a.p[0] - r.b.pos.x, a.p[1] - r.b.pos.y) - Math.hypot(b.p[0] - r.b.pos.x, b.p[1] - r.b.pos.y));
    vagas.set(o.id + ':' + V[0].i, r.P.id);
    return V[0];
  }
  /** anda até a vaga e entra nela (senta, deita ou fica de pé virado para o móvel). Devolve false se não chega. */
  function* entrar(r, o, V){
    const ok = yield { ir: V.acesso };
    if (!ok){ fala(r, sorteio(['Não consigo chegar lá!', 'Tem coisa no caminho...', 'Como eu chego lá?'])); r.b.gesto = 'bravo'; yield { minutos: 3, gesto: 'bravo' }; return false; }
    r.saida = [Math.floor(r.b.pos.x), Math.floor(r.b.pos.y)];
    // no assento com encosto, o porquinho senta com as costas nele: o meio dele fica à frente da face, a distância das costas
    const p = V.modo === 'senta' && V.encosto ? [V.encosto[0] + Math.sin(V.ang) * r.b.costas, V.encosto[1] + Math.cos(V.ang) * r.b.costas] : V.p;
    yield { andar: p };
    const M = CATALOGO[o.tipo];
    if (V.modo === 'senta') r.b.sentar(M.assento ?? 0.3, V.ang);
    else if (V.modo === 'deita') r.b.deitar(V.altura ?? 0.36, V.ang);
    else { r.b.ang = r.b.angAlvo = V.ang; }
    return true;
  }
  function* sairDaVaga(r){
    if (r.b.modo !== 'pe' || !J.mapa.livre(Math.floor(r.b.pos.x), Math.floor(r.b.pos.y))){
      r.b.levantar();
      if (r.saida) yield { andar: [r.saida[0] + 0.5, r.saida[1] + 0.5] };
    }
  }
  const qDe = o => CATALOGO[o.tipo].q || 1;
  /** a ação simples de um móvel: entra na vaga, faz, sai */
  function* usar(r, A){
    const o = objeto(A.obj), D = ACOES[A.acao];
    if (!o) return;
    const V = pegarVaga(r, o);
    if (!V){ fala(r, 'Está ocupado.'); return; }
    if (!(yield* entrar(r, o, V))) return;
    if (D.custo){ if (!pagar(D.custo, D.nome)) { fala(r, 'Não tenho dinheiro...'); return; } }
    if (A.acao === 'tv' || A.acao === 'jogarPc' || A.acao === 'emprego' || A.acao === 'estudarLogica'){ r.tela = o.id; ligados.add(o.id); }
    if (A.acao === 'ler' || A.acao === 'estudarCulinaria' || A.acao === 'jornal' || A.acao === 'contas') r.b.peca(A.acao === 'contas' ? null : 'livro');
    if (A.acao === 'lanche'){ r.b.gesto = 'geladeira'; yield { minutos: 3, gesto: 'geladeira' }; r.b.peca('prato'); }
    const dormindo = D.pose === 'dormindo';
    yield { fazer: { dur: D.dur, ate: ateDe(A, D), ef: D.ef, q: qDe(o), gesto: gestoDe(D.pose), dormindo, sentado: CATALOGO[o.tipo].conforto, cada: dormindo ? zzz(r) : D.pose === 'banho' ? bolhas(r) : null } };
    r.b.peca(null);
    yield* depoisDe(r, A, o);
    yield* sairDaVaga(r);
  }
  /** a ação que o jogador mandou dura o tempo dela (a TV não desliga porque a diversão encheu); dormir acaba com a energia cheia */
  const ateDe = (A, D) => A.doJogador && D.ate !== 'energia' ? null : D.ate;
  const gestoDe = pose => ({ dormindo: null, sentado: null, banheira: null, cochilo: 'cochilo' }[pose] ?? pose);
  const zzz = r => { let t = 0; return h => { t += h; if (t > 0.35){ t = 0; J.ui.emote(r.b, 'z'); } }; };
  const bolhas = r => { let t = 0; return h => { t += h; if (t > 0.12){ t = 0; J.ui.emote(r.b, '🫧'); } }; };
  /** o que algumas ações fazem no fim */
  function* depoisDe(r, A, o){
    if (A.acao === 'emprego' || A.acao === 'jornal') J.ui.ofertasDeEmprego(r.P);
    if (A.acao === 'visual') J.ui.escolherVisual(r.P);
    if (A.acao === 'contas') pagarContas(r);
    if (A.acao === 'privada' && Math.random() < 0.6) J.ui.emote(r.b, '🚽');
    if (A.acao === 'limpar' && o){ S().objetos = S().objetos.filter(x => x.id !== o.id); J.casaMudou(true); J.ui.emote(r.b, '✨'); }
    if (A.acao === 'pizza'){ S().pizzas.push({ chega: S().min + PIZZA.espera, porco: r.P.id }); J.ui.aviso(`A pizza chega em ${PIZZA.espera} minutos.`); }
    if (A.acao === 'ligar') J.ui.emote(r.b, '💬');
    yield { minutos: 0 };
  }
  function* telefonar(r, A){
    const o = objeto(A.obj); if (!o) return;
    const V = pegarVaga(r, o); if (!V){ fala(r, 'Está ocupado.'); return; }
    if (!(yield* entrar(r, o, V))) return;
    const D = ACOES[A.acao];
    if (D.custo && !pagar(D.custo, D.nome)){ fala(r, 'Não tenho dinheiro...'); return; }
    r.b.peca('fone');
    const amigo = sorteio(AMIGOS_DE_FORA);
    fala(r, A.acao === 'pizza' ? 'Alô? Uma pizza de milho, por favor!' : `Alô, ${amigo.replace(/^(o|a) /, '')}!`);
    let t = 0;
    yield { fazer: { dur: D.dur, ef: D.ef, gesto: 'telefone', cada: h => { t += h; if (A.acao === 'ligar' && t > 0.18){ t = 0; J.ui.emote(r.b, sorteio(PAPO)); } } } };
    r.b.peca(null);
    yield* depoisDe(r, A, o);
  }

  // a refeição: geladeira, fogão e a mesa (ou de pé)
  function* refeicao(r, A){
    const gel = objeto(A.obj) || maisPerto(r, 'geladeira'), fogao = maisPerto(r, 'fogao');
    if (!gel || !fogao){ fala(r, 'Preciso de geladeira e fogão.'); return; }
    if (!pagar(ACOES.refeicao.custo, 'Mercado')){ fala(r, 'Não tenho dinheiro para o mercado...'); return; }
    let V = pegarVaga(r, gel); if (!V){ fala(r, 'A geladeira está ocupada.'); return; }
    if (!(yield* entrar(r, gel, V))) return;
    yield { minutos: 4, gesto: 'geladeira' };
    soltarVagas(r);
    V = pegarVaga(r, fogao); if (!V){ fala(r, 'O fogão está ocupado.'); return; }
    if (!(yield* entrar(r, fogao, V))) return;
    J.ui.emote(r.b, '🍳');
    yield { fazer: { dur: Math.max(12, 25 - r.P.hab.culinaria), gesto: 'cozinhar', ef: { culinaria: 0.6 }, cada: fumaca(r) } };
    soltarVagas(r);
    r.b.peca('prato');
    const bonus = 1 + r.P.hab.culinaria * 0.06;
    yield* comer(r, { ...ACOES.refeicao.ef }, 22, bonus);
  }
  const fumaca = r => { let t = 0; return h => { t += h; if (t > 0.15){ t = 0; J.ui.emote(r.b, '♨️'); } }; };
  /** come sentado à mesa (uma cadeira com a mesa na frente), num assento, ou de pé onde está */
  function* comer(r, ef, dur, q = 1){
    const lugar = acharAssento(r, o => o.tipo === 'cadeira' && mesaNaFrente(o)) || acharAssento(r, o => ['cadeira', 'sofa', 'poltrona'].includes(o.tipo));
    if (lugar){
      const [o, V] = lugar;
      if (!(yield* entrar(r, o, V))){ soltarVagas(r); }
    }
    r.b.peca('prato');
    yield { fazer: { dur, ef, q, gesto: 'comer', sentado: r.b.modo === 'senta' ? 30 : 0 } };
    r.b.peca(null);
    if (Math.random() < 0.5) J.ui.emote(r.b, sorteio(['😋', '❤️', '🍽️']));
    yield* sairDaVaga(r);
  }
  function* comerPizza(r){
    const cx = objeto(S().objetos.find(o => o.tipo === 'caixaCorreio')?.id);
    if (cx){ const V = pegarVaga(r, cx); if (V && (yield* entrar(r, cx, V))){ yield { minutos: 2, gesto: 'esperar' }; soltarVagas(r); } }
    J.ui.emote(r.b, '🍕');
    yield* comer(r, ACOES.comerPizza.ef, ACOES.comerPizza.dur);
  }
  function soltarVagas(r){ for (const [k, v] of vagas) if (v === r.P.id) vagas.delete(k); r.b.levantar(); }
  function maisPerto(r, tipo){
    let m = null, d = Infinity;
    for (const o of S().objetos) if (o.tipo === tipo){ const [x, z] = centro(o), e = Math.hypot(x - r.b.pos.x, z - r.b.pos.y); if (e < d){ d = e; m = o; } }
    return m;
  }
  function mesaNaFrente(o){
    const [V] = vagasNoMundo(o), fx = Math.round(Math.sin(V.ang)), fz = Math.round(Math.cos(V.ang));
    const dono = J.mapa.ocupante(o.x + fx, o.z + fz);
    return dono >= 0 && objeto(dono)?.tipo === 'mesa';
  }
  /** o assento livre mais perto que passa no filtro: [móvel, vaga] (já reservada) */
  function acharAssento(r, filtro){
    const cand = [];
    for (const o of S().objetos) if (filtro(o)) for (const V of vagasNoMundo(o)) if (V.modo === 'senta' && livreVaga(o, V.i, r.P.id) && V.acesso.length) cand.push([o, V, Math.hypot(V.p[0] - r.b.pos.x, V.p[1] - r.b.pos.y)]);
    cand.sort((a, b) => a[2] - b[2]);
    for (const [o, V] of cand){ if (rota(J.mapa, [r.b.pos.x, r.b.pos.y], V.acesso)){ vagas.set(o.id + ':' + V.i, r.P.id); return [o, V]; } }
    return null;
  }
  // a TV: num assento virado para ela, ou de pé na frente
  function* assistir(r, A){
    const tv = objeto(A.obj); if (!tv) return;
    const [tx, tz] = centro(tv);
    const lugar = acharAssento(r, o => ['sofa', 'poltrona', 'cadeira'].includes(o.tipo) && vagasNoMundo(o).some(V => {
      const dx = tx - V.p[0], dz = tz - V.p[1], d = Math.hypot(dx, dz);
      return d < 7 && d > 1 && Math.cos(Math.atan2(dx, dz) - V.ang) > 0.8 && seVe(V.p, [tx, tz]);
    }));
    let ok;
    if (lugar) ok = yield* entrar(r, lugar[0], lugar[1]);
    else { const V = pegarVaga(r, tv); if (!V){ fala(r, 'Não tem lugar para ver TV.'); return; } ok = yield* entrar(r, tv, V); }
    if (!ok) return;
    r.tela = tv.id; ligados.add(tv.id);
    const D = ACOES.tv;
    let t = 0;
    yield { fazer: { dur: D.dur, ate: ateDe(A, D), ef: D.ef, q: qDe(tv), gesto: 'tv', sentado: lugar ? CATALOGO[lugar[0].tipo].conforto : 0, cada: h => { t += h; if (t > 0.5){ t = 0; if (Math.random() < 0.4) J.ui.emote(r.b, sorteio(['😂', '📺', '😮', '❤️'])); } } } };
    yield* sairDaVaga(r);
  }
  /** dá para ver de um ponto ao outro sem parede nem janela no meio (a TV do outro lado da parede não vale) */
  function seVe(a, b){
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4);
    let px = Math.floor(a[0]), pz = Math.floor(a[1]);
    for (let i = 1; i <= n; i++){
      const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), z = Math.floor(a[1] + (b[1] - a[1]) * i / n);
      if (x === px && z === pz) continue;
      if (x !== px && J.mapa.fecha(arestaEntre(px, pz, x, pz))) return false;
      if (z !== pz && J.mapa.fecha(arestaEntre(x, pz, x, z))) return false;
      px = x; pz = z;
    }
    return true;
  }
  function* sentar(r, A){
    const o = objeto(A.obj); if (!o) return;
    const V = pegarVaga(r, o); if (!V){ fala(r, 'Está ocupado.'); return; }
    if (!(yield* entrar(r, o, V))) return;
    const D = ACOES[A.acao];
    yield { fazer: { dur: D.dur, ate: ateDe(A, D), ef: D.ef, gesto: gestoDe(D.pose), dormindo: D.pose === 'cochilo', sentado: CATALOGO[o.tipo].conforto, cada: D.pose === 'cochilo' ? zzz(r) : null } };
    yield* sairDaVaga(r);
  }
  function* irAte(r, A){
    J.mundo.marcar(A.ponto[0] + 0.5, A.ponto[1] + 0.5);
    const ok = yield { ir: [A.ponto] };
    if (!ok) fala(r, 'Não dá para ir aí.');
  }

  // ---- o social ----
  function* social(r, A){
    const t = vivo(A.alvo), D = SOCIAIS[A.acao];
    if (!t || t.fora){ fala(r, 'Não está em casa.'); return; }
    if (t.atual && (t.atual.doJogador || t.atual.fixa) && t.atual.tipo !== 'esperarSocial'){ fala(r, `${t.P.nome} está ocupado.`); return; }
    if (t.dormindo){ fala(r, `${t.P.nome} está dormindo.`); return; }
    // o outro para e espera
    const marca = { solto: false };
    if (t.atual) cancelar(t, t.atual);
    const espera = novaAcao(t, { tipo: 'esperarSocial', nome: 'Esperando ' + r.P.nome, icone: '💬', fixa: true, doJogador: false, fazer: function* (tt){ tt.b.olharPara(r.b.pos.x, r.b.pos.y); while (!marca.solto) yield { minutos: 1 }; } });
    t.fila.unshift(espera);
    passoAcao(t, 0);
    try {
      const tx = Math.floor(t.b.pos.x), tz = Math.floor(t.b.pos.y);
      const viz = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dz]) => [tx + dx, tz + dz]).filter(([x, z]) => J.mapa.podeIr(tx, tz, x, z));
      const ok = yield { ir: viz };
      if (!ok || t.atual !== espera){ fala(r, 'Não consigo chegar perto.'); return; }
      r.b.olharPara(t.b.pos.x, t.b.pos.y); t.b.olharPara(r.b.pos.x, r.b.pos.y);
      // o abraço e as cócegas pedem amizade: sem ela, o outro recusa
      if (D.precisa && (t.P.amizade[r.P.id] ?? 0) < D.precisa){
        fala(t, sorteio(['Que isso?!', 'Ei, calma lá!', 'Agora não!']));
        t.b.gesto = 'bravo'; r.b.gesto = 'esperar';
        yield { minutos: 4, gesto: 'esperar' };
        mudarAmizade(r, t, -5); aplicar(r.P.nec, { social: -10 }, 1);
        return;
      }
      const g1 = { conversar: 'conversar', piada: 'conversar', abracar: 'abracar', cocegas: 'cocegas' }[A.acao];
      const g2 = { conversar: 'ouvir', piada: 'rir', abracar: 'abracar', cocegas: 'rir' }[A.acao];
      let tt = 0, vez = 0;
      if (A.acao === 'abracar'){ const d = 0.5; const ang = Math.atan2(t.b.pos.x - r.b.pos.x, t.b.pos.y - r.b.pos.y); yield { andar: [t.b.pos.x - Math.sin(ang) * d, t.b.pos.y - Math.cos(ang) * d] }; J.ui.emote(r.b, '❤️'); }
      t.b.gesto = g2;
      yield { fazer: { dur: D.dur, ef: D.ef, gesto: g1, enquanto: () => t.atual === espera, cada: h => {
        aplicar(t.P.nec, D.ef, h);
        tt += h;
        if (tt > 0.12){ tt = 0; vez++; const quem = vez % 2 ? r : t; J.ui.emote(quem.b, A.acao === 'piada' && vez % 2 === 0 ? '😂' : A.acao === 'cocegas' ? '😆' : sorteio(PAPO)); }
        if (A.acao === 'piada' || A.acao === 'cocegas'){ if (Math.random() < h * 6) t.b.pular(); }
      } } };
      const [a, b] = D.amizade, v = a + Math.random() * (b - a);
      mudarAmizade(r, t, v);
      if (v < 0){ fala(t, sorteio(['Não teve graça.', 'Hmpf.'])); t.b.gesto = 'bravo'; }
      else if (v > (a + b) / 2 && Math.random() < 0.5) J.ui.emote(t.b, '❤️');
      if (Math.random() < 0.3) treinar(r.P, 'carisma', 0.15);
    } finally {
      marca.solto = true;
    }
  }
  function mudarAmizade(r, t, v){
    r.P.amizade[t.P.id] = Math.max(-100, Math.min(100, (r.P.amizade[t.P.id] ?? 0) + v));
    t.P.amizade[r.P.id] = Math.max(-100, Math.min(100, (t.P.amizade[r.P.id] ?? 0) + v * 0.85));
    J.ui.painelMudou();
  }

  // ---- o trabalho ----
  function* trabalhar(r, A){
    const E = r.P.emprego, C = CARREIRAS[E.carreira], cargo = C.cargos[E.cargo];
    fala(r, sorteio(['Fui trabalhar!', 'Até mais tarde!', `Indo para o ${C.nome}!`]));
    r.b.acenar();
    // anda até a calçada e some no fim da rua
    const calcada = [];
    for (let x = W - 4; x < W; x++) calcada.push([x, HT - 1]);
    const ok = yield { ir: calcada };
    if (ok) yield { andar: SAIDA };
    // o desempenho do dia vem do humor na saída
    const hu = humor(r.P.nec);
    r.fora = true; r.b.g.visible = false; r.b.colocar(...SAIDA);
    J.ui.aviso(`${r.P.nome} foi para o ${C.nome}.`);
    J.ui.painelMudou();
    const fim = Math.floor(S().min / 1440) * 1440 + cargo.ate * 60;
    yield { fazer: { dur: Math.max(1, fim - S().min), ef: {}, gesto: null, enquanto: () => S().min < fim } };
    // a volta
    r.fora = false; r.b.g.visible = true;
    for (const n in TRABALHO) if (n in r.P.nec) r.P.nec[n] = limita(r.P.nec[n] + TRABALHO[n]);
    receber(cargo.salario, `Salário (${cargo.nome})`);
    E.dias++; E.ultimo = Math.floor(S().min / 1440);
    E.desempenho = Math.max(-100, Math.min(100, E.desempenho + hu / 100 * 22 + r.P.hab[C.hab] * 0.8 + 4));
    let msg = `${r.P.nome} voltou do trabalho e ganhou ${fmt(cargo.salario)}.`;
    const prox = C.cargos[E.cargo + 1];
    if (E.desempenho >= 100 && prox){
      if (r.P.hab[C.hab] >= prox.pede){ E.cargo++; E.desempenho = 10; msg = `${r.P.nome} foi promovido a ${prox.nome}! Agora ganha ${fmt(prox.salario)} por dia.`; J.ui.aviso(msg, 'grande'); msg = null; r.b.pular(); }
      else if (E.dias % 3 === 0) J.ui.aviso(`Para ser ${prox.nome}, ${r.P.nome} precisa de ${HABILIDADES[C.hab].nome} ${prox.pede}.`);
      E.desempenho = Math.min(E.desempenho, 100);
    }
    if (E.desempenho <= -100){ r.P.emprego = null; J.ui.aviso(`${r.P.nome} foi demitido do ${C.nome}...`, 'ruim'); msg = null; }
    if (msg) J.ui.aviso(msg, 'bom');
    J.ui.painelMudou();
    r.b.colocar(...SAIDA);
    yield { andar: [W - 1.5, HT - 0.5] };
    yield { minutos: 1, gesto: null };
    r.b.acenar();
  }
  function irTrabalhar(r){
    if (r.atual?.tipo === 'trabalho' || r.fila.some(a => a.tipo === 'trabalho')) return;
    cancelarTudo(r, false);
    if (r.atual) cancelar(r, r.atual);
    const C = CARREIRAS[r.P.emprego.carreira];
    r.fila.unshift(novaAcao(r, { tipo: 'trabalho', nome: 'Trabalhar no ' + C.nome, icone: C.icone, fixa: true, doJogador: true, fazer: trabalhar, aoCancelar: () => faltou(r) }));
    J.ui.filaMudou();
  }
  function faltou(r){
    const E = r.P.emprego; if (!E) return;
    if (r.fora){ r.fora = false; r.b.g.visible = true; }
    E.desempenho -= 30; E.ultimo = Math.floor(S().min / 1440);
    J.ui.aviso(`${r.P.nome} faltou ao trabalho. O chefe não gostou.`, 'ruim');
  }

  // ---- dinheiro ----
  function pagar(v, oque){
    if (S().dinheiro < v){ J.ui.aviso(`Dinheiro insuficiente para ${oque.toLowerCase()}.`, 'ruim'); return false; }
    S().dinheiro -= v; S().stats.gasto += v; J.ui.dinheiro(-v); return true;
  }
  function receber(v){ S().dinheiro += v; S().stats.ganho += v; J.ui.dinheiro(v); }
  function pagarContas(r){
    const total = S().contas.reduce((s, c) => s + c.valor, 0);
    if (!total){ fala(r, 'Nenhuma conta para pagar.'); return; }
    if (S().dinheiro < total){ fala(r, 'O dinheiro não dá...'); J.ui.aviso(`As contas somam ${fmt(total)}, e a família tem ${fmt(S().dinheiro)}.`, 'ruim'); return; }
    S().dinheiro -= total; S().stats.gasto += total; S().contas = []; J.ui.dinheiro(-total);
    J.ui.aviso(`Contas pagas: ${fmt(total)}.`, 'bom');
  }

  // ---- o livre-arbítrio ----
  function disponivel(r, o, k){
    const D = ACOES[k], M = CATALOGO[o.tipo];
    if (k === 'refeicao' && !S().objetos.some(x => x.tipo === 'fogao')) return 'Precisa de um fogão.';
    if (k === 'refeicao' && !S().objetos.some(x => x.tipo === 'geladeira')) return 'Precisa de uma geladeira.';
    if (D.custo && S().dinheiro < D.custo) return `Custa ${fmt(D.custo)}.`;
    if (k === 'contas' && !S().contas.length) return 'Nenhuma conta para pagar.';
    if (k === 'pizza' && S().pizzas.length) return 'A pizza já está a caminho.';
    if ((k === 'dormir') && r.P.nec.energia > 92) return 'Sem sono.';
    if (k === 'cochilar' && r.P.nec.energia > 85) return 'Sem sono.';
    if (k === 'emprego' && r.P.emprego) return null;
    if (M.vagas.length && !M.vagas.some((_, i) => livreVaga(o, i, r.P.id))) return 'Ocupado.';
    return null;
  }
  /** a ação de um móvel com o gerador certo */
  function defDe(o, k){
    const D = ACOES[k], fazer = k === 'refeicao' ? refeicao : k === 'tv' ? assistir : k === 'ligar' || k === 'pizza' ? telefonar : k === 'sentar' || k === 'cochilarSofa' ? sentar : usar;
    return { tipo: 'objeto', obj: o.id, acao: k, nome: D.nome, icone: CATALOGO[o.tipo].icone || iconeDe(k), fazer };
  }
  function defSocial(alvo, k){ const t = vivo(alvo); return { tipo: 'social', alvo, acao: k, nome: `${SOCIAIS[k].nome} com ${t?.P.nome}`, icone: '💬', fazer: social }; }
  function escolherSozinho(r){
    const n = r.P.nec, cand = [];
    for (const o of S().objetos){
      const M = CATALOGO[o.tipo];
      for (const k of M.acoes){
        const D = ACOES[k]; if (!D.anuncio || !Object.keys(D.anuncio).length || k === 'pizza') continue;
        if (disponivel(r, o, k)) continue;
        const [x, z] = centro(o), dist = Math.hypot(x - r.b.pos.x, z - r.b.pos.y);
        let an = D.anuncio;
        // dormir é de noite (ou de dia, só muito cansado); cochilar, só de dia e cansado
        const hora = (S().min % 1440) / 60, noite = hora >= 21 || hora < 6;
        if (k === 'dormir' && !(noite && n.energia < 85) && n.energia > 35) continue;
        if (k === 'dormir' && noite) an = { energia: 100, conforto: 20 };
        if ((k === 'cochilar' || k === 'cochilarSofa') && (noite || n.energia > 55)) continue;
        cand.push([nota(n, an, dist, M.q || 1), () => defDe(o, k)]);
      }
    }
    for (const t of lista()) if (t !== r && !t.fora && !t.dormindo && !(t.atual && (t.atual.doJogador || t.atual.fixa))){
      for (const k in SOCIAIS){
        if (SOCIAIS[k].precisa && (t.P.amizade[r.P.id] ?? 0) < SOCIAIS[k].precisa) continue;
        cand.push([nota(n, SOCIAIS[k].anuncio, Math.hypot(t.b.pos.x - r.b.pos.x, t.b.pos.y - r.b.pos.y)), () => defSocial(t.P.id, k)]);
      }
    }
    cand.sort((a, b) => b[0] - a[0]);
    const top = cand.slice(0, 3).filter(c => c[0] > 3);
    if (!top.length){ vagar(r); return; }
    const soma = top.reduce((s, c) => s + c[0], 0);
    let x = Math.random() * soma;
    for (const c of top){ x -= c[0]; if (x <= 0){ mandar(r.P.id, c[1](), false); return; } }
  }
  /** sem nada para fazer: dá uns passos ou espera */
  function vagar(r){
    if (Math.random() < 0.5){ mandar(r.P.id, { tipo: 'esperar', nome: 'À toa', icone: '🐷', fazer: function* (){ yield { minutos: 10 + Math.random() * 15, gesto: 'esperar' }; } }, false); return; }
    const x0 = Math.floor(r.b.pos.x), z0 = Math.floor(r.b.pos.y);
    for (let i = 0; i < 8; i++){
      const x = x0 + Math.round((Math.random() - 0.5) * 6), z = z0 + Math.round((Math.random() - 0.5) * 6);
      if (noLote(x, z) && J.mapa.livre(x, z)){ mandar(r.P.id, { tipo: 'ir', ponto: [x, z], nome: 'Passear', icone: '👣', fazer: function* (rr){ yield { ir: [[x, z]] }; yield { minutos: 5, gesto: 'esperar' }; void rr; } }, false); return; }
    }
  }

  // ---- o que acontece sozinho: acidentes, reclamações ----
  function emergencias(r){
    const n = r.P.nec;
    if (n.bexiga <= 0){
      cancelarTudo(r, false); if (r.atual) cancelar(r, r.atual);
      n.bexiga = 100; n.higiene = limita(n.higiene - 45);
      const x = Math.floor(r.b.pos.x), z = Math.floor(r.b.pos.y);
      if (noLote(x, z) && !S().objetos.some(o => pegada(o.tipo, o.x, o.z, o.rot).some(([a, b]) => a === x && b === z))){ S().objetos.push({ id: S().proxId++, tipo: 'poca', x, z, rot: 0 }); J.casaMudou(true); }
      fala(r, sorteio(['Ops...', 'Não deu tempo!', 'Que vergonha!']));
      J.ui.aviso(`${r.P.nome} não chegou ao banheiro a tempo.`, 'ruim');
      r.fila.unshift(novaAcao(r, { tipo: 'acidente', nome: 'Que vergonha!', icone: '😳', fixa: true, doJogador: true, fazer: function* (){ yield { minutos: 10, gesto: 'bravo' }; } }));
    } else if (n.energia <= 0){
      cancelarTudo(r, false); if (r.atual) cancelar(r, r.atual);
      J.ui.aviso(`${r.P.nome} dormiu no chão de cansaço.`, 'ruim');
      r.fila.unshift(novaAcao(r, { tipo: 'desmaio', nome: 'Dormindo no chão', icone: '💤', fixa: true, doJogador: true, fazer: function* (rr){ rr.b.deitar(0.02, rr.b.ang); yield { fazer: { dur: 240, ef: { energia: 9, conforto: -10 }, dormindo: true, gesto: null, enquanto: () => rr.P.nec.energia < 35, cada: zzz(rr) } }; } }));
    } else if (n.fome <= 0){
      cancelarTudo(r, false); if (r.atual) cancelar(r, r.atual);
      n.fome = 18;
      J.ui.aviso(`${r.P.nome} desmaiou de fome! Ponha comida na geladeira e faça ele comer.`, 'ruim');
      r.fila.unshift(novaAcao(r, { tipo: 'desmaio', nome: 'Desmaiado de fome', icone: '😵', fixa: true, doJogador: true, fazer: function* (rr){ rr.b.deitar(0.02, rr.b.ang); yield { fazer: { dur: 60, ef: { energia: -2 }, gesto: null } }; } }));
    }
    // a reclamação: uma necessidade baixa, no máximo uma por hora do jogo
    if (S().min - r.reclamou > 60 && !r.dormindo){
      const baixa = LISTA_NEC.filter(k => n[k] < RECLAMA).sort((a, b) => n[a] - n[b])[0];
      if (baixa){ r.reclamou = S().min; fala(r, sorteio(NECESSIDADES[baixa].reclama)); J.ui.emote(r.b, NECESSIDADES[baixa].icone); }
    }
  }

  // ---- o relógio ----
  let ultimoMin = -1;
  function porMinuto(){
    const s = S(), dia = Math.floor(s.min / 1440) + 1, m = s.min % 1440;
    // as contas
    if (s.min >= s.proxContas){
      const valor = Math.round(CONTAS.fixo + valorDaCasa(s) * CONTAS.parte);
      s.contas.push({ valor, chegou: s.min }); s.proxContas += CONTAS.cada * 1440;
      J.ui.aviso(`Chegaram as contas: ${fmt(valor)}. Pague na caixa de correio.`);
    }
    for (const c of [...s.contas]) if (s.min - c.chegou > CONTAS.prazo * 1440) cobranca(c);
    // a pizza
    for (const p of [...s.pizzas]) if (s.min >= p.chega){
      s.pizzas = s.pizzas.filter(x => x !== p);
      const r = vivo(p.porco) || lista().find(x => !x.fora);
      J.ui.aviso('A pizza chegou! 🍕', 'bom');
      if (r && !r.fora) mandar(r.P.id, { tipo: 'pizza', nome: 'Comer pizza', icone: '🍕', fazer: comerPizza }, true);
    }
    // o trabalho
    for (const r of lista()){
      const E = r.P.emprego; if (!E || !diaDeTrabalho(dia)) continue;
      const cargo = CARREIRAS[E.carreira].cargos[E.cargo], hoje = Math.floor(s.min / 1440);
      if (E.ultimo === hoje) continue;
      if (m === cargo.de * 60 - TRABALHO.aviso) J.ui.aviso(`${r.P.nome} trabalha às ${cargo.de}h.`);
      if (m >= cargo.de * 60 && m < cargo.ate * 60 && !r.fora) irTrabalhar(r);
    }
  }
  function cobranca(c){
    const s = S();
    const vendaveis = s.objetos.filter(o => !CATALOGO[o.tipo].fixo).sort((a, b) => CATALOGO[b.tipo].preco - CATALOGO[a.tipo].preco);
    const leva = vendaveis.find(o => CATALOGO[o.tipo].preco * REVENDA >= c.valor) || vendaveis[0];
    s.contas = s.contas.filter(x => x !== c);
    if (leva){
      s.objetos = s.objetos.filter(o => o !== leva);
      for (const r of lista()) if (r.atual?.obj === leva.id) cancelar(r, r.atual);
      J.casaMudou(true);
      J.ui.aviso(`A cobrança levou ${CATALOGO[leva.tipo].nome} pela conta atrasada de ${fmt(c.valor)}.`, 'ruim');
    }
  }

  return {
    montar, vivo, lista, mandar, cancelar, ligados, registro, defDe, defSocial, disponivel, pagar, receber,
    /** dt em minutos do jogo, dtReal em segundos */
    passo(dt, dtReal){
      const s = S();
      if (dt > 0){
        s.min += dt;
        const agora = Math.floor(s.min);
        if (agora !== ultimoMin){ for (let m = Math.max(ultimoMin + 1, agora - 30); m <= agora; m++){ const g = s.min; s.min = m; porMinuto(); s.min = g; } ultimoMin = agora; }
        for (const r of R.values()){
          if (!r.fora) decair(r.P.nec, dt / 60, { dormindo: r.dormindo, sentado: r.sentado });
          passoAcao(r, dt);
          if (!r.atual && !r.fila.length && !r.fora){
            r.ocioso += dt;
            if (s.opcoes.autonomia && r.ocioso > 2){ r.ocioso = 0; escolherSozinho(r); }
          }
          if (!r.fora) emergencias(r);
        }
      }
      for (const r of R.values()){ r.b.atualizar(dt, dtReal); r.P.pos = [r.b.pos.x, r.b.pos.y]; r.P.ang = r.b.ang; }
    },
    /** todo mundo dormindo ou no trabalho (para acelerar o tempo) */
    todosParados: () => lista().every(r => r.fora || r.dormindo),
    /** a casa mudou: quem ficou dentro de um móvel ou parede sai para o chão livre */
    casaMudou(){
      for (const r of R.values()){
        if (r.fora) continue;
        const x = Math.floor(r.b.pos.x), z = Math.floor(r.b.pos.y);
        if (r.b.modo === 'pe' && !J.mapa.livre(x, z)){ const [a, b] = J.mapa.livreMaisPerto(x, z); r.b.colocar(a + 0.5, b + 0.5); }
      }
    },
    /** largar tudo (ao entrar no Construir ou no Comprar o tempo para, mas as vagas de móveis mexidos somem) */
    largarMovel(id){ for (const r of R.values()) if (r.atual?.obj === id) cancelar(r, r.atual); },
    acoesDoMovel(id, o){
      const r = vivo(id); if (!r) return [];
      return CATALOGO[o.tipo].acoes.map(k => ({ k, nome: ACOES[k].nome, motivo: disponivel(r, o, k), def: () => defDe(o, k) }));
    },
    acoesSociais(id, alvo){
      const r = vivo(id), t = vivo(alvo); if (!r || !t) return [];
      return Object.keys(SOCIAIS).map(k => ({ k, nome: SOCIAIS[k].nome, motivo: t.fora ? 'Está no trabalho.' : null, def: () => defSocial(alvo, k) }));
    },
    irAte(id, x, z){ return mandar(id, { tipo: 'ir', ponto: [x, z], nome: 'Ir até aqui', icone: '👣', fazer: irAte }); },
    tileKey,
  };
}

const ICONES = { lanche: '🥪', refeicao: '🍲', sentar: '🪑', dormir: '🛏️', cochilar: '😴', cochilarSofa: '😴', privada: '🚽', banho: '🚿', banheira: '🛁', lavarMaos: '🧼', tv: '📺', dancar: '💃', ligar: '📞', pizza: '🍕', jogarPc: '🎮', emprego: '💼', estudarLogica: '💻', xadrez: '♟️', ler: '📖', estudarCulinaria: '📗', discurso: '🎤', visual: '👕', jornal: '📰', contas: '🧾', limpar: '🧽' };
export const iconeDe = k => ICONES[k] || '•';
