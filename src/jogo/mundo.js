// O desenho do lote: o gramado, a calçada e a rua, as árvores em volta, os pisos, as paredes (altas, recortadas ou
// baixas), as portas que abrem quando alguém passa, as janelas, os móveis e os fantasmas do Construir e do Comprar.
import * as THREE from 'three';
import { Vox, hash, malha } from '../render/voxels.js';
import { desenhoDe, desenhoEstatuaPorco, desenhoBandeira } from '../render/moveis.js';
import { CATALOGO, PAREDE, PISOS, LOTE } from '../nucleo/dados.js';
import { W, H, HT, centro, dims, dentroDeCasa, pontasDa } from '../nucleo/lote.js';

const lambert = (cor, extra = {}) => new THREE.MeshLambertMaterial({ color: cor, ...extra });
const MAT_PAREDE = lambert(0xf1e4cc), MAT_TOPO = lambert(0xb89a74), MAT_RODAPE = lambert(0xd9c3a0);
const MAT_VIDRO = lambert(0xbfe6f5, { transparent: true, opacity: 0.42, depthWrite: false });
const MAT_MOLDURA = lambert(0xfdfbf6), MAT_PORTA = lambert(0xb07d4a), MAT_MACANETA = lambert(0xf5d142);
const MAT_BRILHO = new THREE.MeshBasicMaterial({ color: 0xfff1b0 });
const MAT_TELA = new THREE.MeshBasicMaterial({ color: 0x9fd8f2 });
const MAT_FANTASMA = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
const MAT_OK = new THREE.MeshBasicMaterial({ color: 0x5cc74a, transparent: true, opacity: 0.35, depthWrite: false });
const MAT_NAO = new THREE.MeshBasicMaterial({ color: 0xe2442f, transparent: true, opacity: 0.4, depthWrite: false });
const MAT_REALCE = new THREE.MeshBasicMaterial({ color: 0xf7e17a, transparent: true, opacity: 0.45, depthWrite: false });
const MAT_PAREDE_OK = lambert(0x9be27a, { transparent: true, opacity: 0.65 }), MAT_PAREDE_NAO = lambert(0xe2442f, { transparent: true, opacity: 0.65 });
const CAIXA = new THREE.BoxGeometry(1, 1, 1), QUADRO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

function texturaDe(desenhar, n = 64, rep = 1){
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); desenhar(g, n);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.magFilter = THREE.NearestFilter; t.anisotropy = 4;
  return t;
}
const hex = c => '#' + c.toString(16).padStart(6, '0');
const PADROES = {
  madeira: (g, n, P) => { for (let i = 0; i < 4; i++){ g.fillStyle = hex(i % 2 ? P.cor : P.cor2); g.fillRect(0, i * n / 4, n, n / 4); g.fillStyle = 'rgba(80,50,30,.25)'; g.fillRect(0, i * n / 4, n, 2); g.fillRect(((i * 37) % n), i * n / 4, 2, n / 4); } },
  ceramica: (g, n, P) => { g.fillStyle = hex(P.cor); g.fillRect(0, 0, n, n); g.fillStyle = hex(P.cor2); g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n); g.fillRect(0, n / 2, n, 2); g.fillRect(n / 2, 0, 2, n); },
  xadrez: (g, n, P) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++){ g.fillStyle = hex((i + j) % 2 ? P.cor2 : P.cor); g.fillRect(i * n / 2, j * n / 2, n / 2, n / 2); } },
  pedra: (g, n, P) => { g.fillStyle = hex(P.cor2); g.fillRect(0, 0, n, n); for (let i = 0; i < 9; i++){ g.fillStyle = hex(i % 2 ? P.cor : 0xc8c2b6); const x = (i % 3) * n / 3, y = Math.floor(i / 3) * n / 3; g.fillRect(x + 2 + (i * 3) % 4, y + 2, n / 3 - 5, n / 3 - 4); } },
  ruido: (g, n, P) => { g.fillStyle = hex(P.cor); g.fillRect(0, 0, n, n); for (let i = 0; i < 300; i++){ g.fillStyle = hex(i % 2 ? P.cor2 : P.cor); g.fillRect(hash(i, 1, 2) * n, hash(i, 3, 4) * n, 2, 2); } },
};
const padraoDe = t => t === 'carpete' || t === 'rosa' ? 'ruido' : PADROES[t] ? t : 'ruido';

