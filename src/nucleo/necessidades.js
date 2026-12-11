// As necessidades: o que cai com o tempo, o humor e a nota de cada ação para o livre-arbítrio. Puro, com testes.
import { NECESSIDADES, LISTA_NEC, DORMINDO, HABILIDADES, HAB_MAX, horasDoNivel } from './dados.js';

export const limita = v => Math.max(0, Math.min(100, v));

/** As necessidades cheias, para um porquinho novo (com um pouco de sorte em cada uma). */
export function necessidadesNovas(sorte = () => 0.5){
  return Object.fromEntries(LISTA_NEC.map(n => [n, Math.round(70 + sorte() * 25)]));
}

/** O tempo passando: `horas` de jogo. dormindo: a fome e a bexiga caem mais devagar; sentado: o conforto sobe pelo
 * `conforto` do assento (por hora) em vez de cair. */
export function decair(nec, horas, { dormindo = false, sentado = 0 } = {}){
  for (const n of LISTA_NEC){
    let k = NECESSIDADES[n].cai;
    if (dormindo) k *= DORMINDO[n] ?? 1;
    if (n === 'energia' && dormindo) k = 0;
    if (n === 'conforto' && (sentado || dormindo)) k = -(sentado || 20);
    nec[n] = limita(nec[n] - k * horas);
  }
  return nec;
}

/** O que uma ação dá por hora, por `horas`, multiplicado pela qualidade q do móvel (o que cai não é multiplicado). */
export function aplicar(nec, ef, horas, q = 1){
  for (const n in ef) if (n in nec) nec[n] = limita(nec[n] + ef[n] * horas * (ef[n] > 0 ? q : 1));
  return nec;
}

/** O treino de uma habilidade: `horas` de treino. Devolve o nível novo se ele subiu, senão null. */
export function treinar(P, hab, horas){
  if (!HABILIDADES[hab]) return null;
  P.hab[hab] ??= 0; P.habP[hab] ??= 0;
  if (P.hab[hab] >= HAB_MAX) return null;
  P.habP[hab] += horas;
  const precisa = horasDoNivel(P.hab[hab]);
  if (P.habP[hab] >= precisa){ P.habP[hab] -= precisa; P.hab[hab]++; return P.hab[hab]; }
  return null;
}

/** O humor, de -100 a 100: a média das necessidades com o peso de cada uma. */
export function humor(nec){
  let s = 0, p = 0;
  for (const n of LISTA_NEC){ const w = NECESSIDADES[n].peso; s += w * (nec[n] - 50) / 50; p += w; }
  // a necessidade quase no zero puxa o humor mais para baixo do que a média diria
  for (const n of LISTA_NEC) if (nec[n] < 15) s -= (15 - nec[n]) / 15 * 0.8;
  return Math.max(-100, Math.min(100, Math.round(s / p * 100)));
}
/** A cor do losango em cima do porquinho: verde no bom humor, amarelo no meio, vermelho no ruim. */
export function corDoHumor(h){
  const t = (h + 100) / 200;
  const de = t < 0.5 ? [226, 68, 47] : [245, 209, 66], ate = t < 0.5 ? [245, 209, 66] : [92, 199, 74], u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  return (Math.round(de[0] + (ate[0] - de[0]) * u) << 16) | (Math.round(de[1] + (ate[1] - de[1]) * u) << 8) | Math.round(de[2] + (ate[2] - de[2]) * u);
}

/** Quanto uma necessidade pede atenção: cresce depressa conforme ela cai, e dobra abaixo de 25. */
export function urgencia(v){
  const f = (100 - v) / 100;
  return f * f * 3 * (v < 25 ? 2 : 1);
}
/** A nota de uma ação para o livre-arbítrio: o que ela promete para cada necessidade, pesado pela urgência dela, e
 * dividido pela distância. Uma promessa maior do que falta para encher vale só o que falta. */
export function nota(nec, anuncio, dist = 0, q = 1){
  let s = 0;
  for (const n in anuncio) if (n in nec) s += Math.min(anuncio[n] * q, 100 - nec[n]) * urgencia(nec[n]);
  return s / (1 + dist / 12);
}

/** A necessidade mais baixa (e o valor), para o balão de reclamar. */
export function maisBaixa(nec){
  let m = null;
  for (const n of LISTA_NEC) if (!m || nec[n] < nec[m]) m = n;
  return [m, nec[m]];
}
