// composite.js — bloque «COMPOSITE PROFILE SCORE» (encargo del usuario, especificación v0.3 del 13/11/2026): lógica pura, sin DOM ni base de datos.
// Define las 6 cualidades, sus variables de puntuación (con peso), sus interpretativas, sus textos de orientación y cómo se puntúa.
// Todo se apoya en el PERCENTIL DE LA LIGA que ya calcula el dashboard (misma función que Normative Benchmarking y Déficits): aquí no se
// vuelve a decidir cómo se calcula un percentil, solo cómo se combinan. La capa de pantalla (pages-composite.js) resuelve cada descriptor
// en una medida {pct, value, unit, date, …} y esta la combina; así se puede probar con datos sintéticos sin navegador.
import { massNearest } from './relaciones.js';
import { expandRelative } from './relativos.js';
import { mismoTest } from './nombres.js';

// Nombres de los tests y variables tal como están en el catálogo.
export const T = { cmj: 'CMJ', knee: 'Run-Specific Knee Iso-Push', hop: 'Double-Leg Hop Test', dj30: 'DL Drop Jump 30 cm', dj45: 'DL Drop Jump 45 cm',
  sj: 'Squat Jump', lpDl: 'Double-Leg Leg Press 45° 8RM', lpSl: 'Single-Leg Leg Press 45° 8RM',
  kneeHold: 'Knee Iso-Hold 20 s', slcmj: 'SL CMJ' };
export const V = {
  jh: 'JH (imp-mom)', cpp: 'CON PEAK POWER/BM', conImp: 'CON IMPULSE', conImp100: 'CON IMPULSE 100ms', eccImp: 'ECC DECELERATION IMPULSE',
  eccPp: 'ECC PEAK POWER/BM', eccRfd: 'ECC DECEL RFD', eccDur: 'ECC DECEL PHASE DURATION', rsiMod: 'RSI MOD', stiff: 'COM STIFFNESS', ct: 'CONTRACTION TIME', depth: 'DEPTH',
  f0: 'FORCE AT 0 VELOCITY', kneeRel: 'Relative Peak Force (BW)', conDur: 'CONCENTRIC DURATION', sjJh: 'JH (imp-mom)', cargaBw: '%BW',
  djRsi: 'RSI (FLIGHT TIME / CONTACT TIME)', djCt: 'CONTACT TIME', djJh: 'JUMP HEIGHT (Flight Time - cm)',
  hopRsi: 'MEAN RSI (FLIGHT TIME / CONTACT TIME)', hopCt: 'MEAN CONTACT TIME', hopJh: 'MEAN JUMP HEIGHT (Flight Time) (cm)',
};

// Impulsos relativizados a la masa corporal (3.3): VALD los da en N·s absolutos y aquí se usan en N·s/kg, también en la referencia de La Liga.
// Son variables VIRTUALES: se calculan al vuelo con un id negativo y no se guardan en el catálogo, así que no cambian ningún otro bloque.
export const IMPULSOS_REL = [
  { id: -101, src: V.conImp, name: 'CON IMPULSE/BM', unit: 'N s/kg' },
  { id: -102, src: V.conImp100, name: 'CON IMPULSE 100ms/BM', unit: 'N s/kg' },
  { id: -103, src: V.eccImp, name: 'ECC DECELERATION IMPULSE/BM', unit: 'N s/kg' },
];

// Umbrales de los textos de orientación, editables en Ajustes.
// 14/11/2026 (tarde): el usuario corrige los umbrales de DEPTH y de CONTRACTION TIME. DEPTH usa ahora la banda alta (90–100) y la baja (0–35),
// coherente con que DEPTH pase a «más alto es mejor»; CONTRACTION TIME usa 65–100 y 0–35. El antiguo p10 deja de usarse.
export const UMBRALES_DEFAULT = { p35: 35, p65: 65, p90: 90 };

