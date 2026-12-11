// A interface: o quadro do alto (dinheiro, relógio, velocidades), os modos, o painel da família com as necessidades, a
// fila de ações, o catálogo do Comprar, as ferramentas do Construir, o menu em roda, as janelas (empregos, visual,
// opções), os avisos, os balões de fala e os emojis que sobem.
import * as THREE from 'three';
import { NECESSIDADES, LISTA_NEC, HABILIDADES, CARREIRAS, CATALOGO, CATEGORIAS, PISOS, DIAS, diaDaSemana, ACOES, REVENDA, HAB_MAX, horasDoNivel, OBRA } from '../nucleo/dados.js';
import { humor, corDoHumor } from '../nucleo/necessidades.js';
import { valorDaCasa } from '../nucleo/lote.js';
import { modeloDe, CORES_MACACAO } from '../render/porquinhos.js';
import { retrato } from './retratos.js';
import { FERRAMENTAS } from './construir.js';
import { fmt, iconeDe } from './viver.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hhmm = min => { const m = Math.floor(min % 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const corCss = c => '#' + c.toString(16).padStart(6, '0');
const ICONE_MOVEL = { geladeira: '🧊', fogao: '🍳', bancada: '🗄️', mesa: '🍽️', cadeira: '🪑', privada: '🚽', chuveiro: '🚿', banheira: '🛁', pia: '🚰', cama: '🛏️', camaCasal: '🛏️', guardaRoupa: '👕', espelho: '🪞', sofa: '🛋️', poltrona: '💺', tv: '📺', som: '📻', telefone: '☎️', computador: '💻', xadrez: '♟️', estante: '📚', planta: '🪴', luminaria: '💡', estatua: '🗿', vasoFlor: '🌷', caixaCorreio: '📫', poca: '💧' };

