// nme-asimetrias.js — asimetrías de los tests clínicos de NME, en DIFERENCIA ABSOLUTA (29/11/2026, decisión del usuario).
// Lógica pura: ni base de datos ni interfaz.
//
// Por qué no es un porcentaje: el resto del dashboard mide la asimetría como porcentaje entre las dos piernas, y eso funciona con fuerzas y alturas.
// Aquí no: una «asimetría del 33 %» entre un grado 1 y un grado 2 de cadera no significa nada clínicamente, y en el tobillo o en Ely's el usuario
// razona en centímetros, no en porcentaje. Así que estos tests van con la diferencia absoluta, en la unidad de cada uno.
//
// Umbrales que manda el usuario a Déficits (29/11/2026):
//   · Jurdan Test: 10 grados o más, en CUALQUIERA de sus variables.
//   · Passive Ely's Test: 3 cm o más.
//   · Weight Bearing Ankle Dorsiflexion: 3 cm o más.  (Antes eran 2 cm: el usuario lo cambió a 3 en este mismo mensaje.)
//   · Hip: sin umbral. Se enseña la diferencia en puntos de la escala, pero no manda nada a Déficits: no lo ha pedido y no me lo invento.
//   · Toe-Touch Test: fuera, no tiene dos piernas (decisión expresa del usuario).
import { ultimaValoracion, valoracionPrevia, escalaDe, ESCALA_ROM, ESCALA_IMPINGEMENT } from './hip.js';
import { textoDe } from './ely.js';

// Un test de NME con asimetría: cómo se llama, qué unidad tiene la diferencia y a partir de cuánto va a Déficits (null = no va).
export const TESTS_ASIMETRIA = [
  { clave: 'jurdan', re: /^jurdan test$/i, unidad: '°', umbral: 10, titulo: 'Jurdan Test' },
  { clave: 'hip', re: /^hip$/i, unidad: 'puntos', umbral: null, titulo: 'Hip' },
  { clave: 'ely', re: /passive\s*ely/i, unidad: 'cm', umbral: 3, titulo: "Passive Ely's Test" },
  { clave: 'tobillo', re: /dorsiflex/i, unidad: 'cm', umbral: 3, titulo: 'Weight Bearing Ankle Dorsiflexion' },
];
export const defDeTest = (test) => TESTS_ASIMETRIA.find((d) => d.re.test(String(test?.name ?? ''))) ?? null;
export const esTestConAsimetriaNme = (test) => defDeTest(test) !== null;

const nombreLado = (sd) => (sd === 'L' ? 'izquierda' : 'derecha');

// Asimetrías de UNA valoración: una fila por variable con las dos piernas medidas. `textos` («LCA») dejan esa pierna sin valor, así que no hay
// diferencia que calcular: se dice por qué, en lugar de callar.
export function asimetriasDeValoracion({ def, test, variables, sesion, previa = null }) {
  if (!def || !sesion) return { fecha: null, filas: [] };
  const vars = variables
    .filter((v) => v.testId === test.id && !v.archived && v.sides === 'LR')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  const filas = [];
  for (const v of vars) {
    // El impingement es un test dicotómico: «positivo a la izquierda y negativo a la derecha» no es una asimetría de amplitud, es otro hallazgo.
    if (escalaDe(v) === ESCALA_IMPINGEMENT) continue;
    const L = sesion.values?.[v.id]?.L;
    const R = sesion.values?.[v.id]?.R;
    const txtL = textoDe(sesion, v.id, 'L');
    const txtR = textoDe(sesion, v.id, 'R');
    if (!Number.isFinite(L) || !Number.isFinite(R)) {
      const motivo = txtL || txtR ? `No se calcula: «${txtL || txtR}» en la pierna ${nombreLado(txtL ? 'L' : 'R')}.` : 'No se calcula: falta la medida de una pierna.';
      filas.push({ variable: v, L: Number.isFinite(L) ? L : null, R: Number.isFinite(R) ? R : null, textoL: txtL, textoR: txtR, diferencia: null, mayor: null, unidad: def.unidad, umbral: def.umbral, supera: false, motivo });
      continue;
    }
    const diferencia = Math.abs(L - R);
    const mayor = L === R ? null : (L > R ? 'L' : 'R');
    // Variación respecto a la valoración anterior (30/11/2026): se compara la MAGNITUD de la diferencia, en la unidad del test. Pasar de 4 cm a la
    // izquierda a 4 cm a la derecha no es una mejora, así que lo que se compara es cuánta asimetría hay, no hacia qué lado.
    const pL = previa?.values?.[v.id]?.L, pR = previa?.values?.[v.id]?.R;
    const difPrevia = Number.isFinite(pL) && Number.isFinite(pR) ? Math.abs(pL - pR) : null;
    filas.push({ variable: v, L, R, textoL: null, textoR: null, diferencia, difPrevia, variacion: difPrevia === null ? null : diferencia - difPrevia,
      mayor, unidad: def.unidad, umbral: def.umbral, supera: def.umbral !== null && diferencia >= def.umbral, motivo: null });
  }
  return { fecha: sesion.date ?? null, nota: String(sesion.nota ?? '').trim(), filas };
}

// Todas las asimetrías de NME de un jugador, test por test, mirando siempre la ÚLTIMA valoración de cada uno (igual que el resto de los bloques
// clínicos: un grado o una exploración es la foto de un día, no una media).
export function asimetriasNme({ catalog, sessions }) {
  const out = [];
  for (const def of TESTS_ASIMETRIA) {
    const test = catalog.tests.find((t) => !t.archived && (t.blockKey ?? '') === 'nme' && def.re.test(t.name));
    if (!test) continue;
    const sesion = ultimaValoracion(sessions, test.id);
    if (!sesion) continue;
    const { fecha, nota, filas } = asimetriasDeValoracion({ def, test, variables: catalog.variables, sesion, previa: valoracionPrevia(sessions, test.id) });
    if (!filas.length) continue;
    out.push({ def, test, fecha, nota, filas, hallazgos: filas.filter((f) => f.supera).length });
  }
  return out;
}

// Las que van a Déficits: solo las que superan el umbral de su test.
export function deficitsAsimetriaNme({ catalog, sessions }) {
  return asimetriasNme({ catalog, sessions })
    .map((b) => ({ ...b, filas: b.filas.filter((f) => f.supera) }))
    .filter((b) => b.filas.length);
}

// Texto de una diferencia, con la unidad de su test y la pierna mayor. Un grado de cadera no se enseña con decimales.
export const textoDiferencia = (f) => {
  if (f.diferencia === null) return '—';
  const n = Math.round(f.diferencia * 100) / 100;
  return `${String(n).replace('.', ',')} ${f.unidad}`;
};
export const textoMayor = (f) => (f.mayor === null ? 'simétrico' : `mayor en la ${nombreLado(f.mayor)}`);
// La medida de una pierna, con el decimal como se escribe en español. Hasta el 29/11/2026 estas dos celdas pintaban el número en crudo («10.5 cm»):
// se veía poco mientras había una columna de diferencia al lado que sí lo formateaba, y quedó a la vista al quitarla.
export const textoValorLado = (x) => (Number.isFinite(x) ? String(Math.round(x * 100) / 100).replace('.', ',').replace('-', '−') : '—');
export { ESCALA_ROM };
