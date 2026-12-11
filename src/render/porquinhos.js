// Os porquinhos em cubinhos, copiados da Joli Farm (lucaspolo/joli-farm, src/render/modelos.js, que veio da v1): o vPorco
// de macacão, de moletom e de suéter, os braços e os pés. Ficou de fora o que é da fazenda (os trajes de tarefa, a toalha
// do spa). Ao mexer num desenho lá, traga para cá também, ou os dois jogos se separam.
import * as THREE from 'three';
import { Vox, hash } from './voxels.js';

export const COR = {
  pele: 0xf3e0c6, focinho: 0xf2cbb3, focinhoFrente: 0xf5d4be, narina: 0xe2558f, olho: 0x1a1414, sorriso: 0x6b3a22, orelha: 0xefc4ab, bochecha: 0xf1c9b4,
  ed: 0xf6e27c, edBolso: 0xfbed9f, beto: 0xb6d5ee, betoBolso: 0xcfe3f4, dani: 0xc9b2ea, daniBolso: 0xddd0f4, popo: 0x3a78d0, popoBolso: 0x8db8ee, popi: 0xf28ab8, popiBolso: 0xfad0e2, letra: 0xe0408a,
  verde: 0x6cbf47, verde2: 0x8ad560, verdeE: 0x4c9636, madeira: 0x9c6a40, madeiraClara: 0xc99a66, terra: 0x7a4e2e,
  vermelho: 0xe2442f, laranja: 0xf08a2c, amarelo: 0xf5d142, branco: 0xfbf6ea, preto: 0x2d2a2a,
};

// o macacão de sempre do Ed, do Hud e do Dani (também por baixo dos trajes que só põem algo por cima)
function corpoMacacao(v, frenteZ, cor, bolso){
  const tom = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  const costura = tom(cor, 0.84), barra = tom(cor, 0.9), botao = 0xfff3cf, borda = tom(bolso, 0.9);
  for (const lx of [-7, 7]) for (let y = 2; y <= 8; y++) for (let x = lx - 5; x <= lx + 5; x++) for (let z = -5; z <= 5; z++)
    if ((x - lx) ** 2 + z * z <= 27) v.set(x, y, z, y <= 3 ? barra : cor);
  v.ell(0, 15, 0, 16.8, 14.2, 14.1, cor, (x, y) => y >= 5);
  v.ell(0, 27, 0, 15.3, 7.6, 12.9, COR.pele);
  for (let x = -9; x <= 9; x++) for (let y = 16; y <= 30; y++){ const z = frenteZ(x, y); if (z != null) v.set(x, y, z, (y === 30 || Math.abs(x) === 9) ? costura : cor); }
  for (const lado of [-1, 1]) for (let x = 6; x <= 9; x++) for (let y = 22; y <= 36; y++) for (let z = -14; z <= 14; z++){
    const X = lado * x, d = (X / 15.3) ** 2 + ((y - 27) / 7.6) ** 2 + (z / 12.9) ** 2;
    if (d <= 1 && d >= 0.7) v.set(X, y, z, (x === 6 || x === 9) ? costura : cor);
  }
  for (const lado of [-1, 1]) for (const [x, y] of [[7, 29], [8, 29], [7, 30], [8, 30]]){ const z = frenteZ(lado * x, y); v.set(lado * x, y, z + 1, botao); }
  const zb = {};
  for (let x = -6; x <= 6; x++) for (let y = 9; y <= 20; y++){
    const z = frenteZ(x, y) + 1; zb[x + ',' + y] = z;
    v.set(x, y, z, (Math.abs(x) === 6 || y === 9 || y === 20) ? borda : bolso);
  }
  const P = [];
  for (let y = 11; y <= 18; y++) P.push([-3, y], [-2, y]);
  for (const x of [-1, 0, 1]) P.push([x, 17], [x, 18], [x, 13], [x, 14]);
  P.push([2, 17], [2, 14], [2, 15], [2, 16], [3, 15], [3, 16]);
  for (const [x, y] of P) v.set(x, y, zb[x + ',' + y], COR.letra);
  for (const [x, y, z] of [[0, 14, -15], [0, 15, -16], [1, 16, -16], [2, 16, -15], [2, 15, -15], [1, 14, -15]]) v.set(x, y, z, COR.focinho);
}

