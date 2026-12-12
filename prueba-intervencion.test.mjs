// «Specific Intervention Proposal» (12/12/2026). Lo que se vigila aquí:
//   · que las filas salgan del CATÁLOGO y no de una lista escrita a mano, con «Movement Profile» fijo delante;
//   · que la clave de cada fila sea el ID de la manifestación, para que renombrarla NO pierda el texto que el usuario escribió;
//   · que el troceado de negritas no se coma texto y que, con un asterisco suelto, devuelva la línea tal cual en vez de adivinar;
//   · que el color de cada cualidad sea el medido en sus imágenes, incluido el naranja de Explosive que viene del diagrama de Venn;
//   · que guardar no deje filas vacías y que la auditoría no guarde el texto.
import { filasIntervencion, trocearNegritas, partesEtiqueta, colorDe, guardarIntervencion, leerIntervencion, fusionarIntervencion,
  COLOR_SIN_ASIGNAR, CLAVE_MOVIMIENTO, TITULO_MOVIMIENTO } from './intervencion.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Filas a partir del catálogo -----------------------------------------------------------------------------------------------------------
const CAT = {
  manifestations: [
    { id: 4, name: 'Reactive Strength', blockKey: 'fuerza', order: 4 },
    { id: 1, name: 'Max Isometric Strength', blockKey: 'fuerza', order: 1 },
    { id: 5, name: 'Explosive Strength', blockKey: 'fuerza', order: 5 },
    { id: 2, name: 'Heavy Dynamic Strength', blockKey: 'fuerza', order: 2 },
    { id: 3, name: 'Fast Dynamic Strength', blockKey: 'fuerza', order: 3 },
    { id: 9, name: 'Jurdan Test', blockKey: 'nme', order: 1 },
    { id: 10, name: 'Retirada', blockKey: 'fuerza', order: 6, archived: true },
  ],
};
const filas = filasIntervencion(CAT);
check('seis filas: Movement Profile y las cinco manifestaciones de fuerza', filas.length === 6, String(filas.length));
check('Movement Profile va la primera y es fija', filas[0].clave === CLAVE_MOVIMIENTO && filas[0].nombre === TITULO_MOVIMIENTO);
check('las manifestaciones van en el orden del catálogo', filas.slice(1).map((f) => f.nombre).join('|')
  === 'Max Isometric Strength|Heavy Dynamic Strength|Fast Dynamic Strength|Reactive Strength|Explosive Strength', filas.map((f) => f.nombre).join('|'));
check('las manifestaciones de NME no entran', !filas.some((f) => f.nombre === 'Jurdan Test'));
check('una manifestación archivada no entra', !filas.some((f) => f.nombre === 'Retirada'));
// La clave es el ID: es lo que permite renombrar una manifestación sin perder el texto escrito.
check('la clave de cada fila es el ID de la manifestación', filas[1].clave === 'm1' && filas[5].clave === 'm5', filas[1].clave);
const renombrado = filasIntervencion({ manifestations: [{ id: 1, name: 'Maximal Isometric Strength', blockKey: 'fuerza', order: 1 }] });
check('renombrar la manifestación NO cambia su clave', renombrado[1].clave === 'm1', renombrado[1].clave);
check('sin catálogo, al menos sale la fila de movimiento', filasIntervencion(null).length === 1);

// ---- Colores: los medidos en sus imágenes --------------------------------------------------------------------------------------------------
check('Maximal Isometric es el salmón del informe', colorDe('Max Isometric Strength') === '#f06366', colorDe('Max Isometric Strength'));
check('el mismo color con el nombre largo del informe', colorDe('Maximal Isometric Strength') === '#f06366');
check('Heavy Dynamic es el verde', colorDe('Heavy Dynamic Strength') === '#7fbf98');
check('Fast Dynamic es el lavanda', colorDe('Fast Dynamic Strength') === '#bda4c9');
check('Reactive es el azul claro', colorDe('Reactive Strength') === '#93c9e6');
// Explosive no está en el cuadro del informe: su naranja viene del diagrama de Venn del usuario.
check('Explosive es el naranja del diagrama de Venn', colorDe('Explosive Strength') === '#e6b173', colorDe('Explosive Strength'));
check('el naranja de Explosive NO es el de las asimetrías', colorDe('Explosive Strength').toLowerCase() !== '#fc912f');
check('una manifestación nueva sale en gris, no repite color', colorDe('Lo que sea') === COLOR_SIN_ASIGNAR);
check('el color no depende de mayúsculas ni de espacios sobrantes', colorDe('  REACTIVE strength ') === '#93c9e6');

// ---- Etiqueta en dos tonos ------------------------------------------------------------------------------------------------------------------
check('la última palabra se separa: MAX ISOMETRIC + STRENGTH', partesEtiqueta('Max Isometric Strength').principal === 'MAX ISOMETRIC'
  && partesEtiqueta('Max Isometric Strength').cola === 'STRENGTH');
