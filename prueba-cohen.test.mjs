// Método de Daniel Cohen (1/12/2026): bandas de asimetría sobre la media y la SD de la plantilla, mapa de fases del CMJ, marcado por discrepancias y
// orientación del perfil de salto. Lo que se vigila aquí:
//   · que el borde EXACTO de cada banda caiga en la banda mejor (misma regla que el ratio knee÷ankle);
//   · que sin muestra suficiente NO salga banda, en lugar de una banda inventada;
//   · que el marcado sea el de Cohen (≥1 HIGH o fases que apuntan a piernas distintas) y que diga por qué;
//   · que la orientación del perfil solo se pronuncie con percentiles orientados a rendimiento, y nunca con los de una variable sin dirección.
import { mediaSd, bandasDe, bandaDe, BANDAS_COHEN, defBanda, ASIMETRIAS_CMJ, FASES_SALTO, defAsimetriaCmj, esAsimetriaCmjDeCohen, ordenarPorFase,
  perfilAsimetriasCmj, discrepancias, orientacionSalto, corroboracionDropJump, UMBRAL_MEDIA, SEPARACION_MINIMA, METRICAS_REACTIVO, METRICAS_PRODUCCION,
  RECOMENDACION_COHEN, NOTA_BANDA_COHEN } from './cohen.js';
import { BANDA_HEX } from './colores.js';
import { asimetriaCalculada, entradasAsimetriaCalculada } from './percentiles.js';
import { readFileSync } from 'node:fs';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };
const casi = (a, b, t = 1e-9) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < t;

// ---- Media y desviación típica: n − 1, como la función STDEV de Excel con la que el usuario contrasta.
check('media de 2, 4, 6 = 4', casi(mediaSd([2, 4, 6]).media, 4), String(mediaSd([2, 4, 6]).media));
check('SD de 2, 4, 6 con n−1 = 2', casi(mediaSd([2, 4, 6]).sd, 2), String(mediaSd([2, 4, 6]).sd));
check('SD con n−1, no con n (de 2, 4, 6 sería 1,633 con n)', !casi(mediaSd([2, 4, 6]).sd, Math.sqrt(8 / 3)));
check('un solo valor: hay media pero no SD', mediaSd([5]).media === 5 && mediaSd([5]).sd === null);
check('sin valores: ni media ni SD, y n = 0', mediaSd([]).n === 0 && mediaSd([]).media === null && mediaSd([]).sd === null);
check('los textos y los nulos no cuentan', mediaSd([2, null, undefined, NaN, 4, 'x']).n === 2 && casi(mediaSd([2, null, 4]).media, 3));
check('valores idénticos: SD = 0', mediaSd([7, 7, 7]).sd === 0);

// ---- Bandas de una variable. Plantilla de 10 con media 10 y SD conocida.
const diez = [4, 6, 8, 8, 10, 10, 12, 12, 14, 16]; // media 10
const b10 = bandasDe({ valores: diez, minN: 10 });
check('con N = 10 y mínimo 10 hay bandas', b10.suficiente === true && b10.razon === null);
check('la media de la plantilla es 10', casi(b10.media, 10), String(b10.media));
check('los dos límites son media + 0,5 SD y media + 1 SD', casi(b10.limite05, b10.media + 0.5 * b10.sd) && casi(b10.limite1, b10.media + b10.sd));
check('el límite de 1 SD está más arriba que el de 0,5 SD', b10.limite1 > b10.limite05);

// El borde EXACTO cae en la banda MEJOR, igual que el P35 exacto cuenta como «por encima» en el ratio (decisión del usuario del 30/11/2026).
check('0 → NORMAL', bandaDe(0, b10) === 'normal');
check('justo por debajo de 0,5 SD → NORMAL', bandaDe(b10.limite05 - 0.001, b10) === 'normal');
check('EXACTAMENTE 0,5 SD → NORMAL (el borde cae en la banda mejor)', bandaDe(b10.limite05, b10) === 'normal', String(bandaDe(b10.limite05, b10)));
check('justo por encima de 0,5 SD → MOD HIGH', bandaDe(b10.limite05 + 0.001, b10) === 'mod-alta');
check('EXACTAMENTE 1 SD → MOD HIGH (el borde cae en la banda mejor)', bandaDe(b10.limite1, b10) === 'mod-alta', String(bandaDe(b10.limite1, b10)));
check('justo por encima de 1 SD → HIGH', bandaDe(b10.limite1 + 0.001, b10) === 'alta');
check('muy por encima → HIGH', bandaDe(999, b10) === 'alta');
check('la banda se calcula sobre la MAGNITUD: el signo no cambia nada', bandaDe(-(b10.limite1 + 1), b10) === 'alta' && bandaDe(b10.limite1 + 1, b10) === 'alta');
check('sin valor no hay banda', bandaDe(null, b10) === null && bandaDe(undefined, b10) === null && bandaDe(NaN, b10) === null);

