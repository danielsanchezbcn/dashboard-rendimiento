// normativo.js — las columnas del cuadro «Normative Benchmarking»: valor, percentil de La Liga, zona de la Premier y grado de Cohen de la
// asimetría, para un test y una base.
//
// 24/12/2026: `columnasNormativas` vivía dentro de `pages-normativo.js`, una PANTALLA, y la importaban otras TRES pantallas
// (`pages-composite.js`, `pages-deficits.js`, `pages-normativo-unificado.js`). Es lógica pura —no dibuja nada— así que una pantalla no es su
// sitio: tenerla ahí obligaba a tres pantallas a depender de una cuarta solo para hacer una cuenta. Esto no lo rompí yo al repartir
// `pages-evolucion.js`; estaba así desde antes y la prueba de acoplamiento lo sacó a la luz al subir el contador.

import { isRelative } from './relativos.js';
import { isAsymVariable } from './catalogo.js';
import { ruidoPorColumna, cambioReal } from './ruido.js';
import { valorBase, valorPrevio, variacionPct, personalBestFor, asimetriaDeBases } from './evolucion.js';
import { refContext } from './vista-percentiles.js';
import { asimetriaCohen } from './percentiles.js';
import { cambioEnSd } from './cohen.js';
import { placeAgainstPremier } from './premier.js';
import { puertaPara } from './excentrica.js';
import { findNatera, classifyNatera } from './natera.js';
import { isIsoDerived } from './isohold.js';
import { LOAD_VARIABLE_NAMES } from './catalogo-definicion.js';

