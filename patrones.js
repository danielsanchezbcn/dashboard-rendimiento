// patrones.js — cuándo varios hallazgos sueltos son UN problema (27/12/2026).
//
// Petición del usuario: «que se identifiquen déficits que se repitan de forma sistemática y por tanto pasen a merecer mucha más atención que un
// déficit en concreto por separado». Hasta ahora Déficits listaba hallazgos; esta es la primera pieza que los LEE JUNTOS.
//
// Las zonas NO se inventan aquí: son las cuatro que ya existen en el catálogo del usuario (Groin, Hip, Knee, Ankle) y NO son regiones anatómicas,
// son funcionales. Él lo dijo con estas palabras: «hip engloba isquiotibial y knee cuadriceps dominant». Por eso el Nordic está en Hip pese a ser
// un ejercicio de rodilla, y la sentadilla está en Knee. Escribir aquí otra agrupación habría creado una quinta forma de dividir lo mismo.
//
// Los tests de salto NO TIENEN ZONA, y eso tampoco es un olvido del catálogo: un CMJ no es de una zona. Se agrupan por MANIFESTACIÓN, que es lo que
// sí tienen: Fast Dynamic Strength (CMJ, SL CMJ, Squat Jump) y Reactive Strength (Hop Test, Drop Jump).
import { ladoDominante } from './dominancia.js';
import { MANIFESTACIONES_SALTO } from './catalogo.js';

export const MIN_TESTS_PATRON = 2;
export { MANIFESTACIONES_SALTO };
export const ZONA_RODILLA = 'Knee';

export const otroLado = (sd) => (sd === 'L' ? 'R' : sd === 'R' ? 'L' : null);
export const nombreLado = (sd) => (sd === 'L' ? 'left' : sd === 'R' ? 'right' : null);

// ---------- CONSISTENCIA (27/12/2026) ----------
//
// Es el punto fino de toda esta pantalla, y lo señaló el usuario antes de que se construyera: «si knee es hacia derecha y SL CMJ hay 5 hacia
// derecha y 5 hacia izquierda, el aviso sería engañoso. Quiero que me avise si la asimetría es consistente».
//
// LA REGLA, elegida por él entre tres: un grupo es consistente hacia un lado cuando **todos** sus hallazgos apuntan ahí, o cuando hay **al menos
// dos más** de un lado que del otro. Así 1-0 avisa, 3-1 avisa, 4-2 avisa; 2-1 no, 3-2 no y 5-5 no.
//
// El caso de un solo hallazgo merece una línea aparte porque es el que más se discute: UNO SOLO ES CONSISTENTE. Lo que rompe la consistencia es la
// CONTRADICCIÓN, no la escasez. Un único hallazgo no se contradice con nada; que descanse sobre poca evidencia ya lo dice el recuento, que va
// escrito en el aviso. Exigir dos del mismo lado apagaría la regla de rodilla + salto casi siempre, porque la rodilla suele aportar una sola
// asimetría graduada.
export const MARGEN_CONSISTENCIA = 2;

/** El lado hacia el que apunta un grupo de hallazgos, o `null` si se contradicen. Devuelve también el recuento, que es lo que hace creíble el aviso. */
export function consistencia(hallazgos) {
  const lados = (hallazgos ?? []).map((f) => ladoDebil(f)).filter((x) => x === 'L' || x === 'R');
  const nL = lados.filter((x) => x === 'L').length, nR = lados.filter((x) => x === 'R').length;
  if (!nL && !nR) return { lado: null, nL, nR };
  const limpio = nL === 0 || nR === 0;              // todos al mismo lado
  const margen = Math.abs(nL - nR) >= MARGEN_CONSISTENCIA;
  return { lado: limpio || margen ? (nL > nR ? 'L' : 'R') : null, nL, nR };
}

/**
 * El lado DÉBIL del hallazgo, que es el que se alinea entre hallazgos distintos.
 *
 * En una fila de valor es el lado medido: ese percentil bajo es de esa pierna.
 * En una asimetría hay que darle la vuelta: el dashboard enseña siempre el lado DOMINANTE —el mejor—, así que el débil es el otro. `ladoDominante`
 * ya aplica la corrección de las variables con dominancia invertida, donde «más» es peor, así que de aquí sale siempre la pierna peor, sin casos
 * especiales. Sin esa vuelta, una asimetría dominante-derecha y un déficit de valor izquierdo —que son LA MISMA pierna floja— no se juntarían nunca.
 */
export function ladoDebil(f) {
  if (!f) return null;
  if (f.tipo === 'asimetria') return otroLado(ladoDominante(f.variable, f.asimSigno));
  return f.side === 'L' || f.side === 'R' ? f.side : null;
}

