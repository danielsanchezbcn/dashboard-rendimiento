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

// Dos hallazgos bastan, y el lado tiene que coincidir (decisión del usuario, 27/12/2026). Exigir el lado es lo que separa un patrón de una
// coincidencia: un déficit en la pierna izquierda y otro en la derecha dentro de la misma zona no son «la zona», son dos cosas distintas.
export const MIN_TESTS_PATRON = 2;
export { MANIFESTACIONES_SALTO };
export const ZONA_RODILLA = 'Knee';

export const otroLado = (sd) => (sd === 'L' ? 'R' : sd === 'R' ? 'L' : null);
export const nombreLado = (sd) => (sd === 'L' ? 'left' : sd === 'R' ? 'right' : null);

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
 * Un test que aparece tres veces en la misma zona y lado sigue valiendo uno.
 */
const testsDistintos = (hs) => new Set(hs.map((h) => h.test?.id ?? h.test?.name)).size;

const ordena = (hs) => [...hs].sort((a, b) => String(a.test?.name ?? '').localeCompare(String(b.test?.name ?? '')));
const plural = (n, nombre) => `${n} ${nombre}${n === 1 ? '' : 's'}`;

/**
 * Los patrones de un jugador.
 *
 * @param filas  las filas de déficit ya calculadas por la pestaña Déficits. No se recalcula ningún hallazgo: si una fila no está ahí, aquí
 *               tampoco, y así no puede haber dos definiciones de «déficit» según la pantalla.
 * @param zonaDeTest / manifestacionDeTest  funciones que resuelven el nombre de la zona y de la manifestación de un test. Se pasan desde fuera para
 *               que este módulo no dependa del catálogo ni de la base de datos y se pueda probar con datos de mentira.
 */
export function patronesDe({ filas = [], zonaDeTest = () => null, manifestacionDeTest = () => null } = {}) {
  const conLado = filas.map((f) => ({ f, lado: ladoDebil(f), zona: zonaDeTest(f.test), man: manifestacionDeTest(f.test) })).filter((x) => x.lado);
  const out = [];

  // 1. PATRÓN DE ZONA: dos o más tests de la misma zona apuntando a la misma pierna.
  const porZona = new Map();
  for (const x of conLado) {
    if (!x.zona) continue;
    const k = `${x.zona}|${x.lado}`;
    if (!porZona.has(k)) porZona.set(k, []);
    porZona.get(k).push(x.f);
  }
  for (const [k, hs] of porZona) {
    const [zona, lado] = k.split('|');
    const n = testsDistintos(hs);
    if (n < MIN_TESTS_PATRON) continue;
    out.push({
      clave: `zona-${zona}-${lado}`, tipo: 'zona', zona, lado, nTests: n, hallazgos: ordena(hs),
      titulo: `${zona}, ${nombreLado(lado)} leg`,
      texto: `${plural(n, `different ${zona} test`)} point to the ${nombreLado(lado)} leg. A finding that repeats across tests of the same zone and the same side is worth more attention than any of them on its own.`,
    });
  }

  // 2. PATRÓN RODILLA + SALTO: asimetrías de la zona Knee junto a asimetrías de salto, todas hacia la misma pierna.
  // Petición literal del usuario: «las asimetrías de knee + fast dynamic strength y reactive strength si son reiteradas hacia el mismo lado».
  // Se exige UNA DE CADA LADO DEL PUENTE —al menos una de rodilla y al menos una de salto—; si no, no sería este patrón sino el de zona otra vez.
  // Solo entran ASIMETRÍAS: lo que se busca es que la misma pierna salga floja en la fuerza de rodilla y en el salto, no un percentil bajo bilateral.
  const asimDe = (pred) => conLado.filter((x) => x.f.tipo === 'asimetria' && pred(x));
  for (const lado of ['L', 'R']) {
    const rodilla = asimDe((x) => x.lado === lado && x.zona === ZONA_RODILLA);
    const salto = asimDe((x) => x.lado === lado && MANIFESTACIONES_SALTO.includes(x.man));
    if (!rodilla.length || !salto.length) continue;
    const hs = [...rodilla, ...salto].map((x) => x.f);
    const mans = [...new Set(salto.map((x) => x.man))];
    out.push({
      clave: `rodilla-salto-${lado}`, tipo: 'rodilla-salto', zona: ZONA_RODILLA, lado, nTests: testsDistintos(hs), hallazgos: ordena(hs),
      titulo: `Knee and jump, ${nombreLado(lado)} leg`,
      texto: `The ${nombreLado(lado)} leg is the weaker one in ${plural(testsDistintos(rodilla.map((x) => x.f)), 'knee test')} and in ${mans.join(' and ')}. The same leg falling behind in knee strength and in jumping is a more specific finding than either on its own.`,
    });
  }

  // El patrón que cruza dominios primero, y dentro de cada tipo el que descansa sobre más tests: lo que más cuesta explicar por azar va arriba.
  return out.sort((a, b) => (a.tipo === b.tipo ? b.nTests - a.nTests : a.tipo === 'rodilla-salto' ? -1 : 1));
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
