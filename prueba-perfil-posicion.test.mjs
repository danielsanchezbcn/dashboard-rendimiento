// Perfil por posición (17/12/2026). Lo que se protege aquí es que el módulo AGRUPA y no recalcula: el valor que sale para un jugador en una
// cualidad tiene que ser exactamente la puntuación que el COMPOSITE le dio, y el de una variable, exactamente el percentil de La Liga de `scores`.
// Y las dos reglas de honestidad: cada fila cuenta su propia n, y un grupo por debajo del mínimo se marca en lugar de dibujarse.
import { perfilPorPosicion, contraSuPosicion, etiquetaDescriptor, MIN_JUGADORES_DEFAULT } from './perfil-posicion.js';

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

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
