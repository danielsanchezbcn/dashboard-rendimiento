// prueba-composite-perfil.test.mjs — la capa que prepara los datos del COMPOSITE (28/12/2026).
//
// POR QUÉ EXISTE. `composite.js` —los pesos, los umbrales, las orientaciones— ya tenía 129 comprobaciones contra el documento del usuario. Lo que
// no tenía ninguna era `composite-perfil.js`: las 176 líneas que convierten las sesiones de un jugador en el `medida` que consume ese motor. Se
// extrajo de la pantalla el 27/12/2026 y quedó cubierto solo por la batería de navegador, que comprueba que SE PINTA, no que CALCULE BIEN.
//
// Es el peor sitio donde dejar un hueco: una puntuación compuesta equivocada tiene exactamente el mismo aspecto que una correcta, alimenta la carta
// del jugador —que es lo que sale del club— y nadie puede verificarla a ojo.
//
// Lo que se fija aquí son contratos derivados de la especificación, no el comportamiento que el código tenga hoy: la media entre piernas, qué pasa
// con una pierna sin datos, la ORZ y sus tres casos, y que un descriptor que falta se quede en null para que su peso se reparta.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { cargarDatosComposite, perfilComposite } from './composite-perfil.js';
import { T, V } from './composite.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok || !d ? '' : ` → ${d}`}`); if (!ok) failed++; };
const close = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;

// ---------- Fixture: 12 jugadores, valores escalonados, y el del medio como sujeto ----------
//
// Escalonados a propósito: con valores que suben de jugador en jugador, el sujeto cae en un sitio conocido de la distribución y los percentiles
// salen distintos entre sí, que es lo que permite distinguir una media de piernas de una copia de una sola.
async function monta({ kneeR = (i) => 520 + i * 10, soloIzquierda = false, rsi30 = (i) => 1.0 + i * 0.05, rsi45 = (i) => 1.2 + i * 0.05, sin45 = false, renombra = null } = {}) {
  const db = createDb('cperf-' + Math.random());
  await initDb(db); await seedInitialCatalog(db);
  let cat = await listCatalog(db);
  const t = (n) => cat.tests.find((x) => x.name === n);
  // sin distinguir mayúsculas, como hace el propio dashboard: así el caso del renombrado no rompe el fixture
  const vr = (test, n) => cat.variables.find((x) => x.testId === test.id && x.name.toLowerCase() === String(n).toLowerCase());
  const knee = t(T.knee), cmj = t(T.cmj), dj30 = t(T.dj30), dj45 = t(T.dj45), hop = t(T.hop);

  if (renombra) { // para comprobar que el nombre se compara sin distinguir mayúsculas
    const v = vr(t(renombra.test), renombra.de);
    await db.variables.update(v.id, { name: renombra.a });
    cat = await listCatalog(db);
  }
  const kneePF = vr(knee, 'Peak Force'), cmjJh = vr(cmj, V.jh);
  const r30 = vr(dj30, V.djRsi), r45 = vr(dj45, V.djRsi), rHop = vr(hop, V.hopRsi);

  const now = new Date().toISOString(); const ids = [];
  for (let i = 0; i < 12; i++) ids.push(await db.players.add({ jerseyName: 'J' + i, active: true, createdAt: now, updatedAt: now }));
  for (const id of ids) await db.anthropometry.add({ playerId: id, date: '2026-10-01', bodyMass: { value: 75, unit: 'kg' }, height: { value: 180, unit: 'cm' } });
  const add = (pid, test, vals) => db.sessions.add({ playerId: pid, testId: test.id, date: '2026-11-01', time: '', values: vals, reps: {}, status: 'valid' });
  for (let i = 0; i < 12; i++) {
    const pid = ids[i];
    const lado = soloIzquierda && i === 6 ? { L: 500 + i * 10 } : { L: 500 + i * 10, R: kneeR(i) };
    await add(pid, knee, { [kneePF.id]: lado });
    await add(pid, cmj, { [cmjJh.id]: { S: 30 + i } });
    await add(pid, dj30, { [r30.id]: { S: rsi30(i) } });
    if (!sin45) await add(pid, dj45, { [r45.id]: { S: rsi45(i) } });
    await add(pid, hop, { [rHop.id]: { S: 1.5 + i * 0.05 } });
  }
  const player = (await db.players.toArray())[6];
  const data = await cargarDatosComposite(db, player);
  return { db, cat, player, data, perfil: perfilComposite({ data }) };
}

