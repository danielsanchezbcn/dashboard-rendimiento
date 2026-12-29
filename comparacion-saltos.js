// comparacion-saltos.js — «Compensation or capacity?»: la misma asimetría medida en el CMJ bilateral y en el SL CMJ, para separar lo que el salto a
// dos piernas no puede separar (4/12/2026). Lógica pura: ni base de datos ni interfaz.
//
// DE DÓNDE SALE. Es la pregunta que el propio bloque de Cohen ya dejaba escrita en su recomendación: «si hay asimetría en el salto bilateral, el
// bilateral no distingue la causa y hay que ir al unilateral». Hasta ahora eso era una frase y un enlace; el usuario pidió (4/12/2026) que fuera un
// cuadro que compare los cinco parámetros en las dos pruebas y concluya.
//
// POR QUÉ TIENE SENTIDO HACERLO, medido en SUS datos (49 jugadores con CMJ y SL CMJ a 14 días o menos, 5 parámetros, 245 casos):
//   · El acuerdo sobre QUÉ PIERNA entre las dos pruebas es Kappa 0,00 a 0,19 («slight» en la escala de Landis y Koch). Las dos pruebas casi nunca
//     señalan la misma pierna. Si coincidieran, este cuadro sobraría: precisamente porque NO coinciden, cada una aporta algo distinto.
//   · Reparto: 63 % ni una ni otra · 16 % solo en el CMJ · 15 % solo en el SL CMJ · 6 % en las dos y misma pierna · 1 % en las dos y pierna contraria.
//     Las cinco casillas existen de verdad en su plantilla, incluida la contraria, que el esquema original no nombraba.
//
// LO QUE DICE LA LITERATURA, y dónde obliga a frenar (consultado en PubMed el 4/12/2026):
//   · Cabarkapa, Cabarkapa y Fry (2025), «Inter-limb asymmetries in professional male basketball and volleyball players: bilateral vs. unilateral jump
//     comparison», Int Biomech 12(1):28-34, doi 10.1080/23335432.2025.2554589. En 70 profesionales encuentran diferencias significativas en TODAS las
//     métricas de asimetría entre CMJ y salto unilateral, y concluyen que las dos pruebas «should not be used interchangeably but rather in
//     conjunction with one another». Es el respaldo directo de este cuadro.
//   · Bishop y cols. (2020), J Sports Sci 38(11-12):1296-1303, doi 10.1080/02640414.2019.1649525: comparando SJ, CMJ y DJ, el acuerdo de dirección es
//     de «slight» a «substantial» según el par de pruebas (Kappa −0,26 a 0,61). La asimetría es específica de la tarea.
//   · Bishop y cols. (2019), Sports (Basel) 7(3):58, doi 10.3390/sports7030058: el CV entre sesiones de estas pruebas va de 3,7 % a 13,7 %. Una
//     asimetría pequeña NO se distingue del error de medida, y por eso aquí solo se consideran «apreciables» las que pasan de media + 0,5 SD de la
//     plantilla, que es la banda que ya usa todo el bloque de Cohen.
//   · Orishimo y cols. (2025), J Strength Cond Res 39(5):562-569, doi 10.1519/JSC.0000000000005066: tras reconstrucción de LCA aparecen asimetrías en
//     4 de 6 métricas del CMJ bilateral y en 10 de 15 del unilateral —el unilateral destapa más—, pero esas asimetrías son «mostly independent of
//     quadriceps weakness». ESTA ES LA OBJECIÓN IMPORTANTE: una asimetría en el SL CMJ no demuestra por sí sola un déficit de capacidad. Por eso el
//     veredicto no se decide solo con las dos asimetrías: se comprueba además dónde está la pierna baja respecto de la plantilla, que es lo que
//     separa un déficit de una dominancia (decisión del usuario, 4/12/2026).
//
// LO QUE ESTE CUADRO NO ES. No es un diagnóstico. Los veredictos se escriben en condicional («posible…») a propósito: el patrón es compatible con esa
// lectura, no la demuestra. Y no hay grupo control, ni dosis de entrenamiento, ni intento a intento, así que tampoco hay causa.

