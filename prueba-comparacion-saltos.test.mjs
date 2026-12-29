// Pruebas de comparacion-saltos.js — «Compensation or capacity?» (4/12/2026). Lógica pura, sin navegador.
// Lo que se vigila aquí no es la aritmética (que es una resta y una z), sino las REGLAS DE LECTURA: que el veredicto no afirme más de lo que el
// patrón sostiene, que la pierna «baja» se decida por la dirección de la variable y no por el número menor, que las dos pruebas se comparen cada una
// con SU plantilla, y que los casos que el esquema original no nombraba —pierna contraria, dominancia sin déficit— tengan su salida propia.
import * as C from './comparacion-saltos.js';
import { bandasDe } from './cohen.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const cerca = (a, b, tol = 1e-9) => Number.isFinite(a) && Math.abs(a - b) <= tol;

// ---------- La asimetría, en la convención de VALD
{
  check('asimetría: (derecha − izquierda) ÷ el mayor, en porcentaje', cerca(C.asymmetryPct(80, 100), 20), String(C.asymmetryPct(80, 100)));
  check('asimetría: positiva a favor de la derecha, negativa a favor de la izquierda', C.asymmetryPct(80, 100) > 0 && C.asymmetryPct(100, 80) < 0);
  check('asimetría: dos piernas iguales dan cero', cerca(C.asymmetryPct(90, 90), 0));
  check('asimetría: es simétrica en magnitud al intercambiar las piernas', cerca(Math.abs(C.asymmetryPct(80, 100)), Math.abs(C.asymmetryPct(100, 80))));
  check('asimetría: sin una de las dos piernas no se inventa un valor', C.asymmetryPct(80, null) === null && C.asymmetryPct(undefined, 100) === null);
  check('asimetría: con las dos piernas a cero no se divide por cero', C.asymmetryPct(0, 0) === null);
  // Es LA MISMA función que usa el resto del dashboard, no una copia: una sola definición de la asimetría en todo el proyecto.
  const { asymmetryPct } = await import('./catalogo.js');
  check('asimetría: es exactamente la función del dashboard, no una copia con otra fórmula', C.asymmetryPct === asymmetryPct);
  // Dividir ambas piernas por el peso corporal NO cambia el porcentaje: por eso «PEAK LANDING FORCE / BM» del SL CMJ es comparable con la asimetría
  // que VALD calcula sobre los newtons del CMJ. Es exacto, no aproximado.
  check('asimetría: dividir las dos piernas por el mismo peso no cambia el porcentaje', cerca(C.asymmetryPct(800 / 75, 1000 / 75), C.asymmetryPct(800, 1000), 1e-12));
}

// ---------- La pierna baja, según la DIRECCIÓN de la variable
{
  const plantilla = [40, 44, 46, 48, 50, 52, 54, 56, 60]; // media 50
  const alto = C.nivelPiernaBaja({ L: 36, R: 60, valores: plantilla, direccion: 'higher' });
  check('pierna baja: con «más alto es mejor», la baja es la del valor MENOR', alto.lado === 'L' && alto.valor === 36, JSON.stringify({ lado: alto.lado, valor: alto.valor }));
  check('pierna baja: 36 con media 50 queda por debajo de la plantilla', alto.clave === 'bajo' && alto.z < 0, JSON.stringify({ clave: alto.clave, z: alto.z }));
  const bajo = C.nivelPiernaBaja({ L: 36, R: 60, valores: plantilla, direccion: 'lower' });
  check('pierna baja: con «más bajo es mejor», la baja es la del valor MAYOR', bajo.lado === 'R' && bajo.valor === 60, JSON.stringify({ lado: bajo.lado, valor: bajo.valor }));
  check('pierna baja: z se orienta para que negativo sea SIEMPRE peor, en las dos direcciones', alto.z < 0 && bajo.z < 0, JSON.stringify({ higher: alto.z, lower: bajo.z }));
  const medio = C.nivelPiernaBaja({ L: 49, R: 51, valores: plantilla, direccion: 'higher' });
  check('pierna baja: a menos de media SD de la media, se queda en «medio» y no se dramatiza', medio.clave === 'medio', JSON.stringify({ clave: medio.clave, z: medio.z }));
  const arriba = C.nivelPiernaBaja({ L: 62, R: 70, valores: plantilla, direccion: 'higher' });
  check('pierna baja: las dos piernas por encima de la plantilla se marcan como «alto»', arriba.clave === 'alto' && arriba.lado === 'L', JSON.stringify({ clave: arriba.clave, z: arriba.z }));
  const sinDir = C.nivelPiernaBaja({ L: 36, R: 60, valores: plantilla, direccion: null });
  check('pierna baja: sin dirección en el catálogo NO se decide cuál es la baja, y se dice por qué', sinDir.clave === null && /direction/.test(sinDir.razon ?? ''), JSON.stringify(sinDir.razon));
  const pocos = C.nivelPiernaBaja({ L: 36, R: 60, valores: [50], direccion: 'higher' });
  check('pierna baja: con un solo valor de plantilla no hay SD, y se dice', pocos.clave === null && /standard deviation/.test(pocos.razon ?? ''));
  const planos = C.nivelPiernaBaja({ L: 36, R: 60, valores: [50, 50, 50], direccion: 'higher' });
  check('pierna baja: con la plantilla toda igual la SD es 0 y no se clasifica', planos.clave === null && /standard deviation is 0/.test(planos.razon ?? ''));
  check('pierna baja: sin una de las dos piernas no se clasifica', C.nivelPiernaBaja({ L: 36, R: null, valores: plantilla }).clave === null);
}