// Coma flotante: el límite calculado a mano con los mismos números tiene que dar la misma banda que el calculado por el módulo.
const limite05Mano = 10 + 0.5 * Math.sqrt(diez.reduce((a, x) => a + (x - 10) ** 2, 0) / (diez.length - 1));
check('el límite de 0,5 SD coincide con el calculado a mano', casi(b10.limite05, limite05Mano), `${b10.limite05} vs ${limite05Mano}`);
check('el límite exacto calculado a mano también cae en NORMAL', bandaDe(limite05Mano, b10) === 'normal');

// ---- Muestra insuficiente: no hay banda y se dice por qué. Nunca una banda inventada.
const b9 = bandasDe({ valores: diez.slice(0, 9), minN: 10 });
check('con N = 9 y mínimo 10 no hay bandas', b9.suficiente === false && b9.limite05 === null && b9.limite1 === null);
check('y se explica el motivo con los dos números', /N = 9/.test(b9.razon) && /mínimo 10/.test(b9.razon), b9.razon);
check('sin bandas, ninguna magnitud recibe banda', bandaDe(50, b9) === null && bandaDe(0, b9) === null);
check('el N mínimo es el configurable, no uno fijo: con mínimo 5, nueve valores bastan', bandasDe({ valores: diez.slice(0, 9), minN: 5 }).suficiente === true);
check('un solo jugador: no hay SD y se dice', bandasDe({ valores: [5], minN: 1 }).suficiente === false && /desviación típica/.test(bandasDe({ valores: [5], minN: 1 }).razon));
const bIgual = bandasDe({ valores: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], minN: 10 });
check('plantilla sin ninguna variabilidad: no se trazan bandas', bIgual.suficiente === false && /idénticas/.test(bIgual.razon), bIgual.razon);
check('sin valores no hay bandas', bandasDe({ valores: [], minN: 10 }).suficiente === false);

// ---- Las tres bandas y las fases están bien definidas.
check('hay tres bandas, de mejor a peor', BANDAS_COHEN.length === 3 && BANDAS_COHEN.map((b) => b.clave).join() === 'normal,mod-alta,alta');
check('cada banda tiene título, color y rango escrito', BANDAS_COHEN.every((b) => b.titulo && b.banda && b.rango));
check('los títulos son los de los informes de Cohen', BANDAS_COHEN.map((b) => b.titulo).join('|') === 'NORMAL|MOD HIGH|HIGH');
check('defBanda encuentra por clave y devuelve null si no existe', defBanda('alta').titulo === 'HIGH' && defBanda('inventada') === null);
check('hay cuatro fases del ciclo salto-aterrizaje, en orden', FASES_SALTO.length === 4 && FASES_SALTO.every((f, i) => f.orden === i + 1));
check('cada fase tiene título y explicación', FASES_SALTO.every((f) => f.titulo && f.descripcion));
check('las cinco asimetrías del CMJ están, cada una en una fase que existe', ASIMETRIAS_CMJ.length === 5 && ASIMETRIAS_CMJ.every((d) => FASES_SALTO.some((f) => f.clave === d.fase)));
check('el orden de las asimetrías sigue el ciclo', ASIMETRIAS_CMJ.map((d) => d.orden).join() === '1,2,3,4,5');
check('las fases de las asimetrías van en orden no decreciente', ASIMETRIAS_CMJ.every((d, i) => i === 0 || FASES_SALTO.find((f) => f.clave === d.fase).orden >= FASES_SALTO.find((f) => f.clave === ASIMETRIAS_CMJ[i - 1].fase).orden));

