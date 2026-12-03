// grupo.js — «Evolución del grupo»: cómo ha cambiado la plantilla entre su primera y su última medición (3/12/2026). Lógica pura.
//
// DE DÓNDE SALE. El usuario trajo un informe que un compañero suyo redactó con los datos del primer y último CMJ de un grupo de jugadores
// («Evolució del CMJ», Girona FC, 16/10/2026) y pidió llevarlo a Team-Wide Analysis. Eligió los dos primeros apartados del informe: el contraste
// primero-contra-último y las pendientes individuales. Los modelos mixtos con controles quedan fuera a propósito: ver la nota de contrastes.js.
//
// LAS DOS PREGUNTAS, que no son la misma:
//   1) PRIMERO CONTRA ÚLTIMO. ¿El grupo acabó distinto de como empezó? Contraste apareado: cada jugador es su propio control, así que las
//      diferencias de nivel entre jugadores no estorban. Es el apartado 1 del informe.
//   2) PENDIENTES INDIVIDUALES. ¿Hay una tendencia sostenida, o solo dos fotos que por azar salieron distintas? Se ajusta una recta a TODAS las
//      fechas de cada jugador y se contrasta la pendiente media del grupo. Es el apartado 2. Un jugador puede acabar mejor que empezó y no tener
//      ninguna tendencia: dos fotos no distinguen una mejora de una buena mañana.
//
// LO QUE ESTO NO DICE, y conviene que esté escrito en el propio módulo: sin grupo de control, sin saber el punto de partida de cada jugador y sin
// la dosis de entrenamiento, un cambio del grupo NO se puede atribuir a lo que se hiciera entre las dos medidas. El propio informe lo dice en su
// apartado de límites, y es la frase más importante de todo el análisis.

import { contrasteApareado, contrasteContraCero, wilcoxon, fdrBH, pendiente, mediana, media, DIAS_POR_ANIO, NOTA_SIN_CONTROL, NOTA_FDR } from './contrastes.js';

export { NOTA_SIN_CONTROL, NOTA_FDR };

// Mínimos por defecto. Se pueden cambiar en la pantalla.
export const MIN_JUGADORES = 5;          // por debajo, un contraste de grupo no dice nada
export const MIN_FECHAS_PENDIENTE = 3;   // con dos fechas la «pendiente» es la recta que une dos puntos: no es una tendencia
export const MIN_DIAS_PENDIENTE = 90;    // y con un mes de seguimiento tampoco, aunque haya tres fechas

const dias = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;

// Días de seguimiento de cada jugador, para poder decir sobre qué periodo se está hablando.
export function seguimiento(jugadores) {
  const d = (jugadores ?? []).map((j) => {
    const f = (j.puntos ?? []).map((p) => p.fecha).filter(Boolean).sort();
    return f.length >= 2 ? dias(f[0], f[f.length - 1]) : null;
  }).filter((x) => Number.isFinite(x) && x >= 0);
  if (!d.length) return { n: 0, mediana: null, min: null, max: null };
  return { n: d.length, mediana: mediana(d), min: Math.min(...d), max: Math.max(...d) };
}

// ---------- 1) Primero contra último ----------

// Para cada jugador con al menos dos fechas: su primer valor y su último. El contraste es apareado, así que un jugador con una sola medida no
// entra (y se cuenta aparte, para poder decir cuántos se quedan fuera y por qué).
export function primeroUltimo(jugadores, { confianza = 0.95 } = {}) {
  const pares = [], fuera = [];
  for (const j of jugadores ?? []) {
    const p = (j.puntos ?? []).filter((x) => Number.isFinite(x.valor) && x.fecha).slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    if (p.length < 2) { fuera.push({ playerId: j.playerId, motivo: p.length ? 'una sola medición' : 'sin datos' }); continue; }
    pares.push({ playerId: j.playerId, antes: p[0].valor, despues: p[p.length - 1].valor, desde: p[0].fecha, hasta: p[p.length - 1].fecha, fechas: p.length });
  }
  const c = contrasteApareado(pares, { confianza });
  const dif = pares.map((x) => x.despues - x.antes);
  return {
    ...c, pares, fuera,
    inicial: media(pares.map((x) => x.antes)),
    final: media(pares.map((x) => x.despues)),
    wilcoxon: dif.length >= 2 ? wilcoxon(dif) : null,
    seguimiento: seguimiento(jugadores),
  };
}

// ---------- 2) Pendientes individuales ----------