// Valor, percentiles, Premier, Natera y asimetría de cada variable de un test para un jugador. ÚNICA fuente: la usan el cuadro Normative Benchmarking y el
// bloque de Déficits, para que un mismo dato no pueda salir distinto en dos sitios (el error «68 frente a 60/68» de 9m nació justo de tener dos cálculos).
export function columnasNormativas({ player, test, catalog, sessions, refData, vars, base, f, positionId }) {
  const { minN } = refData;
  const from = f.from ?? null, to = f.to ?? null;
  const playersById = Object.fromEntries(refData.players.map((p) => [p.id, p]));
  const histories = {}; for (const r of refData.records) (histories[r.playerId] ??= []).push(r);
  // Asimetría absoluta de cada jugador con ambos lados (misma base): cada medida se compara solo consigo misma.
  // 30/11/2026: la cuenta vive en percentiles.js (`entradasAsimetria`), compartida con «Strength vs. Perimeters», para que la misma asimetría no
  // pueda dar dos percentiles distintos según la pantalla. Aquí solo se le pasan las sesiones y los filtros de este cuadro.
  // 3/12/2026: donde antes iba el percentil de asimetría ahora va el GRADO DE COHEN (NORMAL / MOD HIGH / HIGH), por decisión del usuario. El cálculo
  // vive en percentiles.js (`asimetriaCohen`), compartido con «Strength vs. Perimeters», «Asimetrías» y «Déficits», para que la misma asimetría no
  // pueda recibir dos grados distintos según la pantalla. A diferencia del percentil, ahora también se calcula para las medidas que van en diferencia
  // absoluta (grados, centímetros, puntos): la media y la SD funcionan en cualquier unidad.
  // El suelo de ruido de este test, una sola vez por llamada (recorre las sesiones de la plantilla buscando parejas próximas).
  const ruidoCol = ruidoPorColumna(refData.sessions ?? [], {});
  // La puerta de la fase excéntrica de ESTE test (null mientras los umbrales estén apagados, que es lo normal).
  const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
  const gradoAsim = (v, magnitud) => asimetriaCohen({ sessions: refData.sessions, variable: v, players: playersById, histories, basis: base, positionId, from, to, protocolId: f.protocolId, minN, magnitud, puerta });
  return vars.map((v) => {
    const sides = v.sides === 'LR' ? ['L', 'R'] : ['S'];
    const srcVar = isRelative(v) ? catalog.variables.find((x) => x.id === v.formula.operands[0]) ?? null : null;
    const ctx = refContext({ refData, test, variable: v, sides, filters: f, playerId: player.id, positionId, srcVar });
    const nat = findNatera(test, v);
    const lado = {};
    for (const sd of sides) {
      const x = valorBase(sessions, v, sd, base, f);
      const act = valorBase(sessions, v, sd, 'last', f);
      const prev = valorPrevio(sessions, v, sd, f);
      // «Latest» se compara con la sesión previa; con Personal Average / Personal Best, el resultado de la última sesión se compara con ese valor.
      const vari = act ? variacionPct(act.value, base === 'last' ? prev?.value : x?.value) : null;
      // 3/12/2026 (método de Cohen): el MISMO cambio, además, en desviaciones típicas del grupo. Un 5 % de altura de salto y un 5 % de RFD no son
      // comparables —cada variable tiene su dispersión—, y en SD sí lo son: es como Cohen expresa el progreso en sus resúmenes longitudinales. El
      // porcentaje no se toca; esto va al lado, en pequeño. La dispersión es la de la plantilla por Personal Average, con el jugador fuera (D28a).
      const refVari = base === 'last' ? prev?.value : x?.value;
      const variSd = act ? cambioEnSd({ actual: act.value, referencia: refVari, valoresGrupo: ctx.entries('pa', null).filter((e) => e.playerId !== player.id).map((e) => e.value) }) : null;
      const pbReason = base === 'pb' && !x && act ? personalBestFor(sessions, v, sd, f).reason ?? null : null;
      // 20/12/2026, decisión del usuario: la variación se marca en TODAS las pantallas cuando no supera el error de medición, y no solo en
      // Asimetrías y el cuadro unificado. Se calcula aquí, junto al porcentaje que acompaña, con la misma `cambioReal` de ruido.js, y así
      // Normative, el COMPOSITE, Déficits y el cuadro unificado reciben la misma respuesta en vez de pedírsela cada uno por su cuenta.
      const rn = ruidoCol.get(`${v.testId}.${v.id}.${sd}`) ?? null;
      const real = act ? cambioReal(refVari, act.value, rn?.te) : null;
      lado[sd] = { x, act, prev, vari, variSd, pbReason, ruido: rn, real, ev: x ? ctx.evalValor(x.value, base, positionId) : null, pl: x && ctx.plRef ? placeAgainstPremier(ctx.plRef, x.value) : null, nat: nat && x ? classifyNatera(nat, x.value) : null };
    }
    const L = lado.L?.x, R = lado.R?.x;
    // 20/12/2026: la regla de «misma medición» vive en `asimetriaDeBases`, compartida con la pantalla de Asimetrías y con la referencia de
    // plantilla. Cuando los dos lados no son de la misma sesión no hay asimetría, y `asimReason` dice por qué en vez de dejar un hueco mudo.
    const { pct: asim, reason: asimReason } = asimetriaDeBases(v, L, R, base);
    const evAsim = Number.isFinite(asim) && sides.length === 2 ? gradoAsim(v, asim) : null;
    return { v, sides, span: sides.length, lado, asim, asimReason, evAsim, ctx, nat, hayPl: !!ctx.plRef, est: !!ctx.plRef?.estimated, asy: isAsymVariable(v) };
  });
}


// Iso-Hold y RM: orden de columnas pedido por el usuario (11/11/2026) — MVIC iso-push, carga externa, %PIMA y %SW/%BW. En el resto de tests no cambia nada.
const ORDEN_ISO = (v) => {
  const op = isIsoDerived(v) ? v.formula.op : null;
  if (op === 'ISO_MVIC') return 0;
  if (!op && LOAD_VARIABLE_NAMES.some((n) => n.toLowerCase() === String(v.name ?? '').trim().toLowerCase())) return 1;
  if (op === 'ISO_PIMA') return 2;
  if (op === 'ISO_LOAD_SW' || op === 'ISO_LOAD_BW') return 3;
  return op === 'RM_EST' ? 4 : 5;
};
export const ordenIsoHold = (vars) => (vars.some(isIsoDerived) ? vars.map((v, i) => [v, i]).sort((a, b) => ORDEN_ISO(a[0]) - ORDEN_ISO(b[0]) || a[1] - b[1]).map(([v]) => v) : vars);