// ---- Reconocimiento por nombre: los nombres son los que escribe el fichero de VALD.
const NOMBRES = ['ECC DECEL RFD ASYM', 'CON IMPULSE 100ms ASYM', 'CON IMPULSE ASYM', 'ECC DECEL IMPULSE ASYM', 'PEAK LANDING FORCE ASYM'];
for (const name of NOMBRES) check(`«${name}» se reconoce`, esAsimetriaCmjDeCohen({ name }), String(defAsimetriaCmj({ name })));
check('las cinco se reconocen como cinco definiciones distintas', new Set(NOMBRES.map((name) => defAsimetriaCmj({ name }).clave)).size === 5);
check('«CON IMPULSE ASYM» no se confunde con «CON IMPULSE 100ms ASYM»', defAsimetriaCmj({ name: 'CON IMPULSE ASYM' }).clave === 'con-impulso' && defAsimetriaCmj({ name: 'CON IMPULSE 100ms ASYM' }).clave === 'con-impulso-100');
check('«ECC DECELERATION IMPULSE ASYM» (nombre largo) también se reconoce', defAsimetriaCmj({ name: 'ECC DECELERATION IMPULSE ASYM' })?.clave === 'ecc-decel-impulso');
check('da igual la caja y los espacios de sobra', esAsimetriaCmjDeCohen({ name: '  ecc decel rfd asym  ' }));
check('una variable que no es de estas no se reconoce', !esAsimetriaCmjDeCohen({ name: 'CON IMPULSE' }) && !esAsimetriaCmjDeCohen({ name: 'JH (imp-mom)' }) && !esAsimetriaCmjDeCohen({ name: 'MEAN PEAK FORCE ASYMMETRY' }));
check('sin nombre no se reconoce', !esAsimetriaCmjDeCohen({}) && !esAsimetriaCmjDeCohen(null) && !esAsimetriaCmjDeCohen({ name: null }));
check('las dos medidas ECC DECEL están en la DECELERACIÓN, el último tramo de la excéntrica (guía de VALD, 3/12/2026)', ASIMETRIAS_CMJ.filter((d) => d.fase === 'deceleracion').length === 2 && !ASIMETRIAS_CMJ.some((d) => d.fase === 'frenado'), JSON.stringify(ASIMETRIAS_CMJ.map((d) => d.fase)));
check('la fase excéntrica no se llama «frenado»: el frenado es solo uno de sus tramos', !FASES_SALTO.some((f) => /^frenado$/i.test(f.titulo)) && /Excéntrica/.test(FASES_SALTO[0].titulo), FASES_SALTO.map((f) => f.titulo).join(' | '));
check('la concéntrica va partida en P1 y P1 + P2', /P1/.test(FASES_SALTO[1].titulo) && /P1 \+ P2/.test(FASES_SALTO[2].titulo));
check('se explica dónde empieza y dónde acaba la deceleración', /vuelve a igualar al peso corporal/.test(FASES_SALTO[0].descripcion) && /pico que marca el inicio de la concéntrica/.test(FASES_SALTO[0].descripcion), FASES_SALTO[0].descripcion);
check('la fuerza de aterrizaje está en la fase de aterrizaje', defAsimetriaCmj({ name: 'PEAK LANDING FORCE ASYM' }).fase === 'aterrizaje');

