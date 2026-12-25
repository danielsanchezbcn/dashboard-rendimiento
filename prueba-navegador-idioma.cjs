// Control de idioma SOBRE EL DOM PINTADO. La autoridad de lo que el usuario ve.
//
// POR QUÉ EXISTE, Y POR QUÉ NO BASTABA EL OTRO. Hasta el 24/12/2026 el único control de idioma leía el CÓDIGO FUENTE y deducía qué parte de él
// llega a la pantalla, con expresiones regulares: un parser de htm escrito a mano. Ese día acumuló cinco agujeros, tres en la misma función, y el
// quinto decidió la cuestión: al desenvolver una plantilla con plantillas anidadas se perdía el texto que quedaba ENTRE los trozos, y que se
// perdiera o no dependía de la PROFUNDIDAD DE ANIDAMIENTO. Es decir, lo que aquel guardia alcanzaba a ver cambiaba solo con que alguien envolviera
// un bloque en otro condicional, y nadie se enteraba. Eso no se parchea: se cambia de dónde sale la verdad.
//
// Aquí no se deduce nada. Se abre el dashboard, se recorre pantalla por pantalla y se leen los NODOS DE TEXTO de lo que se ha pintado, más los
// atributos que el usuario lee (title, aria-label, placeholder, alt). No hay marcado que interpretar, así que no puede haber puntos ciegos de
// parsing: si está en la pantalla, está en esta lista.
//
// LO QUE SÍ TIENE DE LIMITACIÓN, dicho aquí para que nadie lo descubra por las malas: solo ve las pantallas y los ESTADOS que esta prueba visita.
// Un mensaje de error que solo aparece cuando falla una importación no se pinta aquí, así que no se mira. Por eso el escáner de fuente sigue
// existiendo: es aproximado pero completo, y lleva la cuenta de la deuda por fichero. Uno dice la verdad de lo que se ve; el otro, cuánto queda.
//
// CÓMO DISTINGUE EL TEXTO DE INTERFAZ DE LOS DATOS DE DANI. El DOM trae mezclados los dos: «Normative Benchmarking» es interfaz y hay que
// traducirla, pero «Perímetros», «Manifestaciones de la fuerza» o «carga máxima (kg)» son nombres de SU catálogo, son datos, y renombrarlos es la
// fase B, que reescribe su base. La lista de nombres a excluir no se escribe a mano: se LEE del catálogo de la propia base de datos, así que
// cuando él añada un test nuevo con nombre español no saldrá aquí como si fuera una traducción pendiente.

const PREFIJO = 'Esta frase está en español';  // solo para la autoprueba de más abajo

// Lo que el usuario lee de un nodo: su texto, y los atributos que se leen sin pulsar nada.
// Se ejecuta DENTRO de la página.
// `soloArmazon` recoge SOLO el marco que se repite en todas las pantallas (cabecera, navegación y enlace de salto); con `false` recoge todo
// MENOS ese marco. Separarlos no es cosmética: sin ello, «Dashboard de rendimiento» y los nueve rótulos del menú se contaban 26 veces y tapaban
// el texto propio de cada pantalla, que es lo que de verdad hay que ir bajando.
const RECOGER = (soloArmazon = false) => {
  const fuera = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
  // El `div.banner` del aviso de copia de seguridad también es marco: lo pinta `app.js` para TODAS las rutas, así que sale en las 27. Va
  // dentro de `<main>`, no de `.shell`: la primera versión de este selector decía `.shell > .banner`, no cogía nada, y el aviso se siguió
  // contando 27 veces sin que se notara porque el total bajó por otro motivo. Se comprueba abajo, en la cuenta del marco.
  const esArmazon = (el) => !!el?.closest?.('header.top, nav.nav, .tabs-nav, a.skip, main > .banner.warn');
  const out = [];
  const donde = (n) => {
    const el = n.nodeType === 3 ? n.parentElement : n;
    const card = el?.closest?.('.card, section, main');
    const titulo = card?.querySelector?.('h1, h2, h3')?.textContent?.trim();
    return (titulo || card?.id || el?.tagName || '?').slice(0, 60);
  };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (fuera.has(n.parentElement?.tagName) || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (esArmazon(n.parentElement) !== soloArmazon) continue;
    out.push({ t: n.nodeValue.replace(/\s+/g, ' ').trim(), d: donde(n) });
  }
  for (const el of document.body.querySelectorAll('[title], [aria-label], [placeholder], [alt]')) {
    if (esArmazon(el) !== soloArmazon) continue;
    for (const a of ['title', 'aria-label', 'placeholder', 'alt']) {
      const v = el.getAttribute(a);
      if (v && v.trim()) out.push({ t: v.replace(/\s+/g, ' ').trim(), d: donde(el) });
    }
  }
  return out;
};

