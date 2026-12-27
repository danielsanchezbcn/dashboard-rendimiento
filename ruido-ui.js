// ruido-ui.js — cómo se le cuenta al usuario que un número puede ser solo el baile del aparato (5/12/2026).
// Las cuentas están en ruido.js; aquí solo está el dibujo y, sobre todo, LAS PALABRAS: el aviso se escribe UNA vez y lo usan todas las pantallas,
// para que «dentro del margen de error» signifique exactamente lo mismo en asimetrías, en evolución y en la pantalla de fiabilidad.

import { html } from './libs.js';
import { nf } from './util.js';
import { rotuloFiabilidad, SUJETO_FIABILIDAD } from './ruido.js';

// La explicación en una frase, sin estadística. Sale en el `title` de cada marca.
export const explicaRuido = (r) => {
  if (!r || !Number.isFinite(r.margen)) return '';
  return `Si se repitiera este test sin que pasara nada, el valor se movería solo unos ${nf(r.margen, 1)} puntos (medido con ${r.n} pares de sesiones de la plantilla separadas ${r.ventana} días o menos). Por debajo de eso no se puede distinguir de cero.`;
};

export const explicaCambio = (r) => {
  if (!r || !Number.isFinite(r.mdc95)) return '';
  return `Entre dos tests, un cambio menor de ${nf(r.mdc95, 1)} entra dentro de lo que el test se mueve solo (medido con ${r.n} pares de sesiones separadas ${r.ventana} días o menos).`;
};

// La marca que acompaña a un valor que no se distingue de cero. No sustituye al número: el usuario eligió verlo, atenuado y avisado.
export function MarcaRuido({ ruido, texto = 'en el margen' }) {
  if (!ruido?.dentro) return null;
  return html`<small class="marca-ruido" title=${explicaRuido(ruido)}>${texto}</small>`;
}

// Para la evolución: dice si un cambio supera lo que el test se mueve solo. `real` puede ser null («no se sabe»), que NO es lo mismo que «no».
// 20/12/2026, decisión del usuario: LAS MISMAS DOS PALABRAS en todo el dashboard. Antes el cuadro unificado decía «real change / ≈ within noise»,
// Asimetrías decía «dentro del margen» y la escala del test lo decía con una línea gris: tres formas de decir lo mismo. Esta marca es ahora la
// única, y dice algo en los dos casos, porque «el cambio es real» también es información.
// 27/12/2026: «real change / ≈ within noise» pasa a «reliable change / no reliable change». El porqué de las palabras está en `ruido.js`, donde se
// escriben. Aquí importa una consecuencia de DIBUJO: las dos etiquetas pasan a diferenciarse en una palabra corta, mientras que antes («REAL CHANGE»
// frente a «≈ WITHIN NOISE») tenían formas y longitudes distintas. Hasta hoy el color era un extra; con las palabras nuevas sería el único indicador
// rápido, y este dashboard distingue por FORMA para que aguante una impresión en blanco y negro y los ocho tipos de daltonismo. Por eso la marca
// negativa lleva además trazo discontinuo, que es lo que ya significa «sin confirmar» en `.grado-sin-confirmar` y en `.esc-sin-margen`.
export function MarcaCambio({ ruido, real }) {
  if (real === null || real === undefined || !ruido) return null;
  return html`<small class=${real ? 'marca-ruido real' : 'marca-ruido sin-confirmar'} title=${explicaCambio(ruido)}>${
    rotuloFiabilidad(real ? 'fuera' : 'dentro', SUJETO_FIABILIDAD.cambio)}</small>`;
}

// El texto corto que resume la calidad de un test, para la pantalla de fiabilidad.
export const CLASE_CALIDAD = { buena: 'cal-buena', justa: 'cal-justa', mala: 'cal-mala' };
export function Calidad({ calidad }) {
  if (!calidad) return html`<span class="muted">—</span>`;
  return html`<span class=${`cal ${CLASE_CALIDAD[calidad.clave] ?? ''}`} title=${`Baila ${nf(calidad.ratio, 2)} veces lo que te importaría detectar.`}>${calidad.titulo}</span>`;
}
