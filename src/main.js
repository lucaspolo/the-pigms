// The Pigms: monta a tela inicial (criar a família ou continuar), o jogo (o palco, o lote, os porquinhos, a interface e
// a entrada) e o laço. O J é o jogo vivo que todos os sistemas recebem.
// só o alfabeto latino (o português cabe nele): o jogo fica leve
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-700.css';
import './estilo/jogo.css';
import { criarCena } from './jogo/cena.js';
import { criarMundo } from './jogo/mundo.js';
import { criarViver } from './jogo/viver.js';
import { criarConstruir } from './jogo/construir.js';
import { criarComprar } from './jogo/comprar.js';
import { criarInterface } from './jogo/interface.js';
import { criarEntrada } from './jogo/entrada.js';
import { retrato } from './jogo/retratos.js';
import { novoJogo, carregar, salvar } from './nucleo/estado.js';
import { Mapa, W, HT } from './nucleo/lote.js';
import { CHAVE_SAVE, VELOCIDADES, SALDO_INICIAL, CATALOGO } from './nucleo/dados.js';
import { FAMILIA_JOLI, CORES_MACACAO, modeloDe } from './render/porquinhos.js';
import { fmt } from './jogo/viver.js';

const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let J = null;

function lerSave(){ try { return carregar(localStorage.getItem(CHAVE_SAVE)); } catch { return null; } }

