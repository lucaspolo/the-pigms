// Os móveis em cubinhos, no estilo da Joli Farm: 16 cubinhos por ladrilho. Cada desenho ocupa w × d ladrilhos (x de 0 a
// 16w, z de 0 a 16d, y a partir do chão), com a frente para +z. desenhoDe(tipo) devolve a geometria (do cache).
import * as THREE from 'three';
import { Vox, hash, geo } from './voxels.js';
import { CATALOGO } from '../nucleo/dados.js';
import { vPorco } from './porquinhos.js';

export const VS = 1 / 16;
const MAD = 0x9c6a40, MAD_CLARA = 0xc9935a, MAD_ESC = 0x7a5232, BRANCO = 0xf6f4ee, METAL = 0x9aa3ad, METAL_ESC = 0x6e7780, ROSA = 0xf2a3bd, ROSA_ESC = 0xe07f9f;
const tom = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const veio = (c, k = 0.06) => (x, y, z) => tom(c, 1 - k + hash(x, y, z) * k * 2);
const pernas = (v, x0, z0, x1, z1, alto, c, l = 1) => { for (const [x, z] of [[x0, z0], [x1 - l + 1, z0], [x0, z1 - l + 1], [x1 - l + 1, z1 - l + 1]]) v.box(x, 0, z, x + l - 1, alto, z + l - 1, c); };

