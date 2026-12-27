// antropometria-excel.js — importación del libro de antropometrías del club (hoja «BDD ANTROPOMETRIES»), 29/11/2026, pedido del usuario.
//
// La hoja es una tabla plana: TEMPORADA · FECHA · NOM · ALTURA (m) · LATERALIDAD · cinco perímetros RIGHT · cinco perímetros LEFT.
// Qué se guarda y dónde:
//   · Los diez perímetros → una sesión del test «Perímetros» por jugador y fecha, con sus cinco variables por lado (las mismas que ya están en el
//     catálogo: los nombres de la hoja coinciden uno a uno).
//   · La ALTURA, que viene en METROS, se guarda en centímetros como altura del jugador. Es la definitiva: sobrescribe cualquier otra (decisión del
//     usuario). Si un jugador trae varias alturas distintas en el fichero, manda la de la fecha más reciente y se avisa.
//   · La LATERALIDAD y la TEMPORADA no se importan: la primera es el pie dominante, que el dashboard no guarda todavía, y la segunda es redundante
//     con la fecha. Se dice en pantalla para que no parezca que se han perdido.
//   · Donde no hay dato, no se guarda nada: una celda vacía NUNCA es un 0.
import { PERIMETERS, PERIMETERS_TEST, esNombre, nombresDe } from './catalogo-definicion.js';
import { aNumero } from './util.js';
import { addManualSession } from './alta-manual.js';
import { addAlias } from './jugadores.js';
import { audit } from './db.js';

const txt = (c) => (c === null || c === undefined ? '' : String(c).trim());
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();

export const HOJA_ANTROPOMETRIA = 'BDD ANTROPOMETRIES';
export const RANGO_ALTURA_M = [1.3, 2.3]; // metros: fuera de aquí no es una altura de un futbolista adulto, así que se avisa en vez de guardarlo
export const RANGO_PERIMETRO_CM = [15, 90];

// Fecha: la hoja la trae como fecha de Excel (objeto Date) o como texto.
export function fechaIso(raw) {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return `${raw.getUTCFullYear()}-${String(raw.getUTCMonth() + 1).padStart(2, '0')}-${String(raw.getUTCDate()).padStart(2, '0')}`;
  }
  const t = txt(raw);
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(t);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(t);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}



// Cabecera: se busca la fila que tenga NOM/NOMBRE y ALTURA, y se asigna cada columna de perímetro a su variable del catálogo por nombre y lado.
export function columnasAntropometria(grid) {
  let fila = -1;
  for (let r = 0; r < Math.min(20, grid.length) && fila < 0; r++) {
    const celdas = (grid[r] ?? []).map(norm);
    if (celdas.some((c) => c === 'nom' || c === 'nombre' || c === 'jugador') && celdas.some((c) => c.startsWith('altura'))) fila = r;
  }
  if (fila < 0) return { ok: false, reason: 'No se encuentra la cabecera de la hoja: hacen falta una columna «NOM» (o «NOMBRE») y otra «ALTURA».' };
  const cab = (grid[fila] ?? []).map(norm);
  const buscar = (pred) => cab.findIndex(pred);
  const colNombre = buscar((c) => c === 'nom' || c === 'nombre' || c === 'jugador');
  const colFecha = buscar((c) => c === 'fecha' || c === 'data');
  const colAltura = buscar((c) => c.startsWith('altura'));
  const cols = [];
  for (let c = 0; c < cab.length; c++) {
    const t = cab[c];
    if (!t) continue;
    const side = /\bright\b|\bderech/.test(t) ? 'R' : /\bleft\b|\bizquierd/.test(t) ? 'L' : null;
    if (!side) continue;
    const limpio = t.replace(/\b(right|left|derecha|izquierda)\b/g, '').trim();
    // Contra TODOS los nombres que ha tenido ese perímetro, no solo el actual: las cabeceras de sus Excel traen los de antes (con «THIGHT»).
    const nombre = PERIMETERS.find((p) => nombresDe(p).some((a) => norm(a) === limpio)) ?? null;
    if (!nombre) continue;
    cols.push({ col: c, nombre, side, etiqueta: `${nombre} · ${side === 'L' ? 'izquierda' : 'derecha'}` });
  }
  if (colFecha < 0) return { ok: false, reason: 'No se encuentra la columna «FECHA»: sin fecha no se puede guardar una medición.' };
  if (!cols.length) return { ok: false, reason: `Se ha encontrado la cabecera, pero ninguna columna de perímetros coincide con las del catálogo (${PERIMETERS.join(', ')}), con «RIGHT» o «LEFT» al final.` };
  return { ok: true, fila, colNombre, colFecha, colAltura, cols, primeraFila: fila + 1 };
}

