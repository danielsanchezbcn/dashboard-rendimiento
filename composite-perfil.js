// composite-perfil.js — cómo se arma el perfil COMPOSITE de un jugador (27/12/2026).
//
// POR QUÉ EXISTE ESTE FICHERO. Hasta hoy la ÚNICA forma de obtener la puntuación de una cualidad era renderizar la pantalla del COMPOSITE: el
// cálculo vivía dentro de un cierre de `CompositeProfile` que capturaba una docena de variables. Eso bastaba mientras solo lo pintaba esa pantalla,
// pero ya no: Déficits tiene que listar las cualidades deficitarias, y la propuesta de intervención las necesitará después. La alternativa era
// aproximar la puntuación desde fuera, y cualquier aproximación que no use el `medida` completo estaría INVENTANDO números.
//
// Ni una cuenta cambia respecto a lo que había. Es el mismo código, con sus entradas por parámetro en lugar de por cierre.
//
// `medidasNormales` también se muda aquí. Estaba exportada desde `pages-composite.js` y `pages-cualidad.js` la importaba de ahí: un módulo de
// PÁGINA sirviendo cálculo a otra página. Es el mismo error que `entradasCohenCmj` esta misma tarde.
import { listCatalog } from './catalogo.js';
import { listPositions, positionOnDate } from './posiciones.js';
import { getSetting } from './db.js';
import { withReferenceWeights, massNearest, relationsFor, ratioReferences, strengthOrientation, locate } from './relaciones.js';
import { columnasNormativas } from './normativo.js';
import { MIN_N_DEFAULT, evaluate } from './percentiles.js';
import { fitLoadVelocity, classText, pmaxRelativoPorJugador } from './fuerzavelocidad.js';
import { CUALIDADES, UMBRALES_DEFAULT, T, claveDesc, calcular, alturaDropJump, testsDelComposite, DESC_IMP100, DESC_CPP } from './composite.js';
import { mismoTest } from './nombres.js';
import { leerBase } from './lectura-base.js';

const lc = (s) => String(s ?? '').trim().toLowerCase();
// El nombre del test del perfil carga-velocidad que puntúa en Propulsive. Se mudó con el cargador que lo usa.
const BACK_SQUAT = 'Back Squat Force–Velocity Profile';

export function medidasNormales({ player, catalog, tests, djTests, base: b }) {
  // ---- Columnas (valores y percentiles) de cada test, con la base elegida. positionId = null: el percentil del jugador es SIEMPRE el de La Liga completa.
  const columnas = {};
  for (const [nombre, t] of Object.entries(tests)) {
    const mine = t.refData.sessions.filter((s) => s.playerId === player.id);
    const necesarias = new Set();
    const recoger = (d) => { if (!d.tipo && (d.orz ? djTests.includes(nombre) : mismoTest(d.test, nombre))) necesarias.add(lc(d.rel ? d.variable + '/BM' : d.variable)); };
    for (const c of CUALIDADES) { for (const s of c.scores) { recoger(s); (s.interp ?? []).forEach(recoger); } c.interp.forEach(recoger); }
    recoger(DESC_IMP100); recoger(DESC_CPP); // la comparación propulsivo / explosivo necesita los dos percentiles
    const vars = t.variables.filter((v) => necesarias.has(lc(v.name)) && !v.archived);
    columnas[nombre] = vars.length && mine.length
      ? columnasNormativas({ player, test: t.test, catalog, sessions: mine, refData: t.refData, vars, base: b, f: {}, positionId: null })
      : [];
  }

  // ---- Una medida por descriptor: valor, percentil de La Liga, fecha y, con dos lados, cada pierna por separado (3.6).
  // Los nombres se comparan sin distinguir mayúsculas (y los tests con `mismoTest`), como en el resto de la aplicación: si renombras una
  // variable cambiando una mayúscula, el bloque tiene que seguir encontrándola (14/11/2026).
  const colDe = (nombre, varName) => (columnas[nombre] ?? []).find((c) => lc(c.v.name) === lc(varName)) ?? null;
  const medidaCol = (col, nombre) => {
    if (!col) return null;
    const partes = col.sides.map((sd) => {
      const l = col.lado[sd] ?? {};
      const pct = l.ev && l.ev.sufficient && Number.isFinite(l.ev.percentilePerf) ? l.ev.percentilePerf : null;
      // `vari`: la comparación de la última sesión con la base elegida que ya calcula `columnasNormativas` (con «Latest», con la sesión anterior).
      return { sd, x: l.x ?? null, ev: l.ev ?? null, pct, vari: l.vari ?? null, ruido: l.ruido ?? null, real: l.real ?? null };
    });
    const con = partes.filter((p) => p.pct !== null);
    return { pct: con.length ? con.reduce((a, p) => a + p.pct, 0) / con.length : null, partes, v: col.v, test: nombre, n: partes.find((p) => p.ev)?.ev?.n ?? 0 };
  };
  const cache = new Map();
  const medida = (d) => {
    if (!d || d.tipo) return null; // los descriptores especiales (DSI, EUR, perfil F–V, otra cualidad) no puntúan: los resuelve quien llama
    const k = claveDesc(d);
    if (cache.has(k)) return cache.get(k);
    const varName = d.rel ? d.variable + '/BM' : d.variable;
    let out = null;
    if (d.orz) {
      const ms = djTests.map((n) => medidaCol(colDe(n, varName), n)).filter((x) => x && Number.isFinite(x.pct));
      // Empate de ORZ: media de los percentiles de las dos alturas (3.4).
      out = ms.length ? (ms.length === 1 ? ms[0] : { ...ms[0], pct: ms.reduce((a, x) => a + x.pct, 0) / ms.length, varias: ms }) : null;
    } else out = medidaCol(colDe(d.test, varName), d.test);
    cache.set(k, out);
    return out;
  };
  return { columnas, colDe, medidaCol, medida };
}