const m = (test, variable, extra = {}) => ({ test, variable, ...extra });
// Un impulso relativizado a la masa, de cualquier test: `expandirImpulsos` crea la variable virtual «…/BM» para TODOS los tests que el
// COMPOSITE carga, no solo para el CMJ, así que el Squat Jump la tiene igual.
const rel = (test, name) => ({ test, variable: name, rel: true });
const relCmj = (name) => rel(T.cmj, name);
const orzM = (variable) => ({ orz: true, variable });
// 19/12/2026, especificación del usuario: cada variable del CMJ que puntúa entra también en su versión del SL CMJ. Comprobado sobre sus datos que
// la gemela unilateral coincide con la bilateral entre 0,54 y 0,64, que es la banda en la que aporta sin repetir. El SL CMJ guarda un valor por
// pierna, así que la medida es la media de las dos, como en el iso-push.
const sl = (name) => ({ test: T.slcmj, variable: name });
const relSl = (name) => ({ test: T.slcmj, variable: name, rel: true });

// ---- Textos de orientación (especificación del usuario del 14/11/2026). Cada uno se evalúa sobre el percentil de su propia medida, salvo los que
// comparan dos variables («tendencia») o miran la puntuación de otra cualidad. Sustituyen al antiguo «No aplicable»: ahora las 6 cualidades
// puntúan siempre que haya datos, y el texto dice qué hacer con ese número.
const o = (op, u, texto) => ({ op, u, texto });
// Los umbrales que el usuario da como BANDA («percentil 90-100», «0-35») incluyen el extremo: por eso llevan «>=» y «<=».
export const cumple = (op, valor, lim) => (op === '<' ? valor < lim : op === '<=' ? valor <= lim : op === '>=' ? valor >= lim : valor > lim);
// Comparación propulsivo / explosivo: el mismo texto corto en las dos cualidades donde sale (documento del 16/11/2026; antes Explosive lo decía largo).
const TEND = { expl: 'Explosive tendency', prop: 'Propulsive tendency', igual: 'Explosive = Propulsive tendency' };
// DEPTH (más alto es mejor: percentil alto = baja poco). 90-100 → hay que ganar profundidad funcional; 0-35 (baja mucho) → estrategia propulsiva.
const DEPTH_ORI = [o('>=', 'p90', 'Prioritize increase functional depth'), o('<=', 'p35', 'Propulsive strategy')];
// CONTRACTION TIME (más bajo es mejor: percentil alto = tiempo corto). 65-100 → «Snappy»; 0-35 → hay que acortarlo y mejorar el uso del ciclo
// estiramiento-acortamiento. Mismo texto en las tres cualidades donde sale (documento del 16/11/2026).
const CT_ORI = [o('>=', 'p65', 'Snappy'), o('<=', 'p35', 'Prioritize decrease contraction time, improve SSC utilization')];
// Cómo lee cada cualidad la puntuación de la otra: mal en la banda baja, bien en la alta.
const REACT_ORI = [o('<=', 'p35', 'Poor reactive characteristics'), o('>=', 'p65', 'Good reactive characteristics')];
const PROP_ORI = [o('<=', 'p35', 'Poor propulsive characteristics. Prioritize Dynamic strength / concentric emphasis'), o('>=', 'p65', 'Good propulsive characteristics')];
const JH_ORI = [o('<=', 'p35', 'Prioritize foundational dynamic strength'), o('>', 'p35', 'Acceptable output')];
// Eccentric Deceleration (4/12/2026, petición del usuario): cuando una de las TRES variables con peso queda POR DEBAJO DEL PERCENTIL 65, su fila
// dice en qué hay que trabajar. Los textos son suyos, literales, y ninguno lleva punto final, como el resto de orientaciones del dashboard.
// `p65` es el umbral que ya existe y es editable en Ajustes: no hace falta inventar uno nuevo, y si el usuario lo cambia, estas tres lo siguen.
// El umbral es ESTRICTO (`<`): un percentil 65 exacto NO marca. Encaja con el resto del bloque, donde las reglas de la banda alta usan `>= p65`,
// así que las dos no se solapan y el borde cae siempre en la banda mejor.
const ECC_PP_ORI = [o('<', 'p65', 'GPE: abrupt eccentric phase')];
const ECC_IMP_ORI = [o('<', 'p65', 'GPE: TUT / Ecc Overload')];
const ECC_RFD_ORI = [o('<', 'p65', 'SPE: Phase 0 stiff landing')];

