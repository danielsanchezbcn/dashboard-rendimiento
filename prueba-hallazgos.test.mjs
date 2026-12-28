// prueba-hallazgos.test.mjs — que haya UNA lista de hallazgos y UNA puerta (27/12/2026).
//
// Lo que protege este fichero no es un cálculo: es que no vuelva a haber dos caminos para la misma pregunta. El 27/12/2026 la pestaña Déficits se
// conectó a tres fuentes de hallazgos y la propuesta de intervención a una, así que las dos pantallas daban patrones distintos para el mismo
// jugador. No falló nada, porque nada lo miraba. Esto lo mira.
import { readFileSync } from 'node:fs';
import { hallazgosDe } from './hallazgos.js';
import { patronesDe, resolutoresDe, ladoDebil } from './patrones.js';

let failed = 0;
const check = (nombre, ok, detalle = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${nombre}${ok || !detalle ? '' : ` → ${detalle}`}`); if (!ok) failed++; };

const V = (name) => ({ id: name, name, direction: 'higher' });
const T = (id, name, manifestationId = 1, zoneId = null) => ({ id, name, manifestationId, zoneId });
const knee = T(1, 'Knee Iso-Push', 1, 10);
const ely = T(20, "Passive Ely's Test");
const CAT = { zones: [{ id: 10, name: 'Knee' }], manifestations: [{ id: 1, name: 'Max Isometric Strength' }] };

// ---------- La lista única ----------
{
  const filas = [{ tipo: 'asimetria', test: knee, variable: V('Peak Force'), asimSigno: -12 }];
  const asimNme = [{ test: ely, filas: [{ variable: V("PASSIVE ELY'S TEST"), L: 10, R: 4 }] }];

  const todos = hallazgosDe({ filas, asimNme });
  check('los dos caminos acaban en una sola lista', todos.length === 2, String(todos.length));
  check('y todos los elementos tienen la misma forma: tipo, test y variable',
    todos.every((h) => h.tipo && h.test && h.variable), JSON.stringify(todos.map((h) => Object.keys(h))));

  // El origen se guarda, pero no decide nada todavía. Está para que el día que haga falta distinguirlos no haya que adivinar de dónde venía cada uno.
  check('cada hallazgo recuerda por qué camino entró', todos.map((h) => h.origen).join(',') === 'banda,nme', todos.map((h) => h.origen).join(','));

  // El signo de los NME es R − L, el mismo con el que su propia tabla los pinta. Si aquí se invirtiera, los patrones nombrarían la pierna contraria
  // a la que enseña la tabla de abajo, que es el peor fallo posible en esta pantalla: dos partes de la misma página diciendo piernas distintas.
  check('el signo de un hallazgo NME es R − L, igual que en su tabla', todos[1].asimSigno === -6, String(todos[1].asimSigno));

  // En el Ely's la dominancia va INVERTIDA —menos grados es mejor movilidad— y `ladoDominante` lo aplica solo. Con L = 10 y R = 4 la pierna
  // débil es la IZQUIERDA. Queda escrito aquí para que nadie lo «corrija» al revés mirando solo el número.
  check('con el Ely\u2019s, menos grados es mejor movilidad: la pierna débil sale bien', ladoDebil(todos[1]) === 'L', ladoDebil(todos[1]));

  check('sin datos, una lista vacía y ningún error', hallazgosDe().length === 0 && hallazgosDe({}).length === 0);
  // Una fila NME a la que le falte un lado no se puede convertir en asimetría: entraría con un signo inventado.
  check('una fila NME con un lado sin medir no entra',
    hallazgosDe({ asimNme: [{ test: ely, filas: [{ variable: V('x'), L: 10, R: null }] }] }).length === 0);
}

// ---------- La puerta única ----------
//
// Esta es la comprobación que habría cazado el fallo del 27/12/2026. No mira un número: mira que las dos pantallas que piden patrones entren por la
// misma función. Mientras cada una se los montaba por su cuenta, podían divergir sin que nada chillara, y divergieron.
{
  const fuente = (f) => readFileSync(f, 'utf8');
  // 28/12/2026: el bloque «Findings that repeat» se mudó de Déficits a Asimetrías, así que quien pide patrones ahora es Asimetrías. Lo que se
  // protege no cambia: que haya UNA puerta y que nadie se monte la suya.
  const deficits = fuente('pages-deficits.js'), intervencion = fuente('pages-intervencion.js'), asimetrias = fuente('pages-asimetrias.js');

  check('la pestaña Asimetrías pide los patrones por la puerta única', /patronesDeJugador\(/.test(asimetrias));
  check('la propuesta de intervención también', /patronesDeJugador\(/.test(intervencion));
  check('y ninguna de las dos llama a `patronesDe` por su cuenta',
    !/\bpatronesDe\s*\(/.test(asimetrias) && !/\bpatronesDe\s*\(/.test(intervencion),
    [/\bpatronesDe\s*\(/.test(asimetrias) ? 'asimetrias' : '', /\bpatronesDe\s*\(/.test(intervencion) ? 'intervencion' : ''].filter(Boolean).join(', '));
  check('y Déficits ya no calcula patrones: ese bloque ya no vive ahí',
    !/patronesDeJugador\(/.test(deficits) && !/\bpatronesDe\s*\(/.test(deficits));

  // La concordancia fuerza/perímetro se calcula UNA vez por jugador y se usa dos: el aviso de arriba y la frase bajo la tabla. Si la pantalla se
  // la volviera a montar aparte, podrían decir piernas distintas en la misma página.
  check('Déficits no recalcula la concordancia fuerza/perímetro por su cuenta',
    !/concordanciaSegmento\s*\(/.test(deficits), 'pages-deficits.js vuelve a llamar a concordanciaSegmento');

  // `patronesDe` tiene que tener una sola entrada de hallazgos. Mientras aceptó `filas` y `nme` por separado, una pantalla podía pasar una y otra
  // las dos, que es exactamente como se produjo la divergencia.
  const mod = fuente('patrones.js');
  check('`patronesDe` recibe la lista ya unificada y no las fuentes sueltas',
    /export function patronesDe\(\{\s*hallazgos/.test(mod) && !/export function patronesDe\([^)]*\bnme\b/.test(mod),
    mod.match(/export function patronesDe\([^)]*\)/)?.[0]);
}

// ---------- Las dos pantallas, con los mismos datos, dan lo mismo ----------
{
  const R = resolutoresDe(CAT);
  const filas = [{ tipo: 'asimetria', test: knee, variable: V('Peak Force'), asimSigno: -12 }];
  // Ely's + Jurdan recto femoral, los dos por la vía de criterio propio y hacia la misma pierna: con ellos hay patrón, sin ellos no hay nada.
  const jurdan = T(21, 'Jurdan Test');
  const asimNme = [
    { test: ely, filas: [{ variable: V("PASSIVE ELY'S TEST"), L: 4, R: 10 }] },
    { test: jurdan, filas: [{ variable: V('JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)'), L: 30, R: 20 }] },
  ];
  const unaVez = patronesDe({ hallazgos: hallazgosDe({ filas, asimNme }), ...R });
  const otraVez = patronesDe({ hallazgos: hallazgosDe({ filas, asimNme }), ...R });
  check('la misma entrada da exactamente los mismos patrones, sin azar ni orden variable',
    JSON.stringify(unaVez.map((p) => p.clave)) === JSON.stringify(otraVez.map((p) => p.clave)), JSON.stringify(unaVez.map((p) => p.clave)));

  // Y lo contrario, que es lo que de verdad falló: con los NME fuera, el resultado CAMBIA. Si esta comprobación empezara a pasar con las dos
  // listas iguales, querría decir que los NME han dejado de llegar y los cruces que pidió el usuario estarían muertos sin avisar.
  const sinNme = patronesDe({ hallazgos: hallazgosDe({ filas }), ...R });
  check('quitar los hallazgos de criterio propio cambia el resultado: por eso tenían que llegar',
    JSON.stringify(sinNme.map((p) => p.clave)) !== JSON.stringify(unaVez.map((p) => p.clave)),
    `${JSON.stringify(sinNme.map((p) => p.clave))} vs ${JSON.stringify(unaVez.map((p) => p.clave))}`);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
