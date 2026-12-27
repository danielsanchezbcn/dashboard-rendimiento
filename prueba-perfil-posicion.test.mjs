// Perfil por posición (17/12/2026). Lo que se protege aquí es que el módulo AGRUPA y no recalcula: el valor que sale para un jugador en una
// cualidad tiene que ser exactamente la puntuación que el COMPOSITE le dio, y el de una variable, exactamente el percentil de La Liga de `scores`.
// Y las dos reglas de honestidad: cada fila cuenta su propia n, y un grupo por debajo del mínimo se marca en lugar de dibujarse.
import { perfilPorPosicion, contraSuPosicion, etiquetaDescriptor, MIN_JUGADORES_DEFAULT,
  kOrden, intervaloMediana, nMinimoIntervalo, distintoDe, radarPorPosicion, NIVEL_DEFECTO } from './perfil-posicion.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

const desc = (test, variable, extra = {}) => ({ test, variable, ...extra });
// Una cualidad de dos variables, como Reactivity (RSI MOD 0,8 + COM STIFFNESS 0,2).
const cualidad = (score, a, b) => ({
  id: 'reactivity', nombre: 'Energy Storage / Reactivity', estado: score === null ? 'sin-datos' : 'ok', score,
  scores: [
    { desc: desc('CMJ', 'RSI MOD'), peso: 0.8, med: a === null ? null : { pct: a } },
    { desc: desc('CMJ', 'COM STIFFNESS'), peso: 0.2, med: b === null ? null : { pct: b } },
  ],
});

const jugador = (id, pos, score, a = null, b = null) => ({ playerId: id, alias: 'J' + id, name: 'Jugador ' + id, positionId: pos, cualidades: [cualidad(score, a, b)] });
const POS = [{ id: 1, nombre: 'Central' }, { id: 2, nombre: 'Extremo' }];

{
  const filas = [
    jugador(1, 1, 40, 38, 50), jugador(2, 1, 60, 62, 55), jugador(3, 1, 50, 50, 50), jugador(4, 1, 70, 72, 60),
    jugador(5, 2, 20, 18, 30), jugador(6, 2, 30, 28, 40), jugador(7, 2, 25, 24, 35), jugador(8, 2, 35, 36, 30),
  ];
  const p = perfilPorPosicion({ filas, posiciones: POS });
  const q = p.cualidades[0];
  check('hay una fila por cualidad con su nombre', p.cualidades.length === 1 && q.nombre === 'Energy Storage / Reactivity', q.nombre);
  check('los grupos salen en el orden de las posiciones dadas', q.grupos.map((g) => g.nombre).join('|') === 'Central|Extremo', q.grupos.map((g) => g.nombre).join('|'));
  const central = q.grupos.find((g) => g.nombre === 'Central');
  check('el grupo lleva un punto por jugador', central.n === 4 && central.puntos.length === 4, String(central.n));
  check('los valores son las puntuaciones del COMPOSITE, sin recalcular', central.puntos.map((x) => x.valor).join(',') === '40,50,60,70', central.puntos.map((x) => x.valor).join(','));
  check('la mediana del grupo es la de sus puntos', central.mediana === 55, String(central.mediana));
  check('con 4 jugadores el grupo se considera suficiente', central.suficiente === true && MIN_JUGADORES_DEFAULT === 4);
  check('las variables de la cualidad conservan su peso del COMPOSITE',
    q.variables.map((v) => `${v.etiqueta}=${v.peso}`).join('|') === 'cmj · rsi mod=0.8|cmj · com stiffness=0.2', q.variables.map((v) => `${v.etiqueta}=${v.peso}`).join('|'));
  const rsiCentral = q.variables[0].grupos.find((g) => g.nombre === 'Central');
  check('el valor de una variable es su percentil de La Liga, el mismo de `scores`', rsiCentral.puntos.map((x) => x.valor).join(',') === '38,50,62,72', rsiCentral.puntos.map((x) => x.valor).join(','));
}

{
  // Cada fila cuenta su propia n: los cuatro centrales puntúan la cualidad, pero solo dos tienen COM STIFFNESS.
  const filas = [
    jugador(1, 1, 40, 38, 50), jugador(2, 1, 60, 62, 55), jugador(3, 1, 50, 50, null), jugador(4, 1, 70, 72, null),
  ];
  const q = perfilPorPosicion({ filas, posiciones: POS }).cualidades[0];
  const cual = q.grupos.find((g) => g.nombre === 'Central');
  const stiff = q.variables[1].grupos.find((g) => g.nombre === 'Central');
  check('la cualidad cuenta 4 y la variable incompleta cuenta 2', cual.n === 4 && stiff.n === 2, `${cual.n} / ${stiff.n}`);
  check('y la variable incompleta queda marcada como insuficiente', cual.suficiente === true && stiff.suficiente === false);
}