// ---- a tela inicial ----
function telaInicial(){
  const S0 = lerSave();
  const ini = $('#inicio'); ini.hidden = false;
  const escolhidos = [{ nome: 'Ed', modelo: 'ed' }];
  let casinha = true;
  function desenhar(){
    ini.innerHTML = `<div class="capa painel">
      <h1>The Pigms</h1><p class="sub">A vida dos porquinhos da Joli, do seu jeito.</p>
      ${S0 ? `<button class="grande" data-continuar>Continuar: ${esc(S0.familia)} · ${fmt(S0.dinheiro)}</button><p class="ou">ou comece uma família nova</p>` : ''}
      <label class="campo">Nome da família <input id="nomeFamilia" maxlength="30" value="Família Joli"></label>
      <p class="rotulo">Escolha até 4 porquinhos <small>(${escolhidos.length}/4)</small></p>
      <div class="escolha">${Object.entries(FAMILIA_JOLI).map(([k, F]) => `<button class="porq ${escolhidos.some(e => e.modelo === k && !e.cor) ? 'ativo' : ''}" data-mod="${k}" title="${esc(F.sobre)}"><img src="${retrato(F)}" alt=""><b>${F.nome}</b></button>`).join('')}
        <button class="porq novo" data-novo title="Um porquinho novo, de macacão da cor que quiser"><span>＋</span><b>Novo</b></button></div>
      <div class="lista">${escolhidos.map((e, i) => `<span class="chip">${esc(e.nome)}${e.cor != null ? `<i style="background:#${e.cor.toString(16).padStart(6, '0')}"></i>` : ''}<button data-tirar="${i}" title="Tirar">✕</button></span>`).join('')}</div>
      <p class="rotulo">Onde morar</p>
      <div class="onde"><button data-casa="1" class="${casinha ? 'ativo' : ''}">🏠 <b>Casinha pronta</b><small>Sala, cozinha, quarto e banheiro mobiliados (uns P$ 9 mil do saldo)</small></button>
        <button data-casa="0" class="${!casinha ? 'ativo' : ''}">🌱 <b>Terreno vazio</b><small>Construa tudo do zero com ${fmt(SALDO_INICIAL)}</small></button></div>
      <button class="grande comecar" data-comecar ${escolhidos.length ? '' : 'disabled'}>Começar com ${fmt(SALDO_INICIAL)}</button>
    </div>`;
  }
  desenhar();
  ini.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const nome = $('#nomeFamilia')?.value;
    if (b.dataset.continuar != null){ ini.hidden = true; iniciar(S0); return; }
    if (b.dataset.mod){
      const k = b.dataset.mod, i = escolhidos.findIndex(x => x.modelo === k && x.cor == null);
      if (i >= 0) escolhidos.splice(i, 1); else if (escolhidos.length < 4) escolhidos.push({ nome: FAMILIA_JOLI[k].nome, modelo: k });
    }
    if (b.dataset.novo != null && escolhidos.length < 4){ novoPorquinho(p => { escolhidos.push(p); desenhar(); $('#nomeFamilia').value = nome; }); return; }
    if (b.dataset.tirar != null) escolhidos.splice(+b.dataset.tirar, 1);
    if (b.dataset.casa != null) casinha = b.dataset.casa === '1';
    if (b.dataset.comecar != null && escolhidos.length){
      ini.hidden = true;
      iniciar(novoJogo({ familia: (nome || 'Família Joli').trim() || 'Família Joli', porcos: escolhidos, casinha }));
      J.dicas();
      return;
    }
    desenhar(); $('#nomeFamilia').value = nome;
  };
}
function novoPorquinho(pronto){
  const j = $('#janela'), fundo = $('#fundoJanela');
  let cor = CORES_MACACAO[5];
  j.innerHTML = `<h2>Um porquinho novo</h2><div class="corpo"><label class="campo">Nome <input id="nomeNovo" maxlength="16" placeholder="Nome do porquinho"></label>
    <div class="previa"><img id="previaNovo" alt=""></div><div class="cores">${CORES_MACACAO.map((c, i) => `<button class="cor ${i === 5 ? 'ativo' : ''}" data-cor="${c}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div></div>
    <div class="botoes"><button data-ok>Pronto</button><button data-sair>Cancelar</button></div>`;
  const previa = () => { $('#previaNovo').src = retrato(modeloDe({ cor })); };
  previa();
  j.hidden = false; fundo.hidden = false;
  j.onclick = e => {
    const c = e.target.closest('[data-cor]'); if (c){ cor = +c.dataset.cor; for (const x of j.querySelectorAll('.cor')) x.classList.toggle('ativo', x === c); previa(); return; }
    if (e.target.closest('[data-ok]')){ const n = $('#nomeNovo').value.trim() || 'Porquinho'; j.hidden = true; fundo.hidden = true; j.onclick = null; pronto({ nome: n, modelo: null, cor }); }
    if (e.target.closest('[data-sair]')){ j.hidden = true; fundo.hidden = true; j.onclick = null; }
  };
}

// ---- o jogo ----
function iniciar(S){
  if (J){ J.trocar(S); return; }
  J = { S, modo: 'viver', vel: 1, velAntes: 1, acelerado: false, toque: matchMedia('(pointer: coarse)').matches, escolhido: S.porcos[0]?.id };
  J.cena = criarCena($('#tela'));
  J.mapa = new Mapa(S);
  J.ui = criarInterface(J);
  J.mundo = criarMundo(J.cena, J);
  J.viver = criarViver(J);
  J.construir = criarConstruir(J);
  J.comprar = criarComprar(J);
  J.modoParede = () => J.modo === 'viver' || J.modo === 'comprar' || J.modo === 'construir' ? J.S.opcoes.paredes : 'altas';
  J.salvar = () => { try { localStorage.setItem(CHAVE_SAVE, salvar(J.S)); } catch (e) { console.warn('salvar', e); } };
  /** a casa mudou (paredes, pisos, móveis): refaz a grade, o desenho e tira quem ficou preso */
  J.casaMudou = (soMoveis = false) => {
    J.mapa = new Mapa(J.S);
    if (!soMoveis) J.mundo.casaMudou(J.S); else J.mundo.paredesDeNovo(J.S);
    J.mundo.objetosMudaram(J.S);
    J.viver.casaMudou();
    J.salvar();
  };
  J.visualMudou = P => { const r = J.viver.vivo(P.id); if (r) r.b.montar(modeloDe(P)); J.salvar(); };
  J.velocidade = v => { if (J.modo !== 'viver') J.mudarModo('viver'); if (v === 0 && J.vel) J.velAntes = J.vel; J.vel = v; J.acelerado = false; };
  J.girar = d => { J.cena.girar(d); setTimeout(() => J.mundo.paredesDeNovo(J.S), 120); };
  J.zoom = f => { J.cena.cam.zoom = Math.max(3.5, Math.min(22, J.cena.cam.zoom * f)); J.cena.posicionar(); };
  J.limitarCamera = () => { const a = J.cena.cam.alvo; a.x = Math.max(-4, Math.min(W + 4, a.x)); a.z = Math.max(-4, Math.min(HT + 3, a.z)); J.cena.posicionar(); };
  J.trocarParedes = () => {
    const ordem = ['recortadas', 'altas', 'baixas'], o = J.S.opcoes;
    o.paredes = ordem[(ordem.indexOf(o.paredes) + 1) % 3];
    J.ui.aviso('Paredes ' + o.paredes, 'dica', 1.6); J.mundo.paredesDeNovo(J.S);
  };
  J.escolher = id => {
    if (J.escolhido === id){ const r = J.viver.vivo(id); if (r && !r.fora){ J.cena.cam.alvo.set(r.b.pos.x, 0, r.b.pos.y); J.limitarCamera(); } }
    J.escolhido = id;
    for (const r of J.viver.lista()) r.b.losango.visible = r.P.id === id;
    J.ui.filaMudou(); J.ui.painelMudou();
  };
  J.mudarModo = m => {
    if (m === J.modo) return;
    J.handler()?.sair?.();
    J.ui.fecharRoda();
    J.modo = m;
    J.mundo.grade(m !== 'viver');
    J.mundo.limparFantasma();
    J.mundo.paredesDeNovo(J.S);
    J.ui.modoMudou();
    if (m === 'construir') J.ui.aviso('Construir: o tempo fica parado.', 'dica', 2.2);
    if (m === 'comprar') J.ui.aviso('Comprar: o tempo fica parado.', 'dica', 2.2);
  };
  J.objetoTocado = ev => {
    if (!ev) return null;
    const h = J.cena.tocados(ev.clientX, ev.clientY, J.mundo.tocaveis());
    for (const x of h){ let o = x.object; while (o && o.userData.objeto == null) o = o.parent; if (o) return o.userData.objeto; }
    return null;
  };
  J.porcoTocado = ev => {
    const h = J.cena.tocados(ev.clientX, ev.clientY, J.viver.lista().filter(r => r.b.g.visible).map(r => r.b.g));
    for (const x of h){ let o = x.object; while (o && !o.userData.porco) o = o.parent; if (o) return o.userData.porco.id; }
    return null;
  };
  // o modo Viver: tocar num porquinho, num móvel ou no chão
  const viverH = {
    capturaArrasto: () => false,
    tocar(p, ev){
      J.ui.fecharRoda();
      const pid = J.porcoTocado(ev);
      if (pid != null){
        if (pid === J.escolhido || J.escolhido == null){ J.escolher(pid); return; }
        const alvo = J.viver.vivo(pid);
        const itens = [{ nome: 'Controlar ' + alvo.P.nome, icone: '🐷', acao: () => J.escolher(pid) }, ...J.viver.acoesSociais(J.escolhido, pid).map(a => ({ nome: a.nome, icone: { conversar: '💬', piada: '😂', abracar: '🤗', cocegas: '😆' }[a.k], motivo: a.motivo, acao: () => J.viver.mandar(J.escolhido, a.def()) }))];
        J.ui.roda(ev.clientX, ev.clientY, itens, alvo.P.nome);
        return;
      }
      const oid = J.objetoTocado(ev);
      if (oid != null && J.escolhido != null){
        const o = J.S.objetos.find(x => x.id === oid);
        const acoes = J.viver.acoesDoMovel(J.escolhido, o);
        if (acoes.length){ J.ui.roda(ev.clientX, ev.clientY, acoes.map(a => ({ nome: a.nome, icone: J.ui.iconeDe(a.k), motivo: a.motivo, acao: () => J.viver.mandar(J.escolhido, a.def()) })), CATALOGO[o.tipo].nome); return; }
      }
      if (p && J.escolhido != null){
        const x = Math.floor(p.x), z = Math.floor(p.z);
        if (J.mapa.livre(x, z)) J.viver.irAte(J.escolhido, x, z);
      }
    },
  };
  J.handler = () => J.modo === 'viver' ? viverH : J.modo === 'comprar' ? J.comprar : J.construir;
  J.trocar = S2 => {
    J.S = S2; J.mapa = new Mapa(S2); J.escolhido = null;
    J.viver.montar(); J.mundo.refazer(S2); J.ui.montarFamilia(); J.escolher(S2.porcos[0]?.id);
    J.cena.cam.alvo.set(W / 2 - 1, 0, HT / 2 - 0.5); J.cena.cam.zoom = Math.min(13, Math.max(8.5, 7.2 / (innerWidth / innerHeight))); J.cena.posicionar();
    J.modo = 'viver'; J.ui.modoMudou(); J.vel = 1; J.salvar();
  };
  J.novoJogo = () => { try { localStorage.removeItem(CHAVE_SAVE); } catch {} J.ui.fecharJanela(); telaInicial(); };

  J.entrada = criarEntrada(J, $('#tela'));
  J.ui.montarComprar(); J.ui.montarConstruir();
  J.trocar(S);
  J.dicas = () => {
    if (J.S.stats.dicas) return;
    J.S.stats.dicas = true;
    const nome = J.S.porcos[0]?.nome || 'o porquinho', vazio = !J.S.objetos.some(o => !CATALOGO[o.tipo].fixo);
    const D = vazio
      ? ['Terreno vazio! Vá ao 🔨 Construir e arraste para fazer o primeiro cômodo.', 'Depois, no 🛋️ Comprar: geladeira, cama, privada e chuveiro primeiro.', `Sem casa, ${nome} fica sem ter onde comer e dormir. O tempo para enquanto você constrói.`]
      : [`Toque num móvel para ver o que ${nome} pode fazer.`, 'Sem ordem sua, os porquinhos cuidam de si mesmos (o livre-arbítrio).', 'Emprego: leia o jornal na caixa de correio. As contas chegam lá também.'];
    D.forEach((t, i) => setTimeout(() => J.ui.aviso(t, 'dica', 6.5), 900 + i * 5200));
  };
  J.dicas();
  window.__pigms = J;
  window.__abriu = true;

  // o laço: a lógica em passos de no máximo meio minuto do jogo
  let antes = performance.now(), salvarEm = 0;
  function quadro(agora){
    const dtReal = Math.min(0.1, (agora - antes) / 1000); antes = agora;
    let vel = J.modo === 'viver' && $('#janela').hidden ? VELOCIDADES[J.vel] : 0;
    // todo mundo dormindo ou no trabalho: o tempo corre
    J.acelerado = J.modo === 'viver' && J.vel > 0 && J.S.opcoes.acelerar && J.viver.todosParados();
    if (J.acelerado) vel = Math.max(vel, VELOCIDADES[3]);
    let resta = vel * dtReal;
    if (resta > 0) while (resta > 0){ const p = Math.min(resta, 0.5); J.viver.passo(p, dtReal * p / (vel * dtReal)); resta -= p; }
    else J.viver.passo(0, dtReal);
    J.entrada.passo(dtReal);
    J.cena.passo(dtReal);
    const hora = (J.S.min % 1440) / 60;
    J.cena.luzDoDia(hora);
    J.mundo.passo(dtReal, J.S, J.viver.lista().map(r => r.b), J.viver.ligados);
    J.ui.atualizar();
    J.cena.desenhar();
    salvarEm += dtReal;
    if (salvarEm > 20){ salvarEm = 0; J.salvar(); }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  addEventListener('visibilitychange', () => { if (document.hidden) J.salvar(); });
  addEventListener('pagehide', () => J.salvar());
}

telaInicial();