function vArvore(s){
  const v = new Vox(), folha = [0x5aa845, 0x4f9a3d, 0x6cbf52];
  v.box(-1, 0, -1, 1, 9, 1, 0x8a5a36);
  v.ell(0, 14, 0, 6.5, 6, 6.5, (x, y, z) => folha[Math.floor(hash(x + s, y, z) * 3)]);
  v.ell(2, 18, 1, 4, 3.5, 4, (x, y, z) => folha[Math.floor(hash(x, y + s, z) * 3)]);
  if (s % 3 === 0) for (let i = 0; i < 6; i++) v.set(Math.round((hash(i, s, 1) - 0.5) * 10), 12 + Math.round(hash(i, 2, s) * 6), 6, 0xe2442f);
  return v;
}
function vArbusto(s){
  const v = new Vox();
  v.ell(0, 3, 0, 4.5, 3.5, 4.5, (x, y, z) => hash(x, y, z + s) < 0.08 ? 0xf28ab8 : hash(z, x, y) < 0.5 ? 0x5aa845 : 0x4f9a3d);
  return v;
}

export function criarMundo(C, J){
  const raiz = new THREE.Group(); C.scene.add(raiz);
  const gChao = new THREE.Group(), gPisos = new THREE.Group(), gParedes = new THREE.Group(), gObjetos = new THREE.Group(), gFantasma = new THREE.Group();
  raiz.add(gChao, gPisos, gParedes, gObjetos, gFantasma);

  // ---- o chão fixo: gramado, lote, calçada, rua, árvores ----
  const grama = texturaDe((g, n) => { g.fillStyle = '#8ccf6a'; g.fillRect(0, 0, n, n); for (let i = 0; i < 500; i++){ g.fillStyle = ['#7fc45e', '#97d673', '#86c964'][i % 3]; g.fillRect(hash(i, 7, 1) * n, hash(i, 2, 9) * n, 2, 2); } }, 64, 30);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: grama }));
  chao.position.set(W / 2, -0.01, H / 2); chao.receiveShadow = true; gChao.add(chao);
  const calcada = new THREE.Mesh(new THREE.BoxGeometry(90, 0.06, LOTE.calcada), new THREE.MeshLambertMaterial({ map: texturaDe((g, n) => { g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, n, n); g.fillStyle = '#bdb8ac'; g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n); }, 32, 1) }));
  calcada.material.map.repeat.set(90, LOTE.calcada); calcada.position.set(W / 2, 0.0, H + LOTE.calcada / 2); calcada.receiveShadow = true; gChao.add(calcada);
  const meioFio = new THREE.Mesh(new THREE.BoxGeometry(90, 0.1, 0.18), lambert(0xb8b2a6)); meioFio.position.set(W / 2, 0.02, HT + 0.05); gChao.add(meioFio);
  const rua = new THREE.Mesh(new THREE.PlaneGeometry(90, 5).rotateX(-Math.PI / 2), lambert(0x5d5f68)); rua.position.set(W / 2, -0.005, HT + 2.6); rua.receiveShadow = true; gChao.add(rua);
  for (let x = -40; x < 60; x += 3){ const f = new THREE.Mesh(QUADRO, lambert(0xf5d142)); f.scale.set(1.4, 1, 0.14); f.position.set(x, 0.003, HT + 2.6); gChao.add(f); }
  // a cerquinha da beirada do lote (só de enfeite: marca até onde se constrói)
  const linhaLote = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, 0.001, H)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  linhaLote.position.set(W / 2, 0.012, H / 2); gChao.add(linhaLote);
  const arvores = [];
  for (let i = 0; i < 26; i++){
    const lado = i % 3, s = i * 7 + 3;
    const x = lado === 0 ? -2.5 - hash(i, 1, 1) * 5 : lado === 1 ? W + 2 + hash(i, 2, 2) * 5 : -3 + hash(i, 3, 3) * (W + 6);
    const z = lado === 2 ? -2.5 - hash(i, 4, 4) * 4 : -3 + hash(i, 5, 5) * (H + 3);
    const m = malha((i % 4 === 3 ? vArbusto(s) : vArvore(s)).build(1 / 9, { jitter: 0.04 }));
    m.position.set(x, 0, z); m.rotation.y = hash(i, 9, 9) * 6; gChao.add(m); arvores.push(m);
  }
  // a grade do lote, à mostra no Construir e no Comprar
  const pts = [];
  for (let x = 0; x <= W; x++) pts.push(x, 0.015, 0, x, 0.015, H);
  for (let z = 0; z <= H; z++) pts.push(0, 0.015, z, W, 0.015, z);
  const gGrade = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: 0x3b2a20, transparent: true, opacity: 0.18 }));
  gGrade.visible = false; raiz.add(gGrade);

  // ---- os pisos: uma malha por tipo, refeita quando muda ----
  const texPiso = {};
  for (const t in PISOS) if (PISOS[t].cor) texPiso[t] = texturaDe((g, n) => PADROES[padraoDe(t)](g, n, PISOS[t]));
  function refazerPisos(S){
    for (const m of [...gPisos.children]){ gPisos.remove(m); m.geometry.dispose(); }
    const por = {};
    for (const k in S.pisos) (por[S.pisos[k]] ??= []).push(k.split(',').map(Number));
    for (const t in por){
      const pos = [], uv = [], idx = [];
      por[t].forEach(([x, z], i) => {
        pos.push(x, 0, z, x + 1, 0, z, x + 1, 0, z + 1, x, 0, z + 1); uv.push(0, 1, 1, 1, 1, 0, 0, 0);
        const b = i * 4; idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texPiso[t] })); m.position.y = 0.02; m.receiveShadow = true; gPisos.add(m);
    }
  }

  // ---- as paredes ----
  let dentro = new Uint8Array(W * H), portas = [];
  const interior = (S, x, z) => x >= 0 && x < W && z >= 0 && z < H && (dentro[x + z * W] || !!S.pisos[x + ',' + z]);
  /** a altura da parede da aresta k no modo de agora */
  function alturaDe(S, k){
    const modo = J.modoParede();
    if (modo === 'baixas') return PAREDE.baixa;
    if (modo === 'altas') return PAREDE.alta;
    const [sx, sz] = C.lado(), [x, z] = k.slice(1).split(',').map(Number);
    const longe = k[0] === 'h' ? (sz > 0 ? [x, z - 1] : [x, z]) : (sx > 0 ? [x - 1, z] : [x, z]);
    return interior(S, ...longe) ? PAREDE.baixa : PAREDE.alta;
  }
  const bloco = (pai, mat, cx, y0, y1, len, horiz, sombra = true) => {
    if (y1 - y0 < 0.005) return null;
    const m = new THREE.Mesh(CAIXA, mat); m.scale.set(horiz ? len : PAREDE.esp, y1 - y0, horiz ? PAREDE.esp : len);
    m.position.set(horiz ? cx : 0, (y0 + y1) / 2, horiz ? 0 : cx); m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m;
  };
  function refazerParedes(S){
    for (const m of [...gParedes.children]) gParedes.remove(m);
    dentro = dentroDeCasa(S); portas = [];
    for (const k in S.paredes){
      const t = S.paredes[k].t, horiz = k[0] === 'h', [[ax, az], [bx, bz]] = pontasDa(k), h = alturaDe(S, k);
      const g = new THREE.Group(); g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.userData.parede = k; gParedes.add(g);
      const len = 1 + PAREDE.esp;
      if (t === 'parede'){ bloco(g, MAT_PAREDE, 0, 0, h, len, horiz); bloco(g, MAT_RODAPE, 0, 0, 0.06, len + 0.01, horiz, false); }
      else if (t === 'janela'){
        const [j0, j1] = PAREDE.janela;
        bloco(g, MAT_PAREDE, 0, 0, Math.min(h, j0), len, horiz);
        if (h > j0){ const v = bloco(g, MAT_VIDRO, 0, j0, Math.min(h, j1), 0.84, horiz, false); if (v) v.scale[horiz ? 'z' : 'x'] = 0.04; bloco(g, MAT_MOLDURA, 0, j0, j0 + 0.05, 0.95, horiz); for (const s of [-0.44, 0.44]) bloco(g, MAT_MOLDURA, s, j0, Math.min(h, j1), 0.06, horiz); }
        if (h > j1){ bloco(g, MAT_MOLDURA, 0, j1 - 0.04, j1, 0.95, horiz); bloco(g, MAT_PAREDE, 0, j1, h, len, horiz); }
      } else {
        // a porta: os batentes, a verga em cima e a folha que gira na dobradiça
        for (const s of [-0.47, 0.47]) bloco(g, MAT_PAREDE, s, 0, h, 0.06 + PAREDE.esp, horiz);
        if (h > PAREDE.porta) bloco(g, MAT_PAREDE, 0, PAREDE.porta, h, len, horiz);
        const dob = new THREE.Group(); dob.position[horiz ? 'x' : 'z'] = -0.43; g.add(dob);
        const altF = Math.min(PAREDE.porta, h) - 0.02, folha = new THREE.Mesh(CAIXA, MAT_PORTA);
        folha.scale.set(horiz ? 0.86 : 0.06, altF, horiz ? 0.06 : 0.86); folha.position.set(horiz ? 0.43 : 0, altF / 2, horiz ? 0 : 0.43); folha.castShadow = true; dob.add(folha);
        if (altF > 0.6){ const mc = new THREE.Mesh(CAIXA, MAT_MACANETA); mc.scale.set(0.06, 0.06, 0.06); mc.position.set(horiz ? 0.76 : 0.06, 0.58, horiz ? 0.06 : 0.76); dob.add(mc); }
        portas.push({ dob, x: g.position.x, z: g.position.z, horiz, aberta: 0 });
      }
      // a tampa de cima, mais escura: aparece na parede baixa (como no The Sims)
      if (t !== 'porta' || h <= PAREDE.porta) bloco(g, MAT_TOPO, 0, h, h + 0.025, len + 0.005, horiz, false);
    }
  }

  // ---- os móveis ----
  const objs = new Map();
  function montarObjeto(o){
    const M = CATALOGO[o.tipo], g = new THREE.Group();
    const m = malha(desenhoDe(o.tipo), M.tipo !== 'poca'); m.userData.objeto = o.id; g.add(m);
    g.userData.objeto = o.id; g.userData.extras = {};
    if (o.tipo === 'estatua'){ const p = malha(desenhoEstatuaPorco()); p.position.y = 5 / 16; p.userData.objeto = o.id; g.add(p); }
    if (o.tipo === 'chuveiro'){
      for (const [sx, sz, lx, lz] of [[-0.47, 0, 0.03, 0.94], [0.47, 0, 0.03, 0.94], [0, 0.47, 0.94, 0.03]]){ const v = new THREE.Mesh(CAIXA, MAT_VIDRO); v.scale.set(lx, 1.3, lz); v.position.set(sx, 0.78, sz); g.add(v); }
    }
    if (o.tipo === 'caixaCorreio'){ const b = malha(desenhoBandeira()); b.position.set(0.3, 0.68, -0.05); g.add(b); g.userData.extras.bandeira = b; }
    if (o.tipo === 'luminaria'){ const b = new THREE.Mesh(CAIXA, MAT_BRILHO); b.scale.set(0.4, 0.22, 0.4); b.position.y = 1.15; b.visible = false; g.add(b); g.userData.extras.brilho = b; }
    if (o.tipo === 'tv'){ const t = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), MAT_TELA.clone()); t.position.set(0, 10.5 / 16, 13.05 / 16 - 0.5); t.visible = false; g.add(t); g.userData.extras.tela = t; }
    if (o.tipo === 'computador'){ const t = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), MAT_TELA.clone()); t.position.set(0, 14.5 / 16, 7.05 / 16 - 1); t.visible = false; g.add(t); g.userData.extras.tela = t; }
    return g;
  }
  function posicionar(g, o){ const [cx, cz] = centro(o); g.position.set(cx, o.tipo === 'poca' ? 0.025 : 0.02, cz); g.rotation.y = o.rot * Math.PI / 2; }
  function sincronizarObjetos(S){
    const vivos = new Set();
    for (const o of S.objetos){
      vivos.add(o.id);
      let g = objs.get(o.id);
      if (!g || g.userData.tipo !== o.tipo){ if (g) gObjetos.remove(g); g = montarObjeto(o); g.userData.tipo = o.tipo; objs.set(o.id, g); gObjetos.add(g); }
      posicionar(g, o);
    }
    for (const [id, g] of objs) if (!vivos.has(id)){ gObjetos.remove(g); objs.delete(id); }
  }

  // ---- fantasmas e realces ----
  function limparFantasma(){ for (const m of [...gFantasma.children]) gFantasma.remove(m); }
  function ladrilho(x, z, mat, y = 0.03){ const m = new THREE.Mesh(QUADRO, mat); m.scale.set(0.96, 1, 0.96); m.position.set(x + 0.5, y, z + 0.5); gFantasma.add(m); return m; }
  function fantasmaMovel(tipo, x, z, rot, ok){
    limparFantasma();
    const M = CATALOGO[tipo], [w, d] = dims(M, rot);
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) ladrilho(x + i, z + j, ok ? MAT_OK : MAT_NAO);
    const m = new THREE.Mesh(desenhoDe(tipo), MAT_FANTASMA); m.position.set(x + w / 2, 0.03, z + d / 2); m.rotation.y = rot * Math.PI / 2; gFantasma.add(m);
    // a seta da frente
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4).rotateX(Math.PI / 2), ok ? MAT_OK : MAT_NAO);
    const [fx, fz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][rot], ext = (rot % 2 ? w : d) / 2 + 0.25;
    s.position.set(x + w / 2 + fx * ext, 0.08, z + d / 2 + fz * ext); s.rotation.y = rot * Math.PI / 2; gFantasma.add(s);
  }
  function fantasmaParedes(arestas, ok, t = 'parede'){
    limparFantasma();
    for (const k of arestas){
      const [[ax, az], [bx, bz]] = pontasDa(k), horiz = k[0] === 'h', g = new THREE.Group(); g.position.set((ax + bx) / 2, 0, (az + bz) / 2); gFantasma.add(g);
      bloco(g, ok ? MAT_PAREDE_OK : MAT_PAREDE_NAO, 0, 0, t === 'parede' ? 0.5 : t === 'porta' ? PAREDE.porta : PAREDE.janela[1], 1.02, horiz, false);
    }
  }
  function fantasmaLadrilhos(lista, ok){ limparFantasma(); for (const [x, z] of lista) ladrilho(x, z, ok ? MAT_OK : MAT_NAO); }
  function cursorAresta(k, ok){ fantasmaParedes(k ? [k] : [], ok, 'parede'); }
  function realcar(o){
    limparFantasma();
    if (!o) return;
    const [w, d] = dims(CATALOGO[o.tipo], o.rot);
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) ladrilho(o.x + i, o.z + j, MAT_REALCE);
  }
  // o marcador do "Ir até aqui"
  const marca = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5cc74a, transparent: true }));
  marca.visible = false; raiz.add(marca);
  let marcaT = 0;

  return {
    raiz,
    refazer(S){ refazerPisos(S); refazerParedes(S); sincronizarObjetos(S); },
    casaMudou(S){ refazerPisos(S); refazerParedes(S); },
    paredesDeNovo(S){ refazerParedes(S); },
    objetosMudaram(S){ sincronizarObjetos(S); },
    objeto: id => objs.get(id),
    tocaveis: () => [...objs.values()],
    paredesTocaveis: () => gParedes.children,
    grade(v){ gGrade.visible = v; },
    fantasmaMovel, fantasmaParedes, fantasmaLadrilhos, cursorAresta, limparFantasma, realcar,
    marcar(x, z){ marca.position.set(x, 0.04, z); marca.visible = true; marcaT = 1; },
    /** de novo a cada quadro: as portas abrem com alguém perto, as luminárias e telas acendem, a marca some */
    passo(dt, S, porcos, ligados){
      for (const P of portas){
        const perto = porcos.some(p => p.g.visible && Math.abs(p.pos.x - P.x) < (P.horiz ? 0.6 : 0.85) && Math.abs(p.pos.y - P.z) < (P.horiz ? 0.85 : 0.6));
        P.aberta += ((perto ? 1 : 0) - P.aberta) * Math.min(1, dt * 8);
        P.dob.rotation.y = (P.horiz ? -1 : 1) * P.aberta * 1.5;
      }
      const noite = C.noite > 0.4;
      for (const o of S.objetos){
        const g = objs.get(o.id); if (!g) continue;
        const E = g.userData.extras;
        if (E.brilho) E.brilho.visible = noite;
        if (E.bandeira) E.bandeira.rotation.z = S.contas.length ? 0 : -Math.PI / 2;
        if (E.tela){ const on = ligados.has(o.id); E.tela.visible = on; if (on) E.tela.material.color.setHSL((performance.now() / 1800 + o.id * 0.3) % 1, 0.45, 0.72); }
      }
      if (marca.visible){ marcaT -= dt * 0.8; marca.material.opacity = Math.max(0, marcaT); marca.scale.setScalar(1 + (1 - marcaT) * 0.6); if (marcaT <= 0) marca.visible = false; }
    },
  };
}
