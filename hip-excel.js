// hip-excel.js — importación de la EXPLORACIÓN DE CADERA desde el Excel del usuario (27/11/2026, hoja «GENERICO.xlsx»).
//
// El libro tiene una cabecera de TRES filas con celdas combinadas:
//   fila 1: PLAYER | IMPIGMENT | HIP INTERNAL ROTATION | HIP EXTERNAL ROTATION | HIP FLEXION | BENT KNEE OVER
//   fila 2:                     SUPINE POSITION / PRONE POSITION (solo en las rotaciones)
//   fila 3:        LEFT / RIGHT en cada pareja (el Bent Knee Over no lo lleva: es un único valor bilateral)
// Una celda combinada llega con el valor SOLO en su esquina superior izquierda y el resto a null, así que las filas 1 y 2 se arrastran hacia la derecha
// hasta la siguiente cabecera. El fichero no trae fecha: se elige una para toda la importación, igual que en las cargas Iso-Hold.
//
// Lo que NO se hace: no se corrige ningún valor. La escala es 0 a 3 y solo enteros (decisión del usuario del 27/11/2026), así que un 4, un 0,5 o un texto
// desconocido se rechazan diciendo la fila y la columna. Una celda vacía es «no explorado», nunca 0. Un jugador cuya fila esté entera en blanco no se importa.
import { HIP_VARIABLES } from './catalogo-definicion.js';
import { ESCALA_IMPINGEMENT, ESCALA_TOBILLO, escalaDe, validarValorEscala, HIP_TEST } from './hip.js';
import { TOBILLO_TEST, TOBILLO_VARIABLE } from './tobillo.js';
import { ELY_TEST, ELY_VARIABLE } from './catalogo-definicion.js';
import { admiteTexto } from './ely.js';
import { addManualSession } from './alta-manual.js';
import { addAlias } from './jugadores.js';
import { audit } from './db.js';

const txt = (c) => (c === null || c === undefined ? '' : String(c).trim());
const lc = (c) => txt(c).toLowerCase();
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();

// Grupos de la fila 1 y posturas de la fila 2, tal como los escribe el usuario (se admiten sus dos grafías de «impingement»).
const GRUPOS = [
  { re: /^(impig|imping)/i, grupo: 'impingement', conPostura: false, conLado: true },
  { re: /internal\s*rotation/i, grupo: 'rotacion-interna', conPostura: true, conLado: true },
  { re: /external\s*rotation/i, grupo: 'rotacion-externa', conPostura: true, conLado: true },
  { re: /hip\s*flexion/i, grupo: 'flexion', conPostura: false, conLado: true }, // «hip», no solo «flexion»: si no, «ANKLE DORSIFLEXION» caía aquí
  { re: /bent\s*knee/i, grupo: 'bent-knee-over', conPostura: false, conLado: false },
];
const GRUPOS_ELY = [{ re: /ely/i, grupo: 'ely', conPostura: false, conLado: true }];
const GRUPOS_TOBILLO = [{ re: /weight\s*bearing|dorsiflex/i, grupo: 'tobillo', conPostura: false, conLado: true }];
const POSTURAS = [{ re: /supin/i, postura: 'supina' }, { re: /pron/i, postura: 'prona' }];
const LADOS = [{ re: /^(left|izq)/i, side: 'L' }, { re: /^(right|der)/i, side: 'R' }];
// Grupo + postura → la clave de la variable del catálogo (HIP_VARIABLES).
const CLAVE = {
  'impingement': 'impingement',
  'rotacion-interna|supina': 'ri-supina', 'rotacion-interna|prona': 'ri-prona',
  'rotacion-externa|supina': 're-supina', 'rotacion-externa|prona': 're-prona',
  'flexion': 'flexion',
  'bent-knee-over': 'bent-knee-over',
};
// Un «perfil» es una hoja reconocible: sus grupos de cabecera, la traducción a claves de variable y el nombre del test del catálogo. El lector es el
// mismo para las dos (28/11/2026, al añadir el tobillo): así no hay dos importadores que puedan separarse.
export const PERFIL_HIP = { clave: 'hip', nombre: 'Exploración de cadera', test: HIP_TEST, grupos: GRUPOS, claves: CLAVE, variables: HIP_VARIABLES };
export const PERFIL_TOBILLO = { clave: 'tobillo', nombre: 'Dorsiflexión de tobillo en carga', test: TOBILLO_TEST, grupos: GRUPOS_TOBILLO, claves: { tobillo: 'tobillo' },
  variables: [{ clave: 'tobillo', name: TOBILLO_VARIABLE, sides: 'LR', escala: ESCALA_TOBILLO }] };
