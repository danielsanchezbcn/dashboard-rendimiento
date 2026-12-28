// vista-compensacion.js — «Compensation or capacity?», el cuadro compartido (27/12/2026).
//
// Vivía dentro de `pages-cohen.js`, y cuando la pestaña Déficits lo necesitó, Déficits acabó importando una PANTALLA. La auditoría de
// arquitectura del 22/12/2026 señaló justo eso como el problema estructural número uno: «una pantalla importa componentes, nunca otra
// pantalla». Importar una pantalla entera para reutilizar un cuadro se trae su cargador de datos, sus filtros y sus dependencias, y abre la
// puerta a ciclos de importación que hoy no existen.
//
// Así que el cuadro vive aquí, en la capa `vista-*`, y lo importan las dos pantallas. Sigue siendo UN SOLO componente, que era lo
// importante: un veredicto no puede depender de en qué pantalla se mire.
import { html } from './libs.js';
import { useLoad } from './componentes.js';
import { useApp } from './context.js';
import { fmtDay } from './fechas.js';
import { asymText, listCatalog } from './catalogo.js';
import { asimClase } from './asim-ui.js';
import { defBanda } from './cohen.js';
import { dn, mismoTest } from './nombres.js';
import { compararSaltos, emparejarConCmj, parejaSlDe, resumenComparacion, filasComparacion } from './comparacion-saltos.js';
import { withReferenceWeights } from './relaciones.js';
import { expandRelative } from './relativos.js';
import { nf } from './util.js';

const EtiquetaBanda = ({ clave, bandas }) => {
  const d = defBanda(clave);
  if (!d) return html`<span class="muted">—</span>`;
  const limites = bandas?.suficiente ? ` · in La Liga: 0,5 SD = ${nf(bandas.limite05)} %, 1 SD = ${nf(bandas.limite1)} %` : '';
  // 23/12/2026: el grado de asimetría comparte aspecto en TODAS las pantallas —fondo negro, letra de color— y ya no se parece a un
  // percentil. El usuario lo vio así: «las etiquetas de asimetrías aparecen distintas en cada lugar».
  return html`<span class=${'grado-band g-' + d.banda} title=${`${d.titulo} (${d.rango})${limites}`}>${d.titulo}</span>`;
};

