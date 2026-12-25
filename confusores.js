// confusores.js (24/12/2026) — CUANDO UN NÚMERO CAMBIA PORQUE EL JUGADOR SE MOVIÓ DISTINTO, NO PORQUE HAYA CAMBIADO
//
// De dónde sale. Cohen, Burton, Wells, Taberner, Díaz y Graham-Smith, «Single vs double leg countermovement jump tests: not half an
// apple!» (Aspetar Sports Medicine Journal). El aviso, textual: «it is important to be aware when interpreting EDRFD data, that this
// variable is heavily influenced by both EPV and CMD such that: higher EPV drives a higher EDRFD, while a deeper countermovement tends
// to decrease it. As such, consider EPV and CMD trends when interpreting trends in EDRFD».
//
// Qué se midió en la base del usuario antes de escribir nada (CMJ, 481 sesiones de 82 jugadores):
//   · profundidad del contramovimiento frente a EDRFD: rho de Spearman = −0,48. El aviso del artículo se cumple, y con fuerza.
//   · velocidad de bajada frente a EDRFD: rho = +0,09. Apenas. Tiene sentido: su plantilla está sana y su velocidad varía poco, mientras
//     que el artículo describe rehabilitación, donde esa variable se mueve muchísimo. Se vigila igual, porque cuando se mueve, importa.
//   · suelo de ruido de la EDRFD con TODAS las parejas de sesiones próximas: hace falta un cambio de 97,9 N/s/kg para llamarlo real, y la
//     mediana de la plantilla es 124. Es decir, el gráfico longitudinal no podía detectar nada: exigía un cambio del 79 % del propio valor.
//     Usando solo las parejas en las que el jugador se movió igual, el umbral baja a 55,3. CASI LA MITAD DEL «RUIDO» ERA TÉCNICA.
//
// QUÉ HACE ESTE MÓDULO, y es lo que el usuario pidió el 24/12/2026 («mi idea era que aparezca una frase cuando pertoque en forma de texto»):
//   1. Dice qué variables están confundidas y por cuál. Solo las EXCÉNTRICAS, por decisión suya del mismo día.
//   2. Da el filtro con el que se construye su suelo de ruido: solo parejas en las que la técnica no cambió de verdad.
//   3. Escribe las frases. Son el producto visible; lo demás existe para que la frase no mienta.
//
// NINGÚN UMBRAL INVENTADO. «La técnica cambió de verdad» no es un número elegido por nadie: es que el cambio de la profundidad (o de la
// velocidad) supere el MARGEN DE MEDICIÓN DE ESA MISMA VARIABLE, calculado con la receta que `ruido.js` ya usa para todo lo demás. Si la
// profundidad se mueve menos que lo que la propia profundidad se mueve sola, no se ha movido.

import { esVariableExcentrica } from './excentrica.js';
import { mdc95, errorTipico, parejasCercanas, VENTANA_DIAS } from './ruido.js';
import { nf } from './util.js';

// Los dos confusores que nombra el artículo, reconocidos por su nombre en el catálogo. `signo` es el sentido del efecto sobre la variable
// confundida, y se usa para escribir la frase: con la profundidad, más hondo da menos EDRFD; con la velocidad, más rápido da más.
export const CONFUSORES = [
  { clave: 'profundidad', re: /^(countermovement\s*)?depth$/i, rotulo: 'countermovement depth', signo: -1 },
  { clave: 'velocidad', re: /^ecc(entric)?\s*peak\s*velocity$/i, rotulo: 'eccentric peak velocity', signo: +1 },
];

// Una variable está confundida si es de la fase excéntrica. `esVariableExcentrica` vive en excentrica.js y ya excluye a propósito la propia
// velocidad excéntrica (es confusora, no puede confundirse a sí misma), las asimetrías, COM STIFFNESS y DEPTH. No se escribe aquí una segunda
// lista de variables excéntricas: una sola definición, como el resto del dashboard.
export const esConfundida = (v) => esVariableExcentrica(v);

// Las variables del catálogo que hacen de confusor en un test. Si el test no las tiene, no hay nada que vigilar y se devuelve lista vacía.
export function confusoresDe(testId, variables = []) {
  const suyas = (variables ?? []).filter((v) => v.testId === testId && !v.archived);
  return CONFUSORES.map((c) => ({ ...c, variable: suyas.find((v) => c.re.test(String(v.name ?? '').trim())) ?? null })).filter((c) => c.variable);
}

