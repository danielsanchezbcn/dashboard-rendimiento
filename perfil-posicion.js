// perfil-posicion.js — «Perfil por posición» (17/12/2026, encargo del usuario a partir de los paneles 4 y 5 de un gráfico de otro departamento).
// Lógica pura: sin DOM y sin base de datos, como composite.js.
//
// QUÉ ES. Para cada cualidad del COMPOSITE —y, al abrirla, para cada una de sus variables con peso— la distribución de la plantilla agrupada por
// POSICIÓN: un punto por jugador y la mediana de cada grupo. Responde a una pregunta que el dashboard no contestaba en ninguna pantalla: qué FORMA
// tiene cada posición, y en qué se aparta un jugador de los suyos.
//
// TRES DECISIONES, y el porqué de cada una:
//
// 1. NO HAY CLÚSTERES. El gráfico original descubría arquetipos con k-medias. Con ~25 jugadores y variables muy correlacionadas entre sí, esos
//    clústeres cambian de forma cada vez que entra un dato nuevo: el usuario vería «arquetipos» distintos cada semana sin que nadie haya cambiado de
//    cualidad. La posición es una agrupación que ya existe, que él conoce y que no se mueve.
//
// 2. LA ESCALA ES EL PERCENTIL, NO LA z. Decisión del usuario del 17/12/2026, sobre dos alternativas puestas por escrito. El dashboard habla en
//    percentiles de punta a punta (Normative Benchmarking, Déficits, COMPOSITE y los colores de banda); una escala z sería un segundo lenguaje
//    normativo para la misma idea. Lo que se dibuja es exactamente la puntuación que el COMPOSITE ya le da a ese jugador en esa cualidad, y el
//    percentil de La Liga que ya le da a esa variable: NO se recalcula nada aquí. Por eso el centro de la escala es 50.
//
// 3. PUNTOS, NO CAJAS. Una posición tiene cuatro u ocho jugadores. Un diagrama de caja sobre cinco datos dibuja cuartiles que no significan nada;
//    cinco puntos y su mediana enseñan lo mismo sin fingir precisión, y además dejan ver los huecos. Es el formato de tira (*strip plot*) que el
//    usuario dejó aparcado el 4/12/2026 con el encargo de comprobar si encaja cada vez que se añada un gráfico: aquí encaja, y sus tres pegas no
//    aplican —son pocos puntos, y el jugador destacado se distingue por forma, no por color—.
import { mediana, cuantil } from './contrastes.js';
import { claveDesc } from './composite.js';
import { dn } from './nombres.js';

// Por debajo de esto no se dibuja un grupo: con tres jugadores, la «mediana de la posición» es el del medio, y presentarlo como el perfil de la
// posición es prestarle una autoridad que no tiene. Los que se quedan fuera se dicen en pantalla, no se esconden.
export const MIN_JUGADORES_DEFAULT = 4;

export const SIN_POSICION = 'sin-posicion';

// ---------- Hasta dónde se puede fiar uno de la mediana de una posición (27/12/2026) ----------
//
// EL PROBLEMA. La mediana de una posición se dibuja como si fuera «el perfil del extremo». Con nueve jugadores no lo es: es la mediana de nueve
// jugadores, y con otros nueve saldría otra. Medido sobre la copia de la base del usuario (27/12/2026), el intervalo de esa mediana ocupa de
// media 54 puntos de los 100 de la escala, y en las dos posiciones de nueve jugadores llega a 84. Sin decirlo, la pantalla afirma con la misma
// tinta una mediana de 27 jugadores y una de nueve.
//
// POR QUÉ ESTADÍSTICOS DE ORDEN Y NO OTRA COSA. Tres candidatos, y el porqué de descartar dos:
//   · error típico de la mediana ≈ 1,253 × s/√n → supone normalidad. Estos valores son PERCENTILES, acotados entre 0 y 100 y a menudo apelmazados
//     contra un extremo: la normalidad no se sostiene, y el intervalo se saldría de la escala.
//   · bootstrap → no supone nada, pero lleva azar: la banda cambiaría de ancho entre un dibujo y el siguiente sin que nadie haya tocado un dato.
//     En una pantalla que el usuario mira dos veces seguidas, eso es inaceptable, y sembrar el azar para taparlo es peor: esconde el problema.
//   · ESTADÍSTICOS DE ORDEN (binomial) → exacto, sin suponer distribución, sin azar, y es el intervalo que acompaña a la mediana por definición.
//     Para n valores ordenados, [x(k), x(n+1−k)] contiene la mediana poblacional con probabilidad 1 − 2·P(X < k), X ~ Binomial(n, ½). Se toma la k
//     MAYOR que aún alcanza el nivel pedido, que es el intervalo más estrecho válido.
//
// LO QUE ESTE MÉTODO HACE Y LOS OTROS DOS NO: cuando no hay datos para responder, lo dice. Por debajo de 6 jugadores NO EXISTE intervalo del 95 %
// —ni siquiera [mínimo, máximo] llega—, y por debajo de 5 tampoco del 90 %. `MIN_JUGADORES_DEFAULT` es 4, así que hay grupos que dibujan mediana y
// no pueden llevar intervalo. Eso no se disimula ensanchando otra cosa: se devuelve `lo: null` y la vista lo escribe.
//
// Nivel: el MISMO ajuste que ya elige el usuario en Ajustes para el margen de repetición (95 % por defecto, 90 % alternativo). No se inventa un
// segundo nivel de confianza para la misma idea.
export const NIVEL_DEFECTO = 0.95;

