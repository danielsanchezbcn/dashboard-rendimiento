// prueba-patrones.test.mjs — que «sistemático» signifique lo mismo siempre (27/12/2026).
//
// Lo que se protege no es el texto: es la DEFINICIÓN. Un patrón que cuente filas en vez de tests, o que junte dos piernas distintas, diría que hay
// un problema donde no lo hay, y esta pantalla existe precisamente para que el usuario se fíe de lo que marca.
import { patronesDe, ladoDebil, resolutoresDe, MIN_TESTS_PATRON, MANIFESTACIONES_SALTO, ZONA_RODILLA, otroLado } from './patrones.js';
import { VEREDICTOS, VEREDICTOS_HALLAZGO, esHallazgoVeredicto } from './comparacion-saltos.js';

let failed = 0;
const check = (nombre, ok, detalle = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${nombre}${ok || !detalle ? '' : ` → ${detalle}`}`); if (!ok) failed += 1; };

const V = (name, extra = {}) => ({ id: name, name, direction: 'higher', ...extra });
const T = (id, name, manifestationId = 1, zoneId = null) => ({ id, name, manifestationId, zoneId });
const val = (test, variable, side) => ({ tipo: 'valor', test, variable, side });
const asim = (test, variable, signo) => ({ tipo: 'asimetria', test, variable, asimSigno: signo });

const CAT = {
  zones: [{ id: 10, name: 'Knee' }, { id: 11, name: 'Ankle' }, { id: 12, name: 'Hip' }],
  manifestations: [{ id: 1, name: 'Max Isometric Strength' }, { id: 2, name: 'Heavy Dynamic Strength' },
    { id: 3, name: 'Fast Dynamic Strength' }, { id: 4, name: 'Reactive Strength' }],
};
const R = resolutoresDe(CAT);
const pats = (filas) => patronesDe({ filas, ...R });

const knee1 = T(1, 'Knee Iso-Push', 1, 10), knee2 = T(2, 'SL Leg Press 45° 8RM', 2, 10);
const ank1 = T(3, 'Ankle Iso-Push', 1, 11), ank2 = T(4, 'Seated calf raise iso-push', 1, 11);
const hip1 = T(5, 'Nordic Hamstring Exercise', 2, 12);
const cmj = T(6, 'CMJ', 3), dj = T(7, 'DL Drop Jump 30 cm', 4);

// ---------- El lado del que habla cada hallazgo ----------
{
  // El dashboard enseña siempre el lado DOMINANTE —el mejor—. El patrón se alinea por el DÉBIL, que es el otro: sin esta vuelta, una asimetría
  // dominante-derecha y un déficit de valor izquierdo, que son la misma pierna floja, no se juntarían nunca.
  check('en una asimetría, el lado del patrón es el DÉBIL, no el dominante', ladoDebil(asim(knee1, V('x'), 12)) === 'L', String(ladoDebil(asim(knee1, V('x'), 12))));
  check('…y al revés', ladoDebil(asim(knee1, V('x'), -12)) === 'R');
  check('en una fila de valor es el lado medido', ladoDebil(val(knee1, V('x'), 'R')) === 'R');
  check('una asimetría sin lado apreciable no entra en ningún patrón', ladoDebil(asim(knee1, V('x'), 0)) === null, String(ladoDebil(asim(knee1, V('x'), 0))));
  check('otroLado es simétrico y no inventa un lado donde no hay', otroLado('L') === 'R' && otroLado('R') === 'L' && otroLado(null) === null);
}

// ---------- Patrón de zona ----------
{
  const r = pats([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L')]);
  check('dos tests distintos de la misma zona y el mismo lado hacen patrón', r.length === 1 && r[0].tipo === 'zona' && r[0].zona === 'Ankle' && r[0].lado === 'L', JSON.stringify(r.map((p) => p.clave)));
  check('el patrón dice cuántos TESTS lo sostienen', r[0].nTests === 2, String(r[0]?.nTests));
  check('y se lleva consigo sus hallazgos, para poder enseñarlos', r[0].hallazgos.length === 2);
}

{
  // La regla que impide inflar un patrón: «Peak Force» y «Relative Peak Force» del mismo test son el mismo número dividido por el peso.
  check('dos variables del MISMO test no hacen patrón, por correlacionadas',
    pats([val(ank1, V('Peak Force'), 'L'), val(ank1, V('Relative Peak Force'), 'L')]).length === 0);
  check('…y si llega un tercer hallazgo de OTRO test, entonces sí, y cuenta 2 tests y no 3',
    (() => { const r = pats([val(ank1, V('a'), 'L'), val(ank1, V('b'), 'L'), val(ank2, V('c'), 'L')]); return r.length === 1 && r[0].nTests === 2; })());
}

{
  check('la misma zona con lados distintos NO es un patrón: son dos cosas, no una',
    pats([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'R')]).length === 0);
  check('dos zonas distintas del mismo lado tampoco se juntan entre sí',
    pats([val(ank1, V('a'), 'L'), val(hip1, V('b'), 'L')]).length === 0);
  check('un solo hallazgo nunca es un patrón', pats([val(ank1, V('a'), 'L')]).length === 0);
  check('el mínimo es el declarado y no un número suelto en el código', MIN_TESTS_PATRON === 2);
}

{
  // Los tests sin zona (los saltos) no pueden formar el patrón de zona, y eso es correcto: no son de una zona.
  check('dos tests de salto no hacen patrón de ZONA, porque no tienen zona', pats([asim(cmj, V('a'), 9), asim(dj, V('b'), 9)]).every((p) => p.tipo !== 'zona'));
}

// ---------- Patrón rodilla + salto ----------
{
  const r = pats([asim(knee1, V('a'), 12), asim(cmj, V('b'), 9)]);
  check('una asimetría de rodilla y otra de salto hacia la misma pierna hacen el patrón cruzado',
    r.some((p) => p.tipo === 'rodilla-salto' && p.lado === 'L'), JSON.stringify(r.map((p) => p.clave)));
  check('si apuntan a piernas distintas, no', !pats([asim(knee1, V('a'), 12), asim(cmj, V('b'), -9)]).some((p) => p.tipo === 'rodilla-salto'));
  check('hace falta UNA DE CADA: solo rodilla no basta', !pats([asim(knee1, V('a'), 12), asim(knee2, V('b'), 12)]).some((p) => p.tipo === 'rodilla-salto'));
  check('…y solo salto tampoco', !pats([asim(cmj, V('a'), 9), asim(dj, V('b'), 9)]).some((p) => p.tipo === 'rodilla-salto'));
  check('Reactive Strength cuenta como salto igual que Fast Dynamic',
    pats([asim(knee1, V('a'), 12), asim(dj, V('b'), 9)]).some((p) => p.tipo === 'rodilla-salto'));
  check('las dos manifestaciones de salto son las del catálogo, no una lista escrita aquí',
    MANIFESTACIONES_SALTO.length === 2 && MANIFESTACIONES_SALTO.includes('Fast Dynamic Strength') && MANIFESTACIONES_SALTO.includes('Reactive Strength'));
  check('la zona del patrón cruzado es Knee', ZONA_RODILLA === 'Knee');
}

{
  // Solo ASIMETRÍAS: lo que se busca es que la misma pierna salga floja en fuerza de rodilla y en salto, no un percentil bajo bilateral.
  check('un déficit de VALOR de rodilla no forma el patrón cruzado con una asimetría de salto',
    !pats([val(knee1, V('a'), 'L'), asim(cmj, V('b'), 9)]).some((p) => p.tipo === 'rodilla-salto'));
}

// ---------- Orden ----------
{
  const r = pats([asim(knee1, V('a'), 12), asim(cmj, V('b'), 9), val(ank1, V('c'), 'L'), val(ank2, V('d'), 'L')]);
  check('el patrón que cruza dominios va antes que el de zona: es el que más cuesta explicar por azar',
    r[0]?.tipo === 'rodilla-salto' && r.some((p) => p.tipo === 'zona'), JSON.stringify(r.map((p) => p.tipo)));
}

// ---------- Sin datos ----------
{
  check('sin filas no hay patrones y no revienta', patronesDe({}).length === 0 && pats([]).length === 0);
  check('un test sin zona ni manifestación no rompe nada', pats([val(T(99, 'Suelto'), V('a'), 'L')]).length === 0);
  check('los resolutores devuelven null para lo que el catálogo no conoce',
    R.zonaDeTest({ zoneId: 999 }) === null && R.manifestacionDeTest({ manifestationId: 999 }) === null && R.zonaDeTest(null) === null);
}

// ---------- Los veredictos del cruce bilateral/unilateral ----------
{
  // Lo que se protege: QUÉ veredictos salen de su cuadro. Si alguien añade un veredicto nuevo y se olvida de decidir si es un hallazgo, esta lista
  // y la de `VEREDICTOS` dejan de cuadrar y la comprobación lo dice.
  check('los veredictos de hallazgo son los cinco que el usuario eligió: tres amarillos y dos rojos',
    VEREDICTOS_HALLAZGO.length === 5 && ['dominancia', 'compensacion', 'solo-unilateral', 'capacidad', 'consistente'].every((c) => esHallazgoVeredicto(c)),
    VEREDICTOS_HALLAZGO.join(','));
  check('el verde NO es un hallazgo: dice justamente que no hay nada que mirar', !esHallazgoVeredicto('ninguna'));
  check('«sin SL CMJ» tampoco: es una ausencia de prueba, no un hallazgo', !esHallazgoVeredicto('sin-sl'));
  check('el naranja queda fuera por decisión del usuario, no por olvido', !esHallazgoVeredicto('discrepante'));
  // Cada clave de la lista tiene que existir en VEREDICTOS: una errata aquí dejaría el hallazgo mudo sin que nada fallara.
  const claves = new Set(VEREDICTOS.map((v) => v.clave));
  check('cada veredicto de hallazgo existe en la tabla de veredictos', VEREDICTOS_HALLAZGO.every((c) => claves.has(c)),
    VEREDICTOS_HALLAZGO.filter((c) => !claves.has(c)).join(','));
  check('ninguno de los de hallazgo es verde', VEREDICTOS.filter((v) => VEREDICTOS_HALLAZGO.includes(v.clave)).every((v) => v.banda !== 'verde'));
  check('y todos los de hallazgo tienen banda, para poder pintarlos', VEREDICTOS.filter((v) => VEREDICTOS_HALLAZGO.includes(v.clave)).every((v) => !!v.banda));
  // 27/12/2026: había un veredicto en castellano dentro de una interfaz en inglés y la guardia de idioma no podía cazarlo.
  check('ningún veredicto lleva el título en castellano', !VEREDICTOS.some((v) => /^(Discrepante|Dominancia|Consistente|Compensación)$/i.test(String(v.titulo ?? ''))),
    VEREDICTOS.map((v) => v.titulo).join(' | '));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
