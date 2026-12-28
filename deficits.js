// deficits.js — el cálculo de los déficits de un jugador, fuera de su pantalla (28/12/2026).
//
// POR QUÉ SE MUEVE. El bloque «Findings that repeat» pasa de Déficits a Asimetrías a petición del usuario, y los patrones se calculan sobre los
// MISMOS déficits: `patronesDeJugador` necesita `cargarDatosDeficits` y `calcularDeficits`. Si Asimetrías los importara de `pages-deficits.js`
// estaría importando una PANTALLA, que es justo lo que la auditoría del 22/12/2026 señaló como problema número uno y lo que el trinquete de
// `prueba-arquitectura.test.mjs` vigila desde el 27/12.
//
// La propuesta de intervención ya los importaba así desde hace semanas, así que este movimiento no solo evita una importación nueva: quita una
// que ya estaba. El tope del trinquete baja con ella.
//
// Ni una cuenta cambia: el cuerpo es el que estaba, con sus comentarios.
import { expandRelative, isViewable, hasData, isRelative, orderVars } from './relativos.js';
import { isAsymVariable, variableExcluidaDeDeficits, asimetriaLR, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { columnasNormativas, ordenIsoHold } from './normativo.js';
import { quantile } from './percentiles.js';
import { margenDe } from './asimetria-contexto.js';
import { esTestDeCarga, esPorcentajeBW } from './isohold.js';
// Qué grados de Cohen entran en Déficits. Decisión del usuario (3/12/2026), sabiendo el número: con ~20 asimetrías y 22 jugadores, solo HIGH marca al
// 17 % en cada variable y HIGH + MOD HIGH al 28 %; el criterio anterior (percentil ≤ 35) marcaba al 36 %.
const BANDAS_DEFICIT = ['alta', 'mod-alta'];

import { leerBase } from './lectura-base.js';
import { claveRuido } from './ruido.js';
import { deficitsHip, ultimaValoracion, valoracionPrevia } from './hip.js';
import { testHip, PERFIL_TOBILLO } from './hip-excel.js';
import { deficitsTobillo } from './tobillo.js';
import { deficitsAsimetriaNme, defDeTest } from './nme-asimetrias.js';

// Déficits de un jugador: una fila por variable y lado cuyo percentil de rendimiento de La Liga sea ≤ umbral, más las asimetrías con percentil bajo
// (en asimetría, percentil bajo = asimetría grande). Lógica pura sobre lo ya calculado: no vuelve a decidir cómo se calcula un percentil.
// 25/11/2026 (fallo encontrado por el usuario): este bloque compara SIEMPRE contra toda La Liga, nunca contra la posición del jugador. Antes recibía la
// posición principal del jugador y se la pasaba a `columnasNormativas`, que entonces calculaba el percentil solo entre los de su posición. En los tests
// que pocos jugadores han hecho, esa muestra no llega al mínimo y la variable desaparecía de la lista **sin decir nada**, aunque su percentil de La Liga
// fuera 9. Además contradecía lo que dice la propia tarjeta («el mismo percentil que Normative Benchmarking») y la decisión 121. Ya no se pasa posición.
// Tres estados, los mismos del cuadro de asimetrías y con las mismas palabras: el hallazgo supera lo que una repetición podría cambiar, no lo supera,
// o no se sabe porque ese test no tiene datos de fiabilidad. Sin magnitud que juzgar (un hallazgo sin P50 de referencia) tampoco se sabe: no se
// inventa un «confirmado» por no tener con qué compararlo.
function fiabilidadDe(magnitud, ruido, confianza) {
  const margen = margenDe(ruido, confianza);
  if (!Number.isFinite(margen) || !Number.isFinite(magnitud)) return { margen: null, fiabilidad: 'sin-datos' };
  return { margen, fiabilidad: magnitud > margen ? 'fuera' : 'dentro' };
}

export function deficitsDeTest({ player, test, catalog, refData, base, umbral }) {
  const mias = refData.sessions.filter((s) => s.playerId === player.id);
  if (!mias.length) return { filas: [], sinMuestra: [] };
  const visibles = catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, mias) && !isAsymVariable(v) && !variableExcluidaDeDeficits(v));
  // Tests de carga (iso-hold y todos los RM): solo el %BW (25/11/2026, petición del usuario). Los kilos no son comparables entre jugadores, y el MVIC
  // iso-push, el %PIMA y el 1RM estimado se calculan desde esa misma carga: listarlos sería el mismo déficit contado tres o cuatro veces. La asimetría
  // del test sigue apareciendo, calculada sobre el %BW, que es la misma que la de los kilos.
  const candidatas = esTestDeCarga(test.id, catalog.variables) ? visibles.filter(esPorcentajeBW) : visibles;
  // Si una variable tiene su versión relativa al peso con datos (Peak Force → Peak Force relativo, Max Force → Max Force relativo), se lista solo la
  // relativa: es la que permite comparar entre jugadores, y las dos juntas serían el mismo déficit contado dos veces (12/11/2026).
  const conRelativa = new Set(candidatas.filter((v) => isRelative(v)).map((v) => v.formula.operands[0]));
  const vars = ordenIsoHold(orderVars(candidatas.filter((v) => !conRelativa.has(v.id))));
  if (!vars.length) return { filas: [], sinMuestra: [] };
  const cols = columnasNormativas({ player, test, catalog, sessions: mias, refData, vars, base, f: {}, positionId: null });
  const out = []; const sinMuestra = [];
  // Asimetría de la última sesión y de la anterior, para poder compararlas (la asimetría ya es un %, así que su cambio se da en PUNTOS porcentuales).
  const asimDe = (c, campo) => { const L = c.lado.L?.[campo], R = c.lado.R?.[campo]; return L && R ? asimetriaLR(c.v, L.value, R.value) : null; };
  for (const c of cols) {
    for (const sd of c.sides) {
      const l = c.lado[sd], ev = l?.ev;
      // Sin dirección «mejor/peor» el percentil solo dice dónde cae en La Liga, no si es un déficit: esas variables no entran.
      if (!l?.x || !ev) continue;
      // Lo que no se puede evaluar se anota para decirlo en pantalla, en vez de desaparecer sin más (25/11/2026).
      if (!ev.sufficient) { sinMuestra.push({ test, variable: c.v, side: sd, n: ev.n, minN: ev.minN, razon: ev.reason ?? '' }); continue; }
      if (ev.band === null || ev.positional || ev.percentilePerf > umbral) continue;
      // La misma comparación que muestra Normative Benchmarking para esa base: viene ya calculada en `columnasNormativas`, no se recalcula aquí.
      // 15/12/2026 (pedido del usuario): además del percentil se guarda el valor que marca el P50 de la referencia, para poder enseñarlo como
      // objetivo en Specific Intervention Proposal. Se calcula con las MISMAS entradas con las que se ha evaluado la fila y sin el propio
      // jugador dentro (regla D28a), que es como ya lo hace el cambio en SD de esta misma pantalla.
      const refs50 = c.ctx.entries(base, null).filter((e) => e.playerId !== player.id).map((e) => e.value).filter((x) => Number.isFinite(x));
      const p50 = refs50.length ? quantile(refs50, 0.5) : null;
      // ¿Lo borraría una repetición del test? Para un déficit de percentil la pregunta NO es la de la asimetría: lo que se juzga es la DISTANCIA
      // al P50, porque si esa distancia cabe dentro de lo que una repetición puede mover, una repetición lo deja en el P50 o por encima. Por eso
      // el error típico que se usa es el de ESTA columna (`refData.ruido`), no el de la asimetría, que mide otra cosa. Aplicarle aquí el margen
      // de la asimetría sería repetir el error de concepto del 23/12 (MDC95 donde tocaba el margen de una sola medida).
      const fi = fiabilidadDe(Number.isFinite(p50) ? Math.abs(l.x.value - p50) : null, refData.ruido?.get(claveRuido(test.id, c.v.id, sd)), refData.confianza);
      out.push({ tipo: 'valor', test, variable: c.v, side: sd, value: l.x.value, date: l.x.date, from: l.x.from ?? l.x.date, unit: c.v.unit ?? '', ev, p50, vari: l.vari ?? null, variSd: l.variSd ?? null, variPuntos: null, ...fi });
    }
    // 3/12/2026 (decisión del usuario): la asimetría entra en Déficits por el GRADO DE COHEN —HIGH y MOD HIGH—, no por el percentil de asimetría,
    // que desaparece de todo el dashboard. Los tests de NME con criterio propio en diferencia absoluta (grados, centímetros, puntos) quedan fuera de
    // aquí: ya tienen su bloque propio más abajo, y entrar por los dos sitios sería el mismo hallazgo contado dos veces.
    if (c.evAsim && c.evAsim.suficiente && BANDAS_DEFICIT.includes(c.evAsim.banda) && !defDeTest(test)) {
      const act = asimDe(c, 'act'), ref = base === 'last' ? asimDe(c, 'prev') : c.asim;
      const variPuntos = Number.isFinite(act) && Number.isFinite(ref) ? Math.abs(act) - Math.abs(ref) : null;
      out.push({ tipo: 'asimetria', test, variable: c.v, side: null, value: Math.abs(c.asim), asimSigno: c.asim, L: c.lado.L?.x?.value ?? null, R: c.lado.R?.x?.value ?? null,
        date: c.lado.L?.x?.date ?? null, unit: esDiferenciaAbsoluta(c.v) ? unidadAsimetria(c.v) : '%', ev: c.evAsim, vari: null, variPuntos,
        // Aquí sí: lo que se juzga es el TAMAÑO de la asimetría contra el margen de la propia asimetría, igual que en el cuadro de métricas.
        ...fiabilidadDe(Math.abs(c.asim), refData.ruidoAsim?.get(claveRuido(test.id, c.v.id, 'ASIM')), refData.confianza) });
    }
  }
  return { filas: out, sinMuestra };
}