/**
 * Todo lo que hace falta para puntuar las cualidades de un jugador. Abre la base de datos UNA vez; el cálculo va aparte, en `perfilComposite`,
 * para que una pantalla que ya tenga estos datos no vuelva a leerlos.
 */
export async function cargarDatosComposite(db, player, positionId = null, crudo = null) {
    // `crudo`: la lectura de las seis tablas comunes, si quien llama ya la tiene (lo hace la pestaña Déficits, que carga las dos cosas a la vez).
    // Lo propio del COMPOSITE —los perfiles carga-velocidad y su configuración— se lee siempre aquí, porque nadie más lo necesita.
    const { catalog, allSessions, players, records, positions, minN, anth } = crudo ?? await leerBase(db);
    const [fvProfiles, cfg] = await Promise.all([db.fvProfiles.toArray(), getSetting(db, 'compositeConfig')]);
    const { tests, testDe, faltan } = testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN });
    // DSI, EUR y ORZ: las funciones ya existentes de «Relaciones» (mismos números y mismas etiquetas que allí).
    const loc = locate(catalog.tests, catalog.variables);
    const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
    const rel = ratioReferences({ loc, sessions: allSessions, anthropometry: anth, players: playersById, playerId: player.id, minN });
    const mias = relationsFor({ loc, sessions: allSessions, anthropometry: anth, playerId: player.id });
    // Perfil carga-velocidad del Back Squat: el más reciente de ese test (etiqueta existente).
    const bs = testDe(BACK_SQUAT);
    const perfiles = fvProfiles.filter((p) => p.playerId === player.id && bs && (p.testId ?? null) === bs.id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const fv = perfiles.length ? fitLoadVelocity(perfiles[0].points, { fdmVelocity: perfiles[0].fdmVelocity, mass: massNearest(anth.filter((a) => a.playerId === player.id), perfiles[0].date)?.kg ?? null }) : null;
    // Pmax del perfil carga-velocidad, relativo a la masa (19/12/2026): no es una variable guardada, así que la referencia de plantilla se
    // construye aquí ajustando el perfil más reciente de CADA jugador. Sin el mínimo de jugadores, `evaluate` lo deja sin percentil y su 10 %
    // se reparte entre las demás variables de Propulsive, como cualquier otra que falte.
    const masaDe = (pid, fecha) => massNearest(anth.filter((x) => x.playerId === pid), fecha)?.kg ?? null;
    const entradasPmax = pmaxRelativoPorJugador({
      fvProfiles, testId: bs ? bs.id : null, masaDe,
      fitear: (pf, kg) => fitLoadVelocity(pf.points, { fdmVelocity: pf.fdmVelocity, mass: kg }),
    });
    const miPmax = entradasPmax.find((e) => e.playerId === player.id) ?? null;
    const pmaxEv = miPmax ? evaluate(entradasPmax, { playerId: player.id, value: miPmax.value, direction: 'higher', minN }) : null;
    // 20/12/2026: por qué ESTE jugador no entra. Antes las tres causas salían con el mismo texto («No load–velocity profile»), que manda a buscar
    // donde no es cuando el perfil sí está y lo que falta es el peso. El ajuste y la masa son los mismos que usa la fila interpretativa de arriba.
    const miMasa = perfiles.length ? massNearest(anth.filter((a) => a.playerId === player.id), perfiles[0].date)?.kg ?? null : null;
    const pmaxRazon = !perfiles.length ? 'No load–velocity profile'
      : !Number.isFinite(miMasa) || miMasa <= 0 ? 'Load–velocity profile recorded, but no body mass near its date'
        : !fv || !fv.ok ? (fv?.reason ?? 'The load–velocity profile could not be fitted')
          : null;
    const posActual = positionOnDate(records.filter((r) => r.playerId === player.id)).principal?.positionId ?? positionId;
    return { player, catalog, tests, faltan, minN, rel, mias, fv, fvFecha: perfiles[0]?.date ?? null, pmaxEv, pmaxRazon, pmaxValor: miPmax ? miPmax.value : null, pmaxFecha: miPmax ? miPmax.date : null, posActual, positions, cfg: cfg ?? {}, nJugadores: players.filter((p) => !p.synthetic).length };
}