{
  // Un jugador sin puntuación en la cualidad no entra en el grupo, y una posición corta se separa en `cortas`.
  const filas = [jugador(1, 1, 40, 38, 50), jugador(2, 1, null, null, null), jugador(3, 2, 30, 28, 40), { playerId: 9, alias: 'J9', name: 'J9', positionId: null, cualidades: [cualidad(55, 55, 55)] }];
  const p = perfilPorPosicion({ filas, posiciones: POS });
  const q = p.cualidades[0];
  check('un jugador sin puntuación no entra en el grupo', q.grupos.find((g) => g.nombre === 'Central').n === 1, String(q.grupos.find((g) => g.nombre === 'Central').n));
  check('las posiciones por debajo del mínimo se separan en «cortas»', p.posiciones.length === 0 && p.cortas.length === 2, JSON.stringify({ ok: p.posiciones.length, cortas: p.cortas.length }));
  check('los jugadores sin posición van a su propio grupo y se cuentan aparte',
    !!q.grupos.find((g) => g.nombre === 'No position') && p.sinPosicion === 1, JSON.stringify({ sin: p.sinPosicion }));
}

{
  const filas = [jugador(1, 1, 40, 38, 50), jugador(2, 1, 60, 62, 55), jugador(3, 1, 50, 50, 50), jugador(4, 1, 70, 72, 60)];
  const q = perfilPorPosicion({ filas, posiciones: POS }).cualidades[0];
  const c = contraSuPosicion(q, 4);
  check('«frente a su posición» mide la distancia a la mediana de los suyos', c.valor === 70 && c.mediana === 55 && c.dif === 15, JSON.stringify(c && { v: c.valor, m: c.mediana, d: c.dif }));
  check('y dice si su grupo llega al mínimo', c.suficiente === true);
  check('un jugador que no está en ninguna fila devuelve vacío', contraSuPosicion(q, 99) === null);
}

check('la etiqueta de una variable relativizada lleva su /BM (en minúscula, como todo nombre de variable)', etiquetaDescriptor({ test: 'CMJ', variable: 'CON IMPULSE', rel: true }).toLowerCase().includes('/bm'),
  etiquetaDescriptor({ test: 'CMJ', variable: 'CON IMPULSE', rel: true }));
check('la etiqueta de la variable del Drop Jump no inventa una altura', etiquetaDescriptor({ variable: 'RSI (FLIGHT TIME / CONTACT TIME)', orz: true }).startsWith('Drop Jump · '),
  etiquetaDescriptor({ variable: 'RSI (FLIGHT TIME / CONTACT TIME)', orz: true }));

// ---------- Intervalo de la mediana por estadísticos de orden (27/12/2026) ----------
{
  // La cobertura de [x(k), x(n+1-k)] es 1 - 2·P(X < k) con X ~ Binomial(n, ½). Se comprueba contra la binomial calculada aquí a mano, sin
  // reutilizar la implementación: si las dos coinciden es que el cálculo es el que dice ser, y no solo que es consistente consigo mismo.
  const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
  const cob = (n, k) => { let s = 0; for (let i = 0; i < k; i++) s += C(n, i); return 1 - (2 * s) / 2 ** n; };
  let bien = true, detalle = '';
  for (let n = 6; n <= 60; n++) {
    const o = kOrden(n, 0.95);
    if (!o) { bien = false; detalle = `n=${n} sin k`; break; }
    // la k devuelta alcanza el nivel, y la siguiente (más estrecha) ya no: es la más estrecha válida
    if (!(Math.abs(cob(n, o.k) - o.cobertura) < 1e-9 && o.cobertura >= 0.95 && (o.k + 1 > n >> 1 || cob(n, o.k + 1) < 0.95))) {
      bien = false; detalle = `n=${n} k=${o.k} cob=${o.cobertura}`; break;
    }
  }
  check('la k del intervalo es la más estrecha que alcanza el nivel, contrastada contra la binomial', bien, detalle);
  check('la cobertura real nunca baja del nivel pedido', [6, 9, 15, 22, 27, 40].every((n) => kOrden(n, 0.95).cobertura >= 0.95));
  check('con n grande no se desborda ningún número combinatorio', Number.isFinite(kOrden(400, 0.95)?.cobertura) && kOrden(400, 0.95).k > 0,
    JSON.stringify(kOrden(400, 0.95)));
}

{
  check('por debajo de 6 jugadores NO existe intervalo al 95 %', kOrden(5, 0.95) === null && kOrden(4, 0.95) === null);
  check('al 90 % el mínimo baja a 5, no a 4', kOrden(5, 0.9) !== null && kOrden(4, 0.9) === null);
  check('nMinimoIntervalo dice ese mismo mínimo', nMinimoIntervalo(0.95) === 6 && nMinimoIntervalo(0.9) === 5,
    `${nMinimoIntervalo(0.95)} / ${nMinimoIntervalo(0.9)}`);
  check('el nivel por defecto es el 95 %, el mismo que el margen de repetición', NIVEL_DEFECTO === 0.95);
}

