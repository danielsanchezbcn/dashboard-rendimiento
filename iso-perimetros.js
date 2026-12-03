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

// El ratio no tiene dirección «mejor/peor» en el catálogo, así que su percentil solo dice la POSICIÓN en la plantilla. Se sigue calculando porque es
// útil en la tabla de todos los jugadores, pero desde el 29/11/2026 el COLOR ya no sale de él, sino del criterio de abajo.
export const evaluaRatio = (entries, { playerId, value, minN = MIN_N_DEFAULT }) =>
  (Number.isFinite(value) ? evaluate(entries, { playerId, value, direction: null, minN }) : null);

// --- Criterio del ratio (29/11/2026, cortes dados por el usuario) ----------------------------------------------------------------------------------
// Los dio él tal cual: verde ≥ 1,50 · amarillo 1,35–1,49 · naranja 1,25–1,34 · rojo < 1,25. Los tramos se escriben con el límite inferior cerrado y el
// superior abierto para que no quede ningún hueco entre ellos: un 1,345 tiene que caer en algún sitio, y escribir «1,25–1,34» a secas lo dejaría fuera.
// Con esa lectura, 1,34 sigue siendo naranja y 1,49 sigue siendo amarillo, que es lo que él escribió.
// NO es un estándar publicado: son cortes de trabajo suyos. Por eso viven aquí, en un solo sitio, y se pueden cambiar sin tocar la pantalla.
// Tramos de color del ratio (30/11/2026, segunda versión, decisión del usuario). El cambio de fondo: antes era «cuanto más alto, mejor» —verde a
// partir de 1,50 y sin techo—; ahora es un EQUILIBRIO, con zona buena en el centro y salida por los dos lados. Razón, en sus palabras: «si está muy
// por encima de 1,50 estará muy desequilibrado en la dirección contraria y también puede ser algo negativo».
//
// De dónde salen los números: del punto medio de los rangos «Good» de su imagen de referencia (knee 4,35 × BW y ankle 3,12 × BW → 1,39), con la zona
// verde abierta a 1,30–1,50 alrededor de ese centro y escalones de 0,10 a cada lado. ESTO NO ES UNA NORMA PUBLICADA: no hay, que sepamos, valores
// normativos ni umbrales de riesgo para este cociente. Es el criterio de lectura del usuario, y así se dice en pantalla.
export const RATIO_VERDE = { min: 1.3, max: 1.5 };
export const TRAMOS_RATIO = [
  { banda: 'rojo', desde: -Infinity, hasta: 1.1, texto: 'menos de 1,10' },
  { banda: 'naranja', desde: 1.1, hasta: 1.2, texto: 'de 1,10 a 1,19' },
  { banda: 'amarillo', desde: 1.2, hasta: 1.3, texto: 'de 1,20 a 1,29' },
  { banda: 'verde', desde: 1.3, hasta: 1.505, texto: 'de 1,30 a 1,50' },
  { banda: 'amarillo', desde: 1.505, hasta: 1.605, texto: 'de 1,51 a 1,60' },
  { banda: 'naranja', desde: 1.605, hasta: 1.705, texto: 'de 1,61 a 1,70' },
  { banda: 'rojo', desde: 1.705, hasta: Infinity, texto: 'más de 1,70' },
];
// Un ratio naranja o rojo es hallazgo: se lista en Déficits. El amarillo no, igual que un percentil 40 tampoco entra.
export const BANDAS_HALLAZGO_RATIO = ['naranja', 'rojo'];
export const esHallazgoRatio = (v) => BANDAS_HALLAZGO_RATIO.includes(bandaDeRatio(v) ?? '');
// «Por debajo» y «por encima» de la zona verde, que es lo que decide qué término hay que subir.
export const ladoDelTramo = (v) => (!Number.isFinite(v) ? null : v < RATIO_VERDE.min ? 'bajo' : v > RATIO_VERDE.max ? 'alto' : 'dentro');
export const bandaDeRatio = (v) => (Number.isFinite(v) ? TRAMOS_RATIO.find((t) => v >= t.desde && v < t.hasta)?.banda ?? null : null);
export const tramoDeRatio = (v) => (Number.isFinite(v) ? TRAMOS_RATIO.find((t) => v >= t.desde && v < t.hasta) ?? null : null);
const NOMBRE_BANDA = { rojo: 'rojo', naranja: 'naranja', amarillo: 'amarillo', verde: 'verde' };
export const textoTramosRatio = () => {
  const porBanda = new Map();
  for (const t of TRAMOS_RATIO) porBanda.set(t.banda, [...(porBanda.get(t.banda) ?? []), t.texto]);
  return [...porBanda].map(([b, ts]) => `${NOMBRE_BANDA[b]}: ${ts.join(' o ')}`).join(' · ');
};

