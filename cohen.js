// cohen.js — método de Daniel Cohen para el CMJ: bandas de asimetría sobre la media y la desviación típica de la PLANTILLA, mapa de fases del ciclo
// salto-aterrizaje y orientación del perfil de salto. Lógica pura: ni base de datos ni interfaz.
//
// De dónde sale (1/12/2026). Fuentes: los informes del propio Cohen que el usuario subió al proyecto —«COHEN IN-SEASON PROFILE REPORT 2023»,
// «COHEN CB AUGUST 23», «COHEN CENTRAL DEFENDER AUGUST 23», «COHEN END SEASON 23 24», «DL CMJ KINETIC ASYMMETRIES», los resúmenes de Yan Couto y
// Savio— y el esquema de fases de Cohen y Kennedy, «Essentials of Sports Science» (NSCA, 2021), que es el que él mismo cita en sus diapositivas.
//
// Qué AÑADE y qué NO toca. Esto es un añadido: no sustituye ni modifica el percentil de asimetría que ya calcula el dashboard, ni los umbrales de
// Déficits, ni ninguna otra regla existente. Decisión del usuario (1/12/2026), literal: «Solo la banda de Cohen». Así que aquí no hay percentiles:
// solo la clasificación por media y desviación típica de la plantilla.
//
// LA DIFERENCIA IMPORTANTE con el percentil del dashboard, y por qué. El percentil se calcula SIN el jugador evaluado (regla D28a: su propio valor no
// debe mover la referencia que lo juzga). La banda de Cohen se calcula CON él dentro, porque:
//   · es lo que hace Cohen: su media y su SD son las del equipo entero, él incluido;
//   · y sobre todo, porque si cada jugador tuviera su propia banda, el gráfico de plantilla de Team-Wide no podría dibujar UNA línea de 0,5 SD: habría
//     una por jugador, y el mismo 9 % saldría «MOD HIGH» en una pantalla y «NORMAL» en otra. Esa clase de incoherencia entre pantallas es exactamente
//     el fallo que ya costó caro en el bloque Déficits.
// Consecuencia honesta de la elección: en una plantilla pequeña, un jugador muy asimétrico sube la media y la SD, y eso relaja la banda que lo juzga.
// Por eso hay N mínimo, y por eso la pantalla lo dice en lugar de callarlo.
//
// Lo que este método NO puede dar con los datos de hoy, y que por tanto no se promete en ninguna parte:
//   · Cohen elige el intento con el FT:CT más alto de la sesión. Los ficheros importados traen UN valor agregado por sesión, no intento a intento.
//   · Cohen dibuja el total y las dos piernas por separado. En el CMJ el usuario solo tiene el valor bilateral y cinco asimetrías ya calculadas.
//   · Nada que necesite la curva fuerza-tiempo.

// ---------- Bandas ----------

// Las tres bandas, en el orden en que empeoran. Los límites no se solapan y el borde exacto cae SIEMPRE en la banda mejor (misma regla que el usuario
// fijó el 30/11/2026 para el ratio knee÷ankle: «el P35 exacto cuenta como por encima»). Cohen las escribe así: 0 a +0,5 SD, +0,5 a +1 SD, > 1 SD.
import { nf } from './util.js';

export const BANDAS_COHEN = [
  { clave: 'normal', titulo: 'NORMAL', banda: 'verde', rango: '0 to mean + 0,5 SD' },
  { clave: 'mod-alta', titulo: 'MOD HIGH', banda: 'amarillo', rango: 'mean + 0,5 SD to mean + 1 SD' },
  { clave: 'alta', titulo: 'HIGH', banda: 'rojo', rango: 'above mean + 1 SD' },
];
export const defBanda = (clave) => BANDAS_COHEN.find((b) => b.clave === clave) ?? null;

// El rótulo de la banda CON su grupo (26/12/2026, decisión del usuario: «debe ser Normal, Mod High y High in La Liga»). Vive aquí, pegado a
// `BANDAS_COHEN`, y no en `asimetria-contexto.js`, donde lo escribí primero: desde allí cerraba un ciclo de importación con `intervencion.js`
// —que llega por `jugadores.js`— y además este es su sitio natural, porque las palabras de una banda pertenecen a la banda. El término de Cohen se
// conserva entero; lo que se añade es contra quién se compara.
// Nunca dice «in the Premier League»: la banda se calcula siempre sobre las sesiones de la base de datos, y el Premier solo aporta zonas de fondo
// donde La Liga no llega al mínimo de jugadores. Atribuirle un grado que sale de la plantilla sería escribir algo falso.
export const rotuloBanda = (clave) => { const t = defBanda(clave)?.titulo; return t ? `${t} in La Liga` : ''; };

