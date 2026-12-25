// fuerzavelocidad.js — G6 (D17): perfil carga-velocidad. Lógica pura + altas en IndexedDB (tabla fvProfiles, esquema 6).
// Método (reproduce el Excel del usuario «PERFIL F V DS», comprobado con los datos de Ansu Fati): regresión lineal por mínimos cuadrados v = a·carga + b
// con ≥ 3 cargas distintas. Fo = −b/a (kg, carga a velocidad 0); Vo = b (m/s, intercepto); pendiente = −a × 1000; FDM = carga con la que v = velocidad FDM
// (0,33 m/s por defecto, la del Excel); fuerza relativa = Fo ÷ masa; potencia óptima = Fo × Vo ÷ 4.
// Diferencia con el Excel: su «Vo» es a + b (velocidad con 1 kg), no el intercepto; para Ansu: 1,3498 frente a 1,3588 m/s (0,7 %).
// Las clases de perfil (umbrales de la pendiente) y la línea «Balanced» son las del Excel del usuario; no se han contrastado con una fuente publicada.
import { audit } from './db.js';
import { isIsoDay } from './fechas.js';
import { evaluate, MIN_N_DEFAULT } from './percentiles.js';
import { massNearest } from './relaciones.js';

export const FDM_VELOCITY_DEFAULT = 0.33;
export const FV_MIN_POINTS = 3, FV_MAX_POINTS = 12;

// --- Velocidad mínima del 1RM (MVT) y estimación del 1RM (30/11/2026) -----------------------------------------------------------------------------
// La MVT es la velocidad a la que se mueve el 1RM de un ejercicio. Es específica del ejercicio y bastante estable entre sujetos, así que la carga que
// la recta carga-velocidad del propio jugador predice a esa velocidad es una estimación de su 1RM, sin tener que ir a por el 1RM real.
// Valores medidos con VELOCIDAD MEDIA PROPULSIVA (VMP), que es la que se guarda aquí, en Conceição F, Fernandes J, Lewis M, González-Badillo JJ,
// Jiménez-Reyes P. «Movement velocity as a measure of exercise intensity in three lower limb exercises». J Sports Sci 2016;34(12):1099–106.
// doi:10.1080/02640414.2015.1090010 — prensa 0,21 ± 0,06 · sentadilla completa 0,29 ± 0,05 · MEDIA SENTADILLA 0,33 ± 0,05 m/s (n = 15).
// Por defecto se usa 0,33 porque es el protocolo del usuario (media sentadilla/paralela) y además es la velocidad que ya traía su Excel para la FDM:
// su «FDM a 0,33 m/s» y este 1RM estimado son, con esa velocidad, el mismo número.
// Para la sentadilla PROFUNDA la literatura da 0,32 ± 0,03 m/s con velocidad media (Sánchez-Medina L et al., Sports Med Int Open 2017;1(2):E80–E88,
// doi:10.1055/s-0043-102933, n = 80), coherente con el 0,29 de VMP de Conceição: son variables de velocidad distintas.
export const MVT_DEFAULT = 0.33;