// ---- Las 6 cualidades, en el orden del documento del usuario (15/11/2026). Dynamic Strength y Propulsive se UNIFICAN en una sola («Propulsive /
// Dynamic Strength», 55/35/10) por su similitud, y Reactivity pasa a llamarse «Energy Storage / Reactivity».
// `critico`: si esa variable no tiene dato, la cualidad entera sale «—» (3.8).
// `interp` dentro de un score son las interpretativas que van debajo de ese score en el desglose; las de la cualidad van al final.
// 13/12/2026, petición del usuario: «Explosive / Snappy» pasa a «Explosive Strength», «Short GCT Reactive Strength» a «Reactive Strength» y
// «Eccentric Deceleration» a «Eccentric Strength». Cambian SOLO los nombres: los `id` se quedan como estaban, porque son la clave de los pesos
// que el usuario guarda en Ajustes y de las referencias cruzadas entre cualidades. Renombrar un id habría tirado su configuración.
// OJO al leer el resto del código: «Eccentric Deceleration» sigue siendo el nombre de VARIABLES de VALD y de la Premier (ECC DECEL RFD,
// «Eccentric Deceleration Impulse»…). Esas no se tocan: solo cambia el nombre de la CUALIDAD.
export const CUALIDADES = [
  {
    id: 'isometric', nombre: 'Isometric Strength',
    scores: [{ ...m(T.knee, V.kneeRel), peso: 1, critico: true, orient: [o('<', 'p35', 'Prioritize max isometric strength')] }],
    // 13/12/2026: el usuario añade el Knee Iso-Hold 20 s como interpretativa, SIN peso en el marcador. De sus cuatro variables eligió «%BW»
    // —carga externa ÷ masa corporal—, el mismo criterio con el que ya entran los dos leg press en Propulsive: comparable entre jugadores.
    // El test se carga solo: `testsNecesarios()` sale de estas mismas cualidades, así que no hay una segunda lista que actualizar.
    interp: [{ tipo: 'dsi' }, { ...m(T.cmj, V.f0), orient: [o('<=', 'p35', 'Prioritize LML isometric strength')] }, m(T.kneeHold, V.cargaBw)],
    orientCualidad: [],
  },
  {
    id: 'propulsive', nombre: 'Propulsive / Dynamic Strength',
    scores: [
      // 12/12/2026: el usuario mete el Squat Jump con un 10 % y lo saca de los dos primeros, 5 % de cada uno (antes 55 / 35 / 10).
      { ...m(T.cmj, V.jh), peso: 0.5, critico: true },
      // 19/12/2026: el usuario conserva el impulso concéntrico con un 5 % como recordatorio del concepto, sabiendo que es LA MISMA MEDIDA que la
      // altura (la altura por impulso-momento sale de la velocidad de despegue, que es este impulso dividido por la masa: coinciden al 99,9 % en
      // su plantilla). El reparto real es por tanto 55 % a la altura. La nota lo dice en pantalla para que el desglose no engañe.
      { ...relCmj(V.conImp), peso: 0.05, nota: 'Same measurement as jump height, read as impulse' },
      { ...m(T.cmj, V.cpp), peso: 0.15, tendencia: 'corta' },
      { ...m(T.sj, V.sjJh), peso: 0.1 },
      { ...sl(V.jh), peso: 0.1 },
      { tipo: 'fvpmax', peso: 0.1 },
    ],
    interp: [
      { ...m(T.cmj, V.depth), orient: DEPTH_ORI },
      { ...m(T.cmj, V.ct), orient: CT_ORI },
      { tipo: 'cualidad', id: 'reactivity', orient: REACT_ORI },
      { tipo: 'fv' },
      // 10/12/2026: el usuario añade aquí los dos leg press en %BW y el EUR con su conclusión de orientación.
      m(T.lpDl, V.cargaBw),
      m(T.lpSl, V.cargaBw),
      { tipo: 'eur' },
    ],
    orientCualidad: [o('>', 'p65', 'Prioritize Power'), o('<', 'p35', 'Prioritize Strength')],
  },
  {
    id: 'decel', nombre: 'Eccentric Strength',
    scores: [
      // 10/12/2026: pesos del usuario 33 / 33 / 30 / 4. ECC DECEL PHASE DURATION deja de ser informativa y pasa a puntuar con un 4 %; no lleva
      // texto de aviso (el usuario lo confirmó): solo aporta su percentil.
      // 19/12/2026: el usuario pasa a 60 / 25 / 15 y saca del marcador la duración de la fase de frenado, que con su 4 % solo podía mover 4 puntos
      // de percentil —menos que el error de medida de la propia cualidad— y va muy pegada al ECC DECEL RFD. Queda como interpretativa.
      // Sobre el 25 % del impulso excéntrico: en sus datos ese número va exactamente de la mano de a qué velocidad se dejó caer el jugador, así que
      // la cualidad incluye parte de estrategia de bajada. El usuario lo mantiene a sabiendas, porque es lo que impide que Eccentric acabe siendo
      // una copia de Explosive.
      { ...m(T.cmj, V.eccPp), peso: 0.6, orient: ECC_PP_ORI },
      { ...relCmj(V.eccImp), peso: 0.25, orient: ECC_IMP_ORI },
      { ...m(T.cmj, V.eccRfd), peso: 0.15, orient: ECC_RFD_ORI },
    ],
    interp: [m(T.cmj, V.eccDur)],
    orientCualidad: [],
  },
  {
    id: 'reactivity', nombre: 'Energy Storage / Reactivity',
    scores: [
      { ...m(T.cmj, V.rsiMod), peso: 0.7, critico: true },
      { ...sl(V.rsiMod), peso: 0.1 },
      { ...m(T.cmj, V.stiff), peso: 0.15 },
      { ...sl(V.stiff), peso: 0.05 },
    ],
    interp: [
      { tipo: 'eur' },
      m(T.sj, V.sjJh), // 10/12/2026, petición del usuario
      { ...m(T.cmj, V.jh), orient: JH_ORI },
      { ...m(T.cmj, V.depth), orient: DEPTH_ORI },
      { ...m(T.cmj, V.ct), orient: CT_ORI },
      { tipo: 'cualidad', id: 'propulsive', orient: PROP_ORI },
      m(T.cmj, V.eccRfd),
    ],
    orientCualidad: [],
  },
  {
    id: 'explosive', nombre: 'Explosive Strength',
    scores: [
      // 10/12/2026: el usuario reparte 60 / 7,5 / 7,5 / 25 y mete el Squat Jump. Solo CON IMPULSE 100ms sigue siendo imprescindible: si falta el
      // Squat Jump (muy común), su 25 % se reparte entre las otras tres y la cualidad sigue puntuando, que es lo que él eligió.
      { ...relCmj(V.conImp100), peso: 0.6, critico: true, tendencia: 'corta' },
      { ...rel(T.sj, V.conImp100), peso: 0.15 },
      { ...relSl(V.conImp100), peso: 0.15 },
      { ...m(T.cmj, V.ct), peso: 0.05, orient: CT_ORI },
      { ...m(T.cmj, V.conDur), peso: 0.05 },
      // 12/12/2026: ese 25 % deja de ser la altura del Squat Jump y pasa a su IMPULSO A 100 ms, relativizado a la masa como el del CMJ (decisión
      // del 13/11/2026: en el COMPOSITE los impulsos van en N·s/kg). En absolutos, esta variable premiaría al jugador más pesado.
    ],
    interp: [
      m(T.cmj, V.stiff),
      { ...m(T.cmj, V.jh), orient: JH_ORI },
      { ...m(T.cmj, V.depth), orient: DEPTH_ORI },
    ],
    orientCualidad: [],
  },
  {
    id: 'shortgct', nombre: 'Reactive Strength',
    scores: [
      { ...orzM(V.djRsi), peso: 0.5, interp: [orzM(V.djCt), orzM(V.djJh)] },
      { ...m(T.hop, V.hopRsi), peso: 0.5, interp: [m(T.hop, V.hopCt), m(T.hop, V.hopJh)] },
    ],
    interp: [],
    orientCualidad: [],
  },
];

