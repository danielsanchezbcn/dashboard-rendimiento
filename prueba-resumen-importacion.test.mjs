// Pruebas del texto que resume QUÉ VA A PASAR al guardar una importación (3/12/2026). Existe este fichero porque ahí entró un fallo: el recuento
// solo contaba las sesiones que se CREAN, y con 475 conflictos puestos en «completar» la pantalla decía «0 sesiones se guardarán» mientras 475
// sesiones estaban a punto de cambiar. Lógica pura, sin navegador.
import { resumenAcciones, OPCIONES_CONFLICTO, ACCIONES_COMPLETAR, NOTA_COMPLETAR } from './pages-importar.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const conf = (n) => Array.from({ length: n }, (_, i) => ({ key: `k${i}` }));
const todas = (lista, v) => Object.fromEntries(lista.map((s) => [s.key, v]));

// ---------- El caso que motivó el arreglo
{
  const conflicts = conf(475);
  const r = resumenAcciones({ counts: { nuevas: 0 }, conflicts, choices: todas(conflicts, 'completar') });
  check('475 conflictos en «completar»: NO dice que se guarden 0 sesiones', !/^0 sesiones nuevas/.test(r.acciones.join(' · ')), r.acciones.join(' · '));
  check('475 conflictos en «completar»: dice que se completan 475 sesiones ya guardadas', r.acciones.join(' · ') === '475 sesiones ya guardadas se completarán', r.acciones.join(' · '));
  check('475 conflictos en «completar»: se marca que hay cambios sobre lo ya guardado', r.cambios === 475 && r.completa === 475 && r.creates === 0);
}

// ---------- Sin nada que cambiar, el texto de siempre
{
  const r = resumenAcciones({ counts: { nuevas: 12 }, conflicts: conf(3) });
  check('conflictos sin decidir (omitir por defecto): solo cuenta las sesiones nuevas', r.acciones.join(' · ') === '12 sesiones nuevas se guardarán' && r.cambios === 0, r.acciones.join(' · '));
  const r0 = resumenAcciones({ counts: { nuevas: 0 } });
  check('sin nada que hacer, lo dice en lugar de callarse', r0.acciones.join(' · ') === '0 sesiones nuevas se guardarán' && r0.cambios === 0, r0.acciones.join(' · '));
  const r1 = resumenAcciones({ counts: { nuevas: 1 } });
  check('singular bien escrito', r1.acciones.join(' · ') === '1 sesión nueva se guardará', r1.acciones.join(' · '));
}

// ---------- Mezclas: cada acción se cuenta por separado
{
  const conflicts = conf(10);
  const choices = { ...todas(conflicts, 'omitir'), k0: 'completar', k1: 'completar-faltan', k2: 'reemplazar', k3: 'nueva', k4: 'nueva' };
  const r = resumenAcciones({ counts: { nuevas: 5, ampliadas: 2 }, conflicts, choices });
  check('mezcla: las nuevas suman las del plan y los conflictos guardados como nueva', r.creates === 7, String(r.creates));
  check('mezcla: las dos variantes de completar cuentan juntas', r.completa === 2, String(r.completa));
  check('mezcla: reemplazar se cuenta aparte, porque borra', r.reemplaza === 1, String(r.reemplaza));
  check('mezcla: las ampliables del plan también son cambios sobre lo guardado', r.ampliadas === 2 && r.cambios === 5, JSON.stringify({ ampliadas: r.ampliadas, cambios: r.cambios }));
  check('mezcla: el texto nombra las cuatro cosas, en orden', r.acciones.join(' · ') === '7 sesiones nuevas se guardarán · 2 sesiones ya guardadas se completarán · 2 sesiones se completarán con las variables que les faltaban · 1 sesión se reemplazará por completo', r.acciones.join(' · '));
}

// ---------- Las repetidas forzadas también se guardan
{
  const repes = [{ key: 'r1' }, { key: 'r2' }];
  const r = resumenAcciones({ counts: { nuevas: 0 }, repes, repeChoices: { r1: 'nueva' } });
  check('una medición repetida forzada cuenta como sesión nueva', r.creates === 1, String(r.creates));
}

// ---------- Las opciones que se ofrecen
{
  const claves = OPCIONES_CONFLICTO.map(([v]) => v);
  check('se ofrecen las cinco acciones y «omitir» es la primera (el valor por defecto)', claves.length === 5 && claves[0] === 'omitir', claves.join('|'));
  check('las dos de completar están, y son las que la lógica reconoce', ACCIONES_COMPLETAR.every((v) => claves.includes(v)) && ACCIONES_COMPLETAR.length === 2, ACCIONES_COMPLETAR.join('|'));
  check('«completar» va antes que «reemplazar»: es la opción segura y debe leerse primero', claves.indexOf('completar') < claves.indexOf('reemplazar'));
  check('cada opción tiene su texto para la pantalla', OPCIONES_CONFLICTO.every(([, n]) => typeof n === 'string' && n.length > 10));
  check('la nota explica que completar conserva y reemplazar borra', /conservan SIEMPRE/.test(NOTA_COMPLETAR) && /borra/.test(NOTA_COMPLETAR));
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
