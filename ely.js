// ely.js — «Passive Ely's Test» (NME) y las parejas de correlación con el Jurdan Test. 28/11/2026, pedido del usuario con su Excel delante.
// Lógica pura: ni base de datos ni interfaz.
//
// Decisiones del usuario (28/11/2026), literales:
//  · Distancia en centímetros, y MÁS CENTÍMETROS ES PEOR (más tensión del recto femoral). Por eso la variable lleva dirección «más bajo es mejor».
//  · A diferencia de la cadera y del tobillo, este test SÍ entra en los percentiles de La Liga, y su DÉFICIT lo decide el percentil, como el resto
//    del dashboard. Aquí no hay cortes de color propios: el color es el de la banda de percentil que ya usa todo el dashboard.
//  · La asimetría es la DIFERENCIA EN CENTÍMETROS entre las dos piernas, no un porcentaje; se enseña, pero no manda a Déficits por sí sola.
//  · Una pierna puede llevar TEXTO en lugar de resultado («LCA» cuando esa rodilla ha tenido una lesión y la medida no es relevante). Esa pierna
//    no tiene valor: no entra en el percentil, ni en la asimetría, ni en Déficits. Solo este test admite texto (decisión expresa).
//  · En su pantalla se enseña al lado el «Jurdan rectus femoris (fémur vs tibia)»; en la del Toe-Touch, el «Jurdan hams (shin angle)», para poder
//    correlacionarlos a ojo.
import { asimetriaCm } from './tobillo.js';

export const ELY_VAR = "PASSIVE ELY'S TEST";
export const JURDAN_HAMS = 'JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)';
export const JURDAN_RECTO = 'JURDAN RECTUS FEMORIS (FÉMUR vs TIBIA)';

// ¿Esta variable admite un texto por pierna en lugar del resultado?
export const admiteTexto = (variable) => variable?.textoPorLado === true || /passive\s*ely/i.test(String(variable?.name ?? ''));

// Texto guardado para una pierna, si lo hay. Los textos viven en `sesion.textos[variableId][lado]`, aparte de los valores, para que ninguna cuenta
// del dashboard se tropiece con una cadena donde espera un número.
export const textoDe = (sesion, variableId, side) => {
  const t = sesion?.textos?.[variableId]?.[side];
  return typeof t === 'string' && t.trim() ? t.trim() : null;
};

// Lo que hay que enseñar de una valoración: el valor o el texto de cada pierna y la asimetría en centímetros (solo si hay las dos medidas).
export function datosEly(variable, sesion) {
  const v = sesion?.values?.[variable?.id] ?? {};
  const lado = (sd) => {
    const x = v[sd];
    return { valor: Number.isFinite(x) ? x : null, texto: textoDe(sesion, variable?.id, sd) };
  };
  const L = lado('L'), R = lado('R');
  return { L, R, asimetria: asimetriaCm(L.valor, R.valor), fecha: sesion?.date ?? null, nota: String(sesion?.nota ?? '').trim() };
}

// --- Sentido de cada medida de flexibilidad (29/11/2026, respuesta literal del usuario) ---------------------------------------------------------
// Qué pierna es la MENOS flexible no se puede deducir del catálogo: estas variables van sin dirección «mejor/peor» (son de NME) y el signo depende
// de cómo se mide cada ángulo. El usuario lo ha dicho test a test, así que se escribe aquí, en un solo sitio, en vez de repartirlo por la interfaz:
//   · «jurdan hams (shin angle = tibia vs horizontal)»: más grados = MÁS flexible.
//   · «jurdan rectus femoris (fémur vs tibia)»: más grados = MÁS flexible.
//   · «jurdan results»: más grados = MÁS flexible.
//   · «jurdan psoas (thigh angle = fémur vs horizontal)»: más grados = MENOS flexible.  ← el único al revés
//   · «passive ely's test»: más centímetros = MENOS flexible (ya lo lleva escrito como dirección «lower» en el catálogo).
// El Toe-Touch no entra: es un valor bilateral, no hay dos piernas que comparar.
const SENTIDO_FLEX = [
  { re: /^jurdan\s+psoas/i, masEsMasFlexible: false },
  { re: /^jurdan\s+hams/i, masEsMasFlexible: true },
  { re: /^jurdan\s+rectus/i, masEsMasFlexible: true },
  { re: /^jurdan\s+results/i, masEsMasFlexible: true },
  { re: /passive\s*ely/i, masEsMasFlexible: false },
  { re: /weight\s*bearing.*dorsiflex/i, masEsMasFlexible: true },
];
export const sentidoFlexibilidad = (variable) => SENTIDO_FLEX.find((d) => d.re.test(String(variable?.name ?? '')))?.masEsMasFlexible ?? null;

// Pierna con MENOS flexibilidad: 'L', 'R', null si son iguales, y undefined si no se conoce el sentido de esa variable (entonces no se escribe nada:
// decir el lado equivocado sería peor que no decirlo).
export function ladoMenosFlexible(variable, L, R) {
  const mas = sentidoFlexibilidad(variable);
  if (mas === null) return undefined;
  if (!Number.isFinite(L) || !Number.isFinite(R) || L === R) return Number.isFinite(L) && Number.isFinite(R) ? null : undefined;
  const mayor = L > R ? 'L' : 'R';
  return mas ? (mayor === 'L' ? 'R' : 'L') : mayor;
}
export const textoMenosFlexible = (variable, L, R) => {
  const lado = ladoMenosFlexible(variable, L, R);
  if (lado === undefined) return null;
  return lado === null ? 'sin diferencia entre piernas' : `menor flexibilidad en la ${lado === 'L' ? 'izquierda' : 'derecha'}`;
};

// La valoración de otro test más cercana en el tiempo a una fecha dada. Para enseñar el Jurdan al lado del Toe-Touch o del Ely's: lo normal es que
// sean del mismo día, pero si no lo son se dice la fecha, en vez de dar a entender que se midieron a la vez.
// 29/11/2026, decisión del usuario: si hay una valoración del otro test de la MISMA fecha, esa; si no, la ÚLTIMA («latest en los dos»). Antes se
// cogía la más cercana en el tiempo, que podía ser una medida vieja habiendo otra más reciente.
export function sesionMasCercana(sessions, testId, fecha) {
  const cand = sessions.filter((s) => s.testId === testId && s.status === 'valid');
  if (!cand.length) return null;
  const mismaFecha = fecha ? cand.find((s) => s.date === fecha) : null;
  if (mismaFecha) return mismaFecha;
  return cand.slice().sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.id ?? 0) - (a.id ?? 0))[0];
}