import { bandaDe, bandasDe, esAsimetriaCmjDeCohen, perfilAsimetriasCmj } from './cohen.js';
import { entradasAsimetria, buildReference, asimetriaCalculada, entradasAsimetriaCalculada, MIN_N_DEFAULT } from './percentiles.js';
import { mismoTest } from './nombres.js';
// La asimetría NO se vuelve a implementar aquí: se usa la del dashboard. Al escribir este módulo se le puso a una copia el mismo nombre que ya
// tenía `asimetriaLR` en catalogo.js, con `max(|L|,|R|)` en lugar de `max(L, R)`: dos definiciones distintas del mismo concepto bajo el mismo
// nombre, que es exactamente el fallo que costó caro en el bloque Déficits. Una sola definición en todo el dashboard (4/12/2026).
import { asymmetryPct } from './catalogo.js';
import { nf } from './util.js';
import { fmtDay } from './fechas.js';

// 4/12/2026 — SE QUITA el tope de 90 días que había aquí. Decisión del usuario, y es la correcta: «no siempre voy a tener los datos ideales pero
// no por ello quiero dejar de tener esa referencia». Un tope esconde la comparación justo cuando el dato es escaso, que es cuando más falta hace, y
// deja al usuario sin saber siquiera que existe un SL CMJ. Ahora SIEMPRE se compara con el SL CMJ más próximo y SIEMPRE se escribe cuántos días hay
// en medio; a partir de `DIAS_AVISO` se añade un aviso. La decisión de si esos días invalidan la lectura la toma quien mira la pantalla, que es
// quien sabe lo que pasó entre las dos fechas.
export const DIAS_AVISO = 30;
// Cuántas SD de la plantilla hacen falta para decir que la pierna baja está «por debajo» o «por encima». Medio SD es la misma granularidad que usan
// las bandas de Cohen en el resto del bloque: no se introduce un umbral nuevo que el usuario no conozca.
export const UMBRAL_NIVEL_SD = 0.5;

// Asimetría entre dos piernas, en la convención de VALD y del dashboard (regla D25): (derecha − izquierda) ÷ el mayor de los dos, en porcentaje.
// Positivo = a favor de la derecha. Verificada a la décima contra las propias columnas «(Asym)(%)» de los ficheros de VALD. Es `asymmetryPct` de
// catalogo.js, re-expuesta con el nombre que usa este módulo para no obligar a cada pantalla a importar de dos sitios para lo mismo.
export { asymmetryPct };

// Dónde cae un valor respecto de la plantilla, en desviaciones típicas. Se usa para situar la pierna BAJA del SL CMJ: si además de haber asimetría esa
// pierna está por debajo de la plantilla, la lectura de déficit se sostiene; si las dos piernas están por encima, lo que hay es una dominancia.
// `direccion` decide qué significa «baja»: con 'higher' la pierna baja es la del valor menor; con 'lower', la del mayor.
export function nivelPiernaBaja({ L, R, valores, direccion = 'higher', umbralSd = UMBRAL_NIVEL_SD } = {}) {
  const xs = (valores ?? []).filter((x) => Number.isFinite(x));
  const base = { clave: null, valor: null, lado: null, media: null, sd: null, n: xs.length, z: null, razon: null };
  if (!Number.isFinite(L) || !Number.isFinite(R)) return { ...base, razon: 'Both legs are missing in the SL CMJ.' };
  if (direccion !== 'higher' && direccion !== 'lower') return { ...base, razon: 'The variable has no direction set in the catalogue, so the low leg cannot be determined.' };
  // La pierna «baja» es la peor según la dirección de la variable, no la del número menor.
  const peorEsMenor = direccion === 'higher';
  const valor = peorEsMenor ? Math.min(L, R) : Math.max(L, R);
  const lado = (peorEsMenor ? (L <= R) : (L >= R)) ? 'L' : 'R';
  if (xs.length < 2) return { ...base, valor, lado, razon: 'More than one La Liga value is required to compute the standard deviation.' };
  const media = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - media) ** 2, 0) / (xs.length - 1));
  if (!(sd > 0)) return { ...base, valor, lado, media, sd, razon: 'All La Liga legs have the same value: the standard deviation is 0.' };
  // z se orienta para que NEGATIVO sea siempre «peor», cualquiera que sea la dirección de la variable.
  const z = ((valor - media) / sd) * (peorEsMenor ? 1 : -1);
  const clave = z < -umbralSd ? 'bajo' : z > umbralSd ? 'alto' : 'medio';
  return { clave, valor, lado, media, sd, n: xs.length, z, direccion, razon: null };
}