export const PERFIL_ELY = { clave: 'ely', nombre: "Passive Ely's Test", test: ELY_TEST, grupos: GRUPOS_ELY, claves: { ely: 'ely' },
  variables: [{ clave: 'ely', name: ELY_VARIABLE, sides: 'LR', textoPorLado: true }] };
export const PERFILES = [PERFIL_HIP, PERFIL_TOBILLO, PERFIL_ELY];
export const nombreDeClave = (clave, perfil = PERFIL_HIP) => perfil.variables.find((v) => v.clave === clave)?.name ?? null;
const LADO_TXT = { L: 'izquierda', R: 'derecha', S: '' };

// Arrastra hacia la derecha el valor de una celda combinada hasta que aparece otra cabecera (las combinadas llegan como null).
const arrastrar = (fila, ancho) => {
  const out = []; let last = '';
  for (let c = 0; c < ancho; c++) { const v = txt(fila?.[c]); if (v) last = v; out.push(last); }
  return out;
};

// Lee la cabecera de tres filas y devuelve, por columna, qué variable y qué lado le corresponden.
export function columnasHip(grid, perfil = PERFIL_HIP) {
  const ancho = Math.max(...grid.slice(0, 6).map((r) => (r ?? []).length), 0);
  let fila1 = -1;
  for (let r = 0; r < Math.min(6, grid.length) && fila1 < 0; r++) {
    const fila = grid[r] ?? [];
    if (fila.some((x) => perfil.grupos.some((g) => g.re.test(txt(x))))) fila1 = r;
  }
  if (fila1 < 0) return { ok: false, reason: 'No se reconoce la cabecera de la hoja: en las primeras filas no aparece ninguna de las columnas esperadas («IMPIGMENT», «HIP INTERNAL ROTATION», «HIP EXTERNAL ROTATION», «HIP FLEXION», «BENT KNEE OVER»).' };
  const g1 = arrastrar(grid[fila1], ancho);
  const g2 = arrastrar(grid[fila1 + 1], ancho);
  const r3 = grid[fila1 + 2] ?? [];
  // La fila de LEFT/RIGHT: la siguiente a la de posturas si la hay; si no, la propia fila 2.
  const filaLados = r3.some((x) => LADOS.some((l) => l.re.test(txt(x)))) ? fila1 + 2 : fila1 + 1;
  const lados = grid[filaLados] ?? [];
  const cols = [];
  for (let c = 0; c < ancho; c++) {
    const g = perfil.grupos.find((x) => x.re.test(g1[c] ?? ''));
    if (!g) continue;
    const postura = g.conPostura ? POSTURAS.find((p) => p.re.test(g2[c] ?? ''))?.postura ?? null : null;
    if (g.conPostura && !postura) continue; // una rotación sin postura reconocida no se puede asignar: se avisa más abajo
    const side = g.conLado ? LADOS.find((l) => l.re.test(txt(lados[c])))?.side ?? null : 'S';
    if (!side) continue;
    const clave = perfil.claves[g.conPostura ? `${g.grupo}|${postura}` : g.grupo];
    const nombre = nombreDeClave(clave, perfil);
    if (!clave || !nombre) continue;
    cols.push({ col: c, clave, nombre, side, etiqueta: `${nombre}${side === 'S' ? '' : ` · ${LADO_TXT[side]}`}` });
  }
  if (!cols.length) return { ok: false, reason: 'Se ha encontrado la cabecera, pero ninguna columna se puede asignar a una variable del test «Hip». Revisa que las rotaciones lleven «SUPINE POSITION» / «PRONE POSITION» y las parejas «LEFT» / «RIGHT».' };
  // Columna de jugadores: la que dice PLAYER en la fila 1, y si no, la primera que no sea de datos.
  const usadas = new Set(cols.map((x) => x.col));
  const porNombre = g1.findIndex((x) => /player|jugador|nombre/i.test(x ?? ''));
  const nameCol = porNombre >= 0 && !usadas.has(porNombre) ? porNombre : [0, 1, 2].find((c) => !usadas.has(c)) ?? 0;
  // Los datos empiezan JUSTO después de la fila de LEFT/RIGHT. Antes se calculaba como `fila1 + 2` como mínimo, pensando en la cabecera de tres
  // filas de la cadera; con una cabecera de DOS filas (tobillo, Ely's) eso se comía la primera fila de datos sin decir nada (28/11/2026).
  return { ok: true, fila1, filaLados, nameCol, cols, primeraFila: filaLados + 1 };
}