// Descriptores de la comparación propulsivo / explosivo: se decide con PERCENTILES, nunca con valores.
// Profundidad y tiempo de contracción del CMJ, para las metáforas visuales (4/12/2026): sus dos condiciones del bloque reactivo miran estos dos
// percentiles. Se exportan ya montados, como DESC_IMP100, para que la pantalla no vuelva a declarar la misma medida por su cuenta.
export const DESC_DEPTH = m(T.cmj, V.depth);
export const DESC_CT = m(T.cmj, V.ct);
export const DESC_IMP100 = relCmj(V.conImp100);
export const DESC_CPP = m(T.cmj, V.cpp);
// Descriptores del Drop Jump que necesita la conclusión de Cohen (3/12/2026): su comprobación es «contacto largo con buena altura». Ya los recoge
// `medidasNormales` porque son las interpretativas de Short GCT, así que no cuestan una columna más.
export const DESC_DJ_CT = orzM(V.djCt);
export const DESC_DJ_JH = orzM(V.djJh);
// Las dos cualidades que enfrenta la lectura de Cohen, por id. Si alguna vez cambian de nombre o de pesos, la conclusión las sigue encontrando.
export const CUALIDAD_REACTIVA = 'reactivity';
export const CUALIDAD_PROPULSIVA = 'propulsive';