// Los veredictos posibles, con el color con el que se pintan. El color NUNCA es el único canal: el título siempre se escribe.
// Se escriben en condicional a propósito (ver la cabecera): el patrón es compatible con esa lectura, no la demuestra.
export const VEREDICTOS = [
  // 29/12/2026 — se llamaba «No SL CMJ» y mentía: Unai Hernández tiene SL CMJ, pero su sesión del 02/12/2026 llegó sin dos de las variables, y
  // el cuadro le decía que el jugador no tenía el test. El rótulo ahora vale para los dos casos y es la frase de debajo la que dice cuál es.
  { clave: 'sin-sl', titulo: 'Not measured', banda: null, orden: 0 },
  { clave: 'ninguna', titulo: 'No appreciable asymmetry', banda: 'verde', orden: 1 },
  { clave: 'dominancia', titulo: 'Dominance, no deficit', banda: 'amarillo', orden: 2 },
  { clave: 'compensacion', titulo: 'Possible compensation', banda: 'amarillo', orden: 3 },
  { clave: 'solo-unilateral', titulo: 'SL CMJ only', banda: 'amarillo', orden: 4 },
  // 27/12/2026: decía «Discrepante», en castellano, dentro de una interfaz en inglés. La guardia de idioma NO lo cazaba y se comprobó por qué:
  // es una palabra sola, sin acento ni partículas españolas, y el detector no puede distinguirla de un término inglés. Punto ciego honesto.
  { clave: 'discrepante', titulo: 'Conflicting direction', banda: 'naranja', orden: 5 },
  { clave: 'capacidad', titulo: 'Possible capacity deficit', banda: 'rojo', orden: 6 },
  { clave: 'consistente', titulo: 'Consistent asymmetry', banda: 'rojo', orden: 7 },
];
export const defVeredicto = (clave) => VEREDICTOS.find((v) => v.clave === clave) ?? null;

const pierna = (lado) => (lado === 'L' ? 'left' : lado === 'R' ? 'right' : null);
// Una asimetría cuenta como apreciable a partir de MOD HIGH, es decir, por encima de media + 0,5 SD de la plantilla. Por debajo de ahí no se
// distingue del error de medida de la propia prueba (CV de 3,7 a 13,7 % en Bishop 2019), así que llamarla asimetría sería inventar una señal.
const apreciable = (banda) => banda !== null && banda !== undefined && banda !== 'normal';

const pc = (x) => `${nf(Math.abs(x), 1)} %`;

// La trampa que destapan sus propios datos (jugador real, 4/12/2026): una medida con 13 % de asimetría en el CMJ y 15,8 % en el SL CMJ salía como
// «posible compensación», porque 13 % es MOD HIGH entre los CMJ de la plantilla mientras que 15,8 % es corriente entre los SL CMJ. La CLASIFICACIÓN
// es correcta y es justamente lo que hay que hacer —Cabarkapa 2025 demuestra que las dos pruebas dan magnitudes sistemáticamente distintas, así que
// comparar porcentajes brutos entre ellas es un error—, pero la FRASE daba a entender que el porcentaje del unilateral era menor, y no lo era.
// Cuando el bruto va al revés que la clasificación, se dice. Callarlo sería dejar que la frase afirme algo que el número no sostiene.
function notaEscala(cmj, sl, menorEsperado) {
  const a = Math.abs(cmj?.pct), b = Math.abs(sl?.pct);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return '';
  const contradice = menorEsperado === 'sl' ? b >= a : a >= b;
  if (!contradice) return '';
  return ` Note: in raw percentage the unilateral is not the smaller one (CMJ ${pc(a)} vs SL CMJ ${pc(b)}). What differs is each test's own reference, with its own asymmetry scale; raw values from the two tests are not comparable.`;
}

