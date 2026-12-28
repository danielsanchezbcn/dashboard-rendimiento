// prueba-patrones.test.mjs — que «sistemático» signifique lo mismo siempre (27/12/2026).
//
// Lo que se protege no es el texto: es la DEFINICIÓN. Un patrón que cuente filas en vez de tests, o que junte dos piernas distintas, diría que hay
// un problema donde no lo hay, y esta pantalla existe precisamente para que el usuario se fíe de lo que marca.
import { patronesDe, ladoDebil, resolutoresDe, MIN_TESTS_PATRON, MANIFESTACIONES_SALTO, ZONA_RODILLA, otroLado, consistencia, MARGEN_CONSISTENCIA, ladoPorZona } from './patrones.js';
import { VEREDICTOS, VEREDICTOS_HALLAZGO, esHallazgoVeredicto } from './comparacion-saltos.js';
import { hallazgosDe } from './hallazgos.js';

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
// 27/12/2026: `patronesDe` ya no acepta las fuentes por separado; recibe la lista única que arma `hallazgosDe`. Las pruebas entran por la misma
// puerta que las pantallas, que es el único modo de que protejan lo que de verdad se ejecuta.
const pats = (filas) => patronesDe({ hallazgos: hallazgosDe({ filas }), ...R });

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

// ---------- El patrón de zona YA NO EXISTE (28/12/2026) ----------
//
// Se retiró tras validarlo con los 135 jugadores reales: marcaba al 28 % de la plantilla y, barajando al azar a qué pierna apunta cada hallazgo,
// al 27 %. Acertaba igual que una moneda. Y agrupaba por zona Y LADO, así que 26 de los 38 jugadores señalados recibían la misma zona avisada
// hacia las DOS piernas a la vez. Esta comprobación existe para que no vuelva por descuido: lo que esa información contesta ahora es la pregunta
// práctica del usuario —por qué lado cargar— y vive en `ladoPorZona`, con un estado explícito para cuando no hay lado claro.
{
  const r = pats([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L')]);
  check('dos tests de la misma zona y el mismo lado ya NO producen un patrón', r.every((p) => p.tipo !== 'zona'), JSON.stringify(r.map((p) => p.tipo)));
  check('ninguna regla de patrones emite ya el tipo «zona»',
    !pats([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L'), val(knee1, V('c'), 'R')]).some((p) => p.tipo === 'zona'));
}

{
  // La regla que impide inflar un patrón: «Peak Force» y «Relative Peak Force» del mismo test son el mismo número dividido por el peso.
  check('dos variables del MISMO test no hacen patrón, por correlacionadas',
    pats([val(ank1, V('Peak Force'), 'L'), val(ank1, V('Relative Peak Force'), 'L')]).length === 0);
  // La regla sigue viva donde ahora importa: la lectura de «por qué lado cargar» cuenta TESTS distintos, no filas, para no inflar lo que la
  // sostiene. Tres hallazgos de dos tests son dos tests.
  check('…y la lectura por zona cuenta 2 tests y no 3 cuando dos hallazgos son del mismo test',
    (() => { const r = ladoPorZona({ hallazgos: hallazgosDe({ filas: [val(ank1, V('a'), 'L'), val(ank1, V('b'), 'L'), val(ank2, V('c'), 'L')] }), zonaDeTest: R.zonaDeTest }); return r.length === 1 && r[0].nTests === 2 && r[0].n === 3; })());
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
  // Los tests sin zona (los saltos) no entran en la lectura por zona, y eso es correcto: no son de una zona.
  check('los tests de salto no entran en la lectura por zona, porque no tienen zona',
    ladoPorZona({ hallazgos: [asim(cmj, V('a'), 9), asim(dj, V('b'), 9)], zonaDeTest: R.zonaDeTest }).length === 0);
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
  // La comprobación se hace por POSICIÓN RELATIVA y no por la lista entera, para que añadir o quitar una regla no la rompa sin que nada esté mal.
  const pos = (t) => r.findIndex((p) => p.tipo === t);
  check('el global va primero: si el jugador entero se va a un lado, eso se lee antes que nada',
    pos('global') === 0, JSON.stringify(r.map((p) => p.tipo)));
  check('y el que cruza dominios va detrás del global, no delante',
    pos('rodilla-salto') > pos('global'), JSON.stringify(r.map((p) => p.tipo)));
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

// ---------- La consistencia (27/12/2026) ----------
//
// Esta es la sección que de verdad importa de todo el fichero. El usuario puso el caso con el que se cae cualquier regla ingenua: «si knee es hacia
// derecha y SL CMJ hay 5 hacia derecha y 5 hacia izquierda, el aviso sería engañoso». Un aviso que se dispara con un reparto 5-5 no es un aviso
// optimista: es FALSO, y basta uno para que deje de fiarse de la pantalla entera.
{
  const slcmj = T(8, 'SL CMJ', 3);
  const haciaL = (n) => Array.from({ length: n }, (_, i) => asim(slcmj, V(`L${i}`), 9));   // signo > 0 → dominante R → débil L
  const haciaR = (n) => Array.from({ length: n }, (_, i) => asim(slcmj, V(`R${i}`), -9));
  const c = (nL, nR) => consistencia([...haciaL(nL), ...haciaR(nR)]);

  check('el margen que eligió el usuario es 2: «al menos 2 más a un lado que al otro»', MARGEN_CONSISTENCIA === 2);
  check('5 y 5 NO es consistente: es el caso exacto que puso el usuario', c(5, 5).lado === null, JSON.stringify(c(5, 5)));
  check('3 y 2 tampoco: un solo hallazgo de margen no es un patrón', c(3, 2).lado === null, JSON.stringify(c(3, 2)));
  check('2 y 1 tampoco', c(2, 1).lado === null);
  check('3 y 1 sí, por margen de 2', c(3, 1).lado === 'L', JSON.stringify(c(3, 1)));
  check('4 y 2 sí, aunque haya dos en contra: el margen es lo que manda, no la unanimidad', c(4, 2).lado === 'L');
  check('todos al mismo lado sí, con el margen que sea', c(2, 0).lado === 'L' && c(0, 7).lado === 'R');
  // UNO SOLO ES CONSISTENTE, y es la decisión más discutible del fichero, así que se deja escrita: lo que rompe la consistencia es la
  // CONTRADICCIÓN, no la escasez. Un único hallazgo no se contradice con nada, y el recuento va en el aviso para que se vea sobre qué descansa.
  // Si se exigieran dos del mismo lado, la regla de rodilla + salto no saltaría casi nunca, porque la rodilla aporta una sola asimetría graduada.
  check('uno solo es consistente: lo que rompe la consistencia es la contradicción, no la escasez', c(1, 0).lado === 'L');
  check('ninguno no es consistente hacia ningún lado', c(0, 0).lado === null);
  check('el recuento viaja con el veredicto, que es lo que hace creíble el aviso', c(3, 1).nL === 3 && c(3, 1).nR === 1);
}

// ---------- Rodilla + salto, ahora CON consistencia ----------
{
  const slcmj = T(8, 'SL CMJ', 3);
  const rodillaR = asim(knee1, V('Peak Force'), -12);                                     // débil R
  const saltoR = (n) => Array.from({ length: n }, (_, i) => asim(slcmj, V(`R${i}`), -9));
  const saltoL = (n) => Array.from({ length: n }, (_, i) => asim(slcmj, V(`L${i}`), 9));
  const hay = (filas) => pats(filas).some((p) => p.tipo === 'rodilla-salto');

  check('EL CASO DEL USUARIO: rodilla a la derecha y el salto 5-5 NO avisa', !hay([rodillaR, ...saltoR(5), ...saltoL(5)]));
  check('rodilla a la derecha y el salto 3-1 a la derecha sí avisa', hay([rodillaR, ...saltoR(3), ...saltoL(1)]));
  check('rodilla a la derecha y el salto consistente a la IZQUIERDA no avisa: son piernas distintas', !hay([rodillaR, ...saltoL(3)]));
  const p = pats([rodillaR, ...saltoR(3), ...saltoL(1)]).find((x) => x.tipo === 'rodilla-salto');
  check('el aviso nombra la pierna débil, no la dominante', p?.lado === 'R' && /right leg/.test(p.titulo), `${p?.lado} · ${p?.titulo}`);
  check('y lleva el recuento de los dos lados, para que se vea sobre qué descansa', /3 left, 1 right|1 left, 3 right|\(3 right, 1 left\)/.test(p?.texto ?? '') || /3 .*1 /.test(p?.texto ?? ''),
    p?.texto);
}

// ---------- Las asimetrías del jugador entero ----------
{
  const slcmj = T(8, 'SL CMJ', 3);
  const haciaR = (n, t = slcmj) => Array.from({ length: n }, (_, i) => asim(t, V(`R${i}`), -9));
  const glob = (filas) => pats(filas).find((p) => p.tipo === 'global');
  check('si todas las asimetrías van a la misma pierna, se dice antes que nada', glob(haciaR(3))?.lado === 'R');
  check('y es el primero de la lista: antes de zonas y cruces', pats([...haciaR(3)])[0]?.tipo === 'global');
  check('una sola asimetría no es un patrón global', !glob(haciaR(1)));
  check('repartidas no hay patrón global', !glob([...haciaR(3), asim(slcmj, V('x'), 9), asim(slcmj, V('y'), 9), asim(slcmj, V('z'), 9)]));
  // Las filas de VALOR no entran en el patrón global: un percentil bajo en las dos piernas no es una asimetría, y mezclarlas haría que un jugador
  // flojo pareciera un jugador asimétrico.
  check('las filas de valor no cuentan como asimetría en el patrón global',
    !glob([val(knee1, V('Peak Force'), 'R'), val(knee2, V('Peak Force'), 'R'), val(ank1, V('Peak Force'), 'R')]));
}

// ---------- Los tests de criterio propio (NME), que hasta hoy este módulo no veía ----------
//
// Ely's, Jurdan, dorsiflexión y toe-touch NO pasan por la banda de La Liga: entran en Déficits por su umbral absoluto en centímetros o grados, por
// una vía distinta (`deficitsAsimetriaNme`). Que no llegaran aquí era el agujero de la primera versión: el usuario pedía cruces entre ellos y la
// pantalla no podía verlos.
{
  const ely = T(20, "Passive Ely's Test"), jurdan = T(21, 'Jurdan Test'), dorsi = T(22, 'Weight Bearing Ankle Dorsiflexion');
  const bl = (test, variable, L, R) => ({ test, filas: [{ variable: V(variable), L, R }] });
  const conNme = (nme, filas = []) => patronesDe({ hallazgos: hallazgosDe({ filas, asimNme: nme }), ...R });

  // En el Ely's la dominancia va INVERTIDA (menos grados es mejor movilidad), y `ladoDominante` lo aplica solo. Por eso aquí L=10 / R=4 deja la
  // pierna débil en L: no hay que corregir nada a mano, y escribirlo en un test es la forma de que nadie lo «arregle» al revés.
  const elyDebilL = bl(ely, "PASSIVE ELY'S TEST", 10, 4);
  const rfDebilL = bl(jurdan, 'JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)', 20, 30);
  const rfDebilR = bl(jurdan, 'JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)', 30, 20);
  const tieneEly = (nme) => conNme(nme).some((p) => p.tipo === 'ely-rf');

  check('Ely\u2019s y Jurdan recto femoral hacia la misma pierna avisan', tieneEly([elyDebilL, rfDebilL]),
    JSON.stringify(conNme([elyDebilL, rfDebilL]).map((p) => p.tipo)));
  check('hacia piernas distintas no avisan', !tieneEly([elyDebilL, rfDebilR]));
  check('el Ely\u2019s solo no avisa: hace falta la coincidencia de los dos protocolos', !tieneEly([elyDebilL]));
  check('el aviso nombra la pierna, no el lado dominante', conNme([elyDebilL, rfDebilL]).find((p) => p.tipo === 'ely-rf')?.lado === 'L');

  // Rodilla + dorsiflexión. La rodilla llega por banda y la dorsiflexión por criterio propio: el cruce solo existe si las dos vías se leen juntas.
  const rodillaL = asim(knee1, V('Peak Force'), 12);
  const dorsiDebilL = bl(dorsi, 'WEIGHT BEARING ANKLE DORSIFLEXION', 7, 11);
  const hayDorsi = (nme, filas) => conNme(nme, filas).some((p) => p.tipo === 'rodilla-dorsi');
  check('rodilla y dorsiflexión hacia la misma pierna avisan, cruzando las dos vías de datos', hayDorsi([dorsiDebilL], [rodillaL]));
  check('hacia piernas distintas no', !hayDorsi([bl(dorsi, 'WEIGHT BEARING ANKLE DORSIFLEXION', 11, 7)], [rodillaL]));
  check('la dorsiflexión sola no basta', !hayDorsi([dorsiDebilL], []));

  // Toe-touch + Jurdan isquios, SIN lado. Se comprobó en la base del usuario que el Toe-Touch Test tiene `sides: "single"`, un valor por sesión: no
  // puede ser asimétrico. Por eso él lo resolvió así: «toe touch deficitario + jurdan deficitario independientemente del lado que sea».
  const toe = T(23, 'Toe-Touch Test');
  const toeFila = { test: toe, filas: [{ variable: V('TOE-TOUCH TEST'), L: 5, R: 9 }] };
  const hams = bl(jurdan, 'JURDAN HAMS', 60, 70);
  const hamsOtro = bl(jurdan, 'JURDAN HAMS', 70, 60);
  const hayToe = (nme) => conNme(nme).some((p) => p.tipo === 'toe-hams');
  check('toe-touch y Jurdan isquios avisan juntos', hayToe([toeFila, hams]));
  check('y avisan sea cual sea el lado del Jurdan, porque el toe-touch no tiene lados', hayToe([toeFila, hamsOtro]));
  check('ese aviso no afirma ninguna pierna', conNme([toeFila, hams]).find((p) => p.tipo === 'toe-hams')?.lado === null);
  check('el toe-touch solo no avisa', !hayToe([toeFila]));
  check('el Jurdan isquios solo tampoco', !hayToe([hams]));
}

// ---------- Fuerza y perímetro del mismo segmento ----------
//
// Esta ya la calculaba `iso-perimetros.js` para la tabla de abajo desde el 30/11/2026; aquí solo se eleva a patrón. El test comprueba que se
// REUTILIZA y no se recalcula: si algún día el aviso de arriba dijera una pierna y la frase de la tabla otra, el usuario dejaría de fiarse de las dos.
{
  const conc = (c, clave = 'knee') => patronesDe({ hallazgos: [], concordancias: [{ clave, c }], ...R }).filter((p) => p.tipo === 'perimetro');
  const mayoria = { lado: 'R', n: 2, total: 3, mayoria: true, etiquetas: ['MIDDLE THIGH PERIMETER', '5 CM ABOVE PATELLA PERIMETER'] };
  check('2 de 3 perímetros de muslo del mismo lado que la fuerza avisan', conc(mayoria).length === 1);
  check('el aviso nombra la pierna y el segmento', /thigh perimeter, right leg/.test(conc(mayoria)[0]?.titulo ?? ''), conc(mayoria)[0]?.titulo);
  check('el gemelo se nombra calf, no thigh', /calf/.test(conc({ ...mayoria, n: 1, total: 1 }, 'ankle')[0]?.titulo ?? ''));
  check('sin mayoría no hay aviso', conc({ ...mayoria, n: 1, total: 3, mayoria: false }).length === 0);
  // El texto TIENE que decir que no es una causa. Un perímetro incluye grasa, hueso y edema, y de él no se deduce masa muscular: un aviso que lo
  // insinuara estaría afirmando fisiología que el dato no sostiene.
  check('el texto dice que es coincidencia de lado y NO una causa', /not a cause/.test(conc(mayoria)[0]?.texto ?? ''), conc(mayoria)[0]?.texto);
  check('y explica por qué: grasa, hueso y edema', /fat, bone and swelling/.test(conc(mayoria)[0]?.texto ?? ''));
}

// ---------- El plural inglés, que se vio mal en pantalla ----------
{
  const slcmj = T(8, 'SL CMJ', 3);
  const p = pats([asim(knee1, V('Peak Force'), -12), ...Array.from({ length: 4 }, (_, i) => asim(slcmj, V(`R${i}`), -9))]);
  const textos = p.map((x) => x.texto).join(' ');
  check('nunca se escribe «asymmetrys»', !/asymmetrys/.test(textos), textos.match(/\S*asymmetrys\S*/)?.[0]);
  check('el plural correcto sí aparece', /asymmetries/.test(textos));
  check('y en singular no se pluraliza', /1 knee asymmetry\b/.test(textos), textos);
}

// ---------- «Which side to load first»: la lectura práctica que sustituye al patrón de zona ----------
//
// El usuario dijo para qué la quería: «que un jugador empiece la búlgara por un lado en concreto para acumular menos fatiga o que haga una serie
// más en el lado que consistentemente parece más débil». No es un diagnóstico, así que el listón es otro: equivocarse cuesta una serie.
//
// Lo que se protege aquí es sobre todo el tercer estado. En los 135 jugadores reales, 82 de las 133 combinaciones jugador-zona con hallazgos se
// contradicen. Hasta hoy cada una de esas producía DOS avisos opuestos con aspecto de certeza. Ahora dicen que no hay lado claro.
{
  const lz = (filas) => ladoPorZona({ hallazgos: hallazgosDe({ filas }), zonaDeTest: R.zonaDeTest });

  const claro = lz([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L')]);
  check('dos hallazgos al mismo lado dan un lado claro', claro.length === 1 && claro[0].estado === 'claro' && claro[0].lado === 'L', JSON.stringify(claro));
  check('y el texto dice por qué lado empezar', /Load the left side first/.test(claro[0].texto), claro[0].texto);
  check('con el recuento de los dos lados, para que se vea sobre qué descansa', /2 findings on the left and 0 on the right/.test(claro[0].texto), claro[0].texto);

  const uno = lz([val(ank1, V('a'), 'R')]);
  check('un solo hallazgo orienta, pero se dice que es uno', uno[0].estado === 'unico' && uno[0].lado === 'R' && /One finding/.test(uno[0].texto), JSON.stringify(uno));
  check('y se dice en voz alta que equivocarse no cuesta nada', /costs nothing/.test(uno[0].texto), uno[0].texto);

  // EL ESTADO QUE FALTABA. Dos hallazgos, uno a cada lado: el patrón de zona sacaba «Ankle, left» Y «Ankle, right». Ahora no nombra ninguna pierna.
  const mixto = lz([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'R')]);
  check('con hallazgos a los dos lados NO se nombra ninguna pierna', mixto.length === 1 && mixto[0].estado === 'mixto' && mixto[0].lado === null, JSON.stringify(mixto));
  check('y se dice explícitamente que no hay lado claro', /No clear side/.test(mixto[0].texto), mixto[0].texto);
  check('y que de ahí no sale ninguna indicación de carga', /Nothing here says which side/.test(mixto[0].texto), mixto[0].texto);

  // El margen es el mismo que eligió el usuario para los patrones: no hay dos definiciones de «consistente» conviviendo.
  const tresUno = lz([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L'), val(ank1, V('c'), 'L'), val(ank2, V('d'), 'R')]);
  check('3 contra 1 es lado claro, con el mismo margen que los patrones', tresUno[0].estado === 'claro' && tresUno[0].lado === 'L', JSON.stringify(tresUno));
  const tresDos = lz([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L'), val(ank1, V('c'), 'L'), val(ank2, V('d'), 'R'), val(ank1, V('e'), 'R')]);
  check('3 contra 2 no lo es, igual que en los patrones', tresDos[0].estado === 'mixto', JSON.stringify(tresDos));

  // Orden: primero lo accionable, al final lo que dice que no se sesgue.
  const varias = lz([val(ank1, V('a'), 'L'), val(ank2, V('b'), 'L'), val(knee1, V('c'), 'L'), val(knee2, V('d'), 'R'), val(hip1, V('e'), 'R')]);
  check('las zonas con lado claro van antes que las que no lo tienen',
    varias.findIndex((x) => x.estado === 'mixto') === varias.length - 1, JSON.stringify(varias.map((x) => [x.zona, x.estado])));

  check('una zona sin hallazgos no aparece', lz([]).length === 0);
  check('y la lectura nombra los tests que la sostienen', claro[0].hallazgos.length === 2);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