// Texto de orientación de una medida: la primera regla que se cumple, sobre su propio percentil.
export function orientacionDe(desc, pct, umbrales = UMBRALES_DEFAULT) {
  if (!desc?.orient?.length || !Number.isFinite(pct)) return null;
  const u = { ...UMBRALES_DEFAULT, ...(umbrales ?? {}) };
  for (const r of desc.orient) { if (cumple(r.op, pct, u[r.u])) return r.texto; }
  return null;
}

// Comparación propulsivo / explosivo, con los percentiles de los dos impulsos.
// 10/12/2026 — EL MARGEN. El documento del usuario pedía la etiqueta de dos formas distintas: con 10 puntos de diferencia en el bloque Propulsive y
// sin margen ninguno en el bloque Explosive. Preguntado, eligió los 10 puntos EN LOS DOS SITIOS: una diferencia de uno o dos percentiles es ruido de
// medida, no una tendencia. Al estar la regla escrita UNA sola vez aquí, los dos bloques no pueden volver a separarse (es el mismo error del
// «68 frente a 60/68»). Dentro del margen se sigue diciendo que están igualados, que es lo que de verdad ocurre.
export const TEND_MARGEN = 10;
export function tendencia(medida, margen = TEND_MARGEN) {
  const a = medida(DESC_IMP100)?.pct, b = medida(DESC_CPP)?.pct;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const d = a - b;
  return d >= margen ? TEND.expl : d <= -margen ? TEND.prop : TEND.igual;
}

