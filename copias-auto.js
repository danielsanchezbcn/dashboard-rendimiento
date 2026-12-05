// copias-auto.js — copia de seguridad AUTOMÁTICA antes de cada importación, y deshacer de un clic (5/12/2026).
//
// POR QUÉ EXISTE. Importar es la única operación del dashboard que escribe mucho de golpe sobre datos reales: crea sesiones, completa otras,
// resuelve conflictos, guarda alias, pesos y alturas. Hasta hoy, si un fichero venía mal (columna mal asignada, fecha equivocada, el test que no
// era), la única salida era restaurar a mano una copia descargada... si la había. Ahora se guarda una sola antes de tocar nada.
//
// POR QUÉ UNA COPIA ENTERA Y NO «DESHACER EL LOTE». Se valoraron las dos. Deshacer quirúrgicamente un lote obliga a saber invertir CADA cosa que
// hace una importación, y algunas no son invertibles sin guardar antes el estado anterior: una sesión «ampliada» pisa valores que ya había, un
// conflicto «reemplazado» también. Habría que guardar una imagen previa de todo eso... que es exactamente una copia. Y basta equivocarse en un
// caso para corromper datos en silencio. La copia entera tiene UN solo camino, el mismo `restoreBackup` que ya se usa para las copias de fichero,
// que verifica lo escrito y aborta la transacción si no cuadra.
//
// EL COSTE NO ES UN ARGUMENTO. Medido sobre la base real del usuario (84 jugadores, 626 sesiones, 42 tests): 0,47 MB en crudo y **0,06 MB
// comprimida**. Diez copias ocupan menos que una foto. Por eso no se guarda un diferencial ni se recorta nada: se guarda todo.
//
// LA RED DEBAJO DE LA RED. Restaurar una copia automática hace ANTES otra copia automática. Deshacer es, por tanto, también deshacible: si te
// equivocas de botón, o si la importación resultó ser correcta y lo que estaba mal era otra cosa, se vuelve atrás igual.

import { buildBackup, validateBackup, restoreBackup, gzipBytes, gunzipBytes, hayGzip } from './backup.js';
import { audit } from './db.js';

export const TABLA = 'copiasAuto';
// Los bytes de la copia no salen nunca en las listas: una lista de diez copias con sus bytes serían varios MB en memoria sin ninguna necesidad.
const sinBytes = (fila) => { const { bytes, ...resto } = fila; return resto; };
// IndexedDB puede devolver un ArrayBuffer donde se guardó un Uint8Array, según navegador y versión. Se normaliza aquí y no en cada sitio.
const toBytes = (b) => (b instanceof Uint8Array ? b : new Uint8Array(b));
// Cuántas se conservan. Con 0,06 MB cada una, diez cubren de sobra la ventana en la que uno se da cuenta de que una importación salió mal, sin
// que la lista se vuelva inmanejable.
export const MAX_COPIAS = 10;

export const MOTIVOS = {
  importacion: 'Antes de importar',
  deshacer: 'Antes de deshacer',
};

// El texto que se le enseña al usuario. Se construye aquí y no en la pantalla para que la lista y el botón de deshacer digan lo mismo.
export function describeCopia(c) {
  if (!c) return '';
  const base = MOTIVOS[c.motivo] ?? c.motivo ?? 'Copia';
  return c.detalle ? `${base}: ${c.detalle}` : base;
}

export const tamanoLegible = (bytes) => {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

// ---------- Guardar ----------

// Devuelve el registro guardado (sin los bytes). `detalle` es lo que verá el usuario junto al motivo: el nombre del fichero, normalmente.
export async function crearCopiaAuto(db, { motivo = 'importacion', detalle = '', appVersion = '', ahora = new Date() } = {}) {
  const inner = await buildBackup(db, appVersion, ahora.toISOString());
  const json = JSON.stringify(inner);
  const crudo = new TextEncoder().encode(json);
  const comprimible = hayGzip();
  const datos = comprimible ? await gzipBytes(crudo) : crudo;
  const fila = {
    createdAt: inner.createdAt,
    motivo,
    detalle: String(detalle ?? ''),
    appVersion,
    schemaVersion: inner.schemaVersion,
    counts: inner.counts,
    checksum: inner.checksum,
    comprimida: comprimible,
    bytes: datos,
    tamano: datos.byteLength ?? datos.length ?? 0,
  };
  const id = await db.table(TABLA).add(fila);
  const podadas = await podarCopiasAuto(db, MAX_COPIAS);
  return { ...sinBytes({ ...fila, id }), podadas };
}

// ---------- Leer ----------

// De la más reciente a la más antigua.
export async function listarCopiasAuto(db) {
  const todas = await db.table(TABLA).toArray();
  return todas.map(sinBytes).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || b.id - a.id);
}

export async function leerCopiaAuto(db, id) {
  const fila = await db.table(TABLA).get(Number(id));
  if (!fila) throw new Error('Esa copia automática ya no está.');
  const bytes = fila.comprimida ? await gunzipBytes(toBytes(fila.bytes)) : toBytes(fila.bytes);
  return JSON.parse(new TextDecoder().decode(bytes));
}

// ---------- Restaurar ----------

// Restaura la copia `id`. ANTES guarda otra copia automática del estado actual, para que deshacer sea a su vez deshacible.
export async function restaurarCopiaAuto(db, id, { appVersion = '', ahora = new Date() } = {}) {
  const ficha = await db.table(TABLA).get(Number(id));
  if (!ficha) throw new Error('Esa copia automática ya no está.');
  const inner = await leerCopiaAuto(db, id);
  // Se valida ANTES de tocar nada: si la copia estuviera dañada, más vale saberlo con los datos actuales intactos.
  const v = await validateBackup(db, inner);
  if (!v.ok) throw new Error(`La copia automática no se puede restaurar: ${v.errors.join(' ')}`);
  const previa = await crearCopiaAuto(db, { motivo: 'deshacer', detalle: describeCopia(ficha), appVersion, ahora });
  const res = await restoreBackup(db, inner);
  await audit(db, 'copia-automatica-restaurada', { copia: Number(id), fechaCopia: ficha.createdAt, motivo: ficha.motivo, copiaPrevia: previa.id });
  return { ...res, copiaPrevia: previa, restaurada: sinBytes(ficha) };
}

// ---------- Mantenimiento ----------

// Deja las `max` más recientes. Devuelve cuántas ha borrado.
export async function podarCopiasAuto(db, max = MAX_COPIAS) {
  const todas = await listarCopiasAuto(db);
  const sobran = todas.slice(Math.max(1, max));
  if (sobran.length) await db.table(TABLA).bulkDelete(sobran.map((c) => c.id));
  return sobran.length;
}

export async function borrarCopiaAuto(db, id) {
  await db.table(TABLA).delete(Number(id));
}
