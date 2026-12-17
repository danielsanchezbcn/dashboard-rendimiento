// poblacion.js — QUIÉNES entran en un cuadro de Team-Wide Analysis y CÓMO se llaman en el dibujo (17/12/2026).
//
// Nace de unificar dos copias del mismo filtro: `poblacion` en teamwide.js y `population` en asociaciones.js, idénticas línea a línea. Mientras
// fueron dos, cualquier regla nueva —como las de hoy— había que escribirla dos veces, y la que se olvidara haría que la dispersión y el ranking de
// la misma pantalla trabajaran con jugadores distintos sin que nadie lo viera.
//
// DOS COSAS, pedidas por el usuario el 17/12/2026:
//
// 1. SELECCIÓN DE JUGADORES: temporada (actual / previous / todas) o una lista concreta. Cuando hay lista, MANDA LA LISTA: posición y temporada se
//    ignoran. Es la lectura literal de «poder seleccionar unos cuantos de la lista», y evita el caso desconcertante de elegir seis jugadores y que
//    la pantalla enseñe dos porque un filtro anterior seguía puesto.
//
// 2. NOMBRES OCULTOS: los jugadores salen como J1, J2… La numeración se reparte sobre TODOS los jugadores de la base, ordenados por dorsal, y no
//    sobre los que se estén viendo. Es menos bonito —con seis jugadores filtrados salen J3, J9, J14 y no J1, J2, J3— pero es lo único que no
//    miente: con numeración relativa, el mismo J4 sería una persona en un gráfico y otra en el de al lado en cuanto los dos cuadros tuvieran
//    poblaciones distintas, y esta función existe precisamente para enseñar gráficos fuera del departamento.
//
// El nombre real NO viaja: cuando se ocultan, se sustituyen el alias Y el nombre completo, no solo la etiqueta dibujada. Si solo se tapara la
// etiqueta, el nombre seguiría dentro del texto emergente y saldría con el gráfico al exportarlo.
import { positionOnDate } from './posiciones.js';
import { playerLabel, aliasOf, temporadaDe, ordenDorsal } from './jugadores.js';

export const TEMPORADAS_FILTRO = [['all', 'All'], ['actual', 'Current'], ['previous', 'Previous']];
export const esFiltroTemporada = (x) => TEMPORADAS_FILTRO.some(([k]) => k === x);

/**
 * Los jugadores que entran en un cuadro.
 * @param ids  Lista explícita de ids. Si trae alguno, manda sobre `posQ` y `season`.
 */
export function poblacion({ players, histories = {}, posQ = 'all', season = 'all', ids = null, includeSynthetic = false }) {
  const todos = Object.values(players ?? {}).filter(Boolean);
  const elegidos = Array.isArray(ids) ? ids.map(Number).filter(Number.isFinite) : [];
  if (elegidos.length) {
    const set = new Set(elegidos);
    // La lista es explícita: si el usuario nombra a un jugador sintético, entra, haya marcado o no la casilla de sintéticos.
    return todos.filter((p) => set.has(p.id));
  }
  const posOf = (id) => positionOnDate(histories[id] ?? []).principal?.positionId ?? null; // posición única, sin fechas
  return todos.filter((p) => (includeSynthetic || !p.synthetic)
    && (posQ === 'all' || (posQ === 'none' ? posOf(p.id) === null : posOf(p.id) === Number(posQ)))
    && (season === 'all' || temporadaDe(p) === season));
}

/**
 * Cómo se llama cada jugador en un cuadro. Devuelve `(player) => { alias, name }`.
 *
 * Con `anonimo`, J1, J2… por orden de dorsal sobre TODA la base (ver cabecera). Sin él, el alias de siempre.
 * Se construye una vez por cuadro y se reparte el mismo número a todos: dos cuadros de la misma pantalla no pueden discrepar.
 */
const ordenados = (players) => Object.values(players ?? {}).filter(Boolean).slice().sort((a, b) => ordenDorsal(a, b) || a.id - b.id);

export function etiquetador(players, anonimo = false) {
  if (!anonimo) return (p) => ({ alias: aliasOf(p) || playerLabel(p), name: playerLabel(p) });
  const orden = ordenados(players);
  const mapa = new Map(orden.map((p, i) => [p.id, `J${i + 1}`]));
  return (p) => { const e = mapa.get(p.id) ?? `J?`; return { alias: e, name: e }; };
}

// La correspondencia, para enseñarla FUERA del gráfico (un desplegable cerrado): con el cuadro exportado ya anónimo, el usuario sigue pudiendo
// saber quién es quién en su pantalla. Devuelve [] cuando no se están ocultando los nombres.
export function correspondenciaAnonima(players, anonimo = false) {
  if (!anonimo) return [];
  const etq = etiquetador(players, true);
  return ordenados(players)
    .map((p) => ({ id: p.id, etiqueta: etq(p).alias, nombre: playerLabel(p), dorsal: p.dorsal ?? null, synthetic: !!p.synthetic }));
}
