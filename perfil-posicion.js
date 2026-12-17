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

// Etiqueta legible de una variable de puntuación del COMPOSITE. Los nombres pasan por `dn` como en el resto de la aplicación, y las relativizadas
// a masa corporal llevan su «/BM», que es como se llaman en el catálogo virtual.
export const etiquetaDescriptor = (d) => {
  const v = dn(d.rel ? `${d.variable}/BM` : d.variable);
  return d.orz ? `Drop Jump · ${v}` : `${dn(d.test)} · ${v}`;
};

// Resumen de un grupo: los puntos que se dibujan y la mediana que los ordena. El rango intercuartílico se calcula pero NO se dibuja como caja:
// la vista lo usa solo para el texto emergente, por la razón 3 de arriba.
function grupo({ positionId, nombre, puntos, minJugadores }) {
  const vals = puntos.map((p) => p.valor);
  return {
    positionId, nombre, n: puntos.length, puntos,
    mediana: mediana(vals), q1: cuantil(vals, 0.25), q3: cuantil(vals, 0.75),
    min: vals.length ? Math.min(...vals) : null, max: vals.length ? Math.max(...vals) : null,
    suficiente: puntos.length >= minJugadores,
  };
}

// Agrupa por posición los valores de UNA fila (una cualidad o una variable). Cada fila cuenta su propia n: un jugador puede tener RSI MOD y no
// tener Squat Jump, así que la posición puede llegar al mínimo en una fila y no en la siguiente. Enseñar una n global sería mentir en la segunda.
function porPosicion({ valores, posiciones, minJugadores }) {
  const por = new Map();
  for (const v of valores) {
    if (!Number.isFinite(v.valor)) continue;
    const k = v.positionId ?? SIN_POSICION;
    if (!por.has(k)) por.set(k, []);
    por.get(k).push(v);
  }
  const grupos = posiciones
    .map((p) => grupo({ positionId: p.id, nombre: p.nombre, puntos: (por.get(p.id) ?? []).sort((a, b) => a.valor - b.valor), minJugadores }))
    .filter((g) => g.n > 0);
  const sueltos = por.get(SIN_POSICION) ?? [];
  if (sueltos.length) grupos.push(grupo({ positionId: null, nombre: 'No position', puntos: [...sueltos].sort((a, b) => a.valor - b.valor), minJugadores }));
  return grupos;
}

/**
 * Perfil de la plantilla por posición.
 *
 * @param filas  Un elemento por jugador: { playerId, alias, name, positionId, cualidades }, donde `cualidades` es LA SALIDA DE `calcular` de
 *               composite.js para ese jugador (las 6 cualidades, cada una con `score` y con `scores: [{ desc, peso, med }]`). No se recalcula
 *               ninguna puntuación aquí: este módulo solo agrupa y ordena.
 * @param posiciones  [{ id, nombre }] de la plantilla, en el orden en que se quieren ver.
 */
export function perfilPorPosicion({ filas, posiciones = [], minJugadores = MIN_JUGADORES_DEFAULT }) {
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
      return { clave, peso, etiqueta: etiquetaDescriptor(desc), critico: !!desc.critico, grupos: porPosicion({ valores: vals, posiciones, minJugadores }) };
    });

    return { id, nombre: ejemplo?.nombre ?? id, grupos: porPosicion({ valores, posiciones, minJugadores }), variables };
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
    n: plantilla.length,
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