check('MOVEMENT + PROFILE', partesEtiqueta('Movement Profile').principal === 'MOVEMENT' && partesEtiqueta('Movement Profile').cola === 'PROFILE');
check('un nombre de una sola palabra no deja cola', partesEtiqueta('Potencia').cola === '');

// ---- Negritas con asteriscos -----------------------------------------------------------------------------------------------------------------
const uno = trocearNegritas('El perfil hace esencial el **MANTENIMIENTO** de rangos.')[0];
check('una negrita en medio: tres trozos', uno.length === 3, JSON.stringify(uno));
check('el trozo marcado es el que iba entre asteriscos', uno[1].fuerte === true && uno[1].t === 'MANTENIMIENTO', JSON.stringify(uno[1]));
check('los otros trozos no van en negrita', uno[0].fuerte === false && uno[2].fuerte === false);
check('no se pierde ni una letra', uno.map((p) => p.t).join('') === 'El perfil hace esencial el MANTENIMIENTO de rangos.');
const dos = trocearNegritas('**RANGOS EXTERNOS** y **RFD**')[0];
check('dos negritas en la misma línea', dos.filter((p) => p.fuerte).map((p) => p.t).join('|') === 'RANGOS EXTERNOS|RFD', JSON.stringify(dos));
// Un asterisco suelto: se enseña la línea tal cual, con sus asteriscos, para que se vea el fallo.
const impar = trocearNegritas('Falta cerrar **aquí')[0];
check('con los asteriscos sin emparejar, la línea sale tal cual', impar.length === 1 && impar[0].t === 'Falta cerrar **aquí' && !impar[0].fuerte,
  JSON.stringify(impar));
check('cada salto de línea es una línea', trocearNegritas('uno\ndos\ntres').length === 3);
check('el texto vacío no revienta', trocearNegritas('').length === 1 && trocearNegritas(null)[0][0].t === '');
check('el troceado devuelve texto, nunca marcado', trocearNegritas('<b>no</b> soy html')[0][0].t === '<b>no</b> soy html');

// ---- Guardado, borrado y fusión (con una base de mentira) ------------------------------------------------------------------------------------
function baseFalsa() {
  const filas = new Map();
  const audits = [];
  return {
    audits,
    intervencion: {
      get: async (id) => filas.get(id) ?? undefined,
      put: async (r) => { filas.set(r.playerId, r); },
      delete: async (id) => { filas.delete(id); },
    },
    auditLog: { add: async (r) => { audits.push(r); } },
    _filas: filas,
  };
}
const db = baseFalsa();
await guardarIntervencion(db, 7, { movement: '  Línea con espacios  ', m1: '', m2: 'Texto bueno' });
const leido = await leerIntervencion(db, 7);
check('se guarda recortado y sin las filas vacías', JSON.stringify(leido.textos) === JSON.stringify({ movement: 'Línea con espacios', m2: 'Texto bueno' }),
  JSON.stringify(leido.textos));
check('se guarda la fecha de modificación', typeof leido.updatedAt === 'string' && leido.updatedAt.length > 10);
// La auditoría registra que hubo cambio, pero no el texto: es una valoración del jugador.
const ultima = db.audits[db.audits.length - 1];
check('la auditoría no guarda el texto', !JSON.stringify(ultima).includes('Texto bueno'), JSON.stringify(ultima));
check('la auditoría sí dice cuántas filas', JSON.stringify(ultima).includes('"filas":2'), JSON.stringify(ultima));
await guardarIntervencion(db, 7, { movement: '   ', m2: '' });
check('si se borra todo el texto, no queda fila del jugador', db._filas.has(7) === false);
let errorSinJugador = null;
try { await guardarIntervencion(db, null, { movement: 'x' }); } catch (e) { errorSinJugador = e.message; }
check('sin jugador no se guarda nada', errorSinJugador !== null, String(errorSinJugador));

// Unificar fichas: lo que ya tiene la que se conserva manda; lo que le falta, lo hereda de la que se elimina.
const db2 = baseFalsa();
await guardarIntervencion(db2, 1, { movement: 'de la que se queda' });
await guardarIntervencion(db2, 2, { movement: 'de la que se va', m3: 'solo la tenía la que se va' });
await fusionarIntervencion(db2, 1, 2);
const fus = await leerIntervencion(db2, 1);
check('al unificar no se pisa el texto que ya había', fus.textos.movement === 'de la que se queda', fus.textos.movement);
check('al unificar se hereda la fila que faltaba', fus.textos.m3 === 'solo la tenía la que se va');
check('la ficha eliminada se queda sin fila', db2._filas.has(2) === false);
const db3 = baseFalsa();
await guardarIntervencion(db3, 2, { movement: 'texto' });
await fusionarIntervencion(db3, 1, 2);
check('si la que se conserva no tenía nada, se queda con todo', (await leerIntervencion(db3, 1)).textos.movement === 'texto');

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