/**
 * Se cuentan TESTS DISTINTOS, no filas. Dos variables del mismo test —«Peak Force» y «Relative Peak Force»— son el mismo número dividido por el
 * peso: contarlas como dos hallazgos independientes inflaría cualquier patrón y haría que un solo test pareciera un problema sistemático.
 */
const testsDistintos = (hs) => new Set(hs.map((h) => h.test?.id ?? h.test?.name)).size;
const ordena = (hs) => [...hs].sort((a, b) => String(a.test?.name ?? '').localeCompare(String(b.test?.name ?? '')));
// Plural inglés con la única irregularidad que aparece aquí: «asymmetry» → «asymmetries». Sin esto salía «4 jump asymmetrys», que en una pantalla
// que presume de cuidar el lenguaje canta más que el dato.
const plural = (n, nombre) => `${n} ${n === 1 ? nombre : /[^aeiou]y$/i.test(nombre) ? `${nombre.slice(0, -1)}ies` : `${nombre}s`}`;
const recuento = (c) => (c.nL && c.nR ? ` (${c.nL} left, ${c.nR} right)` : '');

// Los tests de criterio propio que las reglas nuevas necesitan nombrar. Se reconocen por expresión regular sobre el nombre, igual que ya hace
// `nme-asimetrias.js`, porque el usuario puede renombrarlos y no tienen clave estable en el catálogo.
const RE = {
  ely: /passive\s*ely/i,
  jurdanRF: /jurdan\s*rectus\s*femoris/i,
  jurdanHams: /jurdan\s*hams/i,
  toeTouch: /toe.?touch/i,
  dorsiflexion: /dorsiflex/i,
};
const esVar = (f, re) => re.test(String(f?.variable?.name ?? ''));
const esTest = (f, re) => re.test(String(f?.test?.name ?? ''));

/**
 * Los patrones de un jugador.
 *
 * @param hallazgos  TODOS los hallazgos del jugador, ya unificados por `hallazgosDe` en `hallazgos.js`. Una sola entrada a propósito: mientras
 *               este módulo aceptó las fuentes por separado, una pantalla podía conectarse a dos y otra a tres, y las dos decían «sistemático»
 *               queriendo decir cosas distintas. Aquí no se recalcula ningún hallazgo: si no está en la lista, para los patrones no existe.
 * @param concordancias  la coincidencia de lado entre fuerza y perímetro por segmento, que `iso-perimetros.js` YA calcula para la tabla de abajo.
 *               Llega hecha, no se recalcula: si alguna vez el aviso de aquí no coincidiera con la frase de la tabla, sería un fallo.
 */