// os porquinhos: o vPorco da Joli Farm, de macacão (o Ed, o Beto), de moletom (o Pelúcio, o Milton) ou de suéter (o
// Patrinho, o Maurinho de óculos)
export function vPorco(cor = COR.ed, bolso = COR.edBolso, roupa = 'macacao', oculos = false){
  const v = new Vox();
  const frenteZ = (x, y) => { for (let z = 80; z >= -80; z--) if (v.has(x, y, z)) return z; return null; };
  if (roupa === 'moletom') corpoMoletom(v, frenteZ);
  else if (roupa === 'sueterBranco') corpoSueter(v, frenteZ, SUETER_BRANCO);
  else if (roupa === 'sueter') corpoSueter(v, frenteZ, SUETER_MARROM);
  else corpoMacacao(v, frenteZ, cor, bolso);
  const cy = 45;
  v.ell(0, cy, 0, 19.8, 19.2, 18.3, (x, y, z) => (x === 0 && z < -5 && y > cy - 14) ? 0xead6b9 : COR.pele);
  const sy = cy - 2;
  for (let z = 12; z <= 23; z++) for (let x = -9; x <= 9; x++) for (let y = sy - 8; y <= sy + 8; y++){
    const r2 = x * x / 72 + (y - sy) ** 2 / 50;
    if (r2 > 1) continue;
    if (z === 23 && r2 <= 0.6) continue;
    v.set(x, y, z, z === 22 && r2 <= 0.6 ? COR.focinhoFrente : COR.focinho);
  }
  for (const x of [-3, 3]) for (let y = sy; y <= sy + 2; y++) v.set(x, y, 22, 0xe2508e);
  const oy = cy + 3;
  for (const lado of [-1, 1]){
    const ex = lado * 8;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++){
      if (dx * dx / 3.2 + dy * dy / 4.6 > 1) continue;
      const z = frenteZ(ex + dx, oy + dy); v.set(ex + dx, oy + dy, z + 1, COR.olho);
    }
    const hz = frenteZ(ex + 1, oy + 1); v.set(ex + 1, oy + 1, hz, 0xffffff);
  }
  // óculos redondos (ideia para o Maurinho): aro em volta de cada olho, ponte no meio e as hastes indo para os lados
  if (oculos){
    const aro = 0x3b2a20;
    for (const lado of [-1, 1]){
      const ex = lado * 8;
      for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++){
        const d = Math.sqrt(dx * dx / 13 + dy * dy / 15);
        if (Math.abs(d - 1) > 0.2) continue;
        // só na cabeça: onde o focinho fica na frente (z alto), o aro não entra, senão sobra pontinho solto no focinho
        const z = frenteZ(ex + dx, oy + dy); if (z != null && z < 19) v.set(ex + dx, oy + dy, z + 1, aro);
      }
      for (let x = 12; x <= 14; x++){ const z = frenteZ(lado * x, oy + 1); if (z != null) v.set(lado * x, oy + 1, z + 1, aro); }
    }
    for (let x = -4; x <= 4; x++){ const z = frenteZ(x, oy + 1); if (z != null) v.set(x, oy + 1, z + 1, aro); }
  }
  let ya = null;
  for (let x = -11; x <= 11; x++){
    const y = Math.round(sy - 9.5 + x * x / 22);
    const de = ya == null ? y : Math.min(y, ya), ate = ya == null ? y : Math.max(y, ya);
    for (let yy = de; yy <= ate; yy++) if (yy === y || Math.abs(x) > 0) v.frente(x, yy, COR.sorriso);
    ya = y;
  }
  for (const lado of [-1, 1]) for (let dx = 13; dx <= 15; dx++) for (let dy = -1; dy <= 1; dy++) v.frente(lado * dx, sy + dy, COR.bochecha);
  for (const lado of [-1, 1]){
    for (let y = cy + 10; y <= cy + 25; y++){
      const t = (y - (cy + 10)) / 15;
      const xin = Math.round(5 + t * 9.5), xout = Math.round(19.5 - t * 4);
      for (let x = xin; x <= xout; x++){
        let yy = y, dz = 0;
        if (lado === 1 && y > cy + 19){ const k = y - (cy + 19); dz = Math.round(k * 1.6); yy = cy + 19 + Math.round(k * 0.35); }
        for (let z = -3; z <= 1; z++) v.set(lado * x, yy, z + dz, COR.pele);
        const dentro = x > xin + 1 && x < xout - 1 && y > cy + 12 && y < cy + 22;
        if (dentro) v.set(lado * x, yy, 2 + dz, COR.orelha);
        else { v.set(lado * x, yy, 2 + dz, COR.pele); v.set(lado * x, yy, 3 + dz, COR.pele); }
      }
    }
  }
  return v;
}
export function vBraco(){
  const v = new Vox();
  v.ell(0, -8, 0, 4.7, 9, 4.7, COR.pele);
  v.ell(0, -15, 0.8, 3.8, 2.8, 3.8, COR.focinho, (x, y) => y <= -14);
  for (let y = -19; y <= -15; y++) for (let z = -5; z <= 5; z++) v.set(0, y, z, null);
  return v;
}
export function vPe(){
  const v = new Vox();
  v.ell(0, -5, 0.5, 4.3, 4.4, 4.6, COR.pele, (x, y) => y <= -1 && y >= -9);
  v.ell(0, -7, 4.5, 3.8, 2.4, 2.4, COR.focinho, (x, y) => y >= -9);
  for (let y = -9; y <= -5; y++) for (let z = 4; z <= 7; z++) v.set(0, y, z, null);
  return v;
}