// Un valor de celda → número de la escala, o el motivo por el que no vale. No se redondea nada.
export function valorDeCelda(raw, escala, admiteTxt = false) {
  if (raw === null || raw === undefined || txt(raw) === '') return { vacio: true };
  if (escala === ESCALA_IMPINGEMENT) {
    const t = lc(raw);
    if (t === '+' || t === '1' || /^posi/.test(t)) return { valor: 1 };
    if (t === '✓' || t === '✔' || t === '0' || /^nega/.test(t)) return { valor: 0 };
    return { razon: `valor no reconocido («${txt(raw)}»): se espera «+» para positivo o «✓» para negativo` };
  }
  const n = typeof raw === 'number' ? raw : Number(txt(raw).replace(',', '.'));
  // Columnas que admiten texto en lugar de resultado («LCA»): si no es un número, se guarda como anotación de esa pierna (28/11/2026).
  if (!Number.isFinite(n) && admiteTxt) {
    const t = txt(raw);
    return t.length <= 40 ? { texto: t } : { razon: `«${t.slice(0, 20)}…»: la anotación es demasiado larga (máximo 40 caracteres)` };
  }
  const v = validarValorEscala(escala, n);
  return v.ok ? { valor: v.valor } : { razon: `«${txt(raw)}»: ${v.razon}` };
}

// Lee la hoja entera. Devuelve una fila por jugador con sus valores y, aparte, las incidencias de cada celda que no se ha podido leer.
export function parseHipSheet(rows, perfil = PERFIL_HIP) {
  const grid = Array.isArray(rows) ? rows : [];
  const cab = columnasHip(grid, perfil);
  if (!cab.ok) return { ...cab, filas: [] };
  const escalaDeClave = (clave) => escalaDe(perfil.variables.find((v) => v.clave === clave));
  const filas = [];
  for (let r = cab.primeraFila; r < grid.length; r++) {
    const fila = grid[r] ?? [];
    const name = txt(fila[cab.nameCol]);
    if (!name) continue;
    const valores = {}; const textos = {}; const incidencias = []; let conDato = 0;
    for (const c of cab.cols) {
      const def = perfil.variables.find((v) => v.clave === c.clave);
      const res = valorDeCelda(fila[c.col], escalaDeClave(c.clave), admiteTexto(def));
      if (res.vacio) continue;
      if (res.razon) { incidencias.push(`${c.etiqueta}: ${res.razon}`); continue; }
      if (res.texto !== undefined) { if (!textos[c.clave]) textos[c.clave] = {}; textos[c.clave][c.side] = res.texto; conDato++; continue; }
      if (!valores[c.clave]) valores[c.clave] = {};
      valores[c.clave][c.side] = res.valor;
      conDato++;
    }
    filas.push({ name, valores, textos, incidencias, conDato, vacia: conDato === 0, rowNumber: r + 1 });
  }
  return { ok: true, perfil, fila1: cab.fila1, nameCol: cab.nameCol, cols: cab.cols, filas };
}

// El test «Hip» del catálogo, con sus variables por clave. Devuelve null si todavía no está (catálogo antiguo).
export function testHip(catalog, perfil = PERFIL_HIP) {
  const test = catalog.tests.find((t) => !t.archived && norm(t.name) === norm(perfil.test) && (t.blockKey ?? '') === 'nme') ?? null;
  if (!test) return null;
  const porClave = {};
  for (const def of perfil.variables) {
    const v = catalog.variables.find((x) => x.testId === test.id && !x.archived && norm(x.name) === norm(def.name));
    if (v) porClave[def.clave] = v;
  }
  return { test, porClave };
}