// Ejercicios de referencia. Cada uno trae DOS cosas que van juntas y no deben mezclarse: su velocidad mínima del 1RM (MVT) y su ecuación de grupo
// %1RM ← velocidad. Elegir el ejercicio equivocado es el error más caro que se puede cometer aquí: comparar una media sentadilla contra la referencia
// de una sentadilla profunda hace aparecer un «déficit con cargas ligeras» que no existe.
//
// Conceição F, Fernandes J, Lewis M, González-Badillo JJ, Jiménez-Reyes P. «Movement velocity as a measure of exercise intensity in three lower limb
// exercises». J Sports Sci 2016;34(12):1099–106. doi:10.1080/02640414.2015.1090010 — n = 15 atletas varones de pista (70,1 ± 14,5 kg), máquina Smith,
// con PAUSA de 3–4 s entre la bajada y la subida para eliminar el ciclo estiramiento-acortamiento. Relación LINEAL. Ángulo de rodilla: 90° en la media
// sentadilla y 115° en la «completa» (0° = pierna extendida). Ecuaciones del artículo (página 4) y velocidades del 1RM de su Tabla 1.
//   · media sentadilla : load(%1RM) = −80,372 · VMP + 125,19   (r²adj = 0,96)   · VMP del 1RM 0,33 ± 0,04 m/s
//   · sentadilla 115°  : load(%1RM) = −71,684 · VMP + 121,03   (r²adj = 0,95)   · VMP del 1RM 0,30 ± 0,04 m/s
//   · prensa de piernas: load(%1RM) = −55,509 · VMP + 109,29   (r²adj = 0,96)   · VMP del 1RM 0,21 ± 0,04 m/s
// (El resumen del propio artículo da SD distintas de las de su Tabla 1; aquí se usan las de la tabla, que es la fuente tabulada.)
//
// Sánchez-Medina L, Pallarés JG, Pérez CE, Morán-Navarro R, González-Badillo JJ. «Estimation of relative load from bar velocity in the full back squat
// exercise». Sports Med Int Open 2017;1(2):E80–E88. doi:10.1055/s-0043-102933 — n = 80 varones entrenados, máquina Smith, sentadilla PROFUNDA (muslo
// por debajo de la horizontal, ángulo tibiofemoral 35–45°), SIN pausa. Relación CUADRÁTICA, su ecuación (1):
//   load(%1RM) = −5,961 · VMP² − 50,71 · VMP + 117,0   (R² = 0,954; SEE = 4,02 %).  V1RM = 0,32 ± 0,03 m/s (velocidad media).
//   Los autores recomiendan usarla solo con VMP ≤ ~1,25 m/s y avisan de no trasladarla a otras poblaciones.
export const EJERCICIOS_REF = [
  { clave: 'media-sentadilla', label: 'Half squat (knee 90°)', mvt: 0.33, sd: 0.04, lin: [-80.372, 125.19], r2: 0.96, vmax: 1.35,
    fuente: 'Conceição et al. 2016', doi: '10.1080/02640414.2015.1090010', protocolo: 'Smith machine, knee at 90°, with a 3–4 s pause · n = 15' },
  { clave: 'sentadilla-115', label: 'Full squat (knee 115°)', mvt: 0.30, sd: 0.04, lin: [-71.684, 121.03], r2: 0.95, vmax: 1.45,
    fuente: 'Conceição et al. 2016', doi: '10.1080/02640414.2015.1090010', protocolo: 'Smith machine, knee at 115°, with a 3–4 s pause · n = 15' },
  { clave: 'prensa', label: 'Leg press', mvt: 0.21, sd: 0.04, lin: [-55.509, 109.29], r2: 0.96, vmax: 1.66,
    fuente: 'Conceição et al. 2016', doi: '10.1080/02640414.2015.1090010', protocolo: '45° leg-press machine, knee at 115°, with a 3–4 s pause · n = 15' },
  { clave: 'sentadilla-profunda', label: 'Deep squat (thigh below horizontal)', mvt: 0.32, sd: 0.03, cuad: [-5.961, -50.71, 117.0], r2: 0.954, vmax: 1.25,
    fuente: 'Sánchez-Medina et al. 2017', doi: '10.1055/s-0043-102933', protocolo: 'Smith machine, thigh below horizontal, no pause · n = 80' },
];
export const EJERCICIO_REF_DEFAULT = 'media-sentadilla';
export const ejercicioRef = (clave) => EJERCICIOS_REF.find((e) => e.clave === clave) ?? EJERCICIOS_REF.find((e) => e.clave === EJERCICIO_REF_DEFAULT);

// %1RM que la ecuación de grupo asigna a una velocidad. Devuelve null fuera del rango en que los autores la dan por buena.
export function pctDeVelocidad(ref, v) {
  if (!finite(v) || v <= 0) return null;
  const p = ref.cuad ? ref.cuad[0] * v * v + ref.cuad[1] * v + ref.cuad[2] : ref.lin[0] * v + ref.lin[1];
  return finite(p) && p > 0 ? p : null;
}
// 1RM que implica cada carga según la ecuación de grupo, y el resumen. Se marcan las cargas fuera de rango (velocidad por encima de la que los autores
// consideran válida) pero no se eliminan: se enseñan aparte, porque esconder datos al usuario es peor que explicarlos.
export function rm1PorEcuacion(points, ref) {
  const pts = cleanPoints(points);
  const filas = pts.map((p) => {
    const pct = pctDeVelocidad(ref, p.velocity);
    const fuera = p.velocity > ref.vmax;
    return { load: p.load, velocity: p.velocity, pct, fuera, rm1: finite(pct) && pct > 0 ? (p.load / pct) * 100 : null };
  });
  const usables = filas.filter((f) => !f.fuera && finite(f.rm1));
  const vals = usables.map((f) => f.rm1).sort((a, b) => a - b);
  const media = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null;
  const mediana = !vals.length ? null : vals.length % 2 ? vals[(vals.length - 1) / 2] : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2;
  return { ref, filas, n: vals.length, media, mediana, min: vals[0] ?? null, max: vals[vals.length - 1] ?? null, dispersion: vals.length ? vals[vals.length - 1] - vals[0] : null,
    fuera: filas.filter((f) => f.fuera).length };
}