// Cada cualidad trae `scores`: una entrada `{desc, peso, med}` por descriptor que puntúa.
const entradas = (q) => q?.scores ?? [];
const buscaDesc = (q, pred) => entradas(q).find((x) => pred(x.desc ?? {}, x)) ?? null;
const medidaIso = (perfil) => entradas(perfil.porId.isometric).find((x) => x.med?.partes)?.med ?? null;

// ---------- 1. La media entre piernas ----------
//
// `Isometric Strength` puntúa con una sola variable del Knee Iso-Push, que es de dos lados. La especificación dice que la medida de un descriptor
// con dos piernas es la MEDIA de los percentiles de cada una. Si alguien la cambiara por «la peor» o «la última que llegue», ninguna otra prueba lo
// vería: el número seguiría siendo un entero plausible entre 0 y 100.
{
  const { perfil } = await monta();
  const m = medidaIso(perfil);
  const pcts = (m?.partes ?? []).map((p) => p.pct).filter((x) => Number.isFinite(x));
  check('el COMPOSITE puntúa la fuerza isométrica con las dos piernas', pcts.length === 2, JSON.stringify(m?.partes?.map((p) => [p.sd, p.pct])));
  check('y su medida es la MEDIA de los percentiles de las dos piernas, no una de ellas',
    close(m?.pct, (pcts[0] + pcts[1]) / 2), `${m?.pct} vs media ${(pcts[0] + pcts[1]) / 2}`);
  check('las seis cualidades siguen saliendo', perfil.qs.length === 6, String(perfil.qs.length));
  check('y las que puntúan dan un entero de 0 a 100',
    perfil.qs.every((q) => q.score === null || (Number.isInteger(q.score) && q.score >= 0 && q.score <= 100)),
    JSON.stringify(perfil.qs.map((q) => [q.id, q.score])));
}

// ---------- 2. Una pierna sin medir NO cuenta como cero ----------
//
// Este es el error que más daño haría y el más fácil de cometer: promediar sobre las dos piernas cuando solo hay una medida hundiría la puntuación
// a la mitad. Un jugador al que solo se le midió una pierna saldría como deficitario sin serlo, y la carta lo enseñaría así.
{
  const { perfil } = await monta({ soloIzquierda: true });
  const m = medidaIso(perfil);
  const con = (m?.partes ?? []).filter((p) => Number.isFinite(p.pct));
  check('con una sola pierna medida, solo esa pierna aporta', con.length === 1, JSON.stringify(m?.partes?.map((p) => [p.sd, p.pct])));
  check('y la medida es la de esa pierna, NO su mitad por promediar contra un hueco',
    close(m?.pct, con[0]?.pct), `${m?.pct} vs ${con[0]?.pct}`);
}

// ---------- 3. La ORZ y sus tres casos ----------
//
// Regla del usuario (D47, 7/11/2026): la altura del Drop Jump que puntúa es la de mayor RSI de Personal Average; con una sola altura testada, esa;
// y con empate exacto no hay ORZ, se usa la media de los percentiles de las dos alturas.
{
  const alto45 = await monta({ rsi30: (i) => 1.0 + i * 0.05, rsi45: (i) => 1.2 + i * 0.05 });
  check('con más RSI a 45 cm, la ORZ es 45', alto45.perfil.djTests.join() === T.dj45 && /ORZ: 45 cm/.test(alto45.perfil.orzNota), alto45.perfil.orzNota);

  const alto30 = await monta({ rsi30: (i) => 1.4 + i * 0.05, rsi45: (i) => 1.1 + i * 0.05 });
  check('con más RSI a 30 cm, la ORZ es 30', alto30.perfil.djTests.join() === T.dj30 && /ORZ: 30 cm/.test(alto30.perfil.orzNota), alto30.perfil.orzNota);

  const una = await monta({ sin45: true });
  check('con una sola altura testada, se usa esa y se dice que es la única',
    una.perfil.djTests.join() === T.dj30 && /Only one height tested \(30 cm\)/.test(una.perfil.orzNota), una.perfil.orzNota);

  // Empate EXACTO: la nota tiene que decir que no hay ORZ, y las dos alturas tienen que entrar.
  const empate = await monta({ rsi30: (i) => 1.2 + i * 0.05, rsi45: (i) => 1.2 + i * 0.05 });
  check('con empate exacto de RSI no hay ORZ y entran las dos alturas',
    empate.perfil.djTests.length === 2 && /Exact RSI tie/.test(empate.perfil.orzNota), `${empate.perfil.djTests.join()} · ${empate.perfil.orzNota}`);
  // Y la medida del descriptor de Drop Jump promedia las dos alturas, en vez de quedarse con una.
  const sg = empate.perfil.porId.shortgct;
  const dDj = entradas(sg).find((x) => x.med?.varias);
  check('y su medida es la media de los percentiles de las dos alturas',
    !!dDj && close(dDj.med.pct, dDj.med.varias.reduce((a, x) => a + x.pct, 0) / dDj.med.varias.length),
    dDj ? `${dDj.med.pct} vs ${dDj.med.varias.map((x) => x.pct).join('/')}` : 'no se encontró el descriptor con dos alturas');
}