// Una recta por jugador sobre TODAS sus fechas, con el tiempo en años, de modo que la pendiente se lee «por año». Luego se contrasta si la
// pendiente media del grupo es distinta de cero, y se da también la mediana, que es la que el informe destaca por ser menos sensible a un jugador
// con una recta disparatada.
export function pendientesIndividuales(jugadores, { minFechas = MIN_FECHAS_PENDIENTE, minDias = MIN_DIAS_PENDIENTE, confianza = 0.95 } = {}) {
  const ps = [], fuera = [];
  for (const j of jugadores ?? []) {
    const p = (j.puntos ?? []).filter((x) => Number.isFinite(x.valor) && x.fecha).slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    if (p.length < minFechas) { fuera.push({ playerId: j.playerId, motivo: `${p.length} fecha(s), hacen falta ${minFechas}` }); continue; }
    const span = dias(p[0].fecha, p[p.length - 1].fecha);
    if (!(span >= minDias)) { fuera.push({ playerId: j.playerId, motivo: `${Math.round(span)} días de seguimiento, hacen falta ${minDias}` }); continue; }
    const t0 = Date.parse(p[0].fecha);
    const r = pendiente(p.map((x) => ({ x: (Date.parse(x.fecha) - t0) / 86400000 / DIAS_POR_ANIO, y: x.valor })));
    if (Number.isFinite(r.pendiente)) ps.push({ playerId: j.playerId, pendiente: r.pendiente, r2: r.r2, fechas: p.length, dias: span });
  }
  const valores = ps.map((x) => x.pendiente);
  const c = contrasteContraCero(valores, { confianza });
  return {
    ...c, pendientes: ps, fuera,
    mediana: mediana(valores),
    positivas: valores.filter((x) => x > 0).length,
    wilcoxon: valores.length >= 2 ? wilcoxon(valores) : null,
  };
}

// ---------- Las dos cosas, para una lista de variables, con la corrección por comparaciones múltiples ----------

// `entradas` = [{ clave, etiqueta, unidad, direccion, jugadores: [{ playerId, puntos: [{ fecha, valor }] }] }]
// La corrección FDR se aplica DENTRO de cada familia y por separado: una para los cambios primero-último y otra para las pendientes. Es lo que
// hace el informe original, y es lo correcto: son dos preguntas distintas, no dieciséis contrastes de lo mismo.
export function evolucionGrupo(entradas, { minJugadores = MIN_JUGADORES, minFechas = MIN_FECHAS_PENDIENTE, minDias = MIN_DIAS_PENDIENTE, confianza = 0.95 } = {}) {
  const filas = (entradas ?? []).map((e) => {
    const pu = primeroUltimo(e.jugadores, { confianza });
    const pe = pendientesIndividuales(e.jugadores, { minFechas, minDias, confianza });
    return { ...e, pu, pe, suficientePu: pu.n >= minJugadores, suficientePe: pe.n >= minJugadores };
  });
  const qPu = fdrBH(filas.map((f) => (f.suficientePu ? f.pu.p : null)));
  const qPe = fdrBH(filas.map((f) => (f.suficientePe ? f.pe.p : null)));
  filas.forEach((f, i) => { f.pu.q = qPu[i]; f.pe.q = qPe[i]; });
  const todos = new Set();
  for (const e of entradas ?? []) for (const j of e.jugadores ?? []) if ((j.puntos ?? []).some((p) => Number.isFinite(p.valor))) todos.add(j.playerId);
  const medidas = (entradas ?? []).reduce((a, e) => a + (e.jugadores ?? []).reduce((b, j) => b + (j.puntos ?? []).filter((p) => Number.isFinite(p.valor)).length, 0), 0);
  const fechasPorJugador = new Map();
  for (const e of entradas ?? []) for (const j of e.jugadores ?? []) for (const p of j.puntos ?? []) if (p.fecha && Number.isFinite(p.valor)) {
    if (!fechasPorJugador.has(j.playerId)) fechasPorJugador.set(j.playerId, new Set());
    fechasPorJugador.get(j.playerId).add(p.fecha);
  }
  const sesiones = [...fechasPorJugador.values()].reduce((a, s) => a + s.size, 0);
  return {
    filas,
    jugadores: todos.size,
    sesiones,
    medidas,
    seguimiento: seguimiento([...fechasPorJugador].map(([playerId, f]) => ({ playerId, puntos: [...f].map((fecha) => ({ fecha })) }))),
    minJugadores, minFechas, minDias,
    conCambio: filas.filter((f) => f.suficientePu && Number.isFinite(f.pu.q) && f.pu.q < 0.05).length,
    conTendencia: filas.filter((f) => f.suficientePe && Number.isFinite(f.pe.q) && f.pe.q < 0.05).length,
  };
}

// Cómo leer cada fila en una frase, para que la tabla no necesite un manual. No dice «mejora»: dice si sube o baja, y si el contraste aguanta la
// corrección por comparaciones múltiples. La palabra «mejora» depende de la dirección de la variable, y eso lo pone la tabla con su color.
export function lecturaFila(f) {
  if (!f.suficientePu) return `Solo ${f.pu.n} jugador(es) con dos mediciones: hacen falta más para contrastar nada.`;
  if (f.pu.p === null) return f.pu.razon ?? 'No se puede contrastar.';
  const sentido = f.pu.cambio > 0 ? 'sube' : f.pu.cambio < 0 ? 'baja' : 'no cambia';
  const sig = Number.isFinite(f.pu.q) && f.pu.q < 0.05 ? 'y el contraste aguanta la corrección por comparaciones múltiples' : 'pero el contraste NO aguanta la corrección por comparaciones múltiples';
  const t = !f.suficientePe ? 'Sin jugadores suficientes para mirar la tendencia.'
    : Number.isFinite(f.pe.q) && f.pe.q < 0.05 ? 'La tendencia con todas las fechas apunta en el mismo sentido.'
      : 'La tendencia con todas las fechas no es concluyente, así que puede ser cosa de las dos fotos y no de un cambio sostenido.';
  return `El grupo ${sentido} entre la primera y la última medición ${sig}. ${t}`;
}