// Los tests que el COMPOSITE necesita cargar. NO se escriben a mano: se deducen de las propias cualidades (10/12/2026). El 10/12/2026 se añadieron
// descriptores del Squat Jump y de los dos leg press y la lista de tests a cargar seguía escrita aparte, así que esas filas resolvían a NADA: salían
// vacías y, lo que es peor, el 25 % del Squat Jump en Explosive / Snappy no se usaba y su peso se repartía en silencio entre las otras tres. Es el
// error de siempre —un concepto escrito dos veces— y la cura es que haya un solo sitio donde se diga qué tests hacen falta.
// Los Drop Jump no salen de aquí porque sus descriptores no nombran un test (`orz`: la altura la elige el propio jugador); van aparte.
export function testsNecesarios(cualidades = CUALIDADES) {
  const n = new Set();
  const recoger = (d) => { if (!d.tipo && !d.orz && d.test) n.add(d.test); };
  for (const c of cualidades) { for (const s of c.scores) { recoger(s); (s.interp ?? []).forEach(recoger); } c.interp.forEach(recoger); }
  recoger(DESC_IMP100); recoger(DESC_CPP); // la comparación propulsivo / explosivo necesita los dos percentiles
  return [...n];
}

export const claveDesc = (d) => (d.tipo ? `@${d.tipo}${d.id ? ':' + d.id : ''}` : `${d.orz ? '@orz' : d.test}|${d.variable}${d.rel ? '/BM' : ''}`);

// Pesos guardados por el usuario (3.10): { [cualidad]: [pesos en el orden de los scores] }. Un peso inválido o negativo se ignora.
// 16/12/2026, tras el repaso de cálculos: el score se redondea con el MISMO margen que ya usan `cohen.js` y `fatiga.js` para sus bandas. Sin él, el
// redondeo de los empates exactos no lo decidía la regla sino el ruido de la coma flotante: con pesos redondos (0,5 / 0,3 / 0,1) y percentiles
// enteros, el 7,9 % de las puntuaciones cae justo en un «,5», y en el 0,14 % de los casos el valor verdadero (40,5) se representaba como
// 40,49999999999999 y el score bajaba un punto. Medido sobre 257.884 puntuaciones aleatorias. Con el margen, el borde exacto cae siempre del mismo
// lado y el número es reproducible a partir de la regla, que es lo que se le pide a una puntuación que se enseña.
const EPS = 1e-9;
const redondea = (x) => Math.round(x + EPS);

export function pesosDe(cual, pesos) {
  const g0 = pesos?.[cual.id];
  // 12/12/2026: si la lista guardada no tiene tantos pesos como scores tiene ahora la cualidad, es de una composición ANTERIOR y se descarta
  // entera. Antes se aplicaba posición a posición, así que al añadir el Squat Jump a Propulsive un ajuste suyo de tres pesos habría quedado
  // mezclado con el peso nuevo por defecto: 55 / 35 / 10 / 10, que no es lo que él configuró ni lo que pidió.
  const g = Array.isArray(g0) && g0.length === cual.scores.length ? g0 : null;
  return cual.scores.map((s, i) => {
    const p = Array.isArray(g) ? Number(g[i]) : NaN;
    return Number.isFinite(p) && p >= 0 ? p : s.peso;
  });
}

