// lectura-base.js — leer una vez las tablas que casi todas las pantallas necesitan (28/12/2026).
//
// QUÉ ES Y QUÉ NO ES. Esto NO es una capa de datos. Se midió el 28/12/2026 si valía la pena construir una —45 módulos abren la base por su cuenta—
// y la respuesta fue que no: abrir una pantalla cuesta ~1 s con la base real, de los cuales ~1 s es coste FIJO (arranque, catálogo, dibujado) y
// solo ~85 ms por cada 1.000 sesiones. Cuadruplicar los datos multiplica el tiempo por 1,66, no por 4. Tocar 45 módulos para ganar unos cientos de
// milisegundos es mal negocio, y queda escrito para que a nadie le vuelva a parecer buena idea sin medirlo antes.
//
// Lo que SÍ salía rentable era una cosa concreta: la pestaña Déficits leía la base ENTERA DOS VECES, una para sus propios déficits y otra para el
// bloque del COMPOSITE que se le añadió el 27/12/2026. Eso no es arquitectura, es un descuido con un coste que crece con los datos. Esta función
// existe para que los dos cargadores de esa pantalla compartan una sola lectura.
//
// Por eso es pequeña y aburrida a propósito: una función, sin caché, sin estado y sin invalidación. Una caché viva tendría que saber cuándo los
// datos han cambiado, y equivocarse en eso significa enseñar números viejos, que es mucho peor que tardar 140 ms más.
import { listCatalog } from './catalogo.js';
import { listPositions } from './posiciones.js';
import { getSetting } from './db.js';
import { withReferenceWeights } from './relaciones.js';
import { MIN_N_DEFAULT } from './percentiles.js';

/**
 * Las seis lecturas que comparten los cargadores de Déficits y del COMPOSITE, en una sola pasada.
 *
 * Quien la llame puede pasar el resultado a los dos cargadores; quien no la llame no cambia en nada, porque los dos siguen sabiendo leer por su
 * cuenta. Esa compatibilidad es deliberada: el botón de automatizar de la propuesta de intervención usa `cargarDatosDeficits` sin nada más, y no
 * tiene por qué enterarse de esto.
 */
export async function leerBase(db) {
  const catalog = await listCatalog(db);
  const [allSessions, players, records, positions, mn, anthropometry] = await Promise.all([
    db.sessions.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.anthropometry.toArray(),
  ]);
  const minN = Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT;
  return { catalog, allSessions, players, records, positions, minN, anthropometry, anth: withReferenceWeights(anthropometry, players) };
}
