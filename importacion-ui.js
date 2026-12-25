// importacion-ui.js — las piezas que de verdad comparten las cuatro pantallas de importar Excel.
//
// 24/12/2026. QUÉ SE EXTRAJO Y QUÉ NO, Y POR QUÉ. La medida de arquitectura señaló once bloques repetidos entre `pages-cargas.js`,
// `pages-cargas-dos.js`, `pages-hip.js` y `pages-antropometria.js`, y sonaba a que faltaba «el asistente de importación común». Al mirarlo:
//
//   · cuatro de esos once bloques eran solo LISTAS DE IMPORTS idénticas. Cuatro pantallas que usan las mismas librerías tienen seis líneas de
//     import iguales, y eso no es duplicación: no hay nada que extraer ahí.
//   · el FLUJO del asistente NO comparte una buena abstracción. `pages-antropometria` elige la mejor hoja del libro en vez de listarlas todas
//     y no pide fecha porque la trae el Excel; `pages-cargas-dos` lleva DOS selectores de test por hoja (bilateral y por pierna); `pages-hip`
//     tiene su propia forma. Un hook común tendría que llevar interruptores para «una hoja o varias», «con fecha o sin ella» y «uno o dos
//     selectores», y una abstracción con tres interruptores es peor que la duplicación que quita: obliga a leer el módulo común Y la pantalla
//     para saber qué pasa. Así que el flujo se queda en cada pantalla, a propósito.
//
// Lo que sí sale, y sale sin un solo interruptor, es esto: la carga de datos, la resolución del jugador elegido, el selector de jugador y el
// párrafo de resultado. Son las cuatro piezas que eran LITERALMENTE iguales en los cuatro ficheros.

import { html } from './libs.js';
import { useApp } from './context.js';
import { useLoad } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { playerLabel } from './jugadores.js';

// El catálogo y los jugadores ordenados por su etiqueta. Estaba escrito igual, carácter por carácter, en las cuatro pantallas.
export function useDatosImportacion() {
  const { db, version } = useApp();
  return useLoad(async () => ({
    cat: await listCatalog(db),
    players: (await db.players.toArray()).sort((a, b) => playerLabel(a).localeCompare(playerLabel(b), 'es')),
  }), [db, version]);
}

// Qué jugador queda asignado a una fila: lo que el usuario eligió a mano si tocó ese desplegable, y si no la propuesta automática del
// vínculo. Una cadena vacía significa «omitir» y NO es lo mismo que no haber tocado nada, que es el motivo de comprobar la clave con `in`
// en vez de mirar si el valor es falso.
export const elegirJugador = (elegido, links, clave, nombre = clave) =>
  (clave in elegido ? (elegido[clave] === '' ? null : Number(elegido[clave])) : links?.[nombre]?.autoId ?? null);

// El desplegable para vincular un nombre del Excel con un jugador: primero los candidatos que propone el vínculo —marcando los que son solo
// parecidos— y después el resto de la plantilla, sin repetir ninguno.
export function SelectorJugador({ nombre, valor, candidatos = [], jugadores = [], onChange }) {
  const ids = new Set(candidatos.map((c) => c.id));
  return html`<select aria-label=${`Player for ${nombre}`} value=${valor ?? ''} onChange=${(e) => onChange(e.target.value)}>
    <option value="">— omitir —</option>
    ${candidatos.map((c) => html`<option key=${'c' + c.id} value=${c.id}>${playerLabel(jugadores.find((p) => p.id === c.id))}${c.level === 'alta' ? '' : ' (parecido)'}</option>`)}
    ${jugadores.filter((p) => !ids.has(p.id)).map((p) => html`<option key=${p.id} value=${p.id}>${playerLabel(p)}</option>`)}
  </select>`;
}

// El resultado de la importación. `resumen` solo lo usa la pantalla de cargas bilateral y por pierna, que cuenta dos cosas en vez de una;
// las demás se quedan con la frase común. Es un argumento opcional, no un interruptor de comportamiento.
export function ResultadoImportacion({ res, resumen = null }) {
  if (!res) return null;
  return html`<p class="status ok" role="status">${resumen ?? html`Created: ${res.creadas} · already there: ${res.duplicadas} · skipped: ${res.omitidas}${res.alias ? ` · aliases saved: ${res.alias}` : ''}.`}</p>
    ${(res.incidencias ?? []).map((x, i) => html`<p class="status warn" key=${i}>${x}</p>`)}`;
}