// ---------- Los veredictos: una casilla por patrón, y ninguna que afirme de más
{
  const n = (clave, lado = 'L') => ({ clave, lado, z: clave === 'bajo' ? -1.4 : clave === 'alto' ? 1.4 : 0.1 });
  const v = (cmj, sl, nivel) => C.veredictoMedida({ cmj, sl, nivel });

  const ninguna = v({ pct: 3, banda: 'normal', lado: 'R' }, { pct: 4, banda: 'normal', lado: 'R' }, n('medio'));
  check('veredicto: sin nada apreciable en ninguna prueba → «sin asimetría apreciable»', ninguna.clave === 'ninguna' && /no asymmetry to interpret/.test(ninguna.lectura), ninguna.clave);

  const comp = v({ pct: 24, banda: 'alta', lado: 'L' }, { pct: 3, banda: 'normal', lado: 'R' }, n('medio'));
  check('veredicto: apreciable SOLO en el CMJ → «posible compensación»', comp.clave === 'compensacion', comp.clave);
  check('veredicto: la lectura de compensación explica el mecanismo y nombra la pierna', /produces when measured alone/.test(comp.lectura) && /left/.test(comp.lectura), comp.lectura);
  check('veredicto: el mecanismo se escribe en condicional, no como un hecho observado', /Consistent with/.test(comp.lectura) && !/\bThis is a compensation\b/.test(comp.lectura), comp.lectura);

  const cap = v({ pct: 3, banda: 'normal', lado: 'R' }, { pct: 22, banda: 'alta', lado: 'L' }, n('bajo', 'L'));
  check('veredicto: apreciable SOLO en el SL CMJ y con la pierna baja por debajo de la plantilla → «posible déficit de capacidad»', cap.clave === 'capacidad', cap.clave);
  check('veredicto: la lectura de capacidad dice que el bilateral lo enmascara', /masks/.test(cap.lectura), cap.lectura);

  // ESTA es la casilla que el esquema original no nombraba y que la objeción de Orishimo obliga a separar.
  const dom = v({ pct: 3, banda: 'normal', lado: 'R' }, { pct: 22, banda: 'alta', lado: 'L' }, n('alto', 'L'));
  check('veredicto: la misma asimetría unilateral, pero con la pierna baja POR ENCIMA de la plantilla → dominancia, NO déficit', dom.clave === 'dominancia', dom.clave);
  check('veredicto: la lectura de dominancia dice expresamente que no es un déficit', /and not a deficit/.test(dom.lectura) && /the low leg is not below La Liga/.test(dom.lectura), dom.lectura);
  check('veredicto: capacidad y dominancia se distinguen SOLO por el nivel de la pierna baja', cap.clave !== dom.clave, `${cap.clave} vs ${dom.clave}`);

  const sinNivel = v({ pct: 3, banda: 'normal', lado: 'R' }, { pct: 22, banda: 'alta', lado: 'L' }, { clave: null, razon: 'Hace falta más de un valor de plantilla.' });
  check('veredicto: si no se puede situar la pierna baja, NO se elige entre déficit y dominancia', sinNivel.clave === 'solo-unilateral' && /cannot be told apart/.test(sinNivel.lectura), sinNivel.lectura);

  const cons = v({ pct: 20, banda: 'alta', lado: 'L' }, { pct: 18, banda: 'alta', lado: 'L' }, n('bajo', 'L'));
  check('veredicto: apreciable en las DOS y misma pierna → «asimetría consistente»', cons.clave === 'consistente', cons.clave);
  check('veredicto: la lectura consistente nombra la pierna y dice que es el patrón más consistente', /left/.test(cons.lectura) && /most consistent/.test(cons.lectura), cons.lectura);

  const disc = v({ pct: 20, banda: 'alta', lado: 'L' }, { pct: -18, banda: 'alta', lado: 'R' }, n('bajo', 'R'));
  check('veredicto: apreciable en las dos pero piernas DISTINTAS → «discrepante»', disc.clave === 'discrepante', disc.clave);
  check('veredicto: lo discrepante NO se interpreta, y se pide repetir las medidas', /Not interpreted/.test(disc.lectura) && /repeated/.test(disc.lectura), disc.lectura);

  const sinSl = v({ pct: 20, banda: 'alta', lado: 'L' }, { pct: null, banda: null }, null);
  check('veredicto: sin SL CMJ no se concluye nada y se dice por qué', sinSl.clave === 'sin-sl' && /cannot be separated/.test(sinSl.lectura), sinSl.lectura);

  // 29/12/2026 — LAS DOS AUSENCIAS. Caso real de Unai Hernández: tenía SL CMJ, pero su sesión del 02/12/2026 vino sin dos variables, y el cuadro
  // le decía «No SL CMJ for this player», que es falso y le mandó a buscar un problema que no existía.
  {
    const soloC = { pct: 8, banda: 'alta', lado: 'R' };
    const sinTest = C.veredictoMedida({ cmj: soloC, sl: {}, nivel: null });
    const sinMedida = C.veredictoMedida({ cmj: soloC, sl: {}, nivel: null, sesionSl: { date: '2026-12-02' } });
    check('veredicto: si el jugador NO tiene SL CMJ, lo dice así', /No SL CMJ for this player/.test(sinTest.lectura), sinTest.lectura.slice(0, 60));
    check('veredicto: si tiene SL CMJ pero falta la medida, NO dice que no tenga el test', !/No SL CMJ for this player/.test(sinMedida.lectura), sinMedida.lectura.slice(0, 70));
    check('veredicto: y nombra la sesión en la que falta', /02\/12\/2026/.test(sinMedida.lectura), sinMedida.lectura.slice(0, 90));
    check('veredicto: las dos ausencias siguen siendo el mismo veredicto, no un hallazgo', sinTest.clave === 'sin-sl' && sinMedida.clave === 'sin-sl');
    check('veredicto: sin dato en ninguno de los dos tests se dice aparte', C.veredictoMedida({ cmj: {}, sl: {}, nivel: null, sesionSl: { date: '2026-12-02' } }).lectura === 'No data in either test.');
    check('el rótulo del veredicto ya no afirma que falte el test entero', C.VEREDICTOS.find((v) => v.clave === 'sin-sl').titulo === 'Not measured');
  }

  // MOD HIGH ya cuenta como apreciable: el umbral es media + 0,5 SD, no media + 1 SD.
  // La trampa que destaparon los datos reales del usuario: 13 % en el CMJ y 15,8 % en el SL CMJ se clasificaba (bien) como «compensación», porque
  // 13 % destaca entre los CMJ de la plantilla y 15,8 % no destaca entre los SL CMJ. Pero la frase daba a entender que el bruto del unilateral era
  // menor. Ahora, cuando el bruto va al revés que la clasificación, se dice expresamente.
  const trampa = v({ pct: 13, banda: 'mod-alta', lado: 'R' }, { pct: 15.8, banda: 'normal', lado: 'R' }, n('bajo', 'L'));
  check('veredicto: la clasificación por bandas NO cambia aunque el bruto del unilateral sea mayor', trampa.clave === 'compensacion', trampa.clave);
  check('veredicto: pero la lectura avisa de que en bruto el unilateral no es el menor, con los dos números', /in raw percentage the unilateral is not the smaller one/.test(trampa.lectura) && /13 %/.test(trampa.lectura) && /15,8 %/.test(trampa.lectura), trampa.lectura);
  check('veredicto: y explica por qué los brutos de las dos pruebas no son comparables', /are not comparable/.test(trampa.lectura));
  const limpia = v({ pct: 24, banda: 'alta', lado: 'L' }, { pct: 3, banda: 'normal', lado: 'L' }, n('medio'));
  check('veredicto: cuando el bruto SÍ acompaña a la clasificación, no se añade ningún aviso', limpia.clave === 'compensacion' && !/Note:/.test(limpia.lectura), limpia.lectura);
  const trampaCap = v({ pct: 16, banda: 'normal', lado: 'R' }, { pct: 12, banda: 'alta', lado: 'L' }, n('bajo', 'L'));
  check('veredicto: el mismo aviso existe al revés, para el déficit de capacidad', trampaCap.clave === 'capacidad' && /in raw percentage the unilateral is not the smaller one/.test(trampaCap.lectura), trampaCap.lectura);

  const mod = v({ pct: 9, banda: 'mod-alta', lado: 'R' }, { pct: 3, banda: 'normal', lado: 'R' }, n('medio'));
  check('veredicto: MOD HIGH ya cuenta como apreciable (el umbral es +0,5 SD, no +1 SD)', mod.clave === 'compensacion', mod.clave);
  // Y una NORMAL grande no: si la plantilla entera es asimétrica, un 12 % puede ser normal ahí.
  const normalGrande = v({ pct: 12, banda: 'normal', lado: 'R' }, { pct: 11, banda: 'normal', lado: 'R' }, n('bajo'));
  check('veredicto: una asimetría NORMAL no marca, por grande que sea el número (manda la banda, no el porcentaje)', normalGrande.clave === 'ninguna', normalGrande.clave);
}