// El veredicto de una medida. `cmj` y `sl` = { pct, banda, lado }. `nivel` = lo que devuelve nivelPiernaBaja para esa medida en el SL CMJ.
export function veredictoMedida({ cmj, sl, nivel, sesionSl = null } = {}) {
  const hayC = Number.isFinite(cmj?.pct), hayS = Number.isFinite(sl?.pct);
  // 29/12/2026 — DOS AUSENCIAS QUE NO SON LA MISMA. Que no haya nada en el lado unilateral puede ser porque el jugador no tenga ninguna sesión de
  // SL CMJ, o porque la tenga y esa medida concreta no venga en ella. Antes las dos decían «No SL CMJ for this player», que en el segundo caso es
  // falso y manda a buscar un problema que no existe. `sesionSl` es la sesión que el cuadro está comparando: si la hay, el jugador tiene el test.
  if (!hayS) {
    if (!hayC) return { clave: 'sin-sl', lectura: 'No data in either test.' };
    return { clave: 'sin-sl', lectura: sesionSl?.date
      ? `This measure is not in the SL CMJ session being compared (${fmtDay(sesionSl.date)}), so compensation cannot be separated from capacity. The player does have SL CMJ: it is this measure that is missing from that session.`
      : 'No SL CMJ for this player to compare against, so compensation cannot be separated from capacity.' };
  }
  const altaC = hayC && apreciable(cmj.banda), altaS = apreciable(sl.banda);
  const mismoLado = cmj?.lado && sl?.lado && cmj.lado === sl.lado;
  const pBaja = pierna(nivel?.lado);
  const situacion = nivel?.clave === 'bajo' ? `and that leg is below La Liga` : nivel?.clave === 'alto' ? `but that leg is above La Liga` : nivel?.clave === 'medio' ? `and that leg is at the La Liga mean` : null;

  if (!altaC && !altaS) {
    return { clave: 'ninguna', lectura: 'Neither test exceeds the La Liga mean + 0,5 SD: there is no asymmetry to interpret.' };
  }
  if (altaC && !altaS) {
    return { clave: 'compensacion', lectura: `Stands out in the bilateral jump (towards the ${pierna(cmj.lado) ?? '—'}) and not in the unilateral, where its asymmetry is common in La Liga. Consistent with a compensatory strategy: the leg produces when measured alone but is not used the same way in the bilateral jump.${notaEscala(cmj, sl, 'sl')}` };
  }
  if (!altaC && altaS) {
    if (nivel?.clave === 'bajo') return { clave: 'capacidad', lectura: `The asymmetry stands out when each leg is measured separately and not in the bilateral jump${pBaja ? `; the ${pBaja} leg is the low one ${situacion}` : ''}. Consistent with a capacity deficit that the bilateral jump masks, because the other leg compensates.${notaEscala(cmj, sl, 'cmj')}` };
    if (nivel?.clave) return { clave: 'dominancia', lectura: `The asymmetry appears only in the unilateral${pBaja ? `, with the ${pBaja} leg below the other` : ''}, but that leg ${nivel.clave === 'alto' ? 'is above La Liga' : 'is at the La Liga mean'}. This is between-leg dominance and not a deficit: the low leg is not below La Liga.` };
    return { clave: 'solo-unilateral', lectura: `The asymmetry appears only in the unilateral. The low leg could not be placed against La Liga${nivel?.razon ? ` (${nivel.razon.toLowerCase()})` : ''}, so a deficit cannot be told apart from dominance.` };
  }
  if (!mismoLado) {
    return { clave: 'discrepante', lectura: `Both tests show an appreciable asymmetry but point to DIFFERENT legs (CMJ towards the ${pierna(cmj.lado) ?? '—'}, SL CMJ towards the ${pierna(sl.lado) ?? '—'}). Not interpreted: this is the pattern the literature attributes to task specificity, and both measures should be repeated before concluding anything.` };
  }
  return { clave: 'consistente', lectura: `Both tests agree in appreciable magnitude and in leg (${pierna(cmj.lado) ?? '—'})${pBaja && nivel?.clave ? `, ${situacion}` : ''}. This is the most consistent of the five possible patterns${nivel?.clave === 'bajo' ? ' and the one that best supports a capacity-deficit reading.' : '.'}` };
}

// El cuadro entero. `filas` = una por medida, ya con las dos asimetrías, sus bandas y los valores de plantilla:
//   { clave, def, variable, cmj: { pct, banda, lado }, sl: { L, R, pct, banda, lado, fecha }, valoresPlantillaSl, direccion }
// 24/12/2026 — La frase del aterrizaje. En el salto unilateral esa fila ya no mide la fuerza cruda sino la fuerza POR CENTÍMETRO SALTADO, y conviene
// decir por qué cuando el jugador tiene además una diferencia de altura entre piernas: es justo el caso en el que las dos lecturas discrepan.
// Sale solo cuando hay algo que explicar, no en cada fila.
export function fraseAterrizaje({ clave, variableSl, asimAltura = null }) {
  if (clave !== 'fuerza-aterrizaje' || !/per\s*cm\s*jumped/i.test(String(variableSl?.name ?? ''))) return null;
  if (!Number.isFinite(asimAltura) || Math.abs(asimAltura) < 5) return null;
  const pierna = asimAltura > 0 ? 'right' : 'left';
  return `The ${pierna} leg also jumps ${nf(Math.abs(asimAltura), 1)} % higher, so it lands from higher up. This row divides landing force by the height each leg jumped, `
    + 'so what it shows is the landing itself and not the drop it came from.';
}