// El valor de un confusor en una sesión. Siempre en magnitud: la profundidad y la velocidad excéntrica se exportan en negativo, y lo que
// interesa es cuánto bajó y a qué velocidad, no el signo del eje.
export const valorConfusor = (session, variable, lado = 'S') => {
  const v = session?.values?.[variable?.id];
  const x = v?.[lado] ?? v?.S ?? v?.L ?? v?.R;
  return Number.isFinite(x) ? Math.abs(x) : null;
};

// El margen de medición de cada confusor, con la MISMA receta que el resto del dashboard: error típico sobre parejas de sesiones próximas
// del mismo jugador, y de ahí el cambio mínimo real. Devuelve { clave: margen }. Un confusor sin parejas suficientes no entra: sin margen no
// se puede decir si cambió, y afirmarlo sería inventarse el umbral que este módulo promete no inventar.
export function margenesConfusores(sessions, confusores, { ventana = VENTANA_DIAS, testId = null, minParejas = 3 } = {}) {
  const out = {};
  for (const c of confusores) {
    const pares = [];
    for (const { antes, despues } of parejasCercanas(sessions, { ventana, testId })) {
      const a = valorConfusor(antes, c.variable), b = valorConfusor(despues, c.variable);
      if (Number.isFinite(a) && Number.isFinite(b)) pares.push([a, b]);
    }
    if (pares.length < minParejas) continue;
    const m = mdc95(errorTipico(pares).te);
    if (Number.isFinite(m) && m > 0) out[c.clave] = m;
  }
  return out;
}

// Qué confusores cambiaron DE VERDAD entre dos sesiones: los que se mueven más que su propio margen. Devuelve una lista, normalmente vacía.
export function cambioTecnica(antes, despues, confusores, margenes) {
  const out = [];
  for (const c of confusores) {
    const m = margenes?.[c.clave];
    if (!Number.isFinite(m)) continue;
    const a = valorConfusor(antes, c.variable), b = valorConfusor(despues, c.variable);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const d = b - a;
    if (Math.abs(d) > m) out.push({ ...c, antes: a, despues: b, delta: d, margen: m, unidad: c.variable.unit ?? '' });
  }
  return out;
}

// El filtro que se le pasa a `ruidoDerivado` para construir el suelo de ruido de una variable confundida: solo entran las parejas en las que
// el jugador se movió igual. Para una variable que no está confundida devuelve null, y entonces el suelo se calcula como siempre.
export function filtroParejas(variable, confusores, margenes) {
  if (!esConfundida(variable) || !confusores?.length) return null;
  return (antes, despues) => cambioTecnica(antes, despues, confusores, margenes).length === 0;
}

// ---------- Las frases. Son el producto de todo lo de arriba ----------

// Entre DOS sesiones, en la lectura longitudinal. Sale solo cuando la técnica cambió de verdad; cuando se mantuvo no se escribe nada, porque
// una frase que aparece siempre deja de leerse y el silencio ya significa «esta comparación es limpia».
export function fraseCambio(variable, cambios) {
  if (!esConfundida(variable) || !cambios?.length) return null;
  const trozos = cambios.map((c) => {
    const dir = c.clave === 'profundidad' ? (c.delta > 0 ? 'deeper' : 'shallower') : (c.delta > 0 ? 'faster' : 'slower');
    return `${nf(Math.abs(c.delta), 1)} ${c.unidad} ${dir}`.trim();
  });
  const efecto = cambios.some((c) => c.clave === 'profundidad')
    ? 'A deeper countermovement lowers eccentric output on its own'
    : 'A faster descent raises eccentric output on its own';
  const nombres = cambios.map((c) => c.rotulo).join(' and ');
  return `Between these two measurements the ${nombres} changed (${trozos.join(', ')}), beyond its own measurement margin. ${efecto}, so this change cannot be read as a change in capacity.`;
}

// En UNA sesión: el salto no llegó a exigir la fase excéntrica. El umbral es el que propone el artículo para ese test (`sugeridoVel` en
// excentrica.js), no uno nuevo, y la frase se escribe aunque el usuario tenga la puerta apagada en Ajustes: apagarla decide si esas lecturas
// entran en los cálculos, no si se le puede avisar.
export function fraseBajadaLenta(epv, objetivo, { prueba = 'two-leg jump' } = {}) {
  if (!Number.isFinite(epv) || !Number.isFinite(objetivo) || objetivo <= 0) return null;
  const v = Math.abs(epv);
  if (v >= objetivo) return null;
  return `This jump's countermovement descended at ${nf(v, 2)} m/s, below the ${nf(objetivo, 1)} m/s that Cohen and colleagues suggest for the ${prueba}. `
    + 'Eccentric deceleration cannot be quantified without demanding it, so the eccentric readings of this session are likely overstated.';
}