const DESENHOS = {
  geladeira(){
    const v = new Vox();
    v.box(2, 0, 3, 13, 0, 12, 0x5b5b6b);
    v.box(1, 1, 2, 14, 20, 13, (x, y, z) => y === 13 ? 0xc9d3d8 : hash(x, y, z) < 0.5 ? 0xeef3f5 : 0xe6edf0);
    v.box(12, 14, 14, 12, 18, 14, METAL); v.box(12, 4, 14, 12, 11, 14, METAL);
    // os ímãs: um porquinho cor-de-rosa e um coração
    v.box(4, 16, 14, 6, 18, 14, ROSA); v.set(5, 17, 15, 0xe2558f); v.box(7, 8, 14, 8, 9, 14, 0xe2442f); v.set(4, 6, 14, 0xf5d142);
    return v;
  },
  fogao(){
    const v = new Vox();
    v.box(1, 0, 2, 14, 8, 13, (x, y, z) => hash(x, y, z) < 0.5 ? 0xf2ece0 : 0xe9e2d4);
    v.box(1, 9, 2, 14, 9, 13, 0x3b3b46);
    for (const [cx, cz] of [[4.5, 5.5], [10.5, 5.5], [4.5, 10.5], [10.5, 10.5]]) for (let x = 2; x <= 13; x++) for (let z = 3; z <= 12; z++){ const d = Math.hypot(x - cx, z - cz); if (d > 1.3 && d < 2.6) v.set(x, 10, z, 0x6b6b75); }
    v.box(4, 2, 14, 11, 6, 14, 0x3a3a44); v.box(5, 3, 14, 10, 5, 14, 0x5a4a3a); v.box(3, 7, 14, 12, 7, 14, METAL);
    v.box(1, 9, 1, 14, 12, 1, 0xe0d8c8); for (const x of [3, 6, 9, 12]) v.set(x, 11, 2, 0x3b3b46);
    return v;
  },
  bancada(){
    const v = new Vox();
    v.box(1, 0, 2, 14, 8, 12, veio(0xb5835a)); v.box(1, 0, 13, 14, 0, 13, MAD_ESC);
    v.box(1, 1, 13, 14, 8, 13, (x, y) => x === 7 || x === 8 || y === 1 || y === 8 ? 0x9a6c45 : 0xc08e62); v.set(5, 5, 14, METAL); v.set(10, 5, 14, METAL);
    v.box(0, 9, 1, 15, 9, 14, (x, y, z) => (x + z) % 2 ? 0xe9e2d6 : 0xdcd4c6);
    v.box(3, 10, 4, 8, 10, 8, 0xc99a66); v.box(10, 10, 4, 12, 13, 6, 0xf5d142); v.box(10, 14, 4, 12, 14, 6, 0xe2442f);
    return v;
  },
  mesa(){
    const v = new Vox();
    pernas(v, 2, 3, 29, 12, 6, MAD, 2);
    v.box(1, 7, 2, 30, 8, 13, veio(MAD_CLARA, 0.04));
    v.box(12, 9, 6, 19, 9, 9, 0xfbf6ea); v.box(15, 10, 7, 16, 12, 8, 0x7fcdd3); v.box(14, 13, 7, 17, 14, 8, 0xf28ab8); v.set(15, 15, 8, 0xf5d142);
    return v;
  },
  cadeira(){
    const v = new Vox();
    pernas(v, 4, 3, 11, 12, 4, MAD);
    v.box(3, 5, 3, 12, 5, 12, veio(MAD_CLARA));
    v.box(4, 6, 2, 4, 12, 3, MAD); v.box(11, 6, 2, 11, 12, 3, MAD); v.box(4, 9, 2, 11, 9, 2, MAD_CLARA); v.box(4, 12, 2, 11, 12, 2, MAD_CLARA);
    return v;
  },
  privada(){
    const v = new Vox();
    v.box(5, 0, 6, 10, 3, 11, BRANCO);
    v.ell(7.5, 4, 9.5, 4.2, 1.6, 4.4, BRANCO, (x, y) => y >= 3);
    v.box(5, 5, 7, 10, 5, 12, null); v.box(6, 4, 8, 9, 4, 11, 0x9fd8f2);
    v.box(3, 3, 2, 12, 10, 5, (x, y, z) => hash(x, y, z) < 0.5 ? BRANCO : 0xeceae2); v.box(10, 9, 6, 11, 9, 6, METAL);
    return v;
  },
  chuveiro(){
    const v = new Vox();
    v.box(0, 0, 0, 15, 1, 15, (x, y, z) => (x + z) % 3 ? 0xdfe9ee : 0xcfdde4);
    v.box(7, 2, 1, 8, 22, 1, METAL); v.box(5, 22, 1, 10, 22, 6, METAL_ESC); v.box(5, 21, 3, 10, 21, 6, METAL);
    for (const [x, z] of [[0, 15], [15, 15], [0, 0], [15, 0]]) v.box(x, 2, z, x, 23, z, 0xfdfbf6);
    v.box(0, 23, 0, 15, 23, 0, 0xfdfbf6); v.box(0, 23, 15, 15, 23, 15, 0xfdfbf6); v.box(0, 23, 0, 0, 23, 15, 0xfdfbf6); v.box(15, 23, 0, 15, 23, 15, 0xfdfbf6);
    v.box(11, 9, 1, 12, 10, 2, 0xf5d142); v.box(3, 10, 1, 4, 12, 2, ROSA);
    return v;
  },
  banheira(){
    const v = new Vox();
    for (const [x, z] of [[2, 2], [29, 2], [2, 13], [29, 13]]) v.box(x, 0, z, x, 1, z, 0xd8b04a);
    v.box(1, 2, 1, 30, 8, 14, (x, y, z) => y === 8 ? 0xfdfbf6 : hash(x, y, z) < 0.5 ? BRANCO : 0xebe8e0);
    v.box(3, 4, 3, 28, 8, 12, null);
    v.box(3, 4, 3, 28, 6, 12, 0x9fd8f2);
    for (let i = 0; i < 46; i++){ const x = 3 + Math.floor(hash(i, 1, 7) * 26), z = 3 + Math.floor(hash(i, 5, 2) * 10); v.set(x, 7, z, 0xffffff); if (hash(i, 9, 9) < 0.3) v.set(x, 8, z, 0xffffff); }
    v.box(28, 9, 7, 30, 9, 8, METAL); v.box(28, 8, 7, 28, 8, 8, METAL);
    v.set(5, 7, 7, 0xf5d142); v.set(5, 8, 7, 0xf5d142); v.set(5, 8, 8, 0xf08a2c);
    return v;
  },
  pia(){
    const v = new Vox();
    v.box(6, 0, 7, 9, 7, 10, BRANCO);
    v.box(3, 8, 4, 12, 10, 13, (x, y, z) => hash(x, y, z) < 0.5 ? BRANCO : 0xeceae2); v.box(5, 10, 6, 10, 10, 11, null); v.box(5, 9, 6, 10, 9, 11, 0xc8e6f0);
    v.box(7, 11, 4, 8, 13, 5, METAL); v.box(7, 13, 6, 8, 13, 7, METAL);
    v.box(4, 13, 1, 11, 21, 1, MAD_CLARA); v.box(5, 14, 2, 10, 20, 2, (x, y) => (x + y) % 5 === 0 ? 0xe9f6fb : 0xbfe3f0);
    v.set(11, 11, 12, ROSA); v.set(11, 12, 12, ROSA);
    return v;
  },
  cama(){
    const v = new Vox();
    pernas(v, 1, 1, 14, 30, 1, MAD_ESC, 2);
    v.box(1, 2, 1, 14, 3, 30, veio(MAD));
    v.box(1, 4, 2, 14, 5, 30, 0xfbf6ea);
    v.box(1, 5, 11, 14, 6, 30, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? 0x9fc2e8 : 0x8db3df); v.box(0, 2, 12, 0, 5, 30, 0x8db3df); v.box(15, 2, 12, 15, 5, 30, 0x8db3df);
    v.box(3, 6, 3, 12, 7, 8, 0xffffff);
    v.box(0, 0, 0, 15, 11, 1, veio(MAD)); v.box(0, 11, 0, 15, 11, 1, MAD_ESC);
    v.box(6, 7, 2, 9, 9, 2, ROSA); v.set(7, 10, 2, ROSA); v.set(8, 10, 2, ROSA);
    return v;
  },
  camaCasal(){
    const v = new Vox();
    pernas(v, 1, 1, 30, 30, 1, MAD_ESC, 2);
    v.box(1, 2, 1, 30, 3, 30, veio(MAD));
    v.box(1, 4, 2, 30, 5, 30, 0xfbf6ea);
    v.box(1, 5, 11, 30, 7, 30, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? 0xf3b6c8 : 0xeaa6bb); v.box(0, 2, 12, 0, 6, 30, 0xeaa6bb); v.box(31, 2, 12, 31, 6, 30, 0xeaa6bb);
    v.box(3, 6, 3, 13, 7, 8, 0xffffff); v.box(18, 6, 3, 28, 7, 8, 0xffffff);
    v.box(0, 0, 0, 31, 13, 1, veio(MAD)); v.box(0, 13, 0, 31, 13, 1, MAD_ESC);
    for (const cx of [9, 22]){ v.box(cx - 2, 8, 2, cx + 1, 10, 2, ROSA); v.set(cx - 1, 11, 2, ROSA); v.set(cx, 11, 2, ROSA); }
    return v;
  },
  guardaRoupa(){
    const v = new Vox();
    v.box(1, 0, 3, 14, 21, 13, veio(0xb5835a));
    v.box(1, 1, 14, 14, 20, 14, (x, y) => x === 7 || x === 8 ? 0x8a5a36 : y % 6 === 0 ? 0xa97a52 : 0xc08e62);
    v.box(6, 10, 15, 6, 12, 15, 0xf5d142); v.box(9, 10, 15, 9, 12, 15, 0xf5d142);
    v.box(0, 22, 2, 15, 23, 14, MAD_ESC);
    return v;
  },
  espelho(){
    const v = new Vox();
    v.box(4, 0, 6, 11, 0, 10, MAD_ESC); v.box(4, 1, 8, 4, 3, 8, MAD); v.box(11, 1, 8, 11, 3, 8, MAD);
    for (let x = 2; x <= 13; x++) for (let y = 3; y <= 19; y++){ const d = ((x - 7.5) / 5.6) ** 2 + ((y - 11) / 8.4) ** 2; if (d <= 1) v.set(x, y, 8, d > 0.72 ? MAD_CLARA : (x + y) % 6 === 0 ? 0xeef9fd : 0xc2e6f3); }
    return v;
  },
  sofa(){
    const v = new Vox(), c = 0x7fc4c0, c2 = 0x6db3ae, c3 = 0x9fd6d2;
    pernas(v, 2, 4, 29, 13, 0, MAD_ESC);
    v.box(1, 1, 3, 30, 4, 14, c2);
    v.box(2, 5, 5, 15, 6, 14, (x, y, z) => hash(x, y, z) < 0.5 ? c3 : c); v.box(16, 5, 5, 29, 6, 14, (x, y, z) => hash(x, y, z) < 0.5 ? c3 : c);
    v.box(1, 5, 2, 30, 11, 4, (x, y, z) => y === 11 ? c3 : c);
    v.box(0, 1, 2, 1, 8, 14, c2); v.box(30, 1, 2, 31, 8, 14, c2);
    // as almofadas nos cantos, junto dos braços: no meio de cada lugar senta o porquinho
    v.box(2, 7, 5, 3, 10, 6, 0xf5d142); v.box(28, 7, 5, 29, 10, 6, ROSA);
    return v;
  },
  poltrona(){
    const v = new Vox(), c = 0xe8b84a, c2 = 0xd4a33a;
    pernas(v, 2, 4, 13, 13, 0, MAD_ESC);
    v.box(1, 1, 3, 14, 4, 14, c2); v.box(3, 5, 5, 12, 6, 14, (x, y, z) => hash(x, y, z) < 0.5 ? 0xf2c95c : c);
    v.box(1, 5, 2, 14, 12, 4, c); v.box(0, 1, 2, 2, 8, 14, c2); v.box(13, 1, 2, 15, 8, 14, c2);
    v.box(5, 9, 5, 10, 11, 5, 0xfbf6ea);
    return v;
  },
  tv(){
    const v = new Vox();
    v.box(1, 0, 4, 14, 5, 12, veio(MAD)); v.box(2, 1, 12, 13, 4, 12, 0x8a5a36); v.set(7, 3, 13, 0xf5d142); v.set(8, 3, 13, 0xf5d142);
    v.box(2, 6, 5, 13, 14, 11, 0x6a6f7b); v.box(3, 7, 12, 12, 13, 12, 0x2b3440);
    v.box(13, 8, 12, 13, 9, 12, 0xe2442f);
    for (let i = 0; i <= 4; i++){ v.set(6 - i, 15 + i, 8, METAL); v.set(9 + i, 15 + i, 8, METAL); }
    return v;
  },
  som(){
    const v = new Vox();
    v.box(2, 0, 5, 13, 7, 11, 0xe2442f); v.box(2, 8, 6, 13, 8, 10, 0xc93a28);
    for (const cx of [4.5, 10.5]) for (let x = 2; x <= 13; x++) for (let y = 1; y <= 7; y++) if (Math.hypot(x - cx, y - 3.5) <= 2.1) v.set(x, y, 12, (x + y) % 2 ? 0x3b3b46 : 0x55555f);
    v.box(6, 5, 12, 9, 6, 12, 0xf5d142); v.box(4, 9, 8, 4, 10, 8, 0x3b3b46); v.box(11, 9, 8, 11, 10, 8, 0x3b3b46); v.box(4, 11, 8, 11, 11, 8, 0x3b3b46);
    v.box(13, 9, 6, 13, 14, 6, METAL);
    return v;
  },
  telefone(){
    const v = new Vox();
    pernas(v, 4, 4, 11, 11, 8, MAD);
    v.box(3, 9, 3, 12, 9, 12, veio(MAD_CLARA));
    v.box(5, 10, 6, 10, 11, 10, ROSA); v.box(5, 12, 7, 10, 12, 9, ROSA_ESC); v.box(5, 13, 7, 5, 13, 9, ROSA_ESC); v.box(10, 13, 7, 10, 13, 9, ROSA_ESC);
    v.box(7, 11, 10, 8, 11, 10, 0xfbf6ea);
    return v;
  },
  computador(){
    const v = new Vox();
    pernas(v, 1, 1, 14, 13, 8, MAD, 2);
    v.box(0, 9, 0, 15, 10, 14, veio(MAD_CLARA));
    v.box(3, 11, 2, 12, 18, 5, 0xe9e2d0); v.box(4, 12, 6, 11, 17, 6, (x, y) => y === 17 ? 0x5f8fc8 : 0x3d6ea8); v.box(6, 11, 6, 9, 11, 7, 0xe9e2d0);
    v.box(4, 11, 9, 11, 11, 11, 0xd8d0bc); v.set(13, 11, 10, 0xd8d0bc);
    v.box(13, 11, 3, 14, 13, 4, 0xf5d142);
    // a cadeira de rodinha, de costas para a frente
    v.box(5, 0, 21, 10, 0, 26, 0x3b3b46); v.box(7, 1, 23, 8, 4, 24, METAL);
    v.box(4, 5, 19, 11, 6, 26, 0x4a4a55); v.box(4, 7, 27, 11, 13, 28, 0x55555f); v.box(7, 6, 27, 8, 6, 27, METAL);
    return v;
  },
  xadrez(){
    const v = new Vox();
    v.box(6, 0, 6, 9, 0, 9, MAD_ESC); v.box(7, 1, 7, 8, 6, 8, MAD);
    v.box(2, 7, 2, 13, 8, 13, veio(MAD));
    v.box(3, 9, 3, 12, 9, 12, (x, y, z) => ((x + z) % 2) ? 0xfbf6ea : 0x3b2a20);
    for (const [x, z, c] of [[4, 4, 0xfbf6ea], [6, 4, 0xfbf6ea], [9, 5, 0xfbf6ea], [5, 11, 0x2d2a2a], [8, 10, 0x2d2a2a], [11, 11, 0x2d2a2a]]){ v.set(x, 10, z, c); v.set(x, 11, z, c); }
    return v;
  },
  estante(){
    const v = new Vox(), cores = [0xe2442f, 0x3a78d0, 0xf5d142, 0x5aa83c, 0xf28ab8, 0x7fcdd3, 0xf08a2c, 0xfbf6ea];
    v.box(1, 0, 4, 14, 22, 13, veio(MAD));
    for (const [y0, y1] of [[2, 7], [9, 14], [16, 20]]){
      v.box(2, y0, 6, 13, y1, 13, null);
      for (let x = 2; x <= 13; x++){ if (hash(x, y0, 1) < 0.15) continue; const h = y0 + 2 + Math.floor(hash(x, y0, 3) * (y1 - y0 - 1)); v.box(x, y0, 7, x, Math.min(h, y1), 12, cores[Math.floor(hash(x, y0, 5) * cores.length)]); }
    }
    return v;
  },
  planta(){
    const v = new Vox();
    v.box(5, 0, 5, 10, 4, 10, (x, y) => y === 4 ? 0xb05a33 : 0xc4673d); v.box(6, 4, 6, 9, 4, 9, 0x6b4426);
    v.ell(7.5, 9, 7.5, 5.2, 5, 5.2, (x, y, z) => hash(x, y, z) < 0.45 ? 0x5aa845 : hash(z, x, y) < 0.5 ? 0x4f9a3d : 0x6cbf52, (x, y, z) => y >= 5 && hash(x, y, z) > 0.18);
    return v;
  },
  vasoFlor(){
    const v = new Vox();
    v.box(5, 0, 5, 10, 4, 10, (x, y) => y === 4 ? 0x5a8fd0 : 0x6fa0e0);
    v.ell(7.5, 6, 7.5, 3.6, 2.4, 3.6, 0x5aa845, (x, y) => y >= 5);
    for (const [x, z, c] of [[5, 6, 0xf28ab8], [9, 5, 0xf5d142], [7, 9, 0xf28ab8], [10, 9, 0xe2558f], [6, 7, 0xfbf6ea], [8, 7, 0xe2558f]]){ v.set(x, 8, z, c); v.set(x, 9, z, c); v.set(x + 1, 8, z, c); }
    return v;
  },
  luminaria(){
    const v = new Vox();
    v.ell(7.5, 0, 7.5, 3, 0.6, 3, 0x8a6a3a); v.box(7, 1, 7, 8, 15, 8, 0xc9a24a);
    v.box(4, 16, 4, 11, 20, 11, (x, y) => y === 16 ? 0xe8d6a8 : 0xfff3cf); v.box(5, 16, 5, 10, 19, 10, null);
    v.box(7, 15, 7, 8, 16, 8, 0xfff8d0);
    return v;
  },
  estatua(){
    const v = new Vox();
    v.box(3, 0, 3, 12, 4, 12, (x, y, z) => y === 4 ? 0xc9c4b8 : hash(x, y, z) < 0.5 ? 0xb8b2a6 : 0xaaa498);
    return v;
  },
  caixaCorreio(){
    const v = new Vox();
    v.box(7, 0, 7, 8, 9, 8, veio(MAD));
    v.box(4, 10, 3, 11, 14, 12, 0x3a78d0); v.box(5, 15, 3, 10, 15, 12, 0x3a78d0); v.box(4, 10, 13, 11, 14, 13, 0x2f62ad);
    v.box(6, 12, 14, 9, 12, 14, 0xf5d142);
    return v;
  },
  poca(){
    const v = new Vox();
    for (let x = 1; x <= 14; x++) for (let z = 1; z <= 14; z++){ const d = ((x - 7.5) / 6.5) ** 2 + ((z - 7.5) / 5.5) ** 2 + (hash(x, 0, z) - 0.5) * 0.3; if (d <= 1) v.set(x, 0, z, d < 0.5 ? 0xb8e2f2 : 0xa2d6ea); }
    return v;
  },
};