// Los nombres que vienen de la base de datos de Dani: tests, variables, bloques, subcategorías, posiciones y jugadores. Son DATOS, no interfaz.
const NOMBRES_DE_DATOS = async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('dashboard-rendimiento'); r.onsuccess = () => ok(r.result); });
  const all = (st) => new Promise((ok) => {
    if (!db.objectStoreNames.contains(st)) return ok([]);
    const rq = db.transaction(st).objectStore(st).getAll(); rq.onsuccess = () => ok(rq.result);
  });
  const [tests, vars, blocks, players, positions] = await Promise.all([all('tests'), all('variables'), all('blocks'), all('players'), all('positions')]);
  const n = [];
  for (const x of [...tests, ...vars, ...blocks, ...positions]) { if (x?.name) n.push(x.name); if (x?.subcategory) n.push(x.subcategory); if (x?.unit) n.push(x.unit); }
  for (const p of players) { if (p?.name) n.push(p.name); if (p?.alias) n.push(p.alias); }
  return [...new Set(n.filter(Boolean))];
};

// Un texto de pantalla se da por DATO cuando es exactamente un nombre del catálogo, o cuando lo único que tiene de español son esos nombres.
// No vale con «contiene un nombre»: «Perímetros por lado (cm), una medición por sesión» contiene un nombre y es una frase de interfaz.
const quitaDatos = (texto, nombres) => {
  // SIN DISTINGUIR MAYÚSCULAS, y esto no es un detalle: el dashboard pinta los nombres del catálogo en minúscula (`dn()`), así que comparando
  // tal cual, «jurdan rectus femoris (fémur vs tibia)» —que es el nombre de una variable SUYA, o sea un dato— salía como deuda de traducción.
  // Traducirla habría sido cambiarle el nombre a un dato de su base sin que nadie lo pidiera.
  let t = texto;
  for (const n of nombres) {
    if (n.length < 3) continue;
    let i = t.toLowerCase().indexOf(n.toLowerCase());
    while (i >= 0) { t = t.slice(0, i) + ' ' + t.slice(i + n.length); i = t.toLowerCase().indexOf(n.toLowerCase()); }
  }
  return t.replace(/\s+/g, ' ').trim();
};

