// asimetria-contexto.js (23/12/2026) — EL CONTEXTO DE UNA ASIMETRÍA, EN UN SOLO SITIO.
//
// Una barra de asimetría sola no contesta las dos preguntas que de verdad importan, y las contesta cada una con un dato distinto:
//
//   1. «¿Esto es real?»  → el SUELO DE RUIDO de la propia asimetría. Si mides al mismo jugador el lunes y el jueves sin que pase nada
//      entre medias, la cifra no sale igual: la plataforma tiene su margen y el jugador también. Si la asimetría de hoy cabe dentro de
//      ese margen, no se distingue del error de medición. Se calcula SOBRE LA ASIMETRÍA (`ruidoDerivado`) y no sumando el error de cada
//      pierna, porque los errores de las dos piernas están correlacionados —un día malo lo es para las dos— y sumarlos mentiría.
//
//   2. «¿Es grande en esta plantilla?» → los percentiles de la asimetría CON SIGNO de todos los jugadores en esa variable, que es lo que
//      dibuja las bandas de fondo, y la BANDA DE COHEN, que es lo que decide el color.
//
// Decisión de diseño (23/12/2026). La intensidad del color NO se inventa aquí: sale de la banda de Cohen, que el dashboard ya calcula y
// que el usuario ya usa en las tablas. Si la intensidad tuviera un umbral propio, el gráfico podría pintar «fuerte» una asimetría que la
// tabla de al lado llama normal, y el usuario tendría dos veredictos del mismo número. El color es el lado (azul izquierda, naranja
// derecha, los reservados de siempre) y la intensidad es el grado que ya existe. Nada más.
import { asimetriaLR, isAsymVariable, esDiferenciaAbsoluta } from './catalogo.js';
import { valoresAsimetriaPlantilla } from './percentiles.js';
import { ruidoDerivado, MIN_PAREJAS } from './ruido.js';

// El mismo mínimo de jugadores que el usuario fijó para los percentiles (D52). Por debajo no se dibuja banda: una banda hecha con seis
// jugadores parece un dato y no lo es.
export const MIN_JUGADORES = 10;

export const NIVELES = ['ruido', 'normal', 'mod-alta', 'alta'];

// ---------- La asimetría de UNA sesión, con signo ----------
//
// `ruidoDerivado` necesita saber calcular la asimetría de una sesión suelta, y este módulo no puede tener su propia definición de
// «asimetría»: la coge del catálogo, que es donde vive. Para las variables que VALD ya trae calculadas, el valor está en el lado 'S'.
export function asimetriaDeSesion(variable, s) {
  if (!s || !variable) return null;
  if (s.status && s.status !== 'valid') return null;
  const v = s.values?.[variable.id];
  if (!v) return null;
  if (isAsymVariable(variable)) return Number.isFinite(v.S) ? v.S : null;
  const x = asimetriaLR(variable, v.L, v.R);
  return Number.isFinite(x) ? x : null;
}