/**
 * El perfil con UNA base. Devuelve las seis cualidades puntuadas (`qs`), indexadas (`porId`), y las piezas con las que la pantalla del COMPOSITE
 * dibuja su tabla y su radar. `djTests` y la nota de la ORZ salen aquí porque dependen de los datos del jugador, no de la base.
 */
// EL PERIODO QUE ABARCA UNA CARTA (31/12/2026, pedido de Dani).
//
// No es «la última sesión del jugador»: es el periodo de las sesiones que de verdad están DETRÁS de los números de la carta. La diferencia no es
// académica. Medido sobre la base real de Dani, con base «Latest» y los 28 jugadores de la plantilla actual: NINGUNO tiene todos los tests del
// composite del mismo día, la separación entre el más antiguo y el más reciente es de 161 días de mediana, y el peor caso son 1.248 días. Lo que
// la carta estampaba hasta hoy era la sesión más reciente de cualquiera de esos tests, es decir, la más favorable: una carta fechada en diciembre
// de 2026 con un tercio de sus datos de 2023.
//
// Con base «Personal Average» cada medida trae además `from`, el principio de su propio promedio, y entra también en el periodo.
//
// Devuelve { desde, hasta } en ISO, o null si no hay ninguna fecha.
export function fechasDeLasMedidas(medida) {
  const fechas = [];
  const mete = (f) => { if (typeof f === 'string' && f) fechas.push(f); };
  // `medida(d)`, no `colDe`: `colDe` busca una columna por nombre de test y variable, mientras que `medida` es la que resuelve un descriptor
  // —incluidos los que puntúan desde otro test— y devuelve `partes`, donde cada parte trae el `x` de `valorBase` con su fecha. Me equivoqué de
  // puerta al escribir esto y la carta salió sin fecha; lo cazó la comprobación de navegador que ya existía.
  for (const c of CUALIDADES) {
    for (const d of c.scores) {
      const m = medida(d);
      for (const p of m?.partes ?? []) { mete(p.x?.date); mete(p.x?.from); }
    }
  }
  if (!fechas.length) return null;
  fechas.sort();
  return { desde: fechas[0], hasta: fechas[fechas.length - 1] };
}