// Lee la hoja: una entrada por fila con nombre y fecha. Las filas sin nada aprovechable se marcan y no se importan.
export function parseAntropometria(rows) {
  const grid = Array.isArray(rows) ? rows : [];
  const cab = columnasAntropometria(grid);
  if (!cab.ok) return { ...cab, filas: [] };
  const filas = [];
  for (let r = cab.primeraFila; r < grid.length; r++) {
    const fila = grid[r] ?? [];
    const name = txt(fila[cab.colNombre]);
    if (!name) continue;
    const incidencias = [];
    const date = fechaIso(fila[cab.colFecha]);
    if (!date) incidencias.push('la fecha no se entiende o está vacía: la fila no se importa');
    let altura = null;
    if (cab.colAltura >= 0) {
      const a = aNumero(fila[cab.colAltura]);
      if (a !== null) {
        if (Number.isNaN(a)) incidencias.push(`altura: «${txt(fila[cab.colAltura])}» no es un número`);
        else if (a < RANGO_ALTURA_M[0] || a > RANGO_ALTURA_M[1]) incidencias.push(`altura: ${a} m está fuera de lo plausible (${RANGO_ALTURA_M[0]}–${RANGO_ALTURA_M[1]} m); revísalo`);
        else altura = Math.round(a * 1000) / 10; // metros → centímetros, con un decimal
      }
    }
    const perimetros = {};
    for (const c of cab.cols) {
      const x = aNumero(fila[c.col]);
      if (x === null) continue; // vacío: no se guarda nada, nunca un 0
      if (Number.isNaN(x)) { incidencias.push(`${c.etiqueta}: «${txt(fila[c.col])}» no es un número`); continue; }
      if (x < RANGO_PERIMETRO_CM[0] || x > RANGO_PERIMETRO_CM[1]) { incidencias.push(`${c.etiqueta}: ${x} cm está fuera de lo plausible (${RANGO_PERIMETRO_CM[0]}–${RANGO_PERIMETRO_CM[1]} cm)`); continue; }
      if (!perimetros[c.nombre]) perimetros[c.nombre] = {};
      perimetros[c.nombre][c.side] = x;
    }
    const nPerim = Object.values(perimetros).reduce((n, o) => n + Object.keys(o).length, 0);
    filas.push({ name, date, altura, perimetros, nPerim, incidencias, vacia: !date || (nPerim === 0 && altura === null), rowNumber: r + 1 });
  }
  return { ok: true, fila: cab.fila, cols: cab.cols, conAltura: cab.colAltura >= 0, filas };
}