// ---- Puntuación de una cualidad (3.1, 3.2, 3.8).
// `medida(desc)` devuelve { pct, ... } o null si no hay dato (o no llega al mínimo de jugadores, que cuenta como dato que falta).
export function puntuarCualidad(cual, medida, umbrales = UMBRALES_DEFAULT, pesos = {}) {
  const u = { ...UMBRALES_DEFAULT, ...(umbrales ?? {}) };
  const ps = pesosDe(cual, pesos);
  const scores = cual.scores.map((s, i) => ({ desc: s, peso: ps[i], med: medida(s) ?? null }));
  const conDato = scores.filter((s) => s.med && Number.isFinite(s.med.pct) && s.peso > 0);
  const faltaCritica = scores.some((s) => s.desc.critico && !(s.med && Number.isFinite(s.med.pct)));
  const sumaPesos = conDato.reduce((a, s) => a + s.peso, 0);
  let score = null;
  if (!faltaCritica && conDato.length && sumaPesos > 0) score = redondea(conDato.reduce((a, s) => a + s.peso * s.med.pct, 0) / sumaPesos);
  // Las 6 cualidades puntúan siempre que haya datos (14/11/2026): ya no hay reglas que anulen una cualidad, solo textos de orientación.
  const estado = score === null ? 'sin-datos' : 'ok';
  const orientacion = estado === 'ok' ? (cual.orientCualidad ?? []).map((r) => (cumple(r.op, score, u[r.u]) ? r.texto : null)).find(Boolean) ?? null : null;
  return { id: cual.id, nombre: cual.nombre, estado, score, scoreBruto: score, orientacion, scores, usadas: conDato.length, total: cual.scores.length, faltaCritica };
}

export function calcular({ cualidades = CUALIDADES, medida, umbrales = UMBRALES_DEFAULT, pesos = {} } = {}) {
  // Dos pasadas: las cualidades se miran entre sí (Propulsive lee Energy Storage / Reactivity y Energy Storage lee Propulsive), así que primero se
  // puntúan todas y después se resuelven las interpretativas que apuntan a otra cualidad. Ninguna puntuación depende de ellas, solo los textos.
  const base = cualidades.map((c) => puntuarCualidad(c, medida, umbrales, pesos));
  const medidaCon = (d) => {
    if (d?.tipo === 'cualidad') { const q = base.find((x) => x.id === d.id); return q && q.scoreBruto !== null ? { pct: q.scoreBruto } : null; }
    return medida(d);
  };
  return cualidades.map((c) => puntuarCualidad(c, medidaCon, umbrales, pesos));
}

// Referencias del radar (3.9): mismos pesos de la cualidad sobre el percentil de La Liga del P50 (o P75) de la posición del jugador.
export function referenciaPosicional(cual, pctDe, pesos = {}) {
  const ps = pesosDe(cual, pesos);
  const con = cual.scores.map((s, i) => ({ peso: ps[i], pct: pctDe(s) })).filter((x) => Number.isFinite(x.pct) && x.peso > 0);
  const suma = con.reduce((a, x) => a + x.peso, 0);
  return suma > 0 ? redondea(con.reduce((a, x) => a + x.peso * x.pct, 0) / suma) : null;
}

// Altura del Drop Jump que se usa (3.4): la de la ORZ; con una sola altura testada, esa; con empate exacto de RSI, las dos (media de sus percentiles).
export function alturaDropJump({ orz, hay30, hay45 }) {
  if (orz?.defined) return { alturas: [orz.height], motivo: 'orz' };
  if (orz && orz.hidden !== true && orz.defined === false) return { alturas: hay30 && hay45 ? [30, 45] : hay30 ? [30] : hay45 ? [45] : [], motivo: hay30 && hay45 ? 'empate' : 'unica' };
  if (hay30 && !hay45) return { alturas: [30], motivo: 'unica' };
  if (hay45 && !hay30) return { alturas: [45], motivo: 'unica' };
  return { alturas: [], motivo: 'sin-datos' };
}