export function compararSaltos({ filas = [], umbralSd = UMBRAL_NIVEL_SD, sesionSl = null } = {}) {
  const salida = (filas ?? []).map((f) => {
    const nivel = nivelPiernaBaja({ L: f.sl?.L, R: f.sl?.R, valores: f.valoresPlantillaSl ?? [], direccion: f.direccion, umbralSd });
    const v = veredictoMedida({ cmj: f.cmj, sl: f.sl, nivel, sesionSl });
    return { ...f, nivel, ...v, def_veredicto: defVeredicto(v.clave) };
  });
  const cuenta = (c) => salida.filter((x) => x.clave === c).length;
  return {
    filas: salida,
    conSl: salida.filter((x) => x.clave !== 'sin-sl').length,
    compensacion: cuenta('compensacion'),
    capacidad: cuenta('capacidad'),
    consistente: cuenta('consistente'),
    discrepante: cuenta('discrepante'),
    dominancia: cuenta('dominancia'),
    ninguna: cuenta('ninguna'),
  };
}

// Una frase que resuma el cuadro, para quien no quiera leer las cinco filas. Solo afirma lo que ha contado.
export function resumenComparacion(r) {
  if (!r || !r.filas.length) return 'No measures to compare.';
  if (!r.conSl) return 'This player has no SL CMJ to compare the CMJ against, so compensation cannot be separated from capacity.';
  const partes = [];
  if (r.consistente) partes.push(`${r.consistente} with appreciable asymmetry in BOTH tests and the same leg`);
  if (r.capacidad) partes.push(`${r.capacidad} consistent with a capacity deficit`);
  if (r.compensacion) partes.push(`${r.compensacion} consistent with compensation`);
  if (r.dominancia) partes.push(`${r.dominancia} with dominance and no deficit`);
  if (r.discrepante) partes.push(`${r.discrepante} with the two tests pointing to different legs`);
  if (!partes.length) return `None of the ${r.conSl} measures compared exceeds the La Liga mean + 0,5 SD in either test.`;
  return `Of the ${r.conSl} measures compared: ${partes.join(', ')}.`;
}

// ---------- Emparejar las dos sesiones ----------

const dias = (a, b) => Math.abs(Date.parse(b) - Date.parse(a)) / 86400000;

// La sesión de SL CMJ que se compara con una fecha de CMJ dada: la MÁS PRÓXIMA en el tiempo, no la última. Si la última de SL CMJ es de hace un año y
// hay otra de la misma semana que el CMJ, la buena es la de la misma semana.
// No hay tope: lo único que impide comparar es que no haya ninguna sesión de SL CMJ, o que falte la fecha del CMJ. Lo demás se compara y se avisa.
export function emparejarConCmj({ fechaCmj, sesionesSl = [], diasAviso = DIAS_AVISO } = {}) {
  const cand = (sesionesSl ?? []).filter((s) => s?.date).map((s) => ({ sesion: s, dias: dias(fechaCmj, s.date) })).filter((x) => Number.isFinite(x.dias));
  if (!fechaCmj || !cand.length) return { sesion: null, dias: null, dentro: false, lejos: false, razon: !fechaCmj ? 'No CMJ date.' : 'This player has no SL CMJ sessions.' };
  const mejor = cand.sort((a, b) => a.dias - b.dias || String(a.sesion.date).localeCompare(String(b.sesion.date)))[0];
  const d = Math.round(mejor.dias);
  return { sesion: mejor.sesion, dias: d, dentro: true, lejos: d > diasAviso, aviso: d > diasAviso ? avisoDistancia(d) : null, razon: null };
}

// El aviso, escrito para que valga igual a los 45 días que a los 400: dice la distancia en las unidades que se entienden y qué significa.
export function avisoDistancia(d) {
  if (!Number.isFinite(d)) return null;
  const cuanto = d >= 365 ? `${(d / 365.25).toFixed(1)} years` : d >= 60 ? `${Math.round(d / 30.4)} months` : `${d} days`;
  return `There are ${d} days (${cuanto}) between the CMJ and the SL CMJ. They need not reflect the same state of the player: the comparison is shown anyway, but the gap between them is yours to weigh.`;
}

