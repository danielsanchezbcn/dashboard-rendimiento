// salud-datos.js — qué datos de la base están distorsionando lo demás (28/12/2026).
//
// POR QUÉ EXISTE. Los grados de asimetría del dashboard son los de Daniel Cohen: NORMAL, MOD HIGH y HIGH salen de **media + 0,5·SD** y **media +
// SD** de la plantilla. Esa convención es la que hace comparables estos números con sus informes, así que no se toca. Pero media y SD son, por
// construcción, sensibles a un valor extremo: basta uno para mover el listón de todos.
//
// Y eso ya estaba pasando. Medido en la base real del 27/12/2026: un único registro de `MEAN ACTIVE STIFFNESS` con 3.232.000, cuando la mediana de
// esa variable es 48.680, subía su umbral HIGH de 101.599 a 370.211. Con el listón 3,6 veces más alto, **ningún jugador podía salir marcado nunca
// en esa variable**. No era un detalle estético: era una variable apagada sin que nada lo dijera.
//
// LO QUE ESTE MÓDULO NO HACE, y es lo más importante: no excluye nada. Enseña, y el usuario decide. Un valor raro puede ser un error de medida o
// puede ser el hallazgo del año, y esa diferencia no la puede juzgar el código.
import { isAsymVariable } from './catalogo.js';

export const FACTOR_SOSPECHA = 5;   // veces la mediana de su propia variable
export const MIN_DATOS = 20;        // por debajo de esto, la mediana no es un punto de comparación fiable

const mediana = (xs) => { const a = [...xs].sort((x, y) => x - y); const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const mediaSd = (xs) => { const n = xs.length; const m = xs.reduce((a, x) => a + x, 0) / n; return { media: m, sd: Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / n) }; };

/**
 * ¿Entra esta variable en la comprobación?
 *
 * SOLO variables de magnitud. **Las asimetrías quedan fuera, y es la decisión más importante del módulo.** Una asimetría tiene la mediana cerca de
 * cero, así que una de verdad grande —un 57 % frente a una mediana de 1,5 %— aparece a 39 veces la mediana y cualquier detector la marcaría como
 * atípica. No lo es: es exactamente lo que el dashboard existe para encontrar. Un aviso que sugiriera excluirla estaría pidiendo borrar el mejor
 * hallazgo de la base.
 */
export const esMagnitud = (v) => !!v && !v.archived && !isAsymVariable(v) && (v.unit ?? '') !== '%';

/**
 * Valores muy lejos de la distribución de su propia variable, con lo que cambiarían los umbrales si se excluyeran.
 *
 * El impacto se calcula sobre los DOS umbrales que el usuario usa, no sobre un estadístico abstracto: así la pantalla puede decir «quitando esto,
 * el umbral HIGH baja de X a Y», que es la frase con la que se decide.
 */
