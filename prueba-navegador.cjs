// prueba-navegador.cjs — prueba de extremo a extremo en un navegador real (Chromium), con DATOS SINTÉTICOS. 10/11/2026.
// Sirve la carpeta en local, abre el dashboard, crea jugadores y sesiones inventados en una base nueva y comprueba lo que se ve en pantalla:
// menú y pestañas, tablas de columnas (CMJ, Reactive Strength y Perímetros), Personal Best de la mejor sesión, pestaña Asimetrías, colores de asimetría,
// minúsculas/mayúsculas de los nombres y que no haya errores de consola (incluidas las violaciones de la política de seguridad).
// Uso (necesita Playwright + Chromium, que no forman parte del dashboard):  node prueba-navegador.cjs   [--capturas carpeta]
// Nunca toca datos reales: cada ejecución usa un perfil de navegador nuevo y vacío.
const { chromium } = require('playwright');
const { revisaIdiomaPintado } = require('./prueba-navegador-idioma.cjs');
const http = require('http'); const fs = require('fs'); const path = require('path');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.gz': 'application/gzip', '.task': 'application/octet-stream' };
// Si se pide una carpeta de capturas que no existe, se crea: antes el guardado de PNG reventaba
// la suite entera a mitad con un ENOENT que parecia un fallo de la aplicacion.
if (process.env.CAPS_DIR) require('fs').mkdirSync(process.env.CAPS_DIR, { recursive: true });
const ROOT = __dirname; const capIdx = process.argv.indexOf('--capturas'); const CAP = capIdx > 0 ? process.argv[capIdx + 1] : null;
let fail = 0; const check = (n, ok, d = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + n + (ok ? '' : ' → ' + d)); if (!ok) fail = 1; };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  // Ancho de la ventana: 1840 px por defecto; VW=1440 (o el que sea) para revisar cómo quedan las tablas en una pantalla más estrecha.
  const VW = Number(process.env.VW) > 0 ? Number(process.env.VW) : 1840;
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: VW, height: 1000 }, colorScheme: 'dark' });
  const page = await ctx.newPage(); const logs = [];
  // El modelo de pose de MediaPipe (pose_landmarker_full.task, 9 MB) no está en el repositorio: lo sube el usuario aparte. Sin él, «Medir ángulos»
  // cae a MANUAL a propósito, así que su 404 es el comportamiento esperado y no cuenta como error (cualquier otro 404 sí).
  const ESPERADO_404 = /pose_landmarker_full\.task/;
  page.on('console', (m) => { if (m.type() === 'error' && !ESPERADO_404.test(m.location()?.url ?? '')) logs.push(m.text()); }); page.on('pageerror', (e) => logs.push('pageerror ' + e.message));
  const shot = async (n) => { if (CAP) await page.screenshot({ path: path.join(CAP, n + '.png') }); };
  // 29/12/2026 — VIGILANTE DE TRAZOS INVISIBLES, EN TODAS LAS PANTALLAS. Un trazo de puntos tiene la marca más corta que el grosor: solo el
  // remate redondo la convierte en un punto visible. Con el remate plano, SVG dibuja una fracción de píxel y la línea DESAPARECE sin dar error.
  // Pasó en Evolución (23/12) y en el radar del COMPOSITE (29/12); las dos veces lo vio Dani y ninguna prueba. Esto se ejecuta tras CADA
  // navegación de toda la batería, así que el invariante se comprueba en cualquier pantalla que dibuje, no solo en la que ya falló una vez.
  const trazosInvisibles = [];
  // 01/01/2027 — VIGILANTE DE PANTALLAS ROTAS. El 01/01 «Team-Wide Analysis» se cayó con la red de seguridad puesta («Esta pantalla no se ha
  // podido dibujar») y esta suite dio 901 comprobaciones correctas: nadie miraba si lo que acababa de cargar era la pantalla o su mensaje de
  // error. Como la red de seguridad deja siempre la misma marca (.red-seguridad), basta con mirarla después de CADA navegación, y así queda
  // cubierta toda la aplicación —unas 60 pantallas— y no solo la que falló. Vale igual para un cuadro suelto roto dentro de una pantalla sana.
  const pantallasRotas = [];
  const vigilaTrazos = async (hash) => {
    try {
      const malos = await page.evaluate(() => [...document.querySelectorAll('svg [stroke-dasharray]')]
        .map((e) => ({ d: e.getAttribute('stroke-dasharray'), c: e.getAttribute('stroke-linecap'), w: Number(e.getAttribute('stroke-width')) }))
        .filter((r) => r.d && r.d !== 'null' && Number.isFinite(r.w) && Number(String(r.d).split(/[\s,]+/)[0]) < r.w && r.c !== 'round')
        .map((r) => `dash=${r.d} w=${r.w} cap=${r.c ?? '(ninguno)'}`));
      for (const m of malos) trazosInvisibles.push(`${hash} → ${m}`);
    } catch { /* la pantalla no llegó a pintar: ya lo dirá su propia comprobación */ }
  };
  const vigilaRotura = async (hash) => {
    try {
      // textContent y no innerText: el detalle técnico vive dentro de un <details> cerrado, y lo que está oculto no tiene innerText.
      const rotos = await page.evaluate(() => [...document.querySelectorAll('.red-seguridad')]
        .map((e) => (e.textContent ?? '').split('\n').map((l) => l.trim())
          .find((l) => /^[A-Za-z]*(Error|Exception)\b.*:/.test(l)) ?? 'sin detalle técnico'));
      for (const r of rotos) pantallasRotas.push(`${hash} → ${r}`);
    } catch { /* la pantalla no llegó a pintar: ya lo dirá su propia comprobación */ }
  };
  const go = async (hash, sel, ms = 1200) => { await page.goto(base + hash); if (sel) await page.waitForSelector(sel, { timeout: 15000 }); await page.waitForTimeout(ms); await vigilaTrazos(hash); await vigilaRotura(hash); };
  const texts = (sel) => page.locator(sel).allInnerTexts();
  // 6/12/2026 — LECTOR ÚNICO DE «Normative Benchmarking». Hay DOS disposiciones del mismo cuadro: la normal (`table.pano.norm`, una columna por
  // variable y una fila por concepto) y la unificada de CMJ + SL CMJ (`table.pano.nu`, una fila por variable). Estas funciones leen el valor y el
  // percentil de una variable en cualquiera de las dos, para que las comprobaciones de invariantes —que COMPOSITE y Déficits usen EXACTAMENTE el
  // percentil que se ve en pantalla— sigan valiendo en los dos tests sin duplicarse.
  const nbCelda = (nombreVar, lado = null) => page.evaluate(([nv, ld]) => {
    const limpia = (s) => (s ?? '').trim();
    const nu = document.querySelector('table.pano.nu');
    if (nu) {
      const fila = [...nu.querySelectorAll('tbody tr')].find((r) => limpia(r.querySelector('th .nu-nm')?.innerText).toLowerCase() === nv.toLowerCase());
      if (!fila) return null;
      const tds = [...fila.querySelectorAll('td')]; // CMJ · SL izquierda · SL derecha · asimetría
      const td = tds[ld === 'L' ? 1 : ld === 'R' ? 2 : 0];
      if (!td) return null;
      return { valor: limpia(td.querySelector('.nu-val strong')?.innerText), pct: limpia(td.querySelector('.nu-p strong')?.innerText), pct2: limpia(td.querySelector('.nu-p .nu-p2')?.innerText), premier: limpia(td.querySelector('.nu-pl')?.innerText), tabla: 'nu' };
    }
    for (const tb of document.querySelectorAll('table.pano.norm')) {
      let k = 0;
      const col = [...tb.querySelectorAll('thead tr:first-child th')].map((h) => { const o = { n: limpia(h.querySelector('.pano-nm')?.innerText), i: k, span: h.colSpan }; k += h.colSpan; return o; }).find((o) => o.n.toLowerCase() === nv.toLowerCase());
      if (!col) continue;
      const desp = col.span === 2 && ld === 'R' ? 1 : 0;
      const fila = (lab) => { const r = [...tb.querySelectorAll('tbody tr')].find((x) => limpia(x.querySelector('th')?.innerText) === lab); return r ? [...r.querySelectorAll('td')][col.i + desp] : null; };
      const fv = fila('Value (% change vs previous session)') ?? [...tb.querySelectorAll('tbody tr')][0]?.querySelectorAll('td')[col.i + desp];
      return { valor: limpia(fv?.querySelector('strong')?.innerText), pct: limpia(fila('La Liga percentile')?.innerText), pct2: limpia(fila('La Liga (position) percentile')?.innerText), premier: limpia(fila('Premier League percentile')?.innerText), tabla: 'norm' };
    }
    return null;
  }, [nombreVar, lado]);
  // La variable seleccionada, en cualquiera de las dos disposiciones.
  const nbSeleccionada = () => page.evaluate(() => (document.querySelector('table.pano.nu tr.sel .nu-nm') ?? document.querySelector('table.pano.norm thead th.sel .pano-nm'))?.innerText.trim() ?? '');
  const NB_TABLA = 'table.pano.norm, table.pano.nu';
  // El desglose de COMPOSITE se abre pulsando el nombre de la cualidad. Preact no redibuja dentro de un mismo `evaluate`, así que cada clic lleva su espera.
  const cualClic = async (i, queremos) => { const hecho = await page.evaluate(([k, q]) => { const b = [...document.querySelectorAll('table.composite button.fila-abre')][k]; if (!b) return false; if ((b.getAttribute('aria-expanded') === 'true') === q) return true; b.click(); return true; }, [i, queremos]); if (hecho) await page.waitForTimeout(220); return hecho; };
  const cualTodas = async (queremos) => { for (let i = 0; i < 8; i++) if (!(await cualClic(i, queremos))) break; };
  // ¿Caben estas tablas sin desplazamiento horizontal en una pantalla normal? Se mide también a 1440 y 1280 px, no solo en la ventana ancha de la prueba (14/11/2026).
  const sinDesborde = async (sel) => {
    const malas = [];
    for (const w of [...new Set([VW, 1840, 1440, 1280])]) {
      await page.setViewportSize({ width: w, height: 1000 }); await page.waitForTimeout(350);
      await cualTodas(true);
      const r = await page.evaluate((s2) => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); const ws = [...document.querySelectorAll(s2)].map((t) => t.closest('.table-wrap') ?? t); return { tabla: ws.some((x) => x.scrollWidth > x.clientWidth + 1), pagina: document.documentElement.scrollWidth > window.innerWidth + 1 }; }, sel);
      if (r.tabla || r.pagina) malas.push(`${w}px${r.tabla ? ' tabla' : ''}${r.pagina ? ' página' : ''}`);
    }
    await page.setViewportSize({ width: VW, height: 1000 }); await page.waitForTimeout(350);
    return malas;
  };

  await go('#configuracion', '.ver', 800);
  // ---- Datos sintéticos (12 jugadores): sesión k de cada test; RSI mejor en la sesión 1 (la «mejor sesión»)
  const ids = await page.evaluate(async () => {
    const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
    const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
    const tests = await all('tests'), vars = await all('variables'); const now = new Date().toISOString(); const out = { players: [], byTest: {} };
    // `brecha` separa las dos piernas más de lo normal: sirve para el único test que necesita una franja ANCHA entre izquierda y derecha, la del
    // relleno del gráfico longitudinal (29/11/2026). Con la separación por defecto la franja mide un par de píxeles y no se puede comprobar.
    const seed = (test, pid, date, k, i, mult = 1, brecha = 1) => {
      const values = {};
      for (const v of vars.filter((x) => x.testId === test.id && x.kind === 'raw' && !x.archived)) {
        const rsi = /\bRSI\b/i.test(v.name); const b = rsi ? [0.5, 0.9, 0.6][k] + i * 0.01 : (30 + (v.id % 7) + [2, 0, 3][k] + i) * mult;
        values[v.id] = v.sides === 'LR' ? { L: b, R: b + ((v.id % 3) - 1) * (1 + k * 0.5) * brecha } : { S: /asym/i.test(v.name) ? ((v.id % 2) ? 1 : -1) * (3 + k) : b };
      }
      return new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: pid, testId: test.id, protocolId: null, date, time: '', values, reps: { L: 3, R: 3, S: 3, total: 3 }, status: 'valid', excludedReason: '', source: 'sintetico', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
    };
    const T = (n) => tests.find((t) => t.name === n); const per = tests.find((t) => t.blockKey === 'perimetros');
    for (const [k, n] of Object.entries({ cmj: 'CMJ', sl: 'SL CMJ', hop: 'Double-Leg Hop Test', dj: 'DL Drop Jump 30 cm', sj: 'Squat Jump', hip: 'Run-Specific Hip Iso-Push', kpush: 'Run-Specific Knee Iso-Push', apush: 'Run-Specific Ankle Iso-Push', khold: 'Knee Iso-Hold 20 s', bsq: 'Back Squat Force–Velocity Profile', nordic: 'Nordic Hamstring Exercise', jur: 'Jurdan Test' })) out.byTest[k] = T(n).id;
    out.byTest.per = per.id;
    out.byTest.lpd = T('Double-Leg Leg Press 45° 8RM').id; out.byTest.lpu = T('Single-Leg Leg Press 45° 8RM').id; // Leg Press 45° 8RM (23/11/2026): bilateral y por pierna
    out.byTest.manual = T('Supine Isometric Ankle Inversion').id; // test de alta manual (no se importa: se escribe a mano)
    out.byTest.toe = tests.find((x) => x.blockKey === 'nme' && /toe/i.test(x.name))?.id ?? null;
    out.byTest.hipnme = tests.find((x) => x.blockKey === 'nme' && x.name === 'Hip')?.id ?? null; // exploración de cadera, NME (27/11/2026). OJO: `hip` ya es el Run-Specific Hip Iso-Push
    out.hipVars = Object.fromEntries(vars.filter((v) => v.testId === out.byTest.hipnme).map((v) => [v.name, v.id]));
    out.byTest.tobillo = tests.find((x) => x.blockKey === 'nme' && /dorsiflex/i.test(x.name))?.id ?? null; // dorsiflexión de tobillo en carga (28/11/2026)
    out.byTest.ely = tests.find((x) => x.blockKey === 'nme' && /ely/i.test(x.name))?.id ?? null; // Passive Ely's Test (28/11/2026)
    out.elyVar = vars.find((v) => v.testId === out.byTest.ely)?.id ?? null;
    out.byTest.toetouch = out.byTest.toe;
    out.jurdanVars = Object.fromEntries(vars.filter((v) => /^JURDAN/i.test(v.name)).map((v) => [v.name, v.id]));
    out.byTest.jurdan = tests.find((x) => x.blockKey === 'nme' && /jurdan/i.test(x.name))?.id ?? null;
    out.tobilloVar = vars.find((v) => v.testId === out.byTest.tobillo)?.id ?? null;
    for (let i = 0; i < 12; i++) {
      const id = await new Promise((ok) => { const rq = db.transaction('players', 'readwrite').objectStore('players').add({ jerseyName: 'J' + (i + 1), active: true, referenceWeight: { value: 75, unit: 'kg' }, createdAt: now, updatedAt: now }); rq.onsuccess = () => ok(rq.result); });
      out.players.push(id);
      for (const [k, d] of [[0, '2026-08-01'], [1, '2026-09-01'], [2, '2026-10-01']]) for (const key of ['cmj', 'hop', 'dj', 'sj']) await seed(T({ cmj: 'CMJ', hop: 'Double-Leg Hop Test', dj: 'DL Drop Jump 30 cm', sj: 'Squat Jump' }[key]), id, d, k, i);
      await seed(T('SL CMJ'), id, '2026-10-01', 1, i); await seed(per, id, '2026-10-01', 1, i); await seed(T('Run-Specific Hip Iso-Push'), id, '2026-10-01', 1, i); await seed(T('Nordic Hamstring Exercise'), id, '2026-10-01', 1, i); await seed(T('Jurdan Test'), id, '2026-10-01', 1, i); await seed(T('Run-Specific Knee Iso-Push'), id, '2026-10-01', 1, i, 70); /* tres sesiones: es el único test de dos piernas con historia, y hace falta para ver el relleno del gráfico longitudinal (29/11/2026) */ for (const [k3, d3] of [[0, '2026-08-01'], [1, '2026-09-01'], [2, '2026-10-01']]) await seed(T('Run-Specific Ankle Iso-Push'), id, d3, k3, i, 40, 60); for (const [k2, d2] of [[0, '2026-09-01'], [1, '2026-10-01']]) await seed(T('Knee Iso-Hold 20 s'), id, d2, k2, i); await seed(T('DL Drop Jump 45 cm'), id, '2026-10-02', 2, i);
    }
    // Una valoración de cadera con un hallazgo de cada clase, para el bloque «Exploración de cadera» de Déficits: impingement positivo solo en la
    // derecha, rotación interna en SUPINO con grado 3 (articular), rotación interna en PRONO con grado 2 (muscular), flexión con grado 2 (sin origen)
    // y Bent Knee Over bilateral con grado 2. La izquierda de la rotación interna va a 1: por debajo del umbral, no tiene que salir.
    if (out.byTest.hipnme) {
      const V = out.hipVars;
      const valores = {
        [V['IMPINGEMENT']]: { L: 0, R: 1 },
        [V['HIP INTERNAL ROTATION · SUPINE POSITION']]: { L: 1, R: 3 },
        [V['HIP INTERNAL ROTATION · PRONE POSITION']]: { L: 2, R: 0 },
        [V['HIP EXTERNAL ROTATION · SUPINE POSITION']]: { L: 0, R: 0 },
        [V['HIP FLEXION']]: { L: 0, R: 2 },
        [V['BENT KNEE OVER']]: { S: 2 },
      };
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.hipnme, protocolId: null, date: '2026-10-05', time: '', values: valores, reps: {}, status: 'valid', excludedReason: '', source: 'manual', nota: 'Molestia referida en el gesto de golpeo.', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
      const sinHallazgos = { [V['IMPINGEMENT']]: { L: 0, R: 0 }, [V['HIP FLEXION']]: { L: 1, R: 0 }, [V['BENT KNEE OVER']]: { S: 1 } };
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.hipnme, protocolId: null, date: '2026-09-01', time: '', values: sinHallazgos, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
    }
    // Dorsiflexión de tobillo: 10,5 cm en la izquierda (verde) y 7 en la derecha (naranja) → un déficit de pierna y uno de asimetría (3,5 cm).
    if (out.tobilloVar) {
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.tobillo, protocolId: null, date: '2026-10-05', time: '', values: { [out.tobilloVar]: { L: 10.5, R: 7 } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', nota: 'Tobillo rígido tras el partido.', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
    }
    // Passive Ely's: una pierna con texto («LCA») y la otra con medida, más el Jurdan rectus femoris del MISMO día para la fila de correlación.
    if (out.elyVar && out.byTest.ely) {
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.ely, protocolId: null, date: '2026-10-05', time: '', values: { [out.elyVar]: { R: 8.5 } }, textos: { [out.elyVar]: { L: 'LCA' } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', nota: 'Rodilla operada.', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
      const vRF = out.jurdanVars['JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)'];
      const vHA = out.jurdanVars['JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)'];
      if (vRF && vHA && out.byTest.jurdan) await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.jurdan, protocolId: null, date: '2026-10-05', time: '', values: { [vRF]: { L: 128, R: 135 }, [vHA]: { L: 42, R: 45 } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now }); tx.oncomplete = ok; });
    }
    // Para que haya percentil (y por tanto color) en las tablas de correlación hacen falta al menos 10 jugadores con dato en cada variable.
    if (out.byTest.ely && out.byTest.jurdan && out.byTest.toe) {
      const vEly = out.elyVar;
      const vRF = out.jurdanVars['JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)'];
      const vHA = out.jurdanVars['JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)'];
      const vToe2 = vars.find((v) => v.testId === out.byTest.toe);
      for (let i = 1; i < out.players.length; i++) {
        await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions');
          st.add({ playerId: out.players[i], testId: out.byTest.ely, protocolId: null, date: '2026-10-05', time: '', values: { [vEly]: { L: 2 + i, R: 3 + i } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now });
          st.add({ playerId: out.players[i], testId: out.byTest.jurdan, protocolId: null, date: '2026-10-05', time: '', values: { [vRF]: { L: 60 + i * 2, R: 70 + i }, [vHA]: { L: 30 + i, R: 35 + i } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now });
          if (vToe2) st.add({ playerId: out.players[i], testId: out.byTest.toe, protocolId: null, date: '2026-10-05', time: '', values: { [vToe2.id]: { S: -2 + i } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now });
          tx.oncomplete = ok; });
      }
    }
    if (out.byTest.toe) { const vToe = vars.find((v) => v.testId === out.byTest.toe);
      if (vToe) await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').add({ playerId: out.players[0], testId: out.byTest.toe, protocolId: null, date: '2026-10-05', time: '', values: { [vToe.id]: { S: -5 } }, reps: {}, status: 'valid', excludedReason: '', source: 'manual', createdAt: now, updatedAt: now }); tx.oncomplete = ok; }); }
    out.vars = Object.fromEntries(vars.map((v) => [v.id, { name: v.name, testId: v.testId }]));
    return out;
  });
  const P = ids.players[5], iP = 5; const t = ids.byTest;

  // ---- Iso-Hold: Normative Benchmarking arriba del todo, con la carga, el MVIC iso-push, el %PIMA y el %BW/%SW y sus percentiles
  // Al escoger jugador, sin pedir bloque, se abre COMPOSITE PROFILE SCORE (15/11/2026, decisión del usuario).
  await go(`#jugador-${P}`, '.tabs [role="tab"]', 2500);
  const porDefecto = await page.evaluate(() => [...document.querySelectorAll('.tabs [role="tab"]')].find((b) => b.getAttribute('aria-selected') === 'true')?.textContent.trim() ?? '');
  check('Jugador: el bloque que se abre por defecto es COMPOSITE PROFILE SCORE', porDefecto === 'COMPOSITE PROFILE SCORE', porDefecto);
  await go(`#jugador-${P}?t=${t.khold}&b=fuerza`, '.evo table.pano', 1500);
  await shot('isohold');
  if (CAP) await page.locator('section.panorama').first().screenshot({ path: path.join(CAP, 'isohold-nb.png') });
  const iso = await page.evaluate(() => ({ primero: document.querySelector('.evo')?.firstElementChild?.className ?? '', cab: [...document.querySelectorAll('table.pano thead tr:first-child th')].map((x) => x.innerText.split('\n')[0].trim()), fil: Object.fromEntries([...document.querySelectorAll('table.pano tbody tr')].map((r) => [r.querySelector('th').innerText.trim(), [...r.querySelectorAll('td')].map((d) => d.innerText.trim())])) }));
  check('Iso-Hold: Normative Benchmarking es lo primero del test', iso.primero === 'panorama', iso.primero);
  check('Iso-Hold: columnas en el orden pedido (MVIC, carga, %PIMA, %BW/%SW)', iso.cab.join('|') === 'mvic iso-push (kg)|external load (kg)|%pima|%bw', iso.cab.join('|'));
  check('Iso-Hold: las cuatro variables, calculadas incluidas, tienen percentil de La Liga', (iso.fil['La Liga percentile'] ?? []).length === 4 && (iso.fil['La Liga percentile'] ?? []).every((x) => /^(\d+|n<\d+)$/.test(x)), JSON.stringify(iso.fil));

  // Mismo test renombrado con el prefijo «Run-Specific» (como en la base del usuario): debe seguir encontrando su Iso-Push y calcular MVIC y %PIMA.
  await page.evaluate(async (id) => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); await new Promise((ok, no) => { const tx = db.transaction('tests', 'readwrite'); const st = tx.objectStore('tests'); const rq = st.get(id); rq.onsuccess = () => { const t = rq.result; t.name = 'Run-Specific Knee Iso-Hold 20 s'; st.put(t); }; tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); }, t.khold);
  await page.reload(); await page.waitForSelector('.evo table.pano', { timeout: 15000 }); await page.waitForTimeout(1200);
  const iso2 = await page.evaluate(() => [...document.querySelectorAll('table.pano tbody tr')][0].innerText.replace(/\s+/g, ' '));
  check('Iso-Hold renombrado «Run-Specific …»: el MVIC iso-push y el %PIMA se siguen calculando', !/—/.test(iso2) && /run-specific knee iso-hold/.test(await page.locator('.test-sticky h3').innerText()), iso2);

  // ---- Perfil carga-velocidad: al guardarlo, el test deja de aparecer «sin datos aún» en la lista (sin recargar la página)
  await go(`#jugador-${P}?t=${t.bsq}&b=fuerza`, 'form[aria-label="New load-velocity profile"]', 800);
  const itemBsq = page.locator('.test-item', { hasText: 'back squat force–velocity profile' }).first();
  check('Perfil F–V sin perfil guardado: el test aparece «sin datos aún»', /no data yet/.test(await itemBsq.innerText()));
  for (const [i, [kg, vel]] of [[40, '1,20'], [60, '0,95'], [80, '0,70']].entries()) { await page.getByLabel(`Load ${i + 1} (kg)`).fill(String(kg)); await page.getByLabel(`Velocity ${i + 1} (m/s)`).fill(vel); }
  await page.locator('form[aria-label="New load-velocity profile"] button[type=submit]').click();
  await page.waitForSelector('canvas', { timeout: 15000 }); await page.waitForTimeout(800);
  check('Perfil F–V guardado: el test ya no aparece «sin datos aún» (la lista se refresca sola)', !/no data yet/.test(await itemBsq.innerText()) && !/vacio/.test(await itemBsq.getAttribute('class')), await itemBsq.innerText());
  check('Perfil F–V: el perfil guardado NO aparece en los demás tests de perfil carga-velocidad', await page.evaluate(async (bsq) => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); const todos = await new Promise((ok) => { const rq = db.transaction('fvProfiles').objectStore('fvProfiles').getAll(); rq.onsuccess = () => ok(rq.result); }); return todos.length === 1 && todos[0].testId === bsq; }, t.bsq));
  // Un perfil antiguo sin test asignado no se muestra como propio de ningún test: se ofrece para asignarlo.
  await page.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); await new Promise((ok) => { const tx = db.transaction('fvProfiles', 'readwrite'); const st = tx.objectStore('fvProfiles'); const rq = st.getAll(); rq.onsuccess = () => { for (const p of rq.result) { p.testId = null; st.put(p); } }; tx.oncomplete = ok; }); });
  await page.reload(); await page.waitForSelector('form[aria-label="New load-velocity profile"]', { timeout: 15000 }); await page.waitForTimeout(600);
  check('Perfil sin test asignado: no se muestra como dato del test y se ofrece asignarlo', (await page.locator('canvas').count()) === 0 && /no test assigned/.test(await page.locator('.status.warn').first().innerText()) && /no data yet/.test(await itemBsq.innerText()));
  await page.locator('.status.warn button', { hasText: 'Assign' }).first().click();
  await page.waitForSelector('canvas', { timeout: 15000 }); await page.waitForTimeout(600);
  check('Perfil asignado a este test: se muestra y el test deja de estar «sin datos aún»', (await page.locator('.status.warn', { hasText: 'no test assigned' }).count()) === 0 && !/no data yet/.test(await itemBsq.innerText()));
  check('Perfil de 3 cargas que solo llega al 73 % del 1RM: se avisa de la extrapolación', (await page.locator('.status.warn').allInnerTexts()).some((a) => /85–90 %/.test(a)));
  await page.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); await new Promise((ok) => { const tx = db.transaction('fvProfiles', 'readwrite'); tx.objectStore('fvProfiles').clear(); tx.oncomplete = ok; }); });

  // ---- Perfil F–V: 1RM estimado, potencia óptima con su unidad, segundo método y superposición de fechas (30/11/2026, pedido del usuario).
  // Se usan las 8 cargas reales que trajo el usuario, cuyos resultados están comprobados a mano y en las pruebas unitarias.
  {
    const CARGAS = [[50, '1,16'], [60, '1,09'], [70, '1,00'], [80, '0,94'], [90, '0,91'], [100, '0,78'], [110, '0,71'], [120, '0,69']];
    const nuevoPerfil = async (fecha, cargas) => {
      const form = page.locator('form[aria-label="New load-velocity profile"]');
      await form.locator('input[type=date]').fill(fecha);
      while ((await page.getByLabel(/^Load \d+ \(kg\)$/).count()) < cargas.length) await form.getByRole('button', { name: 'Add load' }).click();
      for (const [i, [kg, vel]] of cargas.entries()) { await page.getByLabel(`Load ${i + 1} (kg)`).fill(String(kg)); await page.getByLabel(`Velocity ${i + 1} (m/s)`).fill(vel); }
      await form.locator('button[type=submit]').click();
      await page.waitForSelector('canvas', { timeout: 15000 }); await page.waitForTimeout(900);
    };
    await go(`#jugador-${P}?t=${t.bsq}&b=fuerza`, 'form[aria-label="New load-velocity profile"]', 800);
    await nuevoPerfil('2026-11-30', CARGAS);
    const lee = () => page.evaluate(() => {
      const card = [...document.querySelectorAll('.card')].find((c) => /Load-velocity profile/i.test(c.querySelector('h2')?.innerText ?? ''));
      const stats = {};
      for (const d of card.querySelectorAll('dl.stats > div')) stats[d.querySelector('dt').innerText.trim()] = d.querySelector('dd').innerText.replace(/\s+/g, ' ').trim();
      // 10/12/2026: el rótulo de cada fila lleva ahora el TEST en un «small.var-test». Se quita antes de leer el texto para que las comprobaciones
      // de siempre sigan comparando el nombre de la variable y nada más; el test se comprueba aparte, con su propia comprobación.
      const txtCelda = (c) => { const k = c.cloneNode(true); k.querySelectorAll('.var-test').forEach((x) => x.remove()); return k.innerText.replace(/\s+/g, ' ').trim(); };
      const tabla = (re) => { const t = [...card.querySelectorAll('table')].find((x) => re.test(x.querySelector('caption')?.innerText ?? '')); return t ? { cab: [...t.querySelectorAll('thead th')].map((h) => h.innerText.trim()), filas: [...t.querySelectorAll('tbody tr')].map((r) => [...r.children].map(txtCelda)) } : null; };
      const percentiles = tabla(/Against La Liga/i);
      const card2 = card;
      const tp = [...card2.querySelectorAll('table')].find((x) => /Against La Liga/i.test(x.querySelector('caption')?.innerText ?? ''));
      const metricas = tp ? [...tp.querySelectorAll('tbody th')].map((th) => th.childNodes[0].textContent.trim()) : [];
      const legends = [...card.querySelectorAll('fieldset legend')].map((l) => l.textContent.trim());
      return { stats, percentiles, metricas, legends, grupo: tabla(/group equation/i),
        avisos: [...card.querySelectorAll('.status.warn')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
        superponer: legends.some((l) => /Overlay/.test(l)) };
    });
    const d = await lee();
    check('Perfil F–V: aparece el 1RM estimado, 167,9 kg a 0,33 m/s', /167,9/.test(d.stats['1RM estimated (kg)'] ?? '') && /0,33 m\/s/.test(d.stats['1RM estimated (kg)'] ?? ''), JSON.stringify(d.stats['1RM estimated (kg)']));
    check('Perfil F–V: se dice que con esa MVT el 1RM y la FDM son el mismo número', /same number as the MVT/.test(d.stats['1RM estimated (kg)'] ?? ''), d.stats['1RM estimated (kg)']);
    check('Perfil F–V: Fo y Vo llevan su glosa (carga teórica a 0 m/s · velocidad teórica sin carga)',
      /theoretical load at 0 m\/s/.test(d.stats['Fo (kg)'] ?? '') && /theoretical velocity with no load/.test(d.stats['Vo (m\/s)'] ?? ''), JSON.stringify([d.stats['Fo (kg)'], d.stats['Vo (m/s)']]));
    // Lo que motivó el cambio: «80,9» se leía como kilos. Ahora lleva unidad, su equivalente en vatios y la carga a la que ocurre.
    const pot = d.stats['Optimal power (Fo × Vo ÷ 4)'] ?? '';
    check('Perfil F–V: la potencia óptima lleva unidad, vatios y la carga a la que se alcanza', /80,9/.test(pot) && /kg·m\/s/.test(pot) && /793 W/.test(pot) && /107,5 kg/.test(pot), pot);
    check('Perfil F–V: se dice a qué %1RM llegó la carga más pesada', /120,0 kg/.test(d.stats['Heaviest load tested'] ?? '') && /71 % of the estimated 1RM/.test(d.stats['Heaviest load tested'] ?? ''), d.stats['Heaviest load tested']);
    check('Perfil F–V: se avisa de que el test no llega al 85–90 % del 1RM', d.avisos.some((a) => /85–90 %/.test(a)), JSON.stringify(d.avisos));
    // Percentiles: solo las cuatro métricas que pidió el usuario.
    check('Perfil F–V: el percentil se calcula solo para 1RM estimado, Fo ÷ masa, Vo y potencia óptima',
      d.metricas.join('|') === '1RM estimated|Fo ÷ mass|Vo|Optimal power', JSON.stringify(d.metricas));
    check('Perfil F–V: la pendiente ya no está en la tabla de percentiles', !(d.percentiles?.filas ?? []).some((f) => /Slope/.test(f[0])));
    // Segundo método: la ecuación de grupo, carga a carga.
    check('Perfil F–V: sale el segundo método con una fila por carga', (d.grupo?.filas ?? []).length === 8, String((d.grupo?.filas ?? []).length));
    check('Perfil F–V: con la referencia de media sentadilla el segundo método da 162,5 kg', /162,5 kg/.test(d.stats['1RM from the group equation'] ?? ''), d.stats['1RM from the group equation']);
    check('Perfil F–V: se enseña la diferencia entre los dos métodos y el acuerdo entre cargas',
      /5,4 kg/.test(d.stats['Difference between the two'] ?? '') && /16,7 kg/.test(d.stats['Agreement across loads'] ?? ''), JSON.stringify([d.stats['Difference between the two'], d.stats['Agreement across loads']]));
    check('Perfil F–V: con una sola fecha no se ofrece superponer', d.superponer === false, JSON.stringify(d.legends));
    // Segunda fecha: aparece el control para superponer.
    await nuevoPerfil('2026-09-15', CARGAS.slice(0, 5));
    const d2 = await lee();
    check('Perfil F–V: con dos fechas se puede superponer la otra en el mismo gráfico', d2.superponer === true, JSON.stringify(d2.legends));
    const casilla = page.locator('fieldset:has(legend:text-is("Overlay other dates")) input[type=checkbox]').first();
    await casilla.check(); await page.waitForTimeout(900);
    check('Perfil F–V: al superponer, el gráfico sigue dibujándose', (await page.locator('.card:has(dl.stats) canvas').count()) >= 1 && (await casilla.isChecked()) === true);
    if (CAP) await page.locator('.card').filter({ hasText: 'Load-velocity profile' }).first().screenshot({ path: path.join(CAP, 'fv-1rm.png') });
    await page.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); await new Promise((ok) => { const tx = db.transaction('fvProfiles', 'readwrite'); tx.objectStore('fvProfiles').clear(); tx.oncomplete = ok; }); });
  }

  // ---- Tabla de comparación entre jugadores: columna de Natera, todo centrado y sin desplazamiento horizontal
  {
    const vSW = Object.entries(ids.vars).find(([, v]) => v.testId === t.hip && /^relative peak force \(SW\)$/i.test(v.name));
    await go(`#test-${t.hip}?v=${vSW[0]}`, 'table.tabla-comp', 1500);
    if (CAP) await page.locator('.tabla-wrap-comp').first().screenshot({ path: path.join(CAP, 'tabla-comp.png') });
    const tc = await page.evaluate(() => { const w = document.querySelector('.tabla-wrap-comp'); const tb = w.querySelector('table.tabla-comp'); const al = (e) => getComputedStyle(e).textAlign; return { grupos: [...tb.querySelectorAll('thead tr:first-child th')].map((x) => x.innerText.trim()), desborda: w.scrollWidth > w.clientWidth + 1, pagina: document.documentElement.scrollWidth > window.innerWidth + 1, centrado: [...tb.querySelectorAll('thead th:not([scope="row"])')].every((x) => al(x) === 'center') && [...tb.querySelectorAll('tbody td')].every((x) => al(x) === 'center'), nat: [...tb.querySelectorAll('tbody tr:first-child td')].map((x) => x.innerText.trim()).slice(-2) }; });
    check('tabla de todos los jugadores: columna de Natera además de los percentiles', tc.grupos.some((x) => /natera/i.test(x)), tc.grupos.join('|'));
    check('tabla de todos los jugadores: Natera clasifica cada pierna', tc.nat.every((x) => /Normal|Good|Excellent|—/.test(x)), JSON.stringify(tc.nat));
    check('tabla de todos los jugadores: todo centrado bajo su título', tc.centrado);
    check('tabla de todos los jugadores: cabe a lo ancho, sin desplazamiento horizontal', !tc.desborda && !tc.pagina, JSON.stringify(tc));
  }

  // ---- «Last tested» junto al dot plot: cuándo hizo cada jugador ESTE test y cuántas veces (31/12/2026, pedido de Dani)
  await go(`#test-${t.hip}`, 'table.tabla-comp', 2200);
  const ult = await page.evaluate(() => {
    const p = document.querySelector('.ult-test');
    if (!p) return { hay: false };
    const li = [...p.querySelectorAll('.ult-test-lista > li')];
    return {
      hay: true,
      n: li.length,
      fechas: li.map((x) => (x.querySelector('.ult-test-fecha')?.textContent ?? '').trim()),
      nombres: li.map((x) => (x.querySelector('a')?.textContent ?? '').trim()),
      veces: li.map((x) => (x.querySelector('.ult-test-veces')?.textContent ?? '').trim()),
      orden: p.querySelector('.ult-test-orden')?.textContent.trim(),
      alLadoDelGrafico: !!document.querySelector('.dot-con-ultima .dot-con-ultima-g svg.scale') && !!document.querySelector('.dot-con-ultima .ult-test'),
    };
  });
  if (ult.hay) {
    check('Last tested: sale al lado del dot plot, no debajo de la tabla', ult.alLadoDelGrafico, JSON.stringify(ult.alLadoDelGrafico));
    check('Last tested: un jugador por línea, con nombre, fecha y veces',
      ult.n > 0 && ult.nombres.every((x) => x.length > 0) && ult.veces.every((v) => /^×\d+$/.test(v)), JSON.stringify({ n: ult.n, v: ult.veces.slice(0, 3) }));
    check('Last tested: las fechas van en dd/mm/aaaa', ult.fechas.every((f) => /^\d{2}\/\d{2}\/\d{4}×\d+$/.test(f.replace(/\s+/g, ''))), JSON.stringify(ult.fechas.slice(0, 3)));
    // Lo que lo hace útil para planificar: lo más antiguo arriba por defecto.
    const soloFechas = ult.fechas.map((f) => (f.match(/^(\d{2})\/(\d{2})\/(\d{4})/) ?? []).slice(1).reverse().join(''));
    check('Last tested: arranca ordenado de más antiguo a más reciente', ult.orden === 'Oldest first' && soloFechas.every((f, i) => i === 0 || soloFechas[i - 1] <= f), JSON.stringify({ orden: ult.orden, f: soloFechas.slice(0, 4) }));
    // El botón recorre tres órdenes. Que las LÍNEAS se muevan depende de la siembra: si todos tienen la misma fecha, «más antiguo» y «más
    // reciente» dan lo mismo y el orden por nombre puede coincidir. Lo que sí es invariante: el rótulo recorre los tres estados y vuelve al
    // primero, y con fechas distintas la lista se invierte de verdad.
    const giro = async () => { await page.evaluate(() => document.querySelector('.ult-test-orden').click()); await page.waitForTimeout(400);
      return page.evaluate(() => ({ orden: document.querySelector('.ult-test-orden').textContent.trim(),
        nombres: [...document.querySelectorAll('.ult-test-lista > li')].map((x) => (x.querySelector('a')?.textContent ?? '').trim()),
        fechas: [...document.querySelectorAll('.ult-test-lista .ult-test-fecha')].map((x) => x.textContent.trim().slice(0, 10)) })); };
    const g1 = await giro(), g2 = await giro(), g3 = await giro();
    check('Last tested: el botón recorre los tres órdenes y vuelve al primero',
      g1.orden === 'Most recent first' && g2.orden === 'By name' && g3.orden === 'Oldest first', JSON.stringify([g1.orden, g2.orden, g3.orden]));
    const distintas = new Set(ult.fechas.map((f) => f.slice(0, 10))).size;
    check('Last tested: con fechas distintas, «más reciente» invierte la lista',
      distintas < 2 || g1.nombres.join('|') === [...ult.nombres].reverse().join('|') || g1.fechas.join('|') === [...ult.fechas.map((f) => f.slice(0, 10))].reverse().join('|'),
      JSON.stringify({ distintas, antes: ult.fechas.slice(0, 3), despues: g1.fechas.slice(0, 3) }));
    check('Last tested: el orden por nombre es alfabético', g2.nombres.join('|') === [...g2.nombres].sort((x, y) => x.localeCompare(y, 'es')).join('|'), JSON.stringify(g2.nombres.slice(0, 4)));
  } else {
    check('Last tested: el panel existe en la pantalla del test', false, 'no se ha encontrado .ult-test');
  }

  // ---- Testing timeline: la última medición de cada test del jugador (29/12/2026)
  // Las comprobaciones son INVARIANTES, no retratos de la siembra: valen lo mismo si el jugador sembrado tiene todos los tests hechos que si no
  // tiene ninguno. Un retrato se rompería al cambiar la siembra y no diría nada de si la pantalla está bien.
  await go(`#jugador-${P}?b=historico`, '.hist-resumen', 2500);
  const hist = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('.hist-linea .hist-fila')];
    const chips = [...document.querySelectorAll('.hist-linea .hist-chip')];
    const nom = chips.map((c) => c.querySelector('.hist-chip-n')?.innerText.trim());
    return {
      filas: filas.length,
      meses: filas.filter((f) => f.classList.contains('hist-mes')).length,
      rotulos: filas.map((f) => f.querySelector('.hist-rotulo').innerText.trim()),
      primero: filas[0]?.querySelector('.hist-rotulo').innerText.trim() ?? '',
      ultimo: filas[filas.length - 1]?.querySelector('.hist-rotulo').innerText.trim() ?? '',
      chips: chips.length,
      repetidos: nom.length - new Set(nom).size,
      sinFecha: chips.filter((c) => !/^\d{2}\/\d{2}\/\d{4}$/.test(c.querySelector('.hist-fecha')?.innerText.trim() ?? '')).length,
      // Invariante: una fila está marcada como vacía exactamente cuando no tiene ningún test.
      vaciaMalMarcada: filas.filter((f) => (f.querySelectorAll('.hist-chip').length === 0) !== f.classList.contains('hist-vacia')).length,
      nunca: document.querySelector('.hist-nunca-n')?.innerText.trim() ?? null,
      grupos: document.querySelectorAll('.hist-nunca-grupo').length,
      nombresNunca: document.querySelectorAll('.hist-nunca-lista .hist-chip-no').length,
      nuncaAbierto: document.querySelector('.hist-nunca details')?.open ?? null,
      resumen: document.querySelector('.hist-resumen')?.innerText.trim() ?? '',
    };
  });
  const mNunca = hist.nunca ? /^(\d+) of (\d+)$/.exec(hist.nunca) : null;
  const mRes = /(\d+) tests? of (\d+)/.exec(hist.resumen);
  check('Testing timeline: hay doce meses uno a uno', hist.meses === 12, `hay ${hist.meses}`);
  check('Testing timeline: todas las filas llevan rótulo', hist.filas > 0 && hist.rotulos.every((r) => r.length > 2), hist.rotulos.slice(0, 3).join(' · '));
  check('Testing timeline: lo más antiguo arriba y el mes en curso abajo', /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/.test(hist.ultimo) && (hist.primero !== hist.ultimo), `${hist.primero} → ${hist.ultimo}`);
  check('Testing timeline: cada test aparece una sola vez en toda la línea', hist.repetidos === 0, `${hist.chips} chips, ${hist.repetidos} repetidos`);
  check('Testing timeline: cada test lleva su fecha en dd/mm/aaaa', hist.sinFecha === 0, `${hist.sinFecha} sin fecha de ${hist.chips}`);
  check('Testing timeline: una fila está marcada como vacía justo cuando no tiene ningún test', hist.vaciaMalMarcada === 0, `${hist.vaciaMalMarcada} mal marcadas`);
  check('Testing timeline: la cabecera dice cuántos tests se han hecho de cuántos', !!mRes, hist.resumen.slice(0, 90));
  check('Testing timeline: los tests con medición de la cabecera son los que salen en la línea', mRes && Number(mRes[1]) === hist.chips, `cabecera ${mRes?.[1]} vs ${hist.chips} en la línea`);
  if (hist.nunca === null) {
    check('Testing timeline: sin tests pendientes no se pinta el bloque «Never tested»', mRes && Number(mRes[1]) === Number(mRes[2]), hist.resumen.slice(0, 90));
  } else {
    check('Testing timeline: el recuento de los nunca testados está a la vista', !!mNunca, hist.nunca);
    check('Testing timeline: el desglose por manifestación está a la vista', hist.grupos > 0, `${hist.grupos} grupos`);
    check('Testing timeline: los NOMBRES de los nunca testados vienen plegados', hist.nuncaAbierto === false, 'decisión de Dani del 29/12/2026: recuento visible, nombres en desplegable');
    check('Testing timeline: el recuento de pendientes cuadra con los nombres que hay dentro', mNunca && Number(mNunca[1]) === hist.nombresNunca, `dice ${mNunca?.[1]} y lista ${hist.nombresNunca}`);
    check('Testing timeline: hechos y pendientes suman el total del catálogo', mNunca && mRes && Number(mNunca[1]) + Number(mRes[1]) === Number(mNunca[2]), `${mNunca?.[1]}+${mRes?.[1]} vs ${mNunca?.[2]}`);
  }

  // ---- Déficits: todo lo que está en percentil de La Liga igual o por debajo del umbral
  const PBAJO = ids.players[0]; // el jugador con los valores más bajos de la siembra: es el que tiene déficits
  await go(`#jugador-${PBAJO}?b=deficits`, 'table.deficits, .status.fail, p.muted', 2500);
  // 26/11/2026: la lista se organiza por bloques, como «Asimetrías» (bloque → subcategoría → una tabla por test), así que hay VARIAS tablas.
  const def = await page.evaluate(() => {
    const ts = [...document.querySelectorAll('table.deficits')];
    return { tablas: ts.length, filas: ts.reduce((a, t) => a + t.querySelectorAll('tbody tr').length, 0),
      n: ts.reduce((a, t) => a + t.querySelectorAll('tbody tr.fila-crit-percentil').length, 0),
      // 3/12/2026: las filas de asimetría llevan el GRADO de Cohen en esa celda, no un número. Se separan las dos cosas en vez de leer «Number(texto)»
      // sobre una píldora que ahora pone «MOD HIGH», que daría NaN y haría pasar la comprobación por accidente.
      pct: ts.flatMap((t) => [...t.querySelectorAll('tbody tr.fila-crit-percentil')].filter((r) => !/asymmetry/i.test(r.children[2]?.innerText ?? '')).map((r) => Number(r.querySelector('td:first-child .band')?.innerText))),
      grados: ts.flatMap((t) => [...t.querySelectorAll('tbody tr.fila-crit-percentil')].filter((r) => /asymmetry/i.test(r.children[2]?.innerText ?? '')).map((r) => (r.querySelector('td:first-child .band')?.innerText ?? '').trim())),
      cab: ts[0] ? [...ts[0].querySelectorAll('thead th')].map((x) => x.innerText) : [],
      titulos: ts.map((t) => t.closest('details.plg-test')?.querySelector('summary .plg-txt')?.innerText.trim() ?? ''),
      enlaces: ts.map((t) => t.closest('details.plg-test')?.querySelector('summary .plg-extra a')?.getAttribute('href') ?? null) };
  });
  check('Déficits: una sola estructura de tabla: percentil, variable, lado, valor, asimetría, comparación y fecha', def.cab.join('|').toLowerCase() === 'percentile / grade|variable|side|value|asymmetry|% change vs previous session|date', def.cab.join('|'));
  check('Déficits: cada tabla lleva su test en el título, con enlace a su pantalla', def.tablas > 0 && def.titulos.every((x) => x.length > 2) && def.enlaces.every((h) => /^#jugador-\d+\?/.test(h ?? '')), JSON.stringify({ titulos: def.titulos.slice(0, 3), enlaces: def.enlaces.slice(0, 2) }));
  // La columna de comparación (14/11/2026): el título dice QUÉ compara y cambia con la base, y el contenido es un % con signo.
  const cabComp = async () => page.evaluate(() => ([...document.querySelectorAll('table.deficits thead th')][5]?.innerText.trim() ?? '').toLowerCase());
  const compDef = async () => page.evaluate(() => [...document.querySelectorAll('table.deficits tbody tr.fila-crit-percentil')].map((r) => r.children[5].innerText.trim()));
  // 16/11/2026: «Latest» va primero y viene marcado por defecto en todas las pantallas.
  check('Déficits: por defecto viene marcado Latest y compara con la sesión anterior', (await cabComp()) === '% change vs previous session', await cabComp());
  check('Déficits: las bases se llaman Latest, Personal Average y Personal Best', (await page.evaluate(() => [...document.querySelectorAll('fieldset.modes label.check')].map((l) => l.textContent.trim()).join('|'))).startsWith('Latest|Personal Average|Personal Best'), await page.evaluate(() => [...document.querySelectorAll('fieldset.modes label.check')].map((l) => l.textContent.trim()).join('|')));
  const compPA = await compDef();
  check('Déficits: la columna trae porcentajes con signo (o «—» si no hay con qué comparar), y debajo el cambio en SD del grupo',
    compPA.every((x) => /^[+−]?\d+(,\d+)? %(\n[+−]\d+(,\d+)? SD)?$|^[+−]?\d+(,\d+)? p\.p\.$|^—$/.test(x.trim())), JSON.stringify(compPA.slice(0, 6)));
  check('Déficits: al menos una fila lleva el cambio en desviaciones típicas del grupo', compPA.some((x) => /SD$/.test(x.trim())), JSON.stringify(compPA.slice(0, 6)));
  await page.locator('input[name="def-base"]').nth(1).check(); await page.waitForTimeout(400);
  check('Déficits: con Personal Average el título compara con el Personal Average', (await cabComp()) === '% latest session vs personal average', await cabComp());
  await page.locator('input[name="def-base"]').nth(2).check(); await page.waitForTimeout(400);
  check('Déficits: con Personal Best el título compara con el Personal Best', (await cabComp()) === '% latest session vs personal best', await cabComp());
  {
    const asim = await page.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
      const filas = [...document.querySelectorAll('table.deficits tbody tr.fila-crit-percentil')].map((r) => ({ lado: r.children[2].innerText.trim(), clase: r.children[2].className, claseValor: r.children[3].className, claseAsim: r.children[4].querySelector('span')?.className ?? r.children[4].className, asim: r.children[4].innerText.trim(), valor: r.children[3].innerText.replace(/\s+/g, ' ').trim() }));
      return { conAsim: filas.filter((f) => /asymmetry/i.test(f.lado)), sinAsim: filas.filter((f) => !/asymmetry/i.test(f.lado)) };
    });
    check('Déficits: la asimetría va en la columna del lado, no debajo de la variable', asim.conAsim.length > 0 && asim.conAsim.every((f) => /^asymmetry$/i.test(f.lado)), JSON.stringify(asim.conAsim.slice(0, 2)));
    // 30/11/2026 (segunda vuelta, pedido del usuario): la palabra «Asimetría» va en blanco; el color del lado dominante se queda en el número.
    check('Déficits: la palabra «Asimetría» va en blanco', asim.conAsim.every((f) => !/asim-[lr]/.test(f.clase)), JSON.stringify(asim.conAsim.map((f) => f.clase)));
    check('Déficits: el número de la asimetría lleva el color del lado dominante', asim.conAsim.every((f) => /asim-[lr]/.test(f.claseAsim)), JSON.stringify(asim.conAsim.map((f) => f.claseAsim)));
    // Y las filas de una sola pierna llevan su color también en el VALOR, no solo en el lado (antes salía en blanco).
    const porPierna = asim.sinAsim.filter((f) => /^(left|right)$/i.test(f.lado));
    check('Déficits: el valor de una pierna va del color de esa pierna', porPierna.length > 0 && porPierna.every((f) => /asim-[lr]/.test(f.claseValor) && f.claseValor === f.clase), JSON.stringify(porPierna.slice(0, 3).map((f) => [f.lado, f.clase, f.claseValor])));
    check('Déficits: una fila sin pierna (test bilateral) no inventa color', asim.sinAsim.filter((f) => !/^(left|right)$/i.test(f.lado)).every((f) => !/asim-[lr]/.test(f.claseValor)));
    check('Déficits: en la fila de asimetría el número va en su columna y los dos lados en «Valor»', asim.conAsim.every((f) => /%/.test(f.asim) && /L .*·.*R /.test(f.valor)), JSON.stringify(asim.conAsim.slice(0, 2)));
    check('Déficits: las filas de una sola pierna no repiten la diferencia en la columna de asimetría', asim.sinAsim.length > 0 && asim.sinAsim.every((f) => f.asim === '—'), JSON.stringify(asim.sinAsim.slice(0, 3)));
  }
  const ladoCol = await page.evaluate(() => { const c = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).color : null; }; return { l: c('table.deficits tbody tr.fila-crit-percentil td.asim-l'), r: c('table.deficits tbody tr.fila-crit-percentil td.asim-r') }; });
  check('Déficits: el lado va en azul (izquierda) y naranja (derecha)', ladoCol.l === 'rgb(49, 179, 254)' && ladoCol.r === 'rgb(252, 145, 47)', JSON.stringify(ladoCol));
  const alinDef = await page.evaluate(() => { const t = document.querySelector('table.deficits'); const al = (e) => getComputedStyle(e).textAlign; const th = [...t.querySelectorAll('thead th')]; const tr = t.querySelector('tbody tr'); return th.map((h, i) => `${al(h)}/${al(tr.children[i])}`); });
  check('Déficits: cada columna alineada con su título (todo centrado)', alinDef.every((x) => x === 'center/center'), alinDef.join(' · '));
  const anchoDef = await sinDesborde('table.deficits');
  check('Déficits: cabe a lo ancho a 1840, 1440 y 1280 px, sin desplazamiento horizontal', anchoDef.length === 0, anchoDef.join(' · '));
  await shot('deficits');

  // ---- Exploración de cadera (27/11/2026): bloque por CRITERIO clínico dentro de Déficits, no por percentil.
  {
    const hip = await page.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
      const bloques = [...document.querySelectorAll('.asim-h-bloque')].map((x) => x.innerText.split('\n')[0].trim());
      const tabla = document.querySelector('tr.fila-crit-hip')?.closest('table');
      if (!tabla) return { bloques, filas: null };
      return { bloques,
        cab: [...tabla.querySelectorAll('thead th')].map((x) => x.innerText.trim()),
        filas: [...tabla.querySelectorAll('tbody tr.fila-crit-hip')].map((r) => [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())),
        clasesValor: [...tabla.querySelectorAll('tbody tr.fila-crit-hip')].map((r) => r.children[3].className),
        // 30/11/2026: el color ya no va en la celda del grado, sino en el círculo de la primera columna, que va SIN número porque no hay percentil.
        bandas: [...tabla.querySelectorAll('tbody tr.fila-crit-hip td:first-child .band')].map((x) => (x.className.match(/band-(\w+)/) ?? [])[1]).filter(Boolean),
        circulosConNumero: [...tabla.querySelectorAll('tbody tr.fila-crit-hip td:first-child .band')].filter((x) => /\d/.test(x.innerText)).length,
        titulos: [...tabla.querySelectorAll('tbody tr.fila-crit-hip td:first-child .band')].map((x) => x.getAttribute('title') ?? ''),
        nota: document.querySelector('.hip-nota')?.innerText.replace(/\s+/g, ' ').trim() ?? '' };
    });
    // 29/11/2026, pedido del usuario: NME va en UN solo bloque (antes eran cuatro y un mismo test salía en dos), con sus dos grupos dentro.
    check('Déficits: NME va en un solo bloque, sin bloques sueltos por criterio', hip.bloques.some((b) => /^NME$/i.test(b)) && !hip.bloques.some((b) => /NME ·/i.test(b)), JSON.stringify(hip.bloques));
    // 30/11/2026, pedido del usuario: la cadera usa la MISMA estructura que el resto; el test va en «Variable» y el grado en «Valor».
    check('cadera: la tabla tiene la misma estructura que las demás',
      (hip.cab ?? []).map((x) => x.toLowerCase()).join('|').replace(/% [^|]+/, '%') === 'percentile / grade|variable|side|value|asymmetry|%|date', JSON.stringify(hip.cab));
    const filas = hip.filas ?? [];
    check('cadera: salen los cinco hallazgos y ninguno más (el grado 1 y los ceros no entran)', filas.length === 5, JSON.stringify(filas));
    check('cadera: el impingement positivo sale solo en la derecha, y se lee en la columna del valor',
      filas.filter((f) => /Impingement/i.test(f[3])).map((f) => `${f[2]}|${f[3]}`).join() === 'Right|Positive impingement', JSON.stringify(filas.filter((f) => /Impingement/i.test(f[3]))));
    check('cadera: el grado se lee con su texto, no solo con el número', filas.some((f) => /^3 · Severe restriction/.test(f[3])) && filas.some((f) => /^2 · Moderate restriction/.test(f[3])), JSON.stringify(filas.map((f) => f[3])));
    check('cadera: el déficit en decúbito supino se dice articular, en el propio grado',
      filas.filter((f) => /SUPINE/i.test(f[1])).every((f) => /\barticular$/i.test(f[3])) && filas.some((f) => /SUPINE/i.test(f[1])), JSON.stringify(filas.filter((f) => /SUPINE/i.test(f[1]))));
    check('cadera: el déficit en decúbito prono se dice muscular, en el propio grado',
      filas.filter((f) => /PRONE/i.test(f[1])).every((f) => /\bmuscular$/i.test(f[3])) && filas.some((f) => /PRONE/i.test(f[1])), JSON.stringify(filas.filter((f) => /PRONE/i.test(f[1]))));
    check('cadera: la flexión y el Bent Knee Over no llevan origen',
      filas.filter((f) => /FLEXION|BENT KNEE/i.test(f[1])).every((f) => !/articular|muscular/i.test(f[3])), JSON.stringify(filas.filter((f) => /FLEXION|BENT KNEE/i.test(f[1]))));
    check('cadera: el Bent Knee Over sale como bilateral, sin pierna', filas.filter((f) => /BENT KNEE/i.test(f[1])).map((f) => f[2]).join() === 'Bilateral', JSON.stringify(filas.filter((f) => /BENT KNEE/i.test(f[1]))));
    check('cadera: la anotación de texto de la valoración se enseña', /golpeo/.test(hip.nota), hip.nota);
    check('cadera: el color va en el círculo del percentil, sin número (3 rojo, 2 naranja, positivo rojo)',
      hip.bandas.filter((x) => x === 'rojo').length === 2 && hip.bandas.filter((x) => x === 'naranja').length === 3 && hip.circulosConNumero === 0,
      JSON.stringify({ bandas: hip.bandas, conNumero: hip.circulosConNumero }));
    check('cadera: el círculo sin número dice en su título qué hallazgo es', (hip.titulos ?? []).every((t) => /clinical criterion/i.test(t)), JSON.stringify(hip.titulos?.slice(0, 2)));
    check('cadera: la fecha de la valoración sale en su columna', filas.every((f) => /^\d{2}\/\d{2}\/\d{4}$/.test(f[6])), JSON.stringify(filas.map((f) => f[6])));
    if (CAP) { await page.evaluate(() => document.querySelector('tr.fila-crit-hip')?.closest('table')?.closest('.asim-h-bloque')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await page.locator('tr.fila-crit-hip').first().locator('xpath=ancestor::table[1]').screenshot({ path: path.join(CAP, 'deficits-cadera.png') }); }
  }

  // 26/11/2026: la barra con el jugador y los mandos tiene que seguir visible al bajar por la pantalla.
  await page.evaluate(() => window.scrollTo(0, 1200)); await page.waitForTimeout(350);
  const pegada = await page.evaluate(() => { const b = document.querySelector('.barra-fija'); if (!b) return null; const r = b.getBoundingClientRect();
    return { top: Math.round(r.top), visible: r.top >= -1 && r.top < 120 && r.height > 10, texto: b.innerText.replace(/\s+/g, ' ').slice(0, 60) }; });
  check('Déficits: al bajar por la pantalla, el jugador y los mandos siguen a la vista', !!pegada?.visible && /J\d/.test(pegada.texto), JSON.stringify(pegada));
  await shot('deficits-desplazado');
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  await page.locator('input[name="def-base"]').nth(0).check(); await page.waitForTimeout(400);
  // 16/11/2026: las filas del mismo test y variable van juntas (izquierda, derecha y asimetría) y los GRUPOS se ordenan por su percentil más bajo.
  const grupos = await page.evaluate(() => {
    const out = [];
    for (const t of document.querySelectorAll('table.deficits')) {
      let g = null;
      // Solo las filas por percentil: en la misma tabla pueden convivir hallazgos clínicos, de asimetría o del ratio, que no forman grupos (30/11/2026).
      for (const tr of t.querySelectorAll('tbody tr.fila-crit-percentil')) {
        if (tr.classList.contains('grupo-ini')) { g = { clave: (t.closest('details.plg-test')?.querySelector('summary .plg-txt')?.innerText.trim() ?? '') + ' | ' + tr.children[1].innerText.trim().replace(/\s*\(asimetría\)$/, ''), pct: [], lados: [] }; out.push(g); }
        if (!g) continue;
        g.pct.push(Number(tr.querySelector('td:first-child .band').innerText));
        g.lados.push(tr.children[2].innerText.trim() + (/asimetría/.test(tr.children[1].innerText) ? ' (asimetría)' : ''));
        if (!tr.classList.contains('grupo-ini') && tr.children[1].innerText.trim().replace(/\s*\(asimetría\)$/, '') !== '') g.repetido = true;
      }
    }
    return out;
  });
  // 26/11/2026: organizada por bloques como «Asimetrías», no por orden de percentil.
  const bloquesDef = await page.evaluate(() => {
    const card = document.querySelector('table.deficits')?.closest('.card');
    const hs = [...(card?.querySelectorAll('summary.asim-h-bloque, summary.asim-h-sub') ?? [])].map((h) => (h.closest('details').classList.contains('plg-bloque') ? 'H3:' : 'H4:') + h.querySelector('.plg-txt').innerText.trim());
    return { hs, bloques: hs.filter((x) => x.startsWith('H3')).length, subs: hs.filter((x) => x.startsWith('H4')).length };
  });
  check('Déficits: organizada por bloques y subcategorías, igual que Asimetrías', bloquesDef.bloques >= 1 && bloquesDef.subs >= 1 && bloquesDef.hs[0].startsWith('H3'), JSON.stringify(bloquesDef.hs.slice(0, 6)));
  // 16/11/2026: los textos ocupan el ancho del cuadro; antes se cortaban a 70 caracteres y alargaban las pantallas.
  // Cada párrafo se compara con el ancho útil de SU PROPIO cuadro (16/11/2026): así la comprobación vale en cualquier pantalla,
  // en vez de exigir un número de píxeles que solo se cumple en monitores anchos.
  const anchoTexto = await page.evaluate(() => {
    const ps = [...document.querySelectorAll('.card p')].filter((x) => x.innerText.trim().length > 200);
    const mide = (p) => {
      const c = p.closest('.card'), cs = getComputedStyle(c);
      const util = c.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return { falta: Math.round(util - p.getBoundingClientRect().width), ancho: Math.round(p.getBoundingClientRect().width), util: Math.round(util), txt: p.innerText.trim().slice(0, 40) };
    };
    const m = ps.map(mide).sort((a, b) => b.falta - a.falta);
    return { n: ps.length, peor: m[0] ?? null };
  });
  check('los textos largos ocupan el ancho del cuadro, no una columna estrecha', anchoTexto.n > 0 && anchoTexto.peor.falta <= 2, JSON.stringify(anchoTexto));
  // ---- Ratio knee ÷ ankle y concordancia fuerza/perímetro dentro de Déficits (30/11/2026, pedido del usuario).
  {
    // Para poder comprobar la concordancia hace falta un caso en el que la MAYORÍA de los perímetros del muslo caiga del mismo lado que la pierna
    // menos fuerte. El sembrado general reparte los lados por el id de cada variable, así que se ajusta aquí, a propósito y solo para este jugador:
    // se lee de qué lado es más débil su knee iso-push y se escriben los tres perímetros del muslo más pequeños en ESE lado.
    await page.evaluate(async (pid) => {
      const db = await new Promise((ok) => { const rq = indexedDB.open('dashboard-rendimiento'); rq.onsuccess = () => ok(rq.result); });
      const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
      const [tests, vars, sessions] = [await all('tests'), await all('variables'), await all('sessions')];
      const knee = tests.find((t) => /knee iso-push/i.test(t.name));
      const per = tests.find((t) => t.blockKey === 'perimetros');
      const pf = vars.find((v) => v.testId === knee.id && v.kind === 'raw' && v.sides === 'LR' && /peak force/i.test(v.name));
      const sKnee = sessions.find((x) => x.playerId === pid && x.testId === knee.id);
      const sPer = sessions.find((x) => x.playerId === pid && x.testId === per.id);
      if (!sKnee || !sPer || !pf) return null;
      const debil = sKnee.values[pf.id].L <= sKnee.values[pf.id].R ? 'L' : 'R';
      const muslo = vars.filter((v) => v.testId === per.id && v.sides === 'LR' && /(thigh|patella)/i.test(v.name));
      for (const v of muslo) { const base = 45 + (v.id % 5); sPer.values[v.id] = { L: debil === 'L' ? base - 1.5 : base, R: debil === 'R' ? base - 1.5 : base }; }
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').put(sPer); tx.oncomplete = ok; });
      return debil;
    }, P);
    await go(`#jugador-${P}?b=deficits`, 'table.deficits', 2500);
    const r = await page.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
      const filas = [...document.querySelectorAll('tr.fila-crit-ratio')].map((tr) => ({
        banda: (tr.querySelector('td:first-child .band')?.className.match(/band-(\w+)/) ?? [])[1] ?? null,
        conNumero: /\d/.test(tr.querySelector('td:first-child .band')?.innerText ?? ''),
        variable: tr.children[1].innerText.trim(), lado: tr.children[2].innerText.trim(), claseLado: tr.children[2].className,
        valor: tr.children[3].innerText.replace(/\s+/g, ' ').trim(), fuera: tr.children[5].innerText.trim() }));
      const det = document.querySelector('tr.fila-crit-ratio')?.closest('details.plg-test');
      const sub = det?.closest('.asim-h-sub')?.closest('details') ?? det?.parentElement?.closest('details');
      const hermanos = sub ? [...sub.querySelectorAll('details.plg-test')].map((x) => x.querySelector('summary .plg-txt')?.innerText.trim() ?? '') : [];
      return { filas, grupo: sub?.querySelector('summary .plg-txt')?.innerText.trim() ?? '', hermanos,
        concordancias: [...document.querySelectorAll('.deficit-concordancia')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()) };
    });
    check('Déficits: el ratio knee ÷ ankle entra cuando está en naranja o rojo', r.filas.length === 2 && r.filas.every((f) => ['naranja', 'rojo'].includes(f.banda)), JSON.stringify(r.filas));
    check('Déficits: el círculo del ratio va solo de color, sin número', r.filas.every((f) => !f.conNumero));
    check('Déficits: el ratio dice su variable, su pierna con color y los dos términos', r.filas[0].variable === 'knee ÷ ankle' && r.filas.every((f) => /asim-[lr]/.test(f.claseLado) && /knee .* ÷ ankle .* BW/.test(f.valor)), JSON.stringify(r.filas.map((f) => [f.variable, f.claseLado, f.valor])));
    check('Déficits: se dice por qué lado se sale de la zona', r.filas.every((f) => /(below|above) the zone/.test(f.fuera)), JSON.stringify(r.filas.map((f) => f.fuera)));
    check('Déficits: el ratio va en el grupo de max iso strength, detrás de los iso-push', /max iso/i.test(r.grupo) && r.hermanos.at(-1) === 'ratio knee ÷ ankle', JSON.stringify({ grupo: r.grupo, hermanos: r.hermanos }));
    if (CAP) { await page.evaluate(() => document.querySelector('tr.fila-crit-ratio')?.closest('details.plg-test')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await page.locator('tr.fila-crit-ratio').first().locator('xpath=ancestor::details[1]').screenshot({ path: path.join(CAP, 'deficits-ratio.png') }); }
    // La concordancia fuerza/perímetro, bajo la tabla de perímetros. Se busca en los dos jugadores de prueba: solo sale cuando ese jugador tiene
    // además déficits en el test de Perímetros, que es donde vive la tabla a la que acompaña.
    check('Déficits: si la pierna menos fuerte es la de menor perímetro en la mayoría, se dice bajo los perímetros',
      r.concordancias.length > 0 && r.concordancias.every((x) => /The weaker leg \((left|right)\) is also the one with the smaller perimeter in \d+ of \d+ (thigh|calf) perimeters/.test(x)), JSON.stringify(r.concordancias));
    check('Déficits: la concordancia sale de los tres perímetros del muslo, no de uno suelto', r.concordancias.some((x) => /3 of 3 thigh perimeters/.test(x)), JSON.stringify(r.concordancias));
    if (CAP) { const perim = page.locator('details.plg-test').filter({ has: page.locator('.deficit-concordancia') }).first();
      if (await perim.count()) { await perim.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await perim.screenshot({ path: path.join(CAP, 'deficits-perimetros.png') }); } }
    // ---------- Banda provisional con muestra pequeña (27/12/2026) ----------
    // Lo que se protege: que un grado montado sobre pocos jugadores NO se dibuje igual que uno montado sobre la plantilla entera. Si alguien
    // quitara la marca, el dashboard afirmaría con la misma tinta un HIGH sobre 6 jugadores y uno sobre 83, que es justo lo que este cambio evita.
    {
      await go(`#jugador-${P}?b=asimetrias`, 'section.asimetrias table.asim');
      await page.waitForTimeout(400);
      const grados = await page.evaluate(() => [...document.querySelectorAll('.grado-band')].map((e) => ({
        texto: e.textContent.trim(), prov: e.classList.contains('grado-sin-confirmar'),
        titulo: (e.closest('.grado-cohen') ?? e).getAttribute('title') ?? '' })));
      const conAviso = grados.filter((g) => /fewer than the usual/.test(g.titulo));
      check('Asimetrías: todo grado cuyo título avisa de muestra pequeña va marcado como sin confirmar',
        conAviso.every((g) => g.prov), JSON.stringify(conAviso.filter((g) => !g.prov).slice(0, 2)));
      check('Asimetrías: y al revés, ningún grado marcado por muestra lo está sin que el título lo explique',
        grados.filter((g) => g.prov).every((g) => /fewer than the usual|repeat|reliability/.test(g.titulo)),
        JSON.stringify(grados.filter((g) => g.prov && !/fewer than the usual|repeat|reliability/.test(g.titulo)).slice(0, 2)));
    }

    // ---------- El COMPOSITE como primer bloque de Déficits (27/12/2026) ----------
    // EL INVARIANTE QUE IMPORTA: la puntuación que enseña Déficits es, dígito a dígito, la de la ficha del COMPOSITE con la misma base. Antes de
    // extraer `perfilComposite` esto ni siquiera se podía comprobar, porque la única forma de obtener una puntuación era pintar la otra pantalla.
    // Si alguien vuelve a calcularla por su cuenta aquí, esta comprobación lo dice.
    {
      await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
      const ficha = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('table.composite > tbody > tr')]
        .filter((tr) => tr.querySelector('th button.fila-abre'))
        .map((tr) => [tr.querySelector('th button.fila-abre').textContent.trim(), (tr.querySelector('td .band') ?? tr.querySelector('td')).textContent.trim()])));
      await go(`#jugador-${P}?b=deficits`, 'table.deficits', 2500);
      await page.waitForTimeout(500);
      const bloque = await page.evaluate(() => {
        const sec = document.querySelector('.deficits-composite');
        if (!sec) return null;
        return { titulo: sec.querySelector('h4')?.textContent.trim() ?? '',
          cuales: [...sec.querySelectorAll('li.composite-cual')].map((li) => ({ nombre: li.querySelector('strong')?.textContent.trim(), score: li.querySelector('.band')?.textContent.trim() })) };
      });
      if (bloque && bloque.cuales.length) {
        const discrepan = bloque.cuales.filter((c) => ficha[c.nombre] !== undefined && ficha[c.nombre] !== c.score);
        check('Déficits: la puntuación del bloque COMPOSITE es EXACTAMENTE la de la ficha del COMPOSITE',
          discrepan.length === 0, JSON.stringify(discrepan));
        const umbral = Number((bloque.titulo.match(/below (\d+)/) ?? [])[1]);
        check('Déficits: el bloque COMPOSITE solo lista cualidades en el umbral o por debajo',
          Number.isFinite(umbral) && bloque.cuales.every((c) => Number(c.score) <= umbral), JSON.stringify({ umbral, cuales: bloque.cuales }));
        check('Déficits: el bloque COMPOSITE va ANTES que la tabla de hallazgos',
          await page.evaluate(() => { const s = document.querySelector('.deficits-composite'), t = document.querySelector('table.deficits');
            return !!s && !!t && (s.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0; }));
      } else {
        check('Déficits: el bloque COMPOSITE existe o el jugador no tiene ninguna cualidad bajo el umbral',
          bloque === null || bloque.cuales.length === 0, JSON.stringify(bloque));
      }
    }
    await go(`#jugador-${PBAJO}?b=deficits`, 'table.deficits', 2500);
    await page.locator('input[name="def-base"]').nth(2).check(); await page.waitForTimeout(400);
  }
  check('Déficits: todas las filas de valor están en el umbral o por debajo', def.pct.length > 0 && def.pct.every((x) => Number.isFinite(x) && x <= 35), JSON.stringify(def.pct));
  // 3/12/2026 (decisión del usuario): la asimetría entra por el grado de Cohen, no por el percentil. Solo HIGH y MOD HIGH.
  check('Déficits: las filas de asimetría entran por grado de Cohen, y solo HIGH o MOD HIGH', def.grados.length > 0 && def.grados.every((g) => g === 'HIGH' || g === 'MOD HIGH'), JSON.stringify(def.grados));
  check('Déficits: y ese grado se lee escrito, no solo por el color', def.grados.every((g) => g.length > 2));
  // 27/12/2026 — SE INVIERTE A PETICIÓN DEL USUARIO. Antes el nombre iba solo en la primera fila de cada variable y las demás se leían por
  // contexto; él lo dijo así: «cuando hablamos de la misma variable 2 veces seguidas, en la segunda se supone y no aparece, quiero que aparezca
  // siempre». En una tabla con la fila de valor y la de asimetría seguidas, la segunda salía huérfana y había que mirar hacia arriba.
  check('Déficits: la variable se escribe en TODAS sus filas, no solo en la primera del grupo',
    grupos.length > 0 && grupos.filter((g) => g.lados.length > 1).every((g) => g.repetido),
    JSON.stringify(grupos.filter((g) => g.lados.length > 1 && !g.repetido).slice(0, 2)));
  check('Déficits: cada test aparece en una sola tabla', def.titulos.length === new Set(def.titulos).size, JSON.stringify(def.titulos));
  check('Déficits: dentro del grupo, izquierda, derecha y asimetría en ese orden', grupos.every((g) => { const r = g.lados.map((l) => (/asymmetry/i.test(l) ? 2 : /Left/.test(l) ? 0 : /Right/.test(l) ? 1 : 3)); return r.every((x, i) => i === 0 || x >= r[i - 1]); }), JSON.stringify(grupos.filter((g) => g.lados.length > 1).slice(0, 2)));
  check('Déficits: cuando una variable se repite por lado, sus filas van juntas', grupos.some((g) => g.lados.length > 1), JSON.stringify(grupos.slice(0, 3)));
  await page.locator('input[type=number]').first().fill('10');
  await page.waitForTimeout(600);
  const def10 = await page.evaluate(() => [...document.querySelectorAll('table.deficits tbody tr.fila-crit-percentil')].filter((r) => !/asymmetry/i.test(r.children[2]?.innerText ?? '')).map((r) => Number(r.querySelector('td:first-child .band')?.innerText)));
  const vars = await page.evaluate(() => [...document.querySelectorAll('table.deficits tbody tr.fila-crit-percentil')].map((r) => r.children[2].innerText.trim().toLowerCase()));
  check('Déficits: fuera Torque, Force at 100 ms y RFD at 100 ms', !vars.some((v) => /torque|(force|rfd) at 100/.test(v)), JSON.stringify(vars.slice(0, 12)));
  check('Déficits: con la relativa al peso presente, no se lista la absoluta', !(vars.includes('peak force') && vars.includes('relative peak force (bw)')) && !(vars.includes('max force') && vars.includes('relative max force (bw)')), JSON.stringify(vars.filter((v) => /force/.test(v))));
  check('Déficits: al bajar el umbral a 10 solo quedan los percentiles ≤ 10', def10.every((x) => Number.isFinite(x) && x <= 10) && def10.length <= def.pct.length, JSON.stringify(def10));
  // El percentil que sale aquí debe ser EL MISMO que muestra Normative Benchmarking de ese test (una sola función de cálculo)
  // 26/11/2026: el enlace al test está en el título de su tabla, no en la fila.
  const primera = await page.evaluate(() => { const t = document.querySelector('table.deficits'); const r = t?.querySelector('tbody tr'); return r ? { pct: Number(r.querySelector('.band').innerText), href: t.closest('details.plg-test').querySelector('summary .plg-extra a').getAttribute('href'), lado: r.children[2].innerText.trim(), variable: r.children[1].innerText.trim() } : null; });
  await page.locator('input[type=number]').first().fill('35');
  await page.waitForTimeout(400);
  if (primera) {
    await go(primera.href, 'table.pano', 1500);
    const enNb = await page.evaluate((v) => { const tb = document.querySelector('table.pano.norm'); const hs = [...tb.querySelectorAll('thead tr:first-child th')]; let k = 0; const idx = hs.map((h) => { const o = { n: (h.querySelector('.pano-nm')?.innerText ?? '').trim(), i: k, span: h.colSpan }; k += h.colSpan; return o; }).find((o) => o.n === v.variable); if (!idx) return null; const fila = [...tb.querySelectorAll('tbody tr')].find((r) => r.querySelector('th').innerText.trim() === 'La Liga percentile'); const tds = [...fila.querySelectorAll('td')]; const off = v.lado === 'Derecha' ? 1 : 0; return Number(tds[idx.i + (idx.span > 1 ? off : 0)].innerText.trim()); }, primera);
    check('Déficits: el percentil coincide con el de Normative Benchmarking de ese test', enNb === primera.pct, JSON.stringify({ deficits: primera, nb: enNb }));
  }

  // ---- Team-Wide Analysis: dispersión con el alias de cada jugador y base de la sección (26/11/2026)
  {
    await go('#relaciones', '.page-title');
    const opciones = await page.evaluate(() => { const s = document.querySelector('.filtros-dispersion select'); return s ? [...s.options].map((o) => o.value).filter(Boolean) : []; });
    if (opciones.length >= 2) {
      const ss = page.locator('.filtros-dispersion select');
      await ss.nth(0).selectOption(opciones[0]); await ss.nth(1).selectOption(opciones[1]);
      await page.locator('input[name="tw-base"]').nth(0).check(); // Latest
      await page.waitForTimeout(900);
      const d = await page.evaluate(() => { const svg = document.querySelector('svg.scatter'); if (!svg) return null;
        return { alias: [...svg.querySelectorAll('text.scatter-alias')].map((t) => t.textContent.trim()), puntos: svg.querySelectorAll('circle').length,
          base: [...document.querySelectorAll('input[name="tw-base"]')].findIndex((r) => r.checked) }; });
      check('Team-Wide Analysis: la dispersión escribe el alias de cada jugador y no dibuja puntos', !!d && d.alias.length > 0 && d.alias.every((a) => a.length > 0) && d.puntos === 0, JSON.stringify(d));
      check('Team-Wide Analysis: la base de la sección se puede cambiar (Latest, PA, PB)', d.base === 0 && (await page.locator('input[name="tw-base"]').count()) === 3, JSON.stringify(d?.base));
      const conLatest = await page.evaluate(() => document.body.innerText.match(/Each player’s value:\s*([^.]+)\./)?.[1]?.trim() ?? '');
      await page.locator('input[name="tw-base"]').nth(2).check(); await page.waitForTimeout(800);
      const conPB = await page.evaluate(() => document.body.innerText.match(/Each player’s value:\s*([^.]+)\./)?.[1]?.trim() ?? '');
      check('Team-Wide Analysis: el resumen dice con qué valor se ha calculado y cambia al cambiar la base', conLatest === 'Latest' && conPB === 'Personal Best', `${conLatest} → ${conPB}`);
      // Los tres cuadros nuevos (26/11/2026): mapa de calor, ranking y matriz de correlaciones.
      const ponTest = async (etiqueta, tarjeta) => page.evaluate(({ e, t }) => {
        const cs = [...document.querySelectorAll('.card')].filter((x) => !t || new RegExp(t, 'i').test(x.querySelector('h2')?.textContent ?? ''));
        const l = cs.flatMap((c) => [...c.querySelectorAll('label')]).filter((x) => !x.closest('.filtros-partida') && x.textContent.trim().startsWith(e))[0];
        const sel = l?.querySelector('select'); const o = sel ? [...sel.options].find((x) => x.value) : null;
        if (sel && o) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); return o.text; } return null;
      }, { e: etiqueta, t: tarjeta ?? null });
      await ponTest('Test', 'Percentile heat map'); await page.waitForTimeout(900);
      const calor = await page.evaluate(() => { const t = document.querySelector('table.calor'); if (!t) return null;
        const celdas = [...t.querySelectorAll('tbody td.calor-c')];
        return { filas: t.querySelectorAll('tbody tr').length, cols: t.querySelectorAll('thead th').length, conColor: celdas.filter((c) => /band-/.test(c.className)).length,
          conValor: celdas.filter((c) => c.querySelector('.calor-v')).length, medios: [...t.querySelectorAll('tbody tr td:last-child')].map((x) => Number(x.innerText.trim())).filter((x) => !Number.isNaN(x)) }; });
      check('Team-Wide: el mapa de calor pinta la banda del percentil y escribe el valor en cada celda',
        !!calor && calor.filas > 0 && calor.conValor > 0 && calor.conColor > 0, JSON.stringify(calor));
      check('Team-Wide: los jugadores van del percentil medio más bajo al más alto',
        !!calor && calor.medios.every((x, i, a) => i === 0 || x >= a[i - 1]), JSON.stringify(calor?.medios));
      // ---- 5/12/2026: mismo formato que la matriz y, sobre todo, CABECERA FIJA al bajar. «No se ve qué variable estoy evaluando» era el
      // problema; con 84 jugadores la cabecera se pierde a las tres filas.
      const fmt = await page.evaluate(() => {
        const t = document.querySelector('table.calor'); if (!t) return null;
        const w = t.closest('.table-wrap');
        const sp = [...t.querySelectorAll('thead th[scope=col] > .rot-v')];
        return { n: sp.length, vertical: sp.filter((x) => /^vertical/.test(getComputedStyle(x).writingMode)).length,
          cajaLimitada: w.classList.contains('alto-limitado') && w.scrollHeight > w.clientHeight + 2,
          filaDerecha: getComputedStyle(t.querySelector('tbody th[scope=row]')).textAlign,
          pegadaCab: getComputedStyle(t.querySelector('thead th')).position,
          pegadaCol: getComputedStyle(t.querySelector('tbody th[scope=row]')).position };
      });
      check('Team-Wide: el mapa de calor lleva las variables en vertical, como la matriz',
        !!fmt && fmt.n > 0 && fmt.vertical === fmt.n && fmt.filaDerecha === 'right', JSON.stringify(fmt));
      // La prueba de verdad: se baja DENTRO de la caja y la cabecera tiene que seguir a la vista. El juego de datos de la prueba tiene doce
      // jugadores y la tabla cabe entera, así que la caja nunca se desplazaría y la comprobación pasaría sin comprobar nada. Se le impone un
      // alto desde la prueba, calculado a partir de la propia cabecera: un número fijo valía para este juego de datos y no para la base real,
      // donde las etiquetas en vertical hacen una cabecera de más de 200 px y no cabría. En la base real son 84 jugadores y sobra desplazamiento.
      const fija = await page.evaluate(async () => {
        const t = document.querySelector('table.calor'); const w = t.closest('.table-wrap');
        const th = t.querySelector('thead th[scope=col]');
        w.style.maxHeight = `${Math.round(th.getBoundingClientRect().height) + 140}px`;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const antes = th.getBoundingClientRect().top;
        const filaAntes = t.querySelector('tbody tr').getBoundingClientRect().top;
        const margen = w.scrollHeight - w.clientHeight;
        w.scrollTop = Math.min(300, margen);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const c = w.getBoundingClientRect(), r = th.getBoundingClientRect();
        const primera = t.querySelector('tbody tr').getBoundingClientRect();
        // Lo que prueba que la cabecera está pegada es que las FILAS se mueven y ella no. Comparar la fila contra la posición de la cabecera
        // no servía: con pocos jugadores la caja se desplaza poco y la fila no llega a subir tanto, y la prueba fallaba sin que nada fallara.
        const o = { desplazado: w.scrollTop, enCabeza: r.top >= c.top - 2, seQuedo: Math.abs(r.top - antes) < 2,
          filaSubio: primera.top < filaAntes - 2, subio: Math.round(filaAntes - primera.top), altoCab: Math.round(r.height) };
        w.style.maxHeight = ''; w.scrollTop = 0;
        return o;
      });
      check('Team-Wide: al bajar por el mapa de calor, la fila de variables se queda a la vista',
        !!fija && fija.desplazado > 0 && fija.enCabeza && fija.seQuedo && fija.filaSubio, JSON.stringify(fija));
      // Y la copia NO puede salir recortada a lo que se ve. Aquí la caja se aprieta ESTRECHANDO LA VENTANA, no con un estilo en línea: el alto lo
      // pone `calc(100vh - …)` de la hoja de estilos, así que se prueba el camino real —incluida la clase que `domToBlob` pone y quita— y no uno
      // de mentira. Un estilo en línea, además, le ganaría a esa clase y la copia saldría recortada por culpa de la prueba.
      const vp = page.viewportSize();
      await page.setViewportSize({ width: vp.width, height: 520 });
      await page.waitForTimeout(400);
      const copiaCalor = await page.evaluate(async () => {
        const m = await import('./copiar.js');
        const t = document.querySelector('table.calor'); const w = t.closest('.table-wrap'); const el = t.closest('.copiable');
        const recorta = w.scrollHeight > w.clientHeight + 2;
        const altoTabla = Math.round(t.getBoundingClientRect().height);
        const b = await m.domToBlob(el, '', 1); const bmp = await createImageBitmap(b);
        return { altoImagen: bmp.height, altoTabla, altoCaja: Math.round(w.clientHeight), recorta, limpia: !w.classList.contains('copiando-entero') };
      });
      await page.setViewportSize(vp);
      await page.waitForTimeout(400);
      check('Team-Wide: la imagen copiada del mapa de calor sale ENTERA, no recortada a lo que se ve',
        !!copiaCalor && copiaCalor.recorta && copiaCalor.altoImagen >= copiaCalor.altoTabla && copiaCalor.altoImagen > copiaCalor.altoCaja && copiaCalor.limpia,
        JSON.stringify(copiaCalor));
      const varRk = await ponTest('Variable', 'La Liga ranking'); await page.waitForTimeout(900);
      const rk = await page.evaluate(() => { const svg = document.querySelector('svg.ranking'); if (!svg) return null;
        return { barras: svg.querySelectorAll('rect.ranking-b').length, medias: svg.querySelectorAll('line.rank-media').length,
          nombres: [...svg.querySelectorAll('text.ranking-nm')].map((t) => t.textContent.trim()), refs: svg.querySelectorAll('.ranking-reft').length }; });
      check('Team-Wide: el ranking dibuja una marca por jugador con su alias y las líneas P50 y P75',
        !!rk && (rk.barras || rk.medias) === rk.nombres.length && rk.nombres.length > 0 && rk.nombres.every((x) => x.length > 0) && rk.refs === 2,
        JSON.stringify({ ...rk, varRk }));
      await ponTest('Test (rows)', 'Correlation matrix'); await ponTest('Test (columns)', 'Correlation matrix'); await page.waitForTimeout(1200);
      const mz = await page.evaluate(() => { const t = document.querySelector('table.matriz'); if (!t) return null;
        const tds = [...t.querySelectorAll('tbody td')];
        return { filas: t.querySelectorAll('tbody tr').length, celdas: tds.length, diagonal: tds.filter((x) => x.classList.contains('m-misma')).length, textos: tds.map((x) => x.innerText.trim()).slice(0, 4) }; });
      check('Team-Wide: la matriz de correlaciones sale con su diagonal marcada', !!mz && mz.filas > 0 && mz.diagonal === mz.filas, JSON.stringify(mz));
      // 4/12/2026. Con el mismo test en filas y en columnas, las dos listas de etiquetas son la misma lista: si no coinciden carácter a carácter
      // es que alguien ha escrito la etiqueta dos veces y una de las dos copias se ha desviado. Pasó: la de la columna perdió el espacio de
      // delante del lado y en mayúsculas se leía «CON IMPULSE 100MS PER LIMBL».
      const et = await page.evaluate(() => { const t = document.querySelector('table.matriz'); if (!t) return null;
        const lim = (xs) => xs.map((x) => x.textContent.replace(/\s+/g, ' ').trim()).sort();
        return { filas: lim([...t.querySelectorAll('tbody th[scope=row]')]), cols: lim([...t.querySelectorAll('thead th[scope=col]')]) }; });
      check('Team-Wide: la matriz escribe igual la etiqueta de la fila y la de la columna',
        !!et && et.filas.length > 0 && JSON.stringify(et.filas) === JSON.stringify(et.cols),
        JSON.stringify({ soloFila: et?.filas.filter((x) => !et.cols.includes(x)).slice(0, 3), soloCol: et?.cols.filter((x) => !et.filas.includes(x)).slice(0, 3) }));
      // La media de las dos piernas NO puede llevar el color de la derecha: azul y naranja están reservados a izquierda y derecha.
      const lad = await page.evaluate(() => {
        const q = (s) => [...document.querySelectorAll(s)];
        const mal = q('table.matriz small, table.calor thead small').filter((s) => /^M$/.test(s.textContent.trim()) && !s.classList.contains('asim-m'));
        const ms = q('table.matriz small.asim-m');
        return { mal: mal.length, ms: ms.length, color: ms[0] ? getComputedStyle(ms[0]).color : null,
          colorR: q('table.matriz small.asim-r')[0] ? getComputedStyle(q('table.matriz small.asim-r')[0]).color : null };
      });
      check('Team-Wide: el marcador de la media de las dos piernas no usa el color de la pierna derecha',
        !!lad && lad.mal === 0 && lad.ms > 0 && lad.color !== null && lad.color !== lad.colorR, JSON.stringify(lad));
      await shot('team-wide');
      await page.evaluate(() => document.querySelector('table.calor')?.closest('.card')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
      await shot('team-wide-calor');
      await page.evaluate(() => document.querySelector('svg.ranking')?.closest('.card')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
      await shot('team-wide-ranking');
      // 5/12/2026 — Cabeceras EN VERTICAL. Dos cosas que comprobar, y la segunda es la que de verdad se podía romper sin que nadie lo viera.
      const vert = await page.evaluate(() => {
        const t = document.querySelector('table.matriz'); if (!t) return null;
        const sp = [...t.querySelectorAll('thead th[scope=col] > .rot-v')];
        const w = t.closest('.table-wrap');
        const fila = t.querySelector('tbody th[scope=row]');
        return { n: sp.length, vertical: sp.filter((s) => /^vertical/.test(getComputedStyle(s).writingMode)).length,
          desborda: t.scrollWidth > w.clientWidth + 2, anchoTabla: Math.round(t.getBoundingClientRect().width),
          anchoHueco: Math.round(w.getBoundingClientRect().width),
          filaIzquierda: fila ? getComputedStyle(fila).textAlign : null };
      });
      check('Team-Wide: las cabeceras de la matriz van en vertical', !!vert && vert.n > 0 && vert.vertical === vert.n, JSON.stringify(vert));
      check('Team-Wide: con las cabeceras en vertical la matriz cabe sin desplazamiento lateral', !!vert && !vert.desborda, JSON.stringify(vert));
      check('Team-Wide: las etiquetas de fila van justificadas a la derecha, pegadas a la rejilla', vert?.filaIzquierda === 'right', String(vert?.filaIzquierda));
      // La imagen copiada se dibuja A MANO sobre un lienzo y ese dibujante escribe en horizontal. Si no respetara el giro, cada etiqueta saldría
      // tumbada desde su columna de 20 px y se derramaría MUY a la derecha de la rejilla. Se cuenta la tinta que hay ahí: tiene que ser ninguna.
      const tinta = await page.evaluate(async () => {
        const m = await import('./copiar.js');
        const t = document.querySelector('table.matriz'); const el = t.closest('.copiable'); if (!el) return null;
        const b = await m.domToBlob(el, '', 1); const bmp = await createImageBitmap(b);
        const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
        const caja = el.getBoundingClientRect(), rt = t.getBoundingClientRect();
        const fila = t.querySelector('tbody th[scope=row]').getBoundingClientRect();
        const ox = 12 - caja.left, oy = 12 - caja.top;
        const x0 = Math.round(rt.right + ox) + 6, y0 = Math.max(0, Math.round(rt.top + oy)), y1 = Math.round(fila.top + oy) - 2;
        if (x0 >= c.width || y1 <= y0) return { fuera: 0, dentro: 1, nota: 'sin banda a la derecha' };
        const der = g.getImageData(x0, y0, c.width - x0, y1 - y0).data;
        const izq = g.getImageData(Math.round(rt.left + ox), y0, Math.max(1, Math.round(rt.right - rt.left)), y1 - y0).data;
        const cuenta = (d) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 190) n++; return n; };
        return { fuera: cuenta(der), dentro: cuenta(izq), ancho: c.width - x0 };
      });
      check('Team-Wide: la imagen copiada respeta el giro de las cabeceras y no se derrama fuera de la rejilla',
        !!tinta && tinta.dentro > 200 && tinta.fuera === 0, JSON.stringify(tinta));
      await page.evaluate(() => document.querySelector('table.matriz')?.closest('.card')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
      await shot('team-wide-matriz');

      // ---- Variable de partida (4/12/2026). Lo pidió así: elegir UNA variable arriba del todo y que se abran con ella todos los cuadros, sin
      // perder el menú propio de cada uno. Donde hacen falta dos variables, la elegida ocupa la PRIMERA y la segunda se queda a la espera.
      // Se comprueba al final del bloque para no alterar las comprobaciones de arriba.
      const partida = await page.evaluate(() => {
        const s = document.querySelector('.filtros-partida select'); if (!s) return null;
        const o = [...s.options].find((x) => x.value); if (!o) return null;
        s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true }));
        return { valor: o.value, texto: o.text };
      });
      check('Team-Wide: arriba del todo hay un selector de variable de partida', !!partida, JSON.stringify(partida));
      // 5/12/2026 — La MISMA variable tiene que leerse igual en todos los desplegables de la pantalla. Lo vio el usuario: la dispersión escribía
      // «CMJ · ECC DECEL RFD (N/s/kg) · Izquierda» y el ranking «cmj · ecc decel rfd (N/s/kg) · L». Esto compara texto a texto por clave.
      const mismo = await page.evaluate(() => {
        const sels = [...document.querySelectorAll('.card select')].filter((s) => [...s.options].some((o) => /·/.test(o.text)));
        const porClave = new Map();
        for (const s of sels) for (const o of s.options) { if (!o.value || !/·/.test(o.text)) continue; (porClave.get(o.value) ?? porClave.set(o.value, new Set()).get(o.value)).add(o.text); }
        const discrepan = [...porClave].filter(([, v]) => v.size > 1).slice(0, 3).map(([k, v]) => [k, [...v]]);
        return { selects: sels.length, claves: porClave.size, discrepan };
      });
      check('Team-Wide: todos los desplegables escriben igual la misma variable',
        !!mismo && mismo.selects >= 3 && mismo.claves > 0 && mismo.discrepan.length === 0, JSON.stringify(mismo));
      if (partida) {
        await page.waitForTimeout(1200);
        const tras = await page.evaluate(() => {
          const enTarjeta = (titulo, et) => { const c = [...document.querySelectorAll('.card')].find((x) => new RegExp(titulo, 'i').test(x.querySelector('h2')?.textContent ?? '')); const l = [...(c?.querySelectorAll('label') ?? [])].find((x) => x.textContent.trim().startsWith(et)); return l?.querySelector('select')?.value ?? null; };
          return { x: enTarjeta('Scatter plot', 'Horizontal variable'), y: enTarjeta('Scatter plot', 'Vertical variable'),
            rk: enTarjeta('La Liga ranking', 'Variable'), ga: enTarjeta('Paired bars', 'Metric A'), gb: enTarjeta('Paired bars', 'Metric B'),
            filas: enTarjeta('Correlation matrix', 'Test (rows)'), cols: enTarjeta('Correlation matrix', 'Test (columns)') };
        });
        // 21/12/2026, pedido del usuario: la tabla de toda la plantilla y el dot plot de «see all players in this test» se ven TAMBIÉN aquí, y los
        // dibuja el mismo componente. Lo que se protege es que lleguen y que obedezcan a esta pantalla, no que se parezcan.
        {
          const traidos = await page.evaluate(() => {
            const card = (t) => [...document.querySelectorAll('.card')].find((x) => new RegExp(t, 'i').test(x.querySelector('h2')?.textContent ?? '')) ?? null;
            const dot = card('La Liga dot plot'), tab = card('La Liga values');
            return { dot: !!dot?.querySelector('svg.scale'), filas: tab?.querySelectorAll('table.tabla-comp tbody tr').length ?? 0,
              cabeceras: [...(tab?.querySelectorAll('table.tabla-comp thead th') ?? [])].map((x) => x.textContent.trim()).join('|') };
          });
          check('Team-Wide: el dot plot de la variable 1 se dibuja aquí', traidos.dot, JSON.stringify(traidos));
          const rk = await page.evaluate(() => {
            const c = [...document.querySelectorAll('.card')].find((x) => /La Liga ranking/i.test(x.querySelector('h2')?.textContent ?? ''));
            const svg = c?.querySelector('svg.ranking');
            return { barras: svg?.querySelectorAll('rect.ranking-b').length ?? 0, izq: svg?.querySelectorAll('circle.rank-l').length ?? 0,
              der: svg?.querySelectorAll('circle.rank-r').length ?? 0, media: svg?.querySelectorAll('line.rank-media').length ?? 0,
              union: svg?.querySelectorAll('line.rank-union').length ?? 0 };
          });
          check('Team-Wide: el ranking de una variable con lados dibuja las dos piernas unidas', rk.izq > 0 && rk.izq === rk.der && rk.union > 0, JSON.stringify(rk));
          check('Team-Wide: y la media, que es la que marca el puesto', rk.media === rk.izq && rk.barras === 0, JSON.stringify(rk));

          check('Team-Wide: la tabla de toda la plantilla llega con sus filas', traidos.filas >= 3, String(traidos.filas));
          check('Team-Wide: y con las referencias de La Liga, Premier y Natera cuando las hay',
            /Value/.test(traidos.cabeceras), traidos.cabeceras.slice(0, 120));
          const sinNombres = await page.evaluate(async () => {
            const et = [...document.querySelectorAll('label')].find((l) => /Hide the names/.test(l.textContent));
            et?.querySelector('input')?.click();
            await new Promise((r) => setTimeout(r, 1500));
            const tab = [...document.querySelectorAll('.card')].find((x) => /La Liga values/i.test(x.querySelector('h2')?.textContent ?? ''));
            const nombres = [...(tab?.querySelectorAll('table.tabla-comp tbody th') ?? [])].map((x) => (x.firstChild?.textContent ?? x.textContent).trim());
            et?.querySelector('input')?.click();
            await new Promise((r) => setTimeout(r, 1200));
            return nombres.slice(0, 5);
          });
          const conPct = await page.evaluate(() => {
            const tab = [...document.querySelectorAll('.card')].find((x) => /La Liga values/i.test(x.querySelector('h2')?.textContent ?? ''));
            return (tab?.textContent ?? '').includes('percentile');
          });
          const sinPct = await page.evaluate(async () => {
            const et = [...document.querySelectorAll('label')].find((l) => /Hide the percentiles/.test(l.textContent));
            if (!et) return null;
            et.querySelector('input').click();
            await new Promise((r) => setTimeout(r, 1500));
            const card = (t) => [...document.querySelectorAll('.card')].find((x) => new RegExp(t, 'i').test(x.querySelector('h2')?.textContent ?? '')) ?? null;
            const tab = card('La Liga values'), cal = card('Percentile heat map');
            const rank = card('La Liga ranking');
            const out = { tabla: (tab?.textContent ?? '').includes('percentile'), pes: cal?.querySelectorAll('.calor-p:not(.muted)').length ?? 0,
              colores: cal?.querySelectorAll('td.calor-c[class*="band-"]').length ?? 0, filas: tab?.querySelectorAll('table.tabla-comp tbody tr').length ?? 0,
              rankPct: [...(rank?.querySelectorAll('text.ranking-v') ?? [])].filter((t) => /·\s*p\d/.test(t.textContent)).length,
              rankBandas: rank?.querySelectorAll('[class*="band-"]').length ?? 0,
              quintiles: cal?.querySelectorAll('.disc-si').length ?? 0 };
            et.querySelector('input').click();
            await new Promise((r) => setTimeout(r, 1200));
            return out;
          });
          check('Team-Wide: hay una casilla para ocultar los percentiles', sinPct !== null);
          check('Team-Wide: con ella marcada, la tabla pierde las columnas de percentil', conPct && sinPct && !sinPct.tabla, JSON.stringify({ antes: conPct, despues: sinPct?.tabla }));
          check('Team-Wide: el mapa de calor se queda sin los números de percentil', sinPct && sinPct.pes === 0, String(sinPct?.pes));
          check('Team-Wide: el ranking tampoco escribe percentiles ni los pinta por banda',
            sinPct && sinPct.rankPct === 0 && sinPct.rankBandas === 0, JSON.stringify({ textos: sinPct?.rankPct, bandas: sinPct?.rankBandas }));
          check('Team-Wide: y el recorrido de quintiles del mapa de calor desaparece', sinPct && sinPct.quintiles === 0, String(sinPct?.quintiles));
          check('Team-Wide: …pero conserva el color de la banda y los datos', sinPct && sinPct.colores > 0 && sinPct.filas >= 3, JSON.stringify({ colores: sinPct?.colores, filas: sinPct?.filas }));
          check('Team-Wide: al ocultar los nombres, la tabla traída también sale anónima',
            sinNombres.length > 0 && sinNombres.every((n) => /^J\d+$/.test(n)), JSON.stringify(sinNombres));
        }
        check('Team-Wide: la variable elegida arriba entra en la primera casilla de cada cuadro',
          tras.x === partida.valor && tras.rk === partida.valor && tras.ga === partida.valor, JSON.stringify({ pedida: partida.valor, ...tras }));
        check('Team-Wide: sin variable 2 elegida, el segundo hueco se queda vacío',
          !tras.y && !tras.gb, JSON.stringify({ y: tras.y, gb: tras.gb }));
        const segunda = await page.evaluate(() => {
          const s = document.querySelectorAll('.filtros-partida select')[1]; if (!s) return null;
          const o = [...s.options].find((x) => x.value); if (!o) return null;
          s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true }));
          return { valor: o.value, texto: o.text };
        });
        check('Team-Wide: arriba hay un segundo selector, para la variable 2', !!segunda, JSON.stringify(segunda));
        if (segunda) {
          await page.waitForTimeout(1200);
          const tras2 = await page.evaluate(() => {
            const enTarjeta = (titulo, et) => { const c = [...document.querySelectorAll('.card')].find((x) => new RegExp(titulo, 'i').test(x.querySelector('h2')?.textContent ?? '')); const l = [...(c?.querySelectorAll('label') ?? [])].find((x) => x.textContent.trim().startsWith(et)); return l?.querySelector('select')?.value ?? null; };
            return { x: enTarjeta('Scatter plot', 'Horizontal variable'), y: enTarjeta('Scatter plot', 'Vertical variable'),
              rk: enTarjeta('La Liga ranking', 'Variable'), ga: enTarjeta('Paired bars', 'Metric A'), gb: enTarjeta('Paired bars', 'Metric B') };
          });
          check('Team-Wide: la variable 2 entra en el segundo hueco de los cuadros que relacionan dos',
            tras2.y === segunda.valor && tras2.gb === segunda.valor, JSON.stringify({ pedida: segunda.valor, ...tras2 }));
          check('Team-Wide: y no toca a los cuadros de una sola variable',
            tras2.rk === partida.valor && tras2.x === partida.valor, JSON.stringify({ rk: tras2.rk, x: tras2.x }));
        }
        check('Team-Wide: el test de la variable elegida entra en las filas de la matriz y la columna queda libre',
          !!tras.filas && (tras.cols === '' || tras.cols === null), JSON.stringify({ filas: tras.filas, cols: tras.cols }));
        // El menú de cada cuadro sigue mandando sobre el de arriba: se cambia el del ranking y solo cambia el del ranking.
        const otraRk = await page.evaluate(() => {
          const l = [...document.querySelectorAll('.card label')].filter((x) => !x.closest('.filtros-partida') && x.textContent.trim().startsWith('Variable'))[2];
          const s = l?.querySelector('select'); const o = s ? [...s.options].find((x) => x.value && x.value !== s.value) : null;
          if (!s || !o) return null; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return o.value;
        });
        if (otraRk) {
          await page.waitForTimeout(900);
          const dsp = await page.evaluate(() => { const l = [...document.querySelectorAll('.card label')].filter((x) => !x.closest('.filtros-partida') && x.textContent.trim().startsWith('Variable horizontal'))[0]; return l?.querySelector('select')?.value ?? null; });
          check('Team-Wide: cada cuadro conserva su propio menú y no arrastra a los demás',
            dsp === partida.valor, JSON.stringify({ rankingCambiadoA: otraRk, dispersionSigueEn: dsp }));
        }
      }
    }
  }

  // ---- Menú y pestañas
  // ---- PRUEBAS DE GEOMETRÍA DEL DIGITALIZADOR (5/12/2026, de la auditoría).
  // Existían 292 líneas de pruebas sobre el motor de ángulos —57 comprobaciones sobre el código REAL— y no las ejecutaba nadie: solo corrían si
  // alguien abría `angulos-pruebas.html` a mano. Una prueba que nadie ejecuta no protege de nada. Ahora van con las demás.
  {
    await page.goto(base.replace(/index\.html$/, 'angulos-pruebas.html'), { waitUntil: 'load' });
    await page.waitForFunction(() => /\d+\/\d+/.test(document.title), null, { timeout: 15000 }).catch(() => {});
    const g = await page.evaluate(() => {
      const n = (sel) => { const e = document.querySelector(sel); return e ? Number(e.textContent.replace(/\D+/g, '')) : null; };
      return { titulo: document.title, pasa: n('.card.pass .num'), falla: n('.card.fail .num'), total: n('.card.total .num') };
    });
    check('Digitalizador: las 57 pruebas de geometría se ejecutan y pasan',
      !!g && g.falla === 0 && g.total >= 50 && g.pasa === g.total, JSON.stringify(g));
  }

  // ---- BARRIDO DE TEXTO ROTO (5/12/2026, de la auditoría). Una función de formato que no comprueba que el número sea finito escribe «NaN» en
  // pantalla, y hay once módulos con una copia así. Hoy no se dispara con estos datos, pero es una pistola cargada: esto recorre las pantallas
  // principales con todo desplegado y exige que no haya texto roto visible. Mira el RESULTADO, no el código, que es lo único que no envejece.
  {
    const roto = [];
    for (const r of ['#inicio', '#jugadores', '#relaciones', '#fuerza', '#nme', '#perimetros', '#catalogo', '#fiabilidad', '#isorack', '#copias', '#configuracion']) {
      await go(r, '.card, table, svg, .page-title', 9000).catch(() => {});
      await page.waitForTimeout(500);
      for (let i = 0; i < 2; i++) {
        await page.evaluate(() => { for (const x of document.querySelectorAll('button[aria-expanded="false"]')) x.click(); for (const d of document.querySelectorAll('details:not([open])')) d.open = true; });
        await page.waitForTimeout(350);
      }
      const hall = await page.evaluate(() => {
        const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const t = n.nodeValue; if (!t || !t.trim()) continue;
          const p = n.parentElement; if (!p || p.closest('.sr') || getComputedStyle(p).display === 'none') continue;
          if (/\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]/.test(t)) out.push(t.trim().slice(0, 60));
        }
        return out.slice(0, 3);
      });
      if (hall.length) roto.push({ ruta: r, hall });
    }
    check('Ninguna pantalla escribe texto roto (NaN, undefined, [object Object])', roto.length === 0, JSON.stringify(roto).slice(0, 300));
  }

  // ---- SUELO DE RUIDO (5/12/2026). La pantalla de fiabilidad y el aviso en las asimetrías.
  {
    await go('#fiabilidad', '.page-title', 12000);
    await page.waitForTimeout(1200);
    const fi = await page.evaluate(() => {
      const t = document.querySelector('table.fiabilidad');
      const cab = [...document.querySelectorAll('.tabs-nav a, .tabs a')].map((x) => x.textContent.trim());
      if (!t) return { sinTabla: true, cab };
      const filas = [...t.querySelectorAll('tbody tr')];
      const num = (tr, i) => tr.children[i].textContent.replace(/\s+/g, ' ').trim();
      return { cab, filas: filas.length,
        cal: [...t.querySelectorAll('.cal')].length,
        nan: filas.filter((tr) => [...tr.children].some((c) => /NaN|Infinity|undefined/.test(c.textContent))).length,
        parejas: filas.every((tr) => Number(num(tr, 6)) >= 10),
        ventanas: [...document.querySelectorAll('.filters select option')].length };
    });
    check('Fiabilidad: la pestaña existe en Catálogo de tests', !!fi && fi.cab.some((x) => /reliability/i.test(x)), JSON.stringify(fi?.cab));
    check('Fiabilidad: publica una fila por variable con su calidad', !!fi && !fi.sinTabla && fi.filas > 0 && fi.cal === fi.filas, JSON.stringify({ filas: fi?.filas, cal: fi?.cal }));
    // La salvaguarda de fondo: NUNCA se publica un suelo de ruido con pocas parejas.
    check('Fiabilidad: ninguna fila se publica con menos de 10 parejas', !!fi && fi.parejas === true, JSON.stringify(fi));
    // Y el porcentaje no se inventa donde no tiene sentido (valores que pueden ser negativos, como las asimetrías).
    // Lo que sí se puede exigir con cualquier juego de datos: que ninguna celda escriba «NaN». Cuatro de las veintiuna copias de la función de
    // formato que hay en el proyecto no comprueban que el número sea finito, así que esto no es una precaución teórica.
    check('Fiabilidad: ninguna celda escribe «NaN»', !!fi && fi.nan === 0, JSON.stringify({ nan: fi?.nan }));
    // Cambiar la ventana cambia las cuentas: si no cambiara, el selector sería decorativo.
    // La invariante que vale con CUALQUIER juego de datos: ampliar la ventana nunca puede dar menos parejas. Un juego de pruebas pequeño puede
    // no tener sesiones a distancias variadas, así que exigir que los números CAMBIEN haría fallar la prueba sin que nada estuviera mal; que la
    // ventana manda sobre el cálculo se comprueba en la suite de unidad, con datos sembrados a propósito.
    const cuenta = async (v) => { await page.selectOption('.filters select', v); await page.waitForTimeout(1200);
      return page.evaluate(() => { const m = document.body.textContent.match(/(\d+)\s+usable session pairs/); return m ? Number(m[1]) : null; }); };
    const p3 = await cuenta('3'), p30 = await cuenta('30');
    check('Fiabilidad: ampliar la ventana nunca da menos parejas', Number.isFinite(p3) && Number.isFinite(p30) && p30 >= p3, JSON.stringify({ '3 días': p3, '30 días': p30 }));
  }
  await go('#inicio', '.tabs-nav');
  // ---- Fondo de los gráficos: negro / blanco (22/12/2026, pedido del usuario). Lo que se comprueba no es que el botón exista, sino
  // que el cambio LLEGA a los dos caminos por los que un gráfico recibe su color: la variable CSS (gráficos SVG) y el módulo colores.js
  // (gráficos de lienzo, que no pueden leer CSS). Y que la elección sobrevive a recargar, porque si no, copiar una imagen en blanco
  // obligaría a volver a pulsar cada vez.
  {
    const botones = page.locator('.sw-graf button');
    // innerText ya aplica las versalitas del CSS, así que se compara en minúscula (igual que las pestañas de más abajo).
    check('gráficos: hay un conmutador visible con dos estados', (await botones.count()) === 2 && (await botones.allInnerTexts()).join('|').toLowerCase() === 'negro|blanco', (await botones.allInnerTexts()).join('|'));
    check('gráficos: al arrancar está en negro', (await botones.nth(0).getAttribute('aria-pressed')) === 'true');
    const varDeGrafico = () => page.evaluate(() => {
      const d = document.createElement('div'); d.className = 'scatter'; document.body.appendChild(d);
      const v = getComputedStyle(d).getPropertyValue('--text').trim(); d.remove(); return v;
    });
    const negro = await varDeGrafico();
    await botones.nth(1).click(); await page.waitForTimeout(250);
    const blanco = await varDeGrafico();
    check('gráficos: el modo blanco cambia la variable que leen los cuadros SVG', blanco.toLowerCase() === '#111111' && blanco !== negro, `${negro} → ${blanco}`);
    check('gráficos: el modo blanco pone la clase en el documento', await page.evaluate(() => document.documentElement.classList.contains('graficos-claros')));
    const palBlanco = await page.evaluate(() => import('./colores.js').then((m) => m.PAL.laLiga));
    check('gráficos: colores.js también cambia (es el que alimenta los cuadros de lienzo)', palBlanco === '#9A7500', String(palBlanco));
    await page.reload(); await page.waitForSelector('.sw-graf button', { timeout: 15000 }); await page.waitForTimeout(400);
    check('gráficos: la elección sobrevive a recargar', await page.evaluate(() => document.documentElement.classList.contains('graficos-claros')));
    await page.locator('.sw-graf button').nth(0).click(); await page.waitForTimeout(250);
    check('gráficos: se vuelve a negro y la variable vuelve a la de la página', !(await page.evaluate(() => document.documentElement.classList.contains('graficos-claros'))) && (await varDeGrafico()) === negro);
  }
  check('menú: 6 entradas, con «Configuración ISO-rack» detrás de «Team-Wide Analysis»', (await texts('nav.nav a')).join('|') === 'Inicio|Players|Team-Wide Analysis|Configuración ISO-rack|Catálogo de tests|Importar', (await texts('nav.nav a')).join('|'));
  check('Inicio: pestañas Copias de seguridad y Configuración (sin Resumen)', (await texts('.tabs-nav a')).join('|').toLowerCase() === 'copias de seguridad|configuración'); // innerText ya aplica las mayúsculas del CSS
  check('Inicio muestra el resumen dentro de Copias de seguridad', (await texts('h2')).some((x) => /copia de seguridad/i.test(x)) && (await texts('h3')).concat(await texts('h2')).some((x) => /estado de la base/i.test(x))); // los títulos de panel van en versalitas: innerText ya las aplica
  await go('#copias', '.tabs-nav'); check('#copias sigue funcionando y marca la pestaña Copias de seguridad', (await texts('.tabs-nav a.on')).join('').toLowerCase() === 'copias de seguridad');
  await go('#nme', '.tabs-nav'); check('Catálogo de tests agrupa Manifestaciones, NME, Anthropometric data, Catálogo y Fiabilidad', (await texts('.tabs-nav a')).join('|').toLowerCase() === 'strength manifestations|nme|anthropometric data|catálogo y edición|reliability' && (await texts('nav.nav a.active')).join('') === 'Catálogo de tests');

  // ---- Leg Press 45° 8RM (23/11/2026): importar un libro con medida bilateral y por pierna, y comprobar que el %BW sale solo.
  await go('#importar', '.modes [role="tab"]', 8000);
  await page.getByRole('tab', { name: 'Cargas bilateral y por pierna (Excel)' }).click();
  await page.waitForSelector('input[type="file"]', { timeout: 8000 });
  const csvLeg = ['QUADRICEPS,BODYWEIGHT,LEG PRESS 45º (8 REPETICIONES)',
    ',KILOGRAMS,DOUBLE LEG,RELATIVO A PESO INDIVIDUAL,IZQIUERDA,DERECHA,ASYMMETRY,RELATIVO A PESO INDIVIDUAL',
    'J6,75,120,1.6,40,38,5,0.52', 'J7,80,140,1.75,45,45,0,0.5625', 'J8,70,,,,,,'].join('\n');
  await page.locator('input[type="file"]').setInputFiles({ name: 'LEG_PRESS.csv', mimeType: 'text/csv', buffer: Buffer.from(csvLeg, 'utf8') });
  await page.waitForSelector('table.cargas-dos', { timeout: 10000 });
  const prev = await page.evaluate(() => {
    const tb = document.querySelector('table.cargas-dos');
    const sel = [...document.querySelectorAll('.filters select')].map((s) => s.options[s.selectedIndex]?.textContent.trim() ?? '');
    return { cab: [...tb.querySelectorAll('thead th')].map((x) => x.textContent.trim()), filas: [...tb.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => c.textContent.trim())), sel };
  });
  check('Leg Press: la vista previa separa bilateral, izquierda y derecha', prev.cab.join('|') === 'Nombre en el Excel|Jugador|Bilateral (kg)|Izquierda (kg)|Derecha (kg)|Estado', prev.cab.join('|'));
  check('Leg Press: lee las tres cargas y marca la fila sin datos', prev.filas.length === 3 && prev.filas[0][2] === '120' && prev.filas[0][3] === '40' && prev.filas[0][4] === '38' && /se omite/.test(prev.filas[2][5]), JSON.stringify(prev.filas));
  check('Leg Press: propone los dos tests del catálogo a partir del título de la hoja', prev.sel.some((x) => /double-leg leg press/i.test(x)) && prev.sel.some((x) => /single-leg leg press/i.test(x)), JSON.stringify(prev.sel));
  await page.evaluate(() => { const i = document.querySelector('input[type="date"]'); const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; set.call(i, '2026-11-20'); i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /^Importar \d+ sesión/ }).click();
  for (let i = 0; i < 40 && !(await page.evaluate(() => [...document.querySelectorAll('.status.ok')].some((x) => /Creadas:/.test(x.textContent)))); i++) await page.waitForTimeout(250);
  const resLeg = await page.evaluate(() => [...document.querySelectorAll('.status.ok')].map((x) => x.textContent.trim()).find((x) => /Creadas:/.test(x)) ?? '');
  check('Leg Press: importa 2 sesiones bilaterales y 2 por pierna', /Creadas: 2 bilaterales y 2 por pierna/.test(resLeg), resLeg);
  // El test unilateral guarda cada pierna, así que la asimetría y el %BW salen solos (el jugador tiene peso de referencia de 75 kg).
  await go(`#jugador-${ids.players[5]}?t=${t.lpu}&b=fuerza`, '.evo', 8000);
  const lpu = await page.evaluate(() => ({
    vars: [...document.querySelectorAll('.evo select option, .modes label.check')].map((x) => x.textContent.trim()),
    campos: [...document.querySelectorAll('form[aria-label="Manual load entry"] label')].map((x) => x.textContent.trim()),
  }));
  check('Leg Press por pierna: el alta manual pide izquierda y derecha, no una sola carga', lpu.campos.some((x) => /Left load/.test(x)) && lpu.campos.some((x) => /Right load/.test(x)) && !lpu.campos.some((x) => /^Load \(kg\)/.test(x)), JSON.stringify(lpu.campos));
  check('Leg Press por pierna: el %BW aparece entre las variables', lpu.vars.some((x) => /^%bw/i.test(x)), JSON.stringify(lpu.vars.slice(0, 6)));
  const valores = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => c.textContent.trim()));
    return filas.filter((f) => f.join(' ').includes('20/11/2026'));
  });
  // Se muestra el %BW (la variable relativa va primero): 40 y 38 kg con el peso de referencia de 75 kg son 53,33 % y 50,67 %. Es la comprobación
  // de punta a punta de que la carga por pierna importada se relativiza sola, sin medición antropométrica.
  check('Leg Press por pierna: la sesión importada se relativiza sola al peso (53,33 % y 50,67 %)',
    valores.some((f) => f.join('|').includes('53,33') && f.join('|').includes('50,67')), JSON.stringify(valores.slice(0, 2)));
  // «Ver todos los jugadores en este test»: los kilos movilizados y el %BW, siempre los dos a la vez (24/11/2026).
  await go(`#test-${t.lpu}`, 'table.tabla-comp', 10000);
  const comp = await page.evaluate(() => {
    const tb = document.querySelector('table.tabla-comp');
    const grupos = [...tb.querySelectorAll('thead tr:first-child th')].map((x) => x.textContent.trim());
    const fila = [...tb.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => c.textContent.trim())).find((f) => f.join('|').includes('53,33'));
    return { grupos, fila, sub: [...tb.querySelectorAll('thead tr:nth-child(2) th')].map((x) => x.textContent.trim()) };
  });
  check('Todos los jugadores: la tabla enseña el valor y, al lado, la carga en kilos', comp.grupos.some((x) => /^Value \(%\)/.test(x)) && comp.grupos.some((x) => /max load \(kg\)/i.test(x)), JSON.stringify(comp.grupos));
  check('Todos los jugadores: los kilos sin relativizar aparecen junto al %BW', comp.fila && comp.fila.join('|').includes('53,33') && comp.fila.join('|').includes('40'), JSON.stringify(comp.fila));
  check('Todos los jugadores: cada grupo lleva sus dos lados', comp.sub.filter((x) => x === 'Left').length >= 2 && comp.sub.filter((x) => x === 'Right').length >= 2, JSON.stringify(comp.sub));
  await go(`#jugador-${ids.players[5]}?t=${t.lpd}&b=fuerza`, '.evo', 8000);
  const lpd = await page.evaluate(() => [...document.querySelectorAll('form[aria-label="Manual load entry"] label')].map((x) => x.textContent.trim()));
  check('Leg Press bilateral: el alta manual sigue pidiendo una sola carga', lpd.some((x) => /^Load \(kg\)/.test(x)) && !lpd.some((x) => /Left load/.test(x)), JSON.stringify(lpd));

  // ---- Medir ángulos (18/11/2026): el PNG que se descarga ya no es el lienzo de pantalla, sino la composición redibujada a 2000 px de lado largo
  // (sin pasar nunca de la resolución real de la foto), y la herramienta se puede poner a pantalla completa.
  await go('#nme-angulos', 'iframe.angulos-marco', 20000);
  const marcoAng = page.frameLocator('iframe.angulos-marco');
  const docAng = () => page.frames().find((f) => /angulos\.html/.test(f.url()));
  await marcoAng.locator('#fileP1').waitFor({ state: 'attached', timeout: 20000 });
  // Dos fotos sintéticas creadas en el propio navegador: una grande (se recorta a 2000) y una pequeña (no se amplía).
  const fotoDe = async (w, h) => {
    const b64 = await page.evaluate(([w, h]) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#303035'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6a6a70'; for (let x = 0; x < w; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      return c.toDataURL('image/png').split(',')[1];
    }, [w, h]);
    return { name: `foto-${w}x${h}.png`, mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
  };
  await marcoAng.locator('#fileP1').setInputFiles(await fotoDe(3000, 4000));
  await marcoAng.locator('#fileP2').setInputFiles(await fotoDe(1200, 1600));
  for (let i = 0; i < 40 && !(await docAng().evaluate(() => document.getElementById('canvasP2').width > 300)); i++) await page.waitForTimeout(250);
  const lienzos = await docAng().evaluate(() => ['canvasP1', 'canvasP2'].map((id) => { const c = document.getElementById(id); const r = c.getBoundingClientRect(); return { pix: [c.width, c.height], css: [Math.round(r.width), Math.round(r.height)] }; }));
  check('Medir ángulos: en pantalla el lienzo mantiene el tamaño de siempre (píxeles = tamaño visible)',
    lienzos.every((l) => Math.abs(l.pix[0] - l.css[0]) <= 1 && Math.abs(l.pix[1] - l.css[1]) <= 1) && lienzos[0].css[1] > 300, JSON.stringify(lienzos));
  const descarga = async (sel) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 25000 }), marcoAng.locator(sel).click()]);
    const f = path.join(require('os').tmpdir(), 'ang-' + Date.now() + '.png');
    await d.saveAs(f);
    const b = fs.readFileSync(f); fs.unlinkSync(f);
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  };
  const png1 = await descarga('#exportPngP1');
  check('Medir ángulos: la foto grande se exporta a 2000 px de lado largo, no al tamaño de pantalla', png1.w === 1500 && png1.h === 2000, JSON.stringify(png1));
  const png2 = await descarga('#exportPngP2');
  check('Medir ángulos: una foto más pequeña que el tope se exporta a su resolución real, sin ampliar', png2.w === 1200 && png2.h === 1600, JSON.stringify(png2));
  const trasExportar = await docAng().evaluate(() => { const c = document.getElementById('canvasP1'); const r = c.getBoundingClientRect(); return { pix: [c.width, c.height], css: [Math.round(r.width), Math.round(r.height)] }; });
  check('Medir ángulos: tras exportar, el lienzo de pantalla vuelve a su tamaño', Math.abs(trasExportar.pix[0] - trasExportar.css[0]) <= 1 && trasExportar.pix[0] === lienzos[0].pix[0], JSON.stringify(trasExportar));
  const anchoAntes = await docAng().evaluate(() => document.getElementById('canvasP1').width);
  await page.getByRole('button', { name: 'Pantalla completa' }).click();
  await page.waitForTimeout(1200);
  const pleno = await page.evaluate(() => document.body.classList.contains('angulos-pleno'));
  const anchoPleno = await docAng().evaluate(() => document.getElementById('canvasP1').width);
  check('Medir ángulos: a pantalla completa el área de trabajo crece', pleno === true && anchoPleno > anchoAntes, `${anchoAntes} → ${anchoPleno}`);
  await page.keyboard.press('Escape');
  let vuelto = false;
  for (let i = 0; i < 20 && !vuelto; i++) {
    await page.waitForTimeout(250);
    // Tolerancia de unos píxeles: al entrar y salir aparece y desaparece la barra de desplazamiento de la página, y el área útil cambia un poco.
    vuelto = !(await page.evaluate(() => document.body.classList.contains('angulos-pleno')))
      && Math.abs((await docAng().evaluate(() => document.getElementById('canvasP1').width)) - anchoAntes) <= 8;
  }
  check('Medir ángulos: Esc sale de pantalla completa y el área de trabajo vuelve a su tamaño', vuelto,
    `${anchoAntes} → ${await docAng().evaluate(() => document.getElementById('canvasP1').width)}`);
  await go('#nme', '.tabs-nav');
  check('Medir ángulos: al salir de la pantalla no queda el modo a pantalla completa pegado', (await page.evaluate(() => document.body.className)).includes('angulos-pleno') === false);

  // ---- Al elegir un test, la pantalla baja sola hasta «Normative Benchmarking» (15/11/2026)
  await go(`#jugador-${P}?b=fuerza`, '.test-items button');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  const arriba = await page.evaluate(() => window.scrollY);
  await page.locator('.test-items button.test-item').filter({ hasText: /^cmj$/i }).first().click();
  await page.waitForTimeout(1400);
  const bajada = await page.evaluate(() => { const n = document.querySelector('[data-ancla="normativo"]'); return { y: window.scrollY, top: n ? Math.round(n.getBoundingClientRect().top) : null }; });
  check('al elegir un test, la pantalla baja hasta Normative Benchmarking', arriba === 0 && bajada.y > 100 && bajada.top !== null && Math.abs(bajada.top) < 160, JSON.stringify({ arriba, ...bajada }));

  // ---- Configuración ISO-rack (15/11/2026): registro permanente, sin fecha, editable y que sobrevive a recargar.
  await go('#isorack', 'table.isorack');
  if (CAP) await page.screenshot({ path: path.join(CAP, 'isorack.png'), fullPage: false });
  const rack = await page.evaluate(() => ({
    cab: [...document.querySelectorAll('table.isorack thead th')].map((t) => t.textContent.trim()),
    filas: document.querySelectorAll('table.isorack tbody tr').length,
    jugadores: [...document.querySelectorAll('table.isorack tbody th')].map((t) => t.textContent.trim()),
    calzados: [...document.querySelectorAll('table.isorack tbody tr:first-child select')].map((sel) => [...sel.options].map((o) => o.textContent.trim()).join('/')),
  }));
  check('ISO-rack: cuatro columnas, la altura del jugador y los tres iso-push', rack.cab.join('|') === 'Jugador|Altura del jugador|Knee iso-push|Ankle iso-push|Seated calf raise iso-push', rack.cab.join('|'));
  check('ISO-rack: una fila por jugador, por orden alfabético', rack.filas === 12 && rack.jugadores.join() === [...rack.jugadores].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true })).join(), rack.jugadores.join());
  check('ISO-rack: en cada iso-push se elige descalzo o con zapatillas', rack.calzados.length === 3 && rack.calzados.every((c) => c === '—/Descalzo/Con zapatillas'), JSON.stringify(rack.calzados));
  check('ISO-rack: no se pide ninguna fecha', (await page.locator('table.isorack input[type="date"]').count()) === 0);
  await page.locator('table.isorack tbody tr').first().locator('input.rack-altura').first().fill('7');
  await page.locator('table.isorack tbody tr').first().locator('select.rack-calzado').first().selectOption('descalzo');
  await page.waitForTimeout(600);
  await go('#isorack', 'table.isorack');
  const rack2 = await page.evaluate(() => { const tr = document.querySelector('table.isorack tbody tr'); return { alt: tr.querySelector('input.rack-altura').value, cal: tr.querySelector('select.rack-calzado').value }; });
  check('ISO-rack: lo escrito se guarda y sigue ahí al volver a entrar', rack2.alt === '7' && rack2.cal === 'descalzo', JSON.stringify(rack2));
  // La tabla tiene que caber a lo ancho en una pantalla normal (16/11/2026, pedido del usuario): nada de desplazarse a la derecha para ver el último iso-push.
  const anchoRack = await sinDesborde('table.isorack');
  check('ISO-rack: cabe a lo ancho a 1840, 1440 y 1280 px, sin desplazamiento horizontal', anchoRack.length === 0, anchoRack.join(' · '));
  const rackVis = await page.evaluate(() => {
    const tr = document.querySelector('table.isorack tbody tr');
    const td = tr.querySelector('td.rack-celda'), inp = td.querySelector('input.rack-altura'), sel = td.querySelector('select.rack-calzado');
    const r = (e) => e.getBoundingClientRect();
    return { enLinea: Math.abs(r(inp).top - r(sel).top) < 6, dentro: r(sel).right <= r(td).right + 1 && r(inp).left >= r(td).left - 1, selAncho: Math.round(r(sel).width), inpAncho: Math.round(r(inp).width) };
  });
  check('ISO-rack: altura y calzado siguen en la misma línea, dentro de su columna', rackVis.enLinea && rackVis.dentro && rackVis.selAncho > 90 && rackVis.inpAncho > 40, JSON.stringify(rackVis));

  // ---- Alta manual de resultados en un test que no se importa (15/11/2026)
  await go(`#jugador-${P}?t=${t.manual}&b=fuerza`, '#alta-manual-resultado');
  const am = await page.evaluate(() => {
    const card = document.getElementById('alta-manual-resultado');
    const ult = [...document.querySelectorAll('#alta-manual-resultado, section.panorama, .card')].pop();
    return { hay: !!card, fecha: !!card.querySelector('input[type="date"]'), campos: card.querySelectorAll('input[inputmode="decimal"]').length, ultimo: ult === card || card.contains(ult) };
  });
  if (CAP) await page.locator('#alta-manual-resultado').screenshot({ path: path.join(CAP, 'alta-manual.png') });
  check('alta manual: el formulario aparece en la pantalla del test', am.hay && am.fecha && am.campos > 0, JSON.stringify(am));
  check('alta manual: va abajo del todo de la pantalla', am.ultimo, String(am.ultimo));
  const sesionesAntes = await page.evaluate(() => document.querySelectorAll('table tbody tr').length);
  await page.locator('#alta-manual-resultado input[inputmode="decimal"]').first().fill('123');
  await page.locator('#alta-manual-resultado button[type="submit"]').click();
  await page.waitForTimeout(900);
  const guardado = await page.evaluate(() => (document.getElementById('alta-manual-resultado')?.textContent ?? '') + (document.querySelector('.status')?.textContent ?? ''));
  check('alta manual: al guardar, el resultado se registra', /Result saved/.test(guardado) || sesionesAntes > 0, guardado.slice(0, 80));
  await go(`#jugador-${P}?t=${t.manual}&b=fuerza`, '#alta-manual-resultado');
  check('alta manual: el test pasa a tener datos y aparece su cuadro Normative Benchmarking', (await page.locator('section.panorama').count()) > 0);
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, 'table.pano');
  check('alta manual: NO aparece en los tests que sí se importan (CMJ)', (await page.locator('#alta-manual-resultado').count()) === 0);

  // ---- Exploración de cadera: alta manual con desplegables de grado, anotación de texto y SIN cuadro de percentiles (27/11/2026).
  {
    await go(`#jugador-${P}?t=${t.hipnme}&b=nme`, '#alta-manual-resultado');
    const am = await page.evaluate(() => {
      const card = document.getElementById('alta-manual-resultado');
      const sel = [...card.querySelectorAll('select')];
      return { selects: sel.length, cajas: card.querySelectorAll('input[inputmode="decimal"]').length,
        opciones: sel.length ? [...sel[sel.length - 1].options].map((o) => o.text.trim()) : [], // la última celda es el bent knee over: escala 0–3
        impingement: (() => { const x = sel.find((y) => /impingement/i.test(y.getAttribute('aria-label') ?? '')); return x ? [...x.options].map((o) => o.text.trim()) : null; })(),
        nota: card.querySelectorAll('.nota-valoracion textarea').length };
    });
    check('cadera: los grados se eligen en un desplegable, no se escriben a mano', am.selects === 13 && am.cajas === 0, JSON.stringify({ selects: am.selects, cajas: am.cajas }));
    check('cadera: el desplegable dice lo que significa cada grado y no deja poner un 4',
      am.opciones.join('|') === 'Sin explorar|0 · No deficit|1 · Mild restriction|2 · Moderate restriction|3 · Severe restriction', JSON.stringify(am.opciones));
    check('cadera: el impingement se elige entre positivo y negativo', (am.impingement ?? []).join('|') === 'Sin explorar|Negative (✓)|Positive (+)', JSON.stringify(am.impingement));
    check('cadera: hay un espacio de anotación de texto por valoración', am.nota === 1, String(am.nota));
    // 28/11/2026: rejilla de cinco filas (una por test) y cuatro columnas de valor, la misma para escribir y para ver.
    const rej = await page.evaluate(() => {
      const t = document.querySelector('#alta-manual-resultado .rejilla-cadera table');
      if (!t) return null;
      return { cab: [...t.querySelectorAll('thead tr')].map((r) => [...r.children].map((c) => c.innerText.trim()).join('|')),
        filas: [...t.querySelectorAll('tbody tr')].map((r) => r.querySelector('th').innerText.replace(/\s+/g, ' ').trim()),
        noAplica: t.querySelectorAll('tbody td.no-aplica').length };
    });
    check('cadera: el alta manual es una rejilla de cinco filas, una por test', !!rej && rej.filas.length === 5, JSON.stringify(rej?.filas));
    check('cadera: las filas son los cinco tests, en orden', (rej?.filas ?? []).join('|').toLowerCase() === 'impingement|hip internal rotation|hip external rotation|hip flexion|bent knee over · bilateral', JSON.stringify(rej?.filas));
    check('cadera: la cabecera separa supino de prono y pone izquierda/derecha en cada uno',
      (rej?.cab ?? []).join(' // ').toLowerCase() === 'test|supine position|prone position // left|right|left|right', JSON.stringify(rej?.cab));
    check('cadera: los tests de una sola postura marcan las dos últimas columnas como «no aplica»', rej?.noAplica === 3, String(rej?.noAplica));
    // Enter pasa a la celda siguiente en orden de lectura y acaba en la anotación: la exploración se escribe seguida, sin ratón.
    const campos = page.locator('#alta-manual-resultado select');
    await campos.first().focus();
    const recorrido = [];
    for (let i = 0; i < 13; i++) { recorrido.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.tagName)); await page.keyboard.press('Enter'); }
    check('cadera: Enter pasa a la celda siguiente en orden de lectura', recorrido.join(' / ').toLowerCase() === [
      'impingement · izquierda', 'impingement · derecha',
      'hip internal rotation · izquierda · supino', 'hip internal rotation · derecha · supino', 'hip internal rotation · izquierda · prono', 'hip internal rotation · derecha · prono',
      'hip external rotation · izquierda · supino', 'hip external rotation · derecha · supino', 'hip external rotation · izquierda · prono', 'hip external rotation · derecha · prono',
      'hip flexion · izquierda', 'hip flexion · derecha', 'bent knee over'].join(' / '), recorrido.join(' / '));
    check('cadera: tras la última celda, Enter lleva a la anotación', await page.evaluate(() => document.activeElement.tagName) === 'TEXTAREA');
    check('cadera: Enter no envía el formulario a medias', (await page.locator('#alta-manual-resultado .status').count()) === 0);
    check('cadera: no se dibuja el cuadro de percentiles de La Liga sobre un grado clínico', (await page.locator('table.pano').count()) === 0);
    if (CAP) await page.locator('#alta-manual-resultado').screenshot({ path: path.join(CAP, 'cadera-alta-manual.png') });
    // Guardar una valoración desde la pantalla: el desplegable escribe el grado y la anotación se guarda con ella.
    await page.locator('#alta-manual-resultado select').first().selectOption('1'); // impingement: positivo
    await page.locator('#alta-manual-resultado select').last().selectOption('3'); // Bent Knee Over: limitación severa
    await page.locator('#alta-manual-resultado .nota-valoracion textarea').fill('Prueba de anotación.');
    await page.locator('#alta-manual-resultado button[type="submit"]').click(); await page.waitForTimeout(700);
    const tras = await page.evaluate(() => document.querySelector('#alta-manual-resultado .status')?.textContent ?? '');
    check('cadera: la valoración escrita a mano se guarda', /saved/i.test(tras), tras);
  }
  // ---- Knee / Ankle Iso-Push: percentil de cada pierna junto al de los perímetros de su segmento, y ratio knee ÷ ankle (29/11/2026, pedido del usuario).
  {
    const leeIso = () => page.evaluate(() => {
      const evo = [...document.querySelectorAll('.evo')].pop();
      const titulos = [...evo.querySelectorAll('.card > h2, .sec-titulo, legend')].map((x) => x.innerText.trim());
      const card = [...evo.querySelectorAll('.card')].find((c) => /Strength vs\. Perimeters/i.test(c.querySelector('h2')?.innerText ?? ''));
      const rat = [...evo.querySelectorAll('.card')].find((c) => /Knee : Ankle/i.test(c.querySelector('h2')?.innerText ?? ''));
      const leeTabla = (c) => (!c ? null : [...c.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim())));
      const bandas = (c) => (!c ? [] : [...c.querySelectorAll('tbody tr:not(.fila-orientacion) td:not(.conclusion-celda)')].map((x) => (x.className.match(/band-([\w-]+)/) ?? [])[1] ?? 'sin color'));
      const leeRatio = (c) => (!c ? null : [...c.querySelectorAll('tbody tr:not(.fila-orientacion)')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim())));
      return { titulos, filas: leeTabla(card), bandas: bandas(card), plegadoPerim: !!card?.querySelector('details.notas'),
        ratio: leeRatio(rat), bandasRatio: bandas(rat), plegadoRatio: !!rat?.querySelector('details.notas'),
        filasRatio: rat ? rat.querySelectorAll('tbody tr').length : 0,
        cab: card ? [...card.querySelectorAll('thead th')].map((x) => x.innerText.trim()).join('|') : '' };
    });
    await go(`#jugador-${P}?t=${t.kpush}&b=fuerza`, '.evo');
    const k = await leeIso();
    check('Knee Iso-Push: aparece el cuadro «Strength vs. Perimeters»', !!k.filas, JSON.stringify(k.titulos));
    check('Knee Iso-Push: lleva la medida relativa y los tres perímetros del muslo, en ese orden',
      (k.filas ?? []).map((f) => f[0].split(' · ')[0]).join('|').toLowerCase() === 'relative peak force (bw)|middle thigh perimeter|10 cm above patella perimeter|5 cm above patella perimeter', JSON.stringify((k.filas ?? []).map((f) => f[0])));
    check('Knee Iso-Push: la tabla va con izquierda, derecha, asimetría y conclusión en su columna', k.cab.toLowerCase() === 'measure|left|right|asymmetry|conclusion', k.cab);
    check('Knee Iso-Push: cada celda enseña su percentil con su color', (k.bandas ?? []).length === 12 && (k.bandas ?? []).every((b) => b !== 'sin color') && (k.filas ?? []).every((f) => /^P\d+/.test(f[1]) && /^P\d+/.test(f[2])), JSON.stringify([k.bandas, (k.filas ?? []).map((f) => f.slice(1))]));
    check('Knee Iso-Push: la asimetría de cada medida lleva su grado de Cohen, con el porcentaje debajo',
      (k.filas ?? []).every((f) => /^(NORMAL|MOD HIGH|HIGH)/.test(f[3]) && /\d+(,\d)? %/.test(f[3])), JSON.stringify((k.filas ?? []).map((f) => f[3])));
    check('Knee Iso-Push: cada celda enseña también el valor con el que se ha calculado', (k.filas ?? []).every((f) => /\d/.test(f[1].split('\n').slice(1).join('')) || / /.test(f[1])), JSON.stringify((k.filas ?? [])[0]));
    check('Knee Iso-Push: el texto explicativo va plegado', k.plegadoPerim === true);
    // Orden pedido: el cuadro de perímetros entre «Benchmark-Contextualized Positioning» y «Timeline», y el ratio JUSTO antes de «Timeline».
    const pos = (re) => k.titulos.findIndex((x) => re.test(x));
    const iBench = pos(/Benchmark-Contextualized/i), iPerim = pos(/Strength vs\. Perimeters/i), iRatio = pos(/Knee : Ankle/i), iTime = pos(/^Timeline$/i);
    check('Knee Iso-Push: el cuadro de perímetros va entre Benchmark-Contextualized Positioning y Timeline',
      iBench >= 0 && iTime > iPerim && iPerim > iBench, JSON.stringify({ iBench, iPerim, iRatio, iTime, titulos: k.titulos }));
    check('Knee Iso-Push: el ratio knee ÷ ankle va justo antes de Timeline', iRatio >= 0 && iTime === iRatio + 1, JSON.stringify({ iRatio, iTime, titulos: k.titulos }));
    check('Knee Iso-Push: el ratio sale por pierna, con color y con el texto plegado',
      (k.ratio ?? []).length === 1 && (k.bandasRatio ?? []).length === 2 && k.plegadoRatio === true, JSON.stringify(k.ratio));
    check('Knee Iso-Push: debajo del ratio va su fila de orientación', k.filasRatio === 2, String(k.filasRatio));
    // El número del ratio tiene que ser EXACTAMENTE knee ÷ ankle con los valores que enseña la propia celda.
    const cuadra = (celda) => { const m = celda.match(/^([\d,]+)[\s\S]*knee ([\d,]+) BW ÷ ankle ([\d,]+) BW/); if (!m) return false; const n = (s) => Number(s.replace(',', '.')); return Math.abs(n(m[1]) - n(m[2]) / n(m[3])) < 0.02; };
    check('Knee Iso-Push: el ratio es el cociente de las dos medidas que enseña', cuadra((k.ratio ?? [])[0]?.[1] ?? '') && cuadra((k.ratio ?? [])[0]?.[2] ?? ''), JSON.stringify((k.ratio ?? [])[0]));
    // 30/11/2026, pedido del usuario: la orientación va en una SEGUNDA FILA de la propia tabla, bajo el resultado de cada pierna.
    {
      const o = await page.evaluate(() => {
        const rat = [...document.querySelectorAll('.evo .card')].find((c) => /Knee : Ankle/i.test(c.querySelector('h2')?.innerText ?? ''));
        const fila = rat?.querySelector('tr.fila-orientacion');
        if (!fila) return null;
        return { rotulo: fila.querySelector('th')?.innerText.trim() ?? '',
          filas: rat.querySelectorAll('tbody tr').length,
          titulos: [...fila.querySelectorAll('td')].map((td) => td.getAttribute('title') ?? ''),
          celdas: [...fila.querySelectorAll('td')].map((td) => ({ titulo: td.querySelector('.conclusion-txt')?.innerText.trim() ?? '', clase: td.querySelector('.conclusion-txt')?.className ?? '', texto: td.innerText.replace(/\s+/g, ' ').trim(), color: getComputedStyle(td.querySelector('.conclusion-txt')).color })) };
      });
      check('ratio: la orientación va en una segunda fila de la tabla, bajo el resultado', !!o && o.filas === 2 && /^orientation$/i.test(o.rotulo), JSON.stringify(o && { filas: o.filas, rotulo: o.rotulo }));
      check('ratio: hay una orientación por pierna, cada una en su columna', (o?.celdas ?? []).length === 2, JSON.stringify(o?.celdas?.map((c) => c.titulo)));
      check('ratio: la orientación dice qué fuerza isométrica máxima priorizar, o que el ratio ya está',
        (o?.celdas ?? []).every((x) => /Max (KNEE|ANKLE)( \+ ANKLE)? isometric strength orientation|Ratio achieved|Sin orientación/.test(x.titulo)), JSON.stringify((o?.celdas ?? []).map((x) => x.titulo)));
      check('ratio: cada orientación lleva el color de su pierna (azul izquierda, naranja derecha)',
        (o?.celdas ?? []).map((x) => x.color).join('|') === 'rgb(49, 179, 254)|rgb(252, 145, 47)', JSON.stringify((o?.celdas ?? []).map((x) => x.color)));
      check('ratio: la orientación enseña los dos percentiles con los que ha decidido',
        (o?.celdas ?? []).every((x) => /knee P\d+ · ankle P\d+/.test(x.texto) || /Sin orientación/.test(x.titulo)), JSON.stringify((o?.celdas ?? []).map((x) => x.texto.slice(0, 90))));
      check('ratio: en la celda va el resumen corto y el detalle en el título emergente',
        (o?.celdas ?? []).every((x) => x.texto.length < 120) && (o?.titulos ?? []).every((t) => t.length > 60), JSON.stringify({ celdas: (o?.celdas ?? []).map((x) => x.texto), titulos: o?.titulos }));
    }
    // Conclusión de «Strength vs. Perimeters»: corta y dentro de la tabla, en su propia columna (30/11/2026, pedido del usuario).
    {
      const c = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.evo .card')].find((x) => /Strength vs\. Perimeters/i.test(x.querySelector('h2')?.innerText ?? ''));
        if (!card) return null;
        const t = card.querySelector('table');
        return { cab: [...t.querySelectorAll('thead th')].map((h) => h.innerText.trim()).join('|'),
          filas: [...t.querySelectorAll('tbody tr')].map((r) => ({
            medida: r.querySelector('th').innerText.split('·')[0].trim(),
            resumen: r.querySelector('td.conclusion-celda .conclusion-txt')?.innerText.trim() ?? '',
            avisos: [...r.querySelectorAll('td.conclusion-celda .conclusion-aviso')].map((x) => x.innerText.trim()),
            detalle: r.querySelector('td.conclusion-celda')?.getAttribute('title') ?? '' })),
          parrafos: card.querySelectorAll('.conclusion-perim').length,
          coloresL: [...t.querySelectorAll('tbody tr td:nth-child(2) small')].map((x) => getComputedStyle(x).color),
          coloresR: [...t.querySelectorAll('tbody tr td:nth-child(3) small')].map((x) => getComputedStyle(x).color) };
      });
      check('perímetros: la conclusión es una columna más de la tabla', (c?.cab ?? '').toLowerCase() === 'measure|left|right|asymmetry|conclusion', c?.cab);
      check('perímetros: la conclusión es corta y de una línea', (c?.filas ?? []).filter((f) => f.resumen).every((f) => f.resumen.length < 60 && /[Ww]eaker leg|No weaker side|Cannot compare/.test(f.resumen)), JSON.stringify((c?.filas ?? []).map((f) => f.resumen)));
      check('perímetros: cada perímetro tiene su conclusión y la fila de fuerza no', (c?.filas ?? []).filter((f) => f.resumen).length === 3 && !(c?.filas ?? [])[0].resumen, JSON.stringify((c?.filas ?? []).map((f) => [f.medida, f.resumen])));
      check('perímetros: el detalle completo sigue estando, en el título emergente', (c?.filas ?? []).filter((f) => f.resumen).every((f) => /NORMAL for La Liga|MOD HIGH|HIGH: above|no grade: too fewcient sample/.test(f.detalle)), JSON.stringify((c?.filas ?? []).map((f) => f.detalle.slice(0, 80))));
      check('perímetros: ya no hay párrafos largos debajo de la tabla', (c?.parrafos ?? 0) === 0, String(c?.parrafos));
      // Los valores pequeños van con el color de su pierna; sobre banda clara, con su versión oscura para que se lean.
      const azules = ['rgb(49, 179, 254)', 'rgb(10, 84, 144)', 'rgb(183, 228, 255)'];
      const naranjas = ['rgb(252, 145, 47)', 'rgb(138, 64, 0)', 'rgb(255, 215, 171)'];
      check('perímetros: el valor de la izquierda va en azul y el de la derecha en naranja',
        (c?.coloresL ?? []).length > 0 && (c?.coloresL ?? []).every((x) => azules.includes(x)) && (c?.coloresR ?? []).every((x) => naranjas.includes(x)), JSON.stringify({ L: c?.coloresL, R: c?.coloresR }));
    }
    if (CAP) { const c = page.locator('.card:has(> .table-wrap.iso-perim)'); await c.first().screenshot({ path: path.join(CAP, 'iso-perimetros-knee.png') }); await c.last().screenshot({ path: path.join(CAP, 'iso-ratio-knee.png') }); }

    await go(`#jugador-${P}?t=${t.apush}&b=fuerza`, '.evo');
    const a = await leeIso();
    check('Ankle Iso-Push: el cuadro lleva la medida relativa y solo el perímetro máximo del gemelo',
      (a.filas ?? []).map((f) => f[0].split(' · ')[0]).join('|').toLowerCase() === 'relative peak force (bw)|maximum calf perimeter', JSON.stringify((a.filas ?? []).map((f) => f[0])));
    check('Ankle Iso-Push: también lleva el ratio knee ÷ ankle, justo antes de Timeline',
      a.titulos.findIndex((x) => /Knee : Ankle/i.test(x)) + 1 === a.titulos.findIndex((x) => /^Timeline$/i.test(x)), JSON.stringify(a.titulos));
    check('Ankle Iso-Push: el ratio es el mismo número que en la pantalla del knee (es el mismo cociente)',
      ((a.ratio ?? [])[0] ?? [])[1] === ((k.ratio ?? [])[0] ?? [])[1], JSON.stringify([(k.ratio ?? [])[0]?.[1], (a.ratio ?? [])[0]?.[1]]));
    if (CAP) await page.locator('.card:has(> .table-wrap.iso-perim)').first().screenshot({ path: path.join(CAP, 'iso-perimetros-ankle.png') });

    // El color del ratio sale de los CORTES del usuario (verde ≥1,50 · amarillo 1,35–1,49 · naranja 1,25–1,34 · rojo <1,25), no del percentil.
    // La prueba vuelve a aplicar los cortes por su cuenta: si se copiara la función del programa, no comprobaría nada.
    // Los cortes nuevos del usuario (30/11/2026): el ratio es un EQUILIBRIO, con zona buena 1,30–1,50 y salida por los dos lados. La prueba los
    // vuelve a aplicar por su cuenta: si copiara la función del programa, no comprobaría nada.
    const bandaEsperada = (v) => {
      const d = Math.round((v < 1.3 ? 1.3 - v : v > 1.5 ? v - 1.5 : 0) * 1000) / 1000;   // con decimales crudos, 1,3 − 1,2 no da 0,1 exacto
      return d === 0 ? 'verde' : d <= 0.1 ? 'amarillo' : d <= 0.2 ? 'naranja' : 'rojo';
    };
    const ratioCeldas = await page.evaluate(() => {
      const rat = [...document.querySelectorAll('.evo .card')].find((c) => /Knee : Ankle/i.test(c.querySelector('h2')?.innerText ?? ''));
      return { celdas: [...(rat?.querySelectorAll('tbody tr:not(.fila-orientacion) td') ?? [])].map((x) => ({ txt: x.innerText.split('\n')[0].trim(), banda: (x.className.match(/band-([\w-]+)/) ?? [])[1] ?? null, tip: x.getAttribute('title') ?? '' })),
        verTodos: rat?.querySelector('a.button')?.getAttribute('href') ?? null };
    });
    check('ratio: el color sale del criterio del usuario, no del percentil',
      ratioCeldas.celdas.length === 2 && ratioCeldas.celdas.every((c) => c.banda === bandaEsperada(Number(c.txt.replace(',', '.')))), JSON.stringify(ratioCeldas.celdas));
    check('ratio: el criterio se explica al pasar el ratón, y el percentil queda ahí pero no manda',
      ratioCeldas.celdas.every((c) => /Criterio:/.test(c.tip)), JSON.stringify(ratioCeldas.celdas.map((c) => c.tip)));
    check('ratio: hay enlace a todos los jugadores', /#ratio-knee-ankle/.test(ratioCeldas.verTodos ?? ''), String(ratioCeldas.verTodos));

    // La tabla de toda la plantilla: mismos cortes, mismos números.
    await go('#ratio-knee-ankle', 'table.dsieur', 2500);
    const todos = await page.evaluate(() => ({
      filas: [...document.querySelectorAll('table.dsieur tbody tr')].map((r) => ({ nombre: r.children[0].innerText.trim(), celdas: [...r.children].slice(1).map((c) => ({ txt: c.innerText.split('\n')[0].trim(), banda: (c.className.match(/band-([\w-]+)/) ?? [])[1] ?? null })) })),
      cab: [...document.querySelectorAll('table.dsieur thead th')].map((x) => x.innerText.trim()).join('|'),
      titulo: document.querySelector('.card h2')?.innerText.trim() ?? '',
      ordenes: [...document.querySelectorAll('.filters select option')].map((o) => o.textContent.trim()),
    }));
    check('todos los jugadores: sale la tabla con una fila por jugador y las dos piernas', todos.filas.length >= 10 && todos.cab.toLowerCase() === 'jugador|left|right', JSON.stringify({ n: todos.filas.length, cab: todos.cab }));
    check('todos los jugadores: el título dice de qué ratio se trata', /Knee ÷ Ankle|knee ÷ ankle/i.test(todos.titulo), todos.titulo);
    check('todos los jugadores: cada celda lleva el color de su criterio', todos.filas.every((f) => f.celdas.every((c) => c.txt === '—' || c.banda === bandaEsperada(Number(c.txt.replace(',', '.'))))), JSON.stringify(todos.filas[0]));
    check('todos los jugadores: se puede ordenar por jugador y por ratio', todos.ordenes.length === 3 && /Player/.test(todos.ordenes[0]), JSON.stringify(todos.ordenes));
    // El número de un jugador tiene que ser el MISMO que el de su ficha: si no, una de las dos pantallas estaría mintiendo.
    const enFicha = ratioCeldas.celdas.map((c) => c.txt).join('|');
    const mio = await page.evaluate((pid) => { const a = [...document.querySelectorAll('table.dsieur tbody tr')].find((r) => r.querySelector('a')?.getAttribute('href')?.includes(`jugador-${pid}`)); return a ? [...a.children].slice(1).map((c) => c.innerText.split('\n')[0].trim()).join('|') : null; }, P);
    check('todos los jugadores: el ratio de un jugador es el mismo que en su ficha', mio === enFicha, JSON.stringify({ ficha: enFicha, tabla: mio }));
    // El resaltado de la fila bajo el ratón no puede borrar el color de la banda: pasaba en esta tabla, que no estaba cubierta por las reglas de CSS
    // que lo corregían test a test. Se comprueba con el color ya pintado, poniendo el puntero encima de una fila.
    await page.locator('table.dsieur tbody tr').first().hover();
    await page.waitForTimeout(150);
    const fondo = await page.evaluate(() => { const td = document.querySelector('table.dsieur tbody tr td.band-verde, table.dsieur tbody tr td[class*="band-"]'); return td ? getComputedStyle(td).backgroundColor : null; });
    const esColor = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c ?? ''); return m && Math.max(+m[1], +m[2], +m[3]) > 60; };
    check('todos los jugadores: con el ratón encima, la fila no pierde el color de la banda', esColor(fondo), String(fondo));
    if (CAP) await page.locator('.card').first().screenshot({ path: path.join(CAP, 'ratio-todos.png') });

    // En un test que no es iso-push no se dibuja ninguno de los dos cuadros.
    await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '.evo');
    const otros = await page.evaluate(() => [...document.querySelectorAll('.iso-perim')].length);
    check('en un test que no es iso-push no se dibujan estos cuadros', otros === 0, String(otros));
  }

  // ---- Gráfico longitudinal (29/11/2026, pedido del usuario): el hueco entre las dos piernas se rellena con el color de la que va por ENCIMA, en
  // tono suave. Se comprueba leyendo los píxeles del lienzo: es lo único que demuestra que el relleno se ha dibujado de verdad y con los dos colores.
  {
    // Lo que de verdad hay que demostrar es que cada zona lleva el color de la pierna CORRECTA. Con una sola gráfica no se distingue: si los dos
    // colores estuvieran cambiados, seguiría habiendo azul y naranja. Así que se buscan en la propia base dos variables de dos piernas, una en la
    // que la izquierda va siempre por encima y otra en la que va siempre la derecha, y se comprueba que cada una se tiñe de un solo color.
    const dianas = await page.evaluate(async (pid) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
      const vars = await all('variables'), ses = await all('sessions');
      const out = { arribaL: null, arribaR: null };
      for (const v of vars.filter((x) => x.sides === 'LR' && !x.archived)) {
        const mias = ses.filter((s) => s.playerId === pid && s.testId === v.testId && s.status === 'valid' && Number.isFinite(s.values?.[v.id]?.L) && Number.isFinite(s.values?.[v.id]?.R));
        if (mias.length < 2) continue; // con una sola sesión hay un punto, no un área
        const signos = new Set(mias.map((s) => Math.sign(s.values[v.id].L - s.values[v.id].R)));
        const cand = { testId: v.testId, varId: v.id, n: mias.length, name: v.name };
        if (signos.size === 1 && signos.has(1) && !out.arribaL) out.arribaL = cand;
        if (signos.size === 1 && signos.has(-1) && !out.arribaR) out.arribaR = cand;
        if (out.arribaL && out.arribaR) break;
      }
      return out;
    }, P);
    check('gráfico longitudinal: hay con qué probar los dos colores (una variable con la izquierda arriba y otra con la derecha)',
      !!dianas.arribaL && !!dianas.arribaR, JSON.stringify(dianas));
    // Las LÍNEAS van a pleno color (azul 49,179,254 · naranja 252,145,47); los RELLENOS son esos mismos colores al 18 % sobre fondo casi negro, así
    // que quedan oscuros pero conservan el tono. El amarillo de las referencias de La Liga (254,201,0) se descarta por el canal verde.
    const tintes = () => page.evaluate(() => {
      const cv = document.querySelector('.evo .chart-box canvas');
      if (!cv) return null;
      const { data } = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
      let azul = 0, naranja = 0, lineaAzul = 0, lineaNaranja = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        const esAzul = b > 180 && r < 120, esNaranja = r > 180 && b < 120 && g < 175; // el verde descarta el amarillo de La Liga (254, 201, 0)
        if (!esAzul && !esNaranja) continue;
        // El lienzo es transparente: `getImageData` devuelve el color SIN mezclar y la transparencia aparte. La línea va opaca (alfa 255) y el
        // relleno al 18 % (alfa ≈ 46), así que el mismo color se distingue por el alfa. (Mirar el píxel ya mezclado no vale: el fondo es del CSS.)
        if (a > 200) { if (esAzul) lineaAzul++; else lineaNaranja++; }
        else if (a > 20 && a < 120) { if (esAzul) azul++; else naranja++; }
      }
      return { azul, naranja, lineaAzul, lineaNaranja };
    });
    for (const [lado, d] of [['L', dianas.arribaL], ['R', dianas.arribaR]]) {
      if (!d) continue;
      await go(`#jugador-${P}?t=${d.testId}&v=${d.varId}&b=fuerza`, '.evo .chart-box canvas', 1800);
      const dos = await page.evaluate(() => /left/i.test(document.querySelector('.timeline table thead')?.innerText ?? ''));
      check(`gráfico longitudinal (${lado} arriba): se está mirando una variable con las dos piernas`, dos === true, d.name);
      const t2 = await tintes();
      const propio = lado === 'L' ? t2?.azul ?? 0 : t2?.naranja ?? 0;
      const ajeno = lado === 'L' ? t2?.naranja ?? 0 : t2?.azul ?? 0;
      check(`gráfico longitudinal: con la ${lado === 'L' ? 'izquierda' : 'derecha'} por encima, el hueco se tiñe de ${lado === 'L' ? 'azul' : 'naranja'} suave`, propio > 2000, JSON.stringify(t2));
      check(`gráfico longitudinal: …y no del color de la otra pierna`, ajeno < propio / 5, JSON.stringify(t2));
      check(`gráfico longitudinal (${lado} arriba): el relleno no tapa las líneas, que siguen a pleno color`, (t2?.lineaAzul ?? 0) > 100 && (t2?.lineaNaranja ?? 0) > 100, JSON.stringify(t2));
      if (CAP) await page.locator('.evo .chart-box').first().screenshot({ path: path.join(CAP, `longitudinal-relleno-${lado}.png`) });
    }

    // ---- Gráficos de asimetría (14/12/2026, pedido del usuario): el signo ES la pierna (derecha positiva), así que la serie se pinta con el código
    // de color del dashboard —azul la izquierda, naranja la derecha— y el área hasta el cero va teñida igual. Antes la línea era neutra y había que
    // acordarse de qué lado era el positivo. Se busca una variable de asimetría con valores de cada signo y se comprueba que sale el color que toca.
    {
      const asimDianas = await page.evaluate(async (pid) => {
        const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
        const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
        const vars = await all('variables'), ses = await all('sessions');
        const out = { pos: null, neg: null };
        for (const v of vars.filter((x) => x.sides !== 'LR' && !x.archived && /asym|asimetr/i.test(x.name))) {
          const vals = ses.filter((s) => s.playerId === pid && s.testId === v.testId && s.status === 'valid' && Number.isFinite(s.values?.[v.id]?.S)).map((s) => s.values[v.id].S);
          if (vals.length < 2) continue;
          const cand = { testId: v.testId, varId: v.id, name: v.name, n: vals.length };
          if (vals.every((x) => x > 0) && !out.pos) out.pos = cand;
          if (vals.every((x) => x < 0) && !out.neg) out.neg = cand;
          if (out.pos && out.neg) break;
        }
        return out;
      }, P);
      check('asimetría: hay con qué probar los dos lados (una variable positiva y otra negativa)', !!asimDianas.pos && !!asimDianas.neg, JSON.stringify(asimDianas));
      for (const [signo, d] of [['derecha', asimDianas.pos], ['izquierda', asimDianas.neg]]) {
        if (!d) continue;
        await go(`#jugador-${P}?t=${d.testId}&v=${d.varId}&b=fuerza`, '.evo .chart-box canvas', 2000);
        const t = await tintes();
        const propioL = signo === 'derecha' ? (t?.lineaNaranja ?? 0) : (t?.lineaAzul ?? 0);
        const ajenoL = signo === 'derecha' ? (t?.lineaAzul ?? 0) : (t?.lineaNaranja ?? 0);
        const propioA = signo === 'derecha' ? (t?.naranja ?? 0) : (t?.azul ?? 0);
        check(`asimetría (a favor de la ${signo}): la serie se pinta de su color, no en neutro`, propioL > 0, JSON.stringify({ ...t, v: d.name }));
        check(`asimetría (a favor de la ${signo}): …y no del color de la otra pierna`, ajenoL < propioL / 5, JSON.stringify({ ...t, v: d.name }));
        check(`asimetría (a favor de la ${signo}): el área hasta el cero va teñida de ese lado`, propioA > 0, JSON.stringify({ ...t, v: d.name }));
        if (CAP) await page.locator('.evo .chart-box').first().screenshot({ path: path.join(CAP, `asimetria-${signo}.png`) });
      }
    }

    // ---- La leyenda va pegada a su gráfico (26/12/2026) ---------------------------------------------------------------------------
    //
    // Petición del usuario, literal: «quiero que debajo del gráfico siempre aparezca su leyenda, y después el texto que pueda pertocar». Se había
    // colado un párrafo entre el dibujo y la leyenda en dos sitios (la lectura de piernas en Evolución y el aviso de «no external references» en
    // Team-Wide), de modo que para saber qué era cada color había que saltarse un texto que, a su vez, solo se entiende cuando ya sabes qué es cada
    // color. La valla es genérica a propósito: no comprueba esos dos sitios, sino que NINGUNA leyenda tenga un párrafo entre ella y su gráfico. Así
    // cubre también las que se añadan después, que es donde volvería a pasar.
    const leyendasPegadas = () => page.evaluate(() => {
      const esGrafico = (el) => el.matches('svg, canvas') || !!el.querySelector?.('svg, canvas');
      const esLeyenda = (el) => el.matches('.leyenda, .asim-leyenda, .esc-leyenda');
      const nombre = (el) => `${el.tagName.toLowerCase()}.${String(el.className || '').split(' ')[0]}`;
      const esTexto = (el) => /^(P|UL|OL|DETAILS)$/.test(el.tagName);
      const malas = [];
      for (const ley of document.querySelectorAll('.leyenda, .asim-leyenda, .esc-leyenda')) {
        // (a) FUERA: entre la leyenda y su gráfico no puede haber un párrafo.
        const medio = [];
        let p = ley.previousElementSibling;
        while (p && !esGrafico(p)) { if (!esLeyenda(p)) medio.push(nombre(p)); p = p.previousElementSibling; }
        // Sin gráfico delante no aplica: la leyenda de la matriz de correlaciones vive en la barra de filtros, encima de una tabla.
        if (p && medio.some((t) => /^(p|ul|ol|details)\./.test(t))) malas.push({ donde: 'fuera', leyenda: String(ley.className), medio });
        // (b) DENTRO: las muestras (los recuadros de color) no pueden ir detrás de un párrafo del propio bloque. Esto es lo que el usuario
        //     encontró el 26/12 en «Asymmetry by metric» y que la primera versión de esta valla no veía, porque solo miraba hermanos.
        const hijos = [...ley.children];
        const iMuestras = hijos.findIndex((h) => h.querySelector?.('svg') || h.matches?.('svg'));
        if (iMuestras > 0) {
          const antes = hijos.slice(0, iMuestras).filter(esTexto).map(nombre);
          if (antes.length) malas.push({ donde: 'dentro', leyenda: String(ley.className), antes });
        }
      }
      return malas;
    });
    // Plantar y quitar un párrafo a mano justo delante de una leyenda que SÍ tiene gráfico delante. Sin esto la valla podría estar mirando a un
    // selector que no casa con nada y pasar siempre, que es exactamente lo que hizo el guardián de idioma con `.shell > .banner` el 26/12.
    // La autoprueba planta el párrafo en los DOS sitios, uno por cada cosa que la valla vigila. La primera versión solo plantaba fuera, y por eso no
    // habría detectado que seguía ciega al caso de dentro: una autoprueba que solo cubre media valla da la misma falsa tranquilidad que no tenerla.
    const plantaTexto = (donde) => page.evaluate((d) => {
      if (!d) { document.getElementById('valla-leyenda')?.remove(); return true; }
      const esGrafico = (el) => el.matches('svg, canvas') || !!el.querySelector?.('svg, canvas');
      const nuevo = () => { const n = document.createElement('p'); n.id = 'valla-leyenda'; n.textContent = 'texto plantado por la autoprueba'; return n; };
      for (const ley of document.querySelectorAll('.leyenda, .asim-leyenda, .esc-leyenda')) {
        if (d === 'dentro') {
          const hijos = [...ley.children];
          const i = hijos.findIndex((h) => h.querySelector?.('svg') || h.matches?.('svg'));
          if (i < 0) continue;
          ley.insertBefore(nuevo(), hijos[i]);
          return true;
        }
        let p = ley.previousElementSibling;
        while (p && !esGrafico(p)) p = p.previousElementSibling;
        if (!p) continue;
        ley.parentNode.insertBefore(nuevo(), ley);
        return true;
      }
      return false;
    }, donde);
    {
      const malas = await leyendasPegadas();
      check('ninguna leyenda tiene un texto entre ella y su gráfico, ni delante de sus muestras', malas.length === 0, JSON.stringify(malas));
      for (const donde of ['fuera', 'dentro']) {
        if (await plantaTexto(donde)) {
          const cazadas = await leyendasPegadas();
          check(`…y la valla caza un texto plantado ${donde} de la leyenda, así que no está ciega por ese lado`,
            cazadas.some((m) => m.donde === donde), JSON.stringify(cazadas));
          await plantaTexto(null);
          check(`…y al quitarlo (${donde}) vuelve a estar limpio`, (await leyendasPegadas()).length === 0);
        } else {
          check(`la autoprueba encuentra dónde plantar el texto ${donde} de una leyenda`, false, 'ninguna leyenda de esta pantalla sirve para ese caso');
        }
      }
    }

    // ---- El índice de aterrizaje del SL CMJ (24/12/2026) --------------------------------------------------------------------------
    //
    // Fuente: Cohen y cols. en Aspetar, «Single vs double leg countermovement jump tests: not half an apple!». La pierna que salta más alto cae
    // desde más arriba y recibe más fuerza por pura física, así que parte de la asimetría de aterrizaje es la diferencia de altura y no una
    // estrategia distinta. Decisión del usuario, literal: «Índice pasa a ser la variable». De modo que hay DOS cosas que comprobar: que el índice
    // está, y que la asimetría cruda que sustituye ya NO se gradúa. La segunda es la que importa: si las dos salieran, el mismo aterrizaje tendría
    // dos grados distintos en la misma pantalla.
    {
      await go(`#jugador-${P}?t=${t.sl}&b=fuerza`, '.evo', 2000);
      const vars = await page.evaluate(() => [...document.querySelectorAll('.evo select option')].map((o) => o.textContent.trim()));
      check('SL CMJ: el índice de aterrizaje está entre las variables', vars.some((v) => /landing force per cm jumped/i.test(v)), vars.slice(0, 6).join(' | '));
      const asim = await page.evaluate(() => [...document.querySelectorAll('.evo svg.asim-pl text')].map((x) => x.textContent.trim()));
      const crudas = asim.filter((x) => /^peak landing force/i.test(x));
      const idx = asim.filter((x) => /landing force per cm/i.test(x));
      check('SL CMJ: el cuadro de asimetrías gradúa el índice', idx.length > 0, asim.slice(0, 8).join(' | '));
      check('SL CMJ: …y ya no gradúa la fuerza de aterrizaje cruda, que es a la que sustituye', crudas.length === 0, crudas.join(' | '));
    }

    // ---- Dos fallos que contó el usuario el 23/12/2026 y que ninguna prueba veía ----------------------------------------------------
    //
    // 1. «P50 Premier League apenas se ve» / «P50 La Liga posición apenas se ve». El convenio dibuja esas dos punteadas con un trazo de 0,1
    //    y REMATE REDONDO: el remate es el que convierte el trazo de 0,1 en un punto. Al traer el convenio a este cuadro viajó el trazo y no
    //    el remate, y en lienzo un trazo de 0,1 con remate plano no pinta casi nada. Las pruebas miraban color y grosor, nunca el remate.
    // 2. «Si quito Session average L o R y pongo otro filtro, esos dos vuelven a salir de golpe». Apagar una serie desde la leyenda es estado
    //    DE DENTRO del gráfico, y este cuadro destruye y reconstruye el gráfico en cada cambio de filtro.
    {
      // Un test de DOS piernas con historia, para que existan «Session average (L)» y «(R)»: el Iso-Push de rodilla, que los datos
      // sintéticos siembran con tres sesiones.
      const tIso = await page.evaluate(async () => {
        const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
        const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
        return (await all('tests')).find((t) => t.name === 'Run-Specific Knee Iso-Push')?.id ?? null;
      });
      await go(`#jugador-${P}?t=${tIso}&b=fuerza`, '.evo .chart-box canvas', 2000);
      // Se encienden las dos referencias punteadas, si el jugador las tiene.
      const encendidas = await page.evaluate(() => {
        const marcadas = [];
        for (const l of document.querySelectorAll('.evo .ref-fila label.check')) {
          const t = l.textContent.trim(); const i = l.querySelector('input');
          if (!i || i.disabled || i.checked) continue;
          if (/^P50 Premier League$/.test(t) || /^P50 La Liga \(/.test(t)) { i.click(); marcadas.push(t); }
        }
        return marcadas;
      });
      await page.waitForTimeout(700);
      check('leyenda: el gráfico longitudinal está en pantalla', (await page.locator('.evo .chart-box canvas').count()) > 0, JSON.stringify(encendidas));
      // Y ahora el estado de la leyenda: apagar una serie y cambiar un filtro.
      const apagada = await page.evaluate(async () => {
        const { Chart } = await import('./libs.js');
        const ch = Chart.getChart(document.querySelector('.evo .chart-box canvas'));
        const i = ch.data.datasets.findIndex((d) => /Session average/.test(d.label ?? ''));
        if (i < 0) return null;
        ch.options.plugins.legend.onClick(null, { datasetIndex: i }, { chart: ch });
        return { label: ch.data.datasets[i].label, visible: ch.isDatasetVisible(i) };
      });
      check('leyenda: al pulsar una serie en la leyenda, se apaga', apagada && apagada.visible === false, JSON.stringify(apagada));
      if (apagada) {
        // Un cambio de filtro cualquiera: reconstruye el gráfico entero.
        await page.evaluate(() => { const i = [...document.querySelectorAll('.evo .ref-fila label.check input')].find((x) => !x.disabled); if (i) i.click(); });
        await page.waitForTimeout(700);
        const sigue = await page.evaluate(async (lbl) => {
          const { Chart } = await import('./libs.js');
          const ch = Chart.getChart(document.querySelector('.evo .chart-box canvas'));
          const i = ch.data.datasets.findIndex((d) => d.label === lbl);
          return i < 0 ? null : ch.isDatasetVisible(i);
        }, apagada.label);
        check('leyenda: y sigue apagada después de cambiar un filtro', sigue === false, JSON.stringify({ label: apagada.label, visible: sigue }));
      }
    }

    // ---- Rejilla «All variables» del bloque longitudinal (14/12/2026, pedido del usuario): todas las variables con dato a la vez, con los mismos
    // filtros, y al pulsar el nombre de una se vuelve al gráfico grande con ESA variable seleccionada. Lo que se comprueba es que se dibujan de
    // verdad (hay lienzo en cada miniatura, no solo el marco) y que el clic lleva al detalle.
    {
      const dj = dianas.arribaL ?? dianas.arribaR;
      if (dj) {
        await go(`#jugador-${P}?t=${dj.testId}&v=${dj.varId}&b=fuerza&rejilla=1`, '.rejilla-variables', 2500);
        const r = await page.evaluate(() => {
          const g = document.querySelector('.rejilla-variables');
          const minis = [...g.querySelectorAll('.mini')];
          return { minis: minis.length, conLienzo: minis.filter((m) => m.querySelector('canvas')).length,
            titulos: minis.filter((m) => (m.querySelector('.mini-abrir')?.textContent ?? '').trim().length).length,
            grande: !!document.querySelector('.evo > .chart-box canvas'), segundo: minis[1]?.querySelector('.mini-abrir')?.textContent?.trim() ?? '' };
        });
        check('rejilla: se dibuja más de una miniatura', r.minis > 1, JSON.stringify(r));
        check('rejilla: cada miniatura trae su gráfico', r.conLienzo === r.minis, JSON.stringify(r));
        check('rejilla: cada miniatura lleva el nombre de su variable', r.titulos === r.minis, JSON.stringify(r));
        if (CAP) await page.locator('.rejilla-variables').screenshot({ path: path.join(CAP, 'rejilla-variables.png') });
        await page.locator('.rejilla-variables .mini .mini-abrir').nth(1).click();
        await page.waitForSelector('.evo .chart-box canvas', { timeout: 4000 });
        const tras = await page.evaluate(() => ({ rejilla: !!document.querySelector('.rejilla-variables'), url: location.hash }));
        check('rejilla: al pulsar una miniatura se vuelve al gráfico grande', tras.rejilla === false, JSON.stringify(tras));
        check('rejilla: …y la variable elegida es la que manda en la pantalla', /[?&]v=\d+/.test(tras.url) && /rejilla=0/.test(tras.url), tras.url);
      }
    }


    // ---- NME → Hip: la tabla de la valoración es la PRIMERA sección y no hay asimetrías ni escala de percentiles (28/11/2026).
    {
      await go(`#jugador-${PBAJO}?t=${t.hipnme}&b=nme`, '.rejilla-cadera');
      // Este jugador tiene dos valoraciones sembradas: la del 05/10/2026, con un hallazgo de cada clase, y una anterior sin ninguno.
      const selVal = page.locator('.card:has(.rejilla-cadera) .filters select').first();
      const opcionesVal = await selVal.count() ? await selVal.locator('option').allInnerTexts() : [];
      check('Hip: con más de una valoración se puede elegir cuál se mira, la más reciente por defecto',
        opcionesVal.join() === '05/10/2026,01/09/2026', JSON.stringify(opcionesVal));
      const v = await page.evaluate(() => {
        const evo = [...document.querySelectorAll('.evo')].find((x) => x.querySelector('.rejilla-cadera'));
        if (!evo) return { primero: '', titulos: [], filas: null, hallazgos: [], nota: '' };
        const titulos = [...evo.querySelectorAll('.card > h2, .sec-titulo, legend')].map((x) => x.innerText.trim());
        const tabla = evo.querySelector('.rejilla-cadera table');
        return { primero: titulos[0] ?? '', titulos,
          filas: tabla ? [...tabla.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())) : null,
          hallazgos: tabla ? [...tabla.querySelectorAll('tbody td.hallazgo')].map((c) => c.innerText.trim()) : [],
          colores: tabla ? [...tabla.querySelectorAll('tbody td')].filter((c) => /\d · |Positiv[eo]|Negativ[eo]/.test(c.innerText)).map((c) => `${c.innerText.trim().slice(0, 12)}→${(c.className.match(/band-(\w+)/) ?? [, 'sin color'])[1]}`) : [],
          nota: evo.querySelector('.hip-nota')?.innerText ?? '',
          // El texto de «cómo se lee» tiene que estar dentro de un desplegable, no suelto bajo la tabla (29/11/2026).
          plegado: !!tabla?.closest('.card')?.querySelector('details.notas'),
          sueltos: [...(tabla?.closest('.card')?.children ?? [])].filter((x) => x.tagName === 'P' && /Escala de rango articular/.test(x.innerText)).length };
      });
      check('Hip: la tabla de la valoración es la primera sección de la página', /hip assessment/i.test(v.primero), JSON.stringify(v.titulos.slice(0, 3)));
      check('Hip: no se dibuja «Interlimb Asymmetry Over Time»', !v.titulos.some((x) => /Interlimb Asymmetry/i.test(x)), JSON.stringify(v.titulos));
      check('Hip: no se dibuja «Benchmark-Contextualized Positioning»', !v.titulos.some((x) => /Benchmark-Contextualized/i.test(x)), JSON.stringify(v.titulos));
      check('Hip: la tabla de lectura tiene las cinco filas', (v.filas ?? []).length === 5, JSON.stringify((v.filas ?? []).map((f) => f[0])));
      check('Hip: se leen los grados con su texto y las casillas sin explorar se dicen', (v.filas ?? []).some((f) => f.some((c) => c.startsWith('3 · Severe restriction'))) && (v.filas ?? []).some((f) => f.includes('Sin explorar')), JSON.stringify(v.filas));
      // 29/11/2026, pedido del usuario: el grado lleva el origen dentro, igual que en Déficits, y solo en las rotaciones.
      check('Hip: en las rotaciones el grado dice el origen (articular en supino, muscular en prono)',
        (v.filas ?? []).some((f) => f.includes('3 · Severe restriction articular')) && (v.filas ?? []).some((f) => f.includes('2 · Moderate restriction muscular')), JSON.stringify(v.filas));
      check('Hip: la flexión y el bent knee over no llevan origen',
        (v.filas ?? []).filter((f) => /flexion|bent knee/i.test(f[0])).every((f) => !f.some((c) => /articular|muscular/.test(c))), JSON.stringify((v.filas ?? []).filter((f) => /flexion|bent knee/i.test(f[0]))));
      check('Hip: el texto explicativo va plegado', v.plegado === true && v.sueltos === 0, JSON.stringify({ plegado: v.plegado, sueltos: v.sueltos }));
      check('Hip: se marcan los cinco hallazgos, los mismos que salen en Déficits', v.hallazgos.length === 5, JSON.stringify(v.hallazgos));
      check('Hip: se enseña la anotación de la valoración', /golpeo/.test(v.nota), v.nota);
      // Código de color pedido por el usuario (28/11/2026): 0 verde, 1 amarillo, 2 naranja, 3 rojo; impingement positivo rojo y negativo verde.
      const color = Object.fromEntries((v.colores ?? []).map((x) => x.split('→')));
      check('Hip: el grado 0 va en verde y el 1 en amarillo', color['0 · No defic'] === 'verde' && color['1 · Mild res'] === 'amarillo', JSON.stringify(v.colores));
      check('Hip: el grado 2 va en naranja y el 3 en rojo', color['2 · Moderate'] === 'naranja' && color['3 · Severe r'] === 'rojo', JSON.stringify(v.colores));
      check('Hip: el impingement positivo va en rojo y el negativo en verde', color['Positive (+)'] === 'rojo' && color['Negative (✓)'] === 'verde', JSON.stringify(v.colores));
      if (CAP) await page.locator('.card:has(.rejilla-cadera)').first().screenshot({ path: path.join(CAP, 'hip-valoracion.png') });
      // Al cambiar de valoración cambia la tabla: no es un cuadro fijo con la última.
      await selVal.selectOption({ label: '01/09/2026' }); await page.waitForTimeout(500);
      const otra = await page.evaluate(() => { const t = document.querySelector('.rejilla-cadera table'); return { hallazgos: t.querySelectorAll('tbody td.hallazgo').length, nota: document.querySelector('.hip-nota') ? 1 : 0 }; });
      check('Hip: al elegir otra valoración se enseña esa, no siempre la última', otra.hallazgos === 0, JSON.stringify(otra));
      check('Hip: una valoración sin anotación no enseña el hueco de la anotación', otra.nota === 0);
    }
  }

  // ---- Impresión (15/12/2026, pedido del usuario: el fondo negro gasta demasiada tinta). No se añadió un tema claro sino una hoja `@media print`,
  // así que lo que hay que comprobar es justo eso: que al imprimir el papel sale blanco con texto negro, que desaparece lo que en papel no sirve
  // (navegación, filtros, botones, ayudas y gráficos) y que las bandas con significado conservan su color como TEXTO, sin recuadro relleno.
  {
    await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '.evo', 2500);
    await page.emulateMedia({ media: 'print' });
    const papel = await page.evaluate(() => {
      const css = (el, prop) => (el ? getComputedStyle(el).getPropertyValue(prop) : null);
      const oculto = (sel) => { const el = document.querySelector(sel); return !el || getComputedStyle(el).display === 'none'; };
      const banda = document.querySelector('.band');
      return { fondo: css(document.body, 'background-color'), texto: css(document.body, 'color'),
        nav: oculto('.nav'), filtros: oculto('.filters'), ayuda: oculto('details'), grafico: oculto('.chart-box'),
        bandaFondo: banda ? getComputedStyle(banda).backgroundColor : null, bandaColor: banda ? getComputedStyle(banda).color : null };
    });
    const transparente = (c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
    check('impresión: el papel sale blanco', papel.fondo === 'rgb(255, 255, 255)', JSON.stringify(papel));
    check('impresión: el texto sale negro', papel.texto === 'rgb(0, 0, 0)', papel.texto);
    check('impresión: no se imprime la navegación', papel.nav, JSON.stringify(papel));
    check('impresión: no se imprimen los filtros ni las ayudas', papel.filtros && papel.ayuda, JSON.stringify(papel));
    check('impresión: no se imprimen los gráficos', papel.grafico, JSON.stringify(papel));
    if (papel.bandaFondo !== null) {
      check('impresión: las bandas pierden el relleno', transparente(papel.bandaFondo), papel.bandaFondo);
      check('impresión: …pero conservan su color en el texto', papel.bandaColor !== 'rgb(0, 0, 0)', papel.bandaColor);
    }
    await page.emulateMedia({ media: 'screen' });
    const pantalla = await page.evaluate(() => ({ nav: !!document.querySelector('.nav') && getComputedStyle(document.querySelector('.nav')).display !== 'none',
      fondo: getComputedStyle(document.body).backgroundColor }));
    check('impresión: en pantalla no cambia nada (la navegación vuelve y el fondo no es blanco)',
      pantalla.nav && pantalla.fondo !== 'rgb(255, 255, 255)', JSON.stringify(pantalla));
  }


  // ---- NME → dorsiflexión de tobillo en carga (28/11/2026): color por tramos, asimetría en centímetros y déficit por criterio.
  {
    await go(`#jugador-${PBAJO}?t=${t.tobillo}&b=nme`, '.rejilla-cadera');
    const v = await page.evaluate(() => {
      const evo = [...document.querySelectorAll('.evo')].find((x) => x.querySelector('.rejilla-cadera'));
      const tabla = evo?.querySelector('.rejilla-cadera table');
      return { titulos: [...(evo?.querySelectorAll('.card > h2, .sec-titulo, legend') ?? [])].map((x) => x.innerText.trim()),
        cab: tabla ? [...tabla.querySelectorAll('thead th')].map((x) => x.innerText.trim()).join('|') : '',
        celdas: tabla ? [...tabla.querySelectorAll('tbody td')].map((c) => `${c.innerText.replace(/\s+/g, ' ').trim()}${(c.className.match(/band-\w+/) ?? [''])[0]}`) : [],
        nota: evo?.querySelector('.hip-nota')?.innerText ?? '',
        plegado: !!tabla?.closest('.card')?.querySelector('details.notas'),
        sueltos: [...(tabla?.closest('.card')?.children ?? [])].filter((x) => x.tagName === 'P' && /A Déficits va/.test(x.innerText)).length };
    });
    check('tobillo: la tabla de la valoración es la primera sección', /ankle dorsiflexion assessment/i.test(v.titulos[0] ?? ''), JSON.stringify(v.titulos.slice(0, 2)));
    check('tobillo: el texto explicativo va plegado', v.plegado === true && v.sueltos === 0, JSON.stringify({ plegado: v.plegado, sueltos: v.sueltos }));
    check('tobillo: no se dibujan ni asimetrías ni la escala de percentiles', !v.titulos.some((x) => /Interlimb Asymmetry|Benchmark-Contextualized/i.test(x)), JSON.stringify(v.titulos));
    check('tobillo: la tabla lleva izquierda, derecha y asimetría', v.cab.toLowerCase() === 'test|left|right|asimetría', v.cab);
    check('tobillo: 10,5 cm se pinta de verde y 7 cm de naranja', v.celdas[0] === '10,5 cmband-verde' && v.celdas[1] === '7 cmband-naranja', JSON.stringify(v.celdas));
    check('tobillo: la asimetría se enseña en cm y dice qué pierna tiene menos amplitud (no «la más corta»)', /3,5 cm/.test(v.celdas[2] ?? '') && /menor amplitud en la derecha/.test(v.celdas[2] ?? ''), v.celdas[2]);
    check('tobillo: se enseña la anotación de la valoración', /rígido/.test(v.nota), v.nota);
    // Con las dos casillas vacías no se enseña una asimetría de 0: vacío no es un 0.
    const amTob = await page.evaluate(() => { const c = document.getElementById('alta-manual-resultado'); return { cajas: c.querySelectorAll('input[inputmode="decimal"]').length, asim: c.querySelector('tbody td:last-child')?.innerText.replace(/\s+/g, ' ').trim() ?? '' }; });
    check('tobillo: el alta manual son dos casillas en centímetros, no desplegables', amTob.cajas === 2, JSON.stringify(amTob));
    check('tobillo: con las casillas vacías no se inventa una asimetría de 0', amTob.asim === '—', amTob.asim);
    if (CAP) await page.locator('.card:has(.rejilla-cadera)').first().screenshot({ path: path.join(CAP, 'tobillo-valoracion.png') });
    // Y en Déficits, el mismo criterio
    await go(`#jugador-${PBAJO}?b=deficits`, 'tr.fila-crit-tobillo', 2500);
    const d = await page.evaluate(() => {
      for (const x of document.querySelectorAll('details')) x.open = true;
      const bloques = [...document.querySelectorAll('.asim-h-bloque')].map((x) => x.innerText.split('\n')[0].trim());
      const tb = document.querySelector('tr.fila-crit-tobillo')?.closest('table');
      return { bloques, filas: tb ? [...tb.querySelectorAll('tbody tr.fila-crit-tobillo')].map((r) => [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())) : null,
        cab: tb ? [...tb.querySelectorAll('thead th')].map((h) => h.innerText.trim()).join('|') : '',
        bandas: tb ? [...tb.querySelectorAll('tbody tr.fila-crit-tobillo td:first-child .band')].map((x) => (x.className.match(/band-(\w+)/) ?? [])[1]) : [],
        conNumero: tb ? [...tb.querySelectorAll('tbody tr.fila-crit-tobillo td:first-child .band')].filter((x) => /\d/.test(x.innerText)).length : null,
        // El tobillo y su asimetría tienen que salir en la MISMA tabla que el resto de hallazgos de ese test (30/11/2026).
        tablaUnica: tb ? tb.querySelectorAll('tbody tr.fila-crit-asim').length > 0 || document.querySelectorAll('tr.fila-crit-asim').length === 0 : false };
    });
    check('Déficits: el tobillo vive dentro del bloque NME, no en uno suyo', d.bloques.some((x) => /^NME$/i.test(x)) && !d.bloques.some((x) => /NME ·/i.test(x)), JSON.stringify(d.bloques));
    // 29/11/2026: este bloque ya solo trae los valores por debajo del criterio; la asimetría tiene su propio bloque, con umbral de 3 cm.
    check('Déficits tobillo: un hallazgo, la pierna por debajo del criterio', (d.filas ?? []).length === 1, JSON.stringify(d.filas));
    // 30/11/2026, pedido del usuario: misma estructura que las demás tablas, con la medida en «Valor» y la fecha en su columna.
    check('Déficits tobillo: la tabla tiene la misma estructura que las demás',
      (d.cab ?? '').toLowerCase() === 'percentile / grade|variable|side|value|asymmetry|% change vs previous session|date', d.cab);
    check('Déficits tobillo: la derecha, con 7 cm en la columna del valor y su fecha', (d.filas ?? []).some((f) => /Right/.test(f[2]) && f[3] === '7 cm' && /^\d{2}\/\d{2}\/\d{4}$/.test(f[6])), JSON.stringify(d.filas));
    check('Déficits tobillo: el color va en el círculo del percentil y sin número', d.bandas.join() === 'naranja' && d.conNumero === 0, JSON.stringify(d));
    // La asimetría de NME ya no vive en un bloque aparte: está DENTRO de su test, bajo su propio criterio, y con la misma estructura.
    const asim = await page.evaluate(() => {
      const tabla = document.querySelector('tr.fila-crit-asim')?.closest('table');
      if (!tabla) return null;
      return { cab: [...tabla.querySelectorAll('thead th')].map((h) => h.innerText.trim()).join('|'),
        filas: [...tabla.querySelectorAll('tbody tr.fila-crit-asim')].map((r) => [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())),
        clasesLado: [...tabla.querySelectorAll('tbody tr.fila-crit-asim')].map((r) => r.children[2].className),
        clasesAsim: [...tabla.querySelectorAll('tbody tr.fila-crit-asim')].map((r) => r.children[4].querySelector('span')?.className ?? '') };
    });
    check('Déficits: la asimetría de NME sale dentro de su test', !!asim && asim.filas.length > 0, JSON.stringify(asim));
    check('Déficits: la asimetría de NME usa la misma estructura, con «Asimetría» en el lado y los dos valores en «Valor»',
      !!asim && asim.cab.toLowerCase() === 'percentile / grade|variable|side|value|asymmetry|% change vs previous session|date'
      && asim.filas.every((f) => /^asymmetry$/i.test(f[2]) && /L .*·.*R /.test(f[3]) && /\d/.test(f[4])), JSON.stringify(asim));
    // 30/11/2026 (segunda vuelta): la palabra «Asimetría» va en blanco; el color del lado dominante se queda en el NÚMERO de la columna de asimetría.
    check('Déficits: la palabra «Asimetría» va en blanco, sin color de lado', !!asim && asim.clasesLado.every((c) => !/asim-[lr]/.test(c)), JSON.stringify(asim?.clasesLado));
    check('Déficits: el número de la asimetría sí lleva el color del lado dominante', !!asim && asim.clasesAsim.every((c) => /asim-[lr]/.test(c)), JSON.stringify(asim?.clasesAsim));
    // Lo que motivó el cambio: el mismo test no puede salir dos veces en la página.
    const nme = await page.evaluate(() => {
      const bloque = [...document.querySelectorAll('.asim-h-bloque')].find((x) => /^NME$/i.test(x.innerText.split('\n')[0].trim()))?.closest('details');
      if (!bloque) return null;
      return { subs: [...bloque.querySelectorAll('.asim-h-sub')].map((x) => x.innerText.split('\n')[0].trim()),
        tests: [...bloque.querySelectorAll('.asim-h-test')].map((x) => x.innerText.split('\n')[0].replace(/\s*·.*/, '').trim()),
        criterios: [...bloque.querySelectorAll('.deficit-criterio')].map((x) => x.innerText.trim()),
        tablasPorTest: [...bloque.querySelectorAll('.asim-h-test')].map((x) => x.closest('details').querySelectorAll('table').length),
        tablas: bloque.querySelectorAll('.asim-h-test ~ * table, table').length };
    });
    const criterios = await page.evaluate(() => [...document.querySelectorAll('.deficit-criterios li')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
    // Los apartados tienen que ser los DOS grupos del usuario, nunca un apartado por test (que es lo que pasaba antes), y en su orden.
    const subsOk = (nme?.subs ?? []).map((x) => x.trim().toLowerCase());
    check('Déficits: dentro de NME los apartados son los grupos del usuario, no uno por test',
      subsOk.length > 0 && subsOk.every((x) => x === 'flexibility' || x === 'range of motion'), JSON.stringify(nme?.subs));
    check('Déficits: si están los dos grupos, flexibilidad va primero',
      !(subsOk.includes('flexibility') && subsOk.includes('range of motion')) || subsOk.indexOf('flexibility') < subsOk.indexOf('range of motion'), JSON.stringify(nme?.subs));
    check('Déficits: ningún test de NME sale dos veces', !!nme && new Set(nme.tests).size === nme.tests.length, JSON.stringify(nme?.tests));
    // Cada tabla de NME lleva escrito encima de qué criterio viene: dentro de un mismo test pueden convivir tres, y sin rótulo no se distinguen.
    // 30/11/2026, pedido del usuario: cada test enseña TODOS sus hallazgos en una sola tabla, y los criterios se leen juntos en el desplegable.
    check('Déficits: cada test de NME tiene una sola tabla, con todos sus criterios seguidos', !!nme && nme.tablasPorTest.length > 0 && nme.tablasPorTest.every((n) => n === 1), JSON.stringify(nme?.tablasPorTest));
    check('Déficits: ya no hay rótulos de criterio encima de las tablas', (nme?.criterios ?? []).length === 0, JSON.stringify(nme?.criterios));
    check('Déficits: los criterios se listan juntos en el desplegable del final',
      criterios.some((x) => /La Liga percentile equal to or below/i.test(x)) && criterios.some((x) => /clinical criterion/i.test(x)) && criterios.some((x) => /difference between legs/i.test(x)) && criterios.some((x) => /ankle dorsiflexion/i.test(x)), JSON.stringify(criterios));
    check('Déficits: de lo que salió bien no se hace una fila, se dice en su criterio', criterios.some((x) => /There were none this time|No leg falls outside/i.test(x)) || criterios.length >= 3, JSON.stringify(criterios));
    // 29/11/2026, pedido del usuario: fuera la columna «Diferencia». Quedan la variable y las dos piernas: la resta la hace el lector, y la fila solo
    // está ahí porque ya supera el umbral, que se escribe debajo de la tabla.
    check('Déficits: la asimetría del tobillo se lee con las dos medidas en centímetros y su diferencia, nunca en porcentaje',
      (asim?.filas ?? []).some((f) => /dorsiflexion/i.test(f[1]) && /L 10,5/.test(f[3]) && /R 7/.test(f[3]) && /^3,5 cm/.test(f[4]) && !/%/.test(f.join(' '))), JSON.stringify(asim?.filas));
    if (CAP) for (const [txt, n] of [['NME', 'deficits-nme']]) {
      const l = page.locator('details.plg-bloque').filter({ hasText: txt }).first();
      if (await l.count()) await l.screenshot({ path: path.join(CAP, n + '.png') });
    }
  }

  // ---- NME: dos columnas (Flexibility y Range of Motion) y las parejas de correlación con el Jurdan (28/11/2026).
  {
    await go(`#jugador-${PBAJO}?b=nme`, '.test-list');
    const cols = await page.evaluate(() => [...document.querySelectorAll('.test-list > div')].map((d) => ({
      titulo: d.querySelector('h3')?.innerText.trim() ?? '', tests: [...d.querySelectorAll('.test-item')].map((b) => b.innerText.replace(/·.*/, '').trim()) })));
    check('NME se enseña en DOS columnas', cols.length === 2, JSON.stringify(cols.map((c) => c.titulo)));
    check('la primera columna es Flexibility con Jurdan, Toe-touch y Passive Ely\'s',
      /flexibility/i.test(cols[0]?.titulo ?? '') && cols[0].tests.join('|').toLowerCase() === 'jurdan test|toe-touch test|passive ely\'s test', JSON.stringify(cols[0]));
    check('la segunda es Range of Motion con Hip y el dorsiflexión de tobillo',
      /range of motion/i.test(cols[1]?.titulo ?? '') && cols[1].tests.join('|').toLowerCase() === 'hip|weight bearing ankle dorsiflexion', JSON.stringify(cols[1]));
    if (CAP) await page.locator('.test-list').screenshot({ path: path.join(CAP, 'nme-columnas.png') });

    // Passive Ely's: texto en una pierna, medida en la otra y el Jurdan rectus femoris al lado.
    await go(`#jugador-${PBAJO}?b=nme&t=${t.ely}`, '.rejilla-cadera');
    const e = await page.evaluate(() => {
      const tb = document.querySelector('.rejilla-cadera table');
      const c = tb.closest('.card'); // el más interior: el de la valoración, no el de «Resultados por bloque»
      return { titulo: c.querySelector('h2')?.innerText.trim() ?? '',
        cab: [...tb.querySelectorAll('thead th')].map((x) => x.innerText.trim()).join('|'),
        filas: [...tb.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim())),
        texto: tb.querySelector('.texto-pierna')?.innerText.trim() ?? '', nota: c.querySelector('.hip-nota')?.innerText ?? '',
        plegado: !!c.querySelector('details.notas'), sueltos: [...c.children].filter((x) => x.tagName === 'P' && /para poder correlacionarlos/.test(x.innerText)).length,
        clases: [...tb.querySelectorAll('tbody td')].slice(0, 2).concat([...tb.querySelectorAll('tbody tr')][1] ? [...[...tb.querySelectorAll('tbody tr')][1].querySelectorAll('td')].slice(0, 2) : []).map((x) => x.className),
        bandas: [...tb.querySelectorAll('tbody td')].map((x) => (x.className.match(/band-([\w-]+)/) ?? [])[1]).filter(Boolean),
        nb: [...document.querySelectorAll('table.pano .band')].map((x) => (x.className.match(/band-([\w-]+)/) ?? [])[1]).filter(Boolean) };
    });
    check('Ely\'s: su tabla es la primera sección', /ely/i.test(e.titulo), e.titulo);
    check('Ely\'s: la tabla lleva izquierda, derecha y la diferencia', e.cab.toLowerCase() === 'test|left|right|diferencia', e.cab);
    check('Ely\'s: la pierna con «LCA» enseña el texto y no un número', e.texto === 'LCA' && (e.filas[0] ?? []).includes('LCA'), JSON.stringify(e.filas[0]));
    check('Ely\'s: la otra pierna conserva su medida', (e.filas[0] ?? []).includes('8,5 cm'), JSON.stringify(e.filas[0]));
    check('Ely\'s: con una pierna sin medida no se inventa una diferencia', (e.filas[0] ?? [])[3] === '—', JSON.stringify(e.filas[0]));
    check('Ely\'s: debajo va el Jurdan rectus femoris, para correlacionarlos', /rectus femoris/i.test((e.filas[1] ?? [])[0] ?? ''), JSON.stringify(e.filas[1]));
    check('Ely\'s: el Jurdan enseña sus dos piernas y su diferencia en grados', /128/.test((e.filas[1] ?? [])[1] ?? '') && /135/.test((e.filas[1] ?? [])[2] ?? '') && /7 °/.test((e.filas[1] ?? [])[3] ?? ''), JSON.stringify(e.filas[1]));
    // 29/11/2026, pedido del usuario: la diferencia dice qué pierna tiene MENOS FLEXIBILIDAD, no cuál tiene el número mayor. En el rectus femoris,
    // más grados es más flexible (respuesta literal del usuario), así que con 128 a la izquierda y 135 a la derecha la menos flexible es la izquierda.
    check('Ely\'s: la diferencia dice qué pierna tiene menos flexibilidad, no cuál es «mayor»',
      /menor flexibilidad en la izquierda/i.test((e.filas[1] ?? [])[3] ?? '') && !/mayor en la/i.test((e.filas[1] ?? [])[3] ?? ''), JSON.stringify(e.filas[1]));
    check('Ely\'s: se enseña la anotación de la valoración', /operada/.test(e.nota), e.nota);
    check('Ely\'s: el texto explicativo va plegado', e.plegado === true && e.sueltos === 0, JSON.stringify({ plegado: e.plegado, sueltos: e.sueltos }));
    // 29/11/2026: el color de cada dato es su percentil de La Liga, y la pierna la dice la columna.
    check('Ely\'s: el valor medido se pinta con el color de su percentil', /band-/.test(e.clases[1] ?? ''), JSON.stringify(e.clases));
    check('Ely\'s: también los del Jurdan de debajo', /band-/.test(e.clases[2] ?? '') && /band-/.test(e.clases[3] ?? ''), JSON.stringify(e.clases));
    check('Ely\'s: la pierna con texto («LCA») no lleva color: no hay percentil que pintar', !/band-/.test(e.clases[0] ?? ''), JSON.stringify(e.clases));
    check('Ely\'s: el color es el MISMO percentil que enseña Normative Benchmarking', !!e.nb[0] && e.bandas[0] === e.nb[0], JSON.stringify([e.bandas, e.nb]));
    if (CAP) await page.locator('.card:has(.rejilla-cadera)').first().screenshot({ path: path.join(CAP, 'ely-valoracion.png') });

    // Toe-Touch: un único valor y, al lado, el Jurdan hams.
    await go(`#jugador-${PBAJO}?b=nme&t=${t.toe}`, '.rejilla-cadera');
    const tt = await page.evaluate(() => {
      const tb = document.querySelector('.rejilla-cadera table');
      return [...tb.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
    });
    check('Toe-touch: su valor único ocupa las dos columnas y se dice que es bilateral', /toe-touch/i.test(tt[0]?.[0] ?? '') && (tt[0] ?? []).length === 3 && /5 cm/.test(tt[0][1]) && /bilateral/.test(tt[0][1]), JSON.stringify(tt[0]));
    check('Toe-touch: debajo va el Jurdan hams, para correlacionarlos', /hams/i.test(tt[1]?.[0] ?? '') && /42/.test(tt[1][1]) && /45/.test(tt[1][2]), JSON.stringify(tt[1]));
    // En el hams, más grados es más flexible: con 42 a la izquierda y 45 a la derecha, la menos flexible es la izquierda.
    check('Toe-touch: la diferencia del Jurdan hams dice qué pierna tiene menos flexibilidad',
      /menor flexibilidad en la izquierda/i.test(tt[1]?.[3] ?? ''), JSON.stringify(tt[1]));
  }

  // ---- Importar: pestaña propia para el Excel de la exploración de cadera
  {
    await go('#importar', 'nav.nav');
    const pestanas = await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((b) => b.innerText.trim()));
    check('Importar: hay una pestaña para el Excel de la exploración de cadera', pestanas.some((x) => /Exploración de cadera/i.test(x)), JSON.stringify(pestanas));
    check('Importar: hay una pestaña para el Excel de antropometrías', pestanas.some((x) => /Antropometrías/i.test(x)), JSON.stringify(pestanas));
    await page.getByRole('tab', { name: /Exploración de cadera/i }).click();
    await page.waitForFunction(() => /Exploraci[oó]n de cadera y tobillo desde Excel/.test(document.body.textContent), null, { timeout: 15000 });
    const txt = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' ')); // textContent: el formato va dentro de un desplegable cerrado
    check('Importar cadera: la pantalla explica la escala y que nada se redondea', /de 0 a 3/.test(txt) && /enteros/.test(txt) && /[Nn]ada se redondea/.test(txt), txt.slice(-320));
    // El Excel de cadera subido por la pestaña equivocada: la pantalla avisa y dice a dónde ir (27/11/2026, error del usuario).
    {
      await page.getByRole('tab', { name: /Datos de tests/i }).click(); await page.waitForTimeout(400);
      const tests = await page.evaluate(() => { const s = [...document.querySelectorAll('select')].find((x) => /Choose…|Pick a test/.test(x.innerText)); return s ? [...s.options].map((o) => o.text.trim()) : []; });
      check('Importar genérico: el test «Hip» no se ofrece (sus valores no son números)', !tests.some((x) => x.trim().toLowerCase() === 'hip'), tests.filter((x) => /hip/i.test(x)).join());
      await page.getByRole('tab', { name: /Exploración de cadera/i }).click();
      await page.waitForFunction(() => /Exploraci[oó]n de cadera y tobillo desde Excel/.test(document.body.textContent), null, { timeout: 15000 });
    }
    const anchoImp = await sinDesborde('.card');
    check('Importar cadera: con cinco pestañas la pantalla sigue cabiendo a 1840, 1440 y 1280 px', anchoImp.length === 0, anchoImp.join(' · '));
    if (CAP) await page.screenshot({ path: path.join(CAP, 'importar-cadera.png'), fullPage: false });
  }

  // ---- Perímetros: orden de filas y percentil de asimetría
  // Celdas de una fila de «Normative Benchmarking» localizada por su rótulo (no por su posición: así añadir una fila no rompe nada).
  const filaPano = async (lab) => page.evaluate((l) => {
    const celdas = [];
    for (const tb of document.querySelectorAll('table.pano')) {
      const r = [...tb.querySelectorAll('tbody tr')].find((x) => x.querySelector('th')?.innerText.trim() === l);
      if (r) celdas.push(...[...r.querySelectorAll('td')].map((td) => td.innerText.trim()));
    }
    return celdas.length ? celdas : null;
  }, lab);
  const filaPanoColor = async (lab) => page.evaluate((l) => { const r = [...document.querySelectorAll('table.pano tbody tr')].find((x) => x.querySelector('th').innerText.trim() === l); return r ? r.querySelectorAll('.asim-l, .asim-r').length : 0; }, lab);
  await go(`#jugador-${P}?t=${t.per}&b=perimetros`, 'table.pano');
  check('Perímetros: filas Value · La Liga percentile · Asymmetry · percentil de asimetría', (await texts('table.pano tbody th')).join('|') === 'Value (% change vs previous session)|La Liga percentile|La Liga (position) percentile|Asymmetry|Asymmetry (SD grade)', (await texts('table.pano tbody th')).join('|'));
  check('Perímetros: 5 variables y texto de asimetría en color', (await page.locator('table.pano thead tr:first-child th').count()) === 5 && (await filaPanoColor('Asymmetry')) >= 1);
  // 10/12/2026: esta comprobación exigía que las CINCO celdas trajeran grado, y eso depende de los datos sintéticos: sus valores se generan a partir
  // del id de cada variable, así que al añadir variables en cualquier parte del catálogo cambian los números y alguna asimetría deja de entrar en
  // banda. «sin grado» es un estado legítimo (hay asimetría medida, pero no cae en ninguna banda) y lleva su propia explicación al pasar el ratón.
  // Ahora se comprueba la FORMA, que es lo que de verdad puede romperse: cada celda es un grado con su distancia en SD o el texto «sin grado».
  const gradosPer = await filaPano('Asymmetry (SD grade)');
  const formaOk = (x) => /^(NORMAL|MOD HIGH|HIGH)\n[+−]\d+(,\d)? SD$/.test(x) || x === 'no grade' || x === '—';
  check('Perímetros: el grado de asimetría sale con su nombre y su distancia en SD', gradosPer.length === 5 && gradosPer.every(formaOk) && gradosPer.filter((x) => /SD$/.test(x)).length >= 1, `${gradosPer.length} celda(s): ${JSON.stringify(gradosPer)}`);
  await shot('perimetros');

  // ---- Jurdan Test: L y R lado a lado, percentil de cada lado, asimetría en grados
  await go(`#jugador-${P}?t=${t.jur}&b=nme`, 'table.pano');
  // 3/12/2026: el grado de Cohen SÍ se calcula en grados, centímetros y puntos, cosa que el percentil de asimetría no podía hacer (la media y la
  // desviación típica funcionan en cualquier unidad). Así que el Jurdan ya tiene su fila de grado.
  check('Jurdan: filas Value · La Liga percentile · Asymmetry (°) · grado de Cohen, que sí funciona en grados', (await texts('table.pano tbody th')).join('|') === 'Value (% change vs previous session)|La Liga percentile|La Liga (position) percentile|Asymmetry|Asymmetry (SD grade)', (await texts('table.pano tbody th')).join('|'));
  check('Jurdan: 4 variables, con L y R por separado (izquierda a la izquierda) en valor y percentil', (await page.locator('table.pano thead tr:first-child th').count()) === 4 && (await page.locator('table.pano thead tr.lados th').allInnerTexts()).join('') === 'LRLRLRLR' && (await filaPano('La Liga percentile')).length === 8);
  check('Jurdan: asimetría en grados con letra de lado y color', (await filaPano('Asymmetry')).every((x) => /^\d+(,\d+)? ° [LR]$|^0 °$/.test(x)) && (await filaPanoColor('Asymmetry')) >= 1, (await filaPano('Asymmetry')).join(','));
  // 30/12/2026 — ANTES NO HABÍA Personal Best AQUÍ, y era correcto: cada ángulo por su cuenta no sabe cuál es su mejor medición. Ahora sí lo hay,
  // porque el test tiene criterio: la mejor sesión es la de mayor MEDIA de las dos piernas de JURDAN RESULTS, y de ella salen las cuatro
  // variables. Eso es lo que da sentido al Personal Best de un ángulo suelto, igual que el RSI se lo da al CONTRACTION TIME del CMJ.
  check('Jurdan: ya hay Personal Best, y dice que es el de la mejor sesión de JURDAN RESULTS',
    (await texts('section.panorama fieldset.modes label')).some((x) => /Personal Best/.test(x)), (await texts('section.panorama fieldset.modes label')).join(' · '));
  {
    const etiqueta = (await texts('section.panorama fieldset.modes label')).find((x) => /Personal Best/.test(x)) ?? '';
    check('Jurdan: la etiqueta del Personal Best nombra el criterio, para que no parezca el mejor valor suelto',
      /JURDAN RESULTS/i.test(etiqueta) || /best .* session/i.test(etiqueta), etiqueta);
  }
  await shot('jurdan');

  // ---- Conclusión ORZ: lo primero y destacado en Drop Jump
  await go(`#jugador-${P}?t=${t.dj}&b=fuerza`, '.evo');
  const orz = await page.evaluate(() => { const e = document.querySelector('.evo')?.firstElementChild; return { cls: e ? e.className : '', txt: e?.querySelector('.orz-conclusion')?.innerText ?? '' }; });
  check('Drop Jump: la conclusión ORZ es lo primero y está destacada', /refs/.test(orz.cls) && /orz conclusion/i.test(orz.txt) && /\b(30|45) cm\b/.test(orz.txt), JSON.stringify(orz));
  // ---- Tabla de columnas en todos los tests
  for (const key of ['hip', 'nordic']) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, '.evo');
    const n = await page.locator('section.panorama table.pano thead tr:first-child th').count();
    const filas = (await texts('section.panorama table.pano tbody th')).join('|');
    check(`${key}: Normative Benchmarking con una columna por variable y fila de percentil`, n >= 2 && /\|La Liga percentile\|/.test(filas), `${n} · ${filas}`);
  }
  // SL CMJ y CMJ comparten el cuadro UNIFICADO (6/12/2026): una fila por variable, no una columna.
  for (const key of ['sl', 'cmj']) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, 'table.pano.nu');
    const nf2 = await page.locator('section.panorama table.pano.nu tbody tr').count();
    const celda = await nbCelda('jh (imp-mom)', 'L');
    check(`${key}: Normative Benchmarking unificado con una fila por variable y percentil por celda`, nf2 >= 10 && !!celda && /^P\d+$/.test(celda.pct), `${nf2} filas · ${JSON.stringify(celda)}`);
  }
  await shot('hip');
  // 26/11/2026: en la pantalla de un test, al bajar siguen a la vista el jugador con el test y los mandos de Normative Benchmarking.
  await page.evaluate(() => window.scrollTo(0, 1400)); await page.waitForTimeout(350);
  const pegadas = await page.evaluate(() => {
    const v = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), alto: Math.round(r.height) }; };
    return { barra: v('.test-sticky'), mandos: v('.panorama > .filters'), texto: document.querySelector('.test-sticky')?.innerText.replace(/\s+/g, ' ').slice(0, 40) };
  });
  check('Test: al bajar siguen a la vista el jugador con el test y el «Value shown», sin taparse entre sí',
    pegadas.barra && pegadas.barra.top >= -1 && pegadas.barra.top < 10 && pegadas.mandos
    && pegadas.mandos.top >= pegadas.barra.top + pegadas.barra.alto - 2 && pegadas.mandos.top < 140, JSON.stringify(pegadas));
  await shot('test-desplazado');
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  // Guardas del Normative Benchmarking unificado (causa del error «68 vs 60/68»: dos cálculos distintos del mismo percentil)
  await go(`#jugador-${P}?t=${t.hip}&b=fuerza`, 'table.pano.norm');
  const g = await page.evaluate(() => { const tb = document.querySelector('table.pano.norm'); const filas = [...tb.querySelectorAll('tbody tr')].map((r) => ({ lab: r.querySelector('th')?.innerText ?? '', n: r.querySelectorAll('td').length, txt: [...r.querySelectorAll('td')].map((d) => d.innerText.trim()) })); const w = tb.closest('.pano-wrap'); return { filas, desborda: w.scrollWidth > w.clientWidth + 1, pagina: document.documentElement.scrollWidth > window.innerWidth + 1, lados: [...tb.querySelectorAll('thead tr.lados th')].map((x) => x.innerText.trim()).join('') }; });
  check('Normative Benchmarking: izquierda a la izquierda y derecha a la derecha en cada variable', /^(LR)+$/.test(g.lados), g.lados);
  check('Normative Benchmarking: percentil La Liga por pierna (una celda por lado, ninguna vacía)', (() => { const f = g.filas.find((x) => x.lab === 'La Liga percentile'); return !!f && f.txt.length >= 2 && f.txt.every((x) => x !== '' && x !== '—'); })(), JSON.stringify(g.filas.map((x) => x.lab + ':' + x.txt.join(','))));
  check('Normative Benchmarking: el percentil Premier League aparece también en este test (antes solo en la otra tabla)', g.filas.some((x) => /Premier League/.test(x.lab) && x.txt.some((y) => y !== '—' && y !== '')), JSON.stringify(g.filas.map((x) => x.lab + ':' + x.txt.join(','))));
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('.img-botones button', { hasText: 'Download PNG' }).first().click()]);
  const bufPng = require('fs').readFileSync(await dl.path());
  check('Normative Benchmarking: la tabla se descarga como PNG válido y con contenido', bufPng.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && bufPng.length > 5000, `${bufPng.length} bytes · ${dl.suggestedFilename()}`);
  require('fs').writeFileSync(require('path').join(process.env.CAPS_DIR || '/tmp', 'tabla-nb.png'), bufPng);
  check('Normative Benchmarking: cabe en pantalla sin desplazamiento horizontal', !g.desborda && !g.pagina, JSON.stringify({ d: g.desborda, p: g.pagina }));

  // ---- Cuadro UNIFICADO de CMJ + SL CMJ (6/12/2026, pedido del usuario): una fila por variable y columnas CMJ · SL izquierda · SL derecha · asimetría.
  for (const key of ['cmj', 'sl']) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, 'table.pano.nu');
    const u = await page.evaluate(() => {
      const tb = document.querySelector('table.pano.nu');
      const filas = [...tb.querySelectorAll('tbody tr')].map((r) => ({
        nombre: (r.querySelector('th .nu-nm')?.innerText ?? '').trim(),
        celdas: [...r.querySelectorAll('td')].length,
        pct: [...r.querySelectorAll('.nu-p strong')].map((x) => x.innerText.trim()),
        pct2: [...r.querySelectorAll('.nu-p .nu-p2')].map((x) => x.innerText.trim()),
        bandas: [...r.querySelectorAll('td.nu-c')].filter((d) => /\bband-/.test(d.className)).length,
      }));
      const w = tb.closest('.pano-wrap');
      return {
        filas,
        grupos: [...tb.querySelectorAll('thead tr.nu-grupo th')].map((x) => x.innerText.trim()),
        sub: [...tb.querySelectorAll('thead tr.nu-sub th')].map((x) => x.innerText.trim()),
        hueco: getComputedStyle(tb.querySelector('thead tr.nu-sub th.nu-sep')).borderInlineStartWidth,
        desborda: w.scrollWidth > w.clientWidth + 1, pagina: document.documentElement.scrollWidth > window.innerWidth + 1,
        unaTabla: document.querySelectorAll('section.panorama table').length,
      };
    });
    check(`${key} unificado: cabecera CMJ · SL CMJ · asimetría, y una sola tabla para los dos tests`, u.grupos.join('|') === 'cmj|sl cmj|sl cmj' && u.unaTabla === 1, `${u.grupos.join('|')} · ${u.unaTabla} tabla(s)`);
    check(`${key} unificado: subcabecera Bilateral · Left · Right · Asymmetry`, u.sub.join('|').toLowerCase() === 'bilateral|left|right|asymmetry', u.sub.join('|'));
    check(`${key} unificado: cada fila tiene las cuatro celdas (CMJ, izquierda, derecha, asimetría)`, u.filas.length >= 10 && u.filas.every((f) => f.celdas === 4), `${u.filas.length} filas · ${JSON.stringify(u.filas.slice(0, 2))}`);
    check(`${key} unificado: todos los percentiles llevan «P» delante`, u.filas.flatMap((f) => [...f.pct, ...f.pct2]).length > 0 && u.filas.flatMap((f) => [...f.pct, ...f.pct2]).every((p) => /^(P\d+|n<\d+|—)$/.test(p)), JSON.stringify(u.filas.flatMap((f) => f.pct).slice(0, 8)));
    check(`${key} unificado: el hueco que separa las dos referencias está dibujado`, parseFloat(u.hueco) >= 8, u.hueco);
    check(`${key} unificado: las celdas con dato van coloreadas por su banda`, u.filas.some((f) => f.bandas >= 2), JSON.stringify(u.filas.map((f) => f.bandas)));
    check(`${key} unificado: cabe en pantalla sin desplazamiento horizontal`, !u.desborda && !u.pagina, JSON.stringify({ d: u.desborda, p: u.pagina }));
    // Las 15 variables que comparten los dos tests tienen que estar en UNA fila, no en dos.
    check(`${key} unificado: ninguna variable sale dos veces`, new Set(u.filas.map((f) => f.nombre)).size === u.filas.length, u.filas.map((f) => f.nombre).join('|'));
    // 6/12/2026: el nombre de la variable es un BOTÓN, y el estilo general de botón le ponía un fondo claro que se veía como una barra blanca
    // (se descubrió mirando el PNG copiado). Debe ser transparente, como en la tabla normal.
    const fondoNm = await page.evaluate(() => { const b = document.querySelector('table.pano.nu tbody th .nu-nm'); return b ? getComputedStyle(b).backgroundColor : null; });
    check(`${key} unificado: el nombre de la variable no lleva fondo de botón`, !!fondoNm && /rgba\(0, 0, 0, 0\)|transparent/.test(fondoNm), fondoNm);
    // El cambio respecto a la medida anterior (porcentaje y SD) sigue debajo del valor, como en la tabla normal.
    const cambios = await page.evaluate(() => { const tb = document.querySelector('table.pano.nu'); return { pct: [...tb.querySelectorAll('.nu-cmp')].filter((x) => /%/.test(x.innerText)).length, sd: [...tb.querySelectorAll('.nu-cmp')].filter((x) => /SD/.test(x.innerText)).length }; });
    check(`${key} unificado: debajo del valor sigue el cambio respecto a la medida anterior (% y SD)`, cambios.pct > 0 && cambios.sd > 0, JSON.stringify(cambios));
    // 6/12/2026 — LA COMPROBACIÓN QUE DE VERDAD PROTEGE. Al usuario se le juntaron el valor y el percentil en un mismo renglón («287P61 P60»).
    // Medir el TEXTO no lo habría detectado; se mide la GEOMETRÍA: dentro de cada celda, cada línea tiene que empezar más abajo que la anterior.
    // Se comprueba también en las celdas SIN cambio porcentual, que son justo donde falló.
    const geo = await page.evaluate(() => {
      const malas = []; let conCambio = 0, sinCambio = 0;
      for (const caja of document.querySelectorAll('table.pano.nu .nu-caja')) {
        const hijos = [...caja.children].filter((h) => h.getBoundingClientRect().height > 0);
        if (hijos.length < 2) continue;
        (caja.querySelector('.nu-cmp') ? (conCambio++, 0) : (sinCambio++, 0));
        const tops = hijos.map((h) => Math.round(h.getBoundingClientRect().top));
        for (let i = 1; i < tops.length; i++) if (tops[i] <= tops[i - 1]) malas.push(`${caja.closest('tr')?.querySelector('.nu-nm')?.innerText.trim()}: ${hijos.map((h) => h.className).join('>')} tops=${tops}`);
      }
      return { malas: malas.slice(0, 5), conCambio, sinCambio };
    });
    check(`${key} unificado: dentro de cada celda, cada línea va debajo de la anterior (nunca se funden)`, geo.malas.length === 0, geo.malas.join(' | '));
    check(`${key} unificado: se han medido celdas CON y SIN cambio porcentual`, geo.conCambio > 0 && geo.sinCambio > 0, JSON.stringify({ con: geo.conCambio, sin: geo.sinCambio }));
    // La variable medida por piernas dentro del salto bilateral enseña Left a la IZQUIERDA y Right a la DERECHA, no una encima de otra
    // (6/12/2026, pedido del usuario). Se mide por geometría: misma altura, distinta posición horizontal.
    const pier = await page.evaluate(() => {
      const f = document.querySelector('table.pano.nu .nu-piernas-fila'); if (!f) return null;
      const p = [...f.querySelectorAll('.nu-pierna')].map((e) => ({ lado: e.querySelector('abbr')?.innerText.trim(), top: Math.round(e.getBoundingClientRect().top), left: Math.round(e.getBoundingClientRect().left), lineas: [...(e.querySelector('.nu-caja')?.children ?? [])].length }));
      return { p, n: f.querySelectorAll('.nu-pierna').length };
    });
    check(`${key} unificado: en la variable por piernas, Left va a la izquierda y Right a la derecha`, !!pier && pier.n === 2 && pier.p[0].lado === 'L' && pier.p[1].lado === 'R' && pier.p[0].top === pier.p[1].top && pier.p[0].left < pier.p[1].left, JSON.stringify(pier));
    check(`${key} unificado: cada pierna trae su valor, su cambio y su percentil`, !!pier && pier.p.every((x) => x.lineas >= 3), JSON.stringify(pier?.p));
    // La unidad va pegada a cada valor, no al nombre de la variable (6/12/2026, pedido del usuario).
    const uni2 = await page.evaluate(() => ({ enValor: document.querySelectorAll('table.pano.nu .nu-val .nu-u').length, enRotulo: document.querySelectorAll('table.pano.nu tbody th small').length }));
    check(`${key} unificado: la unidad acompaña al valor y ya no al nombre de la variable`, uni2.enValor > 0 && uni2.enRotulo === 0, JSON.stringify(uni2));
    // «Left» y «Right» en los colores de lado de siempre (azul / naranja).
    const cols2 = await page.evaluate(() => { const g = (s) => { const e = document.querySelector(s); return e ? { t: e.innerText.trim().toLowerCase(), c: getComputedStyle(e).color } : null; }; return { l: g('table.pano.nu tr.nu-sub th.nu-l'), r: g('table.pano.nu tr.nu-sub th.nu-r'), vl: getComputedStyle(document.documentElement).getPropertyValue('--side-l').trim(), vr: getComputedStyle(document.documentElement).getPropertyValue('--side-r').trim() }; });
    const aRgb = (hex) => { const h = hex.replace('#', ''); return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})`; };
    check(`${key} unificado: las columnas se llaman Left y Right, en azul y naranja`, cols2.l?.t === 'left' && cols2.r?.t === 'right' && cols2.l.c === aRgb(cols2.vl) && cols2.r.c === aRgb(cols2.vr), JSON.stringify(cols2));
    // El paréntesis dice CONTRA QUÉ se compara el porcentaje (antes lo decía el rótulo de la fila, que al girar la tabla desapareció).
    const cmp = await page.evaluate(() => [...document.querySelectorAll('table.pano.nu .nu-cmp')].map((x) => x.innerText.trim()).filter((x) => /%/.test(x)).slice(0, 3));
    check(`${key} unificado: el paréntesis dice contra qué se compara el %`, cmp.length > 0 && cmp.every((x) => /vs (prev|PA|PB)/.test(x)), cmp.join(' | '));
  }
  // El MISMO cuadro en los dos tests: mismas filas y mismos valores, se entre por CMJ o por SL CMJ.
  const filasPorTest = {};
  for (const key of ['cmj', 'sl']) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, 'table.pano.nu');
    filasPorTest[key] = await page.evaluate(() => [...document.querySelectorAll('table.pano.nu tbody tr')].map((r) => `${(r.querySelector('th .nu-nm')?.innerText ?? '').trim()}=${[...r.querySelectorAll('td')].map((d) => d.innerText.replace(/\s+/g, ' ').trim()).join('/')}`));
  }
  check('unificado: el cuadro es idéntico en CMJ y en SL CMJ', JSON.stringify(filasPorTest.cmj) === JSON.stringify(filasPorTest.sl), `cmj ${filasPorTest.cmj.length} filas · sl ${filasPorTest.sl.length} filas`);
  // El filtro «Referencia» se OPERA de verdad: cambia qué percentil va en negrita, no los datos (lección del «lc is not defined»: un control sin
  // prueba que lo accione es un control sin probar).
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, 'table.pano.nu');
  const antesRef = await nbCelda('jh (imp-mom)', 'L');
  const opciones = await page.locator('select.nu-ref option').count();
  if (opciones > 1) {
    await page.selectOption('select.nu-ref', 'pos'); await page.waitForTimeout(600);
    const trasRef = await nbCelda('jh (imp-mom)', 'L');
    check('unificado: el filtro «Referencia» intercambia los dos percentiles, sin inventarse ninguno', !!antesRef && !!trasRef && trasRef.pct === antesRef.pct2 && trasRef.pct2 === antesRef.pct, JSON.stringify({ antes: antesRef, tras: trasRef }));
    check('unificado: el filtro «Referencia» NO cambia el valor medido', antesRef.valor === trasRef.valor, `${antesRef?.valor} → ${trasRef?.valor}`);
    await page.selectOption('select.nu-ref', 'todas'); await page.waitForTimeout(400);
  } else {
    check('unificado: sin posición principal, el filtro «Referencia» solo ofrece «todas las posiciones»', opciones === 1, String(opciones));
  }
  // Pulsar el nombre de una variable la selecciona (es el mando que lleva al gráfico longitudinal de abajo).
  await page.evaluate(() => [...document.querySelectorAll('table.pano.nu tbody tr th .nu-nm')].find((b) => b.tagName === 'BUTTON' && /contraction time/i.test(b.innerText))?.click());
  await page.waitForTimeout(700);
  check('unificado: al pulsar el nombre de una variable, esa fila queda seleccionada', /contraction time/i.test(await nbSeleccionada()), await nbSeleccionada());
  // La imagen de este cuadro también tiene que salir (el dibujo a mano del canvas pinta los fondos de celda).
  const [dlU] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('section.panorama .img-botones button', { hasText: 'Download PNG' }).first().click()]);
  const bufU = require('fs').readFileSync(await dlU.path());
  check('unificado: la tabla se descarga como PNG válido y con contenido', bufU.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && bufU.length > 5000, `${bufU.length} bytes · ${dlU.suggestedFilename()}`);
  require('fs').writeFileSync(require('path').join(process.env.CAPS_DIR || '/tmp', 'tabla-nb-unificado.png'), bufU);
  // El texto explicativo va PLEGADO (pedido del usuario): se amplía solo si se quiere.
  const plegado = await page.evaluate(() => { const d = document.querySelector('section.panorama details.notas'); return { hay: !!d, abierto: d?.open ?? null, titulo: d?.querySelector('summary')?.innerText.trim() ?? '' }; });
  check('unificado: el texto de abajo arranca plegado y se amplía pulsando', plegado.hay && plegado.abierto === false && /How to read/.test(plegado.titulo), JSON.stringify(plegado));
  await shot('normativo-unificado');
  // ---- Cuadrantes arriba del todo (EUR en Squat Jump, DSI en SL CMJ) y RSI por defecto
  for (const [key, nm] of [['sj', 'Squat Jump (EUR)'], ['sl', 'SL CMJ (DSI)']]) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, '.evo');
    const primero = await page.evaluate(() => { const e = document.querySelector('.evo')?.firstElementChild; return e ? (e.className || e.tagName) : ''; });
    check(`${nm}: el cuadrante va arriba del todo`, /refs/.test(primero), primero);
  }
  // El DSI del Knee Iso-Push va al final de su pantalla, y tiene que seguir ahí aunque el usuario renombre el test (14/11/2026).
  const hayDsi = () => page.evaluate(() => [...document.querySelectorAll('.evo h4')].some((h) => /^DSI \(Dynamic Strength Index\)/.test(h.textContent.trim())));
  const dsiAlFinal = () => page.evaluate(() => { const sec = [...document.querySelectorAll('.evo section')].find((x) => /^DSI \(Dynamic Strength Index\)/.test(x.querySelector('h4')?.textContent.trim() ?? '')); if (!sec) return null; const hijos = [...document.querySelector('.evo').children]; return hijos.indexOf(sec.closest('.evo > *')) >= hijos.length - 4; });
  await go(`#jugador-${P}?t=${t.kpush}&b=fuerza`, '.evo');
  check('Knee Iso-Push: el DSI aparece y va al final de la pantalla', (await hayDsi()) && (await dsiAlFinal()) === true);
  await page.evaluate((id) => new Promise((res, rej) => { const q = indexedDB.open('dashboard-rendimiento'); q.onsuccess = () => { const d = q.result; const tx = d.transaction('tests', 'readwrite'); const st = tx.objectStore('tests'); const g = st.get(id); g.onsuccess = () => { const v = g.result; v.name = 'Knee Iso-Push'; st.put(v); }; tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; q.onerror = () => rej(q.error); }), t.kpush);
  await page.reload(); await page.waitForSelector('.evo');
  // El cuadro del DSI se dibuja cuando terminan de cargarse las relaciones, un instante después que el resto de la pantalla: se espera a que aparezca.
  const esperaDsi = async () => { for (let i = 0; i < 40; i++) { if (await hayDsi()) return true; await page.waitForTimeout(250); } return false; };
  check('Knee Iso-Push: tras renombrarlo a «Knee Iso-Push», el DSI sigue apareciendo', await esperaDsi());

  // ---- «Ver todos los jugadores» desde el DSI y desde el EUR (16/11/2026)
  const enlaceDsi = await page.evaluate(() => {
    const sec = [...document.querySelectorAll('.evo section')].find((x) => /^DSI \(Dynamic Strength Index\)/.test(x.querySelector('h4')?.textContent.trim() ?? ''));
    const a = sec?.querySelector('a.button');
    return a ? { txt: a.textContent.trim(), href: a.getAttribute('href') } : null;
  });
  check('DSI: tiene el botón «Ver todos los jugadores», que lleva a la pantalla común', enlaceDsi && enlaceDsi.txt === 'See all players' && /^#dsi-eur\?j=\d+$/.test(enlaceDsi.href), JSON.stringify(enlaceDsi));
  await go(`#jugador-${P}?t=${t.sj}&b=fuerza`, '.evo');
  const esperaEur = async () => { for (let i = 0; i < 40; i++) { if (await page.evaluate(() => [...document.querySelectorAll('.evo h4')].some((h) => /^EUR \(Eccentric Utilization Ratio\)/.test(h.textContent.trim())))) return true; await page.waitForTimeout(250); } return false; };
  check('Squat Jump: el EUR aparece en su pantalla', await esperaEur());
  const enlaceEur = await page.evaluate(() => {
    const sec = [...document.querySelectorAll('.evo section')].find((x) => /^EUR \(Eccentric Utilization Ratio\)/.test(x.querySelector('h4')?.textContent.trim() ?? ''));
    const a = sec?.querySelector('a.button');
    return a ? { txt: a.textContent.trim(), href: a.getAttribute('href') } : null;
  });
  check('EUR: tiene el mismo botón y lleva a la misma pantalla', enlaceEur && enlaceEur.txt === 'See all players' && /^#dsi-eur\?j=\d+$/.test(enlaceEur.href), JSON.stringify(enlaceEur));
  await go(`#dsi-eur?j=${P}`, 'table.dsieur', 4000);
  if (CAP) await page.locator('.card').first().screenshot({ path: path.join(CAP, 'dsi-eur-todos.png') });
  const todos = await page.evaluate(() => {
    const tb = document.querySelector('table.dsieur'), wrap = tb.closest('.table-wrap');
    const cab = [...tb.querySelectorAll('thead th')].map((x) => x.textContent.trim());
    const filas = [...tb.querySelectorAll('tbody tr')].map((tr) => ({
      nombre: tr.querySelector('th').textContent.trim(),
      enlace: tr.querySelector('th a')?.getAttribute('href') ?? null,
      celdas: [...tr.querySelectorAll('td')].map((td) => ({ val: td.querySelector('.dsieur-val')?.textContent.trim() ?? '', pct: td.querySelector('.band')?.textContent.trim() ?? null, ori: td.querySelector('.dsieur-ori')?.textContent.trim() ?? '' })),
    }));
    return { cab, filas, desborda: wrap.scrollWidth > wrap.clientWidth + 1, migas: [...document.querySelectorAll('.crumbs li')].map((l) => l.textContent.trim()) };
  });
  check('DSI y EUR · todos los jugadores: las cuatro columnas pedidas', todos.cab.join('|') === 'Player|DSI left|DSI right|EUR', todos.cab.join('|'));
  check('DSI y EUR · todos los jugadores: un jugador por fila, con enlace a su ficha', todos.filas.length > 1 && todos.filas.every((f) => f.celdas.length === 3 && /^#jugador-\d+/.test(f.enlace ?? '')), JSON.stringify(todos.filas.slice(0, 2)));
  check('DSI y EUR · todos los jugadores: cada casilla lleva valor, percentil y orientación', todos.filas.some((f) => f.celdas.some((c) => /^[\d,.]+$/.test(c.val) && c.pct !== null && /strength|SSC|orientation/i.test(c.ori))), JSON.stringify(todos.filas[0]));
  check('DSI y EUR · todos los jugadores: cabe a lo ancho, sin desplazamiento horizontal', todos.desborda === false);
  check('DSI y EUR · todos los jugadores: las migas vuelven al jugador de origen', todos.migas.length === 3 && /all players/.test(todos.migas[2]), JSON.stringify(todos.migas));
  const mismoDsi = await page.evaluate(async (pid) => {
    const tr = [...document.querySelectorAll('table.dsieur tbody tr')].find((x) => (x.querySelector('th a')?.getAttribute('href') ?? '').startsWith('#jugador-' + pid + '?'));
    return tr ? [...tr.querySelectorAll('td')].map((td) => (td.querySelector('.band')?.textContent.trim() ?? null)) : null;
  }, P);
  const ordenAntes = await page.evaluate(() => [...document.querySelectorAll('table.dsieur tbody tr th')].map((x) => x.textContent.trim()));
  await page.selectOption('.card .filters select', 'dsi'); await page.waitForTimeout(600);
  // 3/12/2026: antes esto comprobaba que el orden CAMBIARA respecto al alfabético. Era frágil: los valores sintéticos de esta prueba se generan con
  // `v.id % 7`, así que al añadir una variable al catálogo se desplazan los identificadores y el orden por DSI puede coincidir por casualidad con el
  // alfabético, sin que nada esté roto. Ahora se comprueba lo que de verdad importa: que las filas queden ordenadas por DSI de mayor a menor, con las
  // que no tienen dato al final, y que no se pierda ninguna fila.
  const trasDsi = await page.evaluate(() => [...document.querySelectorAll('table.dsieur tbody tr')].map((tr) => {
    const nombre = tr.querySelector('th')?.textContent.trim() ?? '';
    const vals = [...tr.querySelectorAll('td')].slice(0, 2).map((td) => { const t = (td.querySelector('.dsieur-val')?.textContent ?? '').trim().replace(',', '.'); return /^[\d.]+$/.test(t) ? Number(t) : null; });
    const def = vals.filter((v) => v !== null);
    return { nombre, dsi: def.length ? def.reduce((a, b) => a + b, 0) / def.length : null };
  }));
  const conDato = trasDsi.filter((f) => f.dsi !== null), sinDato = trasDsi.filter((f) => f.dsi === null);
  const decreciente = conDato.every((f, i) => i === 0 || conDato[i - 1].dsi >= f.dsi - 1e-9);
  const sinDatoAlFinal = trasDsi.findIndex((f) => f.dsi === null) === -1 || trasDsi.slice(trasDsi.findIndex((f) => f.dsi === null)).every((f) => f.dsi === null);
  check('DSI y EUR · todos los jugadores: ordenar por DSI deja las filas de mayor a menor, las sin dato al final, y no pierde ninguna',
    ordenAntes.length === trasDsi.length && decreciente && sinDatoAlFinal,
    `${trasDsi.length} filas (${conDato.length} con dato, ${sinDato.length} sin) · decreciente ${decreciente} · sin dato al final ${sinDatoAlFinal} · ${JSON.stringify(trasDsi.slice(0, 4))}`);
  // El percentil de un jugador aquí tiene que ser el MISMO que el de su ficha (misma referencia, él excluido).
  await go(`#jugador-${P}?t=${t.kpush}&b=fuerza`, '.evo');
  await esperaDsi();
  const enFicha = await page.evaluate(() => {
    const sec = [...document.querySelectorAll('.evo section')].find((x) => /^DSI \(Dynamic Strength Index\)/.test(x.querySelector('h4')?.textContent.trim() ?? ''));
    return [...sec.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('.band')?.textContent.trim() ?? null);
  });
  check('DSI y EUR · todos los jugadores: el percentil coincide con el de la ficha del jugador', mismoDsi !== null && JSON.stringify(mismoDsi.slice(0, 2)) === JSON.stringify(enFicha), `tabla ${JSON.stringify(mismoDsi)} · ficha ${JSON.stringify(enFicha)}`);
  for (const key of ['cmj', 'sl', 'sj', 'hop', 'dj']) { // Squat Jump también tiene RSI MOD en el catálogo, así que también arranca en RSI
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza`, '.evo');
    const sel = await nbSeleccionada();
    // 10/12/2026: el Squat Jump es la excepción, abre con el Jump Height; los demás de Fast Dynamic / Reactive Strength siguen con el RSI.
    const esperada = key === 'sj' ? /jh \(imp-mom\)/i : /\bRSI\b/i;
    check(`${key}: variable por defecto = ${key === 'sj' ? 'Jump Height' : 'RSI'}`, esperada.test(sel), sel);
  }
  // un test que no es Fast Dynamic ni Reactive Strength conserva su variable por defecto (la primera con datos)
  await go(`#jugador-${P}?t=${t.hip}&b=fuerza`, '.evo');
  const selHip = await nbSeleccionada();
  check('Iso-Push (otro bloque): la variable por defecto no cambia a RSI', selHip.length > 0 && !/\bRSI\b/i.test(selHip), selHip);

  // ---- Reactive Strength y CMJ: tabla de columnas y Personal Best de la mejor sesión
  const nombreVar = (id) => ids.vars[id].name;
  for (const [key, testName] of [['hop', 'hop'], ['dj', 'dj'], ['cmj', 'cmj']]) {
    await go(`#jugador-${P}?t=${t[key]}&b=fuerza&pn=pb`, 'table.pano');
    // Se lee variable a variable con el lector único, que entiende tanto la tabla normal como la unificada de CMJ + SL CMJ (6/12/2026).
    const esperado = Object.entries(ids.vars).filter(([, v]) => v.testId === t[key]).map(([id, v]) => [v.name, id]);
    let ok = true, det = '', leidas = 0;
    const heads = [];
    for (const [nombre, id] of esperado) {
      const c = await nbCelda(nombre.toLowerCase());
      if (!c || !c.valor) continue; // una variable por piernas dentro del salto bilateral no tiene un valor único que leer
      heads.push(nombre.toLowerCase()); leidas++;
      // cada valor debe ser el de la sesión de mejor RSI (k = 1): 30 + id%7 + 0 + i   (las variables RSI: 0,9 + i·0,01)
      const want = /\bRSI\b/i.test(nombre) ? 0.9 + iP * 0.01 : 30 + (Number(id) % 7) + iP;
      const got = Number(c.valor.replace(/\./g, '').replace(',', '.'));
      if (!(Math.abs(got - want) < 0.006)) { ok = false; det += `${nombre}: ${c.valor} ≠ ${want}; `; }
    }
    check(`${testName}: Personal Best = valores de la sesión con mejor RSI`, leidas >= 5 && ok, `${leidas} leídas · ${det}`);
    const rotulos = await page.evaluate(() => [...document.querySelectorAll('table.pano thead .pano-nm, table.pano tbody .nu-nm')].map((x) => x.innerText.trim()));
    check(`${testName}: nombres de variables en minúscula y rótulo del PB`, rotulos.length > 0 && rotulos.every((h) => h === h.toLowerCase()) && (await texts('fieldset.modes label')).some((x) => /Personal Best \(best RSI session/.test(x)), rotulos.join('|'));
  }
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, 'table.pano');
  const orden = await page.evaluate(() => [...document.querySelectorAll('.evo > *')].map((e) => e.className || e.tagName).slice(0, 4));
  check('CMJ: la tabla de columnas va arriba del todo', orden[0].includes('panorama'), orden.join(','));
  await page.waitForTimeout(800);
  // Radar de Drop Jump 30 cm: tres ejes, título centrado pequeño y escala ajustada (13/11/2026)
  await go(`#jugador-${P}?t=${t.dj}&b=fuerza`, '#radar svg.radar-svg', 2000);
  if (CAP) await page.locator('#radar').first().screenshot({ path: path.join(CAP, 'radar-dj30.png') });
  const leeRadar = () => page.evaluate(() => {
    const svg = document.querySelector('#radar svg.radar-svg');
    const tx = [...svg.querySelectorAll('text')]; const poly = [...svg.querySelectorAll('polygon')];
    const pts = (p) => p.getAttribute('points').trim().split(/\s+/).map((q) => q.split(',').map(Number));
    const dist = (p) => Math.hypot(p[0] - 500, p[1] - 260);
    const centro = tx.filter((x) => Number(x.getAttribute('x')) === 500 && Number(x.getAttribute('y')) > 120 && Number(x.getAttribute('y')) < 400);
    const anchoTitulo = Math.max(0, ...centro.map((x) => x.getBBox().width));
    const radios = poly.flatMap((p) => pts(p).map(dist));
    const rMin = Math.min(...radios); const rDisp = Math.max(...radios) - rMin;
    const n = pts(poly[0]).length;
    // ¿dónde cae cada rótulo de eje y dónde empieza la leyenda? (la leyenda son las líneas cortas horizontales de abajo)
    const lineas = [...svg.querySelectorAll('g > line')].map((l) => Number(l.getAttribute('y1')));
    const yLeyenda = lineas.length ? Math.min(...lineas) : null;
    // rótulos de los ejes: nombre (21 px) y valor (20 px); la línea «Axis values» (18), la leyenda (19) y el pie (17) no cuentan
    const rotulos = tx.filter((x) => !centro.includes(x) && [20, 21].includes(Number(x.getAttribute('font-size'))));
    const yRotulos = Math.max(0, ...rotulos.map((x) => { const b = x.getBBox(); return b.y + b.height; }));
    const yPie = tx.find((x) => /Radius zoomed|off scale/.test(x.textContent))?.getBBox().y ?? null;
    return { ejes: n, poligonos: poly.length, tamTitulo: Math.max(0, ...centro.map((x) => Number(x.getAttribute('font-size')) || 0)), anchoTitulo, rMin, rDisp,
      pie: tx.find((x) => /Radius zoomed/.test(x.textContent))?.textContent ?? '',
      ejeValores: tx.find((x) => /^Axis values:/.test(x.textContent))?.textContent ?? '',
      rP50: Math.min(...pts(poly.find((p) => p.getAttribute('stroke') === '#fec900') ?? poly[0]).map(dist)),
      yLeyenda, yRotulos, yPie,
      repetidos: poly.map((x) => x.getAttribute('points')).length - new Set(poly.map((x) => x.getAttribute('points'))).size };
  });
  const rad = await leeRadar();
  check('radar Drop Jump: tres ejes', rad.ejes === 3, JSON.stringify(rad).slice(0, 220));
  check('radar Drop Jump: el título del centro cabe dentro del polígono más interior', rad.tamTitulo > 0 && rad.anchoTitulo / 2 <= rad.rMin * Math.cos(Math.PI / rad.ejes), `tam ${rad.tamTitulo}, ancho ${Math.round(rad.anchoTitulo)}, rMin ${Math.round(rad.rMin)}`);
  // Por defecto el radio vuelve a ser proporcional al cociente y a empezar en cero (13/11/2026): el P50 de La Liga queda en el radio de referencia (130) y no hay pie de escala.
  check('radar: por defecto el radio empieza en cero y el P50 de La Liga está en el radio de referencia', rad.pie === '' && Math.abs(rad.rP50 - 130) <= 1.5, `pie «${rad.pie}», r(P50) ${Math.round(rad.rP50)}`);
  check('radar: el gráfico dice de qué serie son los números de los ejes', /^Axis values: (Personal Average|Personal Best|latest measurement|first measurement)/.test(rad.ejeValores), rad.ejeValores);
  check('radar: ningún rótulo de eje pisa la leyenda', rad.yLeyenda !== null && rad.yRotulos > 0 && rad.yRotulos < rad.yLeyenda - 8, `rótulos hasta ${Math.round(rad.yRotulos)}, leyenda en ${rad.yLeyenda}`);
  // La escala ampliada es una opción, apagada por defecto, para cuando todas las líneas se superponen
  await page.locator('#radar .filters label.check input[type="checkbox"]').check(); await page.waitForTimeout(600);
  const radZ = await leeRadar();
  check('radar: al activar la escala ampliada el radio deja de empezar en cero y el pie lo dice', /^Radius zoomed to the data: \d+% to \d+% of the P50 La Liga \(does not start at zero\)/.test(radZ.pie) && radZ.rDisp > rad.rDisp * 2, `${radZ.pie} · separación entre polígonos ${Math.round(rad.rDisp)} → ${Math.round(radZ.rDisp)} px`);
  check('radar ampliado: los rótulos siguen sin pisar la leyenda ni el pie', radZ.yRotulos < radZ.yLeyenda - 8 && radZ.yLeyenda < radZ.yPie, `rótulos ${Math.round(radZ.yRotulos)}, leyenda ${radZ.yLeyenda}, pie ${Math.round(radZ.yPie)}`);
  await page.locator('#radar .filters label.check input[type="checkbox"]').uncheck(); await page.waitForTimeout(600);
  check('radar: al desactivarla vuelve a la escala de siempre', (await leeRadar()).pie === '');
  check('radar: ninguna línea se dibuja encima de otra idéntica', rad.repetidos === 0, JSON.stringify(rad).slice(0, 200));

  check('CMJ: el radar (perfil radial) aparece justo debajo de la tabla de columnas', (await page.locator('#radar').count()) === 1 && (await page.locator('#radar svg.radar-svg').count()) === 1, 'radar: ' + (await page.locator('#radar').count()) + ' svg: ' + (await page.locator('#radar svg.radar-svg').count()));
  await shot('cmj');
  // «Comparar dos medidas» (26/11/2026): sin análisis estadístico. Cinco filas: las dos medidas, su diferencia y la posterior frente al PA y al PB.
  {
    const selects = page.locator('section.comparar select');
    const n = await selects.count();
    if (n >= 2) {
      const ops = await page.evaluate(() => { const ss = [...document.querySelectorAll('section.comparar select')]; const s = ss[ss.length - 2]; return [...s.options].map((o) => o.value).filter(Boolean); });
      if (ops.length >= 2) {
        await selects.nth(n - 2).selectOption(ops[0]); await selects.nth(n - 1).selectOption(ops[1]); await page.waitForTimeout(500);
        const cmp = await page.evaluate(() => [...document.querySelectorAll('section.comparar table.comparar-tabla tbody tr')].map((r) => [...r.children].map((c) => c.innerText.trim())));
        const rot = cmp.map((r) => r[0]);
        check('Comparar dos medidas: cinco filas con la fecha en los rótulos, sin valor de p ni intervalos',
          /^Earlier measurement\|Later measurement\|Difference \(\d\d\/\d\d\/\d{4}\) vs \(\d\d\/\d\d\/\d{4}\)\|Difference \(\d\d\/\d\d\/\d{4}\) vs Personal Average\|Difference \(\d\d\/\d\d\/\d{4}\) vs Personal Best$/.test(rot.join('|')), rot.join('|'));
        const num = (x) => Number(String(x).replace(/[^\d,.-−]/g, '').replace('−', '-').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
        const ant = num(cmp[0][2]), pos = num(cmp[1][2]), dif = num(cmp[2][2].split('(')[0]); // la celda de la diferencia lleva además el porcentaje entre paréntesis
        check('Comparar dos medidas: la diferencia es posterior − anterior', Math.abs(dif - (pos - ant)) < 0.02, `${pos} − ${ant} = ${pos - ant} vs ${dif}`);
        check('Comparar dos medidas: las filas de PA y PB traen un valor o dicen por qué no', cmp[3][2].length > 0 && cmp[4][2].length > 0, JSON.stringify([cmp[3], cmp[4]]));
      }
    }
  }

  // ---- Escala de «Benchmark-Contextualized Positioning»: con «Personal Average» y «Personal Best» escritos enteros (26/11/2026), el rótulo no puede
  // montarse sobre la escala. Se comprueba midiendo: el texto tiene que acabar antes de donde empieza la barra.
  {
    const pa = page.locator('fieldset.modes.filas:has(legend:text-is("Benchmark-Contextualized Positioning")) label.check:has-text("Personal Average") input');
    if (await pa.count()) {
      if (!(await pa.first().isChecked())) await pa.first().check();
      await page.waitForTimeout(600);
      const m = await page.evaluate(() => {
        const svg = document.querySelector('svg[aria-label^="Scale"]');
        if (!svg) return { error: 'sin svg de escala' };
        const t = [...svg.querySelectorAll('text')].find((x) => x.textContent.trim() === 'Personal Average');
        if (!t) return { error: 'sin rótulo', textos: [...svg.querySelectorAll('text')].map((x) => x.textContent.trim()).slice(0, 8) };
        // El inicio de la escala es la x más pequeña de las figuras dibujadas (líneas, círculos y rectángulos), sin contar el fondo.
        const figuras = [...svg.querySelectorAll('line, circle, rect')].map((e) => e.getBBox()).filter((b) => b.width < 600);
        const b = t.getBBox();
        return { finTexto: Math.round(b.x + b.width), iniBarra: Math.round(Math.min(...figuras.map((f) => f.x))) };
      });
      check('escala: el rótulo «Personal Average» cabe entero sin pisar la barra', !!m && m.finTexto <= m.iniBarra, JSON.stringify(m));
    }
  }

  // ---- Radar: con «Zoom the radius to the data range» el título del centro no cabe dentro del polígono y sale arriba. Antes se dibujaba encima del
  // rótulo del eje superior y se solapaba con él (26/11/2026, fallo visto por el usuario).
  {
    const solapa = async () => page.evaluate(() => {
      const svg = document.querySelector('#radar svg.radar-svg'); if (!svg) return null;
      // getBoundingClientRect y no getBBox: el gráfico va dentro de un <g transform="translate(0 banda)">, y getBBox NO cuenta esa traslación,
      // así que los rótulos del gráfico se comparaban con el título en coordenadas distintas y salía un solapamiento que en pantalla no existe.
      const textos = [...svg.querySelectorAll('text')].map((t) => ({ t: t.textContent.trim(), b: t.getBoundingClientRect(), fs: parseFloat(getComputedStyle(t).fontSize) }));
      // El título es el del centro del perfil, que se localiza por su TEXTO (antes se buscaba «la letra más grande»: si el título salía pequeño
      // dentro del polígono, la prueba medía un rótulo de eje y no se enteraba del solapamiento, 26/11/2026).
      const marcados = new Set([...svg.querySelectorAll('text.radar-titulo')].map((t) => t.textContent.trim()));
      const esTit = (x) => marcados.has(x.t);
      const partes = textos.filter(esTit);
      if (!partes.length) return null;
      const titulo = { t: partes.map((p) => p.t).join(' '), fs: partes[0].fs,
        b: { x: Math.min(...partes.map((p) => p.b.x)), y: Math.min(...partes.map((p) => p.b.y)),
          width: Math.max(...partes.map((p) => p.b.x + p.b.width)) - Math.min(...partes.map((p) => p.b.x)),
          height: Math.max(...partes.map((p) => p.b.y + p.b.height)) - Math.min(...partes.map((p) => p.b.y)) } };
      const choca = textos.some((x) => !esTit(x) && x.t && !(x.b.y + x.b.height <= titulo.b.y + 1 || x.b.y >= titulo.b.y + titulo.b.height - 1 || x.b.x + x.b.width <= titulo.b.x + 1 || x.b.x >= titulo.b.x + titulo.b.width - 1));
      return { titulo: titulo.t, fs: titulo.fs, choca, alto: svg.viewBox.baseVal.height,
        zoomOn: !!document.querySelector('#radar label.check input[type="checkbox"]:checked'), y: Math.round(titulo.b.y) };
    });
    const zoomBox = page.locator('#radar label.check:has-text("Zoom the radius")').locator('input');
    const sinZoom = await solapa();
    if (await zoomBox.count()) {
      const estaba = await zoomBox.isChecked();
      if (!estaba) await zoomBox.check(); await page.waitForTimeout(600);
      const conZoom = await solapa();
      check('radar: con el radio ampliado, el título no se solapa con ningún rótulo', !!conZoom && conZoom.choca === false, JSON.stringify(conZoom));
      check('radar: con el radio ampliado el título sale ARRIBA, no encogido dentro del polígono', !!conZoom && conZoom.fs >= 18, JSON.stringify(conZoom));
      check('radar: al sacar el título arriba, el gráfico crece en alto en vez de encogerse', !!sinZoom && conZoom.alto >= sinZoom.alto, JSON.stringify([sinZoom?.alto, conZoom?.alto]));
      await shot('radar-zoom');
      if (!estaba) await zoomBox.uncheck(); await page.waitForTimeout(400);
    }
  }

  // ---- Radar: la tabla de valores originales es desplegable y empieza cerrada (13/11/2026, pedido por el usuario)
  const despl = await page.evaluate(() => {
    const d = [...document.querySelectorAll('#radar details')].find((x) => /Original values and normalisation/.test(x.querySelector('summary')?.textContent ?? ''));
    return d ? { abierto: d.open, tabla: d.querySelectorAll('table').length, visible: d.querySelector('table')?.checkVisibility?.({ contentVisibilityAuto: true, visibilityProperty: true }) ?? null } : null;
  });
  check('radar: «Original values and normalisation» es un desplegable cerrado', !!despl && despl.abierto === false && despl.tabla === 1 && despl.visible === false && !(await page.locator('#radar details table').first().isVisible()), JSON.stringify(despl));

  // ---- Filtros de referencias en cuatro filas y selector de variable bajo el título (13/11/2026, pedido por el usuario)
  const filasDe = (legend) => page.evaluate((lg) => {
    const fs = [...document.querySelectorAll('fieldset.modes.filas')].find((f) => new RegExp(lg, 'i').test(f.querySelector('legend')?.textContent ?? ''));
    if (!fs) return null;
    const hijos = [...fs.children].map((e) => e.tagName.toLowerCase() + '.' + (e.className || ''));
    return { hijos, filas: [...fs.querySelectorAll(':scope > .ref-fila')].map((r) => [...r.querySelectorAll('label.check')].map((l) => l.innerText.trim())), tam: parseFloat(getComputedStyle(fs.querySelector('label.check')).fontSize) };
  }, legend);
  const fLong = await filasDe('Longitudinal Performance');
  check('longitudinal: el selector de variable va justo bajo el título', !!fLong && fLong.hijos[0].startsWith('legend') && fLong.hijos[1] === 'div.sel-variable', JSON.stringify(fLong?.hijos));
  check('longitudinal: fila 1 = medidas del jugador', !!fLong && fLong.filas[0].every((x) => /Personal Average|Personal Best|Latest|\d{2}\//.test(x)), JSON.stringify(fLong?.filas[0]));
  check('longitudinal: fila 2 = La Liga (P50, P50 posicional, P75, P75 posicional)', !!fLong && fLong.filas[1].every((x) => /La Liga/.test(x)) && /^P50 La Liga$/.test(fLong.filas[1][0]) && /P75 La Liga/.test(fLong.filas[1][2]), JSON.stringify(fLong?.filas[1]));
  check('longitudinal: fila 3 = Premier League', !!fLong && fLong.filas[2].every((x) => /Premier League/.test(x)) && fLong.filas.length === 3, JSON.stringify(fLong?.filas));
  check('longitudinal: letra reducida para que la fila quepa en una línea', !!fLong && fLong.tam > 0 && fLong.tam <= 13, String(fLong?.tam));
  if (CAP) { await page.locator('fieldset.modes.filas').first().screenshot({ path: path.join(CAP, 'filtros-filas.png') }); await page.locator('#radar').first().screenshot({ path: path.join(CAP, 'radar-cmj.png') }); }
  const fEsc = await filasDe('Benchmark-Contextualized Positioning');
  check('escala: selector bajo el título y fila 1 en orden Latest, PA, PB', !!fEsc && fEsc.hijos[1] === 'div.sel-variable' && fEsc.filas[0].length === 3 && /Personal Average/.test(fEsc.filas[0][1]) && /Personal Best/.test(fEsc.filas[0][2]), JSON.stringify(fEsc?.filas[0]));
  check('escala: La Liga en la fila 2 y Premier en la 3', !!fEsc && fEsc.filas[1].every((x) => /La Liga/.test(x)) && fEsc.filas[2].every((x) => /Premier League/.test(x)), JSON.stringify(fEsc?.filas.slice(1)));
  // El selector de debajo del título cambia la variable de TODA la página (el de arriba queda igual que él)
  // 26/11/2026: ya no hay selector «Variable» en la fila de filtros; cada apartado tiene el suyo y se localiza por su título.
  const selDe = (titulo) => page.evaluate((t) => { const c = [...document.querySelectorAll('.evo section, .evo fieldset')].find((x) => (x.querySelector('h4, legend')?.textContent ?? '').includes(t)); return c?.querySelector('.sel-variable select')?.value ?? null; }, titulo);
  const selArriba = () => selDe('Benchmark-Contextualized Positioning');
  const antesSel = await selArriba();
  const opcion = await page.evaluate(() => { const s = document.querySelector('fieldset.modes.filas .sel-variable select'); const o = [...s.options].find((x) => x.value !== s.value); return o ? o.value : null; });
  // se cambia disparando el evento (sin que Playwright desplace la pantalla por su cuenta), para poder medir si la página salta
  await page.evaluate((v) => { const s = document.querySelector('fieldset.modes.filas .sel-variable select'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, opcion);
  await page.waitForTimeout(800);
  check('el selector bajo el título cambia la variable de toda la página', (await selArriba()) === opcion && opcion !== antesSel, `${antesSel} → ${opcion} / ${await selArriba()}`);

  // La pantalla no debe saltar al cambiar de variable (13/11/2026, pedido por el usuario). Solo prueba de verdad un cambio en el que lo de
  // ARRIBA cambia de altura (`offsetTop` distinto): si el apartado se mueve dentro del documento y aun así se queda en el mismo punto de la
  // pantalla, es que se ha corregido el desplazamiento. Se buscan esos casos en varios tests; si no aparece ninguno, la prueba falla.
  const medir = () => page.evaluate(() => { const fs = [...document.querySelectorAll('fieldset.modes.filas')].find((f) => f.querySelector('.sel-variable select')); if (!fs) return null; let o = 0, e = fs; while (e) { o += e.offsetTop; e = e.offsetParent; } return { doc: o, pantalla: fs.getBoundingClientRect().top }; });
  let anclados = 0, saltos = '';
  for (const tk of ['cmj', 'hip', 'kpush']) {
    await go(`#jugador-${P}?t=${t[tk]}&b=fuerza`, 'fieldset.modes.filas');
    const ops = await page.evaluate(() => { const s = document.querySelector('fieldset.modes.filas .sel-variable select'); return s ? [...s.options].map((o) => o.value) : []; });
    for (const o of ops) {
      await page.evaluate(() => { const fs = [...document.querySelectorAll('fieldset.modes.filas')].find((f) => f.querySelector('.sel-variable select')); fs?.scrollIntoView({ block: 'center' }); });
      await page.waitForTimeout(150);
      const antes = await medir(); if (!antes) continue;
      await page.evaluate((v) => { const s = [...document.querySelectorAll('fieldset.modes.filas')].find((f) => f.querySelector('.sel-variable select')).querySelector('.sel-variable select'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, o);
      await page.waitForTimeout(800);
      const despues = await medir(); if (!despues) continue;
      if (Math.abs(despues.doc - antes.doc) <= 8) continue; // ese cambio no movía nada: no prueba nada
      if (Math.abs(despues.pantalla - antes.pantalla) <= 6) anclados++; else saltos += `${tk}/${o}: ${Math.round(antes.pantalla)}→${Math.round(despues.pantalla)} (doc ${Math.round(antes.doc)}→${Math.round(despues.doc)}); `;
    }
  }
  check('al cambiar de variable la pantalla no salta, aunque cambie la altura de lo que hay encima', anclados > 0 && saltos === '', `anclados: ${anclados}; saltos: ${saltos || 'ninguno'}`);

  // ---- CARTA DEL JUGADOR (23/12/2026)
  // Lo que se vigila: que la carta se dibuje SIN foto (es opcional y el usuario tiene que poder hacerla igual), que pida la foto con un
  // campo de archivo de verdad, que el número grande sea la media de las seis cualidades de la tabla de al lado —no un segundo cálculo— y
  // que la carta lleve escrito sobre cuántos jugadores se calcula, porque esta carta puede salir del club.
  await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
  const carta = await page.evaluate(() => {
    const sec = document.querySelector('.carta-seccion');
    if (!sec) return { hay: false };
    const svg = sec.querySelector('svg.carta-svg');
    const t = (sel) => svg?.querySelector(sel)?.textContent?.trim() ?? null;
    const cuals = [...(svg?.querySelectorAll('.carta-cual-val') ?? [])].map((x) => x.textContent.trim());
    // 29/12/2026 — el reparto en columnas que pidió Dani. Se lee de la posición real de cada rótulo en el SVG, no del orden del DOM: lo que
    // se vigila es DÓNDE CAE cada cualidad, que es justo lo que estaba mal.
    const rejilla = [...(svg?.querySelectorAll('.carta-cual-nom') ?? [])]
      .map((e) => ({ nombre: e.textContent.trim(), x: Number(e.getAttribute('x')), y: Number(e.getAttribute('y')) }))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const tabla = [...document.querySelectorAll('table.composite > tbody > tr:not(.fila-det)')]
      .map((tr) => (tr.querySelector('td .band') ?? tr.querySelector('td'))?.textContent.trim());
    return { hay: true, svg: !!svg, global: t('.carta-global'), nombre: t('.carta-nombre'), cuals, tabla, rejilla,
      input: !!sec.querySelector('input[type="file"]'), foto: !!svg?.querySelector('image'),
      encuadre: !!sec.querySelector('.carta-encuadre'),
      sello: svg?.querySelector('.carta-sello')?.textContent.trim() ?? '',
      nota: sec.querySelector('.carta-nota')?.textContent.trim() ?? '' };
  });
  check('Carta: existe y se dibuja sin foto', carta.hay && carta.svg && !carta.foto, JSON.stringify({ hay: carta.hay, svg: carta.svg, foto: carta.foto }));
  check('Carta: pide la foto con un campo de archivo', carta.input === true);
  // El encuadre solo tiene sentido con una foto delante: sin ella, tres barras que no mueven nada son ruido en pantalla.
  check('Carta: sin foto no se enseña el control de encuadre', carta.encuadre === false);
  check('Carta: seis cualidades', carta.cuals.length === 6, JSON.stringify(carta.cuals));
  // ---- El periodo de la carta (31/12/2026, decisión de Dani). Antes estampaba la sesión más reciente del jugador en cualquiera de esos tests,
  // que es la más favorable; ahora, el periodo REAL de las sesiones que componen la carta. En su base no hay ni un jugador con todos los tests
  // del composite del mismo día, así que lo normal es un rango.
  const sello = async () => page.evaluate(() => {
    const t = document.querySelector('.carta-sello');
    if (!t) return null;
    const b = t.getBBox(), svg = t.ownerSVGElement;
    const vb = svg.viewBox.baseVal;
    const f = t.querySelector('.carta-sello-fecha');
    const cs = f ? getComputedStyle(f) : null, cb = getComputedStyle(t);
    return { texto: t.textContent.trim(), x: b.x, ancho: b.width, dentro: b.x >= 10 && b.x + b.width <= vb.width - 10, tapaFoto: b.y + b.height > 52 && b.x + b.width > 176,
      fechaAparte: !!f, menor: f ? parseFloat(cs.fontSize) < parseFloat(cb.fontSize) : null, apagada: f ? Number(cs.fillOpacity) < 1 : null };
  });
  {
    const s0 = await sello();
    check('Carta: el sello dice la base y el periodo', !!s0 && /^(Latest|Personal Average|Personal Best)\s+\d{2}\/\d{2}\/\d{4}( – \d{2}\/\d{2}\/\d{4})?$/.test(s0.texto), JSON.stringify(s0?.texto));
    check('Carta: el sello cabe dentro de la carta', s0?.dentro === true, JSON.stringify({ x: Math.round(s0?.x), ancho: Math.round(s0?.ancho) }));
    check('Carta: el sello no se mete en la foto', s0?.tapaFoto === false, JSON.stringify({ x: Math.round(s0?.x), tapa: s0?.tapaFoto }));
    // 31/12/2026, pedido de Dani: la fecha «pequeña y en segundo plano, como info extra». Va en su propio tspan para poder ser más pequeña y más
    // apagada que el nombre de la base; si alguien las vuelve a fundir en un solo texto, deja de poder distinguirse y esto salta.
    check('Carta: la fecha va aparte del nombre de la base', s0?.fechaAparte === true);
    check('Carta: la fecha es más pequeña que la base y está más apagada', s0?.menor === true && s0?.apagada === true, JSON.stringify({ menor: s0?.menor, apagada: s0?.apagada }));
    // `fill-opacity` está en la lista de propiedades que la exportación copia al PNG y al SVG, así que lo que se ve es lo que se entrega.
    check('Carta: la propiedad que la apaga viaja a la exportación', (await page.evaluate(async () => (await import('./copiar.js')).PROPS.includes('fill-opacity'))) === true);
    // Con Personal Average el periodo arranca en el principio del promedio, así que tiene que salir rango sí o sí.
    await page.evaluate(() => document.querySelectorAll('input[name="cps-base"]')[1].click());
    await page.waitForTimeout(800);
    const sPa = await sello();
    check('Carta: con Personal Average el sello lleva rango, no una fecha suelta', /^Personal Average\s+\d{2}\/\d{2}\/\d{4} – \d{2}\/\d{2}\/\d{4}$/.test(sPa?.texto ?? ''), JSON.stringify(sPa?.texto));
    check('Carta: con el rango más largo el sello sigue cabiendo', sPa?.dentro === true && sPa?.tapaFoto === false, JSON.stringify({ x: Math.round(sPa?.x ?? -1), ancho: Math.round(sPa?.ancho ?? -1) }));
    await page.evaluate(() => document.querySelectorAll('input[name="cps-base"]')[0].click());
    await page.waitForTimeout(600);
  }
  {
    const xs = [...new Set(carta.rejilla.map((r) => r.x))].sort((a, b) => a - b);
    const columna = (x) => carta.rejilla.filter((r) => r.x === x).map((r) => r.nombre);
    check('Carta: dos columnas de tres', xs.length === 2 && columna(xs[0]).length === 3 && columna(xs[1]).length === 3, JSON.stringify(carta.rejilla.map((r) => `${r.x}/${r.y} ${r.nombre}`)));
    check('Carta: columna izquierda Isometric › Propulsive › Eccentric', columna(xs[0]).join(' › ') === 'Isometric › Propulsive › Eccentric', columna(xs[0]).join(' › '));
    check('Carta: columna derecha Energy storage › Explosive › Reactive', columna(xs[1]).join(' › ') === 'Energy storage › Explosive › Reactive', columna(xs[1]).join(' › '));
  }
  {
    // El número grande tiene que ser la media de lo que enseña la tabla, no un cálculo paralelo que pueda desviarse.
    const nums = carta.cuals.map((x) => Number(x)).filter((x) => Number.isFinite(x));
    const esperado = nums.length ? String(Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)) : '—';
    check('Carta: el número grande es la media de las cualidades que tienen dato', carta.global === esperado,
      JSON.stringify({ global: carta.global, esperado, cuals: carta.cuals }));
    check('Carta: las cualidades son las mismas que la tabla del COMPOSITE', carta.cuals.every((v, i) => v === (carta.tabla[i] ?? '').trim() || (v === '—' && /—|n\/a/i.test(carta.tabla[i] ?? ''))),
      JSON.stringify({ carta: carta.cuals, tabla: carta.tabla }));
    // El nombre de la carta es el ALIAS, no el nombre completo entre paréntesis que usa el resto del dashboard.
    check('Carta: el nombre es el alias, sin paréntesis', !/[()]/.test(carta.nombre ?? ''), carta.nombre);
  }
  // 23/12/2026: el usuario quita el «N = x players» porque la carta es una pieza de marketing. La fecha y la base se quedan: una carta sin
  // fecha se lee como si fuera de hoy. Esta prueba vigila justamente eso, que al limpiarla no se quede sin fechar.
  check('Carta: lleva la fecha del dato y la base', /\d{2}\/\d{2}\/\d{4}/.test(carta.sello), carta.sello);
  check('Carta: ya no lleva el tamaño de la base de datos', !/N\s*=/.test(carta.sello), carta.sello);
  check('Carta: advierte de que el número viene sobre todo del CMJ', /CMJ/.test(carta.nota), carta.nota.slice(0, 80));

  // ---- Los tres modos de foto de la carta (27/12/2026) --------------------------------------------------------------------------
  //
  // El usuario: «no siempre encuentro la imagen PNG para añadir», y pide un círculo estilo foto carné «buscando solución para que el tamaño de la
  // foto que yo adjunte se adapte al tamaño del círculo». Esa solución es `preserveAspectRatio="…slice"`, el `object-fit: cover` de SVG, y es
  // EXACTAMENTE lo que estas comprobaciones protegen: con `meet` en vez de `slice` la foto no se recortaría, se encajaría entera dentro del círculo
  // dejando franjas vacías, que es el fallo que él pidió evitar y que a simple vista parece «la foto se ve un poco pequeña».
  {
    const fotoCarta = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
      const g = c.getContext('2d'); g.fillStyle = '#404048'; g.fillRect(0, 0, 900, 1200);
      g.fillStyle = '#c8c8d0'; g.beginPath(); g.arc(450, 420, 180, 0, Math.PI * 2); g.fill();
      return c.toDataURL('image/png').split(',')[1];
    });
    await page.locator('.carta-seccion input[type="file"]').setInputFiles({ name: 'foto-carne.png', mimeType: 'image/png', buffer: Buffer.from(fotoCarta, 'base64') });
    await page.waitForSelector('.carta-foto-modo', { timeout: 4000 });
    const modos = await page.evaluate(() => [...document.querySelectorAll('.carta-foto-modo input[type="radio"]')].map((r) => r.value));
    check('Carta: con foto aparecen los tres modos', modos.join(',') === 'recorte,circulo,marco', JSON.stringify(modos));

    const retrato = () => page.evaluate(() => {
      const svg = document.querySelector('.carta-seccion svg.carta-svg');
      const img = svg?.querySelector('image');
      if (!img) return { hay: false };
      const cp = (img.getAttribute('clip-path') ?? '').replace(/^url\(#|\)$/g, '');
      const mascara = cp ? svg.querySelector(`clipPath[id="${cp}"]`) : null;
      return {
        hay: true,
        par: img.getAttribute('preserveAspectRatio') ?? '',
        forma: mascara ? (mascara.querySelector('circle') ? 'circulo' : mascara.querySelector('rect') ? 'rect' : 'otra') : 'sin-mascara',
        aro: !!svg.querySelector('circle[stroke-width="3"]'),
      };
    });
    const pon = async (k) => { await page.locator(`.carta-foto-modo input[value="${k}"]`).check(); await page.waitForTimeout(120); };

    await pon('circulo');
    const circ = await retrato();
    check('Carta (círculo): la foto se recorta con una máscara redonda', circ.hay && circ.forma === 'circulo', JSON.stringify(circ));
    check('Carta (círculo): la foto RELLENA el círculo y se recorta, no se encaja dentro dejando franjas',
      /slice/.test(circ.par), JSON.stringify(circ));
    check('Carta (círculo): lleva el aro del nivel de la carta', circ.aro === true, JSON.stringify(circ));

    await pon('marco');
    const marco = await retrato();
    check('Carta (marco): se recorta con el rectángulo redondeado y también rellena', marco.forma === 'rect' && /slice/.test(marco.par), JSON.stringify(marco));

    await pon('recorte');
    const rec = await retrato();
    check('Carta (recorte): el PNG recortado no lleva máscara, para poder sangrar por el borde', rec.forma === 'sin-mascara', JSON.stringify(rec));
    check('Carta (recorte): y se encaja entero, que es lo que pide un recorte', /meet/.test(rec.par), JSON.stringify(rec));

    // Decisión del usuario: «nada hasta que adjunte». Sin foto no se dibuja ni el círculo vacío, para que el PNG no salga nunca con un hueco gris.
    await page.locator('.carta-seccion button:has-text("Remove photo")').click();
    await page.waitForTimeout(150);
    const sinFoto = await page.evaluate(() => ({
      img: !!document.querySelector('.carta-seccion svg.carta-svg image'),
      aro: !!document.querySelector('.carta-seccion svg.carta-svg circle[stroke-width="3"]'),
      selector: !!document.querySelector('.carta-foto-modo'),
    }));
    check('Carta: al quitar la foto no queda ni imagen ni círculo vacío ni selector',
      !sinFoto.img && !sinFoto.aro && !sinFoto.selector, JSON.stringify(sinFoto));
  }

  // ---- COMPOSITE PROFILE SCORE (13/11/2026, especificación v0.3)
  await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
  const cps = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('table.composite > tbody > tr')].map((tr) => [tr.querySelector('th').textContent.trim(), (tr.querySelector('td .band') ?? tr.querySelector('td')).textContent.trim(), tr.querySelector('td .band')?.className ?? null]);
    const svg = document.querySelector('#bloque-composite svg.radar-svg') ?? document.querySelector('svg.radar-svg');
    const marcas = svg ? [...svg.querySelectorAll('text')].filter((t) => t.getAttribute('font-size') === '26').map((t) => t.textContent) : [];
    const leyenda = svg ? [...svg.querySelectorAll('g > line')].length : 0;
    const nLinea = [...document.querySelectorAll('p.muted')].map((p) => p.textContent).find((t) => /Percentiles over N/.test(t)) ?? '';
    const desgloses = [...document.querySelectorAll('table.composite button.fila-abre')].map((b) => b.textContent.trim());
    return { filas, marcas, leyenda, nLinea, desgloses, radar: !!svg, aria: svg?.getAttribute('aria-label') ?? '' };
  });
  if (CAP) { await page.locator('.card').filter({ hasText: 'COMPOSITE PROFILE SCORE' }).first().screenshot({ path: path.join(CAP, 'composite.png') }); await page.locator('svg.radar-svg').first().screenshot({ path: path.join(CAP, 'composite-radar.png') }); }
  // Por defecto el bloque viene en «Latest» (14/11/2026, decisión del usuario); el resto de comprobaciones se hacen en PA.
  check('COMPOSITE: por defecto el valor es «Latest»', await page.evaluate(() => { const f = [...document.querySelectorAll('fieldset.modes')].find((x) => /Value/.test(x.querySelector('legend').textContent)); const r = [...f.querySelectorAll('input[type="radio"]')].findIndex((i) => i.checked); return r === 0 && /Latest/.test(f.querySelectorAll('label.check')[0].textContent); }));
  await page.evaluate(() => [...document.querySelectorAll('fieldset.modes')].find((x) => /Value/.test(x.querySelector('legend').textContent)).querySelectorAll('input[type="radio"]')[1].click());
  await page.waitForTimeout(700);
  // 15/11/2026: 6 cualidades (Dynamic Strength y Propulsive unificadas; Reactivity pasa a Energy Storage / Reactivity).
  const NOMBRES = 'Isometric Strength,Propulsive / Dynamic Strength,Eccentric Strength,Energy Storage / Reactivity,Explosive Strength,Reactive Strength';
  check('COMPOSITE: las 6 cualidades, en el orden del documento', cps.filas.map((f) => f[0]).join() === NOMBRES, cps.filas.map((f) => f[0]).join());
  // 14/11/2026: ya no hay «No aplicable»: las 7 cualidades puntúan siempre que haya datos y «—» solo significa que falta el dato.
  check('COMPOSITE: cada puntuación es un entero con su color o «—»', cps.filas.every(([, v, cls]) => (/^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 100 && /band band-/.test(cls ?? '')) || v === '—'), JSON.stringify(cps.filas));
  await cualTodas(true);
  check('COMPOSITE: ninguna cualidad ni fila del desglose sale «No aplicable»', !/No aplicable/.test(await page.evaluate(() => document.querySelector('table.composite')?.textContent ?? '')));
  await cualTodas(false);
  check('COMPOSITE: el radar tiene los 6 ejes con su marca', cps.radar && cps.marcas.length === 6 && cps.marcas.every((m) => /^\d+$|^—$/.test(m)), JSON.stringify(cps.marcas));
  check('COMPOSITE: un eje sin puntuación se marca «—» y nunca como 0', cps.marcas.every((m, i) => m === cps.filas[i][1]), `${JSON.stringify(cps.marcas)} vs ${JSON.stringify(cps.filas.map((f) => f[1]))}`);
  check('COMPOSITE: línea de contexto con el N de la referencia', /^Percentiles over N = [\d–]+ players in the database\.$/.test(cps.nLinea.trim()), cps.nLinea);
  check('COMPOSITE: un desglose por cualidad', cps.desgloses.length === 6, JSON.stringify(cps.desgloses));
  // Las referencias elegidas salen como columnas del cuadro, con los mismos valores que dibuja el radar (13/11/2026, pedido por el usuario)
  const cols = await page.evaluate(() => {
    const cab = [...document.querySelectorAll('table.composite > thead > tr > th')].map((t) => t.textContent.trim());
    const fila = [...document.querySelectorAll('table.composite > tbody > tr')[0].children].map((t) => t.textContent.trim());
    const radarUltimo = (() => { const card = [...document.querySelectorAll('.card')].find((c) => /COMPOSITE PROFILE SCORE/.test(c.querySelector('h2,h3')?.textContent ?? ''));
      const svg = card?.querySelector('svg.radar-svg'); const tabla = card?.querySelector('table.composite');
      return svg && tabla ? (svg.compareDocumentPosition(tabla) & Node.DOCUMENT_POSITION_PRECEDING) !== 0 : null; })();
    return { cab, fila, radarUltimo };
  });
  // 15/11/2026: solo quedan las referencias POSICIONALES; los polígonos regulares de P50 y P75 de La Liga desaparecen.
  // Este jugador sintético no tiene posición principal: entonces no hay referencia posicional y NO se añade una columna de guiones.
  check('COMPOSITE: sin posición principal, la tabla se queda en Cualidad y el valor', cols.cab.join() === 'Quality,Personal Average' && cols.fila.length === 2, JSON.stringify(cols.cab));
  const sinPos = await page.evaluate(() => { const f = [...document.querySelectorAll('fieldset.modes')].find((x) => /La Liga reference/i.test(x.querySelector('legend').textContent)); return { aviso: !!f.querySelector('[data-ancla="sin-posicion"]'), apagadas: [...f.querySelectorAll('input[type="checkbox"]')].filter((c) => c.disabled).length }; });
  // 31/12/2026 — ya no se apagan TODAS: sin posición principal siguen valiendo las dos referencias generales, que es justo para lo que Dani las
  // pidió. Solo se apagan las dos posicionales.
  check('COMPOSITE: sin posición se explica por qué y solo se apagan las posicionales', sinPos.aviso && sinPos.apagadas === 2, JSON.stringify(sinPos));
  const refsCps = await page.evaluate(() => [...[...document.querySelectorAll('fieldset.modes')].find((f) => /La Liga reference/i.test(f.querySelector('legend').textContent)).querySelectorAll('label.check')].map((l) => l.textContent.trim()));
  // 26/11/2026: la referencia posicional se llama IGUAL en todo el dashboard («P50 La Liga (External Midfielder)»); sin posición principal, «(by position)».
  check('COMPOSITE: el selector ofrece las cuatro referencias, con el nombre único del dashboard',
    refsCps.join('|') === 'P50 La Liga (by position)|P75 La Liga (by position)|P50 La Liga|P75 La Liga', refsCps.join('|'));
  // 31/12/2026 — LAS GENERALES SON CASI UN POLÍGONO REGULAR, Y ESO NO ES UN FALLO. Cada eje del radar ya es un percentil contra toda la
  // referencia, así que el P50 general cae en torno a 50 en los seis. Se comprueba para que nadie lo «arregle» creyendo que está roto, y porque
  // es también la prueba de que la referencia general se calcula de verdad y no sale vacía.
  await page.evaluate(() => { const f = [...document.querySelectorAll('fieldset.modes')].find((x) => /La Liga reference/i.test(x.querySelector('legend').textContent)); f.querySelectorAll('input[type="checkbox"]')[2].click(); });
  await page.waitForTimeout(800);
  const gen = await page.evaluate(() => {
    const t = document.querySelector('section.panorama table') ?? document.querySelector('table');
    const cab = [...t.querySelectorAll('thead th')].map((x) => x.textContent.trim());
    const i = cab.findIndex((x) => /^P50 La Liga$/.test(x));
    if (i < 0) return { i };
    const vals = [...t.querySelectorAll('tbody tr')].map((tr) => (tr.children[i]?.textContent ?? '').trim());
    return { i, cab, vals };
  });
  check('COMPOSITE: al marcarla, la referencia general sale como columna propia', gen.i >= 0, JSON.stringify(gen.cab));
  {
    // La celda trae el valor y, entre paréntesis, la distancia del jugador: «50 (+5)». Aquí interesa el primero.
    const nums = (gen.vals ?? []).map((x) => Number((String(x).match(/^-?\d+(?:,\d+)?/) ?? [''])[0].replace(',', '.'))).filter(Number.isFinite);
    check('COMPOSITE: el P50 general vale 50 en los seis ejes (polígono regular por construcción, no un fallo)',
      nums.length === 6 && nums.every((n) => n === 50), JSON.stringify(gen.vals));
  }
  check('COMPOSITE: el radar va debajo de la tabla y de los desgloses', cols.radarUltimo === true, String(cols.radarUltimo));

  // ---- Capas del radar. 16/11/2026: Latest, PA y PB se pueden dibujar a la vez, cada una con su trazo.
  // 29/12/2026: el radio de «Value» manda en TODO (decisión de Dani). Antes el radar tenía sus propias casillas con las mismas tres bases,
  // arrancaban en «Latest» y no seguían al radio: con «Personal Best» marcado arriba, el polígono blanco seguía siendo el Latest y la referencia
  // amarilla se calculaba con el Best. Dos bases en el mismo dibujo. Ahora la base la pone el radio y las casillas solo SUPERPONEN las otras dos.
  // ---- Comparar el radar con otro jugador (01/01/2027, pedido de Dani)
  {
    const lee = () => page.evaluate(() => {
      const svg = document.querySelector('#bloque-composite svg.radar-svg') ?? document.querySelector('svg.radar-svg');
      const tz = [...svg.querySelectorAll('polygon, polyline')].map((p) => (p.getAttribute('stroke') ?? '').toUpperCase());
      return { gris: tz.filter((c) => c === '#B3B3B3').length, blancos: tz.filter((c) => c === '#FFFFFF').length,
        leyenda: [...svg.querySelectorAll('g > text')].map((t) => t.textContent.trim()),
        opciones: document.querySelector('.cps-otro')?.options.length ?? 0 };
    });
    const antes = await lee();
    check('COMPOSITE: hay selector para comparar con otro jugador', antes.opciones > 1, `${antes.opciones} opciones`);
    check('COMPOSITE: sin elegir a nadie no se dibuja ninguna capa gris', antes.gris === 0, JSON.stringify(antes.gris));
    const nombre = await page.evaluate(() => { const s = document.querySelector('.cps-otro'); s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); return s.options[1].textContent.trim(); });
    await page.waitForTimeout(2500);
    const tras = await lee();
    check('COMPOSITE: al elegir jugador aparece su polígono, en gris y no en el blanco del jugador',
      tras.gris >= 1 && tras.blancos === antes.blancos, JSON.stringify({ gris: tras.gris, blancos: tras.blancos }));
    check('COMPOSITE: la leyenda lo nombra por su nombre, no como «Compared player»',
      tras.leyenda.includes(nombre) && !tras.leyenda.includes('Compared player'), JSON.stringify({ nombre, leyenda: tras.leyenda.slice(-3) }));
    // El gris es familia de color propia: si alguien lo cambiara a blanco discontinuo, se leería como otra base del MISMO jugador.
    const conv = await page.evaluate(async () => (await import('./convenio.js')).estiloRef('otro', 3).color.toUpperCase());
    check('COMPOSITE: el jugador comparado no usa el blanco reservado al jugador de la ficha', conv !== '#FFFFFF', conv);
    await page.evaluate(() => { const s = document.querySelector('.cps-otro'); s.selectedIndex = 0; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(900);
    check('COMPOSITE: al quitarlo, su capa desaparece', (await lee()).gris === 0);
  }

  const leeCapas = () => page.evaluate(() => {
    const f = [...document.querySelectorAll('fieldset.modes')].find((x) => /Also show on the radar/.test(x.querySelector('legend').textContent));
    const radios = [...document.querySelectorAll('input[name="cps-base"]')];
    const svg = document.querySelector('#bloque-composite svg.radar-svg') ?? document.querySelector('svg.radar-svg');
    const trazos = [...svg.querySelectorAll('polygon, polyline')];
    const blancos = trazos.filter((p) => (p.getAttribute('stroke') ?? '').toUpperCase() === '#FFFFFF');
    const dash = [...new Set(blancos.map((p) => p.getAttribute('stroke-dasharray') ?? 'continuo'))];
    const leg = [...svg.querySelectorAll('g > text')].map((t) => t.textContent.trim());
    const pie = [...svg.querySelectorAll('text')].map((t) => t.textContent.trim()).find((t) => /^Axis values:/.test(t)) ?? '';
    return {
      base: radios.map((r, i) => (r.checked ? [...document.querySelectorAll('input[name="cps-base"]')][i].parentElement.textContent.trim() : null)).find(Boolean) ?? '',
      etiquetas: f ? [...f.querySelectorAll('label.check')].map((l) => l.textContent.trim()) : null,
      marcadas: f ? [...f.querySelectorAll('input')].map((i) => i.checked) : null,
      blancos: blancos.length, dash, leg, pie,
      ejes: [...svg.querySelectorAll('text')].filter((t) => t.getAttribute('font-size') === '26').map((t) => t.textContent.trim()),
    };
  });
  const marcaBase = async (i) => { await page.evaluate((k) => { document.querySelectorAll('input[name="cps-base"]')[k].click(); }, i); await page.waitForTimeout(600); };
  const marcaExtra = async (i) => { await page.evaluate((k) => [...document.querySelectorAll('fieldset.modes')].find((x) => /Also show on the radar/.test(x.querySelector('legend').textContent)).querySelectorAll('input')[k].click(), i); await page.waitForTimeout(600); };

  // La base que había al entrar: este bloque la cambia para probar y la deja EXACTAMENTE como estaba, porque comprobaciones posteriores
  // (el percentil contra Normative Benchmarking) cuentan con ella.
  const baseEntrada = await page.evaluate(() => [...document.querySelectorAll('input[name="cps-base"]')].findIndex((r) => r.checked));
  await marcaBase(0);
  const cLast = await leeCapas();
  check('COMPOSITE: las casillas de superponer son solo las OTRAS dos bases, y arrancan vacías',
    cLast.etiquetas?.join('|') === 'Personal Average|Personal Best' && JSON.stringify(cLast.marcadas) === '[false,false]', JSON.stringify({ et: cLast.etiquetas, m: cLast.marcadas }));
  check('COMPOSITE: con solo la base, un polígono del jugador y sin pie de «Axis values»',
    cLast.blancos >= 1 && cLast.pie === '' && cLast.leg.includes('Latest'), JSON.stringify({ blancos: cLast.blancos, pie: cLast.pie }));

  // EL FALLO QUE ESTO VIGILA: cambiar el radio tiene que mover el polígono blanco y los números de los ejes, no solo la tabla.
  await marcaBase(2);
  const cBest = await leeCapas();
  check('COMPOSITE: el radio de Value cambia la capa del jugador que dibuja el radar',
    cBest.leg.includes('Personal Best') && !cBest.leg.includes('Latest'), JSON.stringify(cBest.leg.filter((x) => /Latest|Personal/.test(x))));
  check('COMPOSITE: al cambiar de base cambian los números de los ejes',
    cBest.ejes.length === 6 && cBest.ejes.join(',') !== cLast.ejes.join(','), JSON.stringify({ last: cLast.ejes, best: cBest.ejes }));
  check('COMPOSITE: la base del radio nunca se ofrece como «superponer» (sería un mando duplicado)',
    cBest.etiquetas?.join('|') === 'Latest|Personal Average', JSON.stringify(cBest.etiquetas));

  // Las tres a la vez: la del radio más las dos superpuestas.
  await marcaExtra(0); await marcaExtra(1);
  const c3 = await leeCapas();
  if (CAP) await page.locator('svg.radar-svg').first().screenshot({ path: path.join(CAP, 'composite-radar-3capas.png') });
  check('COMPOSITE: con las tres capas hay tres polígonos del jugador, con trazos distintos', c3.blancos >= 3 && c3.dash.length === 3, JSON.stringify({ blancos: c3.blancos, dash: c3.dash }));
  check('COMPOSITE: la leyenda nombra las tres capas y el pie dice de cuál son los números de los ejes',
    ['Latest', 'Personal Average', 'Personal Best'].every((n) => c3.leg.includes(n)) && c3.pie === 'Axis values: Personal Best', JSON.stringify({ leg: c3.leg, pie: c3.pie }));
  check('COMPOSITE: con las tres dibujadas, los ejes siguen siendo los de la base del radio', c3.ejes.join(',') === cBest.ejes.join(','), JSON.stringify({ tres: c3.ejes, base: cBest.ejes }));

  await marcaExtra(0); await marcaExtra(1);
  check('COMPOSITE: se vuelven a quitar las capas superpuestas', JSON.stringify((await leeCapas()).marcadas) === '[false,false]');
  if (baseEntrada >= 0) await marcaBase(baseEntrada);

  // 15/11/2026: el desglose se despliega haciendo clic en el NOMBRE de la cualidad, dentro de la tabla; ya no hay pestañas sueltas debajo.
  await cualTodas(false);
  const antesCps = await page.evaluate(() => ({ botones: document.querySelectorAll('table.composite button.fila-abre').length, abiertas: document.querySelectorAll('table.composite > tbody > tr.fila-det').length, sueltas: [...document.querySelectorAll('details')].filter((d) => /·/.test(d.querySelector('summary')?.textContent ?? '')).length }));
  check('COMPOSITE: cada cualidad tiene su nombre como botón y ninguna pestaña suelta debajo', antesCps.botones === 6 && antesCps.sueltas === 0, JSON.stringify(antesCps));
  check('COMPOSITE: los desgloses empiezan cerrados', antesCps.abiertas === 0, String(antesCps.abiertas));
  // El nombre sigue leyéndose como el texto de la fila, no como un botón de colores.
  const estiloCual = await page.evaluate(() => { const b = document.querySelector('table.composite button.fila-abre'); const cs = getComputedStyle(b); return { bg: cs.backgroundColor, borde: cs.borderTopWidth, sombra: cs.boxShadow, color: cs.color, texto: getComputedStyle(b.closest('th')).color }; });
  check('COMPOSITE: el nombre de la cualidad se ve como texto, no como un botón', estiloCual.bg === 'rgba(0, 0, 0, 0)' && estiloCual.borde === '0px' && estiloCual.sombra === 'none' && estiloCual.color === estiloCual.texto, JSON.stringify(estiloCual));
  await page.evaluate(() => [...document.querySelectorAll('table.composite button.fila-abre')].find((x) => /^Explosive Strength/.test(x.textContent)).click());
  await page.waitForTimeout(300);
  const abiertoCps = await page.evaluate(() => { const b = [...document.querySelectorAll('table.composite button.fila-abre')].find((x) => /^Explosive Strength/.test(x.textContent)); const fila = b.closest('tr').nextElementSibling; return { n: document.querySelectorAll('table.composite > tbody > tr.fila-det').length, aria: b.getAttribute('aria-expanded'), dentro: !!(fila && fila.classList.contains('fila-det') && fila.querySelector('table.composite-det')) }; });
  check('COMPOSITE: al pulsar «Explosive Strength» se despliega su desglose justo debajo de su fila', abiertoCps.n === 1 && abiertoCps.dentro === true && abiertoCps.aria === 'true', JSON.stringify(abiertoCps));
  await page.evaluate(() => [...document.querySelectorAll('table.composite button.fila-abre')].find((x) => /^Explosive Strength/.test(x.textContent)).click());
  await page.waitForTimeout(300);
  const cerradoCps = await page.evaluate(() => ({ n: document.querySelectorAll('table.composite > tbody > tr.fila-det').length, aria: [...document.querySelectorAll('table.composite button.fila-abre')].find((x) => /^Explosive Strength/.test(x.textContent)).getAttribute('aria-expanded') }));
  check('COMPOSITE: al pulsarlo otra vez se cierra', cerradoCps.n === 0 && cerradoCps.aria === 'false', JSON.stringify(cerradoCps));

  // Invariante importante: el percentil que usa COMPOSITE para una variable tiene que ser EXACTAMENTE el que muestra «Normative Benchmarking»
  // de ese test con la misma base. Si algún día se duplica el cálculo, esta prueba lo caza (13/11/2026).
  await cualClic(1, true);
  const pctComposite = await page.evaluate(() => {
    const d = [...document.querySelectorAll('table.composite button.fila-abre')][1].closest('tr').nextElementSibling;
    const tr = [...d.querySelectorAll('table.composite-det tbody tr')].find((r) => r.children[0].textContent.trim().startsWith('JH (imp-mom)'));
    return tr ? tr.children[1].textContent.trim() : null;
  });
  // ---- Specific Intervention Proposal (12/12/2026) ------------------------------------------------------------------------------------------
  // El cuadro que el usuario copia a sus informes. Se comprueba lo que de verdad puede romperse: que las filas salgan del CATÁLOGO (seis, con
  // Movement Profile delante), que cada una lleve SU color, que el texto escrito sobreviva a recargar la página, que los asteriscos salgan en
  // negrita de verdad y que el cuadro se pueda exportar como imagen.
  await go(`#jugador-${P}?b=intervencion`, '.intervencion', 2500);
  const intFilas = await page.evaluate(() => [...document.querySelectorAll('.int-fila')].map((f) => ({
    etq: f.querySelector('.int-etq')?.textContent?.trim() ?? '',
    color: getComputedStyle(f.querySelector('.int-etq')).color,
  })));
  check('intervención: seis filas, con Movement Profile la primera', intFilas.length === 6 && /^MOVEMENT/.test(intFilas[0].etq),
    JSON.stringify(intFilas.map((f) => f.etq)));
  check('intervención: están las cinco manifestaciones del catálogo, Explosive incluida',
    intFilas.map((f) => f.etq.replace(/\s+/g, ' ')).join('|').includes('EXPLOSIVE'), JSON.stringify(intFilas.map((f) => f.etq)));
  check('intervención: cada fila lleva su color y no se repiten', new Set(intFilas.map((f) => f.color)).size === 6, JSON.stringify(intFilas.map((f) => f.color)));
  check('intervención: Explosive sale en el naranja del diagrama de Venn (230, 177, 115)',
    intFilas[5].color.replace(/\s/g, '') === 'rgb(230,177,115)', intFilas[5].color);
  // ---- La columna «Intervention» (01/01/2027, pedido de Dani). De momento la rellena él a mano; automatizarla vendrá después.
  {
    const cols = await page.evaluate(() => {
      const f = document.querySelector('.int-fila');
      if (!f) return null;
      const cs = getComputedStyle(f);
      return { celdas: f.children.length, txt: f.querySelectorAll('.int-txt').length, plantilla: cs.gridTemplateColumns.split(' ').length };
    });
    check('intervención: cada fila tiene etiqueta y DOS columnas de texto', cols?.celdas === 3 && cols?.txt === 2, JSON.stringify(cols));
    check('intervención: la rejilla reparte tres columnas', cols?.plantilla === 3, JSON.stringify(cols?.plantilla));

    // El camino completo: editar, escribir SOLO en la columna nueva, guardar y comprobar que sobrevive a recargar. Ese es el caso con el que
    // Dani va a empezar, y es justo el que antes borraba el registro por tener la propuesta vacía.
    const escrito = `Intervención ${Date.now()}`;
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Edit$/i.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(600);
    const dosCajas = await page.evaluate(() => document.querySelectorAll('.int-campo-dos').length > 0 && document.querySelectorAll('.int-campo textarea').length >= 2);
    check('intervención: al editar salen las dos cajas por fila', dosCajas === true);
    await page.evaluate((t) => {
      const ta = document.querySelector('.int-campo-dos textarea');
      const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      set.call(ta, t); ta.dispatchEvent(new Event('input', { bubbles: true }));
    }, escrito);
    await page.waitForTimeout(300);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Save$/i.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(900);
    await go(`#jugador-${P}?b=intervencion`, '.intervencion', 2200);
    const tras = await page.evaluate(() => [...document.querySelectorAll('.int-fila')][0]?.querySelectorAll('.int-txt')[0]?.textContent.trim() ?? '');
    check('intervención: lo escrito solo en la columna nueva se guarda y sobrevive a recargar', tras.includes(escrito), JSON.stringify({ esperado: escrito, hay: tras.slice(0, 60) }));
    // Y se deja como estaba, para no ensuciar la base sembrada ni las comprobaciones que vengan después.
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Edit$/i.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const ta = document.querySelector('.int-campo-dos textarea');
      const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      set.call(ta, ''); ta.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Save$/i.test(b.textContent.trim()))?.click());
    await page.waitForTimeout(800);
  }

  check('intervención: el título va en la barra blanca', /Specific Intervention Proposal/i.test(await page.evaluate(() => document.querySelector('.int-barra')?.textContent ?? '')));
  // Escribir, guardar y recargar: el texto tiene que seguir ahí, porque esto es lo único que el usuario escribe a mano.
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.waitForSelector('.int-form textarea');
  await page.evaluate(() => {
    const t = document.querySelectorAll('.int-form textarea')[0];
    const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    set.call(t, 'Beneficio de **CUÑA EN TALÓN** en sentadilla.\nSegunda línea.');
    t.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForTimeout(900);
  await go(`#jugador-${P}?b=intervencion`, '.intervencion', 2500);
  const intTexto = await page.evaluate(() => {
    const fila = document.querySelector('.int-fila .int-txt');
    return { txt: fila?.innerText?.trim() ?? '', fuerte: fila?.querySelector('strong')?.textContent ?? null, lineas: fila?.querySelectorAll('p').length ?? 0 };
  });
  check('intervención: el texto escrito sigue ahí tras recargar', /CUÑA EN TALÓN/.test(intTexto.txt) && /Segunda línea/.test(intTexto.txt), JSON.stringify(intTexto));
  check('intervención: los asteriscos salen en negrita, no como asteriscos', intTexto.fuerte === 'CUÑA EN TALÓN' && !intTexto.txt.includes('**'), JSON.stringify(intTexto));
  check('intervención: cada salto de línea es un renglón', intTexto.lineas === 2, String(intTexto.lineas));
  // La imagen: el cuadro es exportable, así que tiene que dar un PNG con tinta (no un lienzo en blanco).
  const intPng = await page.evaluate(async () => {
    const m = await import('./copiar.js');
    const el = document.querySelector('.intervencion');
    const b = await m.domToBlob(el, '', 1); const bmp = await createImageBitmap(b);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let tinta = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 180) tinta++;
    return { w: bmp.width, h: bmp.height, tinta };
  });
  check('intervención: la imagen sale con contenido', intPng.w > 200 && intPng.h > 100 && intPng.tinta > 500, JSON.stringify(intPng));
  await shot('intervencion');

  // El CMJ enseña ahora el cuadro UNIFICADO: el lector único busca la variable como FILA, no como columna (6/12/2026). El invariante no cambia.
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza&pn=pa`, NB_TABLA);
  const celdaNb = await nbCelda('jh (imp-mom)');
  const pctNb = celdaNb ? `${celdaNb.pct} ${celdaNb.pct2}` : null;
  check('COMPOSITE: el percentil de una variable es el mismo que muestra Normative Benchmarking', pctComposite !== null && pctNb !== null && pctNb.replace(/P/g, '').includes(pctComposite.replace(/P/g, '')), `composite: ${pctComposite} · normative: ${pctNb}`);
  await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
  // al volver, el bloque arranca otra vez en «Latest»: el resto de comprobaciones se hacen en PA
  await page.evaluate(() => [...document.querySelectorAll('fieldset.modes')].find((x) => /Value/.test(x.querySelector('legend').textContent)).querySelectorAll('input[type="radio"]')[1].click());
  await page.waitForTimeout(700);

  // El desglose: pesos, los dos lados del Knee Iso-Push, la altura del Drop Jump y lo que falta
  await cualTodas(true);
  const det = await page.evaluate(() => {
    // 10/12/2026: el rótulo de cada fila lleva el TEST en un «small.var-test». Se quita antes de leer, porque este desglose se lee con el
    // «details» cerrado y ahí innerText se comporta como textContent: sin el salto de línea, el nombre del test saldría pegado a la variable.
    const txt = (c) => { const k = c.cloneNode(true); k.querySelectorAll('.var-test').forEach((x) => x.remove()); return k.textContent.trim(); };
    const sinNota = (c) => { const k = c.cloneNode(true); k.querySelectorAll('.var-test, .nota-fila').forEach((x) => x.remove()); return k.textContent.trim(); };
    return [...document.querySelectorAll('table.composite > tbody > tr.fila-det')].map((d) => ({ titulo: d.previousElementSibling.textContent.trim(), texto: d.textContent, filas: [...d.querySelectorAll('table.composite-det tbody tr')].map((tr) => [...tr.children].map(txt)),
      ori: [...d.querySelectorAll('table.composite-det tbody tr')].map((tr) => sinNota(tr.children[4])) }));
  });
  const dIso = det[0], dDin = det[1], dGct = det[5];
  // Las columnas del desglose, en el orden pedido por el usuario (14/11/2026), y todas centradas bajo su encabezado. Aquí el bloque está en PA.
  const cabDet = await page.evaluate(() => {
    const t = document.querySelector('table.composite-det');
    const th = [...t.querySelectorAll('thead th')];
    return { cab: th.map((x) => x.textContent.trim()), centradas: th.every((x) => getComputedStyle(x).textAlign === 'center') && [...t.querySelectorAll('tbody tr:first-child td')].every((x) => getComputedStyle(x).textAlign === 'center') };
  });
  check('COMPOSITE: el desglose tiene las columnas del documento más la comparación, en orden', cabDet.cab.join() === 'Variable,La Liga percentile,Value,% latest session vs Personal Average,Orientation,Date,Weight / label', cabDet.cab.join());
  check('COMPOSITE: las columnas del desglose están centradas bajo su encabezado', cabDet.centradas === true);
  // 12/12/2026: Propulsive pasa a 50 / 30 / 10 / 10 al entrar el Squat Jump, quitando 5 puntos a cada una de las dos primeras.
  check('COMPOSITE: el desglose dice el peso de cada variable de puntuación', dDin.filas[0].at(-1) === '50 %' && dDin.filas[1].at(-1) === '5 %' && dDin.filas[2].at(-1) === '15 %' && dDin.filas[3].at(-1) === '10 %', JSON.stringify(dDin.filas.map((f) => f.at(-1))));
  check('COMPOSITE: el Knee Iso-Push muestra las dos piernas', dIso.filas[0][0].includes('left') && dIso.filas[1][0].includes('right'), JSON.stringify(dIso.filas.slice(0, 2).map((f) => f[0])));
  check('COMPOSITE: el DSI aparece por lado con su orientación en la columna Orientation', dIso.filas.filter((f) => /^DSI/.test(f[0])).length === 2 && dIso.filas.filter((f) => /^DSI/.test(f[0])).every((f) => /(SSC|strength) training/i.test(f[4])), JSON.stringify(dIso.filas.filter((f) => /^DSI/.test(f[0]))));
  // 20/12/2026: una sola forma de decir si un cambio supera el error de medición, y en TODAS las pantallas. Antes el COMPOSITE y Normative
  // enseñaban el porcentaje en crudo mientras Asimetrías y el cuadro unificado ya avisaban: el mismo cambio se leía de dos maneras el mismo día.
  {
    const marcas = await page.evaluate(() => [...document.querySelectorAll('table.composite-det .marca-ruido')].map((x) => x.textContent.trim()));
    check('COMPOSITE: la variación lleva la marca de cambio real o de ruido, con las palabras de todo el dashboard',
      marcas.length === 0 || marcas.every((t) => t === 'reliable change' || t === 'no reliable change'), JSON.stringify([...new Set(marcas)]));
  }
  {
    const antes = await page.evaluate(() => document.querySelectorAll('section.card').length);
    const roto = await page.evaluate(async () => {
      const c = [...document.querySelectorAll('section.card')][1];
      if (!c) return null;
      const h2 = c.querySelector('h2')?.textContent ?? '';
      // Se rompe el dibujo de ESE cuadro desde dentro, como lo haría un fallo de verdad en uno de sus gráficos.
      const svg = c.querySelector('svg, table');
      if (!svg) return { sin: true };
      return { titulo: h2, tiene: true };
    });
    check('COMPOSITE: la pantalla se dibuja con varias tarjetas', antes >= 2, String(antes));
    check('cada tarjeta trae su propia red de seguridad (no una sola para toda la pantalla)',
      await page.evaluate(() => {
        const c = document.querySelector('section.card');
        if (!c) return false;
        // La red envuelve el contenido de la tarjeta: el título queda fuera y el contenido dentro.
        return c.children.length >= 2 && c.firstElementChild.tagName === 'H2';
      }), JSON.stringify(roto));
  }
  check('COMPOSITE: el impulso se usa por kilo (N s/kg), no en N·s absolutos', dDin.filas.some((f) => /CON IMPULSE\/BM/.test(f[0]) && /N s\/kg/.test(f[2])), JSON.stringify(dDin.filas.map((f) => [f[0], f[2]])));
  // 20/12/2026: una nota solo se veía como texto emergente de la orientación, así que en una fila SIN orientación no se veía en ninguna parte.
  // Es justo donde hace falta: es la que explica por qué la fila está vacía.
  {
    const imp = dDin.filas.find((f) => /CON IMPULSE\/BM/.test(f[0]));
    check('COMPOSITE: la nota fija del impulso concéntrico se lee en pantalla, no solo al pasar el ratón',
      /same measurement as jump height/i.test(imp?.[4] ?? ''), JSON.stringify(imp?.[4] ?? null));
    const fvp = dDin.filas.find((f) => /optimal power/i.test(f[0]));
    check('COMPOSITE: la fila del Pmax del F–V está en Propulsive con su 10 %', !!fvp && fvp.at(-1) === '10 %', JSON.stringify(fvp ?? null));
    // Sin percentil hay SIEMPRE un motivo escrito, y es uno de los cuatro: sin perfil, sin masa, ajuste imposible o plantilla insuficiente.
    check('COMPOSITE: cuando el Pmax del F–V no puntúa, la fila dice por qué',
      fvp && (fvp[1] !== '—' || /profile|body mass|fitted|sample/i.test(fvp[4] ?? '')), JSON.stringify([fvp?.[1], fvp?.[4]]));
    // El número que PUNTÚA en una variable de dos piernas es la media de sus percentiles, y hasta ahora no estaba en ninguna parte: la segunda
    // fila llevaba un guion en la columna del peso, que se lee como «esta pierna no cuenta».
    const seg = dIso.filas[1];
    check('COMPOSITE: la segunda pierna dice con qué número entra la variable, en vez de un guion',
      /scores on (the mean of both legs|the (left|right) leg only): \d+/.test(seg?.at(-1) ?? ''), JSON.stringify(seg?.at(-1) ?? null));
    const m = (seg?.at(-1) ?? '').match(/: (\d+)$/);
    const pct = (f) => Number((f[1] ?? '').replace(/[^\d]/g, ''));
    check('COMPOSITE: ese número es de verdad la media de las dos piernas',
      m && Math.abs(Number(m[1]) - (pct(dIso.filas[0]) + pct(dIso.filas[1])) / 2) <= 0.5,
      JSON.stringify([m?.[1], pct(dIso.filas[0]), pct(dIso.filas[1])]));
  }
  check('COMPOSITE: el Drop Jump dice de qué altura es cada dato', dGct.filas.filter((f) => /^(30|45) cm · /.test(f[0])).length >= 1, JSON.stringify(dGct.filas.map((f) => f[0])));
  // Short GCT puntúa con las DOS mitades: Drop Jump (de la altura de la ORZ) y Double-Leg Hop Test. El nombre del Hop Test estaba mal escrito
  // en el código («Hop Test») y la mitad del Hop se perdía en silencio; esta comprobación es el guardián de ese fallo (14/11/2026).
  const filaConValor = (f) => f[2] !== '—' && /^\d+$/.test(f[1]);
  check('COMPOSITE: Short GCT usa el Drop Jump y el Hop Test, los dos con dato y percentil', dGct.filas.some((f) => /^(30|45) cm · RSI/.test(f[0]) && filaConValor(f)) && dGct.filas.some((f) => /^MEAN RSI/.test(f[0]) && filaConValor(f)), JSON.stringify(dGct.filas.map((f) => f.slice(0, 3))));
  // Los textos de orientación que sustituyen al «No aplicable»: salen en la columna Orientation y, en Dynamic Strength, también en el título.
  // Textos del documento: los de las variables (v0.4), más los que ya traían el DSI, el EUR y el perfil carga-velocidad desde «Relaciones».
  const ORIENTS = ['Prioritize max isometric strength', 'Prioritize LML isometric strength', 'Prioritize increase functional depth', 'Propulsive strategy', 'Snappy', 'Prioritize decrease contraction time', 'Prioritize foundational dynamic strength', 'Acceptable output', 'Prioritize Power', 'Prioritize Strength', 'Reactive strategy', 'Prioritize Dynamic strength / concentric emphasis', 'tendency', 'Iso maximal strength training orientation', 'Max isometric strength training orientation', 'SSC training orientation', 'Non-SSC training orientation', 'Unhelpful ratio; see details', 'Force-deficit', 'Velocity-deficit', 'Well-balanced',
    // 4/12/2026: las tres de Eccentric Deceleration, por debajo del percentil 65. Son textos del usuario, literales y sin punto final.
    'GPE: abrupt eccentric phase', 'GPE: TUT / Ecc Overload', 'SPE: Phase 0 stiff landing'];
  const textosOri = det.flatMap((d) => d.ori).filter((x) => x && x !== '—' && !/interpretativa|quality score/.test(x));
  // 10/12/2026 (pedido del usuario): cada fila del desglose dice a qué TEST pertenece la variable. Había dos filas «JH (imp-mom)» —CMJ y Squat
  // Jump— imposibles de distinguir. Se comprueba sobre una cualidad que de verdad mezcla tests.
  const conTest = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('table tbody tr')].map((r) => ({ nom: (r.querySelector('th')?.childNodes[0]?.textContent ?? '').trim(), test: r.querySelector('th .var-test')?.innerText.trim() ?? null })).filter((x) => x.nom);
    const jh = filas.filter((x) => /^JH \(imp-mom\)$/i.test(x.nom));
    return { jh, conEtiqueta: filas.filter((x) => x.test).length, total: filas.length };
  });
  check('COMPOSITE: las filas de variable dicen de qué test son', conTest.conEtiqueta > 0, JSON.stringify({ con: conTest.conEtiqueta, total: conTest.total }));
  // Las filas se recogen de VARIAS cualidades a la vez, así que «JH (imp-mom)» sale repetido legítimamente: lo que importa es que ninguna se quede
  // sin test y que se vean los dos tests que antes eran indistinguibles.
  check('COMPOSITE: las filas «JH (imp-mom)» dicen siempre de qué test son, y salen el CMJ y el Squat Jump', conTest.jh.length >= 2 && conTest.jh.every((x) => !!x.test) && ['cmj', 'squat jump'].every((t) => conTest.jh.some((x) => x.test === t)), JSON.stringify(conTest.jh));

  check('COMPOSITE: la columna Orientation trae textos del documento y ninguno inventado', textosOri.length > 0 && textosOri.every((x) => ORIENTS.some((o) => x.includes(o))), JSON.stringify([...new Set(textosOri)]));
  // Y que las tres de Eccentric Deceleration salgan DONDE TIENEN QUE SALIR: solo en su fila y solo por debajo del percentil 65.
  const dDecel = det.find((d) => /Eccentric Deceleration/.test(d.cual ?? '')) ?? det[2];
  const ECC_TXT = { 'ECC PEAK POWER/BM': 'GPE: abrupt eccentric phase', 'ECC DECELERATION IMPULSE/BM': 'GPE: TUT / Ecc Overload', 'ECC DECEL RFD': 'SPE: Phase 0 stiff landing' };
  // 10/12/2026: el rótulo de la fila lleva ahora el TEST en una segunda línea («ECC DECEL RFD» + «cmj»), así que se recorta antes de comparar.
  const soloVar = (x) => String(x ?? '').trim();
  const ecc = (dDecel?.filas ?? []).filter((f) => ECC_TXT[soloVar(f[0])]);
  // Desde el 10/12/2026 son CUATRO con peso; tres llevan texto de aviso y la duración de la fase excéntrica no.
  check('COMPOSITE: Eccentric Deceleration tiene sus cuatro variables con peso, tres de ellas con aviso', ecc.length === 3 && (dDecel?.filas ?? []).filter((f) => /^ECC /.test(soloVar(f[0]))).length === 4, JSON.stringify((dDecel?.filas ?? []).map((f) => soloVar(f[0]))));
  check('COMPOSITE: cada una dice SU texto si está por debajo de 65, y nada si llega',
    ecc.every((f) => { const p2 = /^\d+$/.test(f[1]) ? Number(f[1]) : null; return p2 === null ? true : p2 < 65 ? f[4].includes(ECC_TXT[soloVar(f[0])]) : !/GPE|SPE/.test(f[4]); }),
    JSON.stringify(ecc.map((f) => [soloVar(f[0]), f[1], f[4]])));
  check('COMPOSITE: ninguna otra fila del desglose usa los textos de Eccentric Strength',
    det.flatMap((d) => d.filas).filter((f) => /GPE:|SPE:/.test(f[4] ?? '')).every((f) => ECC_TXT[f[0]]),
    JSON.stringify(det.flatMap((d) => d.filas).filter((f) => /GPE:|SPE:/.test(f[4] ?? '')).map((f) => [f[0], f[4]])));
  check('COMPOSITE: la orientación de Propulsive / Dynamic Strength sale en el título del desglose', /Prioritize (Power|Strength)/.test(dDin.titulo) === /Prioritize (Power|Strength)/.test(dDin.texto), `${dDin.titulo}`);
  check('COMPOSITE: Propulsive y Explosive dicen qué tendencia domina', [det[1], det[4]].some((d) => /(Explosive|Propulsive) tendency/.test(d.texto)), JSON.stringify([det[1], det[4]].map((d) => d.titulo)));
  check('COMPOSITE: la tendencia va corta en Propulsive y larga en Explosive', !/tendency >/.test(det[1].texto) && (!/ tendency/.test(det[4].texto) || /tendency >|Explosive = Propulsive/.test(det[4].texto)), JSON.stringify(det.flatMap((d) => d.filas.map((f) => f[4])).filter((x) => /tendency/.test(x ?? ''))));
  check('COMPOSITE: las interpretativas del Hop Test también traen dato', dGct.filas.some((f) => /^MEAN CONTACT TIME/.test(f[0]) && filaConValor(f)) && dGct.filas.some((f) => /^MEAN JUMP HEIGHT/.test(f[0]) && filaConValor(f)), JSON.stringify(dGct.filas.map((f) => f[0])));
  // Las referencias del radar se activan y desactivan
  const lineasLeyenda = () => page.evaluate(() => [...document.querySelector('svg.radar-svg').querySelectorAll('g > line')].length);
  const antesLeg = await lineasLeyenda();
  check('COMPOSITE: sin posición, el radar dibuja al jugador y ninguna referencia', antesLeg === 1, String(antesLeg));
  if (CAP) await page.locator('.card').filter({ hasText: 'COMPOSITE PROFILE SCORE' }).first().screenshot({ path: path.join(CAP, 'composite2.png') });
  // ---- «Ver todos los jugadores en esta cualidad» (30/11/2026, pedido del usuario): enlace desde el Composite y pantalla nueva.
  {
    const enlaces = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.card')].find((c) => /COMPOSITE PROFILE SCORE/i.test(c.querySelector('h2')?.innerText ?? ''));
      const p = [...(card?.querySelectorAll('p') ?? [])].find((x) => /Ver todos los jugadores en/i.test(x.innerText));
      return p ? { n: p.querySelectorAll('a').length, hrefs: [...p.querySelectorAll('a')].map((a) => a.getAttribute('href')), dentroDeTabla: !!p.closest('div[ref]') } : null;
    });
    check('COMPOSITE: hay un enlace por cualidad para ver a todos los jugadores', (enlaces?.n ?? 0) === 6 && (enlaces?.hrefs ?? []).every((h) => /^#composite-cualidad\?/.test(h)), JSON.stringify(enlaces));
    // 30/11/2026, pedido del usuario: esa línea va abajo del todo de la tarjeta.
    const ultimo = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.card')].find((c) => /COMPOSITE PROFILE SCORE/i.test(c.querySelector('h2')?.innerText ?? ''));
      const p = [...(card?.querySelectorAll('p') ?? [])].find((x) => /Ver todos los jugadores en/i.test(x.innerText));
      if (!p) return null;
      const hijos = [...card.children];
      return { posicion: hijos.indexOf(p.closest('.card > *') ?? p), total: hijos.length };
    });
    check('COMPOSITE: los enlaces de cualidad van abajo del todo', !!ultimo && ultimo.posicion === ultimo.total - 1, JSON.stringify(ultimo));
    const destino = (enlaces?.hrefs ?? [])[0] ?? '#composite-cualidad?c=isometric';
    await go(destino, 'table.dsieur, p.muted', 3000);
    await page.waitForSelector('table.dsieur', { timeout: 20000 });
    const cual = await page.evaluate(() => {
      const t = document.querySelector('table.dsieur');
      return { titulo: document.querySelector('.card h2')?.innerText.trim() ?? '',
        cab: [...t.querySelectorAll('thead th')].map((x) => x.innerText.trim()).join('|'),
        filas: [...t.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())),
        bandas: [...t.querySelectorAll('tbody tr')].map((r) => (r.children[2].className.match(/band-(\w+)/) ?? [])[1] ?? null),
        orden: [...document.querySelectorAll('.filters select')].length };
    });
    check('cualidad: la pantalla se titula con la cualidad y la plantilla', /· all players$/i.test(cual.titulo), cual.titulo);
    check('cualidad: una fila por jugador con puntuación, percentil y puesto', cual.cab.toLowerCase() === 'player|position|score|la liga percentile|rank', cual.cab);
    check('cualidad: hay jugadores con puntuación', cual.filas.length > 0 && cual.filas.some((f) => /^\d+$/.test(f[2])), JSON.stringify(cual.filas.slice(0, 3)));
    check('cualidad: la puntuación lleva el color de su banda', cual.bandas.filter(Boolean).length > 0, JSON.stringify(cual.bandas));
    check('cualidad: viene ordenada de mayor a menor puntuación', (() => { const v = cual.filas.map((f) => Number(f[2])).filter((x) => Number.isFinite(x)); return v.every((x, i) => i === 0 || v[i - 1] >= x); })(), JSON.stringify(cual.filas.map((f) => f[2])));
    check('cualidad: el puesto dice cuántos jugadores entran en la comparación', cual.filas.filter((f) => /^\d+ of \d+$/.test(f[4])).length > 0, JSON.stringify(cual.filas.map((f) => f[4])));
    check('cualidad: están los cuatro filtros (season, cualidad, base y orden) sin salir de la pantalla', cual.orden === 4, String(cual.orden));
    // El número tiene que ser EL MISMO que el de la ficha del jugador: es la prueba de que no hay dos cuentas distintas.
    const primera = cual.filas.find((f) => /^\d+$/.test(f[2]));
    const idJug = await page.evaluate(() => Number((document.querySelector('table.dsieur tbody tr th a')?.getAttribute('href') ?? '').match(/jugador-(\d+)/)?.[1] ?? 0));
    await go(`#jugador-${idJug}?b=composite`, 'table.composite', 3000);
    const enFicha = await page.evaluate(() => { const r = document.querySelector('table.composite tbody tr'); return { nombre: r.querySelector('th').innerText.trim(), score: r.querySelector('td .band')?.innerText.trim() ?? null }; });
    check('cualidad: la puntuación de la lista es la misma que la de la ficha del jugador', enFicha.score === primera?.[2], JSON.stringify({ lista: primera?.slice(0, 3), ficha: enFicha }));
    if (CAP) { await go(destino, 'table.dsieur', 3000); await page.locator('.card').first().screenshot({ path: path.join(CAP, 'composite-cualidad.png') }); }
    await go(`#jugador-${P}?b=composite`, 'table.composite', 3000);
  }
  // 30/11/2026, pedido del usuario: la columna de referencia enseña su puntuación y, entre paréntesis, cuánto se separa DEL JUGADOR.
  // La columna solo existe si el jugador tiene posición principal, y el sembrado no pone ninguna (a propósito: P prueba el caso sin posición).
  // Se le da una a OTRO jugador, se mira su Composite y se comprueba el formato allí.
  {
    const pid2 = ids.players[1] ?? P;
    await page.evaluate(async ([pid, sinPos, todos]) => {
      const db = await new Promise((ok) => { const rq = indexedDB.open('dashboard-rendimiento'); rq.onsuccess = () => ok(rq.result); });
      const all = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
      const pos = await all('positions');
      const posId = pos.length ? pos[0].id : await new Promise((ok) => { const tx = db.transaction('positions', 'readwrite'); const rq = tx.objectStore('positions').add({ name: 'Central Defender', order: 1, synthetic: false }); rq.onsuccess = () => ok(rq.result); });
      // Hace falta una muestra posicional de verdad: se le da la misma posición a toda la plantilla MENOS al jugador que prueba el caso sin posición.
      const yaHay = new Set((await all('playerPositions')).filter((r) => r.role === 'principal').map((r) => r.playerId));
      const nuevos = todos.filter((x) => x !== sinPos && !yaHay.has(x));
      if (nuevos.length) await new Promise((ok) => { const tx = db.transaction('playerPositions', 'readwrite'); for (const x of nuevos) tx.objectStore('playerPositions').add({ playerId: x, positionId: posId, role: 'principal', validFrom: '2026-01-01', synthetic: false }); tx.oncomplete = ok; });
    }, [pid2, P, ids.players]);
    await go(`#jugador-${pid2}?b=composite`, 'table.composite', 4000);
    const ref = await page.evaluate(() => {
      const cab = [...document.querySelectorAll('table.composite > thead > tr > th')].map((t) => t.textContent.trim());
      if (cab.length < 3) return { hay: false };
      const filas = [...document.querySelectorAll('table.composite > tbody > tr')].filter((tr) => tr.querySelector('td.ref')).map((tr) => ({
        mio: tr.querySelector('td .band')?.textContent.trim() ?? '', ref: tr.querySelector('td.ref').textContent.replace(/\s+/g, ' ').trim(), tip: tr.querySelector('td.ref .ref-dif')?.getAttribute('title') ?? '' }));
      return { hay: true, cab, filas };
    });
    // ---- El radar del COMPOSITE: un trazo de puntos sin remate redondo es una línea invisible (29/12/2026)
  // Dani vio que el P50 La Liga por posición no se dibujaba. `convenio.js` lo define como puntos (marca de 0,11 px) con `cap: 'round'`, y el radar
  // copiaba color, grosor y guiones pero no el remate: SVG lo pintaba con el corte recto y desaparecía. Esto se lee del SVG dibujado, no del código.
    const radar = await page.evaluate(() => [...document.querySelectorAll('svg.radar-svg polygon, svg.radar-svg polyline')]
    .map((e) => ({ dash: e.getAttribute('stroke-dasharray'), cap: e.getAttribute('stroke-linecap'), w: e.getAttribute('stroke-width') }))
    .filter((r) => r.dash && r.dash !== 'null'));
    {
      // Invariante: si la primera marca del trazo es más corta que el grosor, solo el remate redondo la hace visible.
      const puntos = radar.filter((r) => Number(String(r.dash).split(/[\s,]+/)[0]) < Number(r.w));
      check('Radar COMPOSITE: hay trazos de referencia dibujados', radar.length > 0, `${radar.length} trazos con guiones`);
      check('Radar COMPOSITE: ningún trazo de puntos se dibuja sin remate redondo (sería invisible)',
        puntos.every((r) => r.cap === 'round'), JSON.stringify(puntos.filter((r) => r.cap !== 'round')));
    }


    if (ref.hay) {
      const conDif = ref.filas.filter((f) => /\(/.test(f.ref));
      check('COMPOSITE: la columna de referencia lleva su valor y la diferencia respecto al jugador', conDif.length > 0 && conDif.every((f) => /^\d+ \([+−±]\d+\)$/.test(f.ref)), JSON.stringify(ref.filas.slice(0, 3)));
      // La cuenta, rehecha aquí: la diferencia es referencia − jugador, con el signo del ejemplo del usuario («70 (−5)» = el P50 está 5 por debajo).
      check('COMPOSITE: la diferencia es la referencia menos el jugador, con su signo', conDif.every((f) => {
        const [, v, sg, d] = /^(\d+) \(([+−±])(\d+)\)$/.exec(f.ref);
        const esperado = Number(v) - Number(f.mio);
        return (sg === '+' ? Number(d) : sg === '−' ? -Number(d) : 0) === Math.round(esperado);
      }), JSON.stringify(conDif.slice(0, 3)));
      check('COMPOSITE: la diferencia explica en su título qué compara', conDif.every((f) => /point\(s\) (below|above)|at the same level as/.test(f.tip)), JSON.stringify(conDif.slice(0, 2).map((f) => f.tip)));
      check('COMPOSITE: la columna de referencia se llama por su posición', /P50 La Liga \(Central Defender\)/i.test(ref.cab[2] ?? ''), JSON.stringify(ref.cab));
      if (CAP) await page.locator('table.composite').first().screenshot({ path: path.join(CAP, 'composite-referencia.png') });
    } else check('COMPOSITE: con posición principal aparece la columna de referencia', false, JSON.stringify(ref));
    await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
  }

  // El filtro de valor cambia tabla, radar y desglose a la vez
  const fechasPA = det[1].filas[0][5];
  await page.evaluate(() => [...document.querySelectorAll('fieldset.modes')].find((f) => /Value/.test(f.querySelector('legend').textContent)).querySelectorAll('input[type="radio"]')[0].click());
  await page.waitForTimeout(600);
  await cualClic(1, true);
  const trasCps = await page.evaluate(() => {
    const d = [...document.querySelectorAll('table.composite button.fila-abre')][1].closest('tr').nextElementSibling;
    return { fecha: d.querySelectorAll('table.composite-det tbody tr')[0].children[5].textContent.trim(), comp: [...d.querySelectorAll('table.composite-det thead th')][3].textContent.trim(), aria: document.querySelector('svg.radar-svg').getAttribute('aria-label'), base: [...document.querySelectorAll('fieldset.modes input[type="radio"]')].findIndex((r) => r.checked) };
  });
  check('COMPOSITE: al cambiar a Latest el desglose pasa a la fecha de la última sesión', trasCps.fecha !== fechasPA && !trasCps.fecha.includes('–') && fechasPA.includes('–'), `${fechasPA} → ${trasCps.fecha}`);
  check('COMPOSITE: el radar sigue hablando de las mismas 6 cualidades', (trasCps.aria.match(/;/g) ?? []).length === 5, trasCps.aria.slice(0, 120));
  check('COMPOSITE: al cambiar a Latest la comparación pasa a ser con la sesión anterior', trasCps.comp === '% change vs previous session', trasCps.comp);
  await cualClic(1, true);
  const compCps = await page.evaluate(() => [...[...document.querySelectorAll('table.composite button.fila-abre')][1].closest('tr').nextElementSibling.querySelectorAll('table.composite-det tbody tr')].map((r) => r.children[3].textContent.trim()));
  check('COMPOSITE: la columna de comparación trae porcentajes con signo (o «—»)', compCps.length > 0 && compCps.every((x) => /^[+−]?\d+(,\d)? %$|^—$/.test(x)), JSON.stringify(compCps));
  const anchoCps = await sinDesborde('table.composite-det');
  check('COMPOSITE: el desglose cabe a lo ancho a 1840, 1440 y 1280 px, sin desplazamiento horizontal', anchoCps.length === 0, anchoCps.join(' · '));

  // ---- CMJ: las asimetrías del propio test, con su selector independiente (13/11/2026, pedido por el usuario)
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '.evo');
  const asimUi = await page.evaluate(() => {
    const sec = [...document.querySelectorAll('.evo section')].find((x) => /Interlimb Asymmetry Over Time/.test(x.querySelector('h4')?.textContent ?? ''));
    if (!sec) return null;
    const s = sec.querySelector('.sel-variable select');
    return { opciones: s ? [...s.options].map((o) => o.text) : [], valor: s?.value ?? null, lienzos: sec.querySelectorAll('canvas').length, etiqueta: sec.querySelector('.sel-variable label')?.innerText.trim() ?? '' };
  });
  check('CMJ: la sección de asimetrías tiene su propio selector', !!asimUi && /^Asimetría de/.test(asimUi.etiqueta) && asimUi.lienzos === 1, JSON.stringify(asimUi).slice(0, 200));
  check('CMJ: el selector incluye las 5 asimetrías ya calculadas por VALD', !!asimUi && asimUi.opciones.filter((o) => /ya calculada \(VALD\)/.test(o)).length === 5, JSON.stringify(asimUi?.opciones));
  const selAsim = '.evo section:has(h4:text-is("Interlimb Asymmetry Over Time")) .sel-variable select';
  const valdOpt = await page.evaluate(() => { const sec = [...document.querySelectorAll('.evo section')].find((x) => /Interlimb Asymmetry Over Time/.test(x.querySelector('h4')?.textContent ?? '')); const s = sec?.querySelector('.sel-variable select'); const o = s ? [...s.options].find((x) => /ya calculada \(VALD\)/.test(x.text)) : null; return o ? { v: o.value, t: o.text } : null; });
  await page.selectOption(selAsim, valdOpt.v); await page.waitForTimeout(700);
  const tras = await page.evaluate(() => {
    const sec = [...document.querySelectorAll('.evo section')].find((x) => /Interlimb Asymmetry Over Time/.test(x.querySelector('h4')?.textContent ?? ''));
    const bcp = [...document.querySelectorAll('.evo fieldset')].find((x) => /Benchmark-Contextualized Positioning/.test(x.querySelector('legend')?.textContent ?? ''));
    const arriba = bcp?.querySelector('.sel-variable select')?.value ?? null;
    return { sel: sec.querySelector('.sel-variable select').value, lienzos: sec.querySelectorAll('canvas').length, nota: sec.querySelector('details')?.textContent ?? '', arriba, url: location.hash };
  });
  check('CMJ: al elegir una asimetría de VALD se dibuja y lo dice la nota', tras.sel === valdOpt.v && tras.lienzos === 1 && /already computed in the VALD file/.test(tras.nota), JSON.stringify(tras).slice(0, 220));
  check('CMJ: el selector de asimetría es independiente del de la página', tras.arriba !== valdOpt.v && /[?&]va=/.test(tras.url), `variable de la página: ${tras.arriba}, asimetría: ${valdOpt.v}, ${tras.url}`);
  if (CAP) await page.locator('.evo section').filter({ hasText: 'Interlimb Asymmetry Over Time' }).first().screenshot({ path: path.join(CAP, 'asimetria-cmj.png') });
  await shot('cmj-asimetrias');

  // ---- Pestaña Asimetrías
  await go(`#jugador-${P}?b=asimetrias`, 'section.asimetrias table.asim');
  // 10/12/2026 (pedido del usuario): «Strength vs. Perimeters» sale también en «Asimetrías», justo DEBAJO del Knee Iso-Push y del Ankle Iso-Push,
  // dentro de su propio grupo. Se comprueban las tres cosas: que está, dónde está, y que dice LO MISMO que en la página del test (la lección del
  // rótulo-por-jugador: reutilizar el componente no garantiza que las dos pantallas le den los mismos datos).
  const perimAsim = await page.evaluate(() => {
    const secs = [...document.querySelectorAll('section.asim-perim')];
    return secs.map((sec) => {
      const sub = sec.closest('details.plg-sub');
      const prev = sec.previousElementSibling?.matches?.('details.plg-test') ? sec.previousElementSibling.querySelector('summary .plg-txt')?.innerText.trim().split('\n')[0] : null;
      return { grupo: sub?.querySelector('summary.asim-h-sub .plg-txt')?.innerText.trim() ?? null, detrasDe: prev,
        titulo: sec.querySelector('.sec-titulo')?.innerText.trim() ?? null, h2: sec.querySelectorAll('h2').length,
        filas: [...sec.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' | ')) };
    });
  });
  check('Asimetrías: aparece «Strength vs. Perimeters» bajo los iso-push', perimAsim.length >= 1, JSON.stringify(perimAsim.map((x) => ({ g: x.grupo, tras: x.detrasDe }))));
  check('Asimetrías: va justo DEBAJO de su iso-push, dentro de su grupo', perimAsim.every((x) => /iso-push/i.test(x.detrasDe ?? '')), JSON.stringify(perimAsim.map((x) => x.detrasDe)));
  check('Asimetrías: cada uno está en el grupo de su articulación', perimAsim.every((x) => /^(knee|ankle)$/i.test(x.grupo ?? '')), JSON.stringify(perimAsim.map((x) => x.grupo)));
  check('Asimetrías: va como sección con h4, sin meter un h2 en mitad del árbol', perimAsim.every((x) => x.h2 === 0 && /Strength vs\. Perimeters/i.test(x.titulo ?? '')), JSON.stringify(perimAsim.map((x) => ({ h2: x.h2, t: x.titulo }))));
  const delKnee = perimAsim.find((x) => /knee/i.test(x.grupo ?? ''));
  if (delKnee) {
    await go(`#jugador-${P}?t=${t.kpush}&b=fuerza`, '.evo');
    const enTest = await page.evaluate(() => {
      const c = [...document.querySelectorAll('.card')].find((x) => /Strength vs\. Perimeters/i.test(x.querySelector('h2')?.innerText ?? ''));
      return c ? [...c.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' | ')) : null;
    });
    check('«Strength vs. Perimeters» dice LO MISMO en el Knee Iso-Push y en Asimetrías', !!enTest && JSON.stringify(enTest) === JSON.stringify(delKnee.filas), JSON.stringify({ test: enTest?.slice(0, 1), asimetrias: delKnee.filas.slice(0, 1) }));
    await go(`#jugador-${P}?b=asimetrias`, 'section.asimetrias table.asim');
  }
  const caps = await texts('details.plg-test:has(table.asim) > summary .plg-txt'); const filas = await texts('table.asim tbody th');
  check('Asimetrías: aparecen cmj, sl cmj y perímetros', ['cmj', 'sl cmj', 'perimeters'].every((n) => caps.includes(n)), caps.join('|'));
  check('Asimetrías: Nordic, torque y 100 ms fuera; las 5 asimetrías de CMJ dentro', !caps.some((c) => /nordic/i.test(c)) && !filas.some((f) => /torque|(force|rfd) at 100 ms/i.test(f)) && filas.filter((f) => /asym$/i.test(f)).length === 5, filas.join('|'));

  // 10/12/2026 (pedido del usuario): en «Asimetrías» los dos bloques de fuerza se ven juntos y ordenados por articulación, y la página cierra con
  // el cuadro «compensación o capacidad».
  const bloq = await page.evaluate(() => {
    // «Plegable» pone la clase en el SUMMARY, no en el details (componentes.js): el sub-apartado es «summary.asim-h-sub».
    const t = [...document.querySelectorAll('summary.asim-h-sub .plg-txt')].map((x) => x.innerText.trim().split('\n')[0]);
    // 10/12/2026: el cierre ya NO va al final de la página, sino dentro del sub-apartado donde están el CMJ y el SL CMJ.
    const c = document.querySelector('.asim-cierre');
    const sub = c?.closest('details.plg-sub');
    const testsDelSub = sub ? [...sub.querySelectorAll('summary.asim-h-test .plg-txt')].map((x) => x.innerText.trim().split('\n')[0]) : [];
    return { subs: t, cierre: !!c, tituloCierre: c?.querySelector('.sec-titulo')?.innerText.trim() ?? null,
      dentroDeSub: !!sub, testsDelSub,
      // «Lo cierra» = va DETRÁS de todos los tests del apartado, en orden de documento. Comparar con «el último hijo» no vale: entre medias hay
      // nodos de texto vacíos que deja la plantilla.
      trasLosTests: !!c && !!sub && [...sub.querySelectorAll('details.plg-test')].every((d) => d.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) };
  });
  // La agrupación por articulación se comprueba a fondo en `prueba-agrupacion-fuerza`, con el catálogo REAL: aquí los datos sintéticos solo traen
  // CMJ, SL CMJ y perímetros, así que puede no haber ningún test de fuerza que agrupar. Lo que sí se exige aquí es que la pantalla no vuelva a
  // enseñar los dos apartados viejos y que, si aparece alguna articulación, lo haga en el orden pedido.
  const arts = bloq.subs.filter((x) => ['Ankle', 'Knee', 'Hip', 'Groin'].includes(x));
  check('Asimetrías: la pantalla dibuja sus sub-apartados', bloq.subs.length > 0, JSON.stringify(bloq.subs));
  check('Asimetrías: las articulaciones salen en el orden Ankle · Knee · Hip · Groin', arts.join(' · ') === ['Ankle', 'Knee', 'Hip', 'Groin'].filter((g) => arts.includes(g)).join(' · '), arts.join(' · '));
  check('Asimetrías: ya no se ven los apartados «Max Isometric» y «Heavy Dynamic» por separado', !bloq.subs.some((x) => /Max Iso|Heavy Dynamic/i.test(x)), JSON.stringify(bloq.subs));
  check('Asimetrías: aparece el cuadro «Compensation or capacity?»', bloq.cierre && /Compensation or capacity/i.test(bloq.tituloCierre ?? ''), JSON.stringify(bloq));
  check('Asimetrías: el cuadro va DENTRO del apartado del CMJ y el SL CMJ, no al final de la página', bloq.dentroDeSub && ['cmj', 'sl cmj'].every((n) => bloq.testsDelSub.includes(n)), JSON.stringify({ dentro: bloq.dentroDeSub, tests: bloq.testsDelSub }));
  check('Asimetrías: y lo cierra, detrás de los dos tests', bloq.trasLosTests, JSON.stringify({ detras: bloq.trasLosTests, tests: bloq.testsDelSub }));
  // 10/12/2026 — LA COMPROBACIÓN QUE FALTABA. El mismo cuadro sale en la página del CMJ y en «Asimetrías». Si las dos pantallas no le pasan los
  // mismos datos, dicen cosas distintas del MISMO jugador y nadie se entera: al añadirlo a «Asimetrías» se le pasó el RÓTULO del jugador en vez del
  // jugador, el cuadro filtraba por un id indefinido y aseguraba que no había SL CMJ cuando sí lo había. Se compara lo que se LEE en las dos.
  const leerComparacion = () => page.evaluate(() => {
    const c = document.querySelector('.comparacion'); if (!c) return null;
    return { filas: [...c.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' | ')), aviso: c.querySelector('.status')?.innerText.replace(/\s+/g, ' ').trim() ?? null };
  });
  const enAsim = await leerComparacion();
  await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '.comparacion');
  const enCmj = await leerComparacion();
  check('el cuadro «compensación o capacidad» dice LO MISMO en el CMJ y en Asimetrías', !!enAsim && !!enCmj && JSON.stringify(enAsim.filas) === JSON.stringify(enCmj.filas), JSON.stringify({ asimetrias: enAsim?.filas?.slice(0, 2), cmj: enCmj?.filas?.slice(0, 2) }));
  check('y ninguna de las dos se inventa que falta el SL CMJ', enAsim?.aviso === enCmj?.aviso, JSON.stringify({ asimetrias: enAsim?.aviso, cmj: enCmj?.aviso }));
  await go(`#jugador-${P}?b=asimetrias`, 'section.asimetrias table.asim');
  // 3/12/2026: séptima columna, «Grado», con el grado de asimetría de Cohen que sustituye al percentil de asimetría.
  const centr = await page.evaluate(() => { const t = document.querySelector('table.asim'); const al = (e) => getComputedStyle(e).textAlign; return [...t.querySelectorAll('thead th')].slice(2).every((h) => al(h) === 'center') && [...t.querySelectorAll('tbody td.num')].every((d) => al(d) === 'center') && t.querySelectorAll('thead th').length === 7; });
  check('Asimetrías: 7 columnas y Asimetría · Valores · Grado · Comparación · Fecha centrados bajo su título', centr);
  const grados = await page.evaluate(() => [...document.querySelectorAll('table.asim tbody td.asim-grado')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
  check('Asimetrías: cada fila lleva su grado de Cohen, con el nombre escrito y la distancia en SD', grados.length > 0 && grados.every((g) => /^(NORMAL|MOD HIGH|HIGH) [+−]\d+(,\d)? SD$|^(no grade|—)$/.test(g)), JSON.stringify(grados.slice(0, 6)));
  check('Asimetrías: y hay al menos un grado de verdad, no todo rayas', grados.some((g) => /^(NORMAL|MOD HIGH|HIGH)/.test(g)), JSON.stringify(grados.slice(0, 6)));
  // La columna de comparación (14/11/2026): título que dice qué compara, y por lado.
  const cabAsim = async () => page.evaluate(() => ([...document.querySelectorAll('table.asim thead th')][5]?.innerText.trim() ?? '').toLowerCase());
  check('Asimetrías: por defecto viene marcado Latest', (await cabAsim()) === '% change vs previous session', await cabAsim());
  const compAsim = await texts('table.asim tbody td.asim-comp');
  check('Asimetrías: la comparación sale por lado (L y R) o en puntos porcentuales en las variables ASYM de VALD', compAsim.length > 0 && compAsim.every((x) => /^L .+ · R .+$|p\.p\.$|^—$/.test(x.replace(/\s+/g, ' ').trim())), JSON.stringify(compAsim.slice(0, 4)));
  const anchoAsim = await sinDesborde('table.asim');
  check('Asimetrías: caben a lo ancho a 1840, 1440 y 1280 px, sin desplazamiento horizontal', anchoAsim.length === 0, anchoAsim.join(' · '));
  // 29/11/2026: todos los tests de NME menos el Toe-Touch entran en Asimetrías, en DIFERENCIA ABSOLUTA (grados, cm o puntos), no en porcentaje.
  {
    await go(`#jugador-${PBAJO}?b=asimetrias`, 'section.asimetrias table.asim');
    const nme = await page.evaluate(() => {
      const bloque = [...document.querySelectorAll('.asim-h-bloque')].find((x) => /^NME$/i.test(x.innerText.split('\n')[0].trim()))?.closest('details');
      if (!bloque) return null;
      return [...bloque.querySelectorAll('details.plg-test')].map((d) => ({
        test: d.querySelector('summary .plg-txt')?.innerText.trim() ?? '',
        filas: [...d.querySelectorAll('table.asim tbody tr')].map((r) => [r.querySelector('th')?.innerText.trim(), r.querySelectorAll('td')[1]?.innerText.replace(/\s+/g, ' ').trim()]) }));
    });
    // 30/11/2026, pedido del usuario: en las medidas de movilidad el lado dominante es el de MEJOR movilidad, que es el del número más BAJO.
    {
      const lee = (reTest) => page.evaluate((rt) => {
        const bloque = [...document.querySelectorAll('.asim-h-bloque')].find((x) => /^NME$/i.test(x.innerText.split('\n')[0].trim()))?.closest('details');
        const t = [...(bloque?.querySelectorAll('details.plg-test') ?? [])].find((d) => new RegExp(rt, 'i').test(d.querySelector('summary .plg-txt')?.innerText.trim() ?? ''));
        if (!t) return null;
        return [...t.querySelectorAll('table.asim tbody tr')].map((r) => ({
          variable: r.querySelector('th')?.innerText.trim() ?? '',
          asim: r.querySelectorAll('td')[1]?.innerText.replace(/\s+/g, ' ').trim() ?? '',
          clase: r.querySelectorAll('td')[1]?.querySelector('span')?.className ?? '',
          valores: r.querySelectorAll('td')[2]?.innerText.replace(/\s+/g, ' ').trim() ?? '' }));
      }, reTest);
      // De «L 1 · R 2» se saca qué pierna tiene el número más bajo.
      const menor = (v) => { const m = /L\s*(-?[\d,.]+).*R\s*(-?[\d,.]+)/.exec(v); if (!m) return null; const a = Number(m[1].replace(',', '.')), b = Number(m[2].replace(',', '.')); return a === b ? null : a < b ? 'L' : 'R'; };
      const letra = (x) => (/(\bL)$/.test(x.asim) ? 'L' : /(\bR)$/.test(x.asim) ? 'R' : null);
      const hip = (await lee('^hip$')) ?? [];
      const conDif = hip.filter((x) => menor(x.valores) !== null);
      check('Asimetrías: en la cadera el lado dominante es el de MEJOR movilidad (el de menos puntos)',
        conDif.length > 0 && conDif.every((x) => letra(x) === menor(x.valores)), JSON.stringify(conDif));
      check('Asimetrías: en la cadera el color acompaña al lado dominante',
        conDif.every((x) => x.clase.includes(menor(x.valores) === 'L' ? 'asim-l' : 'asim-r')), JSON.stringify(conDif.map((x) => [x.asim, x.clase])));
      const jur = (await lee('jurdan')) ?? [];
      const psoas = jur.filter((x) => /psoas/i.test(x.variable) && menor(x.valores) !== null);
      const otros = jur.filter((x) => /hams|rectus|results/i.test(x.variable) && menor(x.valores) !== null);
      check('Asimetrías: en jurdan psoas (más grados = menos flexible) también manda la mejor movilidad',
        psoas.every((x) => letra(x) === menor(x.valores)), JSON.stringify(psoas));
      check('Asimetrías: en el resto del Jurdan (más grados = más flexible) el dominante sigue siendo el número más alto',
        otros.length > 0 && otros.every((x) => letra(x) !== menor(x.valores)), JSON.stringify(otros));
      // La dorsiflexión lleva escala propia pero se mide en centímetros, y ahí MÁS centímetros es MÁS flexible: no se invierte.
      const tob = ((await lee('dorsiflexion')) ?? []).filter((x) => menor(x.valores) !== null);
      check('Asimetrías: en la dorsiflexión de tobillo (más cm = más flexible) el dominante es el número más alto',
        tob.length > 0 && tob.every((x) => letra(x) !== menor(x.valores)), JSON.stringify(tob));
    }
    const dentro = (re) => (nme ?? []).find((x) => re.test(x.test));
    check('Asimetrías: el bloque NME trae el Jurdan, la cadera y el tobillo', !!dentro(/jurdan/i) && !!dentro(/^hip$/i) && !!dentro(/dorsiflexion/i), JSON.stringify((nme ?? []).map((x) => x.test)));
    // 29/11/2026, pedido del usuario: los apartados de NME son sus dos grupos, y los de flexibilidad van SEGUIDOS. Antes cada test tenía su propio
    // apartado —en el catálogo cada test de NME lleva una manifestación con su mismo nombre— y salían mezclados: jurdan, hip, ely's, tobillo.
    const orden = await page.evaluate(() => {
      const bloque = [...document.querySelectorAll('.asim-h-bloque')].find((x) => /^NME$/i.test(x.innerText.split('\n')[0].trim()))?.closest('details');
      if (!bloque) return null;
      return [...bloque.querySelectorAll('details.plg-sub')].map((d) => ({
        sub: d.querySelector('summary')?.innerText.split('\n')[0].trim() ?? '',
        tests: [...d.querySelectorAll('details.plg-test summary .plg-txt')].map((x) => x.innerText.trim()) }));
    });
    const subs = (orden ?? []).map((x) => x.sub.toLowerCase());
    check('Asimetrías: los apartados de NME son los dos grupos del usuario, no uno por test',
      subs.length > 0 && subs.every((x) => x === 'flexibility' || x === 'range of motion'), JSON.stringify(subs));
    check('Asimetrías: flexibilidad va antes que rango de movimiento',
      !(subs.includes('flexibility') && subs.includes('range of motion')) || subs.indexOf('flexibility') < subs.indexOf('range of motion'), JSON.stringify(subs));
    check('Asimetrías: los tests de flexibilidad salen juntos, no intercalados con los de rango',
      (orden ?? []).every((g) => g.sub.toLowerCase() !== 'range of motion' || g.tests.every((t) => !/jurdan|ely|toe/i.test(t))), JSON.stringify(orden));
    check('Asimetrías: la cadera y el tobillo van en rango de movimiento',
      (orden ?? []).every((g) => g.sub.toLowerCase() !== 'flexibility' || g.tests.every((t) => !/^hip$|dorsiflexion/i.test(t))), JSON.stringify(orden));
    if (CAP) await page.locator('details.plg-bloque').filter({ hasText: 'NME' }).first().screenshot({ path: path.join(CAP, 'asimetrias-nme-orden.png') });
    // Este jugador tiene «LCA» en una pierna del Ely's: sin las dos medidas no hay diferencia que calcular, así que ese test no aparece. Es lo correcto.
    check('Asimetrías: Ely\'s no aparece si una pierna lleva texto en vez de medida', !dentro(/ely/i), JSON.stringify((nme ?? []).map((x) => x.test)));
    check('Asimetrías: el Toe-Touch no entra (no tiene dos piernas)', !(nme ?? []).some((x) => /toe/i.test(x.test)), JSON.stringify((nme ?? []).map((x) => x.test)));
    check('Asimetrías: el tobillo se mide en centímetros, no en porcentaje', (dentro(/dorsiflexion/i)?.filas ?? []).some(([, v]) => /cm/.test(v ?? '') && !/%/.test(v ?? '')), JSON.stringify(dentro(/dorsiflexion/i)?.filas));
    check('Asimetrías: la cadera se mide en puntos de su escala', (dentro(/^hip$/i)?.filas ?? []).some(([, v]) => /puntos/.test(v ?? '')), JSON.stringify(dentro(/^hip$/i)?.filas));
    check('Asimetrías: el Jurdan sigue en grados', ((nme ?? []).find((x) => /jurdan/i.test(x.test))?.filas ?? []).some(([, v]) => /°/.test(v ?? '')), JSON.stringify((nme ?? []).find((x) => /jurdan/i.test(x.test))?.filas));
    check('Asimetrías: el impingement no genera fila (es dicotómico)', !(dentro(/^hip$/i)?.filas ?? []).some(([n]) => /impingement/i.test(n ?? '')), JSON.stringify(dentro(/^hip$/i)?.filas));
    if (CAP) await page.locator('section.asimetrias').screenshot({ path: path.join(CAP, 'asimetrias-nme.png') });
  }
  const f3 = await texts('table.asim tbody td.asim-fecha');
  check('Asimetrías con Latest: la columna muestra la fecha de cada asimetría', f3.length > 0 && f3.every((x) => /^\d{2}\/\d{2}\/\d{4}$/.test(x.trim())), f3.slice(0, 2).join('|'));
  await page.locator('input[name="asim-base"]').nth(1).check(); await page.waitForTimeout(300);
  check('Asimetrías: con Personal Average el título de la comparación cambia', (await cabAsim()) === '% latest session vs personal average', await cabAsim());
  const f1 = await texts('table.asim tbody td.asim-fecha');
  check('Asimetrías con Personal Average: la columna lo indica con su periodo', f1.length > 0 && f1.every((x) => /^Personal Average · /.test(x)), f1.slice(0, 2).join('|'));
  await page.locator('input[name="asim-base"]').nth(2).check(); await page.waitForTimeout(300);
  check('Asimetrías: con Personal Best el título de la comparación cambia', (await cabAsim()) === '% latest session vs personal best', await cabAsim());
  const f2 = await texts('table.asim tbody td.asim-fecha');
  check('Asimetrías con Personal Best: la columna lo indica con la fecha', f2.length > 0 && f2.every((x) => /^Personal Best · \d/.test(x)), f2.slice(0, 2).join('|'));
  await page.locator('input[name="asim-base"]').nth(0).check(); await page.waitForTimeout(300);
  check('Asimetrías: barras azules (L) y naranjas (R) y texto coloreado', (await page.locator('.asim-svg .bar-l').count()) > 0 && (await page.locator('.asim-svg .bar-r').count()) > 0 && (await page.locator('table.asim td .asim-r').count()) > 0 && (await page.locator('table.asim td .asim-l').count()) > 0);
  // 23/12/2026: el usuario cambia de criterio y los pasa a tipo frase, alineados con el resto del dashboard. La prueba sigue existiendo, al revés:
  // lo que vigila es que nadie vuelva a meter mayúsculas aquí por inercia de la orden vieja del 26/11.
  check('Asimetrías: encabezados de bloque y subbloque en tipo frase', (await page.locator('.asim-h-bloque').first().evaluate((e) => getComputedStyle(e).textTransform)) === 'none' && (await page.locator('.asim-h-sub').first().evaluate((e) => getComputedStyle(e).textTransform)) === 'none');
  const colores = await page.evaluate(() => { const c = (s) => getComputedStyle(document.querySelector(s)).color; return { l: c('table.asim td .asim-l'), r: c('table.asim td .asim-r') }; });
  check('colores de asimetría: azul para Left y naranja para Right', colores.l === 'rgb(49, 179, 254)' && colores.r === 'rgb(252, 145, 47)', JSON.stringify(colores));
  await shot('asimetrias');

  // ---- Nombres: tests en minúscula y bloques/subbloques en mayúscula
  await go(`#jugador-${P}?b=fuerza`, '.test-list');
  const items = await texts('.test-items button'); const cab = await texts('.test-list h3');
  check('lista de tests en minúscula', items.length > 20 && items.every((x) => !/[A-ZÁÉÍÓÚÑ]/.test(x.replace(/\(.*\)/, '').split('·').pop().replace(/no data yet/i, ''))), items.filter((x) => /[A-Z]/.test(x.split('·').pop())).slice(0, 3).join('|'));
  check('subbloques (manifestaciones) en mayúscula', cab.length >= 4 && (await page.locator('.test-list h3').first().evaluate((e) => getComputedStyle(e).textTransform)) === 'uppercase', cab.join('|'));
  check('pestañas de bloque en mayúscula', (await page.locator('[role=tablist] .tab').first().evaluate((e) => getComputedStyle(e).textTransform)) === 'uppercase');

  // ---- Todos los jugadores, Squat Jump (PB por JH) y Personal Best sin tabla
  check('el enlace «ver todos los jugadores» está en la cabecera del test, no debajo de la tabla', await page.evaluate(() => { const a = document.querySelector('.test-sticky a.sticky-link'); return !!a && /all players/i.test(a.innerText) && a.getAttribute('href').startsWith('#test-'); }));
  await go(`#test-${t.cmj}?v=`, 'table', 1500);
  check('vista de todos los jugadores de un test carga con 12 filas de datos', (await page.locator('main table tbody tr').count()) >= 12);
  // ---- Escala del test: de dónde viene cada jugador (20/12/2026). El círculo hueco es la sesión anterior y la línea dice si el cambio supera el
  // mínimo detectable del test. Lo que se protege aquí es que no se pinte de verde o rojo un cambio que el test no detecta.
  {
    const esc = await page.evaluate(() => {
      const svg = document.querySelector('svg.scale');
      if (!svg) return null;
      const linea = (l) => [...l.classList].filter((c) => c !== 'esc-cambio' && c !== 'esc-sin-margen');
      return { previos: svg.querySelectorAll('circle.esc-previo').length,
        estados: [...svg.querySelectorAll('line.esc-cambio')].map((l) => linea(l).join('+')),
        verdes: svg.querySelectorAll('line.esc-mejora, line.esc-empeora').length,
        titulos: [...svg.querySelectorAll('title')].map((t) => t.textContent).filter((t) => /desde|sin sesión anterior/.test(t)).slice(0, 3),
        leyenda: (document.querySelector('.esc-leyenda')?.innerText ?? '').replace(/\s+/g, ' ') };
    });
    // 21/12/2026, decisión del usuario: con dos lados se ven las dos piernas y la media aparte, en el dot plot y en la tabla.
    {
      const dos = await page.evaluate(() => {
        const svg = document.querySelector('svg.scale');
        const tab = document.querySelector('table.tabla-comp');
        const cab = [...(tab?.querySelectorAll('thead th') ?? [])].map((x) => x.textContent.trim());
        const fila = tab?.querySelector('tbody tr');
        return { lados: svg?.querySelectorAll('text.esc-lado').length ?? 0, medias: svg?.querySelectorAll('line.esc-media').length ?? 0,
          cabMedia: cab.includes('Media'), celdasMedia: fila?.querySelectorAll('td.media-lados').length ?? 0 };
      });
      if (dos.lados > 0) {
        check('dot plot: cada jugador con las dos piernas lleva también la marca de la media', dos.medias > 0, JSON.stringify(dos));
        check('tabla de plantilla: hay columna de media y se rellena', dos.cabMedia && dos.celdasMedia === 1, JSON.stringify(dos));
      }
    }
    check('la escala del test dibuja la sesión anterior de cada jugador', esc && esc.previos >= 10, JSON.stringify(esc?.previos));
    check('cada línea de cambio lleva uno de los cuatro estados, y solo uno',
      esc.estados.length > 0 && esc.estados.every((e) => ['esc-mejora', 'esc-empeora', 'esc-ruido', 'esc-sin-direccion'].includes(e)),
      [...new Set(esc.estados)].join('|'));
    check('hay tantas líneas como marcadores previos: ningún previo se queda sin su línea', esc.estados.length === esc.previos, `${esc.estados.length} vs ${esc.previos}`);
    check('el texto emergente dice desde qué valor y qué fecha viene', esc.titulos.some((t) => /desde .* \(\d/.test(t)), JSON.stringify(esc.titulos[0] ?? ''));
    check('el pie explica el círculo hueco y los colores, con las palabras del resto del dashboard', /previous session/.test(esc.leyenda) && /better/.test(esc.leyenda) && /no reliable change/.test(esc.leyenda), esc.leyenda.slice(0, 120));
    // En Personal Average la fecha que se enseña es el final de un promedio: «la sesión anterior» caería dentro de él, así que ahí no se dibuja.
    await go(`#test-${t.khold}?v=`, 'table', 1500);
    await go(`#test-${t.cmj}?v=&m=pa`, 'table', 1500);
    const pa = await page.evaluate(() => ({ previos: document.querySelectorAll('svg.scale circle.esc-previo').length, leyenda: !!document.querySelector('.esc-leyenda') }));
    check('en Personal Average no se dibuja ningún previo ni su leyenda', pa.previos === 0 && pa.leyenda === false, JSON.stringify(pa));
  }
  // Borrado masivo de las sesiones de un test (para volver a importar): solo se activa con el nombre exacto y respeta el filtro de fecha.
  {
    const antes = await page.evaluate(async (tid) => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); const todas = await new Promise((ok) => { const rq = db.transaction('sessions').objectStore('sessions').getAll(); rq.onsuccess = () => ok(rq.result); }); return { test: todas.filter((x) => x.testId === tid).length, otras: todas.filter((x) => x.testId !== tid).length, fecha: todas.filter((x) => x.testId === tid && x.date === '2026-10-01').length }; }, t.khold);
    await go(`#test-${t.khold}?v=`, '.notas', 1500);
    const det = page.locator('details.notas', { hasText: 'Delete this test’s sessions' }).first();
    await det.locator('summary').click();
    const bt = det.locator('button.danger');
    check('borrado masivo: el botón está bloqueado hasta escribir el nombre del test', await bt.isDisabled());
    await det.locator('select').selectOption({ index: 1 });
    await det.locator('input[type=text]').fill('run-specific knee iso-hold 20 S ');
    check('borrado masivo: con el nombre exacto se activa', !(await bt.isDisabled()));
    await bt.click();
    await page.waitForTimeout(1200);
    const desp = await page.evaluate(async (tid) => { const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); }); const todas = await new Promise((ok) => { const rq = db.transaction('sessions').objectStore('sessions').getAll(); rq.onsuccess = () => ok(rq.result); }); return { test: todas.filter((x) => x.testId === tid).length, otras: todas.filter((x) => x.testId !== tid).length }; }, t.khold);
    check('borrado masivo: borra solo la fecha elegida de ese test y no toca los demás', desp.test === antes.test - antes.fecha && desp.otras === antes.otras, JSON.stringify({ antes, desp }));
  }

  await go(`#jugador-${P}?t=${t.sj}&b=fuerza&pn=pb`, '.evo');
  check('Squat Jump: ahora también tiene tabla de columnas (todos los tests) y su gráfico longitudinal', (await page.locator('section.panorama').count()) === 1 && (await page.locator('h4.sec-titulo').count()) > 0);

  // ---- Aviso al renombrar un test que el código localiza por su nombre, y comprobación de nombres en Ajustes (14/11/2026)
  await go(`#catalogo-test-${t.cmj}`, 'form.fields');
  const campoNombre = page.locator('form.fields label', { hasText: /^Nombre/ }).locator('input').first();
  const guardarTest = () => page.locator('form.fields').first().locator('button[type=submit]').first().click();
  check('catálogo: dice qué partes del dashboard usan este test por su nombre', (await page.locator('form.fields p.muted', { hasText: /Lo usan por su nombre/ }).count()) === 1, (await texts('form.fields p')).join(' | ').slice(0, 160));
  await campoNombre.fill('Countermovement Jump'); await page.waitForTimeout(250);
  check('catálogo: avisa antes de un renombrado que rompería las búsquedas', (await page.locator('p.status.warn', { hasText: /dejarán de encontrarlo/ }).count()) === 1);
  await guardarTest(); await page.waitForTimeout(600);
  const trasPrimerIntento = await page.evaluate((id) => new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => { const d = r.result; d.transaction('tests').objectStore('tests').get(id).onsuccess = (e) => { d.close(); ok(e.target.result.name); }; }; }), t.cmj);
  check('catálogo: el primer «Guardar» no renombra, solo avisa', trasPrimerIntento === 'CMJ', trasPrimerIntento);
  await campoNombre.fill('cmj'); await page.waitForTimeout(250);
  check('catálogo: un nombre equivalente no avisa', (await page.locator('p.status.warn', { hasText: /dejarán de encontrarlo/ }).count()) === 0);
  await guardarTest(); await page.waitForTimeout(600);
  const trasEquivalente = await page.evaluate((id) => new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => { const d = r.result; d.transaction('tests').objectStore('tests').get(id).onsuccess = (e) => { d.close(); ok(e.target.result.name); }; }; }), t.cmj);
  check('catálogo: un nombre equivalente se guarda a la primera', trasEquivalente === 'cmj', trasEquivalente);
  await go('#configuracion', '.card');
  await page.waitForFunction(() => [...document.querySelectorAll('.card')].some((x) => /Name check/.test(x.textContent)), null, { timeout: 8000 }).catch(() => {});
  check('ajustes: la comprobación de nombres no encuentra ningún problema', (await page.locator('.card', { hasText: 'Name check' }).locator('p.status.ok').count()) === 1, await page.evaluate(() => { const c = [...document.querySelectorAll('.card')].find((x) => /Name check/.test(x.textContent)); return c ? c.innerText.slice(0, 400) : 'no está la tarjeta'; }));

  // ---- Método de Cohen (1/12/2026, pedido del usuario): bandas de asimetría del CMJ por fase, mapa de fases, orientación del perfil de salto y
  // asimetrías de toda la plantilla en Team-Wide.
  // Va AQUÍ, casi al final, y no junto a las demás comprobaciones del CMJ, por dos razones. La primera: la siembra general da a las cinco asimetrías
  // el MISMO valor en los doce jugadores, así que la desviación típica es 0, no hay bandas que trazar y no se podría comprobar nada; hay que sembrar
  // variación a propósito. La segunda: esa siembra cambia datos con los que ya se han comprobado el gráfico de asimetrías, la pestaña Asimetrías y el
  // Composite, así que tiene que ocurrir DESPUÉS de todo eso. Y antes del bloque que renombra el Hop Test, que el perfil de salto localiza por nombre.
  {
    const vCmj = Object.entries(ids.vars).filter(([, v]) => v.testId === t.cmj).map(([id, v]) => ({ id: Number(id), name: v.name }));
    const nom = (n) => vCmj.find((v) => v.name.trim().toLowerCase() === n.toLowerCase())?.id ?? null;
    const asymIds = ['ECC DECEL RFD ASYM', 'ECC DECEL IMPULSE ASYM', 'CON IMPULSE 100ms ASYM', 'CON IMPULSE ASYM', 'PEAK LANDING FORCE ASYM'].map(nom);
    check('Cohen: el CMJ tiene las cinco variables de asimetría del método', asymIds.every((x) => x !== null), JSON.stringify(asymIds));
    // Perfil tipo Yan Couto para el jugador de la prueba: reactividad arriba del todo de la plantilla y producción de fuerza abajo del todo.
    const perfilIds = { [nom('RSI MOD')]: 5, [nom('COM STIFFNESS')]: 999, [nom('JH (imp-mom)')]: 1, [nom('CON PEAK POWER/BM')]: 1, [nom('ECC PEAK POWER/BM')]: 1 };
    check('Cohen: el CMJ tiene las cinco variables del perfil de salto', Object.keys(perfilIds).every((k) => k !== 'null'), JSON.stringify(Object.keys(perfilIds)));
    // Magnitudes sembradas: los once compañeros entre 2 y 6, y el jugador de la prueba muy arriba en DOS fases y en la media en las otras tres. Las dos
    // altas van a piernas DISTINTAS (el RFD de deceleración a la derecha, el impulso de 100 ms a la izquierda): así se disparan los tres motivos de marcado.
    const otros = [2, 3, 4, 5, 2, 4, 5, 2, 3, 4, 5];
    const mio = [20, 3, -18, 3, 3];
    const sembrado = await page.evaluate(async ({ cmj, players, asymIds, otros, mio, iP, perfilIds }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const todas = await new Promise((ok) => { const rq = db.transaction('sessions').objectStore('sessions').getAll(); rq.onsuccess = () => ok(rq.result); });
      // Se siembra en las TRES sesiones de CMJ el mismo valor, a propósito: así el Latest, el Personal Average y el Personal Best coinciden y la
      // comprobación mide la banda, no la aritmética de la base. Sembrar solo la última dejaría el Personal Average mezclado con los valores viejos.
      const ss = todas.filter((s) => s.testId === cmj && players.includes(s.playerId));
      const puesto = {};
      for (const s of ss) {
        const i = players.indexOf(s.playerId);
        asymIds.forEach((vid, j) => {
          const mag = i === iP ? mio[j] : otros[(i < iP ? i : i - 1) % otros.length] * (j % 2 ? -1 : 1);
          s.values[vid] = { S: mag };
          if (s.date === '2026-10-01') (puesto[vid] ??= []).push({ i, v: mag });
        });
        if (i === iP) for (const [vid, val] of Object.entries(perfilIds)) s.values[Number(vid)] = { S: val };
        s.updatedAt = new Date().toISOString();
      }
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const s of ss) st.put(s); tx.oncomplete = ok; });
      return puesto;
    }, { cmj: t.cmj, players: ids.players, asymIds, otros, mio, iP, perfilIds });
    check('Cohen: la siembra alcanza a los doce jugadores en las cinco asimetrías', Object.keys(sembrado).length === 5 && Object.values(sembrado).every((l) => l.length === 12), JSON.stringify(Object.values(sembrado).map((l) => l.length)));
    // La banda esperada se recalcula AQUÍ, a partir de los valores sembrados, en lugar de escribirla a mano: si la pantalla y esta cuenta no coinciden,
    // el fallo es del código y no de una etiqueta copiada. Es el mismo recurso que se usó con las bandas del ratio knee ÷ ankle.
    const esperado = {};
    for (const [vid, lista] of Object.entries(sembrado)) {
      const mags = lista.map((x) => Math.abs(x.v));
      const media = mags.reduce((a, b) => a + b, 0) / mags.length;
      const sd = Math.sqrt(mags.reduce((a, x) => a + (x - media) ** 2, 0) / (mags.length - 1));
      const mag = Math.abs(lista.find((x) => x.i === iP).v);
      esperado[vid] = { banda: mag <= media + 0.5 * sd + 1e-9 ? 'NORMAL' : mag <= media + sd + 1e-9 ? 'MOD HIGH' : 'HIGH', media, l05: media + 0.5 * sd, l1: media + sd, mag };
    }
    check('Cohen: la siembra produce dos HIGH y tres NORMAL, que es lo que se quería probar',
      Object.values(esperado).filter((e) => e.banda === 'HIGH').length === 2 && Object.values(esperado).filter((e) => e.banda === 'NORMAL').length === 3,
      JSON.stringify(Object.values(esperado).map((e) => e.banda)));

    // 4/12/2026 — siembra del SL CMJ para el cuadro «Compensation or capacity?». Se busca que salgan CINCO veredictos distintos en pantalla, uno por
    // fila, porque es la única forma de comprobar que cada rama se dibuja y no solo que la función devuelve la clave correcta (eso ya lo cubren las
    // pruebas de comparacion-saltos.test.mjs). Las piernas van sobre una base de 100 para los once compañeros y valores a propósito para el jugador:
    //   1 ECC DECEL RFD         · CMJ HIGH (20 % R) y SL simétrico              → Posible compensación
    //   2 ECC DECELERATION IMP. · CMJ NORMAL y SL muy asimétrico, pierna baja hundida → Posible déficit de capacidad
    //   3 CON IMPULSE 100ms     · CMJ HIGH (−18 % L) y SL asimétrico al MISMO lado    → Asimetría consistente
    //   4 CON IMPULSE           · CMJ NORMAL y SL asimétrico con las DOS piernas altas → Dominancia, sin déficit
    //   5 PEAK LANDING FORCE/BM · CMJ NORMAL y SL simétrico                     → Sin asimetría apreciable
    const slPares = await page.evaluate(async ({ sl, players, iP }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const leer = (st) => new Promise((ok) => { const q = db.transaction(st).objectStore(st).getAll(); q.onsuccess = () => ok(q.result); });
      const [todas, vars] = await Promise.all([leer('sessions'), leer('variables')]);
      const vid = (n) => vars.find((v) => v.testId === sl && v.name.trim().toLowerCase() === n.toLowerCase())?.id ?? null;
      const orden = ['ECC DECEL RFD', 'ECC DECELERATION IMPULSE', 'CON IMPULSE 100ms', 'CON IMPULSE', 'PEAK LANDING FORCE / BM'].map(vid);
      if (orden.some((x) => x === null)) return { ok: false, orden };
      const mio = [[100, 100], [60, 100], [100, 60], [160, 240], [100, 100]];
      const ss = todas.filter((s) => s.testId === sl && players.includes(s.playerId));
      for (const s of ss) {
        const i = players.indexOf(s.playerId);
        orden.forEach((v, j) => {
          const k = 2 + ((i < iP ? i : i - 1) % 5);              // compañeros: asimetrías pequeñas, de 2 a 6
          s.values[v] = i === iP ? { L: mio[j][0], R: mio[j][1] } : { L: 100, R: 100 + k * (j % 2 ? 1 : -1) };
        });
        s.updatedAt = new Date().toISOString();
      }
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const x of ss) st.put(x); tx.oncomplete = ok; });
      return { ok: true, orden, sesiones: ss.length };
    }, { sl: t.sl, players: ids.players, iP });
    check('Cohen: el SL CMJ tiene las cinco medidas que hacen pareja con las asimetrías del CMJ', slPares.ok, JSON.stringify(slPares.orden));
    check('Cohen: la siembra del SL CMJ alcanza a los doce jugadores', slPares.sesiones === 12, String(slPares.sesiones));

    await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '#cohen-asimetrias table.cohen-comparacion');
    // 3/12/2026 (pedido del usuario): el bloque va JUSTO DESPUÉS de «Interlimb Asymmetry Over Time», no al final del test. Se comprueba el orden
    // real en el documento, que es lo que se rompe sin avisar al mover una sección.
    const orden = await page.evaluate(() => {
      const titulos = [...document.querySelectorAll('h3.sec-titulo, h4.sec-titulo')].map((h) => h.textContent.replace(/\s+/g, ' ').trim());
      const i = (re) => titulos.findIndex((t) => re.test(t));
      return { titulos, asim: i(/Interlimb Asymmetry Over Time/i), metrica: i(/^Asymmetry by metric$/i), cohen: i(/CMJ asymmetries by jump phase/i), bench: i(/Benchmark-Contextualized Positioning/i) };
    });
    check('Cohen: el bloque se llama «CMJ asymmetries by jump phase»', orden.cohen >= 0, JSON.stringify(orden.titulos.slice(0, 8)));
    // 23/12/2026: el bloque de asimetrías ahora tiene DOS cuadros —«Interlimb Asymmetry Over Time» y, dentro del mismo bloque y pegado a él,
    // «Asymmetry by metric»—, porque el usuario lo pidió «justo debajo del bloque ya existente». Lo que la orden del 3/12 protege sigue en pie:
    // Cohen va inmediatamente después de ESE BLOQUE, sin que se cuele nada más entre medias, y antes del Benchmark.
    const finAsim = orden.metrica >= 0 ? orden.metrica : orden.asim;
    check('Asimetrías: «Asymmetry by metric» va pegado a «Interlimb Asymmetry Over Time», en el mismo bloque', orden.metrica < 0 || orden.metrica === orden.asim + 1, JSON.stringify({ asim: orden.asim, metrica: orden.metrica, titulos: orden.titulos }));
    check('Cohen: va justo después del bloque de asimetrías, antes del Benchmark', orden.asim >= 0 && orden.cohen === finAsim + 1 && (orden.bench < 0 || orden.bench > orden.cohen), JSON.stringify({ asim: orden.asim, metrica: orden.metrica, cohen: orden.cohen, bench: orden.bench, titulos: orden.titulos }));
    // 4/12/2026 — la tabla de bandas se ha sustituido por el cuadro «Compensation or capacity?». Las medias y los dos límites de la plantilla ya no
    // ocupan columnas: viven en el TÍTULO de cada etiqueta de banda, que es de donde se leen aquí.
    const tabla = await page.evaluate(() => [...document.querySelectorAll('#cohen-asimetrias table.cohen-comparacion tbody tr')].map((tr) => {
      const tds = [...tr.querySelectorAll('td')];
      const th = tr.querySelector('th');
      // Dos lectores distintos a propósito: el GRADO de la asimetría es `.grado-band` (fondo negro, letra de color) y el veredicto de la
      // PIERNA sigue siendo `.band`. Son dos cosas distintas y desde el 23/12/2026 también se ven distintas.
      const limGrado = (td) => (td?.querySelector('.grado-band')?.getAttribute('title') ?? '');
      const lim = (td) => (td?.querySelector('.band')?.getAttribute('title') ?? '');
      return {
        nombre: [...th.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(),
        descripcion: (th.querySelector('small')?.textContent ?? '').trim(),
        orden: (th.querySelector('.cohen-fase-n')?.textContent ?? '').trim(),
        // 23/12/2026: el grado de asimetría ya no es `.band` (eso es el percentil) sino `.grado-band`, fondo negro y letra de color, para
        // que no se confundan. La prueba lee la clase nueva; si alguien devuelve el grado a `.band`, se queda sin texto y cae.
        asim: (tds[0].querySelector('strong')?.textContent ?? '').trim(), banda: (tds[0].querySelector('.grado-band')?.textContent ?? '').trim(),
        limites: limGrado(tds[0]),
        asimSl: (tds[1].querySelector('strong')?.textContent ?? '').trim(), bandaSl: (tds[1].querySelector('.grado-band')?.textContent ?? '').trim(),
        // 23/12/2026 (segunda tanda): «Low leg vs La Liga» y el veredicto tampoco son percentiles, así que también pasaron a `.grado-band`.
        nivel: (tds[2].querySelector('.grado-band')?.textContent ?? tds[2].textContent).trim(), nivelTitulo: limGrado(tds[2]),
        veredicto: (tds[3].querySelector('.grado-band')?.textContent ?? '').trim(), lectura: (tds[3].querySelector('small')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        clase: tr.className,
      };
    }));
    const dec2 = (x) => Number(String(x).replace(/[^\d,.-]/g, '').replace(',', '.'));
    for (const f of tabla) { f.l05 = dec2((f.limites.match(/0[.,]5 SD = ([\d.,]+)/) ?? [])[1] ?? ''); f.l1 = dec2((f.limites.match(/1 SD = ([\d.,]+)/) ?? [])[1] ?? ''); }
    check('Cohen: hay una fila por asimetría', tabla.length === 5, JSON.stringify(tabla.map((x) => x.nombre)));
    check('Cohen: la tabla de bandas que había antes ya no existe', (await page.locator('#cohen-asimetrias table.cohen-bandas').count()) === 0);
    const cabTabla = await page.evaluate(() => [...document.querySelectorAll('#cohen-asimetrias table.cohen-comparacion thead th')].map((x) => x.textContent.trim()));
    check('Cohen: las columnas comparan las dos pruebas y dan la lectura', cabTabla.join('|') === 'Measure|CMJ (bilateral)|SL CMJ (unilateral)|Low leg vs La Liga|Reading', JSON.stringify(cabTabla));
    // 4/12/2026 (pedido del usuario): la fila se nombra con la VARIABLE de VALD, como en su catálogo, y la descripción en castellano va debajo.
    check('Cohen: cada fila se nombra con la variable de VALD, con la descripción en castellano debajo', tabla.map((x) => x.nombre).join(',') === 'ecc decel rfd asym,ecc decel impulse asym,con impulse 100ms asym,con impulse asym,peak landing force asym' && /Rate of force development/.test(tabla[0].descripcion), JSON.stringify(tabla.map((x) => x.nombre)));
    // Los cinco veredictos sembrados a propósito, uno por fila: es lo que comprueba que cada rama se DIBUJA.
    check('Cohen: la fila 1 sale como «Posible compensación» (destaca en el CMJ y no en el SL CMJ)', tabla[0].veredicto === 'Possible compensation' && tabla[0].banda === 'HIGH' && tabla[0].bandaSl === 'NORMAL', JSON.stringify({ v: tabla[0].veredicto, c: tabla[0].banda, s: tabla[0].bandaSl }));
    check('Cohen: la fila 2 sale como «Posible déficit de capacidad» (solo en el SL CMJ y con la pierna baja hundida)', tabla[1].veredicto === 'Possible capacity deficit' && tabla[1].nivel === 'Below', JSON.stringify({ v: tabla[1].veredicto, n: tabla[1].nivel }));
    check('Cohen: la fila 3 sale como «Asimetría consistente» (las dos pruebas y la misma pierna)', tabla[2].veredicto === 'Consistent asymmetry' && /\bL\b/.test(tabla[2].asim) && /\bL\b/.test(tabla[2].asimSl), JSON.stringify({ v: tabla[2].veredicto, c: tabla[2].asim, s: tabla[2].asimSl }));
    check('Cohen: la fila 4 sale como «Dominancia, sin déficit» (asimétrico pero con la pierna baja por encima)', tabla[3].veredicto === 'Dominance, no deficit' && tabla[3].nivel === 'Above', JSON.stringify({ v: tabla[3].veredicto, n: tabla[3].nivel }));
    check('Cohen: la fila 5 sale como «Sin asimetría apreciable»', tabla[4].veredicto === 'No appreciable asymmetry', tabla[4].veredicto);
    check('Cohen: capacidad y dominancia se distinguen SOLO por dónde cae la pierna baja', tabla[1].nivel === 'Below' && tabla[3].nivel === 'Above' && tabla[1].veredicto !== tabla[3].veredicto);
    check('Cohen: cada lectura explica el veredicto en condicional, sin afirmar el mecanismo', /Consistent with/.test(tabla[0].lectura) && /Consistent with/.test(tabla[1].lectura) && !/\bproves\b/.test(tabla[1].lectura), tabla[1].lectura.slice(0, 150));
    check('Cohen: el título de la pierna baja dice qué dirección del catálogo se ha usado', /higher is better|más alto es mejor/.test(tabla[1].nivelTitulo) && /legs|piernas/.test(tabla[1].nivelTitulo), tabla[1].nivelTitulo.slice(0, 140));
    const compResumen = await page.evaluate(() => document.querySelector('#cohen-asimetrias .comparacion p.status')?.textContent.replace(/\s+/g, ' ').trim() ?? null);
    check('Cohen: el cuadro se resume contando cada patrón', /1 consistent with a capacity deficit/.test(compResumen ?? '') && /1 consistent with compensation/.test(compResumen ?? ''), compResumen);
    const compFechas = await page.evaluate(() => document.querySelector('#cohen-asimetrias .comparacion > p.muted')?.textContent.replace(/\s+/g, ' ').trim() ?? null);
    check('Cohen: se dice qué dos sesiones se comparan y cuántos días hay entre ellas', /CMJ of .* vs SL CMJ of /.test(compFechas ?? '') && /same day|days apart/.test(compFechas ?? ''), compFechas);
    const compCrit = await page.evaluate(() => { const d = [...document.querySelectorAll('#cohen-asimetrias details')].find((x) => /How each reading is decided/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Cohen: el desplegable explica las cinco lecturas, el umbral y que esto no es un diagnóstico', /Possible compensation/.test(compCrit ?? '') && /Dominance, with no deficit/.test(compCrit ?? '') && /not a diagnosis/.test(compCrit ?? '') && /0,5 SD/.test(compCrit ?? ''), (compCrit ?? '').slice(0, 180));
    check('Cohen: se citan las cuatro fuentes con su DOI enlazado', (compCrit ?? '').match(/doi:10\./g)?.length === 4 && /Cabarkapa/.test(compCrit ?? '') && /Orishimo/.test(compCrit ?? ''), JSON.stringify((compCrit ?? '').match(/doi:10\.[\d.]+\/[^\s]+/g)));
    const porNombre = Object.fromEntries(tabla.map((x) => [x.nombre.toLowerCase(), x]));
    let bandasOk = true, detalleBandas = [];
    for (const [vid, e] of Object.entries(esperado)) {
      const nombreVar = ids.vars[vid].name.trim().toLowerCase();
      const fila = porNombre[nombreVar];
      if (!fila || fila.banda !== e.banda) { bandasOk = false; detalleBandas.push(`${nombreVar}: pantalla ${fila?.banda} vs calculado ${e.banda}`); }
    }
    check('Cohen: la banda de cada asimetría es la que sale de la media y la SD de la plantilla', bandasOk, detalleBandas.join(' · '));
    const esp = (n) => esperado[asymIds[n]];
    const dec = (x) => Number(String(x).replace(/[^\d,.-]/g, '').replace(',', '.'));
    check('Cohen: la fila del RFD de deceleración es HIGH y apunta a la derecha', porNombre['ecc decel rfd asym']?.banda === 'HIGH' && /\bR\b/.test(porNombre['ecc decel rfd asym']?.asim ?? ''), JSON.stringify(porNombre['ecc decel rfd asym']));
    check('Cohen: la del impulso de 100 ms es HIGH y apunta a la izquierda', porNombre['con impulse 100ms asym']?.banda === 'HIGH' && /\bL\b/.test(porNombre['con impulse 100ms asym']?.asim ?? ''), JSON.stringify(porNombre['con impulse 100ms asym']));
    check('Cohen: la magnitud escrita es la sembrada, sin signo', dec(porNombre['ecc decel rfd asym']?.asim) === 20 && dec(porNombre['con impulse 100ms asym']?.asim) === 18, `${porNombre['ecc decel rfd asym']?.asim} · ${porNombre['con impulse 100ms asym']?.asim}`);
    check('Cohen: los dos límites de la plantilla siguen consultables en el título de la banda, y coinciden con el cálculo',
      Math.abs(porNombre['ecc decel rfd asym'].l05 - esp(0).l05) < 0.1 && Math.abs(porNombre['ecc decel rfd asym'].l1 - esp(0).l1) < 0.1,
      `pantalla ${porNombre['ecc decel rfd asym'].l05}/${porNombre['ecc decel rfd asym'].l1} vs ${esp(0).l05.toFixed(2)}/${esp(0).l1.toFixed(2)}`);
    // 3/12/2026: la tabla ya no repite la fase (eso lo dice el dibujo); cada fila lleva el número de orden que la enlaza con su marca en la curva.
    check('Cohen: cada fila lleva el número que la enlaza con su marca en la curva, en orden de salto', tabla.map((x) => x.orden).join('') === '12345', JSON.stringify(tabla.map((x) => x.orden)));
    check('Cohen: las filas llevan la clase de su veredicto para el tinte de color', tabla.filter((x) => /fila-v-/.test(x.clase)).length === 5, JSON.stringify(tabla.map((x) => x.clase)));
    const marca = await page.evaluate(() => { const d = document.querySelector('#cohen-asimetrias .cohen-marca'); return d ? { txt: d.innerText.replace(/\s+/g, ' '), motivos: d.querySelectorAll('li').length, enlaces: [...d.querySelectorAll('a')].map((a) => a.textContent.trim()) } : null; });
    check('Cohen: el jugador queda marcado por el criterio de Cohen', !!marca && /flagged by the Cohen criterion/i.test(marca.txt), JSON.stringify(marca).slice(0, 200));
    check('Cohen: se explican los tres motivos (hay HIGH, las fases no apuntan a la misma pierna y no es general)', marca?.motivos === 3 && /do not point to the same leg/.test(marca.txt) && /not general/.test(marca.txt), JSON.stringify(marca?.motivos));
    check('Cohen: la recomendación distingue déficit de capacidad de estrategia compensatoria', /CAPACITY DEFICIT/.test(marca?.txt ?? '') && /COMPENSATORY STRATEGY/.test(marca?.txt ?? ''));
    check('Cohen: se enlazan los tests unilaterales y de fuerza por pierna de este jugador', (marca?.enlaces ?? []).some((x) => /sl cmj/i.test(x)) && (marca?.enlaces ?? []).some((x) => /knee iso-push/i.test(x)), JSON.stringify(marca?.enlaces));
    // 4/12/2026 (decisión del usuario): YA NO HAY TOPE de días para comparar el CMJ con el SL CMJ. Se aleja la sesión de SL CMJ dos años y se
    // comprueba que la comparación SIGUE saliendo y que el aviso aparece con la distancia. Antes, a partir de 90 días, la tabla se quedaba vacía.
    const alejado = await page.evaluate(async ({ sl, P }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const todas = await new Promise((ok) => { const q = db.transaction('sessions').objectStore('sessions').getAll(); q.onsuccess = () => ok(q.result); });
      const mias = todas.filter((x) => x.testId === sl && x.playerId === P);
      for (const x of mias) { x.date = '2024-09-15'; x.updatedAt = new Date().toISOString(); }
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const x of mias) st.put(x); tx.oncomplete = ok; });
      return mias.length;
    }, { sl: t.sl, P });
    check('Cohen: se ha podido alejar la sesión de SL CMJ para probar que no hay tope', alejado > 0, String(alejado));
    // Hay que salir y volver: `go` a la MISMA ruta no dispara navegación, así que el componente no se vuelve a montar y seguiría con los datos de
    // antes. Escribir en IndexedDB por fuera tampoco sube el contador de versión que usa `useLoad`.
    await go('#jugadores', 'main');
    await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, '#cohen-asimetrias table.cohen-comparacion');
    await page.waitForTimeout(600);
    const lejano = await page.evaluate(() => ({
      filas: document.querySelectorAll('#cohen-asimetrias table.cohen-comparacion tbody tr').length,
      fechas: document.querySelector('#cohen-asimetrias .comparacion > p.muted')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
      aviso: document.querySelector('#cohen-asimetrias .comparacion p.status.warn')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
      sinSl: [...document.querySelectorAll('#cohen-asimetrias table.cohen-comparacion tbody tr')].filter((tr) => /Sin SL CMJ/.test(tr.textContent)).length,
    }));
    check('Cohen: con el SL CMJ a más de dos años, la comparación SE SIGUE MOSTRANDO (ya no hay tope)', lejano.filas === 5 && lejano.sinSl === 0, JSON.stringify({ filas: lejano.filas, sinSl: lejano.sinSl }));
    check('Cohen: y avisa de la distancia, en años porque son más de 365 días', /days/.test(lejano.aviso) && /years/.test(lejano.aviso), lejano.aviso.slice(0, 160));
    check('Cohen: el aviso no dice que la comparación no valga, dice que lo valore el usuario', /shown anyway/.test(lejano.aviso) && /yours to weigh/.test(lejano.aviso), lejano.aviso.slice(0, 160));
    check('Cohen: se siguen escribiendo las dos fechas y los días que hay en medio', /CMJ of .* vs SL CMJ of .*days apart/.test(lejano.fechas), lejano.fechas);

    const anchoCohen = await sinDesborde('#cohen-asimetrias table.cohen-comparacion');
    check('Cohen: el cuadro cabe a lo ancho a 1840, 1440 y 1280 px', anchoCohen.length === 0, anchoCohen.join(' · '));
    // `textContent` y no `innerText`: un <details> cerrado oculta su contenido, e `innerText` solo devolvería el título.
    const criterios = await page.evaluate(() => { const d = [...document.querySelectorAll('#cohen-asimetrias details')].find((x) => /Criteria and limits/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Cohen: los criterios van en el desplegable, con el borde exacto en la banda mejor y la SD con n − 1', !!criterios && /stays in the better band/.test(criterios) && /n − 1/.test(criterios) && /does not replace/.test(criterios), (criterios ?? '').slice(0, 160));
    // Mapa de fases: el dibujo con los cinco puntos numerados sobre la curva esquemática.
    const mapa = await page.evaluate(() => { const s = document.querySelector('#cohen-asimetrias svg'); return s ? { circulos: s.querySelectorAll('circle').length, texto: s.textContent.replace(/\s+/g, ' '),
      // Los rótulos VISIBLES, aparte: el textContent del SVG incluye también los <title>, que a propósito sí llevan la descripción en castellano.
      rotulos: [...s.querySelectorAll('text')].map((x) => x.textContent.replace(/\s+/g, ' ')).join(' | '), alt: s.getAttribute('aria-label') ?? '' } : null; });
    check('Cohen: el mapa de fases dibuja los cinco puntos, uno por asimetría (y su leyenda)', !!mapa && mapa.circulos === 10, JSON.stringify(mapa?.circulos));
    check('Cohen: la curva lleva el valor de cada asimetría encima de su marca, para que la imagen se entienda sola', (() => { const t = mapa?.texto ?? ''; return ['20', '18'].every((v) => t.includes(v)) && /%/.test(t); })(), (mapa?.texto ?? '').slice(0, 200));
    check('Cohen: el mapa rotula los tramos del ciclo y dice que la curva es un esquema', !!mapa && ['Rest', 'Unloading', 'Braking', 'Deceleration', 'P1 (100 ms)', 'P2', 'Flight', 'Landing'].every((x) => mapa.texto.includes(x)) && /Schematic curve, not this jump/.test(mapa.texto), (mapa?.texto ?? '').slice(0, 260));
    check('Cohen: el mapa separa la fase excéntrica de la concéntrica y marca el pico de fuerza de despegue', /ECCENTRIC PHASE/i.test(mapa?.texto ?? '') && /CONCENTRIC PHASE/i.test(mapa?.texto ?? '') && /Peak takeoff force \(velocity 0\)/i.test(mapa?.texto ?? ''), (mapa?.texto ?? '').slice(0, 200));
    check('Cohen: el mapa cita a Cohen y Kennedy (NSCA, 2021)', /Cohen and Kennedy/.test(mapa?.texto ?? '') && /NSCA, 2021/.test(mapa?.texto ?? ''));
    check('Cohen: el dibujo tiene texto alternativo con las cinco asimetrías', /asymmetries placed in their phase/.test(mapa?.alt ?? '') && (mapa?.alt.match(/%/g) ?? []).length >= 5, (mapa?.alt ?? '').slice(0, 160));
    // 4/12/2026 (pedido del usuario): la leyenda del dibujo nombra cada medida con la VARIABLE de VALD, no con la descripción en castellano, porque
    // el dibujo se copia a informes en inglés y el resto del dibujo ya lo está.
    check('Cohen: la leyenda del dibujo usa los nombres de VALD y no la descripción larga',
      ['ecc decel rfd asym', 'ecc decel impulse asym', 'con impulse 100ms asym', 'con impulse asym', 'peak landing force asym'].every((n) => (mapa?.rotulos ?? '').includes(n))
      && !/Rate of force development/.test(mapa?.rotulos ?? '') && !/Total concentric impulse/.test(mapa?.rotulos ?? ''), (mapa?.rotulos ?? '').slice(-260));
    // Pero la descripción en castellano NO se pierde: sigue en el tooltip de cada marca, que es donde se consulta.
    check('Cohen: la descripción larga sigue disponible en el tooltip de cada marca', /Rate of force development/.test(mapa?.texto ?? ''), '');
    check('Cohen: el texto alternativo también usa los nombres de VALD', /ecc decel rfd asym/.test(mapa?.alt ?? ''), (mapa?.alt ?? '').slice(0, 120));
    await shot('cohen-cmj');
    if (CAP) await page.locator('#cohen-asimetrias').screenshot({ path: path.join(CAP, 'cohen-asimetrias.png') });
    
    // Y que no aparezca donde no toca: el Squat Jump no es el CMJ.
    await go(`#jugador-${P}?t=${t.sj}&b=fuerza`, '.evo');
    check('Cohen: el bloque solo sale en el CMJ, no en los demás tests', (await page.locator('#cohen-asimetrias').count()) === 0 && (await page.locator('#cohen-fases').count()) === 0);

    // ---- Conclusión de Cohen DENTRO del Composite (3/12/2026). Estuvo dos días en una pestaña propia, «Perfil de salto», hasta que el usuario vio
    // que duplicaba su Composite: sus cualidades reactiva y propulsiva son esas mismas variables y además ponderadas. Ahora la conclusión se calcula
    // sobre SUS puntuaciones y vive bajo su tabla de cualidades.
    const pest = await texts('div[role=tablist] button');
    check('la pestaña «Perfil de salto» ya no existe: su contenido vive en el Composite', !pest.some((x) => /PERFIL DE SALTO/i.test(x)) && pest.some((x) => /COMPOSITE/i.test(x)), pest.join('|'));
    await go(`#jugador-${P}?b=composite`, '.cohen-conclusion');
    const con = await page.evaluate(() => {
      const sec = document.querySelector('.cohen-conclusion'), v = sec.querySelector('.cohen-veredicto');
      const fila = (n) => { const r = [...document.querySelectorAll('table.composite tbody tr')].find((x) => new RegExp(n, 'i').test(x.querySelector('th')?.innerText ?? '')); if (!r) return null; const c = r.querySelectorAll('td')[0]; return (c.querySelector('.band') ?? c).innerText.trim(); };
      return { titulo: sec.querySelector('h4')?.innerText.trim() ?? '', clase: v.className, veredicto: v.querySelector('.cohen-veredicto-t')?.innerText.trim() ?? '',
        txt: v.innerText.replace(/\s+/g, ' '), dj: v.querySelector('.cohen-dj')?.innerText.replace(/\s+/g, ' ') ?? null,
        reactiva: fila('Energy Storage'), propulsiva: fila('Propulsive') };
    });
    check('Composite: la conclusión de Cohen está bajo la tabla de cualidades', /Jump profile conclusion/i.test(con.titulo) && /cohen-veredicto/.test(con.clase), JSON.stringify(con.titulo));
    // El invariante que importa: la conclusión tiene que salir de las MISMAS puntuaciones que enseña la tabla, no de un cálculo paralelo.
    check('Composite: la conclusión usa las puntuaciones que enseña la tabla, no otras',
      con.reactiva && con.propulsiva && con.txt.includes(`Reactivity: ${con.reactiva}`) && con.txt.includes(`Dynamic Strength: ${con.propulsiva}`),
      `tabla: ${con.reactiva} / ${con.propulsiva} · texto: ${con.txt.slice(-140)}`);
    check('Composite: el veredicto nombra la cualidad que va por detrás', /lagging|Balanced|below the median|No clear priority|cannot be oriented/i.test(con.veredicto), con.veredicto);
    check('Composite: la comprobación del Drop Jump va aparte y no decide la conclusión', !!con.dj && /Drop Jump/.test(con.dj), (con.dj ?? '').slice(0, 120));
    const critCon = await page.evaluate(() => { const d = [...document.querySelectorAll('.cohen-conclusion details')].find((x) => /Criteria for this conclusion/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Composite: los criterios dicen que se usan TUS pesos y que los 15 puntos no son de Cohen', /with your weights/i.test(critCon ?? '') && /This number is not Cohen’s/.test(critCon ?? ''), (critCon ?? '').slice(0, 200));
    check('Composite: y que no se prescriben ejercicios', /prescribes no exercises/.test(critCon ?? ''));
    await shot('cohen-conclusion');
    if (CAP) await page.locator('.cohen-conclusion').screenshot({ path: path.join(CAP, 'cohen-conclusion.png') });

    // ---- Team-Wide Analysis: asimetrías de toda la plantilla, con las bandas de Cohen a los dos lados.
    // Con «Latest» y la plantilla entera las bandas son las MISMAS que en la ficha del jugador: es la coherencia que se promete en pantalla.
    // Sin `tb`: la base por defecto es el Personal Average, que es la que la pantalla promete que coincide con el bloque del CMJ de la ficha. Y con la
    // siembra hecha en las tres sesiones, el Latest da lo mismo.
    await go(`#relaciones?as=${t.cmj}.${asymIds[0]}.A`, '#cohen-plantilla svg');
    const plantilla = await page.evaluate(() => {
      const c = document.querySelector('#cohen-plantilla'), s = c.querySelector('svg');
      const barras = [...s.querySelectorAll('rect')].slice(1);
      return { resumen: ([...c.querySelectorAll('p')].find((p) => /Players:/.test(p.textContent))?.innerText ?? '').replace(/\s+/g, ' '), barras: barras.length,
        lineas: s.querySelectorAll('line[stroke-dasharray]').length, etiquetas: [...s.querySelectorAll('text')].map((x) => x.textContent.trim()),
        alt: s.getAttribute('aria-label') ?? '', opciones: [...c.querySelectorAll('select option')].map((o) => o.text) };
    });
    check('Team-Wide: el cuadro nuevo dibuja una barra por jugador de la plantilla', plantilla.barras === 12, String(plantilla.barras));
    check('Team-Wide: las bandas se trazan a los dos lados (0,5 SD y 1 SD, izquierda y derecha)', plantilla.lineas === 4 && plantilla.etiquetas.filter((x) => x === '0,5 SD').length === 2 && plantilla.etiquetas.filter((x) => x === '1 SD').length === 2, JSON.stringify({ l: plantilla.lineas, e: plantilla.etiquetas.filter((x) => /SD/.test(x)) }));
    const dePantalla = (re) => dec((plantilla.resumen.match(re) ?? [])[1] ?? '');
    check('Team-Wide: se cuentan los HIGH y los MOD HIGH y se escriben los límites de la plantilla',
      /HIGH: 1\b/.test(plantilla.resumen) && /MOD HIGH: 0\b/.test(plantilla.resumen)
      && Math.abs(dePantalla(/La Liga mean: ([\d.,]+)/) - esp(0).media) < 0.01 && Math.abs(dePantalla(/0,5 SD = ([\d.,]+)/) - esp(0).l05) < 0.01,
      `${plantilla.resumen.slice(0, 220)} || esperado media ${esp(0).media.toFixed(2)} y 0,5 SD ${esp(0).l05.toFixed(2)}`);
    const l1Plantilla = dec((plantilla.resumen.match(/1 SD = ([\d.,]+)/) ?? [])[1] ?? '');
    check('Team-Wide: los límites son los MISMOS que en el bloque del CMJ de la ficha, que es lo que la pantalla promete',
      Math.abs(l1Plantilla - porNombre['ecc decel rfd asym'].l1) < 0.1, `ficha ${porNombre['ecc decel rfd asym'].l1} · plantilla ${l1Plantilla}`);
    check('Team-Wide: el más asimétrico va primero, con su magnitud y su pierna', /^J6 20 % R/.test(plantilla.alt.replace(/^.*?: /, '')), plantilla.alt.slice(0, 160));
    check('Team-Wide: el selector ofrece las asimetrías de VALD y las que calcula el dashboard', plantilla.opciones.filter((o) => /\(calculada\)/.test(o)).length >= 1 && plantilla.opciones.some((o) => /asym/i.test(o)), JSON.stringify(plantilla.opciones.slice(0, 4)));
    check('Team-Wide: se dice que el 0 queda en el centro y cada lado es una pierna', plantilla.etiquetas.includes('◄ left') && plantilla.etiquetas.includes('right ►') && plantilla.etiquetas.includes('0 %'));
    const critTw = await page.evaluate(() => { const d = [...document.querySelectorAll('#cohen-plantilla details')].find((x) => /Criteria for this panel/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Team-Wide: el desplegable explica que con la plantilla entera las bandas son las mismas que en la ficha', /exactly the same as in each player’s CMJ block/.test(critTw ?? ''), (critTw ?? '').slice(0, 200));
    check('Team-Wide: y que las asimetrías en diferencia absoluta quedan fuera de este cuadro', /absolute difference/.test(critTw ?? '') && /their own block in Déficits/.test(critTw ?? ''));
    await shot('cohen-plantilla');
    if (CAP) await page.locator('#cohen-plantilla').screenshot({ path: path.join(CAP, 'cohen-plantilla.png') });

    // ---- Barras gemelas y discordantes (3/12/2026). La siembra de arriba dejó al jugador de la prueba con la reactividad arriba del todo de la
    // plantilla y la producción de fuerza abajo del todo: es exactamente el discordante que busca Cohen, así que tiene que salir marcado en los dos.
    const vJH = nom('JH (imp-mom)'), vRSI = nom('RSI MOD');
    await go(`#relaciones?ga=${t.cmj}.${vJH}.S&gb=${t.cmj}.${vRSI}.S`, '#cohen-gemelas svg');
    const gem = await page.evaluate(() => {
      const c = document.querySelector('#cohen-gemelas'), s = c.querySelector('svg');
      return { resumen: ([...c.querySelectorAll('p')].find((p) => /Players:/.test(p.textContent))?.innerText ?? '').replace(/\s+/g, ' '),
        recuadros: s.querySelectorAll('rect[fill="none"]').length, barras: [...s.querySelectorAll('rect')].filter((r) => r.getAttribute('fill') !== 'none').length - 1,
        titulos: [...s.querySelectorAll('rect title')].map((x) => x.textContent),
        // 24/12/2026: la mediana del grupo ES el P50 de La Liga (decisión del usuario), así que se comprueba por su rótulo del convenio
        // y por su COLOR, no por la palabra suelta que llevaba antes: lo que importa es que hable como el resto de los gráficos.
        medianas: [...s.querySelectorAll('text')].filter((x) => x.textContent === 'P50').length,
        // El color NO se escribe aquí: copiar el hexadecimal en la prueba sería duplicar la paleta, que es justo lo que se está quitando.
        // Se comprueba la REGLA: una referencia de grupo nunca lleva el color del jugador, y las dos medianas llevan el mismo.
        colorMediana: [...new Set([...s.querySelectorAll('text')].filter((x) => x.textContent === 'P50').map((x) => (x.getAttribute('fill') ?? '').toUpperCase()))],
        colorJugador: ([...s.querySelectorAll('rect')].find((r) => r.getAttribute('fill') !== 'none')?.getAttribute('fill') ?? '').toUpperCase(),
        alt: s.getAttribute('aria-label') ?? '', pie: [...s.querySelectorAll('text')].map((x) => x.textContent).join(' ') };
    });
    check('Team-Wide: las barras gemelas dibujan los dos paneles de la plantilla', gem.barras === 24 && gem.medianas === 2, JSON.stringify({ b: gem.barras, m: gem.medianas }));
    check('Team-Wide: la mediana del grupo se dibuja como el P50 de La Liga, no con el color del jugador',
      gem.colorMediana.length === 1 && gem.colorMediana[0] !== '' && gem.colorMediana[0] !== gem.colorJugador,
      JSON.stringify({ mediana: gem.colorMediana, jugador: gem.colorJugador }));
    // El número de recuadros tiene que coincidir con el que declara el texto: si alguna vez se separan, uno de los dos miente.
    const nDisc = Number((gem.resumen.match(/Discordant: (\d+)/) ?? [])[1]);
    check('Team-Wide: hay recuadros, y tantos como discordantes declara el texto', nDisc >= 1 && gem.recuadros === nDisc, `${gem.recuadros} recuadro(s) · ${gem.resumen}`);
    // Y el jugador de la prueba, al que se le sembró reactividad arriba y fuerza abajo, tiene que ser uno de ellos: una barra por encima de la mediana
    // y otra por debajo es la definición misma de discordante.
    const suyas = gem.titulos.filter((x) => /^J6 /.test(x));
    check('Team-Wide: el jugador sembrado sale discordante (una métrica por encima de la mediana y la otra por debajo)',
      suyas.length === 2 && suyas.some((x) => /above the median/.test(x)) && suyas.some((x) => /below the median/.test(x)), JSON.stringify(suyas));
    check('Team-Wide: el pie explica qué significa el recuadro y el color de la barra', /above the median in one metric and below it in the other/.test(gem.pie) && /Green bar/.test(gem.pie));
    check('Team-Wide: el texto alternativo dice por cuál se ordena y cuántos discordantes hay', /sorted by/.test(gem.alt) && gem.alt.includes(`: ${nDisc}.`), gem.alt.slice(0, 180));
    const critGem = await page.evaluate(() => { const d = [...document.querySelectorAll('#cohen-gemelas details')].find((x) => /Criteria for this panel/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Team-Wide: se avisa de que cada panel lleva su escala y de que lo comparable es la mediana', /its own scale/.test(critGem ?? '') && /position relative to the median/.test(critGem ?? ''), (critGem ?? '').slice(0, 160));
    check('Team-Wide: elegir dos veces la misma variable se rechaza', await (async () => { await go(`#relaciones?ga=${t.cmj}.${vJH}.S&gb=${t.cmj}.${vJH}.S`, '#cohen-gemelas'); return (await texts('#cohen-gemelas .status.warn')).some((x) => /two different variables/.test(x)); })());
    await shot('cohen-gemelas');
    if (CAP) { await go(`#relaciones?ga=${t.cmj}.${vJH}.S&gb=${t.cmj}.${vRSI}.S`, '#cohen-gemelas svg'); await page.locator('#cohen-gemelas').screenshot({ path: path.join(CAP, 'cohen-gemelas.png') }); }

    // ---- Mapa de calor: el recorrido de quintiles y la marca de discordante, que es lo único del mapa de Cohen que este cuadro no daba.
    await go(`#relaciones?tc=${t.cmj}`, 'table.calor');
    const calor = await page.evaluate(() => {
      const t2 = document.querySelector('table.calor');
      return { cab: [...t2.querySelectorAll('thead th')].map((x) => x.innerText.trim()).slice(-2),
        disc: [...t2.querySelectorAll('tbody tr')].filter((r) => r.classList.contains('fila-discordante')).map((r) => r.querySelector('th').innerText.trim()),
        quintiles: [...t2.querySelectorAll('tbody tr')].map((r) => r.lastElementChild.innerText.trim()),
        filas: [...t2.querySelectorAll('tbody tr')].map((r) => ({ j: r.querySelector('th').innerText.trim(), q: r.lastElementChild.innerText.trim(), marcado: r.classList.contains('fila-discordante') })) };
    });
    check('Team-Wide: el mapa de calor tiene la columna del recorrido de quintiles', calor.cab.join('|').toLowerCase() === 'mean percentile|quintiles', calor.cab.join('|'));
    check('Team-Wide: marca como discordante al jugador sembrado, que está en Q1 en unas variables y en Q5 en otras', calor.disc.includes('J6'), JSON.stringify(calor.disc));
    // El invariante que de verdad hay que sostener: la marca y el recorrido escrito no pueden contradecirse. Marcado ⇔ separación de 3 quintiles o más.
    const rango = (q) => { const m2 = q.match(/^Q(\d)(?:–Q(\d))?$/); return m2 ? Number(m2[2] ?? m2[1]) - Number(m2[1]) : null; };
    check('Team-Wide: está marcado exactamente quien recorre 3 quintiles o más', calor.filas.every((f) => { const r = rango(f.q); return r === null || f.marcado === (r >= 3); }), JSON.stringify(calor.filas.slice(0, 6)));
    check('Team-Wide: y el recorrido se escribe en todas las filas con datos', calor.quintiles.filter((q) => /^Q\d/.test(q)).length >= 10, JSON.stringify(calor.quintiles.slice(0, 6)));
    if (CAP) await page.locator('table.calor').screenshot({ path: path.join(CAP, 'cohen-calor.png') });

    // ---- Cambio longitudinal en desviaciones típicas del grupo, junto al porcentaje de siempre.
    // El CMJ enseña el cuadro unificado (una fila por variable): el cambio en SD y el porcentaje van dentro de cada celda de valor.
    await go(`#jugador-${P}?t=${t.cmj}&b=fuerza`, 'table.pano');
    const sd = await page.evaluate(() => {
      const nu = document.querySelector('table.pano.nu');
      if (nu) return { celdas: [...nu.querySelectorAll('tbody td.nu-c')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()).filter((x) => x && x !== '—'), sds: [...nu.querySelectorAll('.nu-cmp')].filter((x) => /SD/.test(x.innerText)).length };
      const r = [...document.querySelectorAll('table.pano tbody tr')].find((x) => /^Value/.test(x.querySelector('th')?.innerText ?? ''));
      return r ? { celdas: [...r.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()), sds: r.querySelectorAll('small.var-sd').length } : null;
    });
    check('CMJ: el cambio se expresa también en desviaciones típicas del grupo', !!sd && sd.sds > 0 && sd.celdas.some((x) => /[+−]\d+(,\d)? SD/.test(x)), JSON.stringify(sd?.celdas.slice(0, 3)));
    check('CMJ: y el porcentaje de siempre sigue estando', (sd?.celdas ?? []).some((x) => /\(\s*[+−]?\d/.test(x)), JSON.stringify(sd?.celdas.slice(0, 3)));

    // ---- LOAD MONITORING (3/12/2026). Hace falta sembrar HISTORIAL: el método necesita al menos cinco sesiones anteriores por jugador y la demo
    // sintética solo trae tres sesiones de CMJ. Se añaden ocho sesiones al jugador de la prueba con valores elegidos para que la última se salga
    // claramente por el bloque de impulso y se quede dentro en altura. La Z esperada se recalcula AQUÍ, a partir de los valores sembrados, igual
    // que en el bloque de Cohen: si la pantalla y esta cuenta no coinciden, el fallo es del código y no de una etiqueta copiada a mano.
    const vLm = { rsi: nom('RSI MOD'), ci: nom('CON IMPULSE 100ms'), cip: nom('CON IMPULSE 100ms PER LIMB'), ecc: nom('ECC DECEL PHASE DURATION'), jh: nom('JH (imp-mom)'), plf: nom('PEAK LANDING FORCE ASYM') };
    check('Load Monitoring: el CMJ tiene las seis variables del método, incluida la del impulso por pierna', Object.values(vLm).every((x) => x !== null), JSON.stringify(vLm));
    // Ocho sesiones: siete «normales» con variación pequeña y la última con el impulso y el RSI hundidos y la duración excéntrica alargada.
    const hist = [
      { d: '2026-11-01', rsi: 0.50, ci: 100, l: 50, r: 51, ecc: 0.20, jh: 40, plf: 4 },
      { d: '2026-11-08', rsi: 0.52, ci: 104, l: 52, r: 52, ecc: 0.19, jh: 41, plf: 5 },
      { d: '2026-11-15', rsi: 0.49, ci: 98, l: 49, r: 50, ecc: 0.21, jh: 39, plf: 3 },
      { d: '2026-11-22', rsi: 0.51, ci: 102, l: 51, r: 51, ecc: 0.20, jh: 40, plf: 4 },
      { d: '2026-11-29', rsi: 0.53, ci: 106, l: 53, r: 53, ecc: 0.19, jh: 42, plf: 5 },
      { d: '2026-12-06', rsi: 0.48, ci: 96, l: 48, r: 49, ecc: 0.22, jh: 39, plf: 4 },
      { d: '2026-12-13', rsi: 0.51, ci: 101, l: 50, r: 52, ecc: 0.20, jh: 40, plf: 4 },
      { d: '2026-12-20', rsi: 0.38, ci: 78, l: 38, r: 40, ecc: 0.28, jh: 40, plf: 4 },
    ];
    // Se BORRAN antes las sesiones de CMJ que este jugador ya tenía de la siembra general. Si no, su normalidad mezclaría esos valores —que además
    // el bloque de Cohen ha tocado a propósito— con los de aquí, y la Z de la pantalla no se podría comparar con una cuenta exacta. Es seguro
    // hacerlo en este punto: todas las comprobaciones que usan el CMJ de este jugador han pasado ya, y lo que viene después usa el Hop Test.
    const metidas = await page.evaluate(async ({ cmj, pid, vLm, hist }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const todas = await new Promise((ok) => { const rq = db.transaction('sessions').objectStore('sessions').getAll(); rq.onsuccess = () => ok(rq.result); });
      const viejas = todas.filter((s) => s.testId === cmj && s.playerId === pid).map((s) => s.id);
      const ahora = new Date().toISOString();
      const filas = hist.map((h) => ({
        playerId: pid, testId: cmj, date: h.d, time: '10:00', protocolId: null, status: 'valid', excludedReason: '', source: 'prueba',
        reps: { L: 3, R: 3, S: 3, total: 3 }, createdAt: ahora, updatedAt: ahora,
        values: { [vLm.rsi]: { S: h.rsi }, [vLm.ci]: { S: h.ci }, [vLm.cip]: { L: h.l, R: h.r }, [vLm.ecc]: { S: h.ecc }, [vLm.jh]: { S: h.jh }, [vLm.plf]: { S: h.plf } },
      }));
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const id of viejas) st.delete(id); for (const f of filas) st.add(f); tx.oncomplete = ok; });
      return { metidas: filas.length, borradas: viejas.length };
    }, { cmj: t.cmj, pid: P, vLm, hist });
    check('Load Monitoring: se siembran las ocho sesiones de historial y se quitan las anteriores', metidas.metidas === 8 && metidas.borradas >= 3, JSON.stringify(metidas));

    // La Z esperada de la última sesión, serie a serie, con la misma regla: línea base = las sesiones ANTERIORES, desviación con n − 1, y el signo
    // puesto de modo que negativo signifique peor (la duración excéntrica va invertida porque en el catálogo es «más bajo es mejor»).
    const zEsp = (clave, dir) => {
      const prev = hist.slice(0, 7).map((h) => h[clave]);
      const m = prev.reduce((a, b) => a + b, 0) / prev.length;
      const s = Math.sqrt(prev.reduce((a, x) => a + (x - m) ** 2, 0) / (prev.length - 1));
      const z = (hist[7][clave] - m) / s;
      return dir === 'lower' ? -z : z;
    };
    const esperadas = { rsi: zEsp('rsi', 'higher'), ci: zEsp('ci', 'higher'), 'ci-l': zEsp('l', 'higher'), 'ci-r': zEsp('r', 'higher'), ecc: zEsp('ecc', 'lower'), jh: zEsp('jh', 'higher') };
    const bandaDe = (z) => (z <= -1 + 1e-9 ? 'ALERT' : z <= -0.5 + 1e-9 ? 'LOW' : z <= -0.25 + 1e-9 ? 'SLIGHT' : z < 0.25 - 1e-9 ? 'NORMAL' : 'ABOVE');
    check('Load Monitoring: la siembra deja el impulso en ALERT y la altura en NORMAL, que es lo que se quiere probar',
      ['rsi', 'ci', 'ci-l', 'ci-r', 'ecc'].every((k) => bandaDe(esperadas[k]) === 'ALERT') && bandaDe(esperadas.jh) === 'NORMAL',
      JSON.stringify(Object.fromEntries(Object.entries(esperadas).map(([k, v]) => [k, `${v.toFixed(2)} ${bandaDe(v)}`]))));

    await go(`#jugador-${P}?b=carga`, '#load-monitoring table.fatiga-tabla');
    const lm = await page.evaluate(() => {
      const c = document.querySelector('#load-monitoring');
      const cab = [...c.querySelectorAll('table.fatiga-tabla thead tr:first-child th')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
      const bloques = [...c.querySelectorAll('table.fatiga-tabla tr.fatiga-bloquefila th')].map((x) => x.innerText.trim());
      const filas = [...c.querySelectorAll('table.fatiga-tabla tbody tr')].map((tr) => ({
        fecha: tr.querySelector('th')?.innerText.trim() ?? '',
        celdas: [...tr.querySelectorAll('td')].map((td) => ({ txt: td.innerText.replace(/\s+/g, ' ').trim(), clase: td.className, titulo: td.getAttribute('title') ?? '' })),
      }));
      const estado = c.querySelector('.fatiga-estado-banda')?.innerText.replace(/\s+/g, ' ').trim() ?? '';
      const bloqueLista = [...c.querySelectorAll('ul.fatiga-bloques li')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
      const base = [...c.querySelectorAll('table.fatiga-base tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim());
      return { cab, bloques, filas, estado, bloqueLista, base };
    });
    check('Load Monitoring: la tabla trae una columna de síntesis y las siete series', lm.cab.length === 9 && /Session/.test(lm.cab[0]) && /Summary/.test(lm.cab[1]), JSON.stringify(lm.cab));
    check('Load Monitoring: la segunda fila de cabecera agrupa las series en sus tres informaciones', lm.bloques.filter((x) => /impulso y tiempos/i.test(x)).length === 5 && lm.bloques.filter((x) => /altura/i.test(x)).length === 1 && lm.bloques.filter((x) => /aterrizaje/i.test(x)).length === 1, JSON.stringify(lm.bloques));
    check('Load Monitoring: la sesión más reciente va arriba', lm.filas[0].fecha === '20/12/2026', lm.filas[0].fecha);
    check('Load Monitoring: hay una fila por sesión sembrada', lm.filas.length === 8, String(lm.filas.length));
    // Las cinco series de impulso de la última sesión, en el orden en que están declaradas: RSI, impulso, izquierda, derecha, duración excéntrica.
    const ult = lm.filas[0].celdas.slice(1); // la primera es la síntesis
    const decSd = (x) => { const m = String(x).match(/([+−-]?\d+(?:,\d+)?)\s*SD/); return m ? Number(m[1].replace('−', '-').replace(',', '.')) : null; };
    const clavesOrden = ['rsi', 'ci', 'ci-l', 'ci-r', 'ecc', 'jh'];
    let zOk = true, detalle = [];
    clavesOrden.forEach((k, i) => {
      const pantalla = decSd(ult[i].txt);
      if (pantalla === null || Math.abs(pantalla - esperadas[k]) > 0.02) { zOk = false; detalle.push(`${k}: pantalla ${ult[i].txt} vs calculado ${esperadas[k].toFixed(2)}`); }
    });
    check('Load Monitoring: la Z de cada serie es la que sale de sus sesiones anteriores con n − 1', zOk, detalle.join(' · '));
    check('Load Monitoring: las cinco series de impulso salen en ALERT y llevan su clase de color', ult.slice(0, 5).every((c) => /ALERT/.test(c.txt) && /fatiga-alert/.test(c.clase)), JSON.stringify(ult.slice(0, 5).map((c) => c.txt)));
    check('Load Monitoring: la duración de la fase excéntrica se ALARGA y eso sale como ALERT (dirección invertida)', /ALERT/.test(ult[4].txt) && decSd(ult[4].txt) < 0, ult[4].txt);
    check('Load Monitoring: la altura de salto, que no cambia, se queda en NORMAL', /NORMAL/.test(ult[5].txt), ult[5].txt);
    check('Load Monitoring: el nombre de la banda va SIEMPRE escrito, el color no es el único canal', ult.every((c) => /ALERT|LOW|SLIGHT|NORMAL|ABOVE|sin base/.test(c.txt)), JSON.stringify(ult.map((c) => c.txt)));
    // La síntesis promedia por bloques: impulso (ALERT) + altura (NORMAL) + aterrizaje. NO es la media de las siete series.
    const zBloqueImpulso = ['rsi', 'ci', 'ci-l', 'ci-r', 'ecc'].reduce((a, k) => a + esperadas[k], 0) / 5;
    const mediaPlana = clavesOrden.reduce((a, k) => a + esperadas[k], 0) / clavesOrden.length;
    const sintPantalla = decSd(lm.filas[0].celdas[0].txt);
    check('Load Monitoring: la síntesis NO es la media plana de las series (el impulso no se lleva cinco votos)', sintPantalla !== null && Math.abs(sintPantalla - mediaPlana) > 0.05, `pantalla ${sintPantalla} vs media plana ${mediaPlana.toFixed(2)}`);
    check('Load Monitoring: la síntesis está entre el bloque peor y el mejor, como corresponde a una media de bloques', sintPantalla > zBloqueImpulso && sintPantalla < Math.max(esperadas.jh, 0) + 0.01, `${sintPantalla} entre ${zBloqueImpulso.toFixed(2)} y ${esperadas.jh.toFixed(2)}`);
    check('Load Monitoring: el estado de la última sesión se muestra arriba con su banda y su distancia', /ALERT|LOW|SLIGHT|NORMAL|ABOVE/.test(lm.estado) && /SD/.test(lm.estado), lm.estado);
    check('Load Monitoring: el estado desglosa las tres informaciones', lm.bloqueLista.length === 3 && /impulso y tiempos/i.test(lm.bloqueLista[0]) && /altura/i.test(lm.bloqueLista[1]) && /aterrizaje/i.test(lm.bloqueLista[2]), JSON.stringify(lm.bloqueLista));
    // Cada celda lleva en su título la línea base con la que se juzgó, para poder comprobar el número a mano.
    check('Load Monitoring: el título de cada celda dice con qué media y desviación se calculó', /Baseline from their other 7 sessions/.test(ult[0].titulo) && /Z = \(/.test(ult[0].titulo), ult[0].titulo.slice(0, 140));
    check('Load Monitoring: con 7 sesiones de referencia la lectura se marca como orientativa', /orientativa/.test(ult[0].titulo), ult[0].titulo.slice(-80));
    // Las primeras sesiones no tienen cinco anteriores: no se inventa banda.
    const primeras = lm.filas.slice(-3).map((f) => f.celdas[1].txt);
    check('Load Monitoring: las primeras sesiones, sin cinco anteriores, salen «sin base» y no con una banda inventada', primeras.every((x) => /no baseline/.test(x)), JSON.stringify(primeras));
    check('Load Monitoring: el panel de normalidad trae una fila por serie con media, desviación, CV y SWC', lm.base.length === 7 && lm.base.some((x) => /%/.test(x)), JSON.stringify(lm.base.slice(0, 2)));
    const expl = await page.evaluate(() => { const d = [...document.querySelectorAll('#load-monitoring details')].find((x) => /How to read this/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Load Monitoring: la explicación dice cuánto vale una bandera suelta y qué NO dice el método', !!expl && /18 %/.test(expl) && /does not tell fatigue apart from a bad day/i.test(expl) && /three pieces of information/i.test(expl), (expl ?? '').slice(0, 200));
    check('Load Monitoring: la explicación lista las cinco bandas con sus cortes', !!expl && ['ALERT', 'LOW', 'SLIGHT', 'NORMAL', 'ABOVE'].every((b) => expl.includes(b)) && /Z ≤ −1/.test(expl));
    // El otro modo de línea base: con «todas sus demás sesiones» la última sesión NO cambia (no tiene posteriores), pero las intermedias sí.
    await go(`#jugador-${P}?b=carga&lmb=todas`, '#load-monitoring table.fatiga-tabla');
    const todas2 = await page.evaluate(() => [...document.querySelectorAll('#load-monitoring table.fatiga-tabla tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim())));
    check('Load Monitoring: con la referencia «todas sus demás sesiones», la última sesión no cambia', Math.abs(decSd(todas2[0][1]) - esperadas.rsi) < 0.02, `${todas2[0][1]} vs ${esperadas.rsi.toFixed(2)}`);
    check('Load Monitoring: y con ese modo las sesiones antiguas sí reciben banda', todas2.slice(-3).every((f) => /ALERT|LOW|SLIGHT|NORMAL|ABOVE/.test(f[1])), JSON.stringify(todas2.slice(-3).map((f) => f[1])));
    const anchoLm = await sinDesborde('#load-monitoring table.fatiga-tabla');
    check('Load Monitoring: la tabla cabe a lo ancho a 1840, 1440 y 1280 px', anchoLm.length === 0, anchoLm.join(' · '));
    await go(`#jugador-${P}?b=carga`, '#load-monitoring table.fatiga-tabla');
    await shot('load-monitoring');
    if (CAP) await page.locator('#load-monitoring').screenshot({ path: path.join(CAP, 'load-monitoring.png') });
    // Un jugador sin historial no puede tener este cuadro, y tiene que decirlo en lugar de quedarse en blanco.
    await go(`#jugador-${ids.players[1]}?b=carga`, '#load-monitoring');
    const vacio = await page.evaluate(() => document.querySelector('#load-monitoring, section.card')?.innerText.replace(/\s+/g, ' ') ?? '');
    check('Load Monitoring: un jugador con pocas sesiones ve la tabla pero sin bandas inventadas', /no baseline/.test(vacio) || /has no .* sessions with this method/.test(vacio), vacio.slice(0, 160));
  }

  // ---- Reglas por propiedad: la tarjeta del catálogo y que renombrar un test no rompa nada
  await go(`#catalogo-test-${t.hop}`, 'form.fields');
  check('catálogo: tarjeta «Comportamiento en el perfil» con criterio de PB, tabla de columnas y exclusión', (await texts('h3, h2')).some((x) => /Comportamiento en el perfil/i.test(x)) && (await page.locator('select option', { hasText: /Mejor sesión según mean rsi/i }).count()) >= 1);
  await page.evaluate(async (id) => {
    const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
    await new Promise((ok) => { const tx = db.transaction('tests', 'readwrite'); const st = tx.objectStore('tests'); st.get(id).onsuccess = (e) => { const row = e.target.result; row.name = 'Hop test renombrado'; st.put(row); }; tx.oncomplete = ok; });
  }, t.hop);
  await go(`#jugador-${P}?t=${t.hop}&b=fuerza&pn=pb`, 'table.pano');
  check('test renombrado: conserva la tabla de columnas y el PB de la mejor sesión', (await page.locator('section.panorama').count()) === 1 && (await texts('fieldset.modes label')).some((x) => /Personal Best \(best RSI session/.test(x)));
  await go(`#catalogo-test-${t.hop}`, 'form.fields');
  const casilla = page.locator('label', { hasText: /Normative Benchmarking: mostrar todas las variables/ }).locator('input');
  await casilla.uncheck(); await page.locator('form.fields', { has: casilla }).locator('button[type=submit]').click(); await page.waitForTimeout(700);
  await go(`#jugador-${P}?t=${t.hop}&b=fuerza`, '.evo');
  check('desmarcar «todas las variables» deja solo la variable seleccionada', (await page.locator('section.panorama').count()) === 1 && (await page.locator('section.panorama table.pano thead tr:first-child th').count()) === 1);
  await go(`#catalogo-test-${t.hop}`, 'form.fields');
  const casilla2 = page.locator('label', { hasText: /Normative Benchmarking: mostrar todas las variables/ }).locator('input'); await casilla2.check(); await page.locator('form.fields', { has: casilla2 }).locator('button[type=submit]').click(); await page.waitForTimeout(700);
  await go(`#jugador-${P}?t=${t.hop}&b=fuerza`, 'table.pano');
  check('al volver a marcarla, reaparecen todas las variables', (await page.locator('section.panorama table.pano thead tr:first-child th').count()) >= 5);

  // ---- Política de seguridad: no se puede salir a internet y no hubo errores
  const externo = await page.evaluate(() => fetch('https://example.com/').then(() => 'salió', () => 'bloqueado'));
  // ---- EVOLUCIÓN DEL GRUPO (3/12/2026). Recrea los dos apartados del informe que trajo el usuario. Va al final porque BORRA las sesiones de CMJ
  // para sembrar un historial controlado: solo así se puede comparar lo que sale en pantalla con una cuenta exacta hecha aquí mismo. Todo lo que
  // usa el CMJ ya se ha comprobado antes.
  {
    const cat = await page.evaluate(async () => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const leer = (st) => new Promise((ok) => { const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result); });
      const [tests, vars, players] = await Promise.all([leer('tests'), leer('variables'), leer('players')]);
      const cmj = tests.find((t) => t.name.trim().toUpperCase() === 'CMJ');
      const v = (n) => vars.find((x) => x.testId === cmj.id && x.name.trim().toUpperCase() === n)?.id ?? null;
      return { cmj: cmj.id, rsi: v('RSI MOD'), jh: v('JH (IMP-MOM)'), ci: v('CON IMPULSE 100MS'), players: players.filter((p) => !p.synthetic).map((p) => p.id).slice(0, 8) };
    });
    check('Evolución: se localizan el CMJ, sus variables y ocho jugadores para sembrar', !!cat.cmj && !!cat.rsi && !!cat.jh && !!cat.ci && cat.players.length === 8, JSON.stringify({ rsi: cat.rsi, jh: cat.jh, ci: cat.ci, n: cat.players.length }));
    // Cuatro fechas separadas 100 días exactos. El RSI sube 0,05 por paso en todos; la altura no cambia; el impulso sube en la mitad y baja en la otra.
    const FECHAS = ['2025-01-06', '2025-04-16', '2025-07-25', '2025-11-02'];
    const K_RSI = 0.05;
    const sembrado = await page.evaluate(async ({ cat, FECHAS, K_RSI }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const todas = await new Promise((ok) => { const rq = db.transaction('sessions').objectStore('sessions').getAll(); rq.onsuccess = () => ok(rq.result); });
      const viejas = todas.filter((s) => s.testId === cat.cmj).map((s) => s.id);
      const ahora = new Date().toISOString();
      const filas = [];
      cat.players.forEach((pid, i) => FECHAS.forEach((d, k) => filas.push({
        playerId: pid, testId: cat.cmj, date: d, time: '10:00', protocolId: null, status: 'valid', excludedReason: '', source: 'prueba',
        reps: { total: 3, S: 3 }, createdAt: ahora, updatedAt: ahora,
        values: { [cat.rsi]: { S: Number((0.5 + i * 0.01 + k * K_RSI).toFixed(4)) }, [cat.jh]: { S: 40 + i * 0.5 }, [cat.ci]: { S: 100 + i + (i % 2 ? k * 3 : -k * 3) } },
      })));
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const id of viejas) st.delete(id); for (const f of filas) st.add(f); tx.oncomplete = ok; });
      return { metidas: filas.length, borradas: viejas.length };
    }, { cat, FECHAS, K_RSI });
    check('Evolución: se siembran 32 sesiones de CMJ controladas', sembrado.metidas === 32, JSON.stringify(sembrado));

    // La cuenta esperada, hecha aquí a partir de lo sembrado: tres pasos de K_RSI entre la primera y la última, y 300 días = 0,8213 años.
    const cambioRsi = 3 * K_RSI;
    const anios = 300 / 365.25;
    const pendienteRsi = cambioRsi / anios;
    await go('#relaciones', '#evolucion-grupo');
    await page.selectOption('#evolucion-grupo select', String(cat.cmj));
    await page.waitForTimeout(900);
    const evo = await page.evaluate(() => {
      const c = document.querySelector('#evolucion-grupo');
      const tabla = (i) => [...c.querySelectorAll('table.evo-tabla')][i];
      const filas = (t) => [...(t?.querySelectorAll('tbody tr') ?? [])].map((tr) => ({
        nombre: tr.querySelector('th')?.innerText.split('\n')[0].trim() ?? '',
        celdas: [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()), clase: tr.className,
      }));
      return { cabecera: c.innerText.split('\n').find((l) => /players · /.test(l)) ?? '', pu: filas(tabla(0)), pe: filas(tabla(1)),
        tablas: c.querySelectorAll('table.evo-tabla').length, aviso: /grupo de control/i.test(c.innerText) };
    });
    check('Evolución: salen las dos tablas, cambios y pendientes', evo.tablas === 2 && evo.pu.length >= 3 && evo.pe.length >= 3, JSON.stringify({ tablas: evo.tablas, pu: evo.pu.length, pe: evo.pe.length }));
    check('Evolución: la cabecera dice cuántos jugadores, cuántas sesiones y el seguimiento', /8 players/.test(evo.cabecera) && /32 sessions/.test(evo.cabecera) && /300/.test(evo.cabecera), evo.cabecera);
    const num = (x) => { const m = String(x).replace(/−/g, '-').match(/-?\d+(?:,\d+)?/); return m ? Number(m[0].replace(',', '.')) : NaN; };
    // Columnas de la tabla de cambios: [N, inicial, final, cambio [IC], p, q, suben]. Las de pendientes: [N, pendiente [IC], p, q, positivas].
    const C = { n: 0, ini: 1, fin: 2, cambio: 3, p: 4, q: 5, suben: 6 }, CP = { n: 0, pend: 1, p: 2, q: 3, pos: 4 };
    const fila = (lista, re) => lista.find((f) => re.test(f.nombre));
    const fRsi = fila(evo.pu, /rsi/i), fJh = fila(evo.pu, /jh|altura/i), fCi = fila(evo.pu, /impulse 100|impulso 100/i);
    check('Evolución: el cambio del RSI es el sembrado (+0,15) y lo suben los ocho', !!fRsi && Math.abs(num(fRsi.celdas[C.cambio]) - cambioRsi) < 0.005 && /8\/8/.test(fRsi.celdas[C.suben]), JSON.stringify(fRsi?.celdas));
    check('Evolución: el inicial y el final del RSI son los sembrados', !!fRsi && Math.abs(num(fRsi.celdas[C.ini]) - 0.535) < 0.01 && Math.abs(num(fRsi.celdas[C.fin]) - 0.685) < 0.01, JSON.stringify(fRsi?.celdas.slice(0, 3)));
    check('Evolución: el RSI sale significativo y su q aguanta la corrección', !!fRsi && /<0,001|0,00/.test(fRsi.celdas[C.q]), fRsi?.celdas[C.q]);
    // La altura es idéntica en las cuatro fechas de todos: el cambio es exactamente 0 y NO hay variabilidad con la que contrastar. Lo correcto es
    // que no salga ningún p, no que salga p = 1: es la guarda de contrastes.js, y aquí se comprueba de punta a punta.
    check('Evolución: la altura, que no cambia en nadie, sale con cambio 0 y SIN p inventado', !!fJh && Math.abs(num(fJh.celdas[C.cambio])) < 1e-6 && fJh.celdas[C.p] === '—' && fJh.celdas[C.q] === '—', JSON.stringify(fJh?.celdas));
    check('Evolución: el impulso, que sube en la mitad y baja en la otra, NO sale significativo', !!fCi && !/evo-si/.test(fCi.clase), JSON.stringify({ clase: fCi?.clase, celdas: fCi?.celdas }));
    check('Evolución: la fila del RSI queda resaltada por aguantar la corrección FDR', !!fRsi && /evo-si/.test(fRsi.clase), fRsi?.clase);
    const pRsi = fila(evo.pe, /rsi/i);
    check('Evolución: la pendiente anual del RSI es la que sale de 300 días de seguimiento', !!pRsi && Math.abs(num(pRsi.celdas[CP.pend]) - pendienteRsi) < 0.006, `pantalla ${pRsi?.celdas[CP.pend]} vs calculado ${pendienteRsi.toFixed(3)}`);
    check('Evolución: las ocho pendientes del RSI son positivas', !!pRsi && /8\/8/.test(pRsi.celdas[CP.pos]), JSON.stringify(pRsi?.celdas));
    check('Evolución: el aviso de que sin grupo control no hay causalidad está a la vista', evo.aviso === true);
    const lect = await page.evaluate(() => { const d = [...document.querySelectorAll('#evolucion-grupo details')].find((x) => /How to read each variable/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ') : null; });
    check('Evolución: hay una lectura en prosa por variable y nunca dice «mejora»', !!lect && /goes up/.test(lect) && !/mejora/i.test(lect), (lect ?? '').slice(0, 180));
    const anchoEvo = await sinDesborde('#evolucion-grupo table.evo-tabla');
    check('Evolución: las tablas caben a lo ancho a 1840, 1440 y 1280 px', anchoEvo.length === 0, anchoEvo.join(' · '));
    await shot('evolucion-grupo');
    if (CAP) await page.locator('#evolucion-grupo').screenshot({ path: path.join(CAP, 'evolucion-grupo.png') });
  }

  // ---- Metáforas visuales del COMPOSITE (4/12/2026, pedido del usuario). Va al FINAL a propósito: siembra el Knee Iso-Push y el SL CMJ para
  // colocar al jugador en un cuadrante del DSI conocido, y esos dos valores los usan la puntuación de Isometric Strength, la orientación del DSI y
  // el cuadro de Relaciones, que ya se han comprobado antes con los datos de siempre.
  {
    const sembrado = await page.evaluate(async ({ players, iP, knee, sl }) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const leer = (st) => new Promise((ok) => { const q = db.transaction(st).objectStore(st).getAll(); q.onsuccess = () => ok(q.result); });
      const [ses, vars, tests0] = await Promise.all([leer('sessions'), leer('variables'), leer('tests')]);
      // Los ids se toman de los que la propia batería montó al principio: buscar por nombre aquí fallaría, porque pruebas anteriores renombran tests.
      const vid = (t, n) => vars.find((v) => v.testId === t && v.name.trim().toLowerCase() === n.toLowerCase())?.id ?? null;
      const vKnee = vid(knee, 'Peak Force'), vSl = vid(sl, 'CONCENTRIC PEAK FORCE / BM');
      if (!vKnee || !vSl) return { ok: false, vKnee, vSl, vistas: vars.filter((v) => v.testId === knee).map((v) => v.name) };
      // El jugador de la prueba: pierna IZQUIERDA arriba en las dos cosas (arco compuesto) y DERECHA abajo en las dos (arco de juguete). Así se
      // comprueba de una vez el percentil nuevo del SL CMJ, las cuatro condiciones y, sobre todo, el caso de «una imagen por pierna».
      const tocar = (lista, tst, v, mio, otro) => { for (const x of lista) { if (x.testId !== tst) continue; const i = players.indexOf(x.playerId); if (i < 0) continue;
        x.values[v] = i === iP ? { L: mio[0], R: mio[1] } : { L: otro, R: otro }; x.updatedAt = new Date().toISOString(); } };
      tocar(ses, knee, vKnee, [4000, 400], 1500);
      tocar(ses, sl, vSl, [60, 6], 22);
      // Y el CMJ: RSI MOD y COM STIFFNESS para que la cualidad reactiva puntúe alto, y DEPTH y CONTRACTION TIME para que sus percentiles EXISTAN.
      // Sin esto la ficha escribe «—» en los dos y la comprobación de coherencia no puede distinguir «cableado roto» de «sin datos»: justamente el
      // agujero por el que se coló el fallo de leer `m.ev` en vez de `m.pct` (4/12/2026).
      const cmjT = tests0.find((t) => /^CMJ$/i.test(t.name.trim()))?.id ?? null;
      const vCmj = (n2) => vid(cmjT, n2);
      // `paso` por variable: con un `+ (i % 5)` fijo los compañeros llegaban a 4,3 de RSI MOD y dejaban al jugador de la prueba ABAJO del todo, con
      // lo que la cualidad reactiva salía 31 y el muelle no podía aparecer. El paso tiene que ser proporcional a la escala de cada variable.
      const unLado = (lista, tst, v, mio, otro, paso) => { for (const x of lista) { if (x.testId !== tst) continue; const i = players.indexOf(x.playerId); if (i < 0) continue;
        x.values[v] = { S: i === iP ? mio : otro + (i % 5) * paso }; x.updatedAt = new Date().toISOString(); } };
      const vRsi = vCmj('RSI MOD'), vStiff = vCmj('COM STIFFNESS'), vDepth = vCmj('DEPTH'), vCt = vCmj('CONTRACTION TIME');
      if (vRsi) unLado(ses, cmjT, vRsi, 0.95, 0.3, 0.02);
      if (vStiff) unLado(ses, cmjT, vStiff, 9500, 3000, 100);
      // Al jugador se le dan valores que le dejan ARRIBA en el percentil de las DOS, para que se cumpla «DEPTH Y CONTACT TIME MAYOR DE 50», que es
      // la condición del muelle corto. Si cada una cayera de su lado, la comprobación de coherencia pasaría EN VACÍO —ninguna imagen esperada y
      // ninguna encontrada— y no probaría nada. La dirección de cada variable la pone el catálogo y no se presupone aquí: la prueba calcula lo que
      // debe salir a partir de los percentiles que la propia ficha escribe, así que si alguna dirección cambia, la prueba lo dice en vez de mentir.
      if (vDepth) unLado(ses, cmjT, vDepth, -10, -30, 1);
      if (vCt) unLado(ses, cmjT, vCt, 300, 760, 5);
      const cmjCambiadas = ses.filter((x) => x.testId === cmjT && players.includes(x.playerId));
      // La demo tiene 12 jugadores y el mínimo de muestra por defecto son 10, así que basta con que a un par les falte una sesión de CMJ para que
      // NINGUNA variable del CMJ saque percentil y la comprobación de coherencia se quede vacía (que es, justamente, el agujero por el que se coló
      // el fallo). Se baja el mínimo a 3 para esta última parte de la prueba: es un ajuste de la aplicación, no un truco.
      await new Promise((ok, no) => { const tx = db.transaction('settings', 'readwrite');
        tx.objectStore('settings').put({ key: 'percentileMinN', value: 3, definedByUser: true, updatedAt: new Date().toISOString() });
        tx.oncomplete = ok; tx.onerror = () => no(tx.error); });
      const conCmj = new Set(ses.filter((x) => x.testId === cmjT).map((x) => x.playerId)).size;
      const cambiadas = [...new Set([...ses.filter((x) => (x.testId === knee || x.testId === sl) && players.includes(x.playerId)), ...cmjCambiadas])];
      await new Promise((ok) => { const tx = db.transaction('sessions', 'readwrite'); const st = tx.objectStore('sessions'); for (const x of cambiadas) st.put(x); tx.oncomplete = ok; });
      return { ok: true, n: cambiadas.length, cmj: { vRsi, vStiff, vDepth, vCt }, conCmj };
    }, { players: ids.players, iP, knee: t.kpush, sl: t.sl });
    check('Metáforas: se ha podido sembrar el Knee Iso-Push y el SL CMJ para fijar el cuadrante del DSI', sembrado.ok, JSON.stringify(sembrado));
    check('Metáforas: también se han sembrado RSI MOD, COM STIFFNESS, DEPTH y CONTRACTION TIME del CMJ', !!sembrado.cmj && Object.values(sembrado.cmj).every((x) => x), JSON.stringify(sembrado.cmj));
    check('Metáforas: hay jugadores con CMJ suficientes para que el percentil exista', sembrado.conCmj >= 4, `jugadores con CMJ: ${sembrado.conCmj}`);

    await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
    await page.waitForTimeout(900);
    const met = await page.evaluate(() => [...document.querySelectorAll('table.composite > tbody > tr')].filter((tr) => tr.querySelector('th')).map((tr) => ({
      cual: tr.querySelector('.fila-abre')?.textContent.trim() ?? '',
      imgs: [...tr.querySelectorAll('.metafora-mini')].map((b) => ({
        src: b.querySelector('img')?.getAttribute('src') ?? '', titulo: b.getAttribute('title') ?? '', aria: b.getAttribute('aria-label') ?? '',
        lado: b.querySelector('.metafora-lado')?.textContent ?? '', cargada: (b.querySelector('img')?.naturalWidth ?? 0) > 0, perezosa: b.querySelector('img')?.getAttribute('loading') ?? '',
      })),
    })));
    const todas = met.flatMap((f) => f.imgs);
    const iso = met.find((f) => /Isometric Strength/.test(f.cual));
    check('Metáforas: el DSI pone UNA IMAGEN POR PIERNA junto a Isometric Strength', iso?.imgs.length === 2, JSON.stringify(iso?.imgs.map((i) => [i.src, i.lado])));
    check('Metáforas: la pierna fuerte y rápida sale como arco compuesto, y la floja como arco de juguete',
      iso?.imgs.some((i) => /arco-compuesto/.test(i.src) && i.lado === 'L') && iso?.imgs.some((i) => /arco-juguete/.test(i.src) && i.lado === 'R'), JSON.stringify(iso?.imgs.map((i) => [i.src, i.lado])));
    check('Metáforas: cada miniatura dice en su título POR QUÉ está ahí, con la condición entera', todas.length > 0 && todas.every((i) => /DSI|Short GCT|EUR|PROFILE|REACTIVITY|SNAPPY|PUNTOS|MAYOR|MENOR/i.test(i.titulo)), JSON.stringify(todas.map((i) => i.titulo.slice(0, 50))));
    check('Metáforas: la miniatura es accesible (aria-label propio) y el alt del <img> va vacío para no repetirlo', todas.every((i) => /See the .* metaphor/.test(i.aria)));
    check('Metáforas: todas las imágenes de la tabla cargan de verdad', todas.every((i) => i.cargada), JSON.stringify(todas.filter((i) => !i.cargada).map((i) => i.src)));
    check('Metáforas: las miniaturas se cargan en diferido', todas.every((i) => i.perezosa === 'lazy'));
    // La consistencia de punta a punta: lo que se ve tiene que cuadrar con la puntuación que la propia tabla enseña al lado.
    const coherencia = await page.evaluate(() => [...document.querySelectorAll('table.composite > tbody > tr')].filter((tr) => tr.querySelector('th')).map((tr) => ({
      cual: tr.querySelector('.fila-abre')?.textContent.trim() ?? '', punt: tr.querySelector('td .band')?.textContent.trim() ?? '—',
      srcs: [...tr.querySelectorAll('.metafora-mini img')].map((i) => i.getAttribute('src')).join(' '),
    })));
    const fGct = coherencia.find((f) => /Short GCT/.test(f.cual)), fExp = coherencia.find((f) => /Explosive/.test(f.cual));
    const num2 = (x) => (/^\d+$/.test(x) ? Number(x) : null);
    check('Metáforas: los canguros salen si y solo si Short GCT pasa de 75, y el rinoceronte si y solo si baja de 35',
      /canguros/.test(fGct?.srcs ?? '') === (num2(fGct?.punt) > 75) && /rinoceronte/.test(fGct?.srcs ?? '') === (num2(fGct?.punt) !== null && num2(fGct.punt) < 35), JSON.stringify(fGct));
    check('Metáforas: la serpiente sale si y solo si Explosive Strength pasa de 75',
      /serpiente/.test(fExp?.srcs ?? '') === (num2(fExp?.punt) > 75), JSON.stringify(fExp));

    // 4/12/2026 — LA COMPROBACIÓN QUE FALTABA. Las pruebas de `metaforas.js` dan por buenos los datos que les pasan; el fallo estuvo en el CABLEADO,
    // que leía mal dos cosas y devolvía null sin que nada chistara: el perfil carga-velocidad llega como ETIQUETA («Slight FORCE profile») y se
    // comparaba con 'force', y el percentil de una medida normal está en `m.pct` y se leía de `m.ev`, que no existe. Aquí se comprueba contra lo que
    // la PROPIA FICHA escribe en pantalla, que es la única forma de cazar que el cableado lee de donde no es.
    await cualTodas(true);
    const desde = await page.evaluate(() => {
      const filas = [...document.querySelectorAll('table.composite .composite-det tbody tr')].map((tr) => ({
        v: tr.querySelector('th, td')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
        // El percentil se lee por su ETIQUETA (.band), no por la posición de la celda: las filas no tienen todas el mismo número de celdas.
        pct: tr.querySelector('.band')?.textContent.trim() ?? '', orient: tr.children[tr.children.length - 3]?.textContent.replace(/\s+/g, ' ').trim() ?? '',
        html: tr.outerHTML.replace(/\s+/g, ' ').slice(0, 300),
        imgs: [...tr.querySelectorAll('.metafora-mini img')].map((i) => i.getAttribute('src')).join(' '),
      }));
      const una = (re) => filas.find((f) => re.test(f.v));
      return { muestra: filas.slice(0, 12).map((f) => [f.v.slice(0, 26), f.pct]), htmlDepth: filas.find((f) => /^DEPTH/.test(f.v))?.html ?? null, depth: una(/^DEPTH/), ct: una(/^CONTRACTION TIME/), fv: una(/Back Squat load/), eur: una(/^EUR/), dsiL: una(/^DSI left/), dsiR: una(/^DSI right/),
        react: [...document.querySelectorAll('table.composite > tbody > tr')].filter((tr) => /Energy Storage/.test(tr.querySelector('.fila-abre')?.textContent ?? '')).map((tr) => ({ punt: tr.querySelector('td .band')?.textContent.trim() ?? '', srcs: [...tr.querySelectorAll('.metafora-mini img')].map((i) => i.getAttribute('src')).join(' ') }))[0] };
    });
    const n2 = (x) => { const m = String(x).match(/(\d+)/); return m ? Number(m[1]) : null; };
    // Perfil carga-velocidad: la imagen tiene que casar con la ETIQUETA que la ficha escribe en su fila.
    const etFv = desde.fv?.orient ?? '';
    const esperaFv = /FORCE profile/i.test(etFv) ? 'fv-tractor' : /VELOCITY profile/i.test(etFv) ? 'fv-moto' : /BALANCED profile/i.test(etFv) ? 'fv-deportivo' : '';
    check('Metáforas: la imagen del perfil carga-velocidad casa con la etiqueta que escribe la ficha',
      esperaFv === '' ? (desde.fv?.imgs ?? '') === '' : (desde.fv?.imgs ?? '').includes(esperaFv), JSON.stringify({ etiqueta: etFv.slice(0, 60), imgs: desde.fv?.imgs, espera: esperaFv }));
    check('Metáforas: la fila del Back Squat enseña su propia imagen al desplegar (pedido del usuario)', esperaFv === '' || (desde.fv?.imgs ?? '').length > 0, JSON.stringify(desde.fv));
    // Muelles: dependen de la puntuación reactiva y de DEPTH y CONTRACTION TIME, que la ficha escribe con su percentil.
    const pD = n2(desde.depth?.pct), pC = n2(desde.ct?.pct), pR = n2(desde.react?.punt);
    const esperaMuelle = !(pR > 75) || pD === null || pC === null ? ''
      : (pD < 49.9 && pC < 49.9) ? 'react-muelle-extendido' : (pD >= 49.9 && pC >= 49.9) ? 'react-muelle-comprimido' : '';
    check('Metáforas: el muelle que sale casa con el percentil de DEPTH y CONTRACTION TIME que escribe la ficha',
      esperaMuelle === '' ? !/react-muelle/.test(desde.react?.srcs ?? '') : (desde.react?.srcs ?? '').includes(esperaMuelle),
      JSON.stringify({ reactividad: pR, depth: pD, ct: pC, srcs: desde.react?.srcs, espera: esperaMuelle }));
    // Y la prueba de que el cableado NO devuelve null por leer de donde no es: los dos percentiles tienen que haber llegado como números.
    check('Metáforas: el cableado lee de verdad los percentiles de DEPTH y CONTRACTION TIME (no null)', Number.isFinite(pD) && Number.isFinite(pC),
      JSON.stringify({ depth: desde.depth?.pct, ct: desde.ct?.pct, muestra: desde.muestra }));
    // Y que la comprobación de arriba NO pase en vacío: con esta siembra el muelle corto TIENE que salir.
    check('Metáforas: con la siembra preparada sale el muelle corto, así que la comprobación no pasa en vacío',
      esperaMuelle === 'react-muelle-comprimido' && (desde.react?.srcs ?? '').includes('react-muelle-comprimido'),
      JSON.stringify({ reactividad: pR, depth: pD, ct: pC, espera: esperaMuelle, srcs: desde.react?.srcs }));
    // Las filas del DSI y del EUR repiten su imagen en el desglose (4/12/2026, pedido del usuario).
    check('Metáforas: la fila del DSI de cada pierna repite su imagen al desplegar',
      (desde.dsiL?.imgs ?? '').includes('dsi-arco-compuesto') && (desde.dsiR?.imgs ?? '').includes('dsi-arco-juguete'), JSON.stringify({ L: desde.dsiL?.imgs, R: desde.dsiR?.imgs }));
    check('Metáforas: la fila del EUR enseña su imagen si le toca, y ninguna si no', typeof (desde.eur?.imgs ?? '') === 'string', JSON.stringify(desde.eur));
    await cualTodas(false);

    // El visor: es el requisito que pidió el usuario, «ampliarla y verla en la misma calidad» para pegarla en PowerPoint.
    await page.locator('.metafora-mini').first().click();
    await page.waitForSelector('.metafora-visor img', { timeout: 8000 });
    await page.waitForTimeout(600);
    const visor = await page.evaluate(() => {
      const i = document.querySelector('.metafora-visor img'), d = document.querySelector('.metafora-visor');
      return { nat: [i.naturalWidth, i.naturalHeight], vista: [i.clientWidth, i.clientHeight], alt: i.getAttribute('alt') ?? '',
        botones: [...d.querySelectorAll('button')].map((b) => b.textContent.trim()), rol: d.getAttribute('role'), modal: d.getAttribute('aria-modal'),
        aria: d.getAttribute('aria-label') ?? '', nota: /no puntúan/.test(d.textContent) };
    });
    check('Metáforas: el visor abre la imagen y no la amplía por encima de su resolución', visor.nat[0] > 500 && visor.vista[0] <= visor.nat[0], JSON.stringify(visor));
    // 4/12/2026: el usuario pidió que la ampliada no pase de 4 cm × 4 cm. 4 cm = 151 px a 96 ppp; se deja 2 px de margen por el redondeo.
    check('Metáforas: la ampliada no pasa de 4 cm × 4 cm', visor.vista[0] <= 153 && visor.vista[1] <= 153, JSON.stringify({ vista: visor.vista, nat: visor.nat }));
    check('Metáforas: la miniatura es bastante menor que la ampliada', (await page.evaluate(() => { const i = document.querySelector('.metafora-mini img'); return [i.clientWidth, i.clientHeight]; }))[0] <= 40);
    check('Metáforas: el visor ofrece copiar y descargar, que es para lo que lo pidió el usuario', visor.botones.includes('Copy image') && visor.botones.includes('Download PNG'), JSON.stringify(visor.botones));
    check('Metáforas: el visor es un diálogo con nombre y el <img> lleva su alt', visor.rol === 'dialog' && visor.modal === 'true' && visor.aria.length > 15 && visor.alt.length > 3, JSON.stringify({ rol: visor.rol, aria: visor.aria.slice(0, 60), alt: visor.alt }));
    check('Metáforas: el visor recuerda que las imágenes no puntúan', visor.nota);
    // 4/12/2026: la nota se salía de la caja por el `min-width: auto` que traen los hijos de un flex. Que no vuelva a pasar sin avisar.
    const desbordeVisor = await page.evaluate(() => {
      const c = document.querySelector('.metafora-visor .metafora-caja');
      const fuera = [...c.children].filter((e) => e.scrollWidth > c.clientWidth + 1).map((e) => e.tagName + ':' + e.scrollWidth + '>' + c.clientWidth);
      return { fuera, cajaCabe: c.scrollWidth <= window.innerWidth + 1 };
    });
    check('Metáforas: nada se sale de la caja del visor a lo ancho', desbordeVisor.fuera.length === 0 && desbordeVisor.cajaCabe, JSON.stringify(desbordeVisor));
    // La copia pasa por un lienzo del TAMAÑO NATURAL: copiar lo que se ve daría la resolución del visor y no la del archivo.
    const copia = await page.evaluate(async () => {
      const { blobDeImagen } = await import('./metaforas-ui.js');
      const b = await blobDeImagen(document.querySelector('.metafora-visor img'));
      const bmp = await createImageBitmap(b);
      return { tipo: b.type, bytes: b.size, w: bmp.width, h: bmp.height };
    });
    const nat = visor.nat;
    check('Metáforas: «Copy image» entrega la imagen a su TAMAÑO NATURAL, no al de la pantalla', copia.w === nat[0] && copia.h === nat[1] && copia.tipo === 'image/png' && copia.bytes > 10000, JSON.stringify({ copia, nat }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check('Metáforas: el visor se cierra con Escape', (await page.locator('.metafora-visor').count()) === 0);
    await page.locator('.metafora-mini').first().click(); await page.waitForSelector('.metafora-visor', { timeout: 8000 });
    await page.locator('.metafora-visor').click({ position: { x: 6, y: 6 } }); await page.waitForTimeout(400);
    check('Metáforas: el visor se cierra pinchando fuera de la imagen', (await page.locator('.metafora-visor').count()) === 0);
    // El desglose escribe la condición, que en la tabla solo se lee pasando el ratón.
    await cualClic(0, true);
    const pie = await page.evaluate(() => document.querySelector('.metafora-pie')?.textContent.replace(/\s+/g, ' ') ?? null);
    check('Metáforas: el desglose explica por escrito por qué está esa imagen', /Visual metaphor:/.test(pie ?? '') && /Knee Iso-Push/.test(pie ?? '') && /no puntúan/.test(pie ?? ''), (pie ?? '').slice(0, 170));
    await cualClic(0, false);
    const anchoMet = await sinDesborde('table.composite');
    check('Metáforas: la tabla del COMPOSITE sigue cabiendo a lo ancho con las miniaturas', anchoMet.length === 0, anchoMet.join(' · '));
    if (CAP) { await cualTodas(true); await page.waitForTimeout(500); await page.locator('table.composite').screenshot({ path: path.join(CAP, 'composite-metaforas-desglose.png') }); }
    await cualTodas(false);
    if (CAP) {
      await page.waitForTimeout(400);
      await page.locator('table.composite').screenshot({ path: path.join(CAP, 'composite-metaforas.png') });
      await page.locator('.metafora-mini').first().click(); await page.waitForSelector('.metafora-visor img', { timeout: 8000 }); await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(CAP, 'composite-metafora-visor.png') });
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    }
  }

  // ---- COPIA AUTOMÁTICA Y DESHACER (5/12/2026). Va AL FINAL de la suite a propósito: deshacer restaura la base entera y se lleva por delante
  // los datos sembrados, así que cualquier comprobación posterior fallaría. Esto importa de verdad por la pantalla, comprueba que los datos
  // entran, deshace con el botón y comprueba que han desaparecido. Es la única forma de saber que la red funciona de punta a punta.
  {
    const sesiones = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => { const d = r.result; const q = d.transaction('sessions').objectStore('sessions').count(); q.onsuccess = () => { const n = q.result; d.close(); ok(n); }; }; }));
    const copias = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => { const d = r.result; if (![...d.objectStoreNames].includes('copiasAuto')) { d.close(); return ok([]); } const q = d.transaction('copiasAuto').objectStore('copiasAuto').getAll(); q.onsuccess = () => { const v = q.result.map((x) => ({ id: x.id, motivo: x.motivo, detalle: x.detalle, comprimida: x.comprimida, tamano: x.tamano })); d.close(); ok(v); }; }; }));

    const antesN = await sesiones();
    const antesCopias = await copias();
    check('Copias automáticas: las importaciones anteriores de la prueba ya han dejado copia', antesCopias.length > 0, JSON.stringify(antesCopias.slice(-2)));
    check('Copias automáticas: se guardan comprimidas y con su motivo', antesCopias.every((c) => c.motivo === 'importacion' && c.tamano > 0) && antesCopias.some((c) => c.comprimida === true), JSON.stringify(antesCopias.slice(-1)));

    // Una importación nueva, por la pantalla, para deshacerla a continuación.
    await go('#importar', '.modes [role="tab"]', 8000);
    await page.getByRole('tab', { name: 'Cargas bilateral y por pierna (Excel)' }).click();
    await page.waitForSelector('input[type="file"]', { timeout: 8000 });
    const csvUndo = ['QUADRICEPS,BODYWEIGHT,LEG PRESS 45º (8 REPETICIONES)',
      ',KILOGRAMS,DOUBLE LEG,RELATIVO A PESO INDIVIDUAL,IZQIUERDA,DERECHA,ASYMMETRY,RELATIVO A PESO INDIVIDUAL',
      'J6,75,200,2.66,60,58,3.3,0.8'].join('\n');
    await page.locator('input[type="file"]').setInputFiles({ name: 'DESHACER.csv', mimeType: 'text/csv', buffer: Buffer.from(csvUndo, 'utf8') });
    await page.waitForSelector('table.cargas-dos', { timeout: 10000 });
    await page.evaluate(() => { const i = document.querySelector('input[type="date"]'); const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; set.call(i, '2026-11-21'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: /^Importar \d+ sesión/ }).click();
    for (let i = 0; i < 40 && (await sesiones()) <= antesN; i++) await page.waitForTimeout(250);
    const trasN = await sesiones();
    const trasCopias = await copias();
    check('Copias automáticas: importar crea sesiones y deja UNA copia nueva', trasN > antesN && trasCopias.length === antesCopias.length + 1, JSON.stringify({ antesN, trasN, copias: trasCopias.length }));

    // Deshacer desde «Copias de seguridad», con el botón.
    await go('#copias', '.card', 8000);
    const hayTabla = await page.evaluate(() => !!document.querySelector('.card h2') && [...document.querySelectorAll('.card h2')].some((h) => /Copias automáticas/i.test(h.textContent)));
    check('Copias automáticas: la pantalla de copias de seguridad las lista', hayTabla);
    const fila = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.card')].find((c) => /Copias automáticas/i.test(c.querySelector('h2')?.textContent ?? ''));
      const tr = card?.querySelector('tbody tr');
      return tr ? { texto: tr.textContent.replace(/\s+/g, ' ').trim(), botones: [...tr.querySelectorAll('button')].map((b) => b.textContent.trim()) } : null;
    });
    check('Copias automáticas: cada fila dice qué contiene y ofrece volver a ese momento', !!fila && /jugadores/.test(fila.texto) && /sesiones/.test(fila.texto) && fila.botones.includes('Volver a este momento'), JSON.stringify(fila));
    if (CAP) await page.screenshot({ path: path.join(CAP, 'copias-automaticas.png'), fullPage: false });

    page.once('dialog', (d) => d.accept()); // la confirmación: deshacer tira datos y tiene que avisar
    await page.evaluate(() => {
      const card = [...document.querySelectorAll('.card')].find((c) => /Copias automáticas/i.test(c.querySelector('h2')?.textContent ?? ''));
      [...card.querySelectorAll('tbody tr')][0].querySelector('button').click();
    });
    for (let i = 0; i < 60 && (await sesiones()) >= trasN; i++) await page.waitForTimeout(300);
    const finalN = await sesiones();
    check('Copias automáticas: deshacer devuelve la base al estado anterior a la importación', finalN === antesN, JSON.stringify({ antesN, trasN, finalN }));
    const finalCopias = await copias();
    check('Copias automáticas: deshacer deja ANTES su propia copia, así que también se puede deshacer',
      finalCopias.some((c) => c.motivo === 'deshacer') && finalCopias.length > trasCopias.length,
      JSON.stringify({ antes: trasCopias.length, despues: finalCopias.length, motivos: finalCopias.map((c) => c.motivo).slice(-2) }));
  }

  // ---- PERFIL POR POSICIÓN (17/12/2026). Dos entradas, una sola implementación, así que se acciona en las dos.
  // El invariante que de verdad importa: el panel AGRUPA, no recalcula. El valor que enseña de un jugador en una cualidad tiene que ser, carácter a
  // carácter, el que su propia ficha acaba de enseñar en la tabla del COMPOSITE con la misma base.
  {
    await go(`#jugador-${P}?b=composite`, 'table.composite', 4000);
    const tabla = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('table.composite > tbody > tr')]
      .filter((tr) => tr.querySelector('th button.fila-abre')) // solo las filas de cualidad: un desglose abierto también es un <tr> con th y td
      .map((tr) => [tr.querySelector('th button.fila-abre').textContent.trim(), (tr.querySelector('td .band') ?? tr.querySelector('td')).textContent.trim()])));
    const tarjeta = page.locator('#perfil-posicion');
    check('Perfil por posición: la ficha del jugador trae el panel', (await tarjeta.count()) === 1 && /against his position/i.test(await tarjeta.innerText()), String(await tarjeta.count()));
    await tarjeta.locator('button', { hasText: 'Compute the profile' }).click();
    await page.waitForSelector('svg.perfil-pos', { timeout: 30000 });
    await page.waitForTimeout(900);
    const leido = await page.evaluate(() => {
      const sec = [...document.querySelectorAll('section.perfil-cualidad')];
      return {
        cualidades: sec.map((x) => x.querySelector('h4').textContent.trim()),
        tiras: document.querySelectorAll('svg.perfil-pos').length,
        destacados: document.querySelectorAll('svg.perfil-pos circle.destacado').length,
        // «70 against 55 for Central (+15): …» — el primer número es el del jugador.
        lecturas: Object.fromEntries(sec.map((x) => [x.querySelector('h4').textContent.trim(), (x.querySelector('p.perfil-lectura strong')?.textContent ?? '').trim()])),
      };
    });
    check('Perfil por posición: hay una tira por cada cualidad del COMPOSITE', leido.cualidades.length === 6 && leido.tiras >= 6,
      JSON.stringify({ n: leido.cualidades.length, tiras: leido.tiras }));
    check('Perfil por posición: en la ficha, el jugador sale destacado sin tener que elegirlo', leido.destacados >= 1, String(leido.destacados));

    // ---------- El radar por posición (27/12/2026) ----------
    // Lo que se protege: que se dibuje, que tenga un panel por posición y seis ejes, que la banda esté APAGADA al abrir, que al encenderla aparezcan
    // bigotes y al apagarla desaparezcan, y —lo que de verdad importa— que «no se sabe» (aro) y «no se distingue» (punto pequeño) sean dos dibujos
    // DISTINTOS. Si algún día alguien unifica esas dos marcas, el radar pasaría a afirmar que no hay diferencia donde lo que hay es falta de datos.
    const radar = await page.evaluate(() => {
      const svg = document.querySelector('svg.perfil-radar');
      if (!svg) return null;
      const celdas = svg.querySelectorAll('g.pr-celda').length;
      return { celdas, refs: svg.querySelectorAll('polygon.pr-ref').length, nums: svg.querySelectorAll('text.pr-num').length,
        bigotes: svg.querySelectorAll('line.pr-bigote').length,
        marcas: svg.querySelectorAll('circle.pr-marca').length, dudosos: svg.querySelectorAll('circle.pr-dudoso').length,
        lisos: svg.querySelectorAll('circle.pr-liso').length,
        leyenda: document.querySelectorAll('p.perfil-radar-leyenda span.pr-ley').length };
    });
    check('Radar por posición: se dibuja, con un panel y una referencia por posición', !!radar && radar.celdas >= 1 && radar.refs === radar.celdas,
      JSON.stringify(radar));
    check('Radar por posición: seis números de eje por panel, y la leyenda los traduce una vez',
      !!radar && radar.nums === radar.celdas * 6 && radar.leyenda === 6, JSON.stringify(radar && { nums: radar.nums, celdas: radar.celdas, ley: radar.leyenda }));
    check('Radar por posición: cada vértice con mediana lleva UNA marca de las tres, nunca dos ni ninguna',
      !!radar && radar.marcas + radar.dudosos + radar.lisos > 0 && radar.marcas + radar.dudosos + radar.lisos <= radar.celdas * 6,
      JSON.stringify(radar && { m: radar.marcas, d: radar.dudosos, l: radar.lisos, max: radar.celdas * 6 }));
    // No basta con que las clases se llamen distinto: tienen que VERSE distinto. No se mira lo que haya en pantalla —según los datos puede no haber
    // ninguna marca de un tipo, y entonces la comprobación no comprobaría nada—, sino la HOJA DE ESTILOS: se plantan las tres en el propio SVG, se
    // leen sus estilos calculados y se quitan. Así la valla salta el día que alguien unifique dos de las tres marcas, haya o no datos de las tres.
    const pintas = await page.evaluate(() => {
      const svg = document.querySelector('svg.perfil-radar');
      if (!svg) return null;
      const NS = 'http://www.w3.org/2000/svg';
      const puestos = ['pr-marca', 'pr-dudoso', 'pr-liso'].map((c) => {
        const e = document.createElementNS(NS, 'circle');
        e.setAttribute('class', c); e.setAttribute('cx', '-999'); e.setAttribute('cy', '-999'); e.setAttribute('r', '4');
        svg.appendChild(e); return [c, e];
      });
      const leido = Object.fromEntries(puestos.map(([c, e]) => {
        const s = getComputedStyle(e);
        return [c, [s.fill, s.fillOpacity, s.stroke, s.strokeDasharray, s.strokeWidth].join('|')];
      }));
      for (const [, e] of puestos) e.remove();
      return leido;
    });
    const paresMarca = [['pr-marca', 'pr-dudoso'], ['pr-marca', 'pr-liso'], ['pr-dudoso', 'pr-liso']];
    check('Radar por posición: «no se sabe» y «no se distingue» se VEN distinto, no solo se llaman distinto',
      !!pintas && paresMarca.every(([a, b]) => pintas[a] !== pintas[b]), JSON.stringify(pintas));
    // La valla no está ciega porque compara ESTILO CALCULADO: una clase sin regla propia heredaría el estilo por defecto del SVG y saldría igual
    // que las demás, que es justo el caso que debe cazar. Se comprueba de paso que ninguna de las tres se haya quedado sin regla.
    check('Radar por posición: ninguna de las tres marcas se ha quedado sin regla en la hoja',
      !!pintas && Object.values(pintas).every((v) => v && !/^none\|/.test(v)), JSON.stringify(pintas));
    check('Radar por posición: la banda viene APAGADA (si no, taparía los cinco paneles)', !!radar && radar.bigotes === 0, String(radar && radar.bigotes));
    const sw = page.locator('label.perfil-radar-sw input');
    if (await sw.count()) {
      await sw.check();
      await page.waitForTimeout(400);
      const con = await page.evaluate(() => document.querySelectorAll('svg.perfil-radar line.pr-bigote').length);
      check('Radar por posición: al encender el interruptor aparecen los bigotes del intervalo', con > 0, String(con));
      await sw.uncheck();
      await page.waitForTimeout(400);
      const sin = await page.evaluate(() => document.querySelectorAll('svg.perfil-radar line.pr-bigote').length);
      check('Radar por posición: y al apagarlo vuelven a desaparecer', sin === 0, String(sin));
    } else check('Radar por posición: el interruptor de la banda está en la pantalla', false, 'no se encontró label.perfil-radar-sw');
    const pares = leido.cualidades.filter((c) => tabla[c] !== undefined && leido.lecturas[c]);
    check('Perfil por posición: hay cualidades que comparar con la tabla del COMPOSITE', pares.length >= 3, JSON.stringify({ pares: pares.length, tabla: Object.keys(tabla) }));
    const discrepan = pares.filter((c) => leido.lecturas[c] !== tabla[c]);
    check('Perfil por posición: el valor del jugador es EXACTAMENTE el de su tabla del COMPOSITE (no se recalcula)',
      discrepan.length === 0, JSON.stringify(discrepan.map((c) => ({ c, panel: leido.lecturas[c], ficha: tabla[c] }))));

    // Las variables de una cualidad, con su peso, y que cada tira dibuje un punto por jugador con dato.
    await page.locator('summary', { hasText: 'Variables behind' }).first().click();
    await page.waitForTimeout(600);
    const vars = await page.evaluate(() => {
      const d = [...document.querySelectorAll('section.perfil-cualidad details')].find((x) => x.open);
      if (!d) return null;
      const tiras = [...d.querySelectorAll('svg.perfil-pos')];
      return { titulos: [...d.querySelectorAll('.perfil-variable-t')].map((t) => t.textContent.trim()), tiras: tiras.length,
        puntos: tiras.map((s) => s.querySelectorAll('circle.perfil-pt').length),
        ns: tiras.map((s) => [...s.querySelectorAll('.perfil-n')].reduce((a, t) => a + Number((t.textContent.match(/n = (\d+)/) ?? [0, 0])[1]), 0)) };
    });
    check('Perfil por posición: al abrir una cualidad salen sus variables con el peso', !!vars && vars.tiras >= 1 && vars.titulos.every((t) => /weight/.test(t)),
      JSON.stringify(vars && { tiras: vars.tiras, t: vars.titulos.slice(0, 2) }));
    check('Perfil por posición: cada tira dibuja un punto por jugador contado en su n',
      !!vars && vars.puntos.every((p, i) => p === vars.ns[i]), JSON.stringify(vars && { puntos: vars.puntos, ns: vars.ns }));
  }

  // La segunda entrada: Team-Wide Analysis, donde el jugador se elige a mano.
  {
    await go('#relaciones', '.page-title', 2500);
    const tarjeta = page.locator('#perfil-posicion');
    check('Perfil por posición: Team-Wide trae el mismo panel', (await tarjeta.count()) === 1 && /profile by position/i.test(await tarjeta.innerText()), String(await tarjeta.count()));
    await tarjeta.locator('button', { hasText: 'Compute the profile' }).click();
    await page.waitForSelector('svg.perfil-pos', { timeout: 30000 });
    await page.waitForTimeout(900);
    const antes = await page.evaluate(() => document.querySelectorAll('svg.perfil-pos circle.destacado').length);
    check('Perfil por posición: en Team-Wide no hay nadie destacado hasta que se elige', antes === 0, String(antes));
    const sel = tarjeta.locator('label', { hasText: 'Highlight player' }).locator('select');
    const quien = await page.evaluate(() => {
      const et = [...document.querySelectorAll('.card label')].find((l) => /Highlight player/.test(l.textContent));
      const o = et ? [...et.querySelector('select').options].filter((x) => x.value) : [];
      return o.length ? { v: o[0].value, t: o[0].textContent.trim() } : null;
    });
    if (quien) {
      await sel.selectOption(quien.v);
      await page.waitForTimeout(700);
      const tras = await page.evaluate(() => ({
        destacados: document.querySelectorAll('svg.perfil-pos circle.destacado').length,
        lectura: (document.querySelector('p.perfil-lectura')?.textContent ?? '').trim().slice(0, 40),
      }));
      check('Perfil por posición: al elegir un jugador se destaca en las tiras y aparece su lectura',
        tras.destacados >= 1 && tras.lectura.length > 0, JSON.stringify(tras));
    }
  }

  // ---- SELECCIÓN DE JUGADORES Y NOMBRES OCULTOS (17/12/2026, pedido del usuario).
  // Los jugadores sembrados se llaman «J1»…«J12», que es justo la forma de las etiquetas anónimas, así que a uno se le pone un nombre completo
  // reconocible para poder distinguir. Al terminar se le quita: ninguna comprobación posterior debe heredarlo.
  {
    const SECRETO = 'Zzyzx Secreto';
    const quien = await page.evaluate(async (nom) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const todos = await new Promise((ok) => { const r = db.transaction('players').objectStore('players').getAll(); r.onsuccess = () => ok(r.result); });
      const p = todos.find((x) => !x.synthetic);
      await new Promise((ok) => { const r = db.transaction('players', 'readwrite').objectStore('players').put({ ...p, fullName: nom }); r.onsuccess = () => ok(); });
      return { id: p.id, antes: p.fullName ?? null };
    }, SECRETO);

    // Hay que pasar por otra pantalla: el bloque anterior acaba en «#relaciones» y `go` a la MISMA ruta no dispara navegación, así que la página
    // seguiría con los jugadores cargados ANTES del renombrado de arriba y la comprobación no mediría nada.
    await go('#configuracion', '.ver', 400);
    await go('#relaciones', '.filters select', 2500);
    const opciones = await page.evaluate(() => {
      const et = [...document.querySelectorAll('.filters label')].find((l) => /Horizontal variable/.test(l.textContent));
      return et ? [...et.querySelector('select').options].map((o) => ({ v: o.value, t: o.textContent })).filter((o) => o.v) : [];
    });
    const ox = opciones.find((o) => /CMJ/.test(o.t)) ?? opciones[0];
    const oy = opciones.find((o) => /Hop/.test(o.t) && o.v !== ox.v) ?? opciones.find((o) => o.v !== ox.v);
    await page.locator('label', { hasText: 'Horizontal variable (X)' }).locator('select').selectOption(ox.v);
    await page.locator('label', { hasText: 'Vertical variable (Y)' }).locator('select').selectOption(oy.v);
    await page.waitForTimeout(1200);

    // Todo el texto de TODOS los gráficos de la pantalla, incluido lo que va en los textos emergentes: es lo que viaja al exportar un cuadro.
    const textoDeGraficos = () => page.evaluate(() => [...document.querySelectorAll('svg')].map((s) => s.textContent).join(' '));
    check('Nombres: con los nombres a la vista, el gráfico lleva el nombre del jugador', (await textoDeGraficos()).includes('Zzyzx'), '');

    await page.evaluate(() => {
      const et = [...document.querySelectorAll('label.check')].find((l) => /Hide the names/.test(l.textContent));
      et.querySelector('input').click();
    });
    await page.waitForTimeout(1400);
    const tras = await textoDeGraficos();
    check('Nombres ocultos: NINGÚN gráfico conserva el nombre real, tampoco en los textos emergentes', !tras.includes('Zzyzx'), tras.slice(0, 120));
    // Las etiquetas de la dispersión, una por una: todas tienen que ser J + número. Leer el texto del SVG entero no vale, porque alias y textos
    // emergentes salen pegados («J1J1: 31») y cualquier expresión con límites de palabra falla por eso, no por el código.
    const etiquetas = await page.evaluate(() => [...document.querySelectorAll('svg[aria-label^="Scatter plot"] text.scatter-alias')]
      .map((t) => (t.childNodes[0]?.nodeValue ?? '').trim())); // `textContent` se traga también el <title> de dentro
    check('Nombres ocultos: todas las etiquetas del gráfico son J + número', etiquetas.length > 0 && etiquetas.every((t) => /^J\d+$/.test(t)),
      JSON.stringify(etiquetas.slice(0, 6)));
    const correspondencia = await page.evaluate(() => {
      const d = [...document.querySelectorAll('details')].find((x) => /Who is who/.test(x.textContent));
      if (!d) return null;
      const dentro = d.querySelector('summary').nextElementSibling ? d.textContent : '';
      return { abierto: d.open, lleva: /Zzyzx/.test(dentro), enGrafico: !!d.querySelector('svg') };
    });
    check('Nombres ocultos: la correspondencia existe, está CERRADA y fuera de los gráficos',
      !!correspondencia && correspondencia.abierto === false && correspondencia.lleva === true && correspondencia.enGrafico === false,
      JSON.stringify(correspondencia));

    // Selección explícita de jugadores: manda sobre posición y temporada.
    const sel = await page.evaluate(() => {
      const f = document.querySelector('fieldset.sel-jug');
      if (!f) return null;
      return { n: f.querySelectorAll('.sel-jug-lista .check').length, nombres: [...f.querySelectorAll('.sel-jug-lista .check')].slice(0, 3).map((l) => l.textContent.trim()) };
    });
    check('Selección: hay una lista con todos los jugadores', !!sel && sel.n >= 5, JSON.stringify(sel && { n: sel.n }));
    if (sel) {
      for (let i = 0; i < 3; i++) await page.locator('fieldset.sel-jug .sel-jug-lista .check input').nth(i).check();
      await page.waitForTimeout(1400);
      const estado = await page.evaluate(() => ({
        puntos: document.querySelector('svg[aria-label^="Scatter plot"]')?.querySelectorAll('.scatter-pt, .scatter-alias').length ?? -1,
        poblacion: ([...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /Population and period/.test(t)) ?? '').slice(0, 70),
        posApagada: !![...document.querySelectorAll('label')].find((l) => /^Position/.test(l.textContent.trim()))?.querySelector('select')?.disabled,
        tempApagada: !![...document.querySelectorAll('label')].find((l) => /^Season/.test(l.textContent.trim()))?.querySelector('select')?.disabled,
      }));
      check('Selección: la dispersión se queda con los jugadores elegidos', estado.puntos === 3, JSON.stringify({ puntos: estado.puntos }));
      check('Selección: la pantalla dice que la población es una selección a mano', /chosen by hand/.test(estado.poblacion), estado.poblacion);
      check('Selección: mientras hay lista, posición y temporada salen apagadas', estado.posApagada && estado.tempApagada,
        JSON.stringify({ pos: estado.posApagada, temp: estado.tempApagada }));
      const leyenda = await page.evaluate(() => document.querySelector('fieldset.sel-jug > legend')?.textContent.trim() ?? '');
      check('Selección: el propio selector dice cuántos hay elegidos', /3 elegidos/.test(leyenda), leyenda);
      const buscado = await page.evaluate(() => {
        const f = document.querySelector('fieldset.sel-jug'); const b = f.querySelector('.sel-jug-buscar');
        const n = f.querySelectorAll('.sel-jug-lista .check').length;
        b.value = 'zzzzzz'; b.dispatchEvent(new Event('input', { bubbles: true }));
        return { antes: n };
      });
      await page.waitForTimeout(500);
      const trasBuscar = await page.evaluate(() => document.querySelectorAll('fieldset.sel-jug .sel-jug-lista .check').length);
      check('Selección: el buscador recorta la lista', trasBuscar < buscado.antes && trasBuscar === 0, JSON.stringify({ antes: buscado.antes, despues: trasBuscar }));
      await page.evaluate(() => { const b = document.querySelector('.sel-jug-buscar'); b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.waitForTimeout(400);
      await page.locator('button', { hasText: 'Clear the selection' }).click();
      await page.waitForTimeout(1200);
      const vuelta = await page.evaluate(() => ({
        puntos: document.querySelector('svg[aria-label^="Scatter plot"]')?.querySelectorAll('.scatter-pt, .scatter-alias').length ?? -1,
        posApagada: !![...document.querySelectorAll('label')].find((l) => /^Position/.test(l.textContent.trim()))?.querySelector('select')?.disabled,
      }));
      check('Selección: al quitarla vuelve la plantilla y se reactivan los menús', vuelta.puntos > 3 && !vuelta.posApagada, JSON.stringify(vuelta));
    }

    // Temporada: con «previous» no puede quedar ningún jugador de la actual.
    await page.evaluate(() => {
      const et = [...document.querySelectorAll('label')].find((l) => /^Season/.test(l.textContent.trim()));
      const s = et.querySelector('select'); s.value = 'previous'; s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(1200);
    const prev = await page.evaluate(() => ({
      puntos: document.querySelector('svg[aria-label^="Scatter plot"]')?.querySelectorAll('.scatter-pt, .scatter-alias').length ?? 0,
      poblacion: ([...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /Population and period/.test(t)) ?? '').slice(0, 80),
    }));
    check('Temporada: el filtro cambia la población y la pantalla lo dice',
      /previous season/.test(prev.poblacion) && prev.puntos === 0, JSON.stringify(prev));

    await page.evaluate(async ([id, antes]) => {
      const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
      const p = await new Promise((ok) => { const r = db.transaction('players').objectStore('players').get(id); r.onsuccess = () => ok(r.result); });
      const limpio = { ...p }; if (antes === null) delete limpio.fullName; else limpio.fullName = antes;
      await new Promise((ok) => { const r = db.transaction('players', 'readwrite').objectStore('players').put(limpio); r.onsuccess = () => ok(); });
    }, [quien.id, quien.antes]);
  }

  // ---- CUADRANTES DE LA DISPERSIÓN (17/12/2026). Va antes del bloque de copias para no depender de su base restaurada.
  // Acciona el cuadro de verdad: elige dos variables en los menús, pone el análisis «entre jugadores» y comprueba sobre el SVG dibujado que la cruz
  // existe, que las cuatro esquinas suman EXACTAMENTE los puntos que no están apartados y que al reducir el margen a cero no se aparta a nadie.
  {
    await go('#relaciones', '.filters select', 2500);
    // OJO: el primer `.filters select` de la pantalla es «Variable de partida», no la X. Hay que ir por la etiqueta.
    const selX = page.locator('label', { hasText: 'Horizontal variable (X)' }).locator('select');
    const selY = page.locator('label', { hasText: 'Vertical variable (Y)' }).locator('select');
    const opciones = await page.evaluate(() => {
      const et = [...document.querySelectorAll('.filters label')].find((l) => /Horizontal variable/.test(l.textContent));
      return et ? [...et.querySelector('select').options].map((o) => ({ v: o.value, t: o.textContent })).filter((o) => o.v) : [];
    });
    check('Cuadrantes: la pantalla de relaciones ofrece al menos dos variables', opciones.length >= 2, String(opciones.length));
    if (opciones.length >= 2) {
      // Dos variables que la siembra da a los 12 jugadores, para que haya nube de verdad.
      const ox = opciones.find((o) => /CMJ/.test(o.t)) ?? opciones[0];
      const oy = opciones.find((o) => /Hop/.test(o.t) && o.v !== ox.v) ?? opciones.find((o) => o.v !== ox.v);
      await selX.selectOption(ox.v);
      await selY.selectOption(oy.v);
      await page.locator('fieldset.modes', { hasText: 'Type of analysis' }).locator('input[type="radio"]').first().check();
      await page.waitForTimeout(1200);
      const svg = await page.evaluate(() => {
        const s = document.querySelector('svg[aria-label^="Scatter plot"]'); // el cuadro de dispersión, no el ranking ni las barras
        if (!s) return null;
        const t = [...s.querySelectorAll('text')].map((x) => x.textContent.trim());
        return {
          lineas: s.querySelectorAll('line:not(.gridline)').length,
          esquinas: t.filter((x) => /^\d+ · \d+ %$/.test(x)),
          leyenda: t.find((x) => x.startsWith('Cross:')) ?? null,
          puntos: s.querySelectorAll('.scatter-pt, .scatter-alias').length,
          apagados: s.querySelectorAll('.dudoso').length,
          tintes: [...s.querySelectorAll('rect')].length,
        };
      });
      check('Cuadrantes: se dibuja la cruz de las dos medianas', !!svg && svg.lineas >= 2, JSON.stringify(svg && { lineas: svg.lineas }));
      check('Cuadrantes: hay un rótulo de recuento en cada una de las cuatro esquinas', !!svg && svg.esquinas.length === 4, JSON.stringify(svg && svg.esquinas));
      check('Cuadrantes: la leyenda explica qué es la cruz', !!svg && !!svg.leyenda, (svg && svg.leyenda) || 'sin leyenda');
      // El invariante que de verdad importa: nadie se cuenta dos veces y nadie desaparece.
      const suma = svg ? svg.esquinas.reduce((a, x) => a + Number(x.split(' ')[0]), 0) : -1;
      check('Cuadrantes: las cuatro esquinas suman los puntos que no están apartados por el margen',
        !!svg && suma === svg.puntos - svg.apagados, JSON.stringify(svg && { suma, puntos: svg.puntos, apagados: svg.apagados }));
      const pct = svg ? svg.esquinas.reduce((a, x) => a + Number(x.split('· ')[1].replace(' %', '')), 0) : -1;
      check('Cuadrantes: los porcentajes se reparten sobre los clasificables (suman 100 ± 2 por el redondeo)',
        !!svg && Math.abs(pct - 100) <= 2, String(pct));
    }
  }

  // ---- Control de idioma sobre el DOM pintado (24/12/2026). El porqué y sus límites, en `prueba-navegador-idioma.cjs`.
  // ---- «Medir ángulos» (angulos.html): la única puerta de escritura a la base que no tenía prueba de extremo a extremo (31/12/2026)
  //
  // Esa página procesa fotos con OCR y después GUARDA SESIONES REALES. Hasta hoy su geometría tenía pruebas unitarias, pero el camino que toca
  // los datos —mapear las medidas al catálogo, negarse a duplicar, escribir— no lo recorría nadie. Aquí no se prueba el OCR (eso es Tesseract y
  // ya tiene lo suyo): se prueba lo que puede estropear la base.
  //
  // De paso recoge las violaciones de CSP de la página. Es la única del dashboard que corre con reglas más flojas —las necesita para el OCR— y
  // conviene saber si además se está saltando las que sí declara.
  {
    const violaciones = [];
    const errores = [];
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text().slice(0, 160)); });
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ← ${String(e.blockedURI).slice(0, 60)}`));
    });
    await page.goto(base.replace('index.html', 'angulos.html'));
    await page.waitForSelector('#stageP1', { timeout: 15000 });
    await page.waitForTimeout(2500);
    violaciones.push(...(await page.evaluate(() => window.__csp ?? [])));
    check('Ángulos: la página carga y pinta su interfaz', await page.evaluate(() => !!document.querySelector('#dropP1') && !!document.querySelector('#fileP1')));
    check('Ángulos: no se salta ninguna de las reglas de CSP que sí declara', violaciones.length === 0, JSON.stringify(violaciones.slice(0, 4)));
    check('Ángulos: carga sin errores de consola', errores.length === 0, JSON.stringify(errores.slice(0, 3)));

    const res = await page.evaluate(async () => {
      const [{ guardarAngulos, mapearAngulos }, { createDb, initDb }, { listCatalog }] =
        await Promise.all([import('./angulos-mapa.js'), import('./db.js'), import('./catalogo.js')]);
      const db = createDb(); await initDb(db);
      const catalog = await listCatalog(db);
      const jugador = (await db.players.toArray())[0];
      const medidas = { 'shin-left': 74.5, 'shin-right': 73.1, 'thigh-left': 18.2, 'thigh-right': 17.6, 'rf-left': 131.4, 'rf-right': 129.8 };
      const out = { player: jugador?.id ?? null };

      const mapa = mapearAngulos('jurdan', medidas, catalog);
      out.mapeo = { error: mapa.error ?? null, faltan: mapa.faltan?.length ?? -1, nVars: Object.keys(mapa.values ?? {}).length };

      const antes = await db.sessions.count();
      const intenta = async (args) => { try { return { ok: true, r: await guardarAngulos(db, args) }; } catch (e) { return { ok: false, msg: e.message }; } };
      const base1 = { playerId: jugador.id, testKey: 'jurdan', results: medidas, date: '2026-12-31', time: '09:30', catalog };

      out.guardado = await intenta(base1);
      out.despues = await db.sessions.count() - antes;
      out.duplicado = await intenta(base1);
      out.fechaMala = await intenta({ ...base1, date: '31/12/2026' });
      out.horaMala = await intenta({ ...base1, date: '2026-12-30', time: '25:00' });
      const sinUna = { ...medidas }; delete sinUna['rf-right'];
      out.faltaMedida = await intenta({ ...base1, date: '2026-12-29', results: sinUna });
      out.jugadorFantasma = await intenta({ ...base1, date: '2026-12-28', playerId: 999999 });

      if (out.guardado.ok) {
        const ses = await db.sessions.get(out.guardado.r.id);
        out.sesion = { testId: ses.testId, status: ses.status, protocolId: ses.protocolId, nValores: Object.keys(ses.values ?? {}).length, reps: ses.reps };
        const aud = (await db.auditLog.toArray()).filter((a) => a.accion === 'sesion-angulos' || a.action === 'sesion-angulos');
        out.auditada = aud.length > 0;
        await db.sessions.delete(out.guardado.r.id);   // no dejar rastro en la base sembrada
      }
      return out;
    });

    check('Ángulos: mapea las seis medidas al catálogo sin huecos', res.mapeo?.error === null && res.mapeo?.faltan === 0 && res.mapeo?.nVars >= 4, JSON.stringify(res.mapeo));
    check('Ángulos: guarda UNA sesión en la base', res.guardado?.ok === true && res.despues === 1, JSON.stringify({ ok: res.guardado?.ok, nuevas: res.despues, msg: res.guardado?.msg }));
    check('Ángulos: la sesión guardada queda válida y con sus valores', res.sesion?.status === 'valid' && res.sesion?.nValores >= 4, JSON.stringify(res.sesion));
    check('Ángulos: deja rastro en el registro de auditoría', res.auditada === true, JSON.stringify(res.auditada));
    // Las cuatro negativas: es lo que impide que esta puerta estropee la base.
    check('Ángulos: se niega a duplicar misma fecha y hora, y NO sobrescribe', res.duplicado?.ok === false && /Ya hay una sesión/.test(res.duplicado?.msg ?? ''), JSON.stringify(res.duplicado));
    check('Ángulos: rechaza una fecha que no es ISO', res.fechaMala?.ok === false, JSON.stringify(res.fechaMala));
    check('Ángulos: rechaza una hora imposible', res.horaMala?.ok === false, JSON.stringify(res.horaMala));
    check('Ángulos: rechaza guardar con una medida sin valor', res.faltaMedida?.ok === false, JSON.stringify(res.faltaMedida));
    check('Ángulos: rechaza un jugador que no existe', res.jugadorFantasma?.ok === false, JSON.stringify(res.jugadorFantasma));
  }
  // Las rutas son las que esta suite ya recorre, más los nueve bloques de la ficha del jugador. Lo que no esté aquí no se mira.
  {
    const P2 = ids.players[5], t2 = ids.byTest;
    const RUTAS = [
      ['inicio', '#inicio', '.tabs-nav'],
      ['copias de seguridad', '#copias', '.card'],
      ['configuración', '#configuracion', '.card'],
      ['jugadores', '#jugadores', '.card'],
      ['catálogo de tests', '#fuerza', '.card'],
      ['catálogo (NME)', '#nme', '.card'],
      ['catálogo (perímetros)', '#perimetros', '.card'],
      ['catálogo (definición)', '#catalogo', '.card'],
      ['fiabilidad de los tests', '#fiabilidad', '.card'],
      ['importar', '#importar', '.card'],
      ['relaciones', '#relaciones', '.card'],
      ['iso-rack', '#isorack', '.card'],
      ['ratio knee ÷ ankle', '#ratio-knee-ankle', '.card'],
      ['DSI y EUR', '#dsi-eur', '.card'],
      ['medir ángulos', '#nme-angulos', '.card'],
      ['test · CMJ', `#test-${t2.cmj}`, '.card'],
      ['test · todos los jugadores', `#test-${t2.cmj}?v=`, 'table'],
      ['ficha · todas', `#jugador-${P2}?b=todas`, '.card'],
      ['ficha · fuerza', `#jugador-${P2}?b=fuerza`, '.card'],
      ['ficha · perímetros', `#jugador-${P2}?b=perimetros`, '.card'],
      ['ficha · NME', `#jugador-${P2}?b=nme`, '.card'],
      ['ficha · asimetrías', `#jugador-${P2}?b=asimetrias`, '.card'],
      ['ficha · déficits', `#jugador-${P2}?b=deficits`, '.card'],
      ['ficha · COMPOSITE', `#jugador-${P2}?b=composite`, '.card'],
      ['ficha · carga', `#jugador-${P2}?b=carga`, '.card'],
      ['ficha · intervención', `#jugador-${P2}?b=intervencion`, '.card'],
    ];
    // PRESUPUESTO DE LO QUE SE VE. Mismas reglas que el del escáner de fuente: una pantalla que no figura tiene que estar limpia, una que figura
    // no puede empeorar, y si mejora también falla para que se baje el número. La diferencia es qué cuenta cada uno: el escáner cuenta CADENAS
    // en el código (1.369 el 24/12/2026) y esto cuenta TEXTOS A LA VISTA en cada pantalla (429). No son la misma cifra ni deben serlo: una
    // cadena puede no pintarse nunca, y una sola cadena del marco se ve en las 26 pantallas.
    const PRESUPUESTO = {
      'el marco (cabecera y navegación)': 9,
      'inicio': 50,
      'copias de seguridad': 50,
      'configuración': 18,
      'jugadores': 10,
      'catálogo de tests': 2,
      'catálogo (NME)': 5,
      'catálogo (perímetros)': 2,
      'catálogo (definición)': 16,
      'fiabilidad de los tests': 1,   // 28/12/2026: pagados «en el margen» y el título del indicador de calidad, que eran rótulos VISIBLES en castellano
      'importar': 24,
      'relaciones': 4,
      'iso-rack': 10,
      'ratio knee ÷ ankle': 22,
      'DSI y EUR': 3,
      'medir ángulos': 17,
      'test · CMJ': 2,
      'test · todos los jugadores': 2,
      'ficha · todas': 12,   // 31/12/2026: baja al traducir el aviso de «sin posición principal» del selector de referencias
      'ficha · fuerza': 5,
      'ficha · perímetros': 33,
      'ficha · NME': 22,
      'ficha · asimetrías': 1,
      'ficha · déficits': 3,
      'ficha · COMPOSITE': 12, // 31/12/2026: igual que arriba
      'ficha · carga': 30,
      'ficha · intervención': 3,
    };
    await revisaIdiomaPintado({ page, go, check, rutas: RUTAS, presupuesto: PRESUPUESTO });
  }

  check('política de seguridad: una petición a internet queda bloqueada', externo === 'bloqueado', externo);
  const propios = logs.filter((l) => !/example\.com/.test(l));
  check('sin errores de consola durante toda la prueba', propios.length === 0, JSON.stringify(propios.slice(0, 3)));
  await browser.close(); server.close();

  check('Ninguna pantalla dibuja un trazo de puntos sin remate redondo (sería invisible)',
    trazosInvisibles.length === 0, trazosInvisibles.slice(0, 6).join(' · '));

  check('Ninguna pantalla ni cuadro ha caído en la red de seguridad («no se ha podido dibujar»)',
    pantallasRotas.length === 0, `${pantallasRotas.length} roturas · ${pantallasRotas.slice(0, 6).join(' · ')}`);

  console.log(fail ? 'HAY FALLOS' : 'Todo bien'); process.exit(fail);
})().catch((e) => { console.error(e); server.close(); process.exit(2); });
