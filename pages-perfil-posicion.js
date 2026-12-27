// pages-perfil-posicion.js — panel «Perfil por posición» (17/12/2026). UNA sola implementación con DOS entradas, por decisión del usuario:
//   · Team-Wide Analysis, para mirar la plantilla entera y, si quiere, destacar a un jugador.
//   · La ficha del jugador, que entra con `playerId` y abre directamente en «frente a su posición».
// Si hubiera dos implementaciones, el mismo jugador podría salir con un perfil en una pantalla y otro en la otra, que es exactamente el fallo que
// este proyecto ya ha pagado dos veces.
//
// CARGA BAJO DEMANDA. Calcular las seis cualidades de toda la plantilla es el trabajo de `medidasNormales` repetido por jugador: lo mismo que ya
// cuesta la pantalla «una cualidad en todos los jugadores». Hacerlo al abrir Team-Wide o la ficha penalizaría dos pantallas que hoy van rápidas, así
// que el panel no calcula nada hasta que se pulsa el botón.
import { html, useState } from './libs.js';
import { BASES } from './convenio.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { listPositions, positionOnDate } from './posiciones.js';
import { getSetting } from './db.js';
import { withReferenceWeights, locate } from './relaciones.js';
import { MIN_N_DEFAULT } from './percentiles.js';
import { UMBRALES_DEFAULT } from './composite.js';
import { testsDelComposite } from './composite.js';
import { cualidadesPlantilla } from './pages-cualidad.js';
import { perfilPorPosicion, radarPorPosicion, contraSuPosicion, MIN_JUGADORES_DEFAULT } from './perfil-posicion.js';
import { AJUSTE_CONFIANZA, CONFIANZA_DEFECTO } from './asimetria-contexto.js';
import { TiraPerfil, PiePerfil, RadarPosiciones, LeyendaRadar } from './vista-perfil-posicion.js';
import { playerLabel, temporadaDe } from './jugadores.js';
import { etiquetador } from './poblacion.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf0 as nf } from './util.js';

// Cuánto se aparta el jugador de los suyos. Los umbrales son de LECTURA, no un criterio estadístico: 10 puntos de percentil es el ancho de media
// banda del dashboard, y por debajo de eso decir «destaca» sería ruido con nombre.
const UMBRAL_LECTURA = 10;
export function lecturaDiferencia(dif) {
  if (!Number.isFinite(dif)) return null;
  if (Math.abs(dif) < UMBRAL_LECTURA) return { clave: 'igual', texto: 'in line with his group' };
  return dif > 0 ? { clave: 'arriba', texto: 'above the median of his position' } : { clave: 'abajo', texto: 'below the median of his position' };
}

