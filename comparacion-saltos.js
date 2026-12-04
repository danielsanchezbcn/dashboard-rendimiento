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

import { bandaDe } from './cohen.js';
// La asimetría NO se vuelve a implementar aquí: se usa la del dashboard. Al escribir este módulo se le puso a una copia el mismo nombre que ya
// tenía `asimetriaLR` en catalogo.js, con `max(|L|,|R|)` en lugar de `max(L, R)`: dos definiciones distintas del mismo concepto bajo el mismo
// nombre, que es exactamente el fallo que costó caro en el bloque Déficits. Una sola definición en todo el dashboard (4/12/2026).
import { asymmetryPct } from './catalogo.js';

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
  if (!Number.isFinite(L) || !Number.isFinite(R)) return { ...base, razon: 'Faltan las dos piernas en el SL CMJ.' };
  if (direccion !== 'higher' && direccion !== 'lower') return { ...base, razon: 'La variable no tiene dirección definida en el catálogo, así que no se puede decir cuál es la pierna baja.' };
  // La pierna «baja» es la peor según la dirección de la variable, no la del número menor.
  const peorEsMenor = direccion === 'higher';
  const valor = peorEsMenor ? Math.min(L, R) : Math.max(L, R);
  const lado = (peorEsMenor ? (L <= R) : (L >= R)) ? 'L' : 'R';
  if (xs.length < 2) return { ...base, valor, lado, razon: 'Hace falta más de un valor de plantilla para calcular la desviación típica.' };
  const media = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - media) ** 2, 0) / (xs.length - 1));
  if (!(sd > 0)) return { ...base, valor, lado, media, sd, razon: 'Todas las piernas de la plantilla valen lo mismo: la desviación típica es 0.' };
  // z se orienta para que NEGATIVO sea siempre «peor», cualquiera que sea la dirección de la variable.
  const z = ((valor - media) / sd) * (peorEsMenor ? 1 : -1);
  const clave = z < -umbralSd ? 'bajo' : z > umbralSd ? 'alto' : 'medio';
  return { clave, valor, lado, media, sd, n: xs.length, z, direccion, razon: null };
}

// Los veredictos posibles, con el color con el que se pintan. El color NUNCA es el único canal: el título siempre se escribe.
// Se escriben en condicional a propósito (ver la cabecera): el patrón es compatible con esa lectura, no la demuestra.
export const VEREDICTOS = [
  { clave: 'sin-sl', titulo: 'Sin SL CMJ', banda: null, orden: 0 },
  { clave: 'ninguna', titulo: 'Sin asimetría apreciable', banda: 'verde', orden: 1 },
  { clave: 'dominancia', titulo: 'Dominancia, sin déficit', banda: 'amarillo', orden: 2 },
  { clave: 'compensacion', titulo: 'Posible compensación', banda: 'amarillo', orden: 3 },
  { clave: 'solo-unilateral', titulo: 'Solo en SL CMJ', banda: 'amarillo', orden: 4 },
  { clave: 'discrepante', titulo: 'Discrepante', banda: 'naranja', orden: 5 },
  { clave: 'capacidad', titulo: 'Posible déficit de capacidad', banda: 'rojo', orden: 6 },
  { clave: 'consistente', titulo: 'Asimetría consistente', banda: 'rojo', orden: 7 },
];
export const defVeredicto = (clave) => VEREDICTOS.find((v) => v.clave === clave) ?? null;

const pierna = (lado) => (lado === 'L' ? 'izquierda' : lado === 'R' ? 'derecha' : null);
// Una asimetría cuenta como apreciable a partir de MOD HIGH, es decir, por encima de media + 0,5 SD de la plantilla. Por debajo de ahí no se
// distingue del error de medida de la propia prueba (CV de 3,7 a 13,7 % en Bishop 2019), así que llamarla asimetría sería inventar una señal.
const apreciable = (banda) => banda !== null && banda !== undefined && banda !== 'normal';