// ---- Perfil de un jugador: clasificación y orden.
const vars = Object.fromEntries(NOMBRES.map((name) => [name, { id: NOMBRES.indexOf(name) + 1, name, unit: '%' }]));
const plantilla = (media) => Array.from({ length: 12 }, (_, i) => media + (i % 4) - 1.5); // 12 jugadores, media ≈ la pedida
const entrada = (name, pct, media = 8) => ({ variable: vars[name], pct, fecha: '2026-11-20', valores: plantilla(media) });
const perfil = perfilAsimetriasCmj({ entradas: [entrada('PEAK LANDING FORCE ASYM', 3), entrada('ECC DECEL RFD ASYM', 20), entrada('CON IMPULSE ASYM', 2)], minN: 10 });
check('el perfil devuelve una fila por entrada reconocida', perfil.filas.length === 3);
check('y las ordena por fase, no por el orden en que llegaron', perfil.filas.map((f) => f.def.clave).join() === 'ecc-decel-rfd,con-impulso,fuerza-aterrizaje', perfil.filas.map((f) => f.def.clave).join());
check('cada fila lleva su fase resuelta', perfil.filas.every((f) => f.fase && f.fase.titulo));
check('una asimetría muy alta sale HIGH', perfil.filas.find((f) => f.def.clave === 'ecc-decel-rfd').banda === 'alta');
check('una asimetría baja sale NORMAL', perfil.filas.find((f) => f.def.clave === 'con-impulso').banda === 'normal');
check('se guarda la magnitud en valor absoluto', perfil.filas.every((f) => f.magnitud === Math.abs(f.pct)));
check('las variables que no son de la lista se descartan', perfilAsimetriasCmj({ entradas: [{ variable: { name: 'JH (imp-mom)' }, pct: 4, valores: plantilla(8) }], minN: 10 }).filas.length === 0);
check('una entrada sin valor del jugador no recibe banda pero no rompe', perfilAsimetriasCmj({ entradas: [entrada('CON IMPULSE ASYM', null)], minN: 10 }).filas[0].banda === null);
check('sin entradas, el perfil está vacío y no marca', perfilAsimetriasCmj({}).filas.length === 0 && perfilAsimetriasCmj({}).marcado === false);

// ---- Lado: el signo es el lado (derecha +, izquierda −), igual que en el resto del dashboard.
check('positivo → R', perfilAsimetriasCmj({ entradas: [entrada('CON IMPULSE ASYM', 7)], minN: 10 }).filas[0].lado === 'R');
check('negativo → L', perfilAsimetriasCmj({ entradas: [entrada('CON IMPULSE ASYM', -7)], minN: 10 }).filas[0].lado === 'L');
check('prácticamente cero: sin lado', perfilAsimetriasCmj({ entradas: [entrada('CON IMPULSE ASYM', 0.01)], minN: 10 }).filas[0].lado === '');

// ---- Marcado de Cohen: ≥1 HIGH o fases que apuntan a piernas distintas, y siempre con el motivo escrito.
const fila = (clave, banda, lado) => ({ def: ASIMETRIAS_CMJ.find((d) => d.clave === clave), fase: FASES_SALTO.find((f) => f.clave === ASIMETRIAS_CMJ.find((d) => d.clave === clave).fase), banda, lado, magnitud: 5 });
const dUnaAlta = discrepancias([fila('ecc-decel-rfd', 'alta', 'R'), fila('con-impulso', 'normal', 'R')]);
check('una sola HIGH ya marca', dUnaAlta.marcado === true);
check('y el motivo «alta» aparece con el nombre de la variable', dUnaAlta.motivos.some((m) => m.clave === 'alta' && /deceleración/i.test(m.texto)), JSON.stringify(dUnaAlta.motivos));
check('con una HIGH y una NORMAL también sale el motivo de fase', dUnaAlta.motivos.some((m) => m.clave === 'fase'));
const dTodoNormal = discrepancias([fila('ecc-decel-rfd', 'normal', 'R'), fila('con-impulso', 'normal', 'L')]);
check('todo NORMAL no marca, aunque los lados sean distintos (dos asimetrías diminutas opuestas son ruido)', dTodoNormal.marcado === false, JSON.stringify(dTodoNormal.motivos));
check('y entonces no hay ningún motivo', dTodoNormal.motivos.length === 0);
const dLados = discrepancias([fila('ecc-decel-rfd', 'mod-alta', 'R'), fila('con-impulso', 'mod-alta', 'L')]);
check('dos MOD HIGH hacia piernas distintas marcan, sin ninguna HIGH', dLados.marcado === true && dLados.altas === 0);
check('y el motivo «lado» nombra las dos piernas', dLados.motivos.some((m) => m.clave === 'lado' && /izquierda/.test(m.texto) && /derecha/.test(m.texto)), JSON.stringify(dLados.motivos));
const dMismoLado = discrepancias([fila('ecc-decel-rfd', 'mod-alta', 'R'), fila('con-impulso', 'mod-alta', 'R')]);
check('dos MOD HIGH hacia la MISMA pierna no marcan', dMismoLado.marcado === false);
check('las filas sin banda no cuentan para el marcado', discrepancias([fila('ecc-decel-rfd', null, 'R'), fila('con-impulso', null, 'L')]).marcado === false);
check('se cuenta cuántas están clasificadas y cuántas medidas', dUnaAlta.clasificadas === 2 && dUnaAlta.altas === 1 && dUnaAlta.normales === 1);
check('la recomendación de Cohen distingue déficit de capacidad de estrategia compensatoria', /CAPACIDAD/.test(RECOMENDACION_COHEN) && /COMPENSATORIA/.test(RECOMENDACION_COHEN) && /unilateral/.test(RECOMENDACION_COHEN));
check('la nota de la banda avisa de que el jugador entra en su propia media', /SÍ entra/.test(NOTA_BANDA_COHEN) && /plantilla/.test(NOTA_BANDA_COHEN));