// Margen para que un valor que cae EXACTAMENTE en el límite no cambie de banda por el error de coma flotante (0,1 + 0,2 ≠ 0,3). Mismo recurso que en
// las bandas del ratio: se compara con holgura en lugar de confiar en la igualdad de dos decimales.
const EPS = 1e-9;

// Media y desviación típica de una muestra, con n − 1 (criterio habitual en los informes de equipo y el que usa la función STDEV de Excel, que es con
// la que el usuario contrasta). Importa decirlo: con n − 1 la SD es algo mayor, la banda queda algo más alta y se marca a menos gente.
export function mediaSd(valores) {
  const xs = (valores ?? []).filter((x) => Number.isFinite(x));
  const n = xs.length;
  if (!n) return { n: 0, media: null, sd: null };
  const media = xs.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { n, media, sd: null };
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - media) ** 2, 0) / (n - 1));
  return { n, media, sd };
}

// Las dos líneas que separan las bandas de UNA variable, a partir de las asimetrías de la plantilla (en MAGNITUD: Cohen clasifica cuánta asimetría
// hay, no hacia qué pierna). `minN` es la misma «muestra mínima» configurable que usan los percentiles: no se inventa un segundo umbral que el
// usuario no conozca ni pueda cambiar.
// 23/12/2026: antes ponía `minN = 10` por defecto, justo debajo de este comentario que dice que el mínimo es el configurable. El comentario y el
// código decían cosas distintas, y un segundo 10 escrito aquí es exactamente el umbral que el usuario no puede cambiar. Ahora es obligatorio: si
// no llega, no se inventa, se dice.
// ---------- Bandas con muestra pequeña: se gradúa, pero se dice (27/12/2026) ----------
//
// EL PROBLEMA. Tres tests del usuario tienen datos y no se podían graduar nunca por no llegar al mínimo: SL Drop Jump 30 cm (6 jugadores),
// SL Hop Test (7) y Seated Isometric 90°/90° Knee Extension (5). Sus asimetrías no aparecían en Déficits por grandes que fueran. Las otras vías
// estaban cerradas: el margen de repetición necesita 10 parejas de sesiones y hay 1 y 0; el informe de la Premier publica el SLDJ pero SIN filas
// de asimetría; prestar la banda de un test parecido va contra la regla de no asumir equivalencias; y contar sesiones en vez de jugadores es
// directamente incorrecto, porque las sesiones repetidas del mismo jugador no son independientes y estrecharían la SD falsamente.
//
// QUÉ SE MIDIÓ ANTES DE DECIDIR. Sobre `CON IMPULSE ASYM` del CMJ (83 jugadores), 4.000 submuestras de cada tamaño, mirando dónde cae el corte
// HIGH, que con la plantilla entera está en 9,45 %:
//
//   n = 10 (el mínimo de siempre) → mediana 9,19 %, recorrido del 95 %: 5,2 – 13,9 %
//   n =  7                        → mediana 8,93 %, recorrido del 95 %: 4,5 – 15,0 %
//   n =  6                        → mediana 8,84 %, recorrido del 95 %: 4,2 – 15,6 %
//   n =  5                        → mediana 8,85 %, recorrido del 95 %: 4,0 – 16,1 %
//
// Dos conclusiones. La primera: **el mínimo de 10 no es una frontera, es una convención** —con 10 jugadores el corte ya se mueve entre 5,2 y
// 13,9 %— y la curva baja suave, sin codo. La segunda, que no es ruido sino SESGO: la mediana del corte BAJA al reducir la muestra, porque la SD
// sale corta, así que el listón HIGH queda más bajo y se marca de más. Con muestra pequeña el criterio es algo permisivo, no conservador.
//
// POR QUÉ LA REGLA SE INVIERTE AQUÍ Y NO SE AÑADE UN AJUSTE QUE HAYA QUE IR PASANDO. El mínimo se lee en diecisiete sitios distintos del
// dashboard. Un segundo ajuste enhebrado por cada uno habría acabado, antes o después, con una pantalla pasando el viejo y otra el nuevo: la misma
// asimetría con dos grados según dónde se mire, que es exactamente la clase de discrepancia que este proyecto lleva semanas quitando. Cambiando la
// regla DENTRO de esta función, todas las pantallas la heredan a la vez y ninguna puede quedarse descolgada.
//
// `minN` deja de significar «por debajo de esto no hay banda» y pasa a significar «por debajo de esto la banda es PROVISIONAL». El suelo duro es
// `MIN_BANDA_ABSOLUTO`: por debajo no se gradúa, y no es un número elegido a ojo —con menos de cinco valores la SD deja de describir nada, y el
// recorrido del corte ya ocupa más de la mitad de la escala—.
export const MIN_BANDA_ABSOLUTO = 5;