export const MOLETOM = { rosa: 0xf8c2ba, punho: 0xe6a097, p: 0xc8303a, pBorda: 0x96202a, cordao: 0x9ad8cc, cordaoE: 0x79bfb2 };
function estampaMoletom(x, y, z){
  const cx = Math.floor(x / 7), cy = Math.floor(y / 7), cz = Math.floor(z / 7);
  const h = hash(cx * 7 + 3, cy * 5 + 1, cz * 11 + 2);
  if (h > 0.55) return null;
  const d = Math.abs(x - (cx * 7 + 3)) + Math.abs(y - (cy * 7 + 3)) + Math.abs(z - (cz * 7 + 3));
  return d <= 2 ? [0x7fcdd3, 0xf0ea86, 0xffffff][Math.floor(h * 30) % 3] : null;
}
const panoMoletom = (x, y, z) => estampaMoletom(x, y, z) || MOLETOM.rosa;
// o suéter do Maurinho (011-modelos.js do jogo de hoje): o do Patrinho, branco com o ursinho marrom bordado no peito;
// abaixo da barra, sem calça
const SUETER_BRANCO = { claro: 0xfdfbf6, base: 0xf0ebe1, escuro: 0xd6cfc2, urso: 0x8a5a36, sombra: 0x6b4426, tinta: 0x2a1c14 };
// o do Patrinho (SUETER de 011-modelos.js): marrom, com o ursinho branco
export const SUETER_MARROM = { claro: 0x9a6a42, base: 0x8a5a36, escuro: 0x6b4426, urso: 0xfdf8ef, sombra: 0xd9d2c4, tinta: 0x3b2a20 };
const panoSueter = (x, y, P) => ((x + 40) % 4 < 2) === ((y + 40) % 4 < 2) ? P.base : P.claro;
function corpoSueter(v, frenteZ, P){
  const pano = (x, y) => panoSueter(x, y, P);
  for (const lx of [-7, 7]) for (let y = 2; y <= 8; y++) for (let x = lx - 5; x <= lx + 5; x++) for (let z = -5; z <= 5; z++)
    if ((x - lx) ** 2 + z * z <= 27) v.set(x, y, z, COR.pele);
  v.ell(0, 15, 0, 17, 14.4, 14.3, (x, y) => y <= 9 ? COR.pele : y <= 11 ? P.escuro : pano(x, y), (x, y) => y >= 5);
  v.ell(0, 26, 0, 15.8, 8.6, 13.4, (x, y) => y >= 31 ? P.escuro : pano(x, y));
  const dentro = (x, y) => (x * x / 30 + (y - 20) ** 2 / 25 <= 1) || ((x / 5.6) ** 2 + (y - 12.5) ** 2 / 9 <= 1) || ((Math.abs(x) - 5) ** 2 + (y - 25) ** 2 <= 5) || ((Math.abs(x) - 6) ** 2 + (y - 13.5) ** 2 / 2.5 <= 2.2);
  for (let x = -9; x <= 9; x++) for (let y = 9; y <= 28; y++){
    if (!dentro(x, y)) continue;
    const borda = !dentro(x + 1, y) || !dentro(x - 1, y) || !dentro(x, y + 1) || !dentro(x, y - 1);
    v.set(x, y, frenteZ(x, y) + 1, borda ? P.sombra : P.urso);
  }
  const ponto = (x, y, c) => v.set(x, y, frenteZ(x, y) + 1, c);
  for (const x of [-2, 2]) for (const y of [20, 21]) ponto(x, y, P.tinta);
  for (const x of [-1, 0, 1]) ponto(x, 18, P.tinta);
  ponto(0, 17, P.tinta);
  for (const x of [-5, 5]) ponto(x, 25, P.sombra);
}
export function vBracoSueter(P = SUETER_BRANCO){
  const v = new Vox();
  v.ell(0, -7, 0, 5.2, 8.6, 5.2, (x, y) => y <= -13 ? P.escuro : panoSueter(x, y, P));
  v.ell(0, -16, 0.8, 3.6, 3, 3.6, COR.focinho, (x, y) => y <= -14);
  for (let y = -19; y <= -15; y++) for (let z = -5; z <= 5; z++) v.set(0, y, z, null);
  return v;
}