// ---- Orientación del perfil de salto. El umbral es la mediana y el 50 exacto cuenta como «por encima».
const m = (titulo, percentil, direccionDefinida = true) => ({ clave: titulo, titulo, percentil, direccionDefinida });
check('el umbral de «en la media o por encima» es el percentil 50', UMBRAL_MEDIA === 50);
check('la separación mínima está con nombre y es modificable', SEPARACION_MINIMA === 15);
check('las métricas reactivas son RSI MOD y COM STIFFNESS', METRICAS_REACTIVO.map((x) => x.titulo).join() === 'RSI MOD,COM STIFFNESS');
check('y se dice que el RSI sustituye al FT:CT de Cohen', METRICAS_REACTIVO.some((x) => /FT:CT/.test(x.nota)));
check('las métricas de producción son la altura y las dos potencias', METRICAS_PRODUCCION.length === 3 && METRICAS_PRODUCCION.some((x) => /JH/.test(x.titulo)));

const couto = orientacionSalto({ reactivo: [m('RSI MOD', 62), m('COM STIFFNESS', 70)], produccion: [m('JH', 30), m('CON PEAK POWER/BM', 25), m('ECC PEAK POWER/BM', 35)] });
check('reactivo alto y producción baja → el perfil de Yan Couto', couto.clave === 'reactivo-con-deficit-de-fuerza', couto.clave);
check('y el texto cita el resumen de Yan Couto', /Yan Couto/.test(couto.texto));
check('con las dos medias escritas', casi(couto.mediaReactivo, 66) && casi(couto.mediaProduccion, 30));
check('y los percentiles de cada métrica a la vista', /RSI MOD 62/.test(couto.texto) && /CON PEAK POWER\/BM 25/.test(couto.texto), couto.texto);

const inverso = orientacionSalto({ reactivo: [m('RSI MOD', 25)], produccion: [m('JH', 70), m('CON PEAK POWER/BM', 80)] });
check('producción alta y reactividad baja → el perfil inverso', inverso.clave === 'fuerza-con-deficit-reactivo', inverso.clave);
check('equilibrado si la diferencia no llega a la separación mínima', orientacionSalto({ reactivo: [m('RSI MOD', 52)], produccion: [m('JH', 45)] }).clave === 'equilibrado');
check('la diferencia EXACTA de 15 puntos ya es un perfil, no equilibrio', orientacionSalto({ reactivo: [m('RSI MOD', 60)], produccion: [m('JH', 45)] }).clave === 'reactivo-con-deficit-de-fuerza');
check('14 puntos de diferencia siguen siendo equilibrio', orientacionSalto({ reactivo: [m('RSI MOD', 59)], produccion: [m('JH', 45)] }).clave === 'equilibrado');
check('las dos por encima de la mediana: no hay prioridad, aunque la diferencia sea grande', orientacionSalto({ reactivo: [m('RSI MOD', 95)], produccion: [m('JH', 55)] }).clave === 'ambas-altas');
check('las dos por debajo: se dice que la lectura no orienta', orientacionSalto({ reactivo: [m('RSI MOD', 40)], produccion: [m('JH', 10)] }).clave === 'ambas-bajas');
check('y en ese caso el texto lo dice con esas palabras', /no orienta/.test(orientacionSalto({ reactivo: [m('RSI MOD', 40)], produccion: [m('JH', 10)] }).texto));
check('el percentil 50 EXACTO cuenta como «en la media o por encima»', orientacionSalto({ reactivo: [m('RSI MOD', 50)], produccion: [m('JH', 50)] }).clave === 'ambas-altas');
check('la separación se puede cambiar desde fuera', orientacionSalto({ reactivo: [m('RSI MOD', 60)], produccion: [m('JH', 45)], separacion: 20 }).clave === 'equilibrado');