// Por debajo de este %1RM en la carga más pesada probada, el 1RM es una extrapolación larga y hay que decirlo: la literatura de predicción por MVT
// pide llegar al 85–90 % del 1RM. No es un error, es un aviso de fiabilidad.
export const PCT_CARGA_PESADA_MIN = 85;
export const G = 9.80665; // para pasar la potencia óptima de kg·m/s a vatios
// Umbrales de la pendiente (−a × 1000) del Excel del usuario; de mayor a menor.
export const FV_CLASSES = [
  { min: 13.1, label: 'Moderate VELOCITY profile' },
  { min: 11.1, label: 'Slight VELOCITY profile' },
  { min: 9, label: 'BALANCED profile' },
  { min: 7, label: 'Slight FORCE profile' },
  { min: 1, label: 'Moderate FORCE profile' },
];
export const FV_INVALID = 'INVALID data';

// Potencia óptima RELATIVA a la masa corporal (W/kg), para que el COMPOSITE pueda compararla entre jugadores (19/12/2026, especificación del
// usuario: «Pmax relativo (W/kg, Optimal Power)», 10 % de Propulsive). `pmaxW` ya está en vatios; dividirlo por la masa es lo que evita que la
// variable sea un ranking de peso corporal, igual que se hizo con los impulsos del CMJ.
// Devuelve una entrada por jugador con perfil válido, lista para `evaluate`: el jugador sin perfil, sin masa o con un ajuste inválido no entra.
export function pmaxRelativoPorJugador({ fvProfiles = [], testId = null, masaDe, fitear }) {
  const porJugador = new Map();
  for (const pf of fvProfiles) {
    if (testId !== null && (pf.testId ?? null) !== testId) continue;
    const prev = porJugador.get(pf.playerId);
    if (!prev || String(pf.date) > String(prev.date) || (String(pf.date) === String(prev.date) && pf.id > prev.id)) porJugador.set(pf.playerId, pf);
  }
  const out = [];
  for (const [playerId, pf] of porJugador) {
    const kg = masaDe(playerId, pf.date);
    if (!Number.isFinite(kg) || kg <= 0) continue;
    const fit = fitear(pf, kg);
    if (!fit || !fit.ok || !Number.isFinite(fit.pmaxW)) continue;
    out.push({ playerId, value: fit.pmaxW / kg, date: pf.date });
  }
  return out;
}
// Nombres alternativos que el usuario quiere ver junto a cada perfil (8/11/2026): «Force profile» = déficit de fuerza con cargas ligeras; «Velocity profile» = déficit de fuerza con cargas elevadas.
export const FV_ALIASES = { 'Moderate VELOCITY profile': 'strength deficit with heavy loads', 'Slight VELOCITY profile': 'strength deficit with heavy loads', 'Slight FORCE profile': 'strength deficit with light loads', 'Moderate FORCE profile': 'strength deficit with light loads' };
export const classText = (label) => (FV_ALIASES[label] ? `${label} (${FV_ALIASES[label]})` : label);
// Línea de referencia «Balanced» del Excel (8 cargas con su velocidad); editable en la aplicación.
export const FV_REFERENCE_DEFAULT = [[50, 1.1], [60, 1], [70, 0.9], [80, 0.8], [90, 0.7], [100, 0.6], [110, 0.5], [120, 0.4]].map(([load, velocity]) => ({ load, velocity }));

const finite = (x) => typeof x === 'number' && Number.isFinite(x);
export const toNum = (x) => (finite(x) ? x : typeof x === 'string' && /^\s*-?\d+([.,]\d+)?\s*$/.test(x) ? Number(x.trim().replace(',', '.')) : null);