async function revisaIdiomaPintado({ page, go, check, rutas, presupuesto }) {
  const { esEspanol } = await import('./idioma-deteccion.mjs');
  const nombres = await page.evaluate(NOMBRES_DE_DATOS);
  const porRuta = {};
  // El marco compartido se mide UNA vez, como si fuera una pantalla más. Es la barra de navegación, y su español es el mismo en las 26.
  const rutasConArmazon = [['el marco (cabecera y navegación)', rutas[0][1], rutas[0][2], true], ...rutas.map((r) => [...r, false])];
  for (const [nombreRuta, hash, sel, armazon] of rutasConArmazon) {
    // Si el selector de espera no aparece, se reintenta sin esperar a nada antes de darla por caída: una pantalla puede no tener `.card`
    // y aun así estar pintada, y un falso «no cargó» escondería su español en lugar de enseñarlo.
    try { await go(hash, sel, 700); }
    catch {
      try { await go(hash, null, 1500); }
      catch { porRuta[nombreRuta] = ['(la pantalla no llegó a cargar)']; continue; }
    }
    const crudos = await page.evaluate(RECOGER, armazon);
    const vistos = new Set();
    const restos = [];
    for (const { t, d } of crudos) {
      if (t.length < 4 || vistos.has(t)) continue;
      vistos.add(t);
      const limpio = quitaDatos(t, nombres);
      if (limpio.length >= 4 && esEspanol(limpio)) restos.push(`[${d}] ${t}`);
    }
    porRuta[nombreRuta] = restos;
  }

  // Mismo trato que el presupuesto del escáner de fuente: una ruta que no figura tiene que estar limpia, una que figura no puede empeorar, y si
  // mejora también falla, para que la cifra nunca mienta.
  let total = 0;
  for (const [nombreRuta] of rutasConArmazon) {
    const restos = porRuta[nombreRuta] ?? [];
    total += restos.length;
    const techo = presupuesto[nombreRuta];
    const muestra = `${restos.length}: ${restos.slice(0, 3).map((x) => `«${x.slice(0, 90)}»`).join(' | ')}`;
    if (techo === undefined) check(`idioma pintado · ${nombreRuta}: sin español en la pantalla`, restos.length === 0, muestra);
    else if (restos.length === 0) check(`idioma pintado · ${nombreRuta}: ya está limpia — bórrala del presupuesto`, false, `techo ${techo}`);
    else if (restos.length > techo) check(`idioma pintado · ${nombreRuta}: no empeora (techo ${techo})`, false, `ha subido a ${muestra}`);
    else if (restos.length < techo) check(`idioma pintado · ${nombreRuta}: ha mejorado — baja el techo a ${restos.length}`, false, muestra);
    else check(`idioma pintado · ${nombreRuta}: pendiente, sin empeorar (${techo})`, true);
  }
  const declarado = Object.values(presupuesto).reduce((a, b) => a + b, 0);
  console.log(`\n     idioma pintado: ${total} textos en español a la vista, en ${Object.keys(presupuesto).length} de ${rutasConArmazon.length} pantallas\n`);
  check('idioma pintado: la deuda declarada coincide con la real', total === declarado, `declarada ${declarado}, real ${total}`);

  // AUTOPRUEBA. Sin esto no se sabría si una pantalla sale limpia porque lo está o porque el recolector no mira nada. Se planta una frase
  // española en la pantalla VIVA, en cada forma en que esta interfaz pinta texto, y se comprueba que el recolector la devuelve.
  // El bucle va aquí fuera, no dentro de la página: la política de seguridad del dashboard prohíbe `eval`, así que el recolector no se puede
  // inyectar como texto. Playwright sí sabe pasar la función entera a `page.evaluate`, y es lo que se hace en cada vuelta.
  const FORMAS = {
    'texto suelto': (f) => `${f} uno`,
    'dentro de una tabla': (f) => `<table><tbody><tr><td>${f} dos</td></tr></tbody></table>`,
    'detrás de una auto-cerrada': (f) => `<label><input type="checkbox" /> ${f} tres</label>`,
    'en un atributo title': (f) => `<span title="${f} cuatro">x</span>`,
    'en una ayuda plegada': (f) => `<details><summary>s</summary><p>${f} cinco</p></details>`,
    'en un texto de SVG': (f) => `<svg><text>${f} seis</text></svg>`,
  };
  const ciegas = [];
  for (const [nombre, html] of Object.entries(FORMAS)) {
    await page.evaluate((h) => {
      let sitio = document.getElementById('autoprueba-idioma');
      if (!sitio) { sitio = document.createElement('div'); sitio.id = 'autoprueba-idioma'; document.body.appendChild(sitio); }
      sitio.innerHTML = h;
    }, html(PREFIJO));
    const recogido = await page.evaluate(RECOGER, false);
    if (!JSON.stringify(recogido).includes(PREFIJO)) ciegas.push(nombre);
  }
  await page.evaluate(() => document.getElementById('autoprueba-idioma')?.remove());
  check('idioma pintado: el recolector ve el texto en las seis formas en que esta interfaz lo pinta', ciegas.length === 0, ciegas.join(', '));
}

module.exports = { revisaIdiomaPintado, RECOGER, quitaDatos };