export function TablaCompensacionCapacidad({ player, perfil, minN }) {
  const { db, version } = useApp();
  const { data } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const test = catalog.tests.find((t) => !t.archived && mismoTest(t.name, 'SL CMJ'));
    if (!test) return { test: null };
    const [crudas, players, anthropometry] = await Promise.all([db.sessions.where('testId').equals(test.id).toArray(), db.players.toArray(), db.anthropometry.toArray()]);
    // 24/12/2026: las sesiones se EXPANDEN antes de usarlas. Este componente leía la tabla `sessions` en crudo, y las variables calculadas al vuelo
    // —ahora, el índice de aterrizaje del SL CMJ— no están ahí: se construyen al leer. Sin esto, la fila del aterrizaje decía «No SL CMJ» teniendo
    // el dato delante. Lo encontró la prueba de navegador al cambiar la variable de esa fila, no se vio escribiendo el código.
    const { sessions: sesiones } = expandRelative(catalog.variables, test.id, crudas, withReferenceWeights(anthropometry, players), { tests: catalog.tests, allSessions: crudas });
    return { test, sesiones, variables: catalog.variables.filter((v) => v.testId === test.id), players };
  }, [db, player.id, version]);
  if (!data) return html`<p class="muted">Loading the SL CMJ…</p>`;
  if (!data.test) return html`<p class="status warn">There is no “SL CMJ” test in the catalogue, so the bilateral jump cannot be compared with the unilateral one.</p>`;

  const playersById = Object.fromEntries((data.players ?? []).filter((p) => !p.synthetic).map((p) => [p.id, p]));
  const mias = (data.sesiones ?? []).filter((s) => s.playerId === player.id);
  const fechaCmj = [...new Set(perfil.filas.map((x) => x.fecha).filter(Boolean))].sort().pop() ?? null;
  const par = emparejarConCmj({ fechaCmj, sesionesSl: mias });

  // 27/12/2026: este cuerpo se movió a `filasComparacion`, en `comparacion-saltos.js`, porque la pestaña Déficits necesita los mismos
  // veredictos. Se llama desde las dos en lugar de copiarlo: un veredicto no puede depender de en qué pantalla se mire.
  const filas = filasComparacion({ perfil, variablesSl: data.variables, sesionesSl: data.sesiones, sesionPar: par.sesion, playersById, minN });
  const r = compararSaltos({ filas });

  const Nivel = ({ n }) => {
    if (!n?.clave) return html`<span class="muted" title=${n?.razon ?? 'Sin dato'}>—</span>`;
    const t = { bajo: 'Below', medio: 'At the mean', alto: 'Above' }[n.clave];
    const banda = { bajo: 'rojo', medio: 'amarillo', alto: 'verde' }[n.clave];
    // El título dice también QUÉ DIRECCIÓN se ha usado para decidir cuál es la pierna baja: con «más alto es mejor» la baja es la del número
    // menor, y al revés. Sin eso, la celda no se puede auditar, y la dirección sale del catálogo, donde el usuario puede cambiarla.
    const dir = n.direccion === 'lower' ? 'lower is better for this variable, so the low leg is the one with the higher number' : 'higher is better for this variable, so the low leg is the one with the lower number';
    // 23/12/2026: esta píldora NO es un percentil, y hasta hoy tenía exactamente el aspecto de uno (relleno de color, forma redonda). El usuario
    // pidió el 23/12 que lo que el dashboard CONCLUYE se distinga de una posición en una distribución: fondo negro y la letra en color
    // (`grado-band`), el mismo tratamiento que ya llevaban los grados de Cohen.
    return html`<span class=${'grado-band g-' + banda} title=${`${n.lado === 'L' ? 'Left' : 'Right'} leg: ${nf(n.valor, 1)}. La Liga: mean ${nf(n.media, 1)}, SD ${nf(n.sd, 1)} over ${n.n} legs. That is ${nf(Math.abs(n.z), 1)} SD ${n.z < 0 ? 'below' : 'above'}. Per the catalogue, ${dir}.`}>${t}</span>`;
  };
  const Asim = ({ d }) => (!Number.isFinite(d.pct)
    ? html`<span class="muted">no data</span>`
    : html`<strong class=${asimClase(d.pct) || null}>${asymText(d.pct, 1)}</strong> ${d.banda ? html`<${EtiquetaBanda} clave=${d.banda} bandas=${d.bandas} />` : html`<span class="muted" title=${d.bandas?.razon ?? ''}>no band</span>`}`);

  return html`<div class="comparacion">
    <p class="muted">${par.sesion
      ? html`CMJ of ${fmtDay(fechaCmj)} vs SL CMJ of ${fmtDay(par.sesion.date)}${par.dias ? html` · <strong>${par.dias} day${par.dias === 1 ? '' : 's'}</strong> apart` : ' · same day'}.`
      : html`<span class="status warn">${par.razon}</span>`}</p>
    ${par.aviso ? html`<p class="status warn">${par.aviso}</p>` : null}
    <div class="table-wrap cohen"><table class="cohen-comparacion compacta">
      <thead><tr>
        <th scope="col">Measure</th><th scope="col">CMJ (bilateral)</th><th scope="col">SL CMJ (unilateral)</th>
        <th scope="col">Low leg vs La Liga</th><th scope="col">Reading</th>
      </tr></thead>
      <tbody>${r.filas.map((x) => html`<tr key=${x.variable.id} class=${'fila-cohen fila-v-' + x.clave}>
        <th scope="row"><span class="cohen-fase-n">${x.def.orden}</span> ${dn(x.variable.name)}<small class="muted">${x.def.titulo}</small></th>
        <td><${Asim} d=${x.cmj} /></td>
        <td>${x.variableSl ? html`<${Asim} d=${x.sl} />` : html`<span class="muted" title=${`“${parejaSlDe(x.clave)?.nombre ?? '—'}” is not imported in the SL CMJ`}>not imported</span>`}</td>
        <td><${Nivel} n=${x.nivel} /></td>
        <td><span class=${x.def_veredicto?.banda ? 'grado-band g-' + x.def_veredicto.banda : 'muted'}>${x.def_veredicto?.titulo ?? '—'}</span><small class="muted">${x.lectura}${x.nota ? ` ${x.nota}` : ''}</small></td>
      </tr>`)}</tbody>
    </table></div>
    <p class="status" role="status">${resumenComparacion(r)}</p>
  </div>`;
}
