// comprobar.js — 31/12/2026: salido de `comprobar.html` por la misma razón que el CSS. Un script en línea no pasa `script-src 'self'`, así que
// mientras estuvo dentro del HTML esta página no podía llevar CSP, y era la única del dashboard sin ninguna.
const fila = (tabla, a, estado, clase, detalle) => {
  const tr = document.createElement('tr');
  const td = (t, c) => { const x = document.createElement('td'); x.textContent = t; if (c) x.className = c; return x; };
  tr.append(td(a), td(estado, clase), td(detalle ?? ''));
  document.querySelector(tabla + ' tbody').append(tr);
};
const sha16 = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
const sinCache = (u) => fetch(u + '?c=' + Date.now(), { cache: 'no-store' });

// Tamaño de un archivo SIN descargarlo (25/11/2026). Es para los archivos grandes (modelo de IA, núcleos wasm, datos del OCR): comprobar su
// huella obligaría a descargar ~19 MB cada vez que se abre esta página, y los dos fallos reales de una subida por navegador son que el archivo
// NO esté o que se haya subido a medias; el tamaño los detecta los dos.
//   1. HEAD: el servidor dice el tamaño y no manda nada de contenido. Es el camino normal y no descarga ni un byte.
//   2. Si lo envía comprimido, «Content-Length» es el tamaño comprimido y no sirve para comparar: se pide UN byte con «Range» y el servidor
//      contesta cuántos hay en total, ya sin comprimir («Content-Range: bytes 0-0/9423986»).
//   3. Si tampoco se puede, se dice que el tamaño no se ha podido comprobar, en vez de dar un error inventado. Nunca se lee el cuerpo de la
//      respuesta: se cancela, para no descargar el archivo entero.
const porRango = async (u) => {
  const r = await fetch(u + '?c=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-0' } });
  const m = /\/(\d+)\s*$/.exec(r.headers.get('content-range') ?? '');
  r.body?.cancel?.();
  if (!r.ok && r.status !== 206) return { esta: false, status: r.status };
  return { esta: true, bytes: r.status === 206 && m ? Number(m[1]) : null };
};
const tamanoSinDescargar = async (u) => {
  let r;
  try { r = await fetch(u + '?c=' + Date.now(), { method: 'HEAD', cache: 'no-store' }); }
  catch { return porRango(u); }
  if (r.status === 404 || r.status === 410) return { esta: false, status: r.status };
  if (!r.ok) return porRango(u); // algunos servidores no admiten HEAD (405)
  const cl = r.headers.get('content-length');
  if (cl && !r.headers.get('content-encoding')) return { esta: true, bytes: Number(cl) };
  return porRango(u); // lo envía comprimido o no dice el tamaño
};

// Archivos grandes: presencia y tamaño. Ninguno rompe el dashboard si falta —cada uno deja de funcionar una cosa concreta—, así que se
// avisa en ámbar y se dice qué se pierde, en vez de teñir de rojo toda la comprobación.
async function comprobarGrandes(man) {
  const avisos = [];
  for (const g of man.grandes ?? []) {
    const porque = g.para ? 'sin él no funciona ' + g.para : '';
    try {
      const t = await tamanoSinDescargar(g.a);
      if (!t.esta) { avisos.push(g.a + ' (no está)'); fila('#tgrandes', g.a, 'NO ESTÁ', 'avi', [porque, 'el servidor responde ' + t.status].filter(Boolean).join(' · ')); continue; }
      if (t.bytes === null) { fila('#tgrandes', g.a, 'está', 'ok', 'tamaño no comprobable (el servidor no lo dice sin descargarlo)'); continue; }
      const kb = (n) => Math.round(n / 1024).toLocaleString('es-ES') + ' KB';
      if (g.bytes == null) fila('#tgrandes', g.a, 'está', 'ok', kb(t.bytes) + ' (solo presencia: no hay tamaño de referencia)');
      else if (t.bytes === g.bytes) fila('#tgrandes', g.a, 'al día', 'ok', kb(t.bytes));
      else { avisos.push(g.a + ' (tamaño distinto)'); fila('#tgrandes', g.a, 'TAMAÑO DISTINTO', 'avi', `publicado ${kb(t.bytes)}, debería ser ${kb(g.bytes)}${porque ? ' · ' + porque : ''}`); }
    } catch (e) { avisos.push(g.a + ' (no se puede leer)'); fila('#tgrandes', g.a, 'NO SE PUEDE LEER', 'avi', [String(e.message || e), porque].filter(Boolean).join(' · ')); }
  }
  return avisos;
}