// n más pequeño con el que existe intervalo: el caso k = 1 cubre 1 − 2·(½)^n, así que hace falta (½)^n ≤ (1 − nivel)/2.
export const nMinimoIntervalo = (nivel = NIVEL_DEFECTO) => Math.ceil(Math.log2(2 / (1 - nivel)));

/** La k del intervalo [x(k), x(n+1−k)] más estrecho que alcanza `nivel`, con su cobertura real. `null` si con esa n no existe ninguno. */
export function kOrden(n, nivel = NIVEL_DEFECTO) {
  if (!Number.isInteger(n) || n < 1 || !(nivel > 0 && nivel < 1)) return null;
  // P(X = i) se calcula por recurrencia desde P(X = 0) = (½)^n: nunca se evalúa un número combinatorio, que para n grande se desborda.
  let p = Math.pow(0.5, n);
  if (!(p > 0)) return null;
  let acum = 0, mejor = null;
  for (let k = 1; k <= n >> 1; k++) {
    acum += p;
    const cobertura = 1 - 2 * acum;
    if (cobertura < nivel) break;
    mejor = { k, cobertura };
    p = (p * (n - (k - 1))) / k;
  }
  return mejor;
}

/** Intervalo de la mediana. Con n insuficiente devuelve lo/hi a null y el n que haría falta: la vista lo dice, no lo esconde. */
export function intervaloMediana(valores, nivel = NIVEL_DEFECTO) {
  const v = (valores ?? []).filter((x) => Number.isFinite(x)).slice().sort((a, b) => a - b);
  const n = v.length, minimoN = nMinimoIntervalo(nivel), o = kOrden(n, nivel);
  if (!o) return { lo: null, hi: null, n, nivel, minimoN, cobertura: null, k: null };
  return { lo: v[o.k - 1], hi: v[n - o.k], n, nivel, minimoN, cobertura: o.cobertura, k: o.k };
}

// ¿Se distingue el grupo de la referencia? `null` NO es «no se distingue»: es «con estos datos no se puede saber», y la vista los dibuja distinto.
// Confundir las dos cosas es el error que esta pantalla existe para evitar.
export const distintoDe = (ic, ref) =>
  (ic && Number.isFinite(ic.lo) && Number.isFinite(ic.hi) && Number.isFinite(ref) ? ic.lo > ref || ic.hi < ref : null);

// Etiqueta legible de una variable de puntuación del COMPOSITE. Los nombres pasan por `dn` como en el resto de la aplicación, y las relativizadas
// a masa corporal llevan su «/BM», que es como se llaman en el catálogo virtual.
export const etiquetaDescriptor = (d) => {
  const v = dn(d.rel ? `${d.variable}/BM` : d.variable);
  return d.orz ? `Drop Jump · ${v}` : `${dn(d.test)} · ${v}`;
};

// Resumen de un grupo: los puntos que se dibujan y la mediana que los ordena. El rango intercuartílico se calcula pero NO se dibuja como caja:
// la vista lo usa solo para el texto emergente, por la razón 3 de arriba.
function grupo({ positionId, nombre, puntos, minJugadores, nivel = NIVEL_DEFECTO, referencia = null }) {
  const vals = puntos.map((p) => p.valor);
  const ic = intervaloMediana(vals, nivel);
  return {
    positionId, nombre, n: puntos.length, puntos,
    mediana: mediana(vals), q1: cuantil(vals, 0.25), q3: cuantil(vals, 0.75),
    min: vals.length ? Math.min(...vals) : null, max: vals.length ? Math.max(...vals) : null,
    suficiente: puntos.length >= minJugadores,
    // El intervalo se calcula siempre, también para un grupo por debajo del mínimo: ahí es justamente donde más hace falta verlo.
    ic, distinto: distintoDe(ic, referencia),
  };
}