// Carga y cálculo de los déficits de un jugador. Vivía dentro del componente; desde el 15/12/2026 vive aquí porque lo usan DOS pantallas: esta y el
// botón de automatizar de Specific Intervention Proposal. Escrito dos veces, acabarían siendo dos criterios distintos de «déficit», que es justo lo
// que el proyecto ya ha pagado otras veces. Ni una cuenta cambia: el cuerpo es el que estaba.
export async function cargarDatosDeficits(db, player, crudo = null) {
    // `crudo` es la lectura de base ya hecha por quien llama. Sin ella se lee aquí, igual que siempre: el botón de automatizar de la propuesta de
    // intervención llama sin nada y no se entera de este cambio.
    const { catalog, allSessions, players, records, positions, minN, anth } = crudo ?? await leerBase(db);
    const conDatos = new Set(allSessions.filter((s) => s.playerId === player.id).map((s) => s.testId));
    const porTest = new Map();
    for (const s of allSessions) (porTest.get(s.testId) ?? porTest.set(s.testId, []).get(s.testId)).push(s);
    const tests = catalog.tests.filter((t) => conDatos.has(t.id) && !t.archived);
    const refs = [];
    for (const t of tests) {
      const { sessions } = expandRelative(catalog.variables, t.id, porTest.get(t.id) ?? [], anth, { tests: catalog.tests, allSessions });
      refs.push([t, { sessions, players, records, positions, minN }]);
    }
    // Exploración de cadera (27/11/2026): no va por percentil, sino por criterio clínico, así que no pasa por `refs`. Se coge la ÚLTIMA valoración
    // válida del jugador: un grado clínico no se promedia ni se escoge «el mejor», y por eso este bloque no depende del selector Latest / PA / PB.
    const hip = testHip(catalog);
    const misSesiones = allSessions.filter((s) => s.playerId === player.id);
    const hipSesion = hip ? ultimaValoracion(misSesiones, hip.test.id) : null;
    const hipPrevia = hip ? valoracionPrevia(misSesiones, hip.test.id) : null;
    // Lo mismo con el dorsiflexión de tobillo en carga (28/11/2026): criterio clínico, no percentil. Por debajo de 9 cm y asimetría de 2 cm o más.
    const tob = testHip(catalog, PERFIL_TOBILLO);
    const tobSesion = tob ? ultimaValoracion(misSesiones, tob.test.id) : null;
    const tobPrevia = tob ? valoracionPrevia(misSesiones, tob.test.id) : null;
    // Asimetrías de NME en diferencia absoluta, con el umbral de cada test (29/11/2026). Viven en su propio bloque, no mezcladas con las de porcentaje.
    const asimNme = deficitsAsimetriaNme({ catalog, sessions: allSessions.filter((s) => s.playerId === player.id) });
    return { catalog, refs, minN, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme };
}