// ---------- 4. Un descriptor que falta se queda en null para que su peso se reparta ----------
//
// `Propulsive` lleva un descriptor de potencia máxima del perfil carga-velocidad con el 10 % del peso. Sin perfil cargado no hay nada que medir, y
// la regla del usuario es repartir ese 10 % entre las demás EN PROPORCIÓN. Para que eso ocurra, esta capa tiene que devolver null: si devolviera 0,
// el motor lo tomaría por un percentil 0 y hundiría la cualidad sin que nada avisara.
{
  const { perfil, data } = await monta();
  check('sin perfil carga-velocidad, el dato no existe', data.fv === null || data.fv === undefined || !data.fv.ok, JSON.stringify(data.fv));
  const q = perfil.porId.propulsive;
  const dPmax = buscaDesc(q, (d) => d.tipo === 'fvpmax');
  check('el descriptor de potencia máxima se queda sin medida (null), no en cero',
    !!dPmax && (dPmax.med === null || dPmax.med === undefined || dPmax.med?.pct === null || dPmax.med?.pct === undefined),
    JSON.stringify(dPmax?.med ?? null));
  check('y aun así Propulsive puntúa: su peso se reparte entre las demás',
    q?.score !== null && Number.isInteger(q?.score), `score=${q?.score} estado=${q?.estado}`);
  check('se explica por qué no hay potencia máxima, en vez de callarlo', typeof data.pmaxRazon === 'string' && data.pmaxRazon.length > 0, String(data.pmaxRazon));
}

// ---------- 5. Los nombres se comparan sin distinguir mayúsculas ----------
//
// Corrección del 14/11/2026, escrita en el propio módulo: si el usuario renombra una variable cambiando una mayúscula, el bloque tiene que seguir
// encontrándola. Sin esta prueba, ese cambio dejaría el descriptor sin medida, su peso se repartiría entre los demás y la puntuación cambiaría
// sola, en silencio y sin un solo error en pantalla.
{
  const normal = await monta();
  const renombrada = await monta({ renombra: { test: T.cmj, de: V.jh, a: V.jh.toLowerCase() } });
  const a = normal.perfil.porId.propulsive?.score, b = renombrada.perfil.porId.propulsive?.score;
  check('renombrar una variable cambiando solo mayúsculas no cambia la puntuación', a === b, `${a} vs ${b}`);
}

// ---------- 6. El mismo jugador, dos veces, da lo mismo ----------
//
// `composite-perfil.js` recorre mapas y cachés. Si alguna vez el orden de recorrido entrara en el resultado, la carta del jugador cambiaría entre
// dos aperturas sin que cambien los datos, que es la definición de número en el que no se puede confiar.
{
  const { data } = await monta();
  const a = perfilComposite({ data }).qs.map((q) => [q.id, q.score]);
  const b = perfilComposite({ data }).qs.map((q) => [q.id, q.score]);
  check('dos cálculos seguidos con los mismos datos dan exactamente lo mismo', JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + ' vs ' + JSON.stringify(b));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
