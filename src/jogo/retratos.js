// Os retratos dos porquinhos (o rosto no painel e na tela inicial): cada modelo desenhado uma vez num palco à parte, com
// a mesma luz do jogo, e guardado como imagem.
import * as THREE from 'three';
import { rendererComoR128 } from '../render/luz-r128.js';
import { geo, malha, AO_SUAVE } from '../render/voxels.js';

const S = 1 / 57, OP = { origin: [0.5, 0, 0.5], jitter: 0.015, ao: AO_SUAVE };
let palco = null;
const cache = new Map();

function montarPalco(){
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const renderer = rendererComoR128({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xa89a78, 0.75));
  const sol = new THREE.DirectionalLight(0xfff0d8, 0.65); sol.position.set(2, 3, 4); scene.add(sol);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  return { renderer, scene, camera, canvas };
}

/** O retrato do modelo M (de modeloDe), como data URL. */
export function retrato(M){
  const k = M.chave || 'p';
  if (cache.has(k)) return cache.get(k);
  try {
    palco ??= montarPalco();
    const { renderer, scene, camera, canvas } = palco;
    const m = malha(geo('corpo:' + k, () => M.corpo().build(S, OP)));
    scene.add(m);
    // o rosto: a cabeça fica de 0,45 a 1,25 do desenho (em unidades de 57 cubinhos)
    camera.position.set(0.32, 0.95, 2.1); camera.lookAt(0, 0.82, 0);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    scene.remove(m);
    cache.set(k, url);
    return url;
  } catch (e) {
    console.warn('retrato', e);
    return '';
  }
}