// Las filas de déficit a partir de esos datos, con la base y el umbral elegidos. Separado del componente por lo mismo que `cargarDatosDeficits`:
// el botón de automatizar de Specific Intervention Proposal tiene que aplicar EXACTAMENTE estos criterios, no una segunda versión parecida.
export function calcularDeficits(data, { player, base = 'last', umbral = 35 } = {}) {
  const { catalog, refs, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme } = data;
  const tobDef = tob?.porClave?.tobillo ? deficitsTobillo({ variable: tob.porClave.tobillo, sesion: tobSesion, previa: tobPrevia }) : { fecha: null, nota: '', filas: [], asimetria: { defined: false } };
  const hipDef = hip ? deficitsHip({ variables: catalog.variables, testId: hip.test.id, sesion: hipSesion, previa: hipPrevia }) : { fecha: null, nota: '', filas: [], explorado: 0 };
  const u = Number.isFinite(Number(umbral)) ? Math.min(99, Math.max(1, Number(umbral))) : 35;
  const porTest = refs.map(([test, refData]) => deficitsDeTest({ player, test, catalog, refData, base, umbral: u }));
  const filas = porTest.flatMap((x) => x.filas);
  const sinMuestra = porTest.flatMap((x) => x.sinMuestra);
  return { filas, sinMuestra, hipDef, tobDef, asimNme, umbral: u };
}