// Guarda las valoraciones elegidas. items: [{ name, playerId (null = omitir), valores, nota, remember }].
// Cada jugador genera UNA sesión del test «Hip» con la fecha elegida; las duplicadas (mismo jugador, test, fecha y hora) se omiten sin error.
export async function commitHip(db, { catalog, date, items, nota = '', perfil = PERFIL_HIP }) {
  const res = { creadas: 0, duplicadas: 0, omitidas: 0, alias: 0, incidencias: [] };
  const hip = testHip(catalog, perfil);
  if (!hip) { res.incidencias.push('El test «' + perfil.test + '» no está en el catálogo: abre «Catálogo de tests» para que se cree y vuelve a intentarlo.'); return res; }
  const vistos = new Set();
  for (const it of items) {
    if (!it.playerId) { res.omitidas++; continue; }
    if (vistos.has(it.playerId)) { res.incidencias.push(`«${it.name}»: el jugador aparece dos veces en el Excel; solo se importa la primera fila.`); res.omitidas++; continue; }
    vistos.add(it.playerId);
    const valores = {};
    for (const [clave, porLado] of Object.entries(it.valores ?? {})) {
      const v = hip.porClave[clave];
      if (!v) { res.incidencias.push(`«${it.name}»: la variable «${nombreDeClave(clave, perfil)}» no está en el catálogo; esa columna no se importa.`); continue; }
      valores[v.id] = porLado;
    }
    // Los textos por pierna («LCA») viajan por la misma puerta que los valores: addManualSession decide dónde va cada cosa.
    for (const [clave, porLado] of Object.entries(it.textos ?? {})) {
      const v = hip.porClave[clave];
      if (!v) continue;
      valores[v.id] = { ...(valores[v.id] ?? {}), ...porLado };
    }
    if (!Object.keys(valores).length) { res.omitidas++; continue; }
    try {
      await addManualSession(db, { playerId: it.playerId, testId: hip.test.id, date, time: '', valores, nota: String(it.nota ?? nota ?? '').trim() });
      res.creadas++;
      if (it.remember) { try { await addAlias(db, it.playerId, 'Excel', it.name); res.alias++; } catch { /* alias ya existente o en conflicto: no impide la importación */ } }
    } catch (e) {
      if (/Ya hay una sesión/.test(e.message)) res.duplicadas++;
      else { res.incidencias.push(`«${it.name}»: ${e.message}`); res.omitidas++; }
    }
  }
  await audit(db, 'importacion-nme', { perfil: perfil.clave, testId: hip.test.id, date, creadas: res.creadas, duplicadas: res.duplicadas, omitidas: res.omitidas });
  return res;
}

// Abreviaturas para el resumen de una fila en la pantalla de importación (la tabla no cabe con los trece nombres completos).
export const ABREV = { 'ely': 'cm', 'tobillo': 'cm', 'impingement': 'IMP', 'ri-supina': 'RI sup', 'ri-prona': 'RI pron', 're-supina': 'RE sup', 're-prona': 'RE pron', 'flexion': 'FLEX', 'bent-knee-over': 'BKO' };
export function resumenFila(valores, perfil = PERFIL_HIP, textos = {}) {
  const partes = [];
  for (const def of perfil.variables) {
    const v = valores?.[def.clave]; const t = textos?.[def.clave];
    if (!v && !t) continue;
    const esIm = def.escala === ESCALA_IMPINGEMENT;
    const uno = (sd) => { const x = v?.[sd]; const tx = t?.[sd];
      return tx ? tx : x === undefined ? '·' : esIm ? (x === 1 ? '+' : '✓') : String(x); };
    partes.push(`${ABREV[def.clave] ?? def.clave} ${def.sides === 'LR' ? `${uno('L')}/${uno('R')}` : uno('S')}`);
  }
  return partes.join(' · ');
}

// ¿Qué hoja es? Se prueban los dos perfiles y se queda el que reconoce columnas. Así el usuario sube su fichero y no tiene que decir cuál es.
export function detectaPerfil(grid) {
  for (const perfil of PERFILES) { const cab = columnasHip(grid, perfil); if (cab.ok) return perfil; }
  return null;
}
export function leerHoja(rows) {
  const grid = Array.isArray(rows) ? rows : [];
  const perfil = detectaPerfil(grid);
  if (!perfil) return { ok: false, perfil: null, filas: [], reason: 'No se reconoce la cabecera de esta hoja. Se esperan las columnas de la exploración de cadera («IMPIGMENT», «HIP INTERNAL ROTATION»…) o las del dorsiflexión de tobillo en carga («WEIGHT BEARING ANKLE DORSIFLEXION», con «LEFT» y «RIGHT»).' };
  return parseHipSheet(grid, perfil);
}
