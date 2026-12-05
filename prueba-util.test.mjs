// prueba-util.test.mjs — el parseo de números y el formato, que hasta la auditoría del 5/12/2026 no tenían ninguna prueba (5/12/2026).
//
// `aNumero` sustituye a TRES copias que se habían desviado entre sí, y una de ellas devolvía **0 para una celda vacía**: un dato inventado donde
// no hay dato. Esta prueba fija el contrato para que no vuelva a pasar, y deja por escrito la ambigüedad que NO se resuelve (el «1.234»).
import * as U from './util.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

// ---------- Lo que de verdad motivó el cambio ----------
// VACÍO NO ES CERO. Una de las tres copias devolvía 0 aquí, y un 0 en un peso o en un ángulo es un dato falso que nadie detecta.
check('una celda vacía devuelve «no hay valor», no cero', U.aNumero('') === null && U.aNumero('   ') === null && U.aNumero(null) === null && U.aNumero(undefined) === null,
  JSON.stringify([U.aNumero(''), U.aNumero('   '), U.aNumero(null), U.aNumero(undefined)]));
check('cero escrito a propósito SÍ es cero', U.aNumero('0') === 0 && U.aNumero(0) === 0);
check('«no hay valor» y «cero» se distinguen', U.aNumero('') !== U.aNumero('0'));

// ---------- Números ----------
check('coma decimal, como se escribe en España', U.aNumero('72,5') === 72.5);
check('punto decimal, como lo exportan los aparatos', U.aNumero('72.5') === 72.5);
check('con espacios alrededor', U.aNumero('  72,5  ') === 72.5);
check('negativos', U.aNumero('-0,4') === -0.4 && U.aNumero(-38) === -38);
check('un número ya numérico pasa tal cual', U.aNumero(1234.56) === 1234.56);

// ---------- Lo que NO es un número: falla ruidosamente ----------
for (const malo of ['—', 'abc', '72,5 kg', '1 234,5', '1.234,56', '12,3,4', {}]) {
  const r = U.aNumero(malo);
  check(`«${typeof malo === 'object' ? JSON.stringify(malo) : malo}» no se cuela como número`, Number.isNaN(r), String(r));
}
// Decisión escrita, no accidente: lo que al convertirlo a texto queda en blanco cuenta como «no hay valor». Un array vacío es ese caso. Quien
// llama lo salta, que es el comportamiento seguro; devolver NaN no mejoraría nada y haría saltar avisos donde no hay dato que avisar.
check('lo que queda en blanco al convertirlo a texto cuenta como «no hay valor»', U.aNumero([]) === null, String(U.aNumero([])));
check('Infinity y NaN no pasan por números válidos', Number.isNaN(U.aNumero(Infinity)) && Number.isNaN(U.aNumero(NaN)) && Number.isNaN(U.aNumero(-Infinity)));

// ---------- La ambigüedad que se deja a propósito, por escrito ----------
// «1.234» podrían ser mil doscientos treinta y cuatro (separador de miles) o 1,234 (decimal). Se interpreta como decimal, que es lo que hacían
// las tres copias. Cambiarlo alteraría en silencio tres pantallas. Para los ficheros importados, parseNumberCell SÍ detecta el separador de
// miles y avisa, que es donde el riesgo es real. Esto queda escrito para que sea una decisión y no un descuido.
check('«1.234» se lee como decimal, no como separador de miles (decisión consciente)', U.aNumero('1.234') === 1.234, String(U.aNumero('1.234')));

// ---------- El formato ----------
check('nf no escribe nunca NaN', U.nf(NaN) === '—' && U.nf(Infinity) === '—' && U.nf(null) === '—' && U.nf(undefined) === '—',
  JSON.stringify([U.nf(NaN), U.nf(Infinity), U.nf(null), U.nf(undefined)]));
check('nf usa coma decimal', U.nf(72.5) === '72,5');
check('nf respeta los decimales pedidos', U.nf(72.567, 2) === '72,57' && U.nf(72.567, 0) === '73');
check('nf acepta un número en texto', U.nf('72.5') === '72,5');

// ---------- Los otros formateadores ----------
check('fmtMB da megas con coma', U.fmtMB(1572864) === '1,5 MB', U.fmtMB(1572864));
check('fmtDate sin fecha devuelve raya', U.fmtDate(null) === '—' && U.fmtDate('') === '—');
check('daysSince cuenta días hacia atrás', U.daysSince(new Date(Date.now() - 3 * 86400000).toISOString()) === 3, String(U.daysSince(new Date(Date.now() - 3 * 86400000).toISOString())));

console.log(failed ? `FALLOS: ${failed}` : 'TODO OK');
process.exit(failed ? 1 : 0);