// ---- Impulsos relativizados: añade a las sesiones los valores N·s/kg de los tres impulsos, como variables virtuales de id negativo.
// Masa: la del jugador más cercana a la fecha de la sesión (`massNearest`, la MISMA regla que el resto del dashboard, incluido el peso de
// referencia cuando no hay medición). Sin masa utilizable no hay valor relativo: esa sesión cuenta como dato que falta (3.3).
export function expandirImpulsos({ variables, testId, sessions, anthropometry }) {
  const src = IMPULSOS_REL.map((r) => ({ ...r, srcVar: variables.find((v) => v.testId === testId && v.name === r.src && !v.archived) ?? null })).filter((r) => r.srcVar);
  if (!src.length) return { variables: [], sessions, sinMasa: 0 };
  const porJugador = new Map();
  for (const a of anthropometry) (porJugador.get(a.playerId) ?? porJugador.set(a.playerId, []).get(a.playerId)).push(a);
  let sinMasa = 0;
  const out = sessions.map((s) => {
    let values = null;
    for (const r of src) {
      const v = s.values?.[r.srcVar.id];
      if (!v) continue;
      const masa = massNearest(porJugador.get(s.playerId) ?? [], s.date);
      if (!masa || !(masa.kg > 0)) { sinMasa++; continue; }
      const rel = {};
      for (const k of ['L', 'R', 'S']) if (Number.isFinite(v[k])) rel[k] = v[k] / masa.kg;
      values ??= { ...s.values };
      values[r.id] = rel;
    }
    return values ? { ...s, values } : s;
  });
  const nuevas = src.map((r) => ({
    id: r.id, testId, name: r.name, unit: r.unit, sides: r.srcVar.sides, direction: r.srcVar.direction ?? 'higher',
    kind: 'raw', archived: false, virtual: true, order: 9000, notes: `${r.src} ÷ body mass (kg). Virtual variable of the COMPOSITE PROFILE SCORE block: it is not stored in the catalogue.`,
  }));
  return { variables: nuevas, sessions: out, sinMasa };
}


// Los cinco tests que alimentan el Composite, con sus sesiones ya expandidas (variables relativas e impulsos relativizados a la masa) y su
// «refData» de toda la plantilla. 30/11/2026: se exporta para que la pantalla de una cualidad en todos los jugadores parta exactamente de los
// mismos datos que la ficha; antes vivía dentro del componente.
export function testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN }) {
  const testDe = (nombre) => catalog.tests.find((t) => mismoTest(t.name, nombre) && !t.archived) ?? null;
  const porTest = new Map();
  for (const s of allSessions) (porTest.get(s.testId) ?? porTest.set(s.testId, []).get(s.testId)).push(s);
  // Un «refData» por test, igual que en Déficits: sesiones de TODOS los jugadores con las variables relativas ya calculadas.
  const prep = (nombre) => {
    const test = testDe(nombre);
    if (!test) return null;
    const crudas = porTest.get(test.id) ?? [];
    const { sessions } = expandRelative(catalog.variables, test.id, crudas, anth, { tests: catalog.tests, allSessions });
    const imp = expandirImpulsos({ variables: catalog.variables, testId: test.id, sessions, anthropometry: anth });
    return { test, refData: { sessions: imp.sessions, players, records, positions, minN }, variables: [...catalog.variables.filter((v) => v.testId === test.id), ...imp.variables], sinMasa: imp.sinMasa };
  };
  const tests = {};
  // La lista sale de las propias cualidades (`testsNecesarios`), más los dos Drop Jump, que no se nombran en ningún descriptor porque la altura la
  // elige el jugador. Así, añadir una variable de un test nuevo a CUALIDADES basta para que ese test se cargue: no hay una segunda lista que
  // actualizar ni filas que resuelvan a nada.
  // 14/12/2026: `faltan` recoge los tests que el Composite espera y no encuentra (renombrados en el catálogo, archivados o borrados). Antes se
  // omitían en silencio: la puntuación seguía saliendo, repartiendo el peso entre las variables que sí tenían dato, sin decir que faltaba una fuente.
  // El nombre es la ÚNICA unión entre el código y el catálogo, y el catálogo es editable, así que esta comprobación es la que avisa de la rotura.
  const faltan = [];
  for (const nombre of [...testsNecesarios(), T.dj30, T.dj45]) { const p = prep(nombre); if (p) tests[nombre] = p; else faltan.push(nombre); }
  return { tests, testDe, faltan };
}