// ---------- Ningún veredicto afirma en indicativo lo que no puede demostrar
{
  const claves = C.VEREDICTOS.map((v) => v.clave);
  check('están las ocho salidas posibles, sin repetir', new Set(claves).size === claves.length && claves.length === 8, claves.join(','));
  const condicional = ['compensacion', 'capacidad'];
  for (const c of condicional) {
    check(`el veredicto «${c}» se titula en condicional («posible»)`, /^possible/i.test(C.defVeredicto(c).titulo), C.defVeredicto(c).titulo);
  }
  check('cada veredicto tiene color salvo el de «sin dato», y el título siempre se escribe', C.VEREDICTOS.every((v) => typeof v.titulo === 'string' && v.titulo.length > 3) && C.defVeredicto('sin-sl').banda === null);
  check('los colores van de mejor a peor: verde para «sin asimetría», rojo para los dos patrones fuertes', C.defVeredicto('ninguna').banda === 'verde' && C.defVeredicto('capacidad').banda === 'rojo' && C.defVeredicto('consistente').banda === 'rojo');
}

// ---------- El cuadro entero
{
  const plantilla = [40, 44, 46, 48, 50, 52, 54, 56, 60];
  const fila = (clave, cmj, L, R) => ({ clave, cmj, sl: { L, R, pct: C.asymmetryPct(L, R), lado: C.asymmetryPct(L, R) > 0 ? 'R' : 'L', banda: Math.abs(C.asymmetryPct(L, R)) > 10 ? 'alta' : 'normal' }, valoresPlantillaSl: plantilla, direccion: 'higher' });
  const r = C.compararSaltos({ filas: [
    fila('a', { pct: 24, banda: 'alta', lado: 'L' }, 50, 51),        // solo CMJ → compensación
    fila('b', { pct: 2, banda: 'normal', lado: 'R' }, 36, 60),       // solo SL, pierna baja hundida → capacidad
    fila('c', { pct: 2, banda: 'normal', lado: 'R' }, 62, 78),       // solo SL, las dos por encima → dominancia
    fila('d', { pct: 20, banda: 'alta', lado: 'R' }, 36, 60),        // las dos y misma pierna: con L=36 y R=60 el SL va hacia la DERECHA → consistente
    fila('e', { pct: 20, banda: 'alta', lado: 'L' }, 36, 60),        // las dos, pero el CMJ hacia la izquierda y el SL hacia la derecha → discrepante
    fila('f', { pct: 2, banda: 'normal', lado: 'R' }, 50, 51),       // nada
  ] });
  check('cuadro: una fila por medida, con su veredicto', r.filas.length === 6 && r.filas.map((x) => x.clave).join(',') === 'compensacion,capacidad,dominancia,consistente,discrepante,ninguna', r.filas.map((x) => x.clave).join(','));
  check('cuadro: cuenta cada patrón por separado', r.compensacion === 1 && r.capacidad === 1 && r.dominancia === 1 && r.consistente === 1 && r.discrepante === 1 && r.ninguna === 1);
  check('cuadro: cuenta cuántas medidas tienen SL CMJ con el que comparar', r.conSl === 6, String(r.conSl));
  check('cuadro: cada fila lleva el nivel de la pierna baja calculado', r.filas.every((x) => x.nivel && 'clave' in x.nivel));
  const res = C.resumenComparacion(r);
  check('resumen: nombra los patrones encontrados y cuántos hay de cada uno', /capacity deficit/.test(res) && /compensation/.test(res) && /different legs/.test(res) && /6 measures/.test(res), res);
  check('resumen: no usa el indicativo («es un déficit»), sino «compatible»', !/\bis a deficit\b/.test(res));

  const sinNada = C.compararSaltos({ filas: [fila('f', { pct: 2, banda: 'normal', lado: 'R' }, 50, 51)] });
  check('resumen: si no hay nada apreciable lo dice sin adornos', /None of the 1 measures/.test(C.resumenComparacion(sinNada)), C.resumenComparacion(sinNada));
  const sinSl = C.compararSaltos({ filas: [{ clave: 'a', cmj: { pct: 24, banda: 'alta', lado: 'L' }, sl: {}, valoresPlantillaSl: [], direccion: 'higher' }] });
  check('resumen: sin SL CMJ lo dice y no concluye', sinSl.conSl === 0 && /has no SL CMJ/.test(C.resumenComparacion(sinSl)), C.resumenComparacion(sinSl));
  check('resumen: sin filas no revienta', C.resumenComparacion({ filas: [] }) === 'No measures to compare.' && C.resumenComparacion(null) === 'No measures to compare.');
}

