// db.js — base de datos local (IndexedDB mediante Dexie), ajustes, auditoría y estado local.
//
// Tablas de la fase 1b (esquema 1) y de la fase 1c (esquema 2, ver createDb):
//   settings  ajustes definidos por el usuario                (va en la copia)
//   auditLog  registro de acciones, sin valores de datos      (va en la copia)
//   meta      metadatos de la base                            (va en la copia)
//   local     estado propio de este navegador (última copia, carpeta recordada…)  (NO va en la copia)
//   players, playerAliases, positions, playerPositions, anthropometry  (van en la copia)
// Fase 2 (esquema 3): blocks, manifestations, zones, tests, protocols, variables, formulaHistory (catálogo; van en la copia).
// Fase 3 (esquema 4): sessions (una fila por sesión, D8), importBatches (lotes de importación), importMappings (mapeos guardados).
// Las repeticiones sueltas, referencias, etc. se añadirán en fases posteriores con nuevas versiones del esquema.

import { Dexie } from './libs.js';

export const APP_VERSION = '10i-0.89.0';
export const DB_NAME = 'dashboard-rendimiento';
// Tablas que NO entran en una copia de seguridad y que restaurar NO vacía. «local» son preferencias de este equipo; «copiasAuto», las copias
// automáticas previas a cada importación: ver el esquema 9, más abajo, para por qué tiene que estar aquí.
export const NON_BACKUP_TABLES = ['local', 'copiasAuto'];

export function createDb(name = DB_NAME) {
  const db = new Dexie(name);
  db.version(1).stores({
    settings: 'key',
    auditLog: '++id, timestamp, action',
    meta: 'key',
    local: 'key',
  });
  // Esquema 2 (fase 1c): jugadores, alias por fuente, posiciones con historial y antropometría fechada.
  // «synthetic» vale 1 solo en los registros sintéticos (los booleanos no se pueden indexar).
  db.version(2).stores({
    players: '++id, jerseyName, synthetic',
    playerAliases: '++id, playerId, source, normalizedKey, synthetic',
    positions: '++id, name, order, synthetic',
    playerPositions: '++id, playerId, positionId, validFrom, synthetic',
    anthropometry: '++id, playerId, date, synthetic',
  });
  // Esquema 3 (fase 2): catálogo configurable. «archived» no se indexa (los booleanos no se pueden indexar).
  db.version(3).stores({
    blocks: 'key, order',
    manifestations: '++id, blockKey, order',
    zones: '++id, order',
    tests: '++id, blockKey, manifestationId, zoneId, order',
    protocols: '++id, testId',
    variables: '++id, testId, manifestationId, order',
    formulaHistory: '++id, variableId',
  });
  // Esquema 4 (fase 3): sesiones (una fila por jugador, test, fecha y hora; el valor de cada lado y las repeticiones van dentro, D8),
  // lotes de importación y mapeos de columnas guardados. «synthetic» vale 1 solo en los registros sintéticos.
  db.version(4).stores({
    sessions: '++id, playerId, testId, date, batchId, synthetic',
    importBatches: '++id, createdAt, fileHash',
    importMappings: '++id, testId',
  });
  // Esquema 5 (fase 6g, D15): targets individuales (jugador + variable) y por defecto de posición (posición + variable). «synthetic» vale 1 solo en los sintéticos.
  db.version(5).stores({
    targets: '++id, variableId, playerId, positionId, synthetic',
  });
  // Esquema 6 (G6, D17): perfiles carga-velocidad (puntos carga/velocidad por jugador y fecha). «synthetic» vale 1 solo en los sintéticos.
  db.version(6).stores({
    fvProfiles: '++id, playerId, date, synthetic',
  });
  // Esquema 7 (15/11/2026): configuración del rack de los iso-push por jugador. Es un registro permanente (uno por jugador), sin fecha ni historial.
  db.version(7).stores({
    isoRack: '++id, playerId',
  });
  // Esquema 8 (26/11/2026): se retiran los targets del dashboard por decisión del usuario, con sus datos. `targets: null` borra la tabla entera al
  // subir de esquema; no toca ninguna otra. Es permanente: solo se recupera restaurando una copia de seguridad anterior a esta versión.
  db.version(8).stores({
    targets: null,
  });
  // Esquema 9 (5/12/2026): copias automáticas. Antes de cada importación se guarda aquí una copia COMPLETA de la base, comprimida, para poder
  // deshacerla de un clic. Va en su propia tabla y está en NON_BACKUP_TABLES por dos motivos que no son opcionales:
  //   · si entrara en la copia, cada copia contendría las anteriores y crecerían una encima de otra;
  //   · si `restoreBackup` la vaciara, al deshacer una importación desaparecería la lista de copias, incluida la que se acaba de hacer para poder
  //     deshacer el propio deshacer. Quedarías sin red justo en el momento de usarla.
  db.version(9).stores({
    copiasAuto: '++id, createdAt',
  });
  // Esquema 10 (12/12/2026): «Specific Intervention Proposal». Una fila por jugador con el texto que él escribe para cada cualidad. La clave primaria
  // es `playerId` —una propuesta por jugador, no un historial—, y por eso esta tabla NO entra en `PLAYER_TABLES`: ese bucle unifica fichas moviendo
  // registros con `modify({ playerId })`, y mover una clave primaria no se puede. El borrado y la unificación se tratan a mano en `jugadores.js`.
  // Entra en las copias de seguridad sola, porque `backup.js` enumera todas las tablas menos las de NON_BACKUP_TABLES.
  db.version(10).stores({
    intervencion: 'playerId',
  });

  // 15/12/2026, pedido del usuario: «activo/inactivo» pasa a ser «season: actual/previous». El nombre viejo no decía lo que el usuario necesita
  // («con quién trabajo hoy») y la marca no se usaba. La conversión es directa —un inactivo es alguien de una temporada anterior— y entra aquí para
  // que una base que ya existe quede convertida sin que el usuario tenga que tocar nada. `dorsal` nace vacío: es el orden de impresión que pidió.
  // El campo `active` se deja escrito en los registros antiguos, pero ya no lo lee nadie: así una base restaurada de una copia vieja no se rompe.
  db.version(11).stores({}).upgrade(async (tx) => {
    await tx.table('players').toCollection().modify((p) => {
      if (p.season === undefined) p.season = p.active === false ? 'previous' : 'actual';
      if (p.dorsal === undefined) p.dorsal = null;
    });
  });
  return db;
}

