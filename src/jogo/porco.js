// O boneco do porquinho: a classe Porco da Joli Farm (src/jogo/personagens.js), com o corpo, os dois braços e os dois pés
// em grupos separados para andar e gesticular, e mais o que um porquinho do The Pigms faz: sentar, deitar na cama, comer,
// ler, digitar, falar ao telefone, dançar, abraçar. O losango em cima da cabeça mostra quem está escolhido e o humor.
import * as THREE from 'three';
import { geo, malha, AO_SUAVE } from '../render/voxels.js';
import { modeloDe } from '../render/porquinhos.js';
import { desenhoPeca } from '../render/moveis.js';
import { PASSO } from '../nucleo/dados.js';

const S = 1 / 57, OP = { origin: [0.5, 0, 0.5], jitter: 0.015, ao: AO_SUAVE };
// o losango (o plumbob do The Sims): um octaedro esticado, sem sombreamento, na cor do humor
const GEO_LOSANGO = new THREE.OctahedronGeometry(0.11, 0);
GEO_LOSANGO.scale(0.8, 1.5, 0.8);

export class Porco {
  constructor(P){
    this.id = P.id; this.nome = P.nome;
    this.g = new THREE.Group();
    // o pivô: deitar gira ele, e o corpo e os pés vão juntos
    this.pivo = new THREE.Group(); this.g.add(this.pivo);
    this.corpo = new THREE.Group(); this.pivo.add(this.corpo);
    this.pos = new THREE.Vector2(P.pos[0], P.pos[1]); this.ang = P.ang || 0; this.angAlvo = this.ang;
    this.pontos = []; this.fase = 0; this.t = 0; this.pulo = 0; this.aceno = 0;
    this.modo = 'pe'; this.gesto = null; this.altBase = 0;
    this.montar(modeloDe(P));
    this.losango = new THREE.Mesh(GEO_LOSANGO, new THREE.MeshBasicMaterial({ color: 0x5cc74a }));
    this.losango.visible = false; this.g.add(this.losango);
    this.g.userData.porco = this;
    this.colocar(this.pos.x, this.pos.y);
  }
  /** monta (ou troca) o desenho: o corpo, os braços, os pés e a mão */
  montar(M){
    this.M = M;
    const k = M.chave || 'p';
    for (const c of [...this.corpo.children]) this.corpo.remove(c);
    if (this.pE){ this.pivo.remove(this.pE); this.pivo.remove(this.pD); }
    const corpo = malha(geo('corpo:' + k, () => M.corpo().build(S, OP)));
    corpo.userData.porco = this; this.corpo.add(corpo);
    const gb = geo('braco:' + k, () => M.braco().build(S, OP)), gp = geo('pe:' + k, () => M.pe().build(S, OP));
    const membro = (pai, g, x, y, z) => { const o = new THREE.Group(); o.position.set(x * S, y * S, z * S); const m = malha(g); m.userData.porco = this; o.add(m); pai.add(o); return o; };
    const [ox, oy, oz] = M.ombro, [qx, qy] = M.quadril;
    this.bE = membro(this.corpo, gb, -ox, oy, oz); this.bD = membro(this.corpo, gb, ox, oy, oz);
    this.pE = membro(this.pivo, gp, -qx, qy, 0); this.pD = membro(this.pivo, gp, qx, qy, 0);
    this.mao = new THREE.Group(); this.mao.position.set(0, M.mao[0] * S, M.mao[1] * S); this.bD.add(this.mao);
    this.escala = M.escala;
    this.pivo.scale.setScalar(this.escala);
    this.altura = 72 * S * this.escala;
    const gc = corpo.geometry; if (!gc.boundingBox) gc.computeBoundingBox();
    this.costas = -gc.boundingBox.min.z * this.escala; this.fundo = gc.boundingBox.min.y * this.escala;
    this.losango && (this.losango.position.y = this.altura + 0.3);
    this.peca(this.nomePeca || null);
  }
  colocar(x, z){ this.pos.set(x, z); this.g.position.set(x, this.altBase, z); }
  /** anda pelos pontos (centros de ladrilho ou pontos soltos); aoChegar quando chega no último */
  seguir(pontos, aoChegar = null){ this.levantar(); this.pontos = pontos.slice(); this.aoChegar = aoChegar; if (!this.pontos.length && aoChegar) aoChegar(); }
  get andando(){ return this.pontos.length > 0; }
  parar(){ this.pontos = []; this.aoChegar = null; }
  olharPara(x, z){ this.angAlvo = Math.atan2(x - this.pos.x, z - this.pos.y); }
  /** senta com o fundo da barriga na altura y (o assento), virado para ang */
  sentar(y, ang){ this.modo = 'senta'; this.altBase = y + 0.01 - this.fundo; this.ang = this.angAlvo = ang; this.pivo.rotation.x = 0; this.pivo.position.set(0, 0, 0); }
  /** deita de costas na altura y (o colchão), com a cabeça para trás de ang e o meio do corpo no ponto de agora */
  deitar(y, ang){ this.modo = 'deita'; this.altBase = y; this.ang = this.angAlvo = ang; this.pivo.rotation.x = -Math.PI / 2; this.pivo.position.set(0, this.costas, this.altura * 0.42); }
  levantar(){ if (this.modo === 'pe') return; this.modo = 'pe'; this.altBase = 0; this.pivo.rotation.x = 0; this.pivo.position.set(0, 0, 0); }
  /** a peça na mão (prato, livro, fone, esponja) ou null */
  peca(nome){
    this.nomePeca = nome;
    if (this.pecaMesh){ this.mao.remove(this.pecaMesh); this.pecaMesh = null; }
    if (nome){ this.pecaMesh = malha(desenhoPeca(nome)); this.pecaMesh.scale.setScalar(1 / this.escala * 0.75); this.mao.add(this.pecaMesh); }
  }
  pular(){ this.pulo = 0.45; }
  acenar(){ this.aceno = 1.2; }
  /** dtJogo em minutos do jogo (andar), dtReal em segundos (os gestos ficam no ritmo de sempre em qualquer velocidade) */
  atualizar(dtJogo, dtReal){
    this.t += dtReal;
    if (this.pontos.length){
      let passo = PASSO * dtJogo;
      while (passo > 0 && this.pontos.length){
        const p = this.pontos[0], dx = p[0] - this.pos.x, dz = p[1] - this.pos.y, d = Math.hypot(dx, dz);
        if (d <= passo){ this.pos.set(p[0], p[1]); this.pontos.shift(); passo -= d; this.fase += d * 5.2; }
        else { this.pos.x += dx / d * passo; this.pos.y += dz / d * passo; this.angAlvo = Math.atan2(dx, dz); this.fase += passo * 5.2; passo = 0; }
      }
      if (!this.pontos.length){ const cb = this.aoChegar; this.aoChegar = null; if (cb) cb(); }
    }
    let da = this.angAlvo - this.ang;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    this.ang += da * Math.min(1, dtReal * 12);
    if (this.pulo > 0) this.pulo = Math.max(0, this.pulo - dtReal);
    if (this.aceno > 0) this.aceno = Math.max(0, this.aceno - dtReal);
    const pulo = Math.sin(Math.min(1, this.pulo / 0.45) * Math.PI) * 0.22 * this.escala / 0.75;
    this.g.position.set(this.pos.x, this.altBase + pulo, this.pos.y);
    this.g.rotation.y = this.ang;
    this.pose(this.pontos.length > 0);
    if (this.losango.visible){ this.losango.rotation.y += dtReal * 2.2; this.losango.position.y = (this.modo === 'deita' ? this.costas + 0.35 : this.altura + 0.3) + Math.sin(this.t * 2.5) * 0.03; }
  }
  pose(andando){
    const sw = andando ? Math.sin(this.fase) : 0, t = this.t, G = this.gesto;
    this.corpo.rotation.set(0, 0, 0); this.corpo.position.y = 0; this.mao.rotation.set(0, 0, 0);
    this.pE.rotation.set(sw * 0.7, 0, 0); this.pD.rotation.set(-sw * 0.7, 0, 0);
    this.bE.rotation.set(-sw * 0.6, 0, -0.65); this.bD.rotation.set(sw * 0.6, 0, 0.65);
    if (this.modo === 'senta'){ this.pE.rotation.x = this.pD.rotation.x = -1.35; this.bE.rotation.set(-0.5, 0, -0.35); this.bD.rotation.set(-0.5, 0, 0.35); }
    if (this.modo === 'deita'){ this.bE.rotation.set(0, 0, -0.35); this.bD.rotation.set(0, 0, 0.35); }
    if (!andando) switch (G){
      case 'comer': { const k = Math.max(0, Math.sin(t * 2.4)); this.bD.rotation.set(-1.25 - k * 0.9, 0, -0.15); this.bE.rotation.set(-1.0, 0, -0.2); break; }
      case 'cozinhar': this.bD.rotation.set(-1.15 + Math.sin(t * 7) * 0.12, Math.sin(t * 7) * 0.3, 0.25); this.bE.rotation.set(-1.0, 0, -0.3); this.corpo.rotation.x = 0.08; break;
      case 'geladeira': this.bD.rotation.set(-1.4, 0, 0.2); this.bE.rotation.set(-0.3, 0, -0.5); this.corpo.rotation.x = 0.05 + Math.sin(t * 1.5) * 0.03; break;
      case 'digitar': this.bD.rotation.set(-1.3 + Math.sin(t * 19) * 0.07, 0, 0.3); this.bE.rotation.set(-1.3 + Math.cos(t * 17) * 0.07, 0, -0.3); this.corpo.rotation.x = 0.06; break;
      case 'ler': this.bD.rotation.set(-1.35, 0, -0.25); this.bE.rotation.set(-1.35, 0, 0.25); this.corpo.rotation.x = 0.08 + Math.sin(t * 0.7) * 0.02; break;
      case 'telefone': this.bD.rotation.set(-2.55, 0, 1.0); this.bE.rotation.set(-0.4 + Math.sin(t * 2) * 0.2, 0, -0.5); this.corpo.rotation.z = Math.sin(t * 1.3) * 0.04; break;
      case 'dancar': { const b = Math.sin(t * 7); this.bD.rotation.set(-2.5 + b * 0.35, 0, 0.35); this.bE.rotation.set(-2.5 - b * 0.35, 0, -0.35); this.corpo.rotation.z = b * 0.1; this.corpo.position.y = Math.abs(Math.sin(t * 7)) * 0.05; this.pE.rotation.x = b * 0.3; this.pD.rotation.x = -b * 0.3; break; }
      case 'discurso': this.bD.rotation.set(-2.2 + Math.sin(t * 3) * 0.4, 0, 0.5); this.bE.rotation.set(-0.8 + Math.sin(t * 2.3) * 0.25, 0, -0.4); this.corpo.rotation.x = -0.05; break;
      case 'pia': this.bD.rotation.set(-1.0 + Math.sin(t * 9) * 0.1, 0, -0.1); this.bE.rotation.set(-1.0 - Math.sin(t * 9) * 0.1, 0, 0.1); this.corpo.rotation.x = 0.12; break;
      case 'banho': this.bD.rotation.set(-2.7 + Math.sin(t * 8) * 0.2, 0, 0.5); this.bE.rotation.set(-2.7 - Math.sin(t * 8) * 0.2, 0, -0.5); break;
      case 'limpar': this.corpo.rotation.x = 0.4; this.bD.rotation.set(-0.7, Math.sin(t * 5) * 0.6, 0.2); this.bE.rotation.set(-0.5, 0, -0.4); break;
      case 'tv': if (this.modo === 'pe'){ this.bE.rotation.set(0, 0, -0.35); this.bD.rotation.set(0, 0, 0.35); } if (Math.sin(t * 0.9) > 0.92){ this.corpo.rotation.x = -0.12; this.corpo.position.y = Math.abs(Math.sin(t * 16)) * 0.025; } break;
      case 'xadrez': this.bD.rotation.set(-1.1 + Math.max(0, Math.sin(t * 1.4)) * 0.4, 0, 0.1); this.bE.rotation.set(-0.3, 0, -0.5); this.corpo.rotation.x = 0.15; break;
      case 'conversar': this.bD.rotation.set(-1.0 + Math.sin(t * 3.1) * 0.5, 0, 0.4); this.bE.rotation.set(-0.6 + Math.sin(t * 2.3 + 1) * 0.4, 0, -0.45); break;
      case 'ouvir': this.bE.rotation.set(0, 0, -0.4); this.bD.rotation.set(0, 0, 0.4); this.corpo.rotation.z = Math.sin(t * 1.1) * 0.05; break;
      case 'abracar': this.bD.rotation.set(-1.45, 0, -0.75); this.bE.rotation.set(-1.45, 0, 0.75); this.corpo.rotation.x = 0.1; break;
      case 'cocegas': this.bD.rotation.set(-1.3 + Math.sin(t * 25) * 0.2, 0, -0.3); this.bE.rotation.set(-1.3 + Math.cos(t * 23) * 0.2, 0, 0.3); this.corpo.rotation.x = 0.12; break;
      case 'rir': this.corpo.rotation.x = -0.18; this.corpo.position.y = Math.abs(Math.sin(t * 14)) * 0.04; this.bD.rotation.set(-0.9, 0, 0.6); this.bE.rotation.set(-0.9, 0, -0.6); break;
      case 'cochilo': this.corpo.rotation.x = 0.28; this.bE.rotation.set(0, 0, -0.25); this.bD.rotation.set(0, 0, 0.25); break;
      case 'bravo': this.bD.rotation.set(-0.5, 0, 0.1); this.bE.rotation.set(-0.5, 0, -0.1); this.corpo.rotation.z = Math.sin(t * 9) * 0.06; break;
      case 'esperar': this.bE.rotation.set(-0.2, 0, -0.3); this.bD.rotation.set(-0.2, 0, 0.3); break;
    }
    if (this.aceno > 0) this.bD.rotation.set(0, 0, 2.6 + Math.sin(this.aceno * 14) * 0.35);
  }
  /** o ponto acima da cabeça, no mundo (para os balões) */
  topo(v = new THREE.Vector3()){ return v.set(this.pos.x, (this.modo === 'deita' ? this.costas + 0.25 : this.altura + 0.1) + this.g.position.y, this.pos.y); }
}