// ---------- Emparejar las dos sesiones
{
  // 4/12/2026 — YA NO HAY TOPE. Lo pidió el usuario y es lo correcto: «no siempre voy a tener los datos ideales pero no por ello quiero dejar de
  // tener esa referencia». Lo único que impide comparar es que no haya ninguna sesión de SL CMJ. Lo demás se compara y se avisa.
  const s = (date) => ({ date, id: date });
  const ses = [s('2025-01-10'), s('2026-11-02'), s('2026-11-20')];
  const e = C.emparejarConCmj({ fechaCmj: '2026-11-05', sesionesSl: ses });
  check('emparejar: coge la sesión MÁS PRÓXIMA en el tiempo, no la última', e.sesion.date === '2026-11-02' && e.dias === 3, JSON.stringify({ fecha: e.sesion?.date, dias: e.dias }));
  check('emparejar: a 3 días no se avisa de nada', e.dentro === true && !e.lejos && e.aviso === null);
  const lejos = C.emparejarConCmj({ fechaCmj: '2026-12-20', sesionesSl: [s('2026-11-02')] });
  check('emparejar: a más de 30 días se compara y se marca como lejano', lejos.dentro === true && lejos.lejos === true && lejos.dias === 48, JSON.stringify({ dias: lejos.dias, lejos: lejos.lejos }));
  check('emparejar: el aviso dice los días', /48 days/.test(lejos.aviso ?? ''), lejos.aviso);
  // Lo que antes se descartaba: a 709 días AHORA SE COMPARA.
  const lejisimos = C.emparejarConCmj({ fechaCmj: '2026-12-20', sesionesSl: [s('2025-01-10')] });
  check('emparejar: a 709 días SE COMPARA igualmente (ya no hay tope)', lejisimos.sesion?.date === '2025-01-10' && lejisimos.dentro === true && lejisimos.dias === 709, JSON.stringify({ sesion: lejisimos.sesion?.date, dias: lejisimos.dias }));
  check('emparejar: pero avisa, y con la distancia en años porque 709 días no se leen', /709 days/.test(lejisimos.aviso ?? '') && /years/.test(lejisimos.aviso ?? ''), lejisimos.aviso);
  check('emparejar: el aviso NO dice que la comparación no valga, dice que lo valore el usuario', /shown anyway/.test(lejisimos.aviso ?? '') && /yours to weigh/.test(lejisimos.aviso ?? ''), lejisimos.aviso);
  // La escala del aviso: días, meses o años según cuánto sea.
  check('aviso: por debajo de 60 días habla en días', /\b45 days\b/.test(C.avisoDistancia(45)) && !/months|years/.test(C.avisoDistancia(45)), C.avisoDistancia(45));
  check('aviso: entre 60 y 365 días habla en meses', /months/.test(C.avisoDistancia(120)) && !/years/.test(C.avisoDistancia(120)), C.avisoDistancia(120));
  check('aviso: a partir de un año habla en años', /years/.test(C.avisoDistancia(400)), C.avisoDistancia(400));
  check('aviso: sin días no inventa nada', C.avisoDistancia(null) === null && C.avisoDistancia(undefined) === null);
  const nada = C.emparejarConCmj({ fechaCmj: '2026-12-20', sesionesSl: [] });
  check('emparejar: lo ÚNICO que impide comparar es que no haya sesiones de SL CMJ', nada.sesion === null && /has no SL CMJ sessions/.test(nada.razon), nada.razon);
  check('emparejar: sin fecha del CMJ tampoco se puede, y se dice', C.emparejarConCmj({ fechaCmj: null, sesionesSl: ses }).razon === 'No CMJ date.');
  check('emparejar: una sesión sin fecha no se elige', C.emparejarConCmj({ fechaCmj: '2026-12-20', sesionesSl: [{ date: null }] }).sesion === null);
  check('emparejar: con dos sesiones a la misma distancia la elección es estable (la más antigua)', C.emparejarConCmj({ fechaCmj: '2026-11-10', sesionesSl: [s('2026-11-15'), s('2026-11-05')] }).sesion.date === '2026-11-05');
  check('emparejar: el umbral del aviso se puede cambiar desde fuera', C.emparejarConCmj({ fechaCmj: '2026-11-10', sesionesSl: [s('2026-11-05')], diasAviso: 2 }).lejos === true);
}

