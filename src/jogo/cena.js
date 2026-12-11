// O palco: o renderizador com a luz da r128 (como a Joli Farm), a câmera isométrica que gira de 90 em 90 graus, a luz do
// dia andando com o relógio, e as contas de tela para mundo.
import * as THREE from 'three';
import { rendererComoR128 } from '../render/luz-r128.js';
import '../render/voxels.js';
import { W, HT } from '../nucleo/lote.js';

const LEVE = new URLSearchParams(location.search).has('leve');

export function criarCena(canvas){
  const renderer = rendererComoR128({ canvas, antialias: !LEVE, preserveDrawingBuffer: LEVE });
  renderer.setPixelRatio(LEVE ? 1 : Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, -100, 300);
  const ceu = new THREE.HemisphereLight(0xfffaf0, 0xa89a78, 0.6);
  scene.add(ceu);
  const sol = new THREE.DirectionalLight(0xfff0d8, 0.7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(LEVE ? 1024 : 2048, LEVE ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  scene.add(sol, sol.target);

  // a câmera: o alvo no chão, o giro (0 a 3, de 90 em 90 graus a partir do canto de baixo à direita) e o zoom
  const cam = { alvo: new THREE.Vector3(W / 2, 0, HT / 2 - 1), giro: 0, zoom: 11, az: Math.PI / 4, azAlvo: Math.PI / 4 };
  function posicionar(){
    const a = innerWidth / innerHeight, z = cam.zoom;
    camera.left = -z * a; camera.right = z * a; camera.top = z; camera.bottom = -z;
    camera.updateProjectionMatrix();
    const d = 40, el = 0.62;
    camera.position.set(cam.alvo.x + Math.sin(cam.az) * Math.cos(el) * d, Math.sin(el) * d, cam.alvo.z + Math.cos(cam.az) * Math.cos(el) * d);
    camera.lookAt(cam.alvo);
  }
  function redimensionar(){ renderer.setSize(innerWidth, innerHeight, false); posicionar(); }
  addEventListener('resize', redimensionar);
  redimensionar();

  /** de que lado a câmera olha, no chão (para as paredes recortadas): o vetor do alvo até a câmera */
  const lado = () => [Math.sign(Math.round(Math.sin(cam.azAlvo) * 1000)), Math.sign(Math.round(Math.cos(cam.azAlvo) * 1000))];

  // a luz do dia: as cores do céu e do sol por hora (de 0 a 24), misturadas entre a hora de antes e a de depois
  const HORAS = [
    [0, 0x1d2a4a, 0xc4cdf0, 0.42, 0xa9bcff, 0.16], [5, 0x2a3558, 0xc8d0f0, 0.44, 0xb0bcff, 0.18], [6.5, 0xf2b58a, 0xffd2a8, 0.5, 0xffc08a, 0.45],
    [8, 0x9fd8f2, 0xfffaf0, 0.6, 0xfff0d8, 0.7], [16, 0x9fd8f2, 0xfffaf0, 0.6, 0xfff0d8, 0.7], [18, 0xf5a66e, 0xffd9b0, 0.5, 0xffb070, 0.5],
    [19.5, 0x45406e, 0xd0c6e8, 0.46, 0xc0b0ff, 0.22], [21, 0x1d2a4a, 0xc4cdf0, 0.42, 0xa9bcff, 0.16], [24, 0x1d2a4a, 0xc4cdf0, 0.42, 0xa9bcff, 0.16],
  ];
  const ca = new THREE.Color(), cb = new THREE.Color();
  const mix = (a, b, t) => ca.setHex(a).lerp(cb.setHex(b), t).getHex();
  let noite = 0;
  function luzDoDia(hora){
    let i = 0; while (i < HORAS.length - 2 && HORAS[i + 1][0] <= hora) i++;
    const A = HORAS[i], B = HORAS[i + 1], t = (hora - A[0]) / (B[0] - A[0] || 1);
    const fundo = mix(A[1], B[1], t);
    scene.background = new THREE.Color(fundo);
    document.documentElement.style.setProperty('--fundo', '#' + fundo.toString(16).padStart(6, '0'));
    ceu.color.setHex(mix(A[2], B[2], t)); ceu.intensity = A[3] + (B[3] - A[3]) * t;
    sol.color.setHex(mix(A[4], B[4], t)); sol.intensity = A[5] + (B[5] - A[5]) * t;
    // o sol anda de leste a oeste; de noite, a lua fica alta
    const ang = ((hora - 6) / 12) * Math.PI, dia = hora > 6 && hora < 18.5;
    const sx = dia ? Math.cos(ang) * 22 : 8, sy = dia ? Math.max(6, Math.sin(ang) * 30) : 26;
    sol.position.set(cam.alvo.x + sx, sy, cam.alvo.z + 10); sol.target.position.copy(cam.alvo);
    noite = hora < 6 || hora > 19 ? 1 : hora < 7 ? 7 - hora : hora > 18 ? hora - 18 : 0;
  }
  luzDoDia(12);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ponto = new THREE.Vector3();
  /** o ponto do chão embaixo do pixel (x, y) */
  function noChao(x, y, altura = 0){
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plano.constant = -altura;
    return ray.ray.intersectPlane(plano, ponto) ? ponto.clone() : null;
  }
  /** os objetos embaixo do pixel, do mais perto para o mais longe */
  function tocados(x, y, lista){
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(lista, true);
  }

  return {
    renderer, scene, camera, sol, cam, posicionar, luzDoDia, noChao, tocados, lado,
    get noite(){ return noite; },
    girar(d){ cam.giro = (cam.giro + d + 4) % 4; cam.azAlvo += d * Math.PI / 2; },
    passo(dt){
      const d = cam.azAlvo - cam.az;
      if (Math.abs(d) > 1e-4){ cam.az += d * Math.min(1, dt * 9); posicionar(); }
    },
    desenhar(){ renderer.render(scene, camera); },
  };
}