// Puntos válidos: carga > 0 y velocidad > 0, ordenados por carga.
export const cleanPoints = (points) => (points ?? []).map((p) => ({ load: toNum(p?.load), velocity: toNum(p?.velocity) })).filter((p) => p.load !== null && p.velocity !== null && p.load > 0 && p.velocity > 0).sort((a, b) => a.load - b.load);

export function fitLoadVelocity(points, { fdmVelocity = FDM_VELOCITY_DEFAULT, mass = null, mvt = MVT_DEFAULT } = {}) {
  const pts = cleanPoints(points);
  const n = pts.length; const distinct = new Set(pts.map((p) => p.load)).size;
  const bad = (reason) => ({ ok: false, reason, n, class: FV_INVALID });
  if (n < FV_MIN_POINTS || distinct < FV_MIN_POINTS) return bad(`At least ${FV_MIN_POINTS} different loads with their velocity are needed (there are ${distinct}).`);
  const mx = pts.reduce((s, p) => s + p.load, 0) / n; const my = pts.reduce((s, p) => s + p.velocity, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.load - mx) ** 2, 0); const sxy = pts.reduce((s, p) => s + (p.load - mx) * (p.velocity - my), 0); const syy = pts.reduce((s, p) => s + (p.velocity - my) ** 2, 0);
  const a = sxy / sxx; const b = my - a * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  const fo = -b / a; const vo = b; const slope = -a * 1000;
  // 1RM estimado: la carga que la recta del propio jugador predice a la velocidad mínima del 1RM (MVT). Es la misma cuenta que la FDM, con otra
  // velocidad, y por eso con mvt = fdmVelocity los dos números coinciden: se dice en la pantalla en vez de esconderlo.
  const mvtUsada = finite(mvt) && mvt > 0 ? mvt : MVT_DEFAULT;
  const rm1 = (mvtUsada - b) / a;
  const pesada = pts[pts.length - 1];
  // %1RM de cada carga SEGÚN LA PROPIA RECTA (no según ninguna referencia externa): sirve para decir hasta dónde llegó el test.
  const pctDe = (load) => (finite(rm1) && rm1 > 0 ? (load / rm1) * 100 : null);
  const res = {
    n, a, b, r2, fo, vo, slope, fdm: (fdmVelocity - b) / a, fdmVelocity, pmax: (fo * vo) / 4,
    pmaxW: ((fo * vo) / 4) * G, pmaxLoad: fo / 2, pmaxVel: vo / 2,
    mvt: mvtUsada, rm1, rm1EsFdm: Math.abs(mvtUsada - fdmVelocity) < 1e-9,
    cargaPesada: pesada.load, velPesada: pesada.velocity, pctPesada: pctDe(pesada.load), pctDe,
    extrapolacionFo: ((fo - pesada.load) / pesada.load) * 100, extrapolacionRm1: ((rm1 - pesada.load) / pesada.load) * 100,
    relativeForce: finite(mass) && mass > 0 ? fo / mass : null, mass: finite(mass) ? mass : null, points: pts,
  };
  if (!(a < 0) || !(fo > 0) || !(vo > 0)) return { ...res, ok: false, reason: 'Velocity does not fall as the load rises: the line does not give a valid profile.', class: FV_INVALID };
  return { ...res, ok: true, class: (FV_CLASSES.find((c) => slope >= c.min) ?? { label: FV_INVALID }).label };
}

// Avisos de fiabilidad del perfil. No invalidan nada: dicen hasta dónde se puede estirar lo que sale.
export function avisosFv(fit) {
  const out = [];
  if (!fit?.ok) return out;
  if (finite(fit.pctPesada) && fit.pctPesada < PCT_CARGA_PESADA_MIN) {
    out.push(`The heaviest load in the test (${fit.cargaPesada} kg at ${fit.velPesada} m/s) is ${Math.round(fit.pctPesada)} % of the estimated 1RM. To estimate the 1RM from velocity it is best to reach ${PCT_CARGA_PESADA_MIN}–90 %: below that, the 1RM is a long extrapolation.`);
  }
  if (finite(fit.extrapolacionFo) && fit.extrapolacionFo > 40) {
    out.push(`Fo is ${Math.round(fit.extrapolacionFo)} % above the heaviest load tested. Fo and the optimal power are extrapolations, not measurements.`);
  }
  if (fit.n < 4) out.push('With fewer than 4 loads the line rests on very few points.');
  if (finite(fit.r2) && fit.r2 < 0.95) out.push(`The fit is weak (R² = ${fit.r2.toFixed(3)}): with a low R², everything extrapolated moves a lot.`);
  return out;
}