{
  const v = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  const ic = intervaloMediana(v, 0.95);
  check('el intervalo son dos valores observados, no una interpolación', v.includes(ic.lo) && v.includes(ic.hi), JSON.stringify(ic));
  check('con n = 9 el intervalo es x(2)–x(8)', ic.lo === 20 && ic.hi === 80 && ic.k === 2, JSON.stringify(ic));
  check('el orden de entrada no importa', JSON.stringify(intervaloMediana([...v].reverse(), 0.95)) === JSON.stringify(ic));
  check('los no-números se descartan y no cuentan en la n', intervaloMediana([...v, null, NaN, undefined], 0.95).n === 9);
  const corto = intervaloMediana([10, 20, 30, 40], 0.95);
  check('sin intervalo se devuelve lo/hi a null y la n que haría falta', corto.lo === null && corto.hi === null && corto.minimoN === 6, JSON.stringify(corto));
}

{
  // La distinción que da sentido a toda la vista: «no se sabe» (null) NO es «no se distingue» (false).
  const alto = intervaloMediana([70, 72, 75, 78, 80, 82, 85, 88, 90], 0.95);
  check('un grupo cuyo intervalo deja fuera la referencia se marca como distinto', distintoDe(alto, 50) === true, JSON.stringify(alto));
  check('si el intervalo contiene la referencia, NO se distingue', distintoDe(alto, 75) === false);
  check('sin intervalo la respuesta es null, nunca false', distintoDe(intervaloMediana([1, 2, 3, 4], 0.95), 50) === null);
  check('una referencia que no es número también da null', distintoDe(alto, null) === null);
}

// ---------- El giro de los datos para el radar ----------
{
  const filas = [];
  const q = (id, nombre, score) => ({ id, nombre, estado: 'ok', score, scores: [] });
  const add = (pid, pos, a, b) => filas.push({ playerId: pid, alias: 'a' + pid, name: 'n' + pid, positionId: pos, cualidades: [q('q1', 'Isometric', a), q('q2', 'Propulsive', b)] });
  // Extremo: 9 jugadores claramente bajos en q1. Central: 4 jugadores, por debajo del mínimo para tener intervalo.
  [10, 12, 14, 16, 18, 20, 22, 24, 26].forEach((v, i) => add(i, 2, v, 50));
  [60, 62, 64, 66].forEach((v, i) => add(100 + i, 1, v, 50));
  const p = perfilPorPosicion({ filas, posiciones: POS, minJugadores: 4, nivel: 0.95 });
  const r = radarPorPosicion(p);
  check('el radar tiene un eje por cualidad y una posición por grupo', r.ejes.length === 2 && r.posiciones.length === 2,
    JSON.stringify({ e: r.ejes.length, p: r.posiciones.length }));
  check('el orden de las posiciones es el de las tiras, no otro', r.posiciones.map((x) => x.nombre).join() === p.cualidades[0].grupos.map((g) => g.nombre).join());
  const ext = r.posiciones.find((x) => x.nombre === 'Extremo'), cen = r.posiciones.find((x) => x.nombre === 'Central');
  check('la mediana del radar es la MISMA que la de la tira, no una recalculada',
    ext.ejes[0].mediana === p.cualidades[0].grupos.find((g) => g.nombre === 'Extremo').mediana, String(ext.ejes[0].mediana));
  check('el grupo de 9 lleva intervalo y el de 4 no', Number.isFinite(ext.ejes[0].ic.lo) && cen.ejes[0].ic.lo === null);
  check('el grupo sin intervalo cuenta como «no se sabe», no como «no se distingue»', cen.sinIc === 2 && cen.distintos === 0,
    JSON.stringify({ sin: cen.sinIc, dist: cen.distintos }));
  check('la n del radar se da como recorrido, porque cada fila cuenta la suya', ext.nMin === 9 && ext.nMax === 9);
  check('«No position» no entra en el radar', !r.posiciones.some((x) => x.nombre === 'No position'));
  check('un perfil vacío no revienta el radar', radarPorPosicion({ cualidades: [] }).posiciones.length === 0 && radarPorPosicion(null).ejes.length === 0);
}

{
  // La referencia es la mediana de la PLANTILLA en esa fila, no el 50 de la escala: una plantilla entera por encima de 50 no debe salir «normal».
  const filas = [];
  const q = (score) => ({ id: 'q1', nombre: 'Isometric', estado: 'ok', score, scores: [] });
  [80, 82, 84, 86, 88, 90].forEach((v, i) => filas.push({ playerId: i, alias: 'a', name: 'n', positionId: 1, cualidades: [q(v)] }));
  const p = perfilPorPosicion({ filas, posiciones: [{ id: 1, nombre: 'Central' }], minJugadores: 4, nivel: 0.95 });
  check('la referencia es la mediana de la plantilla, no 50', p.cualidades[0].referencia === 85, String(p.cualidades[0].referencia));
  check('y por tanto un grupo que ES la plantilla entera no se distingue de sí mismo', p.cualidades[0].grupos[0].distinto === false);
  check('el perfil publica el nivel y el mínimo que la vista necesita escribir', p.nivel === 0.95 && p.minimoIc === 6, JSON.stringify({ n: p.nivel, m: p.minimoIc }));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