// --- El ratio de TODA la plantilla -----------------------------------------------------------------------------------------------------------------
// Una fila por jugador, con el ratio de cada pierna. Mismos números que en la ficha: Personal Average de cada término, pierna contra la misma pierna.
// `includeSynthetic` va a true: esto es la lista de la plantilla, no una referencia estadística. Un jugador sintético sigue siendo una fila que el
// usuario quiere ver; lo que no puede es entrar en el percentil, y de eso se encarga `entradasRatio`, que lo deja fuera.
export function ratioIsoTodos({ kneeSessions, kneeVar, ankleSessions, ankleVar, players, basis = 'pa' }) {
  if (!kneeVar || !ankleVar) return [];
  const mapa = (sessions, variable, side) => new Map(buildReference({ sessions, variable, side, players, basis, includeSynthetic: true }).map((e) => [e.playerId, e.value]));
  const K = { L: mapa(kneeSessions, kneeVar, 'L'), R: mapa(kneeSessions, kneeVar, 'R') };
  const A = { L: mapa(ankleSessions, ankleVar, 'L'), R: mapa(ankleSessions, ankleVar, 'R') };
  const ids = new Set([...Object.values(K), ...Object.values(A)].flatMap((m) => [...m.keys()]));
  return [...ids].map((playerId) => {
    const r = ratioIso({ L: K.L.get(playerId) ?? null, R: K.R.get(playerId) ?? null }, { L: A.L.get(playerId) ?? null, R: A.R.get(playerId) ?? null });
    for (const sd of ['L', 'R']) r[sd].banda = bandaDeRatio(r[sd].value);
    return { playerId, player: players[playerId] ?? null, L: r.L, R: r.R };
  }).filter((f) => f.player && (f.L.defined || f.R.defined));
}

// Orden de la tabla de todos los jugadores. El ratio de un jugador, para ordenar, es la media de las piernas con dato (una sola pierna vale).
export const ORDENES_RATIO = [['jugador', 'Jugador (A–Z)'], ['alto', 'Ratio (el más alto primero)'], ['bajo', 'Ratio (el más bajo primero)']];
export const valorOrdenRatio = (f) => {
  const v = ['L', 'R'].map((k) => f[k]).filter((x) => x.defined).map((x) => x.value);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};
export function ordenarRatio(filas, orden, nombreDe) {
  const porNombre = (a, b) => String(nombreDe(a)).localeCompare(String(nombreDe(b)), 'es', { sensitivity: 'base', numeric: true });
  if (orden !== 'alto' && orden !== 'bajo') return [...filas].sort(porNombre);
  return [...filas].sort((a, b) => {
    const va = valorOrdenRatio(a), vb = valorOrdenRatio(b);
    if (va === null && vb === null) return porNombre(a, b);
    if (va === null) return 1;
    if (vb === null) return -1;
    return (orden === 'alto' ? vb - va : va - vb) || porNombre(a, b);
  });
}