export function bandasDe({ valores, minN }) {
  const { n, media, sd } = mediaSd((valores ?? []).map((x) => (Number.isFinite(x) ? Math.abs(x) : x)));
  const base = { n, minN, media, sd, limite05: null, limite1: null, suficiente: false, provisional: false, razon: null, razonProvisional: null };
  if (!Number.isInteger(minN) || minN < 1) return { ...base, razon: 'The minimum sample was not supplied, so no bands can be set.' };
  // El suelo es ABSOLUTO y no cede aunque el usuario baje el ajuste: con `Math.min` una plantilla con el mínimo puesto en 4 habría graduado sobre
  // 4 jugadores Y además lo habría dado por confirmado, porque `provisional` se mide contra el ajuste. El suelo protege de eso.
  if (n < MIN_BANDA_ABSOLUTO) return { ...base, razon: `Too few players to set the bands (N = ${n}, minimum ${MIN_BANDA_ABSOLUTO}).` };
  if (!Number.isFinite(sd)) return { ...base, razon: 'More than one player is required to compute the standard deviation.' };
  if (sd === 0) return { ...base, razon: 'All La Liga asymmetries are identical: the standard deviation is 0, so no bands can be set.' };
  const provisional = n < minN;
  return { ...base, limite05: media + 0.5 * sd, limite1: media + sd, suficiente: true, provisional,
    razonProvisional: provisional
      ? `Bands set on ${n} players, fewer than the usual ${minN}. With a sample this small the cut-off moves a lot between samples, and it tends to sit low, so the grade errs on the side of flagging.`
      : null };
}

// Banda de una magnitud concreta. Devuelve null si no hay bandas (muestra insuficiente) o si no hay valor: una banda inventada es peor que un hueco.
export function bandaDe(magnitud, bandas) {
  if (!bandas?.suficiente || !Number.isFinite(magnitud)) return null;
  const m = Math.abs(magnitud);
  if (m <= bandas.limite05 + EPS) return 'normal';
  if (m <= bandas.limite1 + EPS) return 'mod-alta';
  return 'alta';
}

// ---------- Fases del ciclo salto-aterrizaje ----------

// Las fases, en el orden en que ocurren. Los nombres y el reparto son los del esquema de Cohen y Kennedy (NSCA, 2021): descarga y cedimiento →
// frenado → concéntrica → vuelo → aterrizaje. Aquí solo figuran las fases en las que el usuario TIENE una asimetría medida; las demás no se dibujan
// vacías para que el mapa no prometa datos que no existen.
// 3/12/2026: corregidas con la guía de fuerza-plataformas de VALD que aportó el usuario («FASES_SALTO.pptx»), que es la fuente buena para cómo está
// troceado el salto en los ficheros que importa. Lo que cambia respecto de la primera versión:
//   · La FASE EXCÉNTRICA no es «el frenado»: contiene tres tramos seguidos —descarga (unweighting), frenado (braking) y deceleración—.
//   · Las dos asimetrías ECC DECEL pertenecen al tramo de DECELERACIÓN, el último de la excéntrica, no al frenado. Ese tramo va desde que los newtons
//     vuelven a igualar al peso corporal hasta el pico máximo que marca el inicio de la concéntrica.
//   · Ese pico es el PICO DE FUERZA DE DESPEGUE, y debe coincidir con velocidad = 0. Si llega después, el jugador necesita fuerza concéntrica para
//     generar altura. No es el pico de potencia, que llega mucho más tarde.
//   · La FASE CONCÉNTRICA está partida en P1 y P2, y el impulso concéntrico de 100 ms cae en P1.
// Dos definiciones más de esa guía, que conviene no perder: el TIEMPO DE CONTRACCIÓN va del inicio del movimiento al despegue (excéntrica +
// concéntrica), y el IMPULSO = frenado + deceleración + concéntrica (P1 + P2).
// 3/12/2026: los NOMBRES de las fases van en inglés, como en los documentos de VALD y en los ficheros que importa el usuario; la explicación de cada
// una sigue en español. Por eso tampoco se pasan a minúscula al meterlos en una frase: son nombres propios.
export const FASES_SALTO = [
  { clave: 'deceleracion', titulo: 'Eccentric · Deceleration', orden: 1, descripcion: 'The final part of the eccentric phase: from the point where force returns to body mass until the peak that marks the start of the concentric phase. This is where braking force is accumulated and how fast it is produced.' },
  { clave: 'concentrico-temprano', titulo: 'Concentric · First 100 ms (P1)', orden: 2, descripcion: 'The start of the push, already at positive velocity. This window is the closest to a real sporting action: time-limited force production.' },
  { clave: 'concentrico', titulo: 'Concentric · Full (P1 + P2)', orden: 3, descripcion: 'The whole push up to take-off. This phase determines jump height.' },
  { clave: 'aterrizaje', titulo: 'Landing', orden: 4, descripcion: 'The landing. An asymmetry here is a difference in the load each leg absorbs, not in the load it produces.' },
];
export const defFase = (clave) => FASES_SALTO.find((f) => f.clave === clave) ?? null;