// ---------- Qué variable del SL CMJ corresponde a cada asimetría del CMJ ----------

// Las cinco asimetrías del CMJ llegan de VALD ya calculadas sobre una medida; en el SL CMJ esa MISMA medida llega por pierna, y la asimetría la
// calcula el dashboard. Aquí se declara la correspondencia. Se busca por NOMBRE con una expresión regular tolerante a espacios, igual que hace
// ASIMETRIAS_CMJ en cohen.js, porque los ids cambian de una base a otra y el nombre es el que escribe el fichero de VALD.
// Nota sobre «PEAK LANDING FORCE / BM»: en el SL CMJ llega relativa al peso corporal y en el CMJ la asimetría viene sobre newtons. No importa:
// dividir las DOS piernas por el mismo peso no cambia el porcentaje de asimetría (está comprobado en las pruebas). Lo que sí cambia es la escala del
// valor absoluto, y por eso la pierna baja se compara con la plantilla del SL CMJ y nunca con la del CMJ.
export const PAREJAS_SL = [
  { clave: 'ecc-decel-rfd', re: /^ecc\s*decel\s*rfd$/i, nombre: 'ECC DECEL RFD' },
  { clave: 'ecc-decel-impulso', re: /^ecc\s*decel(eration)?\s*impulse$/i, nombre: 'ECC DECELERATION IMPULSE' },
  { clave: 'con-impulso-100', re: /^con\s*impulse\s*100\s*ms$/i, nombre: 'CON IMPULSE 100ms' },
  { clave: 'con-impulso', re: /^con\s*impulse$/i, nombre: 'CON IMPULSE' },
  // 24/12/2026: del lado del SL CMJ, el aterrizaje ya no es la fuerza cruda sino la fuerza POR CENTÍMETRO SALTADO (artículo de Aspetar, decisión del
  // usuario). Se admite el nombre viejo como respaldo: una base que todavía no haya recibido la semilla 30 sigue emparejando con la cruda en vez de
  // dejar la fila vacía. Lo que esta fila compara sigue siendo «¿es apreciable el aterrizaje en cada prueba?», pero conviene saber que del lado del
  // CMJ es la asimetría cruda —ahí no hay datos por pierna para construir el índice— y del lado del SL CMJ es el índice.
  { clave: 'fuerza-aterrizaje', re: /^(landing\s*force\s*per\s*cm\s*jumped|peak\s*landing\s*force(\s*\/\s*bm)?)$/i, nombre: 'LANDING FORCE PER CM JUMPED', prefiere: /^landing\s*force\s*per\s*cm\s*jumped$/i },
];
export const parejaSlDe = (clave) => PAREJAS_SL.find((p) => p.clave === clave) ?? null;
// La variable del catálogo del SL CMJ que corresponde a una asimetría del CMJ. Si el usuario no importa esa medida, devuelve null y la fila sale
// como «sin SL CMJ» en lugar de desaparecer: que falte un dato es información.
export function variableSlDe(clave, variables = []) {
  const p = parejaSlDe(clave);
  if (!p) return null;
  const vivas = (variables ?? []).filter((v) => !v.archived);
  // Con dos candidatas, gana la preferida: el índice sustituye a la cruda, no convive con ella.
  return (p.prefiere ? vivas.find((v) => p.prefiere.test(String(v.name ?? '').trim())) : null)
    ?? vivas.find((v) => p.re.test(String(v.name ?? '').trim())) ?? null;
}

// Banda de Cohen de una asimetría del SL CMJ. Se calcula con las MISMAS reglas que la del CMJ (media y SD de la plantilla en esa misma medida, el
// jugador incluido), pero con la plantilla del SL CMJ: una asimetría del 10 % no significa lo mismo en las dos pruebas, y mezclar las dos referencias
// haría que el cuadro comparase peras con manzanas. En los datos del usuario la asimetría media del SL CMJ es mayor que la del CMJ en 4 de las 5
// medidas, así que la diferencia no es teórica.
export function bandaSl(pct, bandas) {
  return bandaDe(Number.isFinite(pct) ? Math.abs(pct) : null, bandas);
}