// --- Orientación del entrenamiento a partir del ratio y de los dos percentiles (30/11/2026, regla del usuario) -------------------------------------
// Su regla, literal: «Si el percentil de ankle y knee están por debajo de 35, será mejorar fuerza máxima isométrica de ambos. Una vez situados por
// encima de 35, será mejorar la fuerza máxima isométrica que sea deficitaria para lograr un buen ratio.»
//
// Dos cosas que su frase no cierra y que hay que escribir para que el texto no tenga huecos:
//  1) El percentil 35 exacto. «Por debajo de 35» es < 35; «una vez situados por encima», ≥ 35. Se usa ese reparto para que un P35 clavado caiga en
//     algún sitio (el mismo criterio del umbral de Déficits, que incluye el 35 como adecuado... allí al revés, porque allí marca déficit).
//  2) El caso MIXTO (uno por debajo de 35 y el otro por encima) no lo decía su primera frase. Lo confirmó él mismo el 30/11/2026 por la tarde:
//     el que está por debajo de P35 es deficitario en términos absolutos, frente a La Liga, y manda sobre lo que diga el ratio. Ya no se marca en
//     pantalla como «extensión»: es su criterio.
// Qué significa «el deficitario para el ratio» cuando los dos pasan de P35: el ratio es knee ÷ ankle, y desde el 30/11/2026 la zona buena tiene techo
// (1,30–1,50), así que hay dos maneras de estar fuera y la orientación cambia según por dónde se sale:
//   · por DEBAJO de 1,30 → el término corto es el knee, que es el numerador: subir knee.
//   · por ENCIMA de 1,50 → el desequilibrio es al revés, el que se queda atrás es el ankle: subir ankle.
// Nunca se propone BAJAR un término: perder fuerza no es un objetivo de entrenamiento. Un ratio alto no se arregla debilitando el knee, se arregla
// subiendo el ankle hasta que el cociente vuelve a la zona.
export const PCT_NIVEL_MIN = 35;            // por debajo de aquí, el nivel absoluto manda sobre el ratio
export const RATIO_OBJETIVO = RATIO_VERDE.min;  // se mantiene el nombre por compatibilidad: ahora es el borde BAJO de la zona verde

