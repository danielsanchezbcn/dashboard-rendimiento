// Pmax del perfil carga-velocidad como variable que PUNTÚA en Propulsive (19/12/2026, especificación del usuario).
// No es una variable guardada: la referencia de plantilla se construye ajustando el perfil más reciente de cada jugador, así que lo que hay que
// proteger es (a) que coja el perfil correcto de cada uno, (b) que relativice a la masa —si no, sería un ranking de peso corporal— y
// (c) que un jugador sin perfil no rompa nada: su 10 % se reparte entre las demás, en proporción, que es la regla del usuario.
import { pmaxRelativoPorJugador } from './fuerzavelocidad.js';
import { CUALIDADES, puntuarCualidad, claveDesc, UMBRALES_DEFAULT, T, V } from './composite.js';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };
const prop = CUALIDADES.find((c) => c.id === 'propulsive');

const perfiles = [
  { id: 1, playerId: 1, testId: 7, date: '2026-01-10', points: [], fdmVelocity: 0.33 },
  { id: 2, playerId: 1, testId: 7, date: '2026-05-10', points: [], fdmVelocity: 0.33 },   // el más reciente del jugador 1
  { id: 3, playerId: 2, testId: 7, date: '2026-03-01', points: [], fdmVelocity: 0.33 },
  { id: 4, playerId: 3, testId: 9, date: '2026-03-01', points: [], fdmVelocity: 0.33 },   // otro test: no cuenta
  { id: 5, playerId: 4, testId: 7, date: '2026-03-01', points: [], fdmVelocity: 0.33 },   // sin masa
  { id: 6, playerId: 5, testId: 7, date: '2026-03-01', points: [], fdmVelocity: 0.33 },   // ajuste inválido
];
const MASA = { 1: 80, 2: 60, 3: 75, 5: 70 };
const masaDe = (pid) => MASA[pid] ?? null;
const fitear = (pf, kg) => (pf.playerId === 5 ? { ok: false } : { ok: true, pmaxW: 1000 + pf.id * 100 });

{
  const e = pmaxRelativoPorJugador({ fvProfiles: perfiles, testId: 7, masaDe, fitear });
  check('una entrada por jugador con perfil utilizable', e.length === 2, JSON.stringify(e.map((x) => x.playerId)));
  check('de cada jugador se coge su perfil MÁS RECIENTE', e.find((x) => x.playerId === 1).date === '2026-05-10', e.find((x) => x.playerId === 1).date);
  check('el valor va RELATIVO a la masa, no en vatios absolutos',
    Math.abs(e.find((x) => x.playerId === 1).value - 1200 / 80) < 1e-9 && Math.abs(e.find((x) => x.playerId === 2).value - 1300 / 60) < 1e-9,
    e.map((x) => x.value.toFixed(2)).join(' / '));
  check('el jugador más ligero puede salir por delante: es el sentido de relativizar',
    e.find((x) => x.playerId === 2).value > e.find((x) => x.playerId === 1).value);
  check('un perfil de otro test no entra', !e.some((x) => x.playerId === 3));
  check('sin masa corporal no entra', !e.some((x) => x.playerId === 4));
  check('con un ajuste inválido no entra', !e.some((x) => x.playerId === 5));
  check('sin perfiles, la referencia queda vacía y no revienta', pmaxRelativoPorJugador({ fvProfiles: [], testId: 7, masaDe, fitear }).length === 0);
  check('sin filtro de test entran todos los perfiles', pmaxRelativoPorJugador({ fvProfiles: perfiles, testId: null, masaDe, fitear }).length === 3);
}

{
  // El descriptor vive en Propulsive con un 10 %, y es el ÚNICO «tipo» del bloque que lleva percentil.
  const d = prop.scores.find((x) => x.tipo === 'fvpmax');
  check('Propulsive incluye el Pmax del F-V con un 10 %', !!d && d.peso === 0.1, JSON.stringify(d));
  check('su clave no choca con ninguna variable', claveDesc(d) === '@fvpmax', claveDesc(d));
  check('no es crítico: sin él la cualidad sigue puntuando', !d.critico);
}

{
  // Regla del usuario: el hueco se reparte en PROPORCIÓN al peso inicial, no a partes iguales.
  const tabla = {
    [claveDesc({ test: T.cmj, variable: V.jh })]: 80,
    [claveDesc({ test: T.cmj, variable: V.conImp, rel: true })]: 50,
    [claveDesc({ test: T.cmj, variable: V.cpp })]: 70,
    [claveDesc({ test: T.sj, variable: V.sjJh })]: 90,
    [claveDesc({ test: T.slcmj, variable: V.jh })]: 70,
    '@fvpmax': 85,
  };
  const med = (t) => (d) => { const p = t[claveDesc(d)]; return Number.isFinite(p) ? { pct: p } : null; };
  const con = puntuarCualidad(prop, med(tabla), UMBRALES_DEFAULT, {});
  const sin = { ...tabla }; delete sin['@fvpmax'];
  const sinPmax = puntuarCualidad(prop, med(sin), UMBRALES_DEFAULT, {});
  check('con Pmax, Propulsive usa las seis', con.usadas === 6 && con.total === 6, `${con.usadas}/${con.total}`);
  check('sin Pmax sigue puntuando con cinco', sinPmax.estado === 'ok' && sinPmax.usadas === 5, `${sinPmax.estado} ${sinPmax.usadas}`);
  const esperado = Math.round((0.5 * 80 + 0.05 * 50 + 0.15 * 70 + 0.1 * 90 + 0.1 * 70) / 0.9);
  check('y reparte su 10 % en proporción al peso de cada una', sinPmax.score === esperado, `${sinPmax.score} vs ${esperado}`);
  const iguales = Math.round((80 + 50 + 70 + 90 + 70) / 5);
  check('…y NO a partes iguales', sinPmax.score !== iguales, `${sinPmax.score} vs ${iguales}`);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