// ---------- Cada prueba se compara con SU plantilla
{
  // El mismo 10 % de asimetría: NORMAL en una prueba donde la plantilla es muy asimétrica, HIGH en otra donde es simétrica. Mezclar las dos
  // referencias haría que el cuadro comparase peras con manzanas; en los datos del usuario la asimetría media del SL CMJ es mayor que la del CMJ en
  // 4 de las 5 medidas, así que la diferencia no es teórica.
  const plantillaAsimetrica = [14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const plantillaSimetrica = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5];
  const bA = bandasDe({ valores: plantillaAsimetrica, minN: 10 });
  const bS = bandasDe({ valores: plantillaSimetrica, minN: 10 });
  check('el mismo 10 % es NORMAL frente a una plantilla asimétrica y HIGH frente a una simétrica', C.bandaSl(10, bA) === 'normal' && C.bandaSl(10, bS) === 'alta', `${C.bandaSl(10, bA)} vs ${C.bandaSl(10, bS)}`);
  check('la banda del SL CMJ usa la MAGNITUD: el signo no cambia la banda', C.bandaSl(-10, bS) === C.bandaSl(10, bS));
  check('sin valor no hay banda inventada', C.bandaSl(null, bS) === null && C.bandaSl(10, { suficiente: false }) === null);
}

