// O toque, o mouse, a pinça e o teclado. Um dedo (ou o botão esquerdo) toca ou arrasta; quem decide se o arrastar é da
// ferramenta (a parede, o piso, o fantasma do móvel) ou da câmera é o modo. Dois dedos, o botão direito e o do meio
// sempre movem a câmera; a pinça e a roda do mouse dão o zoom.
export function criarEntrada(J, canvas){
  const ptrs = new Map();
  let arrasto = null, pinca = null;
  const P = (e) => ({ x: e.clientX, y: e.clientY });
  const chao = (x, y) => J.cena.noChao(x, y);

  function moverCamera(x0, y0, x1, y1){
    const a = chao(x0, y0), b = chao(x1, y1);
    if (!a || !b) return;
    J.cena.cam.alvo.x -= b.x - a.x; J.cena.cam.alvo.z -= b.z - a.z;
    J.limitarCamera();
  }
  canvas.addEventListener('pointerdown', e => {
    J.toque = e.pointerType === 'touch';
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { ...P(e), x0: e.clientX, y0: e.clientY, botao: e.button });
    if (ptrs.size === 2){
      // o segundo dedo: o que a ferramenta estava fazendo para, e vira pinça
      if (arrasto?.modo === 'ferramenta') J.handler()?.sair?.();
      arrasto = null;
      const [a, b] = [...ptrs.values()];
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    }
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p){ if (e.pointerType === 'mouse') J.handler()?.mover?.(chao(e.clientX, e.clientY), false); return; }
    const antes = { x: p.x, y: p.y };
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2 && pinca){
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      moverCamera(pinca.mx, pinca.my, mx, my);
      if (pinca.d > 10) J.zoom(pinca.d / Math.max(10, d));
      pinca = { d, mx, my };
      return;
    }
    if (!arrasto && Math.hypot(p.x - p.x0, p.y - p.y0) > 7){
      const h = J.handler(), camera = p.botao === 1 || p.botao === 2 || !h?.capturaArrasto?.();
      arrasto = { modo: camera ? 'camera' : 'ferramenta' };
      if (!camera) h.inicio(chao(p.x0, p.y0));
    }
    if (arrasto?.modo === 'camera') moverCamera(antes.x, antes.y, p.x, p.y);
    else if (arrasto?.modo === 'ferramenta') J.handler()?.mover(chao(p.x, p.y), true);
  });
  function soltar(e, cancelou = false){
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size){ if (ptrs.size < 2) pinca = null; arrasto = { modo: 'camera' }; for (const q of ptrs.values()){ q.x0 = -9999; } return; }
    pinca = null;
    if (arrasto?.modo === 'ferramenta' && !cancelou) J.handler()?.fim(chao(p.x, p.y));
    else if (!arrasto && !cancelou && p.botao === 0) J.handler()?.tocar(chao(p.x, p.y), e);
    else if (!arrasto && !cancelou && p.botao === 2) J.handler()?.botaoDireito?.(chao(p.x, p.y), e);
    arrasto = null;
  }
  canvas.addEventListener('pointerup', e => soltar(e));
  canvas.addEventListener('pointercancel', e => soltar(e, true));
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); J.zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });

  const teclas = new Set();
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea')) return;
    const k = e.key.toLowerCase();
    teclas.add(k);
    if (k === 'q') J.girar(-1);
    if (k === 'e') J.girar(1);
    if (k === 'r') J.handler()?.girar?.();
    if (k === 'escape'){ J.ui.fecharRoda(); J.handler()?.cancelar?.() ?? J.handler()?.sair?.(); }
    if (k === 'delete' || k === 'backspace') J.handler()?.vender?.();
    if (['0', '1', '2', '3'].includes(k)) J.velocidade(+k);
    if (k === ' '){ e.preventDefault(); J.velocidade(J.vel ? 0 : J.velAntes || 1); }
  });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()));
  addEventListener('blur', () => teclas.clear());
  return {
    /** as setas e o WASD movem a câmera, a cada quadro */
    passo(dt){
      let dx = 0, dz = 0;
      if (teclas.has('w') || teclas.has('arrowup')) dz -= 1;
      if (teclas.has('s') || teclas.has('arrowdown')) dz += 1;
      if (teclas.has('a') || teclas.has('arrowleft')) dx -= 1;
      if (teclas.has('d') || teclas.has('arrowright')) dx += 1;
      if (!dx && !dz) return;
      // na direção da tela: o "para cima" é para longe da câmera
      const az = J.cena.cam.az, v = dt * J.cena.cam.zoom * 1.2;
      const fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az);
      J.cena.cam.alvo.x += (fx * -dz + rx * dx) * v; J.cena.cam.alvo.z += (fz * -dz + rz * dx) * v;
      J.limitarCamera();
    },
  };
}
