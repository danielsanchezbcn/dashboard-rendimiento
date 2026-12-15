// «Specific Intervention Proposal» (12/12/2026). Lo que se vigila aquí:
//   · que las filas salgan del CATÁLOGO y no de una lista escrita a mano, con «Movement Profile» fijo delante;
//   · que la clave de cada fila sea el ID de la manifestación, para que renombrarla NO pierda el texto que el usuario escribió;
//   · que el troceado de negritas no se coma texto y que, con un asterisco suelto, devuelva la línea tal cual en vez de adivinar;
//   · que el color de cada cualidad sea el medido en sus imágenes, incluido el naranja de Explosive que viene del diagrama de Venn;
//   · que guardar no deje filas vacías y que la auditoría no guarde el texto.
import { filasIntervencion, trocearNegritas, partesEtiqueta, colorDe, guardarIntervencion, leerIntervencion, fusionarIntervencion,
  COLOR_SIN_ASIGNAR, CLAVE_MOVIMIENTO, TITULO_MOVIMIENTO, lineasDeficit, textosAutomaticos, aplicaAutomatico } from './intervencion.js';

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

// ---------- Botón «automate» (15/12/2026, pedido del usuario) ----------
// Lo que se protege: que cada hallazgo caiga en la fila de la manifestación de SU TEST, que el texto suyo no se pise nunca, y que una fila sin
// déficits no se rellene con relleno. Los déficits no se recalculan aquí: llegan del mismo cálculo que pinta la pestaña Déficits.
{
  const man = (id, name, order) => ({ id, name, blockKey: 'fuerza', order, archived: false });
  const cat = { manifestations: [man(1, 'Max Isometric Strength', 1), man(2, 'Reactive Strength', 2)],
    tests: [{ id: 10, name: 'Hip iso-push', manifestationId: 1 }, { id: 11, name: 'Drop Jump', manifestationId: 2 }] };
  const tHip = cat.tests[0], tDj = cat.tests[1];
  const fv = (test, name, side, p) => ({ tipo: 'valor', test, variable: { name }, side, ev: { percentilePerf: p } });

  const l1 = lineasDeficit({ filas: [fv(tHip, 'Force at 100 ms', 'R', 19)] });
  check('un déficit va a la manifestación de su test', l1.length === 1 && l1[0].manifestationId === 1, JSON.stringify(l1));
  check('y la línea lleva test, variable, lado y percentil', l1[0].texto === 'Hip iso-push · Force at 100 ms (R): P19', l1[0].texto);
  check('sin lado no se inventa ninguno', lineasDeficit({ filas: [fv(tHip, 'Peak Force', null, 9)] })[0].texto === 'Hip iso-push · Peak Force: P9');

  const asim = lineasDeficit({ filas: [{ tipo: 'asimetria', test: tDj, variable: { name: 'RSI' }, value: 13.2, unit: '%', ev: { banda: 'high' } }] });
  check('una asimetría dice que lo es, con su magnitud y su grado', asim[0].texto === 'Drop Jump · RSI asymmetry: 13,2 % (HIGH)', asim[0].texto);

  const hip = lineasDeficit({ hipDef: { filas: [{ variable: { name: 'Flexion' }, side: 'L', etiqueta: 'Below normal' }] }, hipTest: tHip });
  check('un hallazgo clínico de cadera entra con su etiqueta', hip[0].texto === 'Hip iso-push · Flexion (L): Below normal', hip[0].texto);

  const nme = lineasDeficit({ asimNme: [{ test: tHip, filas: [{ variable: { name: 'Hip IR' }, diferencia: 7.5, unidad: '°' }] }] });
  check('una asimetría de NME entra como diferencia entre piernas', /between-leg difference 7,5 °/.test(nme[0].texto), nme[0].texto);

  check('un hallazgo sin test no se cuela en ninguna fila', lineasDeficit({ filas: [fv(null, 'X', 'L', 3)] }).length === 0);

  // De líneas a filas del cuadro.
  const prop = textosAutomaticos({ filas: [fv(tHip, 'Force at 100 ms', 'R', 19), fv(tHip, 'Peak Force', 'L', 24), fv(tDj, 'RSI', null, 12)] }, cat);
  check('las filas se llenan por manifestación', Object.keys(prop).sort().join(',') === 'm1,m2', Object.keys(prop).join(','));
  check('con una línea por hallazgo', prop.m1.split('\n').length === 2, JSON.stringify(prop.m1));
  check('una manifestación sin déficits no aparece', !('movement' in prop), Object.keys(prop).join(','));
  check('el mismo hallazgo por dos caminos se escribe una vez',
    textosAutomaticos({ filas: [fv(tHip, 'Peak Force', 'L', 24), fv(tHip, 'Peak Force', 'L', 24)] }, cat).m1.split('\n').length === 1);

  // Y la regla que el usuario pidió: solo se rellena lo vacío.
  const mio = { m1: 'Lo que yo escribí', movement: '  ' };
  const { textos, tocadas } = aplicaAutomatico(mio, { m1: 'propuesta', m2: 'propuesta 2', movement: 'propuesta 3' });
  check('una fila con texto propio NO se pisa', textos.m1 === 'Lo que yo escribí', textos.m1);
  check('una fila vacía se rellena', textos.m2 === 'propuesta 2');
  check('una fila con solo espacios cuenta como vacía', textos.movement === 'propuesta 3', textos.movement);
  check('se informa de qué filas se han tocado', tocadas.sort().join(',') === 'm2,movement', tocadas.join(','));
  check('sin propuesta no se toca nada', aplicaAutomatico(mio, {}).tocadas.length === 0);
}

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