export function perfilComposite({ data, umbrales = UMBRALES_DEFAULT, pesos = {}, base = 'last' } = {}) {
  const { player, catalog, tests, rel, mias, fv, pmaxEv, pmaxValor, pmaxFecha, fvFecha } = data;
  // ---- ORZ (3.4): la altura del Drop Jump con mayor RSI de Personal Average; con una sola altura, esa; con empate exacto, la media de las dos.
  const hayDj = (n) => !!tests[n] && tests[n].refData.sessions.some((s) => s.playerId === player.id);
  const dj = alturaDropJump({ orz: mias.orz, hay30: hayDj(T.dj30), hay45: hayDj(T.dj45) });
  const djTests = dj.alturas.map((h) => (h === 30 ? T.dj30 : T.dj45));
  const orzNota = dj.motivo === 'orz' ? `ORZ: ${dj.alturas[0]} cm (highest Personal Average RSI)`
    : dj.motivo === 'empate' ? 'Exact RSI tie between 30 and 45 cm: no ORZ, the mean of the percentiles of both heights is used'
    : dj.motivo === 'unica' ? `Only one height tested (${dj.alturas[0]} cm): that one is used` : 'No Drop Jump sessions';

  // ---- Un perfil completo calculado con UNA base. Desde el 16/11/2026 el radar puede dibujar Latest, PA y PB a la vez, así que esto se calcula
  // una vez por base pedida (la de «Valor» para la tabla y el desglose, y una por cada capa marcada del radar); cada una se guarda en `perfiles`
  // para no repetir el trabajo si la misma base sale en los dos sitios.
  return { ...perfilDe(base), djTests, dj, orzNota };

  function perfilDe(b) {
  const { columnas, colDe, medidaCol, medida: medidaNormal } = medidasNormales({ player, catalog, tests, djTests, base: b });
  const medida = (d) => (!d || d.tipo ? medidaEspecial(d) : medidaNormal(d));

  // Conclusiones de texto: no puntúan, se muestran con su etiqueta (3.5).
  function medidaEspecial(d) {
    if (d.tipo === 'dsi') {
      const kneeEvs = [{ label: 'L', ev: rel.kneeL }, { label: 'R', ev: rel.kneeR }];
      const filas = ['L', 'R'].map((sd) => {
        const ev = sd === 'L' ? rel.dsiL : rel.dsiR;
        const val = mias.dsi[sd];
        const knee = (sd === 'L' ? rel.kneeL : rel.kneeR);
        const kneePct = knee && knee.sufficient ? knee.percentilePerf : null;
        // La orientación la decide `strengthOrientation`, que ya aplica la regla del usuario (14/11/2026): con el Knee Iso-Push de ESA pierna por
        // debajo del percentil 35 de La Liga, la orientación es siempre «Iso max strength training orientation», sea cual sea el ratio del DSI.
        const o = strengthOrientation('dsi', ev, kneeEvs.filter((k) => k.label === sd), umbrales.p35);
        return { sd, defined: val.defined, value: val.defined ? val.value : null, ev, kneePct, etiqueta: o?.text ?? null, nota: o?.kneeNote ?? null, razon: val.defined ? null : val.reason };
      });
      return { tipo: 'dsi', filas };
    }
    if (d.tipo === 'eur') {
      const e = mias.eur;
      return { tipo: 'eur', defined: e.defined, value: e.defined ? e.value : null, ev: rel.eur, etiqueta: strengthOrientation('eur', rel.eur)?.text ?? null, razon: e.defined ? null : e.reason };
    }
    if (d.tipo === 'fv') return { tipo: 'fv', etiqueta: fv && fv.ok ? classText(fv.class) : null, fecha: fvFecha, razon: !fv ? 'No data' : fv.ok ? null : fv.reason };
    // A diferencia de las demás especiales, esta PUNTÚA: devuelve percentil. Sin perfil, sin masa o sin jugadores suficientes para comparar,
    // devuelve null y `puntuarCualidad` reparte su peso entre el resto, en proporción, que es la regla del usuario.
    if (d.tipo === 'fvpmax') {
      if (!pmaxEv || !pmaxEv.sufficient || !Number.isFinite(pmaxEv.percentilePerf)) return null;
      return { tipo: 'fvpmax', pct: pmaxEv.percentilePerf, value: pmaxValor, ev: pmaxEv, fecha: pmaxFecha, v: { unit: 'W/kg' }, partes: [], n: pmaxEv.n };
    }
    // Interpretativa que mira la puntuación de OTRA cualidad (Reactivity lee Dynamic Strength; Propulsive lee Reactivity): el número ya está calculado.
    if (d.tipo === 'cualidad') { const q = porId[d.id]; return q && q.score !== null ? { tipo: 'cualidad', pct: q.score } : null; }
    return null;
  }

  const qs = calcular({ medida, umbrales, pesos });
  const porId = Object.fromEntries(qs.map((q) => [q.id, q]));
    return { columnas, colDe, medida, qs, porId, fechasDe: () => fechasDeLasMedidas(medida) };
  }
}