export function orientacionRatio({ ratio, pctKnee, pctAnkle }) {
  const hayK = Number.isFinite(pctKnee), hayA = Number.isFinite(pctAnkle);
  if (!hayK || !hayA) {
    return { clave: 'sin-dato', titulo: null, resumen: `Falta el percentil de ${!hayK && !hayA ? 'los dos iso-push' : !hayK ? 'knee' : 'ankle'}`,
      texto: `Sin orientación: falta el percentil de ${!hayK && !hayA ? 'los dos iso-push' : !hayK ? 'knee iso-push' : 'ankle iso-push'} (muestra insuficiente o sin medida en esta pierna).` };
  }
  const bajoK = pctKnee < PCT_NIVEL_MIN, bajoA = pctAnkle < PCT_NIVEL_MIN;
  const pcts = `knee P${Math.round(pctKnee)} · ankle P${Math.round(pctAnkle)}`;
  if (bajoK && bajoA) {
    return { clave: 'ambos', titulo: 'Max KNEE + ANKLE isometric strength orientation', resumen: `${pcts} · los dos por debajo de P${PCT_NIVEL_MIN}`,
      texto: `Los dos por debajo del percentil ${PCT_NIVEL_MIN} (${pcts}): primero subir la fuerza isométrica máxima de ambos. Mientras los dos estén bajos, el ratio dice poco: un cociente «bueno» entre dos valores bajos no es un buen perfil.` };
  }
  if (bajoK || bajoA) {
    const cual = bajoK ? 'KNEE' : 'ANKLE';
    return { clave: bajoK ? 'knee' : 'ankle', titulo: `Max ${cual} isometric strength orientation`, mixto: true, resumen: `${pcts} · déficit absoluto en ${cual.toLowerCase()}`,
      texto: `${cual === 'KNEE' ? 'Knee' : 'Ankle'} por debajo del percentil ${PCT_NIVEL_MIN} y ${cual === 'KNEE' ? 'ankle' : 'knee'} por encima (${pcts}): el déficit absoluto frente a La Liga manda sobre el ratio.` };
  }
  const fuera = ladoDelTramo(ratio);
  if (fuera === 'bajo') {
    return { clave: 'knee', titulo: 'Max KNEE isometric strength orientation', resumen: `${pcts} · ratio ${n2(ratio)} (zona ${n2(RATIO_VERDE.min)}–${n2(RATIO_VERDE.max)})`,
      texto: `Los dos niveles por encima del percentil ${PCT_NIVEL_MIN} (${pcts}) pero el ratio se queda en ${n2(ratio)}, por debajo de ${n2(RATIO_VERDE.min)}: el término corto es el knee, que es el numerador.` };
  }
  if (fuera === 'alto') {
    return { clave: 'ankle', titulo: 'Max ANKLE isometric strength orientation', resumen: `${pcts} · ratio ${n2(ratio)} (zona ${n2(RATIO_VERDE.min)}–${n2(RATIO_VERDE.max)})`,
      texto: `Los dos niveles por encima del percentil ${PCT_NIVEL_MIN} (${pcts}) pero el ratio llega a ${n2(ratio)}, por encima de ${n2(RATIO_VERDE.max)}: el desequilibrio es al revés y el que se queda atrás es el ankle. Se sube el ankle; no se baja el knee.` };
  }
  if (!Number.isFinite(ratio)) {
    return { clave: 'sin-dato', titulo: null, resumen: 'Sin ratio en esta pierna', texto: `Sin orientación: no hay ratio en esta pierna, aunque los dos niveles estén por encima del percentil ${PCT_NIVEL_MIN} (${pcts}).` };
  }
  const menor = pctKnee <= pctAnkle ? 'knee' : 'ankle';
  return { clave: 'mantener', titulo: 'Ratio achieved · maintain', resumen: `${pcts} · ratio ${n2(ratio)}, en zona`,
    texto: `Ratio ${n2(ratio)}, dentro de la zona ${n2(RATIO_VERDE.min)}–${n2(RATIO_VERDE.max)}, con los dos niveles por encima del percentil ${PCT_NIVEL_MIN} (${pcts}). Margen de mejora, si se busca, en el ${menor}, que es el de percentil más bajo.` };
}

// --- Conclusión automática: fuerza frente a perímetro (30/11/2026, pedido del usuario) --------------------------------------------------------------
// Lo que pidió: «ver si correlaciona asimetría de perímetro y de fuerza máxima, y ver si coincide un perímetro muy bajo con bajos valores de fuerza,
// y viceversa».
//
// Aviso que va también en pantalla, porque es la diferencia entre una conclusión y una ilusión: con UN jugador no hay correlación posible. Una
// correlación necesita una muestra; aquí hay dos números por pierna. Lo que sí se puede decir, y es lo que se dice, son tres cosas comprobables:
//   1) si la pierna con menos fuerza es también la de menor perímetro (concordancia de LADO, no correlación);
//   2) cómo de grande es cada asimetría comparada con la plantilla, por su PERCENTIL de asimetría —un 2 % de fuerza y un 2 % de perímetro pueden
//      ser un P40 y un P8: la misma cifra con importancia muy distinta, que es justo lo que el usuario quería relativizar—;
//   3) si en una misma pierna coinciden percentil de fuerza bajo y percentil de perímetro bajo (o lo contrario).
// Nada de esto habla de calidad muscular ni de causas: un perímetro incluye grasa, hueso y edema, y no se dirige en una dirección «mejor/peor».
export const PCT_NIVEL_ALTO = 65;
const LADO_ES = { L: 'izquierda', R: 'derecha' };
const n1 = (x) => Number(x).toLocaleString('es-ES', { maximumFractionDigits: 1 });
// El ratio se escribe siempre con dos decimales, como en la celda de arriba: un «1,1» al lado de un «1,14» parece otro número.
const n2 = (x) => Number(x).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const p0 = (x) => `P${Math.round(x)}`;