// ---------- La correspondencia entre las asimetrías del CMJ y las medidas del SL CMJ
{
  // Esta es la pieza que se rompe sin avisar si alguien renombra una variable del catálogo, así que se comprueba contra el catálogo DE VERDAD y no
  // contra una lista escrita a mano: si el SL CMJ deja de tener una de las cinco medidas, esta prueba falla y dice cuál.
  const { VARIABLES_BY_TEST } = await import('./catalogo-definicion.js');
  const { ASIMETRIAS_CMJ } = await import('./cohen.js');
  check('hay una pareja declarada para cada una de las cinco asimetrías del CMJ', ASIMETRIAS_CMJ.every((a) => C.parejaSlDe(a.clave) !== null) && C.PAREJAS_SL.length === ASIMETRIAS_CMJ.length,
    ASIMETRIAS_CMJ.filter((a) => !C.parejaSlDe(a.clave)).map((a) => a.clave).join(',') || 'todas');
  // Las variables del SL CMJ TAL COMO LAS SIEMBRA el catálogo de fábrica, no una copia: si alguien las renombra allí, estas comprobaciones fallan.
  const vars = (VARIABLES_BY_TEST['SL CMJ'] ?? []).map((v, i) => ({ id: i + 1, name: v.name, archived: false }));
  check('el catálogo de fábrica sigue teniendo las variables del SL CMJ', vars.length >= 15, `${vars.length} variables`);
  // 24/12/2026: el índice de aterrizaje NO está en la lista estática de la semilla, porque su fórmula necesita los ids de las dos variables de origen
  // y se crea después de insertarlas (`ensureIndiceAterrizaje`). Así que aquí se añade a mano, como estará en la base del usuario.
  const conIndice = [...vars, { id: 999, name: 'LANDING FORCE PER CM JUMPED', archived: false }];
  // Y una base que todavía no haya recibido la semilla 30 no se queda con la fila vacía: cae en la fuerza cruda, que es lo que tiene.
  {
    const v = C.variableSlDe('fuerza-aterrizaje', vars);
    check('sin el índice todavía sembrado, el aterrizaje cae en la fuerza cruda', v?.name === 'PEAK LANDING FORCE / BM', JSON.stringify(v?.name ?? null));
    const vi = C.variableSlDe('fuerza-aterrizaje', [{ id: 1, name: 'PEAK LANDING FORCE / BM', archived: false }, { id: 2, name: 'LANDING FORCE PER CM JUMPED', archived: false }]);
    check('con las dos presentes, gana el índice: sustituye, no convive', vi?.name === 'LANDING FORCE PER CM JUMPED', JSON.stringify(vi?.name ?? null));
  }

  for (const p of C.PAREJAS_SL) {
    const v = C.variableSlDe(p.clave, conIndice);
    check(`«${p.clave}» encuentra su medida en el SL CMJ: ${p.nombre}`, v?.name === p.nombre, JSON.stringify(v?.name ?? null));
  }
  // Y lo más importante: que ninguna regla pesque DOS variables distintas. «CON IMPULSE» no puede comerse «CON IMPULSE 100ms».
  for (const p of C.PAREJAS_SL) {
    const n = vars.filter((v) => p.re.test(v.name.trim())).length;
    check(`«${p.clave}» casa con UNA sola variable del SL CMJ, no con varias`, n === 1, `casa con ${n}`);
  }
  check('una variable archivada no se elige', C.variableSlDe('con-impulso', [{ id: 1, name: 'CON IMPULSE', archived: true }]) === null);
  check('si el usuario no importa esa medida, se devuelve null y la fila saldrá «sin SL CMJ»', C.variableSlDe('con-impulso', [{ id: 1, name: 'DEPTH', archived: false }]) === null);
  check('una clave que no existe no devuelve una pareja inventada', C.parejaSlDe('inventada') === null && C.variableSlDe('inventada', vars) === null);

}