export const NOTA_COMPARACION = 'The two tests are not interchangeable: in La Liga they agree on side little more than by chance (Kappa 0,00 to 0,19 over 49 players), as in the literature. That is why they are read together rather than one instead of the other. Verdicts are conditional: the pattern is consistent with that reading, it does not prove it.';
export const FUENTES_COMPARACION = [
  { texto: 'Cabarkapa D, Cabarkapa DV, Fry AC (2025). Inter-limb asymmetries in professional male basketball and volleyball players: bilateral vs. unilateral jump comparison. Int Biomech 12(1):28-34.', doi: '10.1080/23335432.2025.2554589' },
  { texto: 'Bishop C y cols. (2020). Comparing the magnitude and direction of asymmetry during the squat, countermovement and drop jump tests in elite youth female soccer players. J Sports Sci 38(11-12):1296-1303.', doi: '10.1080/02640414.2019.1649525' },
  { texto: 'Bishop C y cols. (2019). Using unilateral strength, power and reactive strength tests to detect the magnitude and direction of asymmetry: a test-retest design. Sports (Basel) 7(3):58.', doi: '10.3390/sports7030058' },
  { texto: 'Orishimo KF y cols. (2025). Countermovement jump inefficiency is mostly independent of quadriceps weakness in athletes returning to sport after ACL reconstruction. J Strength Cond Res 39(5):562-569.', doi: '10.1519/JSC.0000000000005066' },
];


// ---------- Las filas de la comparación, en UN solo sitio (27/12/2026) ----------
//
// Este cuerpo vivía dentro del panel del CMJ. Lo usan ahora DOS pantallas —ese panel y la pestaña Déficits— y copiarlo habría creado dos
// definiciones del mismo veredicto, que es exactamente lo que este proyecto ya ha pagado otras veces con el criterio de «déficit» y con el nombre
// de la referencia. Ni una cuenta cambia respecto a lo que había: es el mismo código, con sus entradas por parámetro en lugar de por cierre.
//
// `perfil` es el de `perfilAsimetriasCmj` (el lado bilateral, ya con sus bandas); el resto describe el SL CMJ del jugador.
export function filasComparacion({ perfil, variablesSl = [], sesionesSl = [], sesionPar = null, playersById = {}, minN } = {}) {
  // La asimetría de altura del salto unilateral: hace falta para explicar la fila del aterrizaje, que desde el 24/12/2026 va por centímetro saltado.
  const vAltura = variablesSl.find((v) => !v.archived && /^jh\s*\(imp-mom\)$/i.test(String(v.name ?? '').trim())) ?? null;
  const asimAltura = vAltura && sesionPar ? asymmetryPct(sesionPar.values?.[vAltura.id]?.L, sesionPar.values?.[vAltura.id]?.R) : null;
  return (perfil?.filas ?? []).map((x) => {
    const vSl = variableSlDe(x.def.clave, variablesSl);
    const L = vSl && sesionPar ? sesionPar.values?.[vSl.id]?.L : null;
    const R = vSl && sesionPar ? sesionPar.values?.[vSl.id]?.R : null;
    const pctSl = asymmetryPct(L, R);
    // Bandas del SL CMJ: la MISMA regla de Cohen, pero con la plantilla del SL CMJ. Una asimetría del 10 % no significa lo mismo en las dos pruebas.
    const nota = fraseAterrizaje({ clave: x.def.clave, variableSl: vSl, asimAltura });
    const refAsim = vSl ? entradasAsimetria({ sessions: sesionesSl, variable: vSl, players: playersById, basis: 'pa' }) : [];
    const bandasSl = bandasDe({ valores: refAsim.map((e) => e.value), minN });
    // Referencia POR PIERNA para situar la pierna baja: el Personal Average de cada jugador en cada pierna.
    const porPierna = vSl
      ? ['L', 'R'].flatMap((lado) => buildReference({ sessions: sesionesSl, variable: vSl, side: lado, players: playersById, basis: 'pa' }).map((e) => e.value))
      : [];
    return {
      clave: x.def.clave, def: x.def, variable: x.variable, variableSl: vSl, direccion: vSl?.direction ?? null, nota,
      cmj: { pct: x.pct, banda: x.banda, lado: x.lado, bandas: x.bandas },
      sl: { L, R, pct: pctSl, banda: bandaSl(pctSl, bandasSl), lado: !Number.isFinite(pctSl) || Math.abs(pctSl) < 0.05 ? '' : pctSl > 0 ? 'R' : 'L', bandas: bandasSl, n: refAsim.length },
      valoresPlantillaSl: porPierna,
    };
  });
}