// Una entrada por jugador: todas sus mediciones y su altura definitiva (la de la fecha más reciente del fichero).
export function agruparPorJugador(filas) {
  const por = new Map();
  for (const f of filas) {
    if (f.vacia) continue;
    if (!por.has(f.name)) por.set(f.name, { name: f.name, mediciones: [], altura: null, alturaFecha: null, alturasDistintas: new Set() });
    const g = por.get(f.name);
    if (f.nPerim) g.mediciones.push({ date: f.date, perimetros: f.perimetros, rowNumber: f.rowNumber });
    if (f.altura !== null) {
      g.alturasDistintas.add(f.altura);
      if (!g.alturaFecha || String(f.date) > String(g.alturaFecha)) { g.altura = f.altura; g.alturaFecha = f.date; }
    }
  }
  return [...por.values()].map((g) => ({ ...g, alturasDistintas: [...g.alturasDistintas].sort((a, b) => a - b) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export const testPerimetros = (catalog) => {
  const test = catalog.tests.find((t) => !t.archived && esNombre(t.name, PERIMETERS_TEST) && (t.blockKey ?? '') === 'perimetros') ?? null;
  if (!test) return null;
  const porNombre = {};
  for (const n of PERIMETERS) {
    const v = catalog.variables.find((x) => x.testId === test.id && !x.archived && nombresDe(n).some((a) => norm(x.name) === norm(a)));
    if (v) porNombre[n] = v;
  }
  return { test, porNombre };
};

// Guarda lo elegido. `borrarAnterior`: true borra, de los jugadores que vienen en el fichero, TODAS sus sesiones de «Perímetros» y todo su historial
// de alturas antes de escribir lo nuevo (decisión del usuario, 29/11/2026); false conserva lo que ya había y solo añade.
export async function commitAntropometria(db, { catalog, items, borrarAnterior }) {
  const res = { creadas: 0, duplicadas: 0, omitidas: 0, alturas: 0, borradasSesiones: 0, borradasAlturas: 0, alias: 0, incidencias: [] };
  const perim = testPerimetros(catalog);
  if (!perim) { res.incidencias.push(`El test «${PERIMETERS_TEST}» no está en el catálogo: abre «Catálogo de tests» para que se cree y vuelve a intentarlo.`); return res; }
  for (const it of items) {
    if (!it.playerId) { res.omitidas++; continue; }
    if (borrarAnterior) {
      const viejas = await db.sessions.where('playerId').equals(it.playerId).toArray();
      const aBorrar = viejas.filter((s) => s.testId === perim.test.id).map((s) => s.id);
      if (aBorrar.length) { await db.sessions.bulkDelete(aBorrar); res.borradasSesiones += aBorrar.length; }
      const anth = await db.anthropometry.where('playerId').equals(it.playerId).toArray();
      for (const a of anth) {
        if (a.height === undefined || a.height === null) continue;
        const resto = { ...a }; delete resto.height;
        const quedaAlgo = ['bodyMass', 'legLength'].some((k) => resto[k] !== undefined && resto[k] !== null);
        if (quedaAlgo) await db.anthropometry.put(resto); else await db.anthropometry.delete(a.id);
        res.borradasAlturas++;
      }
    }
    for (const m of it.mediciones ?? []) {
      const valores = {};
      for (const [nombre, porLado] of Object.entries(m.perimetros ?? {})) {
        const v = perim.porNombre[nombre];
        if (!v) { res.incidencias.push(`«${it.name}»: la variable «${nombre}» no está en el catálogo; esa columna no se importa.`); continue; }
        valores[v.id] = porLado;
      }
      if (!Object.keys(valores).length) continue;
      try { await addManualSession(db, { playerId: it.playerId, testId: perim.test.id, date: m.date, time: '', valores }); res.creadas++; }
      catch (e) {
        if (/Ya hay una sesión/.test(e.message)) res.duplicadas++;
        else { res.incidencias.push(`«${it.name}» (${m.date}): ${e.message}`); res.omitidas++; }
      }
    }
    if (it.altura !== null && it.altura !== undefined) {
      // La altura es la definitiva: una sola fila por jugador, con la fecha de la medición de la que sale, y se borra cualquier otra.
      const anth = await db.anthropometry.where('playerId').equals(it.playerId).toArray();
      for (const a of anth) {
        if (a.height === undefined || a.height === null || a.date === it.alturaFecha) continue;
        const resto = { ...a }; delete resto.height;
        const quedaAlgo = ['bodyMass', 'legLength'].some((k) => resto[k] !== undefined && resto[k] !== null);
        if (quedaAlgo) await db.anthropometry.put(resto); else await db.anthropometry.delete(a.id);
      }
      const mismaFecha = anth.find((a) => a.date === it.alturaFecha);
      if (mismaFecha) await db.anthropometry.put({ ...mismaFecha, height: { value: it.altura, unit: 'cm' } });
      else await db.anthropometry.add({ playerId: it.playerId, date: it.alturaFecha, height: { value: it.altura, unit: 'cm' } });
      res.alturas++;
    }
    if (it.remember) { try { await addAlias(db, it.playerId, 'Excel', it.name); res.alias++; } catch { /* alias ya existente: no impide la importación */ } }
  }
  await audit(db, 'importacion-antropometria', { testId: perim.test.id, borrarAnterior: !!borrarAnterior, creadas: res.creadas, alturas: res.alturas, borradasSesiones: res.borradasSesiones });
  return res;
}