// Abre la base. Si el navegador no puede subirla de esquema porque hay OTRA pestaña del dashboard abierta con el esquema anterior, `db.open()` se queda
// esperando para siempre y la pantalla se queda en «Cargando…» sin ningún error (16/11/2026: le pasó al usuario al actualizar al esquema 7).
// Por eso: 1) se avisa en cuanto IndexedDB dice que está bloqueada, 2) esta pestaña se aparta sola (cierra su conexión) cuando otra actualiza el esquema,
// y 3) si a los 4 segundos sigue sin abrir, se levanta un error con instrucciones en vez de dejar la pantalla colgada.
export class BaseBloqueadaError extends Error {
  constructor() {
    super('Hay otra pestaña o ventana del dashboard abierta con la versión anterior, y el navegador no puede actualizar la base mientras siga abierta. Cierra las demás pestañas del dashboard y vuelve a cargar esta. No se ha perdido ningún dato.');
    this.name = 'BaseBloqueadaError';
    this.bloqueada = true;
  }
}

export async function initDb(db) {
  let avisar = null;
  // IndexedDB avisa en cuanto el bloqueo ocurre, así que NO hace falta un tiempo de espera: una base grande puede tardar en abrir sin estar bloqueada,
  // y cortar por tiempo sería peor (abortaría una migración en curso). Se corre la carrera entre abrir y el aviso de bloqueo.
  const bloqueo = new Promise((_, no) => { avisar = () => no(new BaseBloqueadaError()); });
  db.on('blocked', () => avisar());
  // Otra pestaña quiere subir el esquema: esta cierra su conexión para no bloquearla. Al recargar, esta pestaña abrirá ya el esquema nuevo.
  db.on('versionchange', () => { try { db.close(); } catch { /* ya estaba cerrada */ } });
  try {
    await Promise.race([db.open(), bloqueo]);
  } catch (e) {
    if (e?.bloqueada || /blocked/i.test(e?.name ?? '')) throw new BaseBloqueadaError();
    throw e;
  }
  if (!(await db.meta.get('createdAt'))) {
    await db.meta.put({ key: 'createdAt', value: new Date().toISOString() });
    await audit(db, 'base-creada', { versionApp: APP_VERSION, versionEsquema: db.verno });
  }
  return db;
}

// ---- Estado local del navegador (no se incluye en las copias) ----
export const getLocal = async (db, key) => (await db.local.get(key))?.value;
export const setLocal = (db, key, value) => db.local.put({ key, value });

// ---- Ajustes definidos por el usuario ----
export const getSetting = async (db, key) => (await db.settings.get(key))?.value;
export async function setSetting(db, key, value) {
  await db.settings.put({ key, value, definedByUser: true, updatedAt: new Date().toISOString() });
  await audit(db, 'ajuste-modificado', { clave: key });
}
export async function clearSetting(db, key) {
  await db.settings.delete(key);
  await audit(db, 'ajuste-eliminado', { clave: key });
}

// ---- Auditoría: acción, alcance y recuentos; nunca valores de datos eliminados ----
export function audit(db, action, scope = {}, reason = '') {
  return db.auditLog.add({ timestamp: new Date().toISOString(), action, scope, reason });
}

// ---- Almacenamiento del navegador ----
export async function requestPersistence(db) {
  const out = { disponible: !!navigator.storage?.persist, comprobadoEl: new Date().toISOString() };
  if (out.disponible) {
    out.antes = await navigator.storage.persisted();
    out.respuesta = out.antes ? true : await navigator.storage.persist();
    out.persistente = await navigator.storage.persisted();
  } else {
    out.persistente = false;
  }
  await setLocal(db, 'persistence', out);
  return out;
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  const e = await navigator.storage.estimate();
  return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
}