export function patronesDe({ hallazgos = [], concordancias = [], zonaDeTest = () => null, manifestacionDeTest = () => null } = {}) {
  const todos = hallazgos ?? [];
  const conLado = todos.map((f) => ({ f, lado: ladoDebil(f), zona: zonaDeTest(f.test), man: manifestacionDeTest(f.test) })).filter((x) => x.lado);
  const asim = todos.filter((f) => f.tipo === 'asimetria');
  const out = [];

  const anota = (p) => { if (p) out.push(p); };
  const unoDe = (lista, re, porVariable = true) => lista.filter((f) => (porVariable ? esVar(f, re) : esTest(f, re)));

  // ---- (la regla global se retiró el 28/12/2026) ----
  //
  // Decía «las asimetrías de este jugador apuntan a la pierna izquierda» y tenía señal estadística real: 39 % de la plantilla frente al 28 %
  // esperable por azar. Pero el usuario la descartó por una razón que la estadística no ve: «me da igual que haya muchos hallazgos en general en
  // una extremidad, no me da información para actuar». Tenía razón. Un bloque que existe para decirte por dónde empezar no mejora porque añada
  // una frase cierta sobre la que no se puede hacer nada.

  // ---- Zona: dos tests DISTINTOS de la misma zona, y la zona entera consistente hacia una pierna ----
  //
  // Historia corta, porque esta regla ha ido y vuelto. Nació el 27/12 agrupando por zona Y LADO, así que disparaba en cada lado por separado y
  // 26 de los 38 jugadores señalados recibían la misma zona hacia las DOS piernas a la vez. Se retiró el 28/12 al validarla contra el azar. Y
  // vuelve el mismo día, corregida, porque el usuario fue claro: «Me interesa únicamente si es por zonas, como habíamos hablado».
  //
  // Ahora la consistencia se mira sobre la ZONA ENTERA, no sobre cada lado: si los hallazgos de esa zona se contradicen, no hay nada que decir y
  // la zona no aparece (decisión del usuario, 28/12: «no mostrar nada: ahí no hay hallazgo que se repita»). Y hacen falta DOS TESTS DISTINTOS
  // apuntando a la pierna débil, porque el bloque se llama «findings that repeat» y un hallazgo suelto no se repite.
  {
    const porZona = new Map();
    for (const x of conLado) {
      if (!x.zona) continue;
      if (!porZona.has(x.zona)) porZona.set(x.zona, []);
      porZona.get(x.zona).push(x.f);
    }
    for (const [zona, todosZona] of porZona) {
      const c = consistencia(todosZona);
      if (!c.lado) continue;                                   // la zona se contradice: no se dice nada
      const hs = todosZona.filter((f) => ladoDebil(f) === c.lado);
      const n = testsDistintos(hs);
      if (n < MIN_TESTS_PATRON) continue;                      // un solo test no es algo que se repita
      anota({ clave: `zona-${zona}-${c.lado}`, tipo: 'zona', zona, lado: c.lado, nTests: n, hallazgos: ordena(hs),
        titulo: zona,
        texto: `${plural(n, `different ${zona} test`)} point to the ${nombreLado(c.lado)} side as the weaker one${recuento(c)}. A finding that repeats across tests of the same zone is worth more attention than any of them on its own.` });
    }
  }

  // ---- 3. Rodilla + salto, con la consistencia exigida por el usuario ----
  // Antes bastaba con que hubiera una de cada hacia el mismo lado. Ahora cada mitad del puente tiene que ser CONSISTENTE por su cuenta: con el
  // SL CMJ repartido 5 y 5 no se avisa, que es exactamente el caso que él puso.
  {
    const rodilla = conLado.filter((x) => x.zona === ZONA_RODILLA && x.f.tipo === 'asimetria').map((x) => x.f);
    const salto = conLado.filter((x) => MANIFESTACIONES_SALTO.includes(x.man) && x.f.tipo === 'asimetria').map((x) => x.f);
    const cr = consistencia(rodilla), cs = consistencia(salto);
    if (cr.lado && cs.lado && cr.lado === cs.lado) {
      const hs = [...rodilla, ...salto];
      anota({ clave: `rodilla-salto-${cr.lado}`, tipo: 'rodilla-salto', zona: ZONA_RODILLA, lado: cr.lado, nTests: testsDistintos(hs), hallazgos: ordena(hs),
        titulo: `Knee and jump, ${nombreLado(cr.lado)} leg`,
        texto: `The ${nombreLado(cr.lado)} leg is the weaker one in ${plural(cr.nL + cr.nR, 'knee asymmetry')}${recuento(cr)} and in ${plural(cs.nL + cs.nR, 'jump asymmetry')}${recuento(cs)}. The same leg falling behind in knee strength and in jumping is more specific than either on its own.` });
    }
  }

  // ---- 4. Rodilla + dorsiflexión de tobillo, consistentes hacia la misma pierna ----
  {
    const rodilla = conLado.filter((x) => x.zona === ZONA_RODILLA && x.f.tipo === 'asimetria').map((x) => x.f);
    const dorsi = unoDe(todos, RE.dorsiflexion, false);
    const cr = consistencia(rodilla), cd = consistencia(dorsi);
    if (cr.lado && cd.lado && cr.lado === cd.lado) {
      const hs = [...rodilla, ...dorsi];
      anota({ clave: `rodilla-dorsi-${cr.lado}`, tipo: 'rodilla-dorsi', zona: ZONA_RODILLA, lado: cr.lado, nTests: testsDistintos(hs), hallazgos: ordena(hs),
        titulo: `Knee and ankle dorsiflexion, ${nombreLado(cr.lado)} leg`,
        texto: `Knee strength and weight-bearing dorsiflexion both fall behind on the ${nombreLado(cr.lado)} leg${recuento(cr)}. A restricted ankle changes how the knee is loaded, so the two are worth reading together rather than as separate findings.` });
    }
  }

  // ---- 5. Ely's + Jurdan recto femoral, hacia la misma pierna ----
  // Las dos miden el recto femoral, una en decúbito prono y la otra por el ángulo fémur-tibia. Que coincidan en pierna es mucho más específico que
  // cualquiera de las dos por separado, porque son protocolos distintos sobre el mismo músculo.
  {
    const ely = unoDe(todos, RE.ely, false);
    const rf = unoDe(todos, RE.jurdanRF);
    const ce = consistencia(ely), crf = consistencia(rf);
    if (ce.lado && crf.lado && ce.lado === crf.lado) {
      const hs = [...ely, ...rf];
      anota({ clave: `ely-rf-${ce.lado}`, tipo: 'ely-rf', lado: ce.lado, nTests: testsDistintos(hs), hallazgos: ordena(hs),
        titulo: `Ely's and Jurdan rectus femoris, ${nombreLado(ce.lado)} leg`,
        texto: `Two different protocols for the same muscle agree on the ${nombreLado(ce.lado)} leg. Agreement between an Ely's test and the Jurdan femur-to-tibia angle is far more specific than either finding alone.` });
    }
  }

  // ---- 6. Toe-Touch + Jurdan isquios, SIN lado ----
  // Esta regla no mira pierna, y es a propósito: el Toe-Touch Test del usuario tiene UNA SOLA variable sin lados —se comprobó en su base, `sides:
  // "single"`, un valor por sesión—, así que no puede ser asimétrico. Él lo resolvió así: «toe touch deficitario + jurdan deficitario
  // independientemente del lado que sea». Es una coincidencia de limitación global de isquios con un hallazgo de isquios, no una lateralidad.
  {
    const toe = unoDe(todos, RE.toeTouch, false);
    const hams = unoDe(todos, RE.jurdanHams);
    if (toe.length && hams.length) {
      const hs = [...toe, ...hams];
      anota({ clave: 'toe-hams', tipo: 'toe-hams', lado: null, nTests: testsDistintos(hs), hallazgos: ordena(hs),
        titulo: 'Toe-touch and Jurdan hamstrings',
        texto: 'Both the toe-touch test and the Jurdan hamstring angle come out as findings. The toe-touch has a single value and no sides, so this is a coincidence of a global hamstring limit with a hamstring finding, not a side pattern.' });
    }
  }

  // ---- 7. Fuerza y perímetro del mismo segmento, a la misma pierna (27/12/2026) ----
  // Pedido del usuario: «correlación entre ankle iso push y perímetro de calf / knee con perímetros de muslo». Ya estaba calculada para la tabla de
  // abajo desde el 30/11/2026 y aquí solo se eleva a patrón: la regla de la MAYORÍA de perímetros medidos es la suya («en cuádriceps en 2 de los 3»).
  // Se enuncia como coincidencia de lado y NO como causa: un perímetro incluye grasa, hueso y edema, y de él no se deduce masa muscular.
  for (const x of (concordancias ?? [])) {
    const c = x?.c;
    if (!c?.mayoria || (c.lado !== 'L' && c.lado !== 'R')) continue;
    const segmento = x.clave === 'knee' ? 'thigh' : 'calf';
    // 28/12/2026: este aviso salía SIN la lista de tests que lo sostienen, al contrario que los demás, porque no se construye desde hallazgos sino
    // desde la concordancia ya calculada. Se le dan aquí los dos tests que la forman —el iso-push del segmento y el de perímetros— para que la
    // pantalla pueda nombrarlos como en el resto de filas. No son «hallazgos» en el sentido de los otros: son de dónde sale la coincidencia.
    const tests = [x.isoTest, x.perimTest].filter(Boolean).map((t) => ({ tipo: 'origen', test: t }));
    anota({ clave: `perimetro-${x.clave}-${c.lado}`, tipo: 'perimetro', lado: c.lado, nTests: 2, hallazgos: tests,
      titulo: `${x.clave === 'knee' ? 'Knee strength' : 'Ankle strength'} and ${segmento} perimeter, ${nombreLado(c.lado)} leg`,
      texto: `The weaker leg is also the one with the smaller perimeter in ${c.n} of ${c.total} ${segmento} ${c.total === 1 ? 'perimeter' : 'perimeters'}${c.etiquetas?.length ? ` (${c.etiquetas.join(', ')})` : ''}. This is a coincidence of side, not a cause: a perimeter includes fat, bone and swelling, so muscle mass cannot be read from it.` });
  }

  // La zona primero: es lo que el usuario nombró como lo que le interesa. Después las relaciones que él mismo especificó, y dentro de cada tipo
  // el que descansa sobre más tests.
  const RANGO = { zona: 0, 'rodilla-salto': 1, 'rodilla-dorsi': 2, 'ely-rf': 3, 'toe-hams': 4, perimetro: 5 };
  return out.sort((a, b) => ((RANGO[a.tipo] ?? 9) - (RANGO[b.tipo] ?? 9)) || (b.nTests - a.nTests));
}

// Las dos funciones que necesita `patronesDe`, construidas desde el catálogo. Viven aquí para que las dos pantallas que las usan —Déficits y la
// propuesta de intervención— no escriban cada una la suya.
export function resolutoresDe(catalog) {
  const zonas = new Map((catalog?.zones ?? []).map((z) => [z.id, z.name]));
  const mans = new Map((catalog?.manifestations ?? []).map((m) => [m.id, m.name]));
  return {
    zonaDeTest: (test) => zonas.get(test?.zoneId) ?? null,
    manifestacionDeTest: (test) => mans.get(test?.manifestationId) ?? null,
  };
}