// Lee la hoja del Excel propio: busca filas «CARGA» y «VMP» (una debajo de la otra) y empareja las columnas con número en ambas. Devuelve un bloque por cada par encontrado.
export function parseFvGrid(rows) {
  const norm = (c) => String(c ?? '').trim().toUpperCase();
  const blocks = [];
  for (let i = 0; i < rows.length; i++) {
    const ci = (rows[i] ?? []).findIndex((c) => norm(c) === 'CARGA');
    if (ci < 0) continue;
    for (let j = i + 1; j <= Math.min(i + 2, rows.length - 1); j++) {
      const vi = (rows[j] ?? []).findIndex((c) => ['VMP', 'MPV', 'VELOCIDAD'].includes(norm(c)));
      if (vi < 0) continue;
      const points = [];
      for (let c = Math.max(ci, vi) + 1; c < Math.max(rows[i].length, rows[j].length); c++) {
        const load = toNum(rows[i][c]); const velocity = toNum(rows[j][c]);
        if (load !== null && velocity !== null) points.push({ load, velocity });
      }
      if (points.length) blocks.push({ row: i + 1, points });
      break;
    }
  }
  return blocks;
}

const parseRef = (ref) => cleanPoints(ref);
export const referenceFrom = (setting) => { const r = parseRef(setting); return r.length >= 2 ? r : FV_REFERENCE_DEFAULT; };

// ---- Altas, correcciones y bajas (auditoría sin valores) ----
function validate({ date, exercise, points, fdmVelocity }) {
  const d = String(date ?? '').trim();
  if (!isIsoDay(d)) throw new Error('The date is not valid (YYYY-MM-DD).');
  const pts = cleanPoints(points);
  if (pts.length < FV_MIN_POINTS || new Set(pts.map((p) => p.load)).size < FV_MIN_POINTS) throw new Error(`At least ${FV_MIN_POINTS} different loads are needed, each with its velocity (> 0).`);
  if (pts.length > FV_MAX_POINTS) throw new Error(`At most ${FV_MAX_POINTS} loads.`);
  if (pts.length !== new Set(pts.map((p) => p.load)).size) throw new Error('There are repeated loads: use a single velocity per load.');
  if (pts.some((p) => p.load > 1000 || p.velocity > 10)) throw new Error('Values out of range (load up to 1000 kg, velocity up to 10 m/s).');
  const fv = fdmVelocity === undefined || fdmVelocity === null || fdmVelocity === '' ? FDM_VELOCITY_DEFAULT : toNum(fdmVelocity);
  if (fv === null || fv <= 0 || fv > 3) throw new Error('The MVT velocity must be between 0 and 3 m/s.');
  return { date: d, exercise: String(exercise ?? '').trim().slice(0, 80), points: pts, fdmVelocity: fv };
}
// Test de perfil F–V al que pertenece el perfil. Los perfiles guardados antes de 9n no lo tienen (null = sin asignar) y se muestran en todos los tests de perfil F–V hasta que el usuario los asigne.
export const fvTestId = (x) => (Number.isInteger(Number(x)) && Number(x) > 0 ? Number(x) : null);
export async function asignarFvProfile(db, id, testId) {
  const cur = await db.fvProfiles.get(id);
  if (!cur) throw new Error('The profile does not exist.');
  const t = fvTestId(testId);
  if (t === null) throw new Error('Pick a test.');
  await db.fvProfiles.update(id, { testId: t });
  await audit(db, 'perfil-fv-asignado', { id, playerId: cur.playerId, testId: t });
}
export async function addFvProfile(db, input) {
  const player = await db.players.get(input.playerId);
  if (!player) throw new Error('Pick a player.');
  const v = validate(input);
  const id = await db.fvProfiles.add({ playerId: input.playerId, ...v, testId: fvTestId(input.testId), source: input.source ?? 'manual', createdAt: new Date().toISOString(), ...(player.synthetic ? { synthetic: 1 } : {}) });
  await audit(db, 'perfil-fv-alta', { id, playerId: input.playerId, date: v.date, puntos: v.points.length });
  return id;
}
export async function updateFvProfile(db, id, input) {
  const cur = await db.fvProfiles.get(id);
  if (!cur) throw new Error('The profile does not exist.');
  const v = validate(input);
  await db.fvProfiles.update(id, { ...v, ...(input.testId === undefined ? {} : { testId: fvTestId(input.testId) }), correctedAt: new Date().toISOString() });
  await audit(db, 'perfil-fv-corregido', { id, playerId: cur.playerId, date: v.date });
}
export async function deleteFvProfile(db, id) {
  const cur = await db.fvProfiles.get(id);
  if (!cur) throw new Error('The profile does not exist.');
  await db.fvProfiles.delete(id);
  await audit(db, 'perfil-fv-eliminado', { id, playerId: cur.playerId, date: cur.date });
}

