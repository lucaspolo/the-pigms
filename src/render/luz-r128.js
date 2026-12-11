// A luz e a cor do three.js r128, sobre o three.js de hoje. O jogo foi pintado e iluminado na r128 (as cores das paletas,
// a força de cada luz, o céu); entre a r128 e a de hoje, o three.js mudou três coisas que mudariam a imagem:
// - a gerência de cor (r152): as cores em hexadecimal passaram a ser lidas como sRGB e convertidas, e a tela ganhou a
//   conversão de volta. Aqui ela fica desligada, e a saída é linear, como era;
// - as luzes "legadas" saíram (r155/r165): a r128 multiplicava a cor de toda luz por π por baixo do pano. Aqui o trecho
//   de shader das luzes multiplica de novo (a luz ambiente, a do céu, a direcional e a pontual);
// - o enfraquecimento da luz pontual com a distância virou o físico (inverso do quadrado). Aqui volta o da r128: linear
//   até o alcance (`distance`), elevado ao `decay`.
// ⚠️ Os trechos trocados são conferidos: se uma versão nova do three.js mudar o texto deles, o jogo para na abertura com
// o erro, em vez de mudar a imagem sem ninguém ver. Ao atualizar o three.js, compare as capturas antes e depois.
import * as THREE from 'three';

const PONTUAL_R128 = `float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	// three.js r128, sem as luzes físicas
	if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) {
		return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
	}
	return 1.0;
}`;

/** @type {Array<[string | RegExp, string]>} */
const TROCAS = [
  ['vec3 irradiance = ambientLightColor;', 'vec3 irradiance = ambientLightColor * PI;'],
  ['light.color = directionalLight.color;', 'light.color = directionalLight.color * PI;'],
  ['light.color = pointLight.color;', 'light.color = pointLight.color * PI;'],
  ['vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;'],
  [/float getDistanceAttenuation\([^)]*\) \{[\s\S]*?return distanceFalloff;\s*\}/, PONTUAL_R128],
];

let feito = false;
// chame uma vez, antes de criar o primeiro material
export function luzComoR128(){
  if (feito) return;
  feito = true;
  THREE.ColorManagement.enabled = false;
  let trecho = THREE.ShaderChunk.lights_pars_begin;
  for (const [de, para] of TROCAS){
    const antes = trecho;
    // a troca por função não interpreta o $ do texto novo
    trecho = typeof de === 'string' ? trecho.replace(de, () => para) : trecho.replace(de, () => para);
    if (trecho === antes) throw new Error(`luz-r128: o three.js ${THREE.REVISION} mudou o trecho das luzes (${String(de).slice(0, 60)}); confira src/render/luz-r128.js`);
  }
  THREE.ShaderChunk.lights_pars_begin = trecho;
}

/**
 * Um WebGLRenderer com a saída linear, como na r128 (o de hoje converte para sRGB na saída).
 * @param {ConstructorParameters<typeof THREE.WebGLRenderer>[0]} [opcoes]
 */
export function rendererComoR128(opcoes){
  const r = new THREE.WebGLRenderer(opcoes);
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  return r;
}