// Las cinco asimetrías del CMJ que el usuario ya importa de VALD, cada una en su fase. Se reconocen por el NOMBRE de la variable, no por su id: los
// ids cambian de una base a otra y el nombre es el que escribe el fichero de VALD. Si alguna no está en su catálogo, simplemente no aparece.
export const ASIMETRIAS_CMJ = [
  { clave: 'ecc-decel-rfd', re: /^ecc\s*decel\s*rfd\s*asym$/i, fase: 'deceleracion', orden: 1, titulo: 'Rate of force development in deceleration', lee: 'How fast force rises in each leg at the end of the descent. VALD links it to stiffness.' },
  { clave: 'ecc-decel-impulso', re: /^ecc\s*decel(eration)?\s*impulse\s*asym$/i, fase: 'deceleracion', orden: 2, titulo: 'Deceleration impulse', lee: 'Total force each leg accumulates over that same window.' },
  { clave: 'con-impulso-100', re: /^con\s*impulse\s*100\s*ms\s*asym$/i, fase: 'concentrico-temprano', orden: 3, titulo: 'Concentric impulse in 100 ms', lee: 'How much each leg contributes in the first 100 ms of the push (P1).' },
  { clave: 'con-impulso', re: /^con\s*impulse\s*asym$/i, fase: 'concentrico', orden: 4, titulo: 'Total concentric impulse', lee: 'How much each leg contributes to the full push (P1 + P2), which produces jump height.' },
  { clave: 'fuerza-aterrizaje', re: /^peak\s*landing\s*force\s*asym$/i, fase: 'aterrizaje', orden: 5, titulo: 'Peak landing force', lee: 'How much of the landing load each leg absorbs.' },
];
// El orden de `ASIMETRIAS_CMJ` ya es el del ciclo, pero se ordena de forma explícita para que añadir una variable a la lista no cambie el mapa por accidente.
export const defAsimetriaCmj = (variable) => ASIMETRIAS_CMJ.find((d) => d.re.test(String(variable?.name ?? '').trim())) ?? null;
export const esAsimetriaCmjDeCohen = (variable) => defAsimetriaCmj(variable) !== null;
export const ordenarPorFase = (filas) => [...filas].sort((a, b) => (a.def?.orden ?? 99) - (b.def?.orden ?? 99));

// ---------- Perfil de asimetrías de un jugador ----------

// `entradas` = una por variable: { variable, pct (con signo: derecha +, izquierda −), fecha, valores (las asimetrías de la plantilla en esa variable) }.
// Devuelve las filas ya clasificadas y ordenadas por fase, cada una con su banda y su lado.
export function perfilAsimetriasCmj({ entradas = [], minN } = {}) {
  const filas = entradas
    .map((e) => {
      const def = defAsimetriaCmj(e.variable);
      if (!def) return null;
      const bandas = bandasDe({ valores: e.valores ?? [], minN });
      const magnitud = Number.isFinite(e.pct) ? Math.abs(e.pct) : null;
      const banda = bandaDe(magnitud, bandas);
      return { def, fase: defFase(def.fase), variable: e.variable, fecha: e.fecha ?? null, pct: Number.isFinite(e.pct) ? e.pct : null, magnitud, bandas, banda,
        lado: !Number.isFinite(e.pct) || Math.abs(e.pct) < 0.05 ? '' : e.pct > 0 ? 'R' : 'L' };
    })
    .filter(Boolean);
  const ordenadas = ordenarPorFase(filas);
  return { filas: ordenadas, ...discrepancias(ordenadas), notaFrenado: notaFrenado(ordenadas) };
}