// ---------- Percentiles de la plantilla, con signo ----------
export function cortesPlantilla(valores, minN = MIN_JUGADORES) {
  const xs = (valores ?? []).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const n = xs.length;
  if (n < minN) return { n, cortes: null, suficiente: false, razon: `Hacen falta ${minN} jugadores con las dos piernas medidas y hay ${n}.`,
      razonEn: `it needs ${minN} players with both legs measured and there ${n === 1 ? 'is' : 'are'} ${n}.` };
  // Percentil por interpolación lineal, el mismo criterio que el resto del dashboard.
  const q = (p) => { const i = (n - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return lo === hi ? xs[lo] : xs[lo] + (xs[hi] - xs[lo]) * (i - lo); };
  return { n, cortes: [q(0.05), q(0.25), q(0.5), q(0.75), q(0.95)], suficiente: true, razon: null, razonEn: null };
}

// ---------- Todo el contexto de una variable ----------
//
// `cohen` entra desde fuera (ya calculado por `asimetriaCohen`) en lugar de calcularse aquí: así el grado del gráfico y el de la tabla son
// literalmente el mismo objeto y no pueden divergir.
export function contextoAsimetria({ sessions, variable, players, histories = {}, basis = 'pa', from = null, to = null, protocolId, puerta = null, minN = MIN_JUGADORES, ruido: ruidoDado = undefined }) {
  const valores = valoresAsimetriaPlantilla({ sessions, variable, players, histories, basis, from, to, protocolId, puerta });
  const plantilla = cortesPlantilla(valores, minN);
  // El suelo de ruido de las asimetrías ya se calcula una sola vez por test en `useRefData` (recorrerlo por variable costaría N veces lo mismo).
  // Si quien llama lo trae, se usa; si no, se calcula aquí.
  const ruido = ruidoDado !== undefined ? ruidoDado : ruidoDerivado(sessions, { valorDe: (s) => asimetriaDeSesion(variable, s), testId: variable?.testId ?? null });
  return {
    variable,
    plantilla,
    ruido,
    // Por qué no hay suelo de ruido, cuando no lo hay. Un hueco sin explicación se lee como «no hay ruido», que es lo contrario de lo que pasa.
    razonRuido: ruido ? null : `No se puede establecer: hacen falta ${MIN_PAREJAS} parejas de sesiones del mismo jugador separadas por pocos días y este test no llega.`,
    unidad: esDiferenciaAbsoluta(variable) ? (variable?.unit ?? '') : '%',
  };
}

// ---------- Nivel de una asimetría concreta ----------
//
// Devuelve el lado y la intensidad. La intensidad es la banda de Cohen, con un escalón más por debajo: «no se distingue del ruido», que
// Cohen no puede ver porque Cohen compara jugadores entre sí y el ruido compara al jugador consigo mismo.
export function nivelDe(pct, { ruido = null, cohen = null } = {}) {
  if (!Number.isFinite(pct)) return null;
  const lado = pct < 0 ? 'L' : 'R';
  const mag = Math.abs(pct);
  if (ruido && Number.isFinite(ruido.mdc95) && mag <= ruido.mdc95) {
    return { lado, nivel: 'ruido', i: 0, razon: `Dentro del suelo de ruido del test (±${ruido.mdc95.toFixed(1)}): no se distingue del error de medición.` };
  }
  const banda = cohen?.banda ?? null;
  if (banda === 'alta') return { lado, nivel: 'alta', i: 3, razon: 'Por encima de la media de la plantilla más una desviación típica.' };
  if (banda === 'mod-alta') return { lado, nivel: 'mod-alta', i: 2, razon: 'Entre media y una desviación típica por encima de la media de la plantilla.' };
  if (banda === 'normal') return { lado, nivel: 'normal', i: 1, razon: 'Dentro de lo normal en esta plantilla.' };
  return { lado, nivel: 'normal', i: 1, razon: cohen?.razon ?? 'Sin grado de plantilla: muestra insuficiente.' };
}

// Clase CSS del color, que es la MISMA en los dos gráficos y en las insignias. El lado da el color y el nivel la intensidad.
export const claseNivel = (n) => (n ? `asim-${n.lado === 'L' ? 'izq' : 'der'}-${n.i}` : 'asim-sin');

// ---------- Qué referencia se dibuja (23/12/2026, decisión del usuario) ----------
//
// «Mis propias referencias cuando sea posible, y las de la Premier cuando no sea posible hacerlo con las mías.» Las propias van primero
// porque se recalculan solas y cubren todos los tests; la Premier entra donde la plantilla no llega al mínimo de jugadores, que hoy es el
// caso del Hop Test (6 jugadores) y del Drop Jump (8). Nunca se mezclan en la misma fila: o una o la otra, y el cuadro dice cuál.
export function referenciaDe(plantilla, premier) {
  if (plantilla?.suficiente && plantilla.cortes) return { cortes: plantilla.cortes, fuente: 'plantilla', n: plantilla.n };
  if (premier && premier.length === 5) return { cortes: premier, fuente: 'premier', n: null };
  return { cortes: null, fuente: null, n: plantilla?.n ?? 0, razonEn: plantilla?.razonEn ?? null };
}