function corpoMoletom(v, frenteZ){
  for (const lx of [-7, 7]) for (let y = 2; y <= 8; y++) for (let x = lx - 5; x <= lx + 5; x++) for (let z = -5; z <= 5; z++)
    if ((x - lx) ** 2 + z * z <= 28) v.set(x, y, z, y <= 3 ? MOLETOM.punho : panoMoletom(x, y, z));
  v.ell(0, 15, 0, 17.4, 14.6, 14.4, panoMoletom, (x, y) => y >= 5);
  v.ell(0, 26, 0, 15.8, 8.6, 13.4, panoMoletom);
  // capuz amontoado atrás do pescoço
  v.ell(0, 30, -9, 14, 6, 7, panoMoletom, (x, y, z) => z <= -6);
  for (let x = -12; x <= 12; x++){ const y = 35 - Math.round(x * x / 40); for (let z = -16; z <= -6; z++) if (v.has(x, y, z) && !v.has(x, y + 1, z)) v.set(x, y, z, MOLETOM.punho); }
  // P vermelho aplicado no peito, com a borda mais escura
  const noP = (x, y) => (x >= -6 && x <= -3 && y >= 7 && y <= 21) ||
    ((x / 6.2) ** 2 + ((y - 16.5) / 5) ** 2 <= 1 && !((x / 2.8) ** 2 + ((y - 16.5) / 2) ** 2 <= 1) && x >= -6);
  for (let x = -7; x <= 7; x++) for (let y = 6; y <= 22; y++){
    if (!noP(x, y)) continue;
    const borda = !noP(x + 1, y) || !noP(x - 1, y) || !noP(x, y + 1) || !noP(x, y - 1);
    v.set(x, y, frenteZ(x, y) + 1, borda ? MOLETOM.pBorda : MOLETOM.p);
  }
  // cordão verde-água: laço embaixo do queixo e duas pontas com nó
  const cordao = (x, y, dz = 1, c = MOLETOM.cordao) => { const z = frenteZ(x, y); if (z != null) v.set(x, y, z + dz, c); };
  for (const [x, y] of [[-1, 27], [0, 27], [1, 27], [-2, 28], [2, 28], [-3, 28], [3, 28]]) cordao(x, y, 1, MOLETOM.cordaoE);
  for (let y = 26; y >= 18; y--) cordao(-1 - Math.round((26 - y) * 0.25), y);
  for (let y = 26; y >= 15; y--) cordao(1 + Math.round((26 - y) * 0.3), y);
  for (const [x, y] of [[-3, 17], [-2, 17], [-3, 18], [-2, 18], [3, 14], [4, 14], [3, 15], [4, 15]]) cordao(x, y, 2, MOLETOM.cordaoE);
}
export function vBracoMoletom(){
  const v = new Vox();
  v.ell(0, -7, 0, 5.2, 8.6, 5.2, (x, y, z) => y <= -13 ? MOLETOM.punho : panoMoletom(x, y, z));
  v.ell(0, -16, 0.8, 3.6, 3, 3.6, COR.focinho, (x, y) => y <= -14);
  for (let y = -19; y <= -15; y++) for (let z = -5; z <= 5; z++) v.set(0, y, z, null);
  return v;
}


