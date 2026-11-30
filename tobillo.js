// tobillo.js — «Weight Bearing Ankle Dorsiflexion» (NME), 28/11/2026, pedido del usuario con su Excel delante.
// Lógica pura: ni base de datos ni interfaz. Es el ÚNICO sitio donde viven los cortes de color, la asimetría y la regla de déficit de este test.
//
// Qué es: el test de la estocada en carga, medido como DISTANCIA en centímetros (dedo gordo a la pared). Es una medida continua, no un grado clínico,
// pero el usuario lo evalúa por CRITERIO y no por percentil de La Liga, igual que la exploración de cadera: por eso su variable va sin dirección
// «mejor/peor», fuera de Asimetrías y fuera del déficit por percentil (ver hip.js, ESCALA_TOBILLO).
//
// Decisiones del usuario (28/11/2026), literales:
//  · Cortes de color: rojo por debajo de 7 cm; naranja de 7 a menos de 9; amarillo de 9 a menos de 10; verde de 10 en adelante (el 10 exacto es verde).
//  · A Déficits va todo lo que esté por DEBAJO de 9 cm (es decir, naranja y rojo).
//  · La asimetría se calcula como DIFERENCIA EN CENTÍMETROS entre las dos piernas, no en porcentaje, y va a Déficits con 2 cm o más.
//  · Se anota y se ve como la cadera: rejilla, anotación de texto por valoración y tabla de lectura con color.
import { BANDS } from './percentiles.js';

export const TOBILLO_TEST = 'Weight Bearing Ankle Dorsiflexion';
export const TOBILLO_VARIABLE = 'WEIGHT BEARING ANKLE DORSIFLEXION';
export const UMBRAL_TOBILLO = 9; // cm: por debajo de esto, a Déficits
export const UMBRAL_ASIMETRIA_CM = 3; // cm de diferencia entre piernas: a partir de aquí, a Déficits (29/11/2026: el usuario lo subió desde 2)

// Cortes de color, de peor a mejor. `desde` es inclusivo y `hasta` exclusivo; el último tramo no tiene techo.
export const TRAMOS_TOBILLO = [
  { banda: 'rojo', desde: -Infinity, hasta: 7, texto: 'menos de 7 cm' },
  { banda: 'naranja', desde: 7, hasta: 9, texto: 'de 7 a menos de 9 cm' },
  { banda: 'amarillo', desde: 9, hasta: 10, texto: 'de 9 a menos de 10 cm' },
  { banda: 'verde', desde: 10, hasta: Infinity, texto: '10 cm o más' },
];
export function bandaDeTobillo(cm) {
  if (!Number.isFinite(cm)) return null;
  return TRAMOS_TOBILLO.find((t) => cm >= t.desde && cm < t.hasta)?.banda ?? null;
}
// El nombre del color, en corto: las bandas de percentil se llaman «Rojo intenso» o «Verde intenso», y aquí solo hay cuatro colores planos.
const NOMBRE_CORTO = { rojo: 'rojo', naranja: 'naranja', amarillo: 'amarillo', verde: 'verde' };
export const nombreDeBanda = (banda) => NOMBRE_CORTO[banda] ?? BANDS.find((b) => b.key === banda)?.name ?? banda;
export const textoTramos = () => TRAMOS_TOBILLO.map((t) => `${t.texto} = ${nombreDeBanda(t.banda)}`).join(', ');

// Asimetría en centímetros: siempre el valor absoluto de la diferencia, más el lado que se queda corto (el que puede necesitar trabajo).
export function asimetriaCm(L, R) {
  if (!Number.isFinite(L) || !Number.isFinite(R)) return { defined: false, cm: null, corto: null, menor: null, mayor: null };
  const cm = Math.abs(L - R);
  const menor = L === R ? null : (L < R ? 'L' : 'R');
  return { defined: true, cm, corto: menor, menor, mayor: menor === null ? null : (menor === 'L' ? 'R' : 'L') };
}
export const asimetriaTobillo = asimetriaCm; // nombre anterior, cuando este cálculo solo lo usaba el tobillo

// Déficits de UNA valoración: un hallazgo por pierna que esté por debajo de 9 cm, más uno de asimetría si la diferencia llega a 2 cm.
export function deficitsTobillo({ variable, sesion, previa = null }) {
  if (!variable || !sesion) return { fecha: null, nota: '', filas: [], asimetria: { defined: false, cm: null, corto: null }, valores: {} };
  const v = sesion.values?.[variable.id] ?? {};
  const L = Number.isFinite(v.L) ? v.L : null;
  const R = Number.isFinite(v.R) ? v.R : null;
  const filas = [];
  for (const [side, x] of [['L', L], ['R', R]]) {
    if (x === null || x >= UMBRAL_TOBILLO) continue;
    const prev = previa?.values?.[variable.id]?.[side];
    filas.push({ tipo: 'valor', side, cm: x, previo: Number.isFinite(prev) ? prev : null, banda: bandaDeTobillo(x), etiqueta: `${redondea(x)} cm`, detalle: `Por debajo de ${UMBRAL_TOBILLO} cm (${nombreDeBanda(bandaDeTobillo(x))})` });
  }
  // 29/11/2026: la asimetría ya NO sale en este bloque. Las de todos los tests de NME van juntas, en su propio bloque y con el umbral de cada test
  // (3 cm en el tobillo, que el usuario subió desde los 2 cm iniciales). Ver nme-asimetrias.js: una sola regla y un solo sitio.
  const asim = asimetriaTobillo(L, R);
  return { fecha: sesion.date ?? null, nota: String(sesion.nota ?? '').trim(), filas, asimetria: asim, valores: { L, R } };
}

// Los centímetros se anotan con medio punto: se enseñan sin ceros de relleno (9 y no 9,0; 9,5 y no 9,50).
export const redondea = (x) => (Number.isFinite(x) ? String(Math.round(x * 100) / 100).replace('.', ',').replace('-', '\u2212') : '—'); // menos tipográfico, como en el resto del dashboard