// Lo que NO decide: una variable sin dirección en el catálogo no entra en la cuenta.
const sinDir = orientacionSalto({ reactivo: [m('RSI MOD', 62), m('COM STIFFNESS', 95, false)], produccion: [m('JH', 30)] });
check('una métrica sin dirección no entra en la media', casi(sinDir.mediaReactivo, 62), String(sinDir.mediaReactivo));
check('pero se conserva aparte para enseñarla', sinDir.descartadas.length === 1 && sinDir.descartadas[0].titulo === 'COM STIFFNESS');
check('si todas las de un grupo están sin dirección, no se orienta nada', orientacionSalto({ reactivo: [m('RSI MOD', 62, false)], produccion: [m('JH', 30)] }).clave === 'sin-datos');
check('y se explica cuántas quedaron utilizables', /0 de reactividad/.test(orientacionSalto({ reactivo: [m('RSI MOD', 62, false)], produccion: [m('JH', 30)] }).texto));
check('sin ninguna métrica tampoco se inventa nada', orientacionSalto({}).clave === 'sin-datos');
check('un percentil no numérico se descarta', orientacionSalto({ reactivo: [m('RSI MOD', null)], produccion: [m('JH', 30)] }).clave === 'sin-datos');

// ---- Corroboración con el Drop Jump: contacto largo con buena altura apunta en el mismo sentido.
const dj = (c, a, dir = true) => corroboracionDropJump({ contacto: { percentil: c, direccionDefinida: dir }, altura: { percentil: a, direccionDefinida: dir } });
check('contacto lento (percentil bajo) y altura buena → corrobora', dj(20, 70).corrobora === true && dj(20, 70).clave === 'lento-y-alto');
check('contacto rápido y altura buena → no corrobora', dj(80, 70).corrobora === false && dj(80, 70).clave === 'rapido-y-alto');
check('altura por debajo de la mediana → no reproduce el patrón', dj(20, 30).corrobora === false && dj(20, 30).clave === 'otro');
check('el texto avisa de que un percentil bajo de contacto es un contacto largo', /percentil bajo de contacto es un contacto largo/i.test(dj(20, 70).texto), dj(20, 70).texto);
check('y ese aviso no se repite cuando el patrón no se da', !/contacto largo\.$/.test(dj(80, 70).texto), dj(80, 70).texto);
check('sin dirección definida no se pronuncia', dj(20, 70, false).corrobora === null && dj(20, 70, false).clave === 'sin-datos');
check('sin datos no se pronuncia', corroboracionDropJump({}).corrobora === null);
check('el percentil 50 exacto de contacto no es «lento»', dj(50, 70).clave === 'rapido-y-alto');

