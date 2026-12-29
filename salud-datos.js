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
import { isAsymVariable, variableExcluidaDeAsimetrias, testExcluidoDeAsimetrias } from './catalogo.js';
import { isRelative } from './relativos.js';
import { esTestDeCarga } from './isohold.js';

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

/**
 * Dónde la configuración del usuario deja DOS variables que darán exactamente la misma asimetría (28/12/2026).
 *
 * Una variable relativa divide los dos lados por el mismo peso, así que su asimetría es idéntica a la de la absoluta de la que sale. Si las dos
 * están activas en Asimetrías, la tabla enseña la misma cifra dos veces con nombres distintos.
 *
 * Esto NO lo arregla el dashboard por su cuenta, y es deliberado. Hubo dos intentos de resolverlo con una regla —descartar siempre la relativa, y
 * después lo contrario— y los dos chocaban con lo que el usuario ya decide en el catálogo. Él lo zanjó: «si yo he seleccionado manualmente las que
 * quiero que aparezcan (…) ¿no sería mejor que simplemente revises lo que he configurado en busca de incoherencias?». Esto es esa revisión.
 *
 * Los tests de carga externa quedan fuera: ahí solo se lista el %BW por decisión suya del 26/11/2026, así que no puede haber duplicado.
 */
export function paresDuplicados({ variables = [], tests = [] } = {}) {
  const porId = new Map(variables.map((v) => [v.id, v]));
  const nomTest = new Map(tests.map((t) => [t.id, t.name]));
  const porTest = new Map(tests.map((t) => [t.id, t]));
  const activa = (v) => v && !v.archived && !variableExcluidaDeAsimetrias(v) && v.sides === 'LR';
  const out = [];
  for (const rel of variables) {
    if (!activa(rel) || !isRelative(rel)) continue;
    const t = porTest.get(rel.testId);
    if (!t || t.archived || testExcluidoDeAsimetrias(t) || esTestDeCarga(rel.testId, variables)) continue;
    const abs = porId.get(rel.formula?.operands?.[0]);
    if (!activa(abs)) continue;
    out.push({ testId: rel.testId, test: nomTest.get(rel.testId) ?? '—', absoluta: abs.name, relativa: rel.name, absolutaId: abs.id, relativaId: rel.id });
  }
  return out.sort((a, b) => a.test.localeCompare(b.test) || a.absoluta.localeCompare(b.absoluta));
}

// Umbral de «variable habitual»: la que trae al menos este porcentaje de las sesiones de su test. Por debajo no se juzga que falte, porque
// puede ser una variable que se añadió a mitad de temporada y que las sesiones viejas no podían traer.
export const HABITUAL = 0.9;

/**
 * Sesiones a las que les faltan variables que casi todas las demás sesiones del MISMO test sí traen.
 *
 * Por qué existe (29/12/2026): el cuadro «Compensation or capacity?» de Unai Hernández decía «No SL CMJ for this player» en dos filas. El
 * jugador sí tenía SL CMJ: lo que pasaba es que su sesión del 02/12/2026 llegó sin `CON IMPULSE` ni `ECC DECELERATION IMPULSE`, y es la única
 * de las 143 sesiones de SL CMJ de la base que no las trae. Una sesión incompleta no rompe nada de forma visible: se cuela y hace que una
 * pantalla hable de una ausencia que no es la que parece. Esto la saca a la luz.
 *
 * El criterio es deliberadamente conservador: solo se mira un test cuando tiene al menos `minDatos` sesiones, y solo se considera que falta una
 * variable cuando la traen el `habitual` de las sesiones de ese test. Medido sobre la base real de Dani, con 0,9 salen 10 sesiones en 3.380.
 */
export function sesionesIncompletas({ tests = [], variables = [], sessions = [], habitual = HABITUAL, minDatos = MIN_DATOS } = {}) {
  const nomTest = new Map(tests.map((t) => [t.id, t.name]));
  const nomVar = new Map(variables.map((v) => [v.id, v.name]));
  const vivas = new Set(variables.filter((v) => !v.archived).map((v) => String(v.id)));

  const porTest = new Map();
  for (const s of sessions) {
    if (s.synthetic || (s.status && s.status !== 'valid')) continue;
    if (!porTest.has(s.testId)) porTest.set(s.testId, []);
    porTest.get(s.testId).push(s);
  }

  const salida = [];
  for (const [testId, ss] of porTest) {
    if (ss.length < minDatos) continue;
    const cuenta = new Map();
    for (const s of ss) for (const k of Object.keys(s.values ?? {})) if (vivas.has(String(k))) cuenta.set(String(k), (cuenta.get(String(k)) ?? 0) + 1);
    const esperadas = [...cuenta.entries()].filter(([, n]) => n / ss.length >= habitual).map(([k]) => k);
    if (!esperadas.length) continue;
    for (const s of ss) {
      const faltan = esperadas.filter((k) => (s.values ?? {})[k] === undefined);
      if (!faltan.length) continue;
      salida.push({
        playerId: s.playerId, testId, test: nomTest.get(testId) ?? '—', fecha: s.date ?? '', id: s.id,
        faltan: faltan.map((k) => ({ id: Number(k), nombre: nomVar.get(Number(k)) ?? `#${k}` })),
        deCuantas: ss.length,
      });
    }
  }
  return salida.sort((a, b) => b.faltan.length - a.faltan.length || String(b.fecha).localeCompare(String(a.fecha)));
}