// Agrupa por posición los valores de UNA fila (una cualidad o una variable). Cada fila cuenta su propia n: un jugador puede tener RSI MOD y no
// tener Squat Jump, así que la posición puede llegar al mínimo en una fila y no en la siguiente. Enseñar una n global sería mentir en la segunda.
function porPosicion({ valores, posiciones, minJugadores, nivel = NIVEL_DEFECTO }) {
  const por = new Map();
  for (const v of valores) {
    if (!Number.isFinite(v.valor)) continue;
    const k = v.positionId ?? SIN_POSICION;
    if (!por.has(k)) por.set(k, []);
    por.get(k).push(v);
  }
  // Referencia contra la que se mira cada posición: la mediana de TODOS los jugadores con dato en esta fila. No es 50 fijo: 50 es el centro de la
  // escala de La Liga, no la mediana de esta plantilla, y confundirlos haría que una plantilla entera por encima de la media saliera «normal».
  //
  // ESTA REFERENCIA INCLUYE A LA PROPIA POSICIÓN, y eso tiene un precio que conviene saber: una posición numerosa (en esta plantilla el extremo
  // son 27 de 82 jugadores con CMJ) arrastra la mediana del conjunto hacia sí misma, así que su marca sale CONSERVADORA: cuesta más que se
  // encienda de lo que costaría comparándola contra las demás posiciones. Se eligió así porque es lo único coherente con el dibujo: el polígono
  // discontinuo que el usuario ve es esa misma mediana, y los cinco radares comparten referencia, que es lo que permite compararlos de un vistazo.
  // Si la marca usara «las demás posiciones», cada panel tendría una referencia distinta de la que dibuja, y podría encenderse un punto sobre un
  // eje donde el polígono está pegado a la línea. Entre perder potencia y que el dibujo contradiga a la marca, se pierde potencia.
  const referencia = mediana(valores.map((v) => v.valor));
  const g = (positionId, nombre, puntos) => grupo({ positionId, nombre, puntos, minJugadores, nivel, referencia });
  const grupos = posiciones
    .map((p) => g(p.id, p.nombre, (por.get(p.id) ?? []).sort((a, b) => a.valor - b.valor)))
    .filter((x) => x.n > 0);
  const sueltos = por.get(SIN_POSICION) ?? [];
  if (sueltos.length) grupos.push(g(null, 'No position', [...sueltos].sort((a, b) => a.valor - b.valor)));
  return { grupos, referencia };
}

/**
 * Perfil de la plantilla por posición.
 *
 * @param filas  Un elemento por jugador: { playerId, alias, name, positionId, cualidades }, donde `cualidades` es LA SALIDA DE `calcular` de
 *               composite.js para ese jugador (las 6 cualidades, cada una con `score` y con `scores: [{ desc, peso, med }]`). No se recalcula
 *               ninguna puntuación aquí: este módulo solo agrupa y ordena.
 * @param posiciones  [{ id, nombre }] de la plantilla, en el orden en que se quieren ver.
 */