// La pierna con el valor MÁS BAJO: 'L', 'R', null si son iguales, undefined si falta alguna medida.
export function ladoMenor(m) {
  const L = m?.L?.valor, R = m?.R?.valor;
  if (!Number.isFinite(L) || !Number.isFinite(R)) return undefined;
  return L === R ? null : L < R ? 'L' : 'R';
}

// Resumen de una línea para la columna de la tabla. El detalle completo sigue estando, en el título emergente de la celda: lo que el usuario pidió
// es que la conclusión se lea de un vistazo, no que desaparezca la explicación.
const RESUMEN = {
  coinciden: 'La pierna menos fuerte es la de menor perímetro',
  discrepan: 'La pierna menos fuerte NO es la de menor perímetro',
  simetrico: 'Sin lado menor que comparar',
  'sin-dato': 'Falta alguna medida',
};
const RESUMEN_NIVEL = { 'bajo-bajo': 'fuerza y perímetro bajos', 'bajo-alto': 'fuerza baja con perímetro alto', 'alto-bajo': 'fuerza alta con perímetro bajo' };

// Cómo se nombra cada grado dentro de una frase. Los nombres de Cohen van en inglés en las tablas, pero aquí la conclusión se lee como prosa.
export const GRADO_TEXTO = { normal: 'NORMAL para la plantilla', 'mod-alta': 'MOD HIGH: por encima de media + 0,5 SD de la plantilla', alta: 'HIGH: por encima de media + 1 SD de la plantilla' };

export function conclusionPerimetro({ fuerza, perimetro }) {
  const lineas = [];
  const lf = ladoMenor(fuerza), lp = ladoMenor(perimetro);
  // 1) Concordancia de lado + 2) tamaño de cada asimetría con su grado de Cohen (3/12/2026: sustituye al percentil de asimetría).
  const tam = (m) => {
    if (!Number.isFinite(m?.asim)) return null;
    const g = GRADO_TEXTO[m?.asimBanda] ?? null;
    return `${n1(Math.abs(m.asim))} %${g ? ` (${g})` : ' (sin grado: muestra insuficiente)'}`;
  };
  const tf = tam(fuerza), tp = tam(perimetro);
  if (lf === undefined || lp === undefined) {
    lineas.push({ clave: 'sin-dato', texto: 'No se puede comparar: falta la medida de alguna pierna en la fuerza o en el perímetro.' });
  } else if (lf === null || lp === null) {
    lineas.push({ clave: 'simetrico', texto: `Sin lado menor que comparar: ${lf === null ? 'la fuerza' : 'el perímetro'} no cambia entre las dos piernas. Asimetría de fuerza ${tf ?? '—'}; de perímetro ${tp ?? '—'}.` });
  } else if (lf === lp) {
    lineas.push({ clave: 'coinciden', texto: `La pierna con menos fuerza (${LADO_ES[lf]}) es también la de menor perímetro. Asimetría de fuerza ${tf ?? '—'}; de perímetro ${tp ?? '—'}. Coinciden en el lado, que no es lo mismo que estar correlacionadas: con un solo jugador no hay correlación que calcular.` });
  } else {
    lineas.push({ clave: 'discrepan', texto: `No coinciden: la fuerza es menor en la ${LADO_ES[lf]} y el perímetro en la ${LADO_ES[lp]}. Asimetría de fuerza ${tf ?? '—'}; de perímetro ${tp ?? '—'}. Mirar primero la que tenga el percentil de asimetría más bajo: es la grande para esta plantilla.` });
  }
  // 3) Nivel absoluto, pierna por pierna: percentil de fuerza y de perímetro a la vez.
  for (const sd of ['L', 'R']) {
    const f = fuerza?.[sd]?.pct, p = perimetro?.[sd]?.pct;
    if (!Number.isFinite(f) || !Number.isFinite(p)) continue;
    if (f <= PCT_NIVEL_MIN && p <= PCT_NIVEL_MIN) lineas.push({ clave: 'bajo-bajo', lado: sd, texto: `Pierna ${LADO_ES[sd]}: fuerza baja (${p0(f)}) con perímetro también bajo (${p0(p)}) para la plantilla.` });
    else if (f <= PCT_NIVEL_MIN && p >= PCT_NIVEL_ALTO) lineas.push({ clave: 'bajo-alto', lado: sd, texto: `Pierna ${LADO_ES[sd]}: fuerza baja (${p0(f)}) con perímetro alto (${p0(p)}). El tamaño del segmento no va acompañado de fuerza relativa.` });
    else if (f >= PCT_NIVEL_ALTO && p <= PCT_NIVEL_MIN) lineas.push({ clave: 'alto-bajo', lado: sd, texto: `Pierna ${LADO_ES[sd]}: fuerza alta (${p0(f)}) con perímetro bajo (${p0(p)}).` });
  }
  const nivel = lineas.filter((l) => RESUMEN_NIVEL[l.clave]);
  return {
    lineas,
    clave: lineas[0]?.clave ?? 'sin-dato',
    resumen: RESUMEN[lineas[0]?.clave] ?? RESUMEN['sin-dato'],
    // Los avisos de nivel van en segunda línea, cortos: «Izquierda: fuerza y perímetro bajos».
    avisos: nivel.map((l) => ({ lado: l.lado, texto: `${l.lado === 'L' ? 'Izquierda' : 'Derecha'}: ${RESUMEN_NIVEL[l.clave]}` })),
    detalle: lineas.map((l) => l.texto).join(' '),
  };
}