// Comparación con La Liga (tu base): un valor por jugador = su perfil válido MÁS RECIENTE del mismo ejercicio (texto sin distinguir mayúsculas), sin sintéticos
// y sin el propio jugador. Vo, Fo ÷ masa y potencia óptima: «más alto es mejor» (percentil con color); la pendiente no tiene dirección (solo percentil estadístico).
// Fo ÷ masa usa la regla de masa de cada jugador en la fecha de su perfil; sin masa, ese jugador no entra en esa métrica.
// 30/11/2026, pedido del usuario: percentil SOLO para estas cuatro. Fuera la pendiente, que además no tenía dirección «mejor/peor» y solo daba un
// percentil estadístico sin color; y es V0 ÷ L0, así que un jugador más fuerte tiene pendiente menor sin ser «más de fuerza».
export const FV_METRICS = [
  // «dec» para que la tabla de percentiles enseñe el mismo número que la ficha de arriba (167,9 y no 168).
  { key: 'rm1', label: '1RM estimated', unit: 'kg', direction: 'higher', dec: 1, get: (f) => f.rm1 },
  { key: 'rel', label: 'Fo ÷ mass', unit: 'kg/kg', direction: 'higher', dec: 2, get: (f) => f.relativeForce },
  { key: 'vo', label: 'Vo', unit: 'm/s', direction: 'higher', dec: 3, get: (f) => f.vo },
  { key: 'pmax', label: 'Optimal power', unit: 'kg·m/s', direction: 'higher', dec: 1, get: (f) => f.pmax },
];
const ex = (e) => String(e ?? '').trim().toLowerCase();
// La MVT es una propiedad del EJERCICIO, no de cada sesión, así que entra como un solo número y se aplica igual a todos los jugadores: si cada perfil
// llevara la suya, el percentil del 1RM compararía peras con manzanas.
export function compareWithLaLiga({ profiles, players, anthropometry, playerId, current, minN = MIN_N_DEFAULT, mvt = MVT_DEFAULT }) {
  const latest = new Map();
  for (const p of profiles) {
    const pl = players[p.playerId];
    if (!pl || pl.synthetic || ex(p.exercise) !== ex(current.exercise)) continue;
    const c = latest.get(p.playerId);
    if (!c || p.date > c.date || (p.date === c.date && p.id > c.id)) latest.set(p.playerId, p);
  }
  const fits = [...latest.values()].map((p) => ({ playerId: p.playerId, fit: fitLoadVelocity(p.points, { fdmVelocity: p.fdmVelocity, mvt, mass: massNearest(anthropometry.filter((a) => a.playerId === p.playerId), p.date)?.kg ?? null }) })).filter((x) => x.fit.ok);
  const mine = fitLoadVelocity(current.points, { fdmVelocity: current.fdmVelocity, mvt, mass: massNearest(anthropometry.filter((a) => a.playerId === playerId), current.date)?.kg ?? null });
  return FV_METRICS.map((m) => {
    const value = m.get(mine);
    const entries = fits.map((x) => ({ playerId: x.playerId, value: m.get(x.fit) })).filter((e) => finite(e.value));
    return { ...m, value: finite(value) ? value : null, ev: finite(value) ? evaluate(entries, { playerId, value, direction: m.direction, minN }) : null };
  });
}