// Os modelos de corpo inteiro, como os MODELOS de src/jogo/personagens.js da Joli Farm: o corpo, o braço, o pé, onde ficam
// o ombro, o quadril e a mão, e o tamanho. Um cubinho é 1/57; o Ed fica com 3/4 do desenho (uns 0,9 ladrilho de altura).
const BASE = { braco: vBraco, pe: vPe, ombro: [15.5, 28.5, 1], quadril: [7, 9], mao: [-16, 1.5], escala: 0.75 };
/** o tom mais claro do macacão, para o bolso de um porquinho novo */
export const corDoBolso = cor => new THREE.Color(cor).lerp(new THREE.Color(0xffffff), 0.38).getHex();
/** O modelo de um porquinho do save: um da família da Joli (pelo `modelo`) ou um novo, de macacão da cor dele. */
export function modeloDe(P){
  const F = FAMILIA_JOLI[P.modelo];
  if (F && !P.cor) return F;
  const cor = P.cor ?? COR.ed, bolso = corDoBolso(cor), escala = F ? F.escala : 0.75;
  // o Pelúcio, o Patrinho e o Maurinho trocando de visual no guarda-roupa vestem um macacão (a cor nova)
  return { ...BASE, escala, chave: 'macacao' + cor.toString(16) + '_' + escala, corpo: () => vPorco(cor, bolso), cor };
}
// a família da Joli Farm, com o tamanho de cada um de lá (o Hud é o pequenino, o Dani o caçula grandão)
export const FAMILIA_JOLI = {
  ed: { ...BASE, nome: 'Ed', sobre: 'O fazendeiro. Macacão amarelo.', corpo: () => vPorco(COR.ed, COR.edBolso), cor: COR.ed },
  beto: { ...BASE, nome: 'Beto', sobre: 'Dono do Joli Market. Macacão azul.', corpo: () => vPorco(COR.beto, COR.betoBolso), cor: COR.beto },
  dani: { ...BASE, nome: 'Dani', sobre: 'O caçula grandão. Jardineira lilás.', corpo: () => vPorco(COR.dani, COR.daniBolso), escala: 0.82, cor: COR.dani },
  hud: { ...BASE, nome: 'Hud', sobre: 'O irmão pequenino, metade do Ed.', corpo: () => vPorco(COR.ed, COR.edBolso), escala: 0.45, cor: COR.ed },
  pelucio: { ...BASE, nome: 'Pelúcio', sobre: 'Dono da Joli Coffee. Moletom rosa.', corpo: () => vPorco(0, 0, 'moletom'), braco: vBracoMoletom, cor: MOLETOM.rosa },
  milton: { ...BASE, nome: 'Milton', sobre: 'O piloto do teco-teco. Pequenino, de moletom.', corpo: () => vPorco(0, 0, 'moletom'), braco: vBracoMoletom, escala: 0.5, cor: MOLETOM.rosa },
  patrinho: { ...BASE, nome: 'Patrinho', sobre: 'O cozinheiro. Suéter marrom.', corpo: () => vPorco(0, 0, 'sueter'), braco: () => vBracoSueter(SUETER_MARROM), cor: SUETER_MARROM.base },
  maurinho: { ...BASE, nome: 'Maurinho', sobre: 'O arquiteto. Suéter branco e óculos.', corpo: () => vPorco(0, 0, 'sueterBranco', true), braco: () => vBracoSueter(), cor: SUETER_BRANCO.base },
  popo: { ...BASE, nome: 'Popo', sobre: 'O irmão mais velho. Macacão azul forte.', corpo: () => vPorco(COR.popo, COR.popoBolso), escala: 0.6, cor: COR.popo },
  popi: { ...BASE, nome: 'Popi', sobre: 'A irmã mais velha. Macacão rosa.', corpo: () => vPorco(COR.popi, COR.popiBolso), escala: 0.6, cor: COR.popi },
};
for (const [k, F] of Object.entries(FAMILIA_JOLI)) F.chave = k;
/** as cores de macacão para um porquinho novo e para o guarda-roupa */
export const CORES_MACACAO = [COR.ed, COR.beto, COR.dani, COR.popi, COR.popo, 0x8fd18a, 0xf2a65a, 0xe85d5d, 0x6fd3c9, 0xfdf8ef, 0x5b5b6b, 0xb9895a];
