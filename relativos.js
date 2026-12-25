// relativos.js — fase 6b: valores relativos (BW o SW) de las variables «relativas» del catálogo, calculados al vuelo y SIN guardarlos.
// valor relativo = fuerza del lado (N) ÷ (factor × masa corporal (kg) × 9,80665); factor 1 en BW, el de la fórmula en SW (0,29; 0,05 en el calf raise).
// Masa (regla del 8/11/2026, común a todos los cálculos): la masa corporal MEDIDA más cercana a la fecha de la sesión, anterior o posterior, o el peso de
// referencia del jugador si no tiene ninguna medición. Sin masa ni peso de referencia no hay valor relativo (se cuenta y se avisa); el valor absoluto no se toca.
// También calcula, al vuelo, las variables del Iso-Hold y el 1RM estimado de 12RM (D5): ver isohold.js.
import { G, massNearest, legNearest } from './relaciones.js';
import { isIsoDerived, isoHoldValues, rmEstimate } from './isohold.js';
import { todayIso } from './fechas.js';
import { SW_FACTOR_DEFAULT, landingIndex } from './catalogo.js';

// LOAD_BW (23/11/2026, petición del usuario para el Leg Press 45° 8RM): el origen es una CARGA EN KILOS, no una fuerza en newtons, así que no se divide
// por g. Carga ÷ masa corporal × 100, con la masa medida más cercana a la FECHA DE LA SESIÓN (o el peso de referencia), que es el criterio general del
// dashboard. No se confunde con ISO_LOAD_BW, que es el de los iso-hold y usa a propósito la masa más cercana a HOY. Vale para carga única y por pierna.
export const REL_OPS = ['REL_BW', 'REL_SW', 'REL_LEVER', 'LOAD_BW'];
// 24/12/2026 — El índice de aterrizaje (`LANDING_IDX`) también se calcula al vuelo y tampoco se guarda, pero NO es una relativa: no divide por la masa
// corporal sino por la altura que ha saltado esa misma pierna, así que no necesita antropometría y nunca se queda sin dato por falta de masa. Por eso
// tiene su propio reconocedor en vez de entrar en `REL_OPS`, donde heredaría el aviso de «sesiones sin masa previa» que aquí no significaría nada.
export const esIndiceAterrizaje = (v) => v?.kind === 'derived' && v?.formula?.op === 'LANDING_IDX' && v.formula.operands?.length === 2;
export const esCargaRelativa = (v) => v?.formula?.op === 'LOAD_BW';
export const isRelative = (v) => v?.kind === 'derived' && REL_OPS.includes(v.formula?.op) && v.formula.operands?.length === 1;
export const isViewable = (v) => !v.archived && (v.kind === 'raw' || isRelative(v) || isIsoDerived(v) || esIndiceAterrizaje(v));
// ¿Hay datos para mostrar la variable? Una relativa se ofrece si hay dato de origen, aunque falte la masa (entonces se explica por qué no hay valor).
export const hasData = (v, sessions) => sessions.some((s) => s.values?.[v.id] || ((isRelative(v) || isIsoDerived(v) || esIndiceAterrizaje(v)) && s.values?.[v.formula.operands[0]]));
// En los tests isométricos (los únicos con variables relativas BW/SW) la medida relativa va ANTES que su valor absoluto y es la que se muestra por defecto.
export function orderVars(vars) {
  const rel = vars.filter(isRelative);
  const bySrc = new Map(rel.map((r) => [r.formula.operands[0], r]));
  const out = [];
  for (const v of vars) {
    if (isRelative(v) && vars.some((x) => x.id === v.formula.operands[0])) continue; // ya se coloca junto a su origen
    if (bySrc.has(v.id)) out.push(bySrc.get(v.id));
    out.push(v);
  }
  return out;
}
// Variable por defecto: la primera (la relativa va antes que la absoluta) que tenga algún valor calculado; si la relativa no tiene ninguno
// (p. ej. jugadores sin masa corporal ni peso de referencia), se muestra la absoluta en vez de una pantalla vacía.
// Tests que enseñan POR DEFECTO una variable concreta, por encima de la regla del RSI. El Squat Jump está en Fast Dynamic Strength, así que la
// regla general le ponía el RSI delante; el usuario quiere ver el Jump Height (10/12/2026). Se declara aquí, por nombre de test y de variable, para
// que sea una excepción VISIBLE y no un «if» escondido en una pantalla: cualquier otro test que necesite lo mismo se añade a esta lista.
export const DEFECTO_POR_TEST = { 'squat jump': 'jh (imp-mom)' };
const limpia = (x) => String(x ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
export const variableDefectoDe = (test) => DEFECTO_POR_TEST[limpia(test?.name)] ?? null;

export const defaultVar = (vars, sessions, preferRsi = false, nombrePreferido = null) => {
  const con = (v) => sessions.some((s) => s.values?.[v.id]);
  // La excepción por test manda sobre el RSI, pero solo si esa variable existe y tiene datos: si no, se sigue con la regla de siempre antes que
  // dejar la pantalla vacía.
  if (nombrePreferido) { const p = vars.find((v) => limpia(v.name) === limpia(nombrePreferido) && con(v)); if (p) return p; }
  // Fast Dynamic Strength y Reactive Strength: si el test tiene RSI (y no es una asimetría), se muestra primero.
  if (preferRsi) { const rsi = vars.find((v) => /\bRSI\b/i.test(v.name) && !/asym|asimetr/i.test(v.name) && con(v)); if (rsi) return rsi; }
  return vars.find(con) ?? vars[0];
};
// ¿El test pertenece a Fast Dynamic Strength o Reactive Strength? (por el nombre de su manifestación)
export const prefiereRsi = (test, catalog) => ['fast dynamic strength', 'reactive strength'].includes(String(catalog?.manifestations?.find((m) => m.id === test?.manifestationId)?.name ?? '').trim().toLowerCase());
export const relFactor = (v) => (v.formula.op === 'REL_SW' ? Number(v.formula.params?.factor ?? SW_FACTOR_DEFAULT) : 1);

// Devuelve { sessions, omitted: { [variableRelativaId]: nº de sesiones sin masa previa } }. Añade values[relId] = {L,R,S} a copias de las sesiones.
export function expandRelative(variables, testId, sessions, anthropometry, ctx = null, today = todayIso()) {
  const rels = variables.filter((v) => v.testId === testId && isRelative(v));
  const test = ctx?.tests?.find((t) => t.id === testId);
  const iso = test ? isoHoldValues({ variables, test, sessions, ctx, anthropometry, today }) : null;
  const rm = variables.filter((v) => v.testId === testId && isIsoDerived(v) && v.formula.op === 'RM_EST');
  const idx = variables.filter((v) => v.testId === testId && esIndiceAterrizaje(v));
  if (!rels.length && !iso && !rm.length && !idx.length) return { sessions, omitted: {} };
  const byPlayer = new Map();
  for (const a of anthropometry) (byPlayer.get(a.playerId) ?? byPlayer.set(a.playerId, []).get(a.playerId)).push(a);
  const omitted = { ...(iso?.omitted ?? {}), ...Object.fromEntries(rels.map((r) => [r.id, 0])), ...Object.fromEntries(rm.map((r) => [r.id, 0])) };
  const out = sessions.map((s) => {
    let values = null;
    const extra = iso?.values.get(s.id);
    if (extra) values = { ...s.values, ...extra };
    for (const r of rm) {
      const e = rmEstimate(r, s, anthropometry);
      if (e === undefined) continue;
      if (e === null) { omitted[r.id]++; continue; }
      values ??= { ...s.values };
      values[r.id] = e;
    }
    // El índice de aterrizaje, lado a lado: fuerza del lado ÷ altura del MISMO lado. Cruzar los lados daría un número sin significado, así que si a un
    // lado le falta cualquiera de los dos datos, ese lado se queda sin índice y el otro se calcula igual.
    for (const r of idx) {
      const fuerza = s.values?.[r.formula.operands[0]];
      const altura = s.values?.[r.formula.operands[1]];
      if (!fuerza || !altura) continue;
      const v = {};
      for (const k of ['L', 'R', 'S']) {
        const x = landingIndex(fuerza[k], altura[k]);
        if (x !== null) v[k] = x;
      }
      if (!Object.keys(v).length) continue;
      values ??= { ...s.values };
      values[r.id] = v;
    }
    for (const r of rels) {
      const src = s.values?.[r.formula.operands[0]];
      if (!src) continue;
      const f = relFactor(r);
      if (!(f > 0)) continue;
      const m = massNearest(byPlayer.get(s.playerId) ?? [], s.date);
      if (!m) { omitted[r.id]++; continue; }
      const lever = r.formula.op === 'REL_LEVER' ? legNearest(byPlayer.get(s.playerId) ?? [], s.date) : null;
      if (r.formula.op === 'REL_LEVER' && !lever) { omitted[r.id]++; continue; }
      const rel = {};
      for (const k of ['L', 'R', 'S']) {
        if (!Number.isFinite(src[k])) continue;
        if (esCargaRelativa(r)) rel[k] = (src[k] / m.kg) * 100; // carga en kg: sin g, y en porcentaje
        else rel[k] = lever ? (src[k] * lever.m) / m.kg : src[k] / (f * m.kg * G);
      }
      values ??= { ...s.values };
      values[r.id] = rel;
    }
    return values ? { ...s, values } : s;
  });
  return { sessions: out, omitted };
}