// Los veredictos que NO son verdes, que son los que el usuario quiere ver en Déficits y en la propuesta de intervención (decisión del 27/12/2026:
// los tres amarillos y los dos rojos). `sin-sl` y `ninguna` se quedan fuera: el primero no es un hallazgo sino la ausencia de la prueba, y el
// segundo dice justamente que no hay nada que mirar. El naranja «Conflicting direction» tampoco entra, por decisión suya.
export const VEREDICTOS_HALLAZGO = ['dominancia', 'compensacion', 'solo-unilateral', 'capacidad', 'consistente'];
export const esHallazgoVeredicto = (clave) => VEREDICTOS_HALLAZGO.includes(clave);


// Las entradas del perfil de asimetrías del CMJ: una por variable de Cohen, con el valor del jugador y los de la plantilla para las bandas.
export function entradasCohenCmj({ test, catalog, sessions, refData }) {
  const playersById = Object.fromEntries((refData?.players ?? []).map((p) => [p.id, p]));
  const vars = catalog.variables
    .filter((v) => v.testId === test.id && !v.archived && esAsimetriaCmjDeCohen(v))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  return vars.map((v) => {
    const mio = asimetriaCalculada(sessions, v, 'last');
    const ref = refData ? entradasAsimetriaCalculada({ sessions: refData.sessions, variable: v, players: playersById, basis: 'pa' }) : [];
    return { variable: v, pct: mio?.value ?? null, fecha: mio?.date ?? null, valores: ref.map((e) => e.magnitud), nRef: ref.length };
  });
}


/**
 * Los veredictos del cuadro CMJ vs SL CMJ de un jugador, de extremo a extremo (27/12/2026).
 *
 * Existe para que la pestaña Déficits y la propuesta de intervención puedan usarlos sin repetir el montaje que hace el panel del CMJ. Recibe lo que
 * `cargarDatosDeficits` YA tiene cargado —el catálogo y los `refs`, que son pares [test, refData] con las sesiones ya expandidas—, así que no abre
 * la base de datos ni vuelve a leer nada: solo calcula.
 *
 * Devuelve `null` cuando no hay CMJ o no hay asimetrías de Cohen que mirar. Sin SL CMJ devuelve el resto igualmente: el veredicto de cada medida
 * será «No SL CMJ», que es información y no un error.
 */
export function veredictosDeSaltos({ catalog, refs = [], playerId, minN = null } = {}) {
  const buscar = (nombre) => refs.find(([t]) => mismoTest(t?.name, nombre)) ?? null;
  const parCmj = buscar('CMJ');
  if (!parCmj || !catalog) return null;
  const [testCmj, refCmj] = parCmj;
  const n = Number.isFinite(minN) ? minN : (refCmj?.minN ?? MIN_N_DEFAULT);
  const mias = (refCmj.sessions ?? []).filter((s) => s.playerId === playerId);
  const entradas = entradasCohenCmj({ test: testCmj, catalog, sessions: mias, refData: refCmj });
  if (!entradas.length) return null;
  const perfil = perfilAsimetriasCmj({ entradas, minN: n });
  if (!perfil.filas.length) return null;

  const parSl = buscar('SL CMJ');
  const sesionesSl = parSl ? (parSl[1].sessions ?? []) : [];
  const variablesSl = parSl ? (catalog.variables ?? []).filter((v) => v.testId === parSl[0].id && !v.archived) : [];
  // Los sintéticos quedan fuera de la referencia, como en el resto del dashboard.
  const playersById = Object.fromEntries((refCmj.players ?? []).filter((p) => !p.synthetic).map((p) => [p.id, p]));
  const fechaCmj = [...new Set(perfil.filas.map((x) => x.fecha).filter(Boolean))].sort().pop() ?? null;
  const par = emparejarConCmj({ fechaCmj, sesionesSl: sesionesSl.filter((s) => s.playerId === playerId) });
  const filas = filasComparacion({ perfil, variablesSl, sesionesSl, sesionPar: par.sesion, playersById, minN: n });
  const comparacion = compararSaltos({ filas, sesionSl: par.sesion });
  // Solo lo que el usuario quiere ver fuera del cuadro: los tres amarillos y los dos rojos, con su medida y su pierna.
  const hallazgos = (comparacion?.filas ?? [])
    .filter((f) => esHallazgoVeredicto(f.clave))
    .map((f) => ({ clave: f.clave, def: defVeredicto(f.clave), variable: f.variable, variableSl: f.variableSl, lectura: f.lectura, fila: f }));
  return { testCmj, perfil, par, filas, comparacion, hallazgos };
}