// --- Concordancia del segmento, para llevarla a Déficits (30/11/2026, pedido del usuario) -----------------------------------------------------------
// «Si cuadra que en tríceps la pierna con menor perímetro es la que tiene menos fuerza, o que en cuádriceps en 2 de los 3 perímetros pasa: añadir en
// déficits dentro de perímetros ese concepto». O sea: no basta con que coincida en uno suelto; tiene que ser lo que dice la MAYORÍA de los perímetros
// medidos de ese segmento. En el gemelo, con un único perímetro, la mayoría es ese uno; en el muslo, 2 de 3.
// Esto NO es una causa: un perímetro incluye grasa, hueso y edema. Es una coincidencia de lado, y el texto la enuncia como tal.
export function concordanciaSegmento({ fuerza, perimetros = [] }) {
  const lf = ladoMenor(fuerza);
  if (lf === null || lf === undefined) return null;                       // sin lado menor (iguales) o sin alguna medida
  const medidos = perimetros.map((p) => ({ etiqueta: p.etiqueta, lado: ladoMenor(p) })).filter((x) => x.lado !== undefined && x.lado !== null);
  if (!medidos.length) return null;
  const coinciden = medidos.filter((x) => x.lado === lf);
  return {
    lado: lf, n: coinciden.length, total: medidos.length,
    // Mayoría ESTRICTA: con dos perímetros medidos, uno a cada lado, no hay nada que afirmar. Con uno solo (el gemelo) ese uno manda; con tres,
    // hacen falta dos, que es justo el caso que puso el usuario.
    mayoria: coinciden.length * 2 > medidos.length,
    etiquetas: coinciden.map((x) => x.etiqueta),
  };
}

// Texto para la fila de Déficits. `segmento` es «del muslo» o «del gemelo».
export const textoConcordancia = (c, segmento) => (!c || !c.mayoria ? null
  : `La pierna menos fuerte (${c.lado === 'L' ? 'izquierda' : 'derecha'}) es también la de menor perímetro en ${c.n} de ${c.total} ${c.total === 1 ? 'perímetro' : 'perímetros'} ${segmento}${c.n === c.total ? '' : ` (${c.etiquetas.join(', ')})`}.`);