// El marcado de Cohen. En sus informes marca al jugador que tiene «una o más asimetrías HIGH, o discrepancias entre fases». Lo segundo lo escribe en
// prosa, así que aquí se concreta en dos reglas comprobables, y se dice cuál se ha cumplido en lugar de dar un veredicto sin explicación:
//   · `alta`  — hay al menos una asimetría por encima de media + 1 SD.
//   · `lado`  — dos fases con asimetría apreciable (MOD HIGH o más) apuntan a piernas DISTINTAS. Dos asimetrías diminutas de signo opuesto son ruido,
//               así que las NORMAL no cuentan para esta regla.
//   · `fase`  — hay a la vez una HIGH y una NORMAL: la asimetría está confinada en una fase en lugar de ser general, que es justo lo que él manda mirar.
// Marca (`marcado`) cualquiera de las dos primeras. `fase` no marca por sí sola, porque solo puede darse si ya hay una HIGH.
export function discrepancias(filas) {
  const con = (filas ?? []).filter((f) => f.banda !== null);
  const altas = con.filter((f) => f.banda === 'alta');
  const normales = con.filter((f) => f.banda === 'normal');
  const apreciables = con.filter((f) => f.banda !== 'normal' && f.lado);
  const lados = [...new Set(apreciables.map((f) => f.lado))];
  const motivos = [];
  if (altas.length) motivos.push({ clave: 'alta', texto: `${altas.length === 1 ? 'One asymmetry' : `${altas.length} asymmetries`} above the La Liga mean + 1 SD: ${altas.map((f) => f.def.titulo).join(', ')}.` });
  if (lados.length > 1) motivos.push({ clave: 'lado', texto: `The phases do not point to the same leg: ${apreciables.map((f) => `${f.def.titulo} towards the ${f.lado === 'L' ? 'left' : 'right'}`).join('; ')}.` });
  // Se nombran las MEDIDAS y no las fases: el frenado tiene dos medidas, así que si una sale alta y la otra normal, nombrar la fase haría que
  // «frenado excéntrico» apareciera en las dos listas de la misma frase y pareciera una contradicción.
  if (altas.length && normales.length) motivos.push({ clave: 'fase', texto: `The asymmetry is not general: high in ${altas.map((f) => f.def.titulo).join(', ')} and normal in ${normales.map((f) => f.def.titulo).join(', ')}.` });
  return { marcado: altas.length > 0 || lados.length > 1, motivos, altas: altas.length, normales: normales.length, clasificadas: con.length, medidas: (filas ?? []).filter((f) => f.magnitud !== null).length };
}

// 24/12/2026 — EL FRENADO TIENE DOS MEDIDAS Y NO DICEN LO MISMO.
//
// Fuente: Cohen y cols., «Single vs double leg countermovement jump tests: not half an apple!» (Aspetar). Sobre el impulso de deceleración:
// «while a more reliable variable than EDRFD, it appears to be far less sensitive marker of prior lower limb injury following RTC», con los
// tamaños de efecto de Hart y cols. (d = 1,05 para la EDRFD frente a d = 0,33 para el impulso), y su propia observación: «we often observe a
// common pattern of parallel EDI and EDRFD asymmetries at 6 months, followed by normalisation of EDI asymmetries between 6 to 9 months while
// EDRFD asymmetries persist».
//
// Por qué se escribe. En la base del usuario, el 22 % de las sesiones del CMJ tienen el impulso en NORMAL y la RFD apreciable. El dashboard las
// presentaba como dos grados que no se hablan, y leerlo así invita a pensar que uno de los dos se equivoca. No se equivocan: miden la misma fase
// de distinta manera, y la literatura dice cuál de las dos es la sensible.
//
// SOLO EN ESE SENTIDO. Si el que destaca es el impulso y la RFD está normal, ese patrón NO es el que describe el artículo y no se dice nada:
// inventarle una lectura simétrica sería ponerle al artículo palabras que no tiene.
export function notaFrenado(filas) {
  const de = (clave) => (filas ?? []).find((f) => f.def?.clave === clave && f.banda !== null) ?? null;
  const rfd = de('ecc-decel-rfd'), imp = de('ecc-decel-impulso');
  if (!rfd || !imp) return null;
  if (imp.banda !== 'normal' || rfd.banda === 'normal') return null;
  return `Deceleration impulse is ${defBanda(imp.banda).titulo} while deceleration RFD is ${defBanda(rfd.banda).titulo}. Both measure the braking phase, but not in the same way: `
    + 'the impulse is the more reliable and the RFD the more sensitive, and Cohen and colleagues describe impulse asymmetries normalising while RFD asymmetries persist. '
    + 'The two disagreeing is a documented pattern, not a contradiction between them.';
}