/** A geometria do móvel (do cache), com a origem no meio da pegada sem giro, no chão. */
export function desenhoDe(tipo){
  const M = CATALOGO[tipo];
  return geo('movel:' + tipo, () => DESENHOS[tipo]().build(VS, { origin: [M.w * 8, 0, M.d * 8], jitter: 0.03 }));
}
/** O porquinho de pedra da estátua: o vPorco com as cores viradas pedra, menor. */
export function desenhoEstatuaPorco(){
  return geo('estatuaPorco', () => {
    const v = vPorco();
    for (let i = 0; i < v.n; i++){ const c = new THREE.Color(v.C[i]), l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11); v.C[i] = new THREE.Color(0.55 + l * 0.35, 0.53 + l * 0.34, 0.5 + l * 0.32).getHex(); }
    return v.build(1 / 57 * 0.42, { jitter: 0.03 });
  });
}
/** a bandeirinha da caixa de correio (sobe com conta para pagar) */
export function desenhoBandeira(){
  return geo('bandeira', () => { const v = new Vox(); v.box(0, 0, 0, 0, 5, 0, 0x6e7780); v.box(0, 3, 1, 0, 5, 3, 0xe2442f); return v.build(VS, { origin: [0, 0, 0], jitter: 0 }); });
}
/** as peças de mão dos gestos: o prato com o sanduíche, o livro e o fone do telefone */
export function desenhoPeca(nome){
  return geo('peca:' + nome, () => {
    const v = new Vox();
    if (nome === 'prato'){ v.ell(0, 0, 0, 4, 0.5, 4, 0xfbf6ea); v.box(-2, 1, -2, 2, 1, 2, 0xe9c27a); v.box(-2, 2, -2, 2, 2, 2, 0x6cbf47); v.box(-2, 3, -2, 2, 3, 2, 0xe9c27a); }
    else if (nome === 'livro'){ v.box(-3, -4, -1, 3, 4, 1, 0x3a78d0); v.box(-2, -3, 2, 2, 3, 2, 0xfbf6ea); }
    else if (nome === 'fone'){ v.box(-1, -4, -1, 1, 4, 1, ROSA); v.box(-1, 4, -1, 1, 5, 2, ROSA_ESC); v.box(-1, -5, -1, 1, -4, 2, ROSA_ESC); }
    else if (nome === 'esponja'){ v.box(-2, -1, -2, 2, 1, 2, 0xf5d142); }
    return v.build(1 / 40, { jitter: 0.02 });
  });
}
