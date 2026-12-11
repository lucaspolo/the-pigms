import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CATALOGO } from '../../src/nucleo/dados.js';
import { vagasNoMundo } from '../../src/nucleo/lote.js';
import { desenhoDe } from '../../src/render/moveis.js';

// O assento e o encosto de dados.js medidos no desenho do móvel: um raio de cima acha a almofada, raios de frente para
// trás acham o encosto. Sem isso o porquinho afundava no sofá e sentava com as costas dentro dele.
const CUBO = 1 / 16;
const assentos = Object.entries(CATALOGO).filter(([, M]) => M.vagas.some(V => V.modo === 'senta'));

function medir(tipo){
  const M = CATALOGO[tipo], malha = new THREE.Mesh(desenhoDe(tipo), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  // o desenho tem o meio no centro do móvel; o raio trabalha em ladrilhos a partir do canto, como as vagas
  malha.position.set(M.w / 2, 0, M.d / 2); malha.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  return (origem, dir) => { ray.set(new THREE.Vector3(...origem), new THREE.Vector3(...dir).normalize()); return ray.intersectObject(malha)[0] ?? null; };
}

describe('os assentos', () => {
  it('há assentos para conferir', () => expect(assentos.length).toBeGreaterThanOrEqual(5));

  for (const [tipo, M] of assentos) for (const V of M.vagas.filter(V => V.modo === 'senta')) {
    it(`${tipo}: senta em cima da almofada e com as costas no encosto`, () => {
      expect(V.encosto, 'todo assento diz onde fica o encosto').toBeTypeOf('number');
      const raio = medir(tipo), frente = V.olha === 'tras' ? -1 : 1;
      // a almofada, um pouco à frente do encosto, onde fica o fundo do porquinho
      const z = V.encosto + frente * 0.15;
      const cima = raio([V.p[0], 3, z], [0, -1, 0]);
      expect(cima, 'tem assento embaixo').not.toBeNull();
      expect(Math.abs(cima.point.y - M.assento)).toBeLessThan(CUBO * 0.6);
      // o encosto: nada do móvel entre ele e o porquinho, e alguma coisa logo atrás da face
      let maisPerto = Infinity;
      for (const dx of [-0.15, 0, 0.15]) for (let y = M.assento + 0.05; y < M.assento + 0.4; y += CUBO){
        const h = raio([V.p[0] + dx, y, V.encosto + frente * 0.3], [0, 0, -frente]);
        if (h) maisPerto = Math.min(maisPerto, Math.abs(h.point.z - (V.encosto + frente * 0.3)));
      }
      expect(maisPerto, 'nada do móvel na frente do encosto').toBeGreaterThanOrEqual(0.3 - CUBO * 0.6);
      expect(maisPerto, 'o encosto está logo atrás').toBeLessThan(0.3 + CUBO * 1.6);
    });
  }

  it('o encosto gira com o móvel', () => {
    const [V0] = vagasNoMundo({ tipo: 'poltrona', x: 3, z: 3, rot: 0 }), [V1] = vagasNoMundo({ tipo: 'poltrona', x: 3, z: 3, rot: 1 });
    expect(V0.encosto).toEqual([3.5, 3 + 6 / 16]);
    // girada uma vez, a frente olha para +x: o encosto fica do lado de -x
    expect(V1.encosto[0]).toBeCloseTo(3 + 6 / 16);
    expect(V1.encosto[1]).toBeCloseTo(3.5);
  });
});