// Qué decir cuando el criterio NO marca al jugador. 3/12/2026: antes era una frase fija, «ninguna por encima de +1 SD y todas las apreciables
// apuntan a la misma pierna», y con una sola asimetría apreciable esa segunda mitad es verdad por vacío: suena a hallazgo y no dice nada. Ahora se
// cuentan los hechos y la frase solo afirma lo que de verdad ha comprobado.
export function resumenSinMarca(perfil) {
  const con = (perfil?.filas ?? []).filter((f) => f.banda !== null);
  const apreciables = con.filter((f) => f.banda !== 'normal');
  const lados = [...new Set(apreciables.map((f) => f.lado).filter(Boolean))];
  const partes = [`None of the ${con.length} graded asymmetries exceeds the La Liga mean + 1 SD`];
  if (!apreciables.length) partes.push('and all stay below + 0,5 SD');
  else if (apreciables.length === 1) partes.push(`and only one (${apreciables[0].def.titulo}) exceeds + 0,5 SD`);
  else partes.push(`${lados.length === 1 ? `and the ${apreciables.length} that exceed + 0,5 SD point to the same leg` : `and the ${apreciables.length} that exceed + 0,5 SD do not all point to the same leg, though none reaches HIGH`}`);
  return `${partes.join(' ')}: the Cohen criterion does not flag this player.`;
}

// La recomendación que Cohen escribe en todos sus informes cuando marca a un jugador. Es la única conclusión suya que se automatiza tal cual, porque
// es una regla, no una interpretación: si hay asimetría en el salto bilateral, el bilateral no distingue la causa y hay que ir al unilateral.
export const RECOMENDACION_COHEN = 'With a flagged asymmetry in the bilateral jump it is worth looking at the single-leg jump and at per-leg strength, which is what separates the two possible causes: a CAPACITY DEFICIT (the leg does not produce that force, so the unilateral test is asymmetric too) or a COMPENSATORY STRATEGY (the leg produces when measured alone but is not used the same way in the bilateral jump).';
export const NOTA_BANDA_COHEN = 'The bands are Daniel Cohen’s: computed from the mean and standard deviation of La Liga for that same variable, so a given percentage can be NORMAL in one variable and HIGH in another. Unlike the percentiles, the player DOES count towards that mean: with few players their own asymmetry pulls the mean it is compared against.';

// ---------- Orientación del perfil de salto ----------

// Qué automatiza esto. En el resumen de Yan Couto, Cohen concluye que el jugador es rígido y reactivo pero no produce fuerza, y que por tanto toca
// fuerza excéntrica antes que más trabajo reactivo. Esa lectura es una comparación entre dos cualidades, así que se puede calcular.
//
// 3/12/2026 (observación del usuario, y tenía razón): esto se calculaba antes con una media plana de percentiles de cinco variables, en una pestaña
// propia. Era DUPLICAR el Composite: su cualidad «Energy Storage / Reactivity» ya es RSI MOD y COM STIFFNESS ponderadas 0,8 / 0,2, y «Propulsive /
// Dynamic Strength» ya es la altura y las potencias con sus pesos. Ahora la conclusión se calcula sobre SUS puntuaciones, con SUS pesos, y vive
// dentro del Composite. Una sola definición de cada cualidad en todo el dashboard.
//
// Sustitución que manda el usuario (1/12/2026), literal: «Donde Cohen utiliza FT:CT en mi caso utilizaremos RSI». En el CMJ, RSI MOD, que es
// justamente la variable principal de su cualidad reactiva.