// ---- De dónde sale el valor de una asimetría YA CALCULADA (las cinco ASYM de VALD: un valor con signo). Es el punto donde era fácil equivocarse:
// promediar el valor CON SIGNO cancela los cambios de lado y convierte a un jugador inconsistente en un jugador simétrico.
const vAs = { id: 77, name: 'CON IMPULSE ASYM', unit: '%' };
const ses = (date, v) => ({ id: date, playerId: 1, testId: 9, date, time: '', values: { 77: { S: v } }, reps: { S: 3 }, status: 'valid' });
const cambiaLado = [ses('2026-09-01', 10), ses('2026-10-01', -10)];
check('asimetría calculada: con Latest manda la última medición, con su lado', asimetriaCalculada(cambiaLado, vAs, 'last').value === -10);
check('asimetría calculada: el Personal Average promedia la MAGNITUD, no el valor con signo', asimetriaCalculada(cambiaLado, vAs, 'pa').magnitud === 10, String(asimetriaCalculada(cambiaLado, vAs, 'pa').magnitud));
check('asimetría calculada: un jugador que cambia de lado NO sale simétrico', asimetriaCalculada(cambiaLado, vAs, 'pa').value === -10, String(asimetriaCalculada(cambiaLado, vAs, 'pa').value));
check('asimetría calculada: la pierna es la de la última medición', asimetriaCalculada([ses('2026-09-01', -4), ses('2026-10-01', 8)], vAs, 'pa').value === 6);
check('asimetría calculada: el Personal Best es la asimetría MENOR (en una asimetría, menos es mejor)', asimetriaCalculada([ses('2026-09-01', 12), ses('2026-10-01', -3)], vAs, 'pb').magnitud === 3);
check('asimetría calculada: con First manda la primera medición', asimetriaCalculada([ses('2026-09-01', 12), ses('2026-10-01', -3)], vAs, 'first').magnitud === 12);
check('asimetría calculada: se cuentan las sesiones usadas', asimetriaCalculada(cambiaLado, vAs, 'pa').n === 2);
check('asimetría calculada: sin sesiones no hay valor', asimetriaCalculada([], vAs, 'pa') === null);
check('asimetría calculada: una sesión excluida no cuenta', asimetriaCalculada([{ ...ses('2026-10-01', 30), status: 'excluded' }, ses('2026-09-01', 4)], vAs, 'pa').magnitud === 4);
const plantillaAs = [1, 2, 3].flatMap((p) => [{ ...ses('2026-09-01', p * 2), playerId: p }, { ...ses('2026-10-01', -p * 4), playerId: p }]);
const entradas3 = entradasAsimetriaCalculada({ sessions: plantillaAs, variable: vAs, players: { 1: { id: 1 }, 2: { id: 2 }, 3: { id: 3 } }, basis: 'pa' });
check('entradas de plantilla: un valor por jugador', entradas3.length === 3, JSON.stringify(entradas3));
check('entradas de plantilla: la magnitud es la media de las magnitudes de cada jugador', entradas3.map((e) => e.magnitud).join() === '3,6,9', entradas3.map((e) => e.magnitud).join());
check('entradas de plantilla: los sintéticos quedan fuera salvo que se pidan', entradasAsimetriaCalculada({ sessions: plantillaAs, variable: vAs, players: { 1: { id: 1, synthetic: true }, 2: { id: 2 }, 3: { id: 3 } }, basis: 'pa' }).length === 2);
// Y que la cadena entera encaje: esas magnitudes son las que alimentan las bandas.
const bandasAs = bandasDe({ valores: entradas3.map((e) => e.magnitud), minN: 3 });
check('entradas de plantilla: las magnitudes alimentan las bandas', bandasAs.suficiente && casi(bandasAs.media, 6), JSON.stringify(bandasAs));

// ---- Los hex de las bandas en JS y en el CSS no se pueden separar. Los dibujos que se copian al portapapeles se rasterizan fuera del documento, así
// que llevan el hex escrito; si alguien cambiara --b1 en style.css y no BANDA_HEX, la tabla y el dibujo dirían colores distintos para la misma banda.
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const varCss = (n) => (css.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{3,8})`)) ?? [])[1]?.toLowerCase() ?? null;
for (const [clave, nombre] of [['verde', 'b6'], ['amarillo', 'b4'], ['rojo', 'b1'], ['naranja', 'b2'], ['verde-suave', 'b5'], ['amarillo-suave', 'b3']]) {
  check(`el hex de la banda «${clave}» coincide con --${nombre} de style.css`, BANDA_HEX[clave]?.toLowerCase() === varCss(nombre), `${BANDA_HEX[clave]} vs ${varCss(nombre)}`);
}
check('las tres bandas de Cohen tienen su hex', BANDAS_COHEN.every((b) => /^#[0-9a-f]{6}$/i.test(BANDA_HEX[b.banda] ?? '')));

// ---- Orden estable: ordenarPorFase no depende del orden de llegada ni rompe con filas sin definición.
const revueltas = [{ def: { orden: 4 } }, { def: { orden: 1 } }, {}, { def: { orden: 2 } }];
check('ordenarPorFase ordena y deja al final las filas sin orden', ordenarPorFase(revueltas).map((f) => f.def?.orden ?? 'x').join() === '1,2,4,x');
check('ordenarPorFase no modifica el array original', revueltas[0].def.orden === 4);

console.log(failed ? `\n${failed} comprobaciones FALLIDAS` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