function Contenido({ playerId, base, setBase, destacado, setDestacado, anonimo = false }) {
  const { db, version } = useApp();
  // Apagada por defecto a propósito: medida sobre esta plantilla la banda ocupa de media 54 de los 100 puntos de la escala, así que encendida
  // siempre taparía los cinco radares. Es una lupa para mirar un eje, no la vista de trabajo.
  const [banda, setBanda] = useState(false);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const [allSessions, players, records, positions, mn, anthropometry, cfg, confRaw] = await Promise.all([
      db.sessions.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db),
      getSetting(db, 'percentileMinN'), db.anthropometry.toArray(), getSetting(db, 'composite'),
      getSetting(db, AJUSTE_CONFIANZA),
    ]);
    const minN = Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT;
    // El MISMO nivel que el usuario eligió en Ajustes para el margen de repetición. Se lee igual que en `vista-percentiles.js` para que no haya
    // dos maneras de interpretar el mismo ajuste guardado.
    const nivel = (Number(confRaw) === 90 ? 90 : CONFIANZA_DEFECTO) / 100;
    const anth = withReferenceWeights(anthropometry, players);
    const { tests } = testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN });
    const loc = locate(catalog.tests, catalog.variables);
    // Los sintéticos no entran: no están en ninguna referencia del dashboard y tampoco deben formar parte del perfil de una posición.
    const conDatos = players.filter((p) => !p.synthetic && Object.values(tests).some((t) => t.refData.sessions.some((s) => s.playerId === p.id)));
    const posDe = (id) => positionOnDate(records.filter((r) => r.playerId === id)).principal?.positionId ?? null;
    const filas = cualidadesPlantilla({
      catalog, tests, players: conDatos, allSessions, anth, loc, base,
      umbrales: { ...UMBRALES_DEFAULT, ...((cfg ?? {}).umbrales ?? {}) }, pesos: (cfg ?? {}).pesos ?? {},
      posDe, etq: etiquetador(Object.fromEntries(players.map((p) => [p.id, p])), anonimo),
    });
    const perfil = perfilPorPosicion({ filas, posiciones: positions.map((p) => ({ id: p.id, nombre: p.name })), minJugadores: MIN_JUGADORES_DEFAULT, nivel });
    // El menú de destacar usa la MISMA etiqueta que el dibujo: si los nombres están ocultos, aquí tampoco salen (la correspondencia está en
    // «Quién es quién», en el cuadro de selección de la pantalla).
    const jugadores = filas.map((f) => ({ id: f.playerId, etiqueta: f.alias, temporada: temporadaDe(f.player) }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'));
    return { perfil, radar: radarPorPosicion(perfil), jugadores, n: filas.length };
  }, [db, version, base, anonimo]);

  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Computing the six qualities across La Liga…</p>`;
  const { perfil } = data;
  const marcado = playerId ?? destacado;

  return html`<div>
    <div class="filters">
      <label>Basis <select value=${base} onChange=${(e) => setBase(e.target.value)}>${BASES.map(([k, n]) => html`<option key=${k} value=${k}>${n}</option>`)}</select></label>
      ${playerId ? null : html`<label>Highlight player <select value=${destacado ?? ''} onChange=${(e) => setDestacado(e.target.value ? Number(e.target.value) : null)}>
        <option value="">— none —</option>
        ${data.jugadores.map((j) => html`<option key=${j.id} value=${j.id}>${j.etiqueta}</option>`)}
      </select></label>`}
    </div>
    <p class="muted">${data.n} players with data. Each quality score and each variable percentile are <strong>exactly</strong> the ones shown on the player's own card with this basis: nothing is recomputed here, only grouped by position.</p>
    ${/* Clase propia y NO «perfil-cualidad»: esa marca una cualidad del COMPOSITE, y colgarla aquí hacía que la plantilla pareciera tener siete
         (lo cazó `prueba-navegador` el 27/12/2026, que cuenta las secciones para comprobar que están las seis). */ ''}
    <section class="perfil-radar-seccion">
      <h4 class="sec-titulo">Shape of each position</h4>
      <p class="muted">One radar per position over the six COMPOSITE qualities, all on the same scale and against the same
        reference: <strong>the dashed polygon is the P50 La Liga</strong>, the solid one is the position.
        A <strong>filled dot</strong> marks a quality where that position's median sits outside it, with
        ${Math.round(perfil.nivel * 100)} % confidence — a difference that holds up.
        A <strong>dashed ring</strong> marks a quality with too few players to have an interval at all
        (${perfil.minimoIc} are needed): that is «cannot tell», which is not the same as «no difference».</p>
      <label class="perfil-radar-sw"><input type="checkbox" checked=${banda} onChange=${(e) => setBanda(e.target.checked)} /> Show how far each median could move</label>
      <${RadarPosiciones} radar=${data.radar} perfil=${perfil} banda=${banda} />
      <${LeyendaRadar} radar=${data.radar} />
      ${banda ? html`<p class="muted">Each spoke now runs from one end of the median's ${Math.round(perfil.nivel * 100)} % interval to the other.
        They are long: with nine players a median can sit almost anywhere on the scale. That width is the honest size of what this chart knows,
        and it is why the filled dots are so few.</p>` : null}
    </section>
    ${perfil.cualidades.map((q) => {
      const propio = marcado !== null ? contraSuPosicion(q, marcado) : null;
      const lectura = propio ? lecturaDiferencia(propio.dif) : null;
      return html`<section class="perfil-cualidad" key=${q.id}>
        <h4 class="sec-titulo">${q.nombre}</h4>
        ${propio && lectura ? html`<p class=${'perfil-lectura l-' + lectura.clave}>
          <strong>${nf(propio.valor)}</strong> against <strong>${nf(propio.mediana)}</strong> for ${propio.grupo.nombre} (${propio.dif > 0 ? '+' : propio.dif < 0 ? '−' : ''}${nf(Math.abs(propio.dif))}): ${lectura.texto}.
          ${propio.suficiente ? null : html` <span class="muted">His position has ${propio.grupo.n} players with data, below the minimum of ${perfil.minJugadores}: read the comparison as indicative only.</span>`}
        </p>` : null}
        <${TiraPerfil} fila=${q} destacado=${marcado} etiqueta=${q.nombre} />
        <${Desplegable} titulo=${`Variables behind ${q.nombre}`}>
          <p class="muted">The variables that score this quality, each with the weight it carries in the COMPOSITE. The profile above is their
            weighted mean, so a position can sit at the average on the quality and still be badly unbalanced across its variables.</p>
          ${q.variables.map((v) => html`<div class="perfil-variable" key=${v.clave}>
            <h5 class="perfil-variable-t">${v.etiqueta} <span class="muted">· weight ${nf(v.peso, 2)}${v.critico ? ' · critical' : ''}</span></h5>
            <${TiraPerfil} fila=${v} destacado=${marcado} etiqueta=${v.etiqueta} />
          </div>`)}
        <//>
      </section>`;
    })}
    <${PiePerfil} perfil=${perfil} />
    <${Desplegable} titulo="Criteria for this chart">
      <ul class="deficit-criterios">
        <li><strong>The grouping is the position</strong>, not a discovered archetype. With a database this size, groups found by similarity would
          change shape every time a new result comes in, and you would see different «archetypes» without anyone having changed.</li>
        <li><strong>The scale is the La Liga percentile</strong>, the same one used everywhere else; 50 is the centre. No standard deviations: they
          would be a second normative language for the same idea.</li>
        <li><strong>One dot per player plus the median</strong>, not a box. A position holds four to eight players: quartiles over five numbers
          pretend to a precision that is not there, and the dots show the gaps.</li>
        <li><strong>Below ${perfil.minJugadores} players no median is computed</strong> for that group. Its dots are still drawn, dimmed, with the n
          stated: hiding them would be worse, and so would giving them a median.</li>
        <li><strong>Each row counts its own n.</strong> A player may have RSI MOD and no Squat Jump, so a position can reach the minimum on one
          variable and not on the next.</li>
        <li><strong>A position's median is not the position.</strong> It is the median of the players measured, and another set of players would
          give another. The radar marks only the qualities where that uncertainty is small enough for the difference to survive it; everything
          unmarked is a shape you should not read into.</li>
        <li><strong>The interval comes from order statistics</strong>, not from a standard deviation: these are percentiles, bounded at 0 and 100,
          so assuming a normal distribution would be wrong. It carries no randomness either, so the band does not change between two drawings.
          Below ${perfil.minimoIc} players in a row there is no interval at ${Math.round(perfil.nivel * 100)} % — not a wide one, none — and the
          chart says so instead of drawing something narrower than the truth.</li>
        <li><strong>«No position» is not drawn as a radar.</strong> It is not a position; its players stay in the strips below.</li>
        <li><strong>It says nothing about causes or about training.</strong> It describes how La Liga is spread today.</li>
      </ul>
    <//>
  </div>`;
}

/**
 * Panel con dos entradas. Sin `playerId` es el perfil de la plantilla con un menú para destacar a quien sea; con `playerId`, el de ese jugador
 * frente a los de su posición.
 */
export function PerfilPosicionPanel({ playerId = null, titulo = 'Profile by position', anonimo = false }) {
  const [abierto, setAbierto] = useState(false);
  const [base, setBase] = useState('last');
  const [destacado, setDestacado] = useState(null);
  return html`<${Card} titulo=${titulo} id="perfil-posicion">
    <p class="muted">How each COMPOSITE quality is spread within each position, one dot per player${playerId ? ', with this player highlighted' : ''}. Open a
      quality to see the variables behind it, each with the weight it carries in the score.</p>
    ${abierto
      ? html`<${Contenido} playerId=${playerId} base=${base} setBase=${setBase} destacado=${destacado} setDestacado=${setDestacado} anonimo=${anonimo} />`
      : html`<p><button type="button" class="btn" onClick=${() => setAbierto(true)}>Compute the profile</button>
        <span class="muted"> It scores the six qualities for every player in La Liga, so it takes a few seconds: that is why it does not run on its own.</span></p>`}
  <//>`;
}