// Umbral de «en la media o por encima»: la mediana de la plantilla. El percentil 50 EXACTO cuenta como por encima, igual que el usuario decidió para
// la orientación del ratio knee ÷ ankle el 30/11/2026.
export const UMBRAL_MEDIA = 50;
// Separación mínima entre las dos cualidades para hablar de un perfil. ESTE NÚMERO NO ES DE COHEN: es un criterio mío, para que un 52 frente a un 48
// no se presente como un perfil cuando es ruido. Se deja aquí, con nombre, para que el usuario pueda cambiarlo.
export const SEPARACION_MINIMA = 15;

// `reactiva` y `propulsiva`: { nombre, score } de las cualidades del Composite. El score ya es una media ponderada de percentiles, así que las dos
// son comparables entre sí sin tocar nada.
export function orientacionCualidades({ reactiva = null, propulsiva = null, separacion = SEPARACION_MINIMA } = {}) {
  const r = Number.isFinite(reactiva?.score) ? reactiva.score : null;
  const p = Number.isFinite(propulsiva?.score) ? propulsiva.score : null;
  const base = { reactiva, propulsiva, separacion, scoreReactiva: r, scorePropulsiva: p };
  if (r === null || p === null) {
    return { ...base, clave: 'sin-datos', titulo: 'Not enough data', resumen: 'Profile cannot be oriented',
      texto: `Both qualities must be scored. Currently missing: ${r === null && p === null ? 'both' : r === null ? `“${reactiva?.nombre ?? 'reactive'}”` : `“${propulsiva?.nombre ?? 'propulsive'}”`}.` };
  }
  const dif = r - p;
  const alta = (x) => x >= UMBRAL_MEDIA;
  const cifras = `${reactiva.nombre}: ${Math.round(r)}. ${propulsiva.nombre}: ${Math.round(p)}.`;
  if (alta(r) && alta(p)) {
    return { ...base, dif, clave: 'ambas-altas', titulo: 'Both qualities at or above the P50 La Liga', resumen: 'No clear priority',
      texto: `Neither falls below the P50 La Liga, so the profile does not point to a priority on its own. ${cifras}` };
  }
  if (!alta(r) && !alta(p)) {
    return { ...base, dif, clave: 'ambas-bajas', titulo: 'Both qualities below the median', resumen: 'Both below',
      texto: `Both fall below the P50 La Liga. The gap between them only shows which one lags less, not which to prioritise: this reading gives no direction. ${cifras}` };
  }
  if (Math.abs(dif) < separacion) {
    return { ...base, dif, clave: 'equilibrado', titulo: 'Balanced profile', resumen: 'Balanced',
      texto: `The two qualities are within ${separacion} points, the minimum gap set before a profile is called. ${cifras}` };
  }
  if (dif > 0) {
    return { ...base, dif, clave: 'reactivo-con-deficit-de-fuerza', titulo: 'Reactive, with force production lagging', resumen: 'Force production lagging',
      texto: `The player is reactive and stiff — at or above the La Liga mean — while force production lags: expresses well the little it produces. This is the profile Cohen describes in the Yan Couto report, concluding that strength (eccentric and maximal) comes before more plyometrics. ${cifras}` };
  }
  return { ...base, dif, clave: 'fuerza-con-deficit-reactivo', titulo: 'Produces force, with reactivity lagging', resumen: 'Reactivity lagging',
    texto: `The player produces force — at or above the La Liga mean — but expresses it poorly in the fast cycle: stiffness and RSI below. This is the inverse of the Yan Couto profile. ${cifras}` };
}