export function valoresSospechosos({ variables = [], tests = [], sessions = [], factor = FACTOR_SOSPECHA, minDatos = MIN_DATOS } = {}) {
  const porVar = new Map(variables.map((v) => [v.id, v]));
  const nomTest = new Map(tests.map((t) => [t.id, t.name]));
  const datos = new Map();   // variableId -> [{x, playerId, fecha, lado}]
  for (const s of sessions) {
    if (s.synthetic || (s.status && s.status !== 'valid')) continue;
    for (const [vid, celda] of Object.entries(s.values ?? {})) {
      const v = porVar.get(Number(vid));
      if (!esMagnitud(v)) continue;
      for (const [lado, x] of Object.entries(celda ?? {})) {
        if (!Number.isFinite(x)) continue;
        if (!datos.has(v.id)) datos.set(v.id, []);
        datos.get(v.id).push({ x, playerId: s.playerId, fecha: s.date ?? null, lado, sesionId: s.id ?? null });
      }
    }
  }
  const out = [];
  for (const [vid, lista] of datos) {
    const xs = lista.map((p) => p.x);
    if (xs.length < minDatos) continue;
    const med = mediana(xs);
    if (!(med > 0)) continue;                       // sin una mediana positiva no hay «veces la mediana» que valga
    const sosp = lista.filter((p) => p.x / med >= factor);
    if (!sosp.length) continue;
    const v = porVar.get(vid);
    for (const p of sosp) {
      const limpio = xs.filter((x, i) => !(lista[i].x === p.x && lista[i].playerId === p.playerId && lista[i].fecha === p.fecha && lista[i].lado === p.lado));
      if (limpio.length < 2) continue;
      const con = mediaSd(xs), sin = mediaSd(limpio);
      out.push({
        variableId: vid, variable: v.name, test: nomTest.get(v.testId) ?? '—', unidad: v.unit ?? '',
        valor: p.x, mediana: med, veces: p.x / med, playerId: p.playerId, fecha: p.fecha, lado: p.lado, sesionId: p.sesionId, n: xs.length,
        umbrales: {
          modAlta: con.media + 0.5 * con.sd, modAltaSin: sin.media + 0.5 * sin.sd,
          alta: con.media + con.sd, altaSin: sin.media + sin.sd,
        },
      });
    }
  }
  // Primero lo que más mueve el listón, que es lo que más urge mirar; a igualdad, lo más extremo.
  const empuje = (r) => (r.umbrales.altaSin > 0 ? (r.umbrales.alta - r.umbrales.altaSin) / r.umbrales.altaSin : 0);
  return out.sort((a, b) => empuje(b) - empuje(a) || b.veces - a.veces);
}

/** Sesiones repetidas: el mismo jugador, el mismo test y el mismo día más de una vez. Una de las dos sobra casi siempre, pero cuál es cosa suya. */
export function sesionesDuplicadas({ tests = [], sessions = [] } = {}) {
  const nomTest = new Map(tests.map((t) => [t.id, t.name]));
  const c = new Map();
  for (const s of sessions) {
    if (s.synthetic || (s.status && s.status !== 'valid')) continue;
    const k = `${s.playerId}|${s.testId}|${s.date ?? ''}`;
    if (!c.has(k)) c.set(k, []);
    c.get(k).push(s);
  }
  return [...c.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => {
    const [playerId, testId, fecha] = k.split('|');
    return { playerId: Number(playerId), testId: Number(testId), test: nomTest.get(Number(testId)) ?? '—', fecha, n: v.length, ids: v.map((s) => s.id) };
  }).sort((a, b) => b.n - a.n || String(a.fecha).localeCompare(String(b.fecha)));
}

/**
 * Variables con datos que NO se pueden graduar: sin dirección y sin escala propia, así que el dashboard no sabe si más es mejor o peor.
 *
 * Las asimetrías quedan fuera por decisión del usuario (D50, 7/11/2026): en una asimetría con signo un «mejor» no tiene sentido, así que no llevar
 * dirección es lo correcto y marcarlas aquí sería ruido. Las que tienen escala propia (rango articular 0-3, impingement, dorsiflexión en cm) se
 * juzgan con su criterio clínico y tampoco necesitan dirección.
 */
export function variablesSinCriterio({ variables = [], tests = [], sessions = [] } = {}) {
  const conDatos = new Set();
  for (const s of sessions) {
    if (s.synthetic || (s.status && s.status !== 'valid')) continue;
    for (const [vid, celda] of Object.entries(s.values ?? {})) {
      if (Object.values(celda ?? {}).some((x) => Number.isFinite(x))) conDatos.add(Number(vid));
    }
  }
  const nomTest = new Map(tests.map((t) => [t.id, t.name]));
  return variables
    .filter((v) => !v.archived && conDatos.has(v.id) && !v.direction && !v.escala && !isAsymVariable(v))
    .map((v) => ({ variableId: v.id, variable: v.name, test: nomTest.get(v.testId) ?? '—', unidad: v.unit ?? '' }))
    .sort((a, b) => a.test.localeCompare(b.test) || a.variable.localeCompare(b.variable));
}