const pc = (x) => `${Math.abs(x).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;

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
  return ` Ojo: en porcentaje bruto el unilateral no es el menor (CMJ ${pc(a)} frente a SL CMJ ${pc(b)}). Lo que cambia es la referencia de cada prueba, que tiene su propia escala de asimetría; los brutos de las dos pruebas no son comparables entre sí.`;
}

// El veredicto de una medida. `cmj` y `sl` = { pct, banda, lado }. `nivel` = lo que devuelve nivelPiernaBaja para esa medida en el SL CMJ.
export function veredictoMedida({ cmj, sl, nivel } = {}) {
  const hayC = Number.isFinite(cmj?.pct), hayS = Number.isFinite(sl?.pct);
  if (!hayS) return { clave: 'sin-sl', lectura: hayC ? 'No hay SL CMJ de este jugador con el que comparar, así que no se puede separar compensación de capacidad.' : 'No hay dato en ninguna de las dos pruebas.' };
  const altaC = hayC && apreciable(cmj.banda), altaS = apreciable(sl.banda);
  const mismoLado = cmj?.lado && sl?.lado && cmj.lado === sl.lado;
  const pBaja = pierna(nivel?.lado);
  const situacion = nivel?.clave === 'bajo' ? `y esa pierna está por debajo de la plantilla` : nivel?.clave === 'alto' ? `pero esa pierna está por encima de la plantilla` : nivel?.clave === 'medio' ? `y esa pierna está en la media de la plantilla` : null;

  if (!altaC && !altaS) {
    return { clave: 'ninguna', lectura: 'Ninguna de las dos pruebas pasa de media + 0,5 SD de la plantilla: no hay asimetría que interpretar.' };
  }
  if (altaC && !altaS) {
    return { clave: 'compensacion', lectura: `Destaca en el salto a dos piernas (hacia la ${pierna(cmj.lado) ?? '—'}) y no en el unilateral, donde su asimetría es corriente en esta plantilla. Compatible con una estrategia compensatoria: la pierna produciría cuando se la mide sola y no se usaría igual en el salto bilateral.${notaEscala(cmj, sl, 'sl')}` };
  }
  if (!altaC && altaS) {
    if (nivel?.clave === 'bajo') return { clave: 'capacidad', lectura: `La asimetría destaca al medir cada pierna por separado y no en el salto bilateral${pBaja ? `; la pierna ${pBaja} es la baja ${situacion}` : ''}. Compatible con un déficit de capacidad que el salto a dos piernas enmascara, porque la otra pierna compensa.${notaEscala(cmj, sl, 'cmj')}` };
    if (nivel?.clave) return { clave: 'dominancia', lectura: `La asimetría solo aparece en el unilateral${pBaja ? `, con la pierna ${pBaja} por debajo de la otra` : ''}, pero esa pierna ${nivel.clave === 'alto' ? 'está por encima de la plantilla' : 'está en la media de la plantilla'}. Es una dominancia entre piernas y no un déficit: la pierna baja no queda por debajo de la plantilla.` };
    return { clave: 'solo-unilateral', lectura: `La asimetría solo aparece en el unilateral. No se ha podido situar la pierna baja respecto de la plantilla${nivel?.razon ? ` (${nivel.razon.toLowerCase()})` : ''}, así que no se distingue un déficit de una dominancia.` };
  }
  if (!mismoLado) {
    return { clave: 'discrepante', lectura: `Las dos pruebas tienen asimetría apreciable pero apuntan a piernas DISTINTAS (CMJ hacia la ${pierna(cmj.lado) ?? '—'}, SL CMJ hacia la ${pierna(sl.lado) ?? '—'}). No se interpreta: es el patrón que la literatura asocia a la especificidad de la tarea, y conviene repetir las dos medidas antes de concluir nada.` };
  }
  return { clave: 'consistente', lectura: `Las dos pruebas coinciden en magnitud apreciable y en pierna (${pierna(cmj.lado) ?? '—'})${pBaja && nivel?.clave ? `, ${situacion}` : ''}. Es el patrón más consistente de los cinco posibles${nivel?.clave === 'bajo' ? ' y el que más sostiene la lectura de déficit de capacidad.' : '.'}` };
}

// El cuadro entero. `filas` = una por medida, ya con las dos asimetrías, sus bandas y los valores de plantilla:
//   { clave, def, variable, cmj: { pct, banda, lado }, sl: { L, R, pct, banda, lado, fecha }, valoresPlantillaSl, direccion }
export function compararSaltos({ filas = [], umbralSd = UMBRAL_NIVEL_SD } = {}) {
  const salida = (filas ?? []).map((f) => {
    const nivel = nivelPiernaBaja({ L: f.sl?.L, R: f.sl?.R, valores: f.valoresPlantillaSl ?? [], direccion: f.direccion, umbralSd });
    const v = veredictoMedida({ cmj: f.cmj, sl: f.sl, nivel });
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
  if (!r || !r.filas.length) return 'No hay medidas que comparar.';
  if (!r.conSl) return 'Este jugador no tiene SL CMJ con el que comparar el CMJ, así que no se puede separar compensación de capacidad.';
  const partes = [];
  if (r.consistente) partes.push(`${r.consistente} con asimetría apreciable en las DOS pruebas y la misma pierna`);
  if (r.capacidad) partes.push(`${r.capacidad} compatible${r.capacidad === 1 ? '' : 's'} con un déficit de capacidad`);
  if (r.compensacion) partes.push(`${r.compensacion} compatible${r.compensacion === 1 ? '' : 's'} con una compensación`);
  if (r.dominancia) partes.push(`${r.dominancia} con dominancia sin déficit`);
  if (r.discrepante) partes.push(`${r.discrepante} con las dos pruebas señalando piernas distintas`);
  if (!partes.length) return `Ninguna de las ${r.conSl} medidas comparadas pasa de media + 0,5 SD de la plantilla en ninguna de las dos pruebas.`;
  return `De las ${r.conSl} medidas comparadas: ${partes.join(', ')}.`;
}

// ---------- Emparejar las dos sesiones ----------

const dias = (a, b) => Math.abs(Date.parse(b) - Date.parse(a)) / 86400000;

// La sesión de SL CMJ que se compara con una fecha de CMJ dada: la MÁS PRÓXIMA en el tiempo, no la última. Si la última de SL CMJ es de hace un año y
// hay otra de la misma semana que el CMJ, la buena es la de la misma semana.
// No hay tope: lo único que impide comparar es que no haya ninguna sesión de SL CMJ, o que falte la fecha del CMJ. Lo demás se compara y se avisa.
export function emparejarConCmj({ fechaCmj, sesionesSl = [], diasAviso = DIAS_AVISO } = {}) {
  const cand = (sesionesSl ?? []).filter((s) => s?.date).map((s) => ({ sesion: s, dias: dias(fechaCmj, s.date) })).filter((x) => Number.isFinite(x.dias));
  if (!fechaCmj || !cand.length) return { sesion: null, dias: null, dentro: false, lejos: false, razon: !fechaCmj ? 'No hay fecha del CMJ.' : 'Este jugador no tiene sesiones de SL CMJ.' };
  const mejor = cand.sort((a, b) => a.dias - b.dias || String(a.sesion.date).localeCompare(String(b.sesion.date)))[0];
  const d = Math.round(mejor.dias);
  return { sesion: mejor.sesion, dias: d, dentro: true, lejos: d > diasAviso, aviso: d > diasAviso ? avisoDistancia(d) : null, razon: null };
}

// El aviso, escrito para que valga igual a los 45 días que a los 400: dice la distancia en las unidades que se entienden y qué significa.
export function avisoDistancia(d) {
  if (!Number.isFinite(d)) return null;
  const cuanto = d >= 365 ? `${(d / 365.25).toFixed(1).replace('.', ',')} años` : d >= 60 ? `${Math.round(d / 30.4)} meses` : `${d} días`;
  return `Entre el CMJ y el SL CMJ hay ${d} días (${cuanto}). No tienen por qué reflejar el mismo estado del jugador: la comparación se muestra igualmente, pero el tiempo que hay en medio lo valoras tú.`;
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
  { clave: 'fuerza-aterrizaje', re: /^peak\s*landing\s*force(\s*\/\s*bm)?$/i, nombre: 'PEAK LANDING FORCE / BM' },
];
export const parejaSlDe = (clave) => PAREJAS_SL.find((p) => p.clave === clave) ?? null;
// La variable del catálogo del SL CMJ que corresponde a una asimetría del CMJ. Si el usuario no importa esa medida, devuelve null y la fila sale
// como «sin SL CMJ» en lugar de desaparecer: que falte un dato es información.
export function variableSlDe(clave, variables = []) {
  const p = parejaSlDe(clave);
  if (!p) return null;
  return (variables ?? []).find((v) => !v.archived && p.re.test(String(v.name ?? '').trim())) ?? null;
}

// Banda de Cohen de una asimetría del SL CMJ. Se calcula con las MISMAS reglas que la del CMJ (media y SD de la plantilla en esa misma medida, el
// jugador incluido), pero con la plantilla del SL CMJ: una asimetría del 10 % no significa lo mismo en las dos pruebas, y mezclar las dos referencias
// haría que el cuadro comparase peras con manzanas. En los datos del usuario la asimetría media del SL CMJ es mayor que la del CMJ en 4 de las 5
// medidas, así que la diferencia no es teórica.
export function bandaSl(pct, bandas) {
  return bandaDe(Number.isFinite(pct) ? Math.abs(pct) : null, bandas);
}

export const NOTA_COMPARACION = 'Las dos pruebas no son intercambiables: en esta plantilla coinciden en la pierna poco más que por azar (Kappa 0,00 a 0,19 sobre 49 jugadores), igual que en la literatura. Por eso se miran juntas y no una en lugar de la otra. Los veredictos van en condicional: el patrón es compatible con esa lectura, no la demuestra.';
export const FUENTES_COMPARACION = [
  { texto: 'Cabarkapa D, Cabarkapa DV, Fry AC (2025). Inter-limb asymmetries in professional male basketball and volleyball players: bilateral vs. unilateral jump comparison. Int Biomech 12(1):28-34.', doi: '10.1080/23335432.2025.2554589' },
  { texto: 'Bishop C y cols. (2020). Comparing the magnitude and direction of asymmetry during the squat, countermovement and drop jump tests in elite youth female soccer players. J Sports Sci 38(11-12):1296-1303.', doi: '10.1080/02640414.2019.1649525' },
  { texto: 'Bishop C y cols. (2019). Using unilateral strength, power and reactive strength tests to detect the magnitude and direction of asymmetry: a test-retest design. Sports (Basel) 7(3):58.', doi: '10.3390/sports7030058' },
  { texto: 'Orishimo KF y cols. (2025). Countermovement jump inefficiency is mostly independent of quadriceps weakness in athletes returning to sport after ACL reconstruction. J Strength Cond Res 39(5):562-569.', doi: '10.1519/JSC.0000000000005066' },
];