async function comprobarArchivos(man) {
  const faltan = [], viejos = [];
  for (const [a, esperado] of Object.entries(man.archivos)) {
    try {
      const r = await sinCache(a);
      if (!r.ok) { faltan.push(a); fila('#tfiles', a, 'NO ESTÁ', 'mal', 'El servidor responde ' + r.status); continue; }
      const buf = await r.arrayBuffer();
      const h = await sha16(buf);
      if (h === esperado.sha) fila('#tfiles', a, 'al día', 'ok', Math.round(buf.byteLength / 1024) + ' KB');
      else { viejos.push(a); fila('#tfiles', a, 'DESACTUALIZADO', 'mal', `publicado ${Math.round(buf.byteLength / 1024)} KB, debería ser ${Math.round(esperado.bytes / 1024)} KB`); }
    } catch (e) { faltan.push(a); fila('#tfiles', a, 'NO SE PUEDE LEER', 'mal', String(e.message || e)); }
  }
  return { faltan, viejos };
}

// Carga de verdad los módulos: así salen los errores de sintaxis o los imports rotos que no se ven archivo por archivo.
async function comprobarCarga() {
  let bien = true, version = null;
  for (const m of ['db.js', 'app.js', 'main.js', 'pages-evolucion.js', 'pages-composite.js', 'pages-isorack.js', 'alta-manual.js', 'isorack.js', 'pages-dsieur.js', 'dsieur.js']) {
    try {
      const mod = await import('./' + m + '?c=' + Date.now());
      if (m === 'db.js') version = mod.APP_VERSION ?? null;
      fila('#tcarga', m, 'carga', 'ok', m === 'db.js' ? 'versión ' + (version ?? '?') : '');
    } catch (e) { bien = false; fila('#tcarga', m, 'FALLA', 'mal', String(e.message || e)); }
  }
  return { bien, version };
}

async function comprobarBase() {
  if (!('indexedDB' in window)) { fila('#tdb', 'IndexedDB', 'NO DISPONIBLE', 'mal', '¿ventana privada o datos del sitio bloqueados?'); return; }
  const info = await new Promise((ok) => {
    let bloqueada = false;
    const rq = indexedDB.open('dashboard-rendimiento');
    rq.onblocked = () => { bloqueada = true; };
    rq.onsuccess = () => { const d = rq.result; const r = { version: d.version, tablas: [...d.objectStoreNames] }; d.close(); ok(r); };
    rq.onerror = () => ok({ error: rq.error?.message ?? 'no se pudo abrir' });
    setTimeout(() => ok({ error: bloqueada ? 'bloqueada por otra pestaña del dashboard' : 'no responde' }), 6000);
  });
  if (info.error) { fila('#tdb', 'Abrir la base', 'FALLA', 'mal', info.error); return; }
  fila('#tdb', 'Abrir la base', 'ok', 'ok', 'esquema ' + (info.version / 10));
  fila('#tdb', 'Tabla isoRack (esquema 7)', info.tablas.includes('isoRack') ? 'está' : 'todavía no', info.tablas.includes('isoRack') ? 'ok' : 'avi', info.tablas.includes('isoRack') ? '' : 'se crea al abrir el dashboard actualizado');
  const n = await new Promise((ok) => { const rq = indexedDB.open('dashboard-rendimiento'); rq.onsuccess = () => { const d = rq.result; if (!d.objectStoreNames.contains('players')) { d.close(); return ok(null); } const c = d.transaction('players').objectStore('players').count(); c.onsuccess = () => { d.close(); ok(c.result); }; c.onerror = () => { d.close(); ok(null); }; }; rq.onerror = () => ok(null); });
  fila('#tdb', 'Jugadores guardados', n === null ? '?' : String(n), n ? 'ok' : 'avi', n ? 'tus datos están ahí' : '');
  const s = await new Promise((ok) => { const rq = indexedDB.open('dashboard-rendimiento'); rq.onsuccess = () => { const d = rq.result; if (!d.objectStoreNames.contains('sessions')) { d.close(); return ok(null); } const c = d.transaction('sessions').objectStore('sessions').count(); c.onsuccess = () => { d.close(); ok(c.result); }; c.onerror = () => { d.close(); ok(null); }; }; rq.onerror = () => ok(null); });
  fila('#tdb', 'Sesiones guardadas', s === null ? '?' : String(s), s ? 'ok' : 'avi', '');
}