export function perfilPorPosicion({ filas, posiciones = [], minJugadores = MIN_JUGADORES_DEFAULT, nivel = NIVEL_DEFECTO }) {
  const plantilla = filas.filter((f) => f && Array.isArray(f.cualidades));
  const idsCualidad = [];
  for (const f of plantilla) for (const q of f.cualidades) if (!idsCualidad.includes(q.id)) idsCualidad.push(q.id);

  const cualidades = idsCualidad.map((id) => {
    const ejemplo = plantilla.map((f) => f.cualidades.find((q) => q.id === id)).find(Boolean);
    const valores = plantilla.map((f) => {
      const q = f.cualidades.find((x) => x.id === id);
      return { playerId: f.playerId, alias: f.alias, name: f.name, positionId: f.positionId ?? null, valor: q && q.estado === 'ok' ? q.score : null };
    });

    // Las variables de la cualidad, en el orden y con el peso que tienen en el COMPOSITE. Se leen de `scores`, que es donde `puntuarCualidad` deja
    // el percentil de La Liga de cada una: el MISMO número que el desglose de la ficha del jugador.
    const claves = [];
    for (const f of plantilla) {
      const q = f.cualidades.find((x) => x.id === id);
      for (const s of q?.scores ?? []) { const k = claveDesc(s.desc); if (!claves.some((c) => c.clave === k)) claves.push({ clave: k, desc: s.desc, peso: s.peso }); }
    }
    const variables = claves.map(({ clave, desc, peso }) => {
      const vals = plantilla.map((f) => {
        const q = f.cualidades.find((x) => x.id === id);
        const s = (q?.scores ?? []).find((x) => claveDesc(x.desc) === clave);
        const pct = s && s.med && Number.isFinite(s.med.pct) ? s.med.pct : null;
        return { playerId: f.playerId, alias: f.alias, name: f.name, positionId: f.positionId ?? null, valor: pct };
      });
      return { clave, peso, etiqueta: etiquetaDescriptor(desc), critico: !!desc.critico, ...porPosicion({ valores: vals, posiciones, minJugadores, nivel }) };
    });

    return { id, nombre: ejemplo?.nombre ?? id, ...porPosicion({ valores, posiciones, minJugadores, nivel }), variables };
  });

  // Recuento global, solo para el pie: cuántos jugadores hay en cada posición y cuántos no llegan al mínimo en NINGUNA fila.
  const cuenta = new Map();
  for (const f of plantilla) { const k = f.positionId ?? SIN_POSICION; cuenta.set(k, (cuenta.get(k) ?? 0) + 1); }
  const resumenPos = posiciones.map((p) => ({ id: p.id, nombre: p.nombre, n: cuenta.get(p.id) ?? 0 })).filter((p) => p.n > 0);
  return {
    cualidades,
    posiciones: resumenPos.filter((p) => p.n >= minJugadores),
    cortas: resumenPos.filter((p) => p.n < minJugadores),
    sinPosicion: cuenta.get(SIN_POSICION) ?? 0,
    minJugadores,
    nivel,
    minimoIc: nMinimoIntervalo(nivel),
    n: plantilla.length,
  };
}

/**
 * Los mismos datos, girados para el radar: en lugar de una fila por cualidad con todas las posiciones, una posición con sus seis cualidades.
 * No recalcula nada —son las medianas y los intervalos que ya están arriba—, solo cambia el eje por el que se agrupa.
 *
 * «No position» se queda fuera del radar a propósito: no es una posición, y un panel titulado así junto a los cinco reales invita a leerlo como
 * si lo fuera. Sus jugadores siguen dibujados en las tiras, que es donde la pregunta «¿a quién le falta la posición?» se responde bien.
 */
export function radarPorPosicion(perfil) {
  const cualidades = perfil?.cualidades ?? [];
  if (!cualidades.length) return { ejes: [], posiciones: [] };
  // El orden de las posiciones sale de la primera cualidad, que a su vez lo hereda del orden de la plantilla: el mismo que las tiras.
  const orden = cualidades[0].grupos.filter((g) => g.positionId !== null).map((g) => ({ positionId: g.positionId, nombre: g.nombre }));
  return {
    ejes: cualidades.map((q) => ({ id: q.id, nombre: q.nombre, referencia: q.referencia })),
    posiciones: orden.map(({ positionId, nombre }) => {
      const ejes = cualidades.map((q) => {
        const g = q.grupos.find((x) => x.positionId === positionId) ?? null;
        return { id: q.id, cualidad: q.nombre, referencia: q.referencia,
          mediana: g && g.suficiente ? g.mediana : null, ic: g?.ic ?? null, distinto: g ? g.distinto : null, n: g?.n ?? 0, suficiente: !!g?.suficiente };
      });
      return { positionId, nombre, ejes,
        // n no es uno solo: cada fila cuenta la suya (un jugador puede tener RSI MOD y no Squat Jump). Se enseña el recorrido, no una n inventada.
        nMin: Math.min(...ejes.map((e) => e.n)), nMax: Math.max(...ejes.map((e) => e.n)),
        distintos: ejes.filter((e) => e.distinto === true).length,
        sinIc: ejes.filter((e) => e.distinto === null).length };
    }),
  };
}

// Dónde cae un jugador dentro de su propio grupo, para el panel «jugador frente a su posición». Devuelve la diferencia con la mediana de los suyos
// en puntos de percentil; con el grupo por debajo del mínimo devuelve `suficiente: false` y la vista lo dice en lugar de dibujar una comparación.
export function contraSuPosicion(fila, playerId) {
  const grupos = fila?.grupos ?? [];
  for (const g of grupos) {
    const p = g.puntos.find((x) => x.playerId === playerId);
    if (!p) continue;
    return { grupo: g, valor: p.valor, mediana: g.mediana, dif: Number.isFinite(g.mediana) ? p.valor - g.mediana : null, suficiente: g.suficiente };
  }
  return null;
}