export function criarInterface(J){
  const v3 = new THREE.Vector3();
  let aba = 'nec', ultimoPainel = 0, catAtual = 'cozinha';

  // ---- avisos ----
  function aviso(texto, tipo = '', seg = 4.5){
    const caixa = $('#avisos');
    if ([...caixa.children].some(a => a.textContent === texto)) return;
    const a = el('div', 'aviso ' + tipo); a.textContent = texto; caixa.append(a);
    while (caixa.children.length > 4) caixa.firstChild.remove();
    setTimeout(() => { a.classList.add('some'); setTimeout(() => a.remove(), 450); }, seg * 1000);
  }
  // ---- balões de fala e emojis ----
  const baloes = [];
  function falar(b, texto, seg = Math.min(5, Math.max(2.6, 1.6 + texto.length * 0.06))){
    for (const x of baloes) if (x.b === b && x.tipo === 'fala') x.fim = 0;
    const d = el('div', 'balao'); d.textContent = texto; $('#baloes').append(d);
    baloes.push({ b, d, fim: performance.now() + seg * 1000, tipo: 'fala', t0: performance.now() });
  }
  function emote(b, icone){
    const d = el('div', 'emote' + (icone === 'z' ? ' zzz' : '')); d.textContent = icone === 'z' ? 'z' : icone; $('#baloes').append(d);
    baloes.push({ b, d, fim: performance.now() + 1600, tipo: 'emote', t0: performance.now(), dx: (Math.random() - 0.5) * 24 });
  }
  let topoBaloes = 60;
  function moverBaloes(){
    const agora = performance.now(), cam = J.cena.camera;
    if (agora - (moverBaloes.t || 0) > 500){ moverBaloes.t = agora; const f = $('#fila').getBoundingClientRect(); topoBaloes = Math.max($('#hud').getBoundingClientRect().bottom, f.height ? f.bottom : 0); }
    for (let i = baloes.length - 1; i >= 0; i--){
      const x = baloes[i];
      if (agora >= x.fim || !x.b.g.visible){ x.d.remove(); baloes.splice(i, 1); continue; }
      x.b.topo(v3).project(cam);
      let sx = (v3.x + 1) / 2 * innerWidth, sy = (1 - v3.y) / 2 * innerHeight;
      // quem está fora da tela fala fora dela (o balão não fica preso na beirada, em cima do quadro do alto)
      const fora = sx < -20 || sx > innerWidth + 20 || sy < 0 || sy > innerHeight + 40;
      x.d.style.visibility = fora ? 'hidden' : '';
      if (fora) continue;
      if (x.tipo === 'emote'){ const t = (agora - x.t0) / 1600; sy -= 10 + t * 46; sx += x.dx * t; x.d.style.opacity = String(Math.min(1, (1 - t) * 2.5)); }
      else { const w = x.d.offsetWidth; sx = Math.min(Math.max(sx, w / 2 + 6), innerWidth - w / 2 - 6); sy = Math.max(sy, topoBaloes + x.d.offsetHeight + 8); }
      x.d.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
    }
  }
  function dinheiro(d){
    const h = $('#dinheiro'); if (!h || !d) return;
    const f = el('div', 'flutua ' + (d > 0 ? 'mais' : 'menos')); f.textContent = (d > 0 ? '+' : '−') + fmt(Math.abs(d)).replace('P$ ', 'P$'); h.parentElement.append(f);
    setTimeout(() => f.remove(), 1400);
  }

  // ---- o quadro do alto ----
  function montarHud(){
    $('#hud').innerHTML = `<div class="seg grana" id="dinheiro" title="Saldo da família"></div><div class="seg relogio"><b id="hora"></b><small id="dia"></small></div>
      <div class="vels">${['⏸', '▶', '▶▶', '▶▶▶'].map((t, i) => `<button data-vel="${i}" title="${['Pausa', 'Normal', 'Rápido', 'Muito rápido'][i]} (${i})">${t}</button>`).join('')}</div>`;
    $('#hud').addEventListener('click', e => { const b = e.target.closest('[data-vel]'); if (b) J.velocidade(+b.dataset.vel); });
    $('#modos').innerHTML = [['viver', '🐷', 'Viver'], ['comprar', '🛋️', 'Comprar'], ['construir', '🔨', 'Construir']].map(([m, i, n]) => `<button data-modo="${m}" title="${n}"><span>${i}</span><small>${n}</small></button>`).join('') + `<button data-menu title="Menu"><span>⚙️</span><small>Menu</small></button>`;
    $('#modos').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.menu != null) abrirMenu(); else J.mudarModo(b.dataset.modo); });
    $('#cameraBotoes').innerHTML = `<button data-c="giraE" title="Girar (Q)">⟲</button><button data-c="giraD" title="Girar (E)">⟳</button><button data-c="paredes" title="Paredes">🧱</button><button data-c="mais" title="Aproximar">＋</button><button data-c="menos" title="Afastar">－</button>`;
    $('#cameraBotoes').addEventListener('click', e => {
      const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
      if (c === 'giraE') J.girar(-1); if (c === 'giraD') J.girar(1);
      if (c === 'mais') J.zoom(0.8); if (c === 'menos') J.zoom(1.25);
      if (c === 'paredes') J.trocarParedes();
    });
  }
  function atualizarHud(){
    const S = J.S;
    $('#dinheiro').textContent = fmt(S.dinheiro);
    $('#dinheiro').classList.toggle('pouco', S.dinheiro < 500);
    const dia = Math.floor(S.min / 1440) + 1;
    $('#hora').textContent = hhmm(S.min);
    $('#dia').textContent = `${DIAS[diaDaSemana(dia)]} · dia ${dia}`;
    const vel = J.modo === 'viver' ? J.vel : 0;
    for (const b of document.querySelectorAll('[data-vel]')) b.classList.toggle('ativo', +b.dataset.vel === vel || (J.acelerado && +b.dataset.vel === 3));
    for (const b of document.querySelectorAll('[data-modo]')) b.classList.toggle('ativo', b.dataset.modo === J.modo);
    $('[data-c="paredes"]').title = 'Paredes: ' + J.S.opcoes.paredes;
  }

  // ---- a família e as necessidades ----
  function retratoDe(P){ return retrato(modeloDe(P)); }
  function montarFamilia(){
    const f = $('#familia'); f.innerHTML = '';
    for (const P of J.S.porcos){
      const b = el('button', 'retrato'); b.dataset.id = P.id; b.title = P.nome;
      b.innerHTML = `<img alt="" src="${retratoDe(P)}"><i class="humor"></i><span>${esc(P.nome)}</span>`;
      b.addEventListener('click', () => J.escolher(P.id));
      f.append(b);
    }
  }
  function barra(v){ const c = v > 60 ? '#5cc74a' : v > 30 ? '#f5c542' : '#e2442f'; return `<div class="barra"><i style="width:${Math.max(3, v)}%;background:${c}"></i></div>`; }
  function painel(){
    const P = J.S.porcos.find(p => p.id === J.escolhido), r = P && J.viver.vivo(P.id);
    for (const b of document.querySelectorAll('.retrato')){
      const p = J.S.porcos.find(x => x.id === +b.dataset.id); if (!p) continue;
      b.classList.toggle('ativo', p.id === J.escolhido);
      b.querySelector('.humor').style.background = corCss(corDoHumor(humor(p.nec)));
      b.classList.toggle('fora', !!J.viver.vivo(p.id)?.fora);
    }
    const c = $('#necessidades');
    if (!P){ c.innerHTML = ''; return; }
    const h = humor(P.nec);
    const abas = [['nec', 'Necessidades'], ['hab', 'Habilidades'], ['emp', 'Trabalho'], ['ami', 'Amigos']];
    let html = `<div class="cab"><b>${esc(P.nome)}</b><span class="humorTxt" style="color:${corCss(corDoHumor(h))}">${h > 40 ? 'Feliz' : h > 0 ? 'Bem' : h > -40 ? 'Chateado' : 'Péssimo'}</span>${r?.fora ? '<span class="tag">no trabalho</span>' : ''}
      <span class="abas">${abas.map(([k, n]) => `<button data-aba="${k}" class="${aba === k ? 'ativo' : ''}">${n}</button>`).join('')}</span></div>`;
    if (aba === 'nec') html += `<div class="necs">${LISTA_NEC.map(n => `<div class="nec" title="${NECESSIDADES[n].nome}: ${Math.round(P.nec[n])}"><span>${NECESSIDADES[n].icone}</span><small>${NECESSIDADES[n].nome}</small>${barra(P.nec[n])}</div>`).join('')}</div>`;
    if (aba === 'hab') html += `<div class="habs">${Object.entries(HABILIDADES).map(([k, H]) => `<div class="hab"><span>${H.icone}</span><small>${H.nome}</small><b>${P.hab[k]}</b><div class="pontos">${Array.from({ length: HAB_MAX }, (_, i) => `<i class="${i < P.hab[k] ? 'cheio' : i === P.hab[k] ? 'meio' : ''}" ${i === P.hab[k] ? `style="--p:${Math.round(P.habP[k] / horasDoNivel(P.hab[k]) * 100)}%"` : ''}></i>`).join('')}</div></div>`).join('')}<p class="dica">Culinária: estante e fogão. Lógica: xadrez e computador. Carisma: espelho.</p></div>`;
    if (aba === 'emp'){
      const E = P.emprego;
      if (!E) html += `<div class="emp"><p>${esc(P.nome)} está sem emprego.</p><p class="dica">Procure no computador ou leia o jornal na caixa de correio.</p></div>`;
      else {
        const C = CARREIRAS[E.carreira], cg = C.cargos[E.cargo], prox = C.cargos[E.cargo + 1];
        html += `<div class="emp"><p><b>${C.icone} ${cg.nome}</b> no ${C.nome} (${C.dono})</p><p>Das ${cg.de}h às ${cg.ate}h, de segunda a sexta · ${fmt(cg.salario)} por dia</p>
          <div class="desemp"><small>Desempenho</small><div class="barra dupla"><i style="left:${50 + Math.min(0, E.desempenho) / 2}%;width:${Math.abs(E.desempenho) / 2}%;background:${E.desempenho >= 0 ? '#5cc74a' : '#e2442f'}"></i></div></div>
          ${prox ? `<p class="dica">Próximo cargo: ${prox.nome} (${fmt(prox.salario)}), pede ${HABILIDADES[C.hab].nome} ${prox.pede}. Vá trabalhar de bom humor.</p>` : '<p class="dica">Chegou ao topo da carreira!</p>'}
          <button class="pequeno" data-demitir>Pedir demissão</button></div>`;
      }
    }
    if (aba === 'ami'){
      const outros = J.S.porcos.filter(p => p.id !== P.id);
      html += `<div class="amis">${outros.length ? outros.map(o => { const a = Math.round(P.amizade[o.id] ?? 0); return `<div class="ami"><img src="${retratoDe(o)}" alt=""><small>${esc(o.nome)}</small><div class="barra dupla"><i style="left:${50 + Math.min(0, a) / 2}%;width:${Math.abs(a) / 2}%;background:${a >= 0 ? '#f28ab8' : '#8a8a96'}"></i></div><b>${a}</b></div>`; }).join('') : '<p class="dica">Sozinho na casa. O telefone ajuda no Social.</p>'}</div>`;
    }
    c.innerHTML = html;
  }
  $('#necessidades').addEventListener('click', e => {
    const a = e.target.closest('[data-aba]'); if (a){ aba = a.dataset.aba; painel(); return; }
    if (e.target.closest('[data-demitir]')){ const P = J.S.porcos.find(p => p.id === J.escolhido); if (P) confirmar(`${esc(P.nome)} vai pedir demissão. Tem certeza?`, 'Pedir demissão', () => { P.emprego = null; aviso(`${P.nome} pediu demissão.`); painel(); }); }
  });
  /** a pergunta de sim ou não, na janela do jogo (o confirm do navegador não abre dentro de outras páginas) */
  function confirmar(texto, sim, f){ janela('Tem certeza?', `<p>${texto}</p>`, [{ t: sim, cls: 'perigo', f }, { t: 'Cancelar' }]); }

  // ---- a fila de ações ----
  function fila(){
    const f = $('#fila'), r = J.viver.vivo(J.escolhido);
    f.innerHTML = '';
    if (!r || J.modo !== 'viver') return;
    const todas = [r.atual, ...r.fila].filter(Boolean);
    todas.forEach((A, i) => {
      const b = el('button', 'acao' + (i === 0 ? ' agora' : '') + (A.doJogador ? '' : ' sozinho'));
      b.innerHTML = `<span>${A.icone || '•'}</span>`; b.title = A.nome + (A.doJogador ? '' : ' (por conta própria)') + ' · tocar cancela';
      b.addEventListener('click', () => J.viver.cancelar(r, A));
      f.append(b);
    });
    if (todas[0]){ const n = el('div', 'acaoNome'); n.textContent = todas[0].nome; f.append(n); }
  }

  // ---- o menu em roda ----
  function roda(x, y, itens, titulo){
    fecharRoda();
    const R = $('#roda'); R.hidden = false;
    const n = itens.length, raio = n <= 4 ? 78 : n <= 6 ? 92 : 108;
    const cx = Math.min(Math.max(x, raio + 70), innerWidth - raio - 70), cy = Math.min(Math.max(y, raio + 40), innerHeight - raio - 40);
    R.innerHTML = `<div class="miolo" style="left:${cx}px;top:${cy}px">${titulo ? esc(titulo) : '✕'}</div>`;
    itens.forEach((it, i) => {
      const a = -Math.PI / 2 + i / n * Math.PI * 2, b = el('button', 'fatia' + (it.motivo ? ' nao' : ''));
      b.style.left = cx + Math.cos(a) * raio + 'px'; b.style.top = cy + Math.sin(a) * raio + 'px';
      b.innerHTML = `${it.icone ? `<span>${it.icone}</span>` : ''}${esc(it.nome)}`; if (it.motivo) b.title = it.motivo;
      b.addEventListener('pointerup', e => { e.stopPropagation(); if (it.motivo){ aviso(it.motivo, 'ruim'); return; } fecharRoda(); it.acao(); });
      R.append(b);
    });
    R.onpointerup = e => { if (e.target === R || e.target.classList.contains('miolo')) fecharRoda(); };
  }
  function fecharRoda(){ const R = $('#roda'); R.hidden = true; R.innerHTML = ''; }

  // ---- as janelas ----
  function janela(titulo, corpo, botoes = [{ t: 'Fechar' }]){
    const j = $('#janela');
    j.innerHTML = `<h2>${titulo}</h2><div class="corpo"></div><div class="botoes"></div>`;
    const c = j.querySelector('.corpo'); if (typeof corpo === 'string') c.innerHTML = corpo; else c.append(corpo);
    for (const b of botoes){ const x = el('button', b.cls || ''); x.textContent = b.t; x.addEventListener('click', () => { if (b.f) b.f(); if (!b.manter) fecharJanela(); }); j.querySelector('.botoes').append(x); }
    $('#fundoJanela').hidden = false; j.hidden = false;
    return j;
  }
  function fecharJanela(){ $('#janela').hidden = true; $('#fundoJanela').hidden = true; J.janelaFechou?.(); }
  $('#fundoJanela').addEventListener('click', fecharJanela);

  function ofertasDeEmprego(P){
    const c = el('div', 'ofertas');
    const ks = Object.keys(CARREIRAS);
    for (const k of ks){
      const C = CARREIRAS[k], cg = C.cargos[0], atual = P.emprego?.carreira === k;
      const b = el('button', 'oferta' + (atual ? ' atual' : ''));
      b.innerHTML = `<span class="ic">${C.icone}</span><b>${cg.nome}</b><small>${C.nome} (${C.dono})</small><small>${cg.de}h às ${cg.ate}h · ${fmt(cg.salario)}/dia</small><small>Cresce com ${HABILIDADES[C.hab].nome}</small>${atual ? '<em>emprego de agora</em>' : ''}`;
      if (!atual) b.addEventListener('click', () => { P.emprego = { carreira: k, cargo: 0, desempenho: 0, dias: 0, ultimo: -1 }; aviso(`${P.nome} conseguiu o emprego de ${cg.nome} no ${C.nome}! Começa no próximo dia útil às ${cg.de}h.`, 'grande', 6); fecharJanela(); painel(); });
      c.append(b);
    }
    janela(`Empregos para ${esc(P.nome)}`, c, [{ t: 'Agora não' }]);
  }
  function escolherVisual(P){
    const c = el('div', 'cores');
    for (const cor of CORES_MACACAO){
      const b = el('button', 'cor'); b.style.background = corCss(cor);
      b.addEventListener('click', () => { P.cor = cor; J.visualMudou(P); painel(); montarFamilia(); fecharJanela(); });
      c.append(b);
    }
    if (P.modelo){ const b = el('button', 'cor original', 'Original'); b.addEventListener('click', () => { P.cor = null; J.visualMudou(P); montarFamilia(); fecharJanela(); }); c.append(b); }
    janela(`O macacão de ${esc(P.nome)}`, c, [{ t: 'Cancelar' }]);
  }
  function abrirMenu(){
    const S = J.S, o = S.opcoes;
    const c = el('div', 'menu');
    c.innerHTML = `<p><b>${esc(S.familia)}</b> · casa avaliada em ${fmt(valorDaCasa(S))}</p>
      <p>Contas a pagar: ${S.contas.length ? fmt(S.contas.reduce((s, x) => s + x.valor, 0)) : 'nenhuma'} · gasto ${fmt(S.stats.gasto)} · ganho ${fmt(S.stats.ganho)}</p>
      <label><input type="checkbox" data-op="autonomia" ${o.autonomia ? 'checked' : ''}> Livre-arbítrio (os porquinhos fazem coisas sozinhos)</label>
      <label><input type="checkbox" data-op="acelerar" ${o.acelerar ? 'checked' : ''}> Acelerar quando todos dormem ou trabalham</label>
      <p class="dica">Teclas: 0 a 3 e espaço (velocidade), Q e E (girar), WASD ou setas (câmera), R (girar móvel), Esc (cancelar), Delete (vender).</p>`;
    c.addEventListener('change', e => { const k = e.target.dataset.op; if (k){ o[k] = e.target.checked; J.salvar(); } });
    janela('Menu', c, [{ t: 'Salvar agora', f: () => { J.salvar(); aviso('Jogo salvo.', 'bom'); } }, { t: 'Nova família', cls: 'perigo', manter: true, f: () => confirmar('Começar uma família nova? O jogo de agora será apagado.', 'Começar de novo', () => J.novoJogo()) }, { t: 'Fechar' }]);
  }

  // ---- o Comprar ----
  function montarComprar(){
    const p = $('#painelComprar');
    p.innerHTML = `<div class="cats">${Object.entries(CATEGORIAS).map(([k, C]) => `<button data-cat="${k}" title="${C.nome}">${C.icone}<small>${C.nome}</small></button>`).join('')}</div><div class="itens"></div><div class="escolhido" hidden></div>`;
    p.addEventListener('click', e => {
      const c = e.target.closest('[data-cat]'); if (c){ catAtual = c.dataset.cat; itens(); return; }
      const it = e.target.closest('[data-tipo]'); if (it){ J.comprar.pegar(it.dataset.tipo); return; }
      const a = e.target.closest('[data-ac]')?.dataset.ac;
      if (a === 'girar') J.comprar.girar(); if (a === 'mudar') J.comprar.mudar(); if (a === 'vender') J.comprar.vender(); if (a === 'cancelar') J.comprar.cancelar();
    });
    itens();
  }
  function itens(){
    const p = $('#painelComprar');
    for (const b of p.querySelectorAll('[data-cat]')) b.classList.toggle('ativo', b.dataset.cat === catAtual);
    p.querySelector('.itens').innerHTML = Object.values(CATALOGO).filter(M => M.cat === catAtual && !M.fixo).map(M => `<button class="item" data-tipo="${M.tipo}" title="${esc(M.sobre || '')}"><span>${ICONE_MOVEL[M.tipo] || '📦'}</span><b>${esc(M.nome)}</b><small>${fmt(M.preco)}</small></button>`).join('');
  }
  function colocando(tipo, movendo = false){
    const e = $('#painelComprar .escolhido');
    if (!tipo){ e.hidden = true; return; }
    const M = CATALOGO[tipo];
    e.hidden = false;
    e.innerHTML = `<span>${ICONE_MOVEL[tipo]} <b>${esc(M.nome)}</b> ${movendo ? '(mudando de lugar)' : fmt(M.preco)}</span><button data-ac="girar">⟳ Girar</button><button data-ac="cancelar">✕</button>`;
    aviso(J.toque ? 'Toque onde quer pôr; toque de novo no mesmo lugar para confirmar.' : 'Clique onde quer pôr. R gira.', 'dica', 3);
  }
  function movelEscolhido(o){
    const e = $('#painelComprar .escolhido');
    if (!o){ if (!J.comprar?.st.tipo) e.hidden = true; return; }
    const M = CATALOGO[o.tipo];
    e.hidden = false;
    e.innerHTML = `<span>${ICONE_MOVEL[o.tipo]} <b>${esc(M.nome)}</b></span><button data-ac="girar">⟳ Girar</button><button data-ac="mudar">✋ Mudar</button>${M.fixo ? '' : `<button data-ac="vender">💰 Vender ${fmt(M.preco * REVENDA)}</button>`}<button data-ac="cancelar">✕</button>`;
  }

  // ---- o Construir ----
  function montarConstruir(){
    const p = $('#painelConstruir');
    p.innerHTML = `<div class="ferrs">${Object.entries(FERRAMENTAS).map(([k, F]) => `<button data-ferr="${k}" title="${F.dica}">${F.icone}<small>${F.nome}</small></button>`).join('')}</div>
      <div class="pisos" hidden>${Object.entries(PISOS).map(([k, P]) => `<button data-piso="${k}" title="${P.nome} · ${fmt(P.preco)}" style="background:${P.cor ? corCss(P.cor) : 'linear-gradient(#8ccf6a,#7fc45e)'}">${P.cor ? '' : '🌱'}</button>`).join('')}</div>
      <div class="precos"><small>Parede ${fmt(OBRA.parede)} · porta ${fmt(OBRA.porta)} · janela ${fmt(OBRA.janela)}</small><b id="custoObra"></b></div>`;
    p.addEventListener('click', e => {
      const f = e.target.closest('[data-ferr]'); if (f){ J.construir.escolher(f.dataset.ferr); marcarFerr(); return; }
      const pi = e.target.closest('[data-piso]'); if (pi){ J.construir.escolher('piso', pi.dataset.piso); marcarFerr(); }
    });
    marcarFerr();
  }
  function marcarFerr(){
    const st = J.construir.st;
    for (const b of document.querySelectorAll('[data-ferr]')) b.classList.toggle('ativo', b.dataset.ferr === st.ferr);
    $('#painelConstruir .pisos').hidden = st.ferr !== 'piso';
    for (const b of document.querySelectorAll('[data-piso]')) b.classList.toggle('ativo', b.dataset.piso === st.piso);
  }
  function custoObra(v){
    const c = $('#custoObra'); if (!c) return;
    c.textContent = v == null || v === 0 ? '' : v < 0 ? `Devolve ${fmt(-v)}` : fmt(v);
    c.classList.toggle('caro', v > J.S.dinheiro);
  }

  // ---- a troca de modo ----
  function modoMudou(){
    $('#painelViver').hidden = J.modo !== 'viver';
    $('#painelComprar').hidden = J.modo !== 'comprar';
    $('#painelConstruir').hidden = J.modo !== 'construir';
    document.body.dataset.modo = J.modo;
    fecharRoda(); fila(); painel();
    if (J.modo === 'construir') marcarFerr();
  }

  montarHud();
  return {
    aviso, falar, emote, dinheiro, roda, fecharRoda, janela, fecharJanela, ofertasDeEmprego, escolherVisual,
    colocando, movelEscolhido, custoObra, modoMudou, montarComprar, montarConstruir, montarFamilia,
    filaMudou: fila, painelMudou: () => { ultimoPainel = 0; },
    retratoDe, iconeDe, ACOES,
    atualizar(){
      moverBaloes();
      const agora = performance.now();
      if (agora - ultimoPainel > 400){ ultimoPainel = agora; atualizarHud(); if (J.modo === 'viver') painel(); }
    },
  };
}