// ---------- Los avisos y las fuentes que acompañan al cuadro
{
  check('está la advertencia de que las dos pruebas no son intercambiables, con el Kappa medido', /not interchangeable/.test(C.NOTA_COMPARACION) && /Kappa/.test(C.NOTA_COMPARACION));
  check('la advertencia dice que los veredictos van en condicional', /conditional/.test(C.NOTA_COMPARACION) && /does not prove it/.test(C.NOTA_COMPARACION));
  check('están las cuatro fuentes, cada una con su DOI', C.FUENTES_COMPARACION.length === 4 && C.FUENTES_COMPARACION.every((f) => /^10\.\d{4,}\//.test(f.doi) && f.texto.length > 40), JSON.stringify(C.FUENTES_COMPARACION.map((f) => f.doi)));
  check('entre las fuentes está la que respalda mirar las dos pruebas juntas (Cabarkapa 2025)', C.FUENTES_COMPARACION.some((f) => /Cabarkapa/.test(f.texto) && /bilateral vs\. unilateral/.test(f.texto)));
  check('y la que obliga a no leer una asimetría unilateral como déficit sin más (Orishimo 2025)', C.FUENTES_COMPARACION.some((f) => /Orishimo/.test(f.texto) && /independent of quadriceps weakness/.test(f.texto)));
  check('los umbrales están exportados para poder enseñarlos y cambiarlos', C.DIAS_AVISO === 30 && C.UMBRAL_NIVEL_SD === 0.5);
  check('ya NO existe un tope de días para comparar', C.MAX_DIAS_EMPAREJAR === undefined);
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
