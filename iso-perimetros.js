// iso-perimetros.js — Knee y Ankle Iso-Push frente a los perímetros del segmento, y el ratio entre los dos iso-push (29/11/2026, pedido del usuario).
// Lógica pura: ni base de datos ni interfaz. Aquí viven QUÉ perímetro acompaña a cada iso-push, cuál es la «medida relativa» de cada test y cómo se
// construye la referencia del ratio; la pantalla solo pinta lo que sale de aquí.
//
// Decisiones del usuario (29/11/2026), literales:
//  · En Knee Iso-Push: el percentil de cada extremidad en el iso-push y, al lado, el de «middle thight perimeter», «10 cm above patella perimeter»
//    y «5 cm above patella perimeter», cada percentil con su color.
//  · En Ankle Iso-Push: lo mismo con «maximum calf perimeter».
//  · En las dos pantallas, un cuadro con la relación entre los dos: ratio de la medida RELATIVA de knee entre la medida RELATIVA de ankle.
//  · La variable del iso-push que se compara es el «Peak Force relativo (BW)» (respuesta del usuario a la pregunta de qué variable usar).
//
// Lo que NO hace esto: no inventa una dirección «mejor/peor» para los perímetros. El catálogo los tiene SIN dirección a propósito (un muslo más
// grueso no es mejor ni peor), así que su color dice la POSICIÓN en La Liga, no la calidad, exactamente como en el resto del dashboard (D14).
import { mismoTest } from './nombres.js';
import { buildReference, evaluate, MIN_N_DEFAULT } from './percentiles.js';

export const KNEE_ISO = 'Run-Specific Knee Iso-Push';
export const ANKLE_ISO = 'Run-Specific Ankle Iso-Push';

// Perímetros de cada iso-push, en el orden en que los pidió el usuario. Los nombres son los del catálogo (`PERIMETERS` en catalogo-inicial.js),
// tal como los escribió él en su Excel, con su errata incluida («THIGHT»): aquí no se corrigen, se buscan igual que se guardaron.
export const PERIMETROS_ISO = {
  knee: ['MIDDLE THIGHT PERIMETER', '10 CM ABOVE PATELLA PERIMETER', '5 CM ABOVE PATELLA PERIMETER'],
  ankle: ['MAXIMUM CALF PERIMETER'],
};

export const claveIso = (test) => (mismoTest(test?.name ?? '', KNEE_ISO) ? 'knee' : mismoTest(test?.name ?? '', ANKLE_ISO) ? 'ankle' : null);
export const esIsoConPerimetros = (test) => claveIso(test) !== null;

// La «medida relativa» de un iso-push: su variable derivada REL_BW. Se busca por la FÓRMULA y no por el nombre, para que renombrarla en el catálogo
// no deje el cuadro vacío en silencio.
export const variableRelativa = (variables, testId) =>
  variables.find((v) => v.testId === testId && !v.archived && v.formula?.op === 'REL_BW') ?? null;

const lc = (x) => String(x ?? '').trim().toLowerCase();

// El test de perímetros y las variables que le tocan a este iso-push, en orden. Si falta alguna, se devuelve lo que haya: media tabla es mejor que
// ninguna, y la pantalla dice cuáles faltan.
export function perimetrosDe(catalog, clave) {
  const test = catalog?.tests?.find((t) => !t.archived && (t.blockKey ?? '') === 'perimetros') ?? null;
  const nombres = PERIMETROS_ISO[clave] ?? [];
  if (!test) return { test: null, variables: [], faltan: nombres };
  const vars = (catalog.variables ?? []).filter((v) => v.testId === test.id && !v.archived);
  const encontradas = nombres.map((n) => ({ n, v: vars.find((x) => lc(x.name) === lc(n)) ?? null }));
  return { test, variables: encontradas.filter((x) => x.v).map((x) => x.v), faltan: encontradas.filter((x) => !x.v).map((x) => x.n) };
}

// El test «pareja» del ratio: en la pantalla del knee, el ankle, y al revés.
export const testPareja = (catalog, clave) => {
  const nombre = clave === 'knee' ? ANKLE_ISO : KNEE_ISO;
  return catalog?.tests?.find((t) => !t.archived && mismoTest(t.name, nombre)) ?? null;
};

// --- Ratio knee ÷ ankle --------------------------------------------------------------------------------------------------------------------------
// Las dos medidas son relativas al peso (BW), así que el cociente no tiene unidad. Se calcula por pierna y no se promedian las dos: una pierna puede
// tener el desequilibrio y la otra no, que es justo lo que se quiere ver.
export function ratioIso(knee, ankle) {
  const out = {};
  for (const sd of ['L', 'R']) {
    const k = knee?.[sd], a = ankle?.[sd];
    if (!Number.isFinite(k)) out[sd] = { defined: false, reason: 'Sin medida relativa (BW) de knee iso-push en esta pierna.', knee: null, ankle: Number.isFinite(a) ? a : null };
    else if (!Number.isFinite(a)) out[sd] = { defined: false, reason: 'Sin medida relativa (BW) de ankle iso-push en esta pierna.', knee: k, ankle: null };
    else if (a === 0) out[sd] = { defined: false, reason: 'El ankle iso-push vale 0: el cociente no está definido.', knee: k, ankle: a };
    else out[sd] = { defined: true, value: k / a, knee: k, ankle: a, reason: null };
  }
  return out;
}

// Referencia del ratio en la plantilla: un valor por jugador y pierna, con las dos piernas en la MISMA distribución, igual que todos los percentiles
// del dashboard. Solo entran los jugadores que tienen las dos medidas; los sintéticos los deja fuera `buildReference`.
export function entradasRatio({ kneeSessions, kneeVar, ankleSessions, ankleVar, players, basis = 'pa' }) {
  if (!kneeVar || !ankleVar) return [];
  const mapa = (sessions, variable, side) => new Map(buildReference({ sessions, variable, side, players, basis }).map((e) => [e.playerId, e.value]));
  const out = [];
  for (const sd of ['L', 'R']) {
    const K = mapa(kneeSessions, kneeVar, sd), A = mapa(ankleSessions, ankleVar, sd);
    for (const [playerId, k] of K) {
      const a = A.get(playerId);
      if (Number.isFinite(k) && Number.isFinite(a) && a !== 0) out.push({ playerId, value: k / a });
    }
  }
  return out;
}

// El ratio no tiene dirección «mejor/peor» (ni el usuario la ha dado ni la bibliografía da un valor óptimo para este cociente): el color dice la
// posición en La Liga, como en el DSI y el EUR.
export const evaluaRatio = (entries, { playerId, value, minN = MIN_N_DEFAULT }) =>
  (Number.isFinite(value) ? evaluate(entries, { playerId, value, direction: null, minN }) : null);