async function todo() {
  document.querySelectorAll('tbody').forEach((t) => t.replaceChildren());
  document.getElementById('resumen').textContent = 'Comprobando…';
  document.getElementById('lista').textContent = '';
  // Abierta con doble clic desde el ordenador (file://) el navegador no deja leer los archivos de al lado: hay que abrirla desde la web publicada.
  if (location.protocol === 'file:') {
    document.getElementById('resumen').innerHTML = '<strong class="avi">Has abierto esta página desde tu ordenador.</strong> Así el navegador no deja leer los archivos de al lado y no se puede comprobar nada. Ábrela <strong>desde la web publicada</strong>: la dirección del dashboard terminada en <code>/comprobar.html</code>.';
    return;
  }
  let man;
  try { const r = await sinCache('manifiesto.json'); if (!r.ok) throw new Error('responde ' + r.status); man = await r.json(); }
  catch (e) { document.getElementById('resumen').innerHTML = '<strong class="mal">Falta <code>manifiesto.json</code></strong> (' + e.message + '). Súbelo junto a esta página: es la lista de archivos con los que se compara.'; return; }
  const { faltan, viejos } = await comprobarArchivos(man);
  const avisos = await comprobarGrandes(man);
  const carga = await comprobarCarga();
  await comprobarBase();
  const r = document.getElementById('resumen'); const l = document.getElementById('lista');
  const pills = (xs) => xs.map((x) => '<span class="pill">' + x + '</span>').join(' ');
  if (faltan.length || viejos.length) {
    r.innerHTML = '<strong class="mal">Hay ' + (faltan.length + viejos.length) + ' archivo(s) que no están al día.</strong> Súbelos de nuevo al repositorio y vuelve a comprobar.';
    l.innerHTML = (faltan.length ? '<strong>No están:</strong> ' + pills(faltan) + '<br>' : '') + (viejos.length ? '<strong>Desactualizados:</strong> ' + pills(viejos) : '');
  } else if (!carga.bien) {
    r.innerHTML = '<strong class="mal">Los archivos están al día, pero alguno falla al cargarse.</strong> Mira el detalle en rojo de «Carga real de la aplicación».';
  } else {
    r.innerHTML = avisos.length
      ? '<strong class="ok">Los ' + Object.keys(man.archivos).length + ' archivos de la aplicación están al día y carga.</strong> Versión publicada: <code>' + (carga.version ?? '?') + '</code> (esperada: <code>' + man.version + '</code>).'
      : '<strong class="ok">Todo correcto: los ' + Object.keys(man.archivos).length + ' archivos están al día y la aplicación carga.</strong> Versión publicada: <code>' + (carga.version ?? '?') + '</code> (esperada: <code>' + man.version + '</code>).';
    if (carga.version && man.version && carga.version !== man.version) r.innerHTML += ' <span class="avi">Ojo: las dos versiones no coinciden.</span>';
    if (avisos.length) r.innerHTML += '<br><span class="avi">De los archivos grandes hay ' + avisos.length + ' con aviso:</span> ' + pills(avisos) + ' <span class="avi">El dashboard funciona; mira abajo qué función se queda sin ellos.</span>';
  }
}
document.getElementById('otra').addEventListener('click', todo);
todo();