// Corroboración con el Drop Jump, que es el otro dato que Cohen mira en ese mismo resumen: un tiempo de contacto LARGO con una altura de salto buena
// apunta a lo mismo que el perfil reactivo con déficit de fuerza (salta alto, pero tarda en hacerlo). Es una comprobación aparte, no parte de la
// decisión, y solo se pronuncia si las dos variables tienen dirección en el catálogo.
export function corroboracionDropJump({ contacto = null, altura = null } = {}) {
  if (!contacto?.direccionDefinida || !altura?.direccionDefinida || !Number.isFinite(contacto.percentil) || !Number.isFinite(altura.percentil)) {
    return { clave: 'sin-datos', corrobora: null, texto: 'No Drop Jump contact-time and jump-height percentiles with a direction set in the catalogue, so no check is made.' };
  }
  const lento = contacto.percentil < UMBRAL_MEDIA, salta = altura.percentil >= UMBRAL_MEDIA;
  const cifras = `Contact time: percentile ${Math.round(contacto.percentil)}. Height: percentile ${Math.round(altura.percentil)}.`;
  if (lento && salta) return { clave: 'lento-y-alto', corrobora: true, texto: `The Drop Jump points the same way: jumps well but with a long contact, which is Cohen's observation in the Yan Couto report. ${cifras} A low contact percentile means a long contact.` };
  if (!lento && salta) return { clave: 'rapido-y-alto', corrobora: false, texto: `The Drop Jump does not point that way: contact is short and height is good. ${cifras}` };
  return { clave: 'otro', corrobora: false, texto: `The Drop Jump does not reproduce the long-contact-with-good-height pattern. ${cifras}` };
}

// ---------- Quintiles de equipo y discordancia de ranking (3/12/2026) ----------

// Los cinco quintiles tal como los escribe Cohen en sus mapas de calor: «0-20, 21-40, 41-60, 61-80, 81-100». El borde exacto cae en el quintil de
// abajo, igual que en todas las demás bandas del dashboard.
export const QUINTILES = [
  { n: 1, titulo: 'Q1', rango: '0–20', desc: 'the lowest fifth of La Liga' },
  { n: 2, titulo: 'Q2', rango: '21–40', desc: '' }, { n: 3, titulo: 'Q3', rango: '41–60', desc: 'the middle of La Liga' },
  { n: 4, titulo: 'Q4', rango: '61–80', desc: '' }, { n: 5, titulo: 'Q5', rango: '81–100', desc: 'the highest fifth' },
];
export const quintilDe = (percentil) => (!Number.isFinite(percentil) ? null : percentil <= 20 ? 1 : percentil <= 40 ? 2 : percentil <= 60 ? 3 : percentil <= 80 ? 4 : 5);

// Discordancia de ranking: el jugador que está en el quinto más bajo de la plantilla en unas variables y en el más alto en otras. Cohen la usa para
// decidir a quién mirar de cerca, y es justo lo que un percentil MEDIO esconde: dos jugadores con media 50 pueden ser uno plano y otro con Q1 y Q5.
// Criterio: separación de 3 quintiles o más entre el mejor y el peor, que es la forma comprobable de su «Q1 en unas y Q4-Q5 en otras». Hacen falta al
// menos dos variables con quintil; con una sola no hay discordancia que medir.
export const SEPARACION_QUINTILES = 3;
export function discordanciaQuintiles(quintiles) {
  const qs = (quintiles ?? []).filter((q) => Number.isFinite(q));
  if (qs.length < 2) return { discordante: false, min: null, max: null, rango: null, n: qs.length };
  const min = Math.min(...qs), max = Math.max(...qs);
  return { discordante: max - min >= SEPARACION_QUINTILES, min, max, rango: max - min, n: qs.length };
}
export const TEXTO_DISCORDANCIA = 'Discordant player: in the lowest La Liga quintiles for some variables and in the highest for others. The mean percentile hides it, because averaging the two extremes lands in the middle.';

// ---------- Cambio longitudinal en desviaciones típicas del grupo (3/12/2026) ----------

// Por qué hace falta. El dashboard expresa el cambio en PORCENTAJE, y un 5 % de altura de salto y un 5 % de RFD no son comparables: cada variable
// tiene su propia dispersión. Cohen expresa el cambio en SD del grupo precisamente para poder compararlos en la misma frase («la altura mejora casi
// 2 SD frente a pretemporada, la cinética alrededor de 1 SD»). El porcentaje se queda donde está; esto se añade al lado.
export function cambioEnSd({ actual, referencia, valoresGrupo }) {
  if (!Number.isFinite(actual) || !Number.isFinite(referencia)) return null;
  const { sd, n } = mediaSd(valoresGrupo ?? []);
  if (!Number.isFinite(sd) || sd === 0 || n < 2) return null;
  return (actual - referencia) / sd;
}
// Texto corto para la celda: el signo siempre escrito, porque un cambio de −1,2 SD y otro de +1,2 SD se parecen demasiado de un vistazo.
export const textoSd = (sd, d = 1) => (Number.isFinite(sd) ? `${sd >= 0 ? '+' : '−'}${nf(Math.abs(sd), d)} SD` : null);
