// Método de Daniel Cohen (1/12/2026): bandas de asimetría sobre la media y la SD de la plantilla, mapa de fases del CMJ, marcado por discrepancias y
// orientación del perfil de salto. Lo que se vigila aquí:
//   · que el borde EXACTO de cada banda caiga en la banda mejor (misma regla que el ratio knee÷ankle);
//   · que sin muestra suficiente NO salga banda, en lugar de una banda inventada;
//   · que el marcado sea el de Cohen (≥1 HIGH o fases que apuntan a piernas distintas) y que diga por qué;
//   · que la orientación del perfil solo se pronuncie con percentiles orientados a rendimiento, y nunca con los de una variable sin dirección.
import { mediaSd, bandasDe, bandaDe, MIN_BANDA_ABSOLUTO, BANDAS_COHEN, defBanda, ASIMETRIAS_CMJ, FASES_SALTO, defAsimetriaCmj, esAsimetriaCmjDeCohen, ordenarPorFase,
  perfilAsimetriasCmj, discrepancias, orientacionCualidades, corroboracionDropJump, UMBRAL_MEDIA, SEPARACION_MINIMA,
  RECOMENDACION_COHEN, NOTA_BANDA_COHEN, QUINTILES, quintilDe, discordanciaQuintiles, SEPARACION_QUINTILES, TEXTO_DISCORDANCIA, cambioEnSd, textoSd, resumenSinMarca } from './cohen.js';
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

// ---- Muestra pequeña: SE GRADÚA, PERO SE DICE (27/12/2026) ----
// ESTAS COMPROBACIONES SE INVIRTIERON A PROPÓSITO. Antes decían que con N = 9 y mínimo 10 no había banda, y por eso tres tests del usuario con
// datos reales —SL Drop Jump (6 jugadores), SL Hop Test (7) y Knee Extension 90/90 (5)— no podían graduarse NUNCA y sus asimetrías no llegaban a
// Déficits por grandes que fueran. Se midió antes de cambiarlo: sobre 83 jugadores del CMJ, el corte HIGH con 10 jugadores ya se mueve entre 5,2 y
// 13,9 %, así que el 10 era una convención y no una frontera. Ahora `minN` marca dónde la banda pasa a ser PROVISIONAL, y el suelo duro es 5.
const b9 = bandasDe({ valores: diez.slice(0, 9), minN: 10 });
check('con N = 9 y mínimo 10 SÍ hay banda, pero provisional', b9.suficiente === true && b9.provisional === true && b9.limite1 !== null);
check('y la provisional dice sobre cuántos jugadores está montada y hacia dónde se equivoca',
  /9 players/.test(b9.razonProvisional) && /usual 10/.test(b9.razonProvisional) && /flagging/.test(b9.razonProvisional), b9.razonProvisional);
check('llegando al mínimo deja de ser provisional', bandasDe({ valores: diez, minN: 10 }).provisional === false);
const b4 = bandasDe({ valores: diez.slice(0, 4), minN: 10 });
check('por debajo del suelo absoluto (5) NO se gradúa: con cuatro valores la SD no describe nada', b4.suficiente === false && b4.limite05 === null);
check('y se explica con los dos números', /N = 4/.test(b4.razon) && new RegExp(`minimum ${MIN_BANDA_ABSOLUTO}`).test(b4.razon), b4.razon);
check('sin bandas, ninguna magnitud recibe banda', bandaDe(50, b4) === null && bandaDe(0, b4) === null);
// El suelo NO cede aunque el usuario baje el ajuste. Si cediera, una banda sobre 4 jugadores saldría además como CONFIRMADA, porque «provisional»
// se mide contra el ajuste: el usuario habría pedido menos rigor y habría recibido menos rigor Y menos aviso.
check('el suelo es absoluto: con el mínimo puesto en 4, cuatro valores siguen sin graduar', bandasDe({ valores: diez.slice(0, 4), minN: 4 }).suficiente === false);
check('el ajuste sí manda por encima del suelo: con mínimo 5, nueve valores bastan y no son provisionales',
  bandasDe({ valores: diez.slice(0, 9), minN: 5 }).suficiente === true && bandasDe({ valores: diez.slice(0, 9), minN: 5 }).provisional === false);
check('los tres tests del usuario que motivaron el cambio quedan graduables',
  [5, 6, 7].every((n) => bandasDe({ valores: diez.slice(0, n), minN: 10 }).suficiente === true));
const bIgual = bandasDe({ valores: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], minN: 10 });
check('plantilla sin ninguna variabilidad: no se trazan bandas', bIgual.suficiente === false && /identical/.test(bIgual.razon), bIgual.razon);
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
// 3/12/2026: los nombres de las fases van en INGLÉS, como en los documentos de VALD y los ficheros que importa el usuario.
check('la fase excéntrica no se llama «braking»: el frenado es solo uno de sus tramos', !FASES_SALTO.some((f) => /^braking$/i.test(f.titulo)) && /^Eccentric\b/.test(FASES_SALTO[0].titulo), FASES_SALTO.map((f) => f.titulo).join(' | '));
check('los nombres de las fases están en inglés y sin acentos', FASES_SALTO.every((f) => !/[áéíóúñ]/i.test(f.titulo)), FASES_SALTO.map((f) => f.titulo).join(' | '));
check('cada fase lleva su explicación escrita (en inglés desde el 11/12/2026)', FASES_SALTO.every((f) => /\b(the|of|from|until|this)\b/i.test(f.descripcion)), FASES_SALTO.map((f) => f.descripcion.slice(0, 30)).join(' | '));
check('la concéntrica va partida en P1 y P1 + P2', /P1/.test(FASES_SALTO[1].titulo) && /P1 \+ P2/.test(FASES_SALTO[2].titulo));
check('se explica dónde empieza y dónde acaba la deceleración', /returns to body mass/.test(FASES_SALTO[0].descripcion) && /peak that marks the start of the concentric/.test(FASES_SALTO[0].descripcion), FASES_SALTO[0].descripcion);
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
check('y el motivo «alta» aparece con el nombre de la variable', dUnaAlta.motivos.some((m) => m.clave === 'alta' && /deceleration/i.test(m.texto)), JSON.stringify(dUnaAlta.motivos));
check('con una HIGH y una NORMAL también sale el motivo de fase', dUnaAlta.motivos.some((m) => m.clave === 'fase'));
const dTodoNormal = discrepancias([fila('ecc-decel-rfd', 'normal', 'R'), fila('con-impulso', 'normal', 'L')]);
check('todo NORMAL no marca, aunque los lados sean distintos (dos asimetrías diminutas opuestas son ruido)', dTodoNormal.marcado === false, JSON.stringify(dTodoNormal.motivos));
check('y entonces no hay ningún motivo', dTodoNormal.motivos.length === 0);
const dLados = discrepancias([fila('ecc-decel-rfd', 'mod-alta', 'R'), fila('con-impulso', 'mod-alta', 'L')]);
check('dos MOD HIGH hacia piernas distintas marcan, sin ninguna HIGH', dLados.marcado === true && dLados.altas === 0);
check('y el motivo «lado» nombra las dos piernas', dLados.motivos.some((m) => m.clave === 'lado' && /left/.test(m.texto) && /right/.test(m.texto)), JSON.stringify(dLados.motivos));
const dMismoLado = discrepancias([fila('ecc-decel-rfd', 'mod-alta', 'R'), fila('con-impulso', 'mod-alta', 'R')]);
check('dos MOD HIGH hacia la MISMA pierna no marcan', dMismoLado.marcado === false);
check('las filas sin banda no cuentan para el marcado', discrepancias([fila('ecc-decel-rfd', null, 'R'), fila('con-impulso', null, 'L')]).marcado === false);
check('se cuenta cuántas están clasificadas y cuántas medidas', dUnaAlta.clasificadas === 2 && dUnaAlta.altas === 1 && dUnaAlta.normales === 1);
check('la recomendación de Cohen distingue déficit de capacidad de estrategia compensatoria', /CAPACITY DEFICIT/.test(RECOMENDACION_COHEN) && /COMPENSATORY STRATEGY/.test(RECOMENDACION_COHEN) && /unilateral/.test(RECOMENDACION_COHEN));
check('la nota de la banda avisa de que el jugador entra en su propia media', /DOES count/.test(NOTA_BANDA_COHEN) && /La Liga/.test(NOTA_BANDA_COHEN));

// ---- Orientación del perfil de salto. 3/12/2026: se calcula sobre las PUNTUACIONES de las cualidades del Composite del usuario, no sobre una media
// plana de percentiles. El usuario se dio cuenta de que la versión anterior duplicaba su Composite, y tenía razón.
const cual = (nombre, score) => ({ nombre, score });
check('el umbral de «en la media o por encima» es el percentil 50', UMBRAL_MEDIA === 50);
check('la separación mínima está con nombre y es modificable', SEPARACION_MINIMA === 15);

const couto = orientacionCualidades({ reactiva: cual('Energy Storage / Reactivity', 66), propulsiva: cual('Propulsive / Dynamic Strength', 30) });
check('reactiva alta y propulsiva baja → el perfil de Yan Couto', couto.clave === 'reactivo-con-deficit-de-fuerza', couto.clave);
check('y el texto cita el resumen de Yan Couto', /Yan Couto/.test(couto.texto));
check('con las dos puntuaciones escritas y su nombre', /Energy Storage \/ Reactivity: 66/.test(couto.texto) && /Propulsive \/ Dynamic Strength: 30/.test(couto.texto), couto.texto.slice(-120));
check('y la diferencia disponible para la pantalla', couto.dif === 36);

const inverso = orientacionCualidades({ reactiva: cual('R', 25), propulsiva: cual('P', 75) });
check('propulsiva alta y reactiva baja → el perfil inverso', inverso.clave === 'fuerza-con-deficit-reactivo', inverso.clave);
check('equilibrado si la diferencia no llega a la separación mínima', orientacionCualidades({ reactiva: cual('R', 52), propulsiva: cual('P', 45) }).clave === 'equilibrado');
check('la diferencia EXACTA de 15 puntos ya es un perfil, no equilibrio', orientacionCualidades({ reactiva: cual('R', 60), propulsiva: cual('P', 45) }).clave === 'reactivo-con-deficit-de-fuerza');
check('14 puntos de diferencia siguen siendo equilibrio', orientacionCualidades({ reactiva: cual('R', 59), propulsiva: cual('P', 45) }).clave === 'equilibrado');
check('las dos por encima de la mediana: no hay prioridad, aunque la diferencia sea grande', orientacionCualidades({ reactiva: cual('R', 95), propulsiva: cual('P', 55) }).clave === 'ambas-altas');
check('las dos por debajo: se dice que la lectura no orienta', orientacionCualidades({ reactiva: cual('R', 40), propulsiva: cual('P', 10) }).clave === 'ambas-bajas');
check('y en ese caso el texto lo dice con esas palabras', /gives no direction/.test(orientacionCualidades({ reactiva: cual('R', 40), propulsiva: cual('P', 10) }).texto));
check('el percentil 50 EXACTO cuenta como «en la media o por encima»', orientacionCualidades({ reactiva: cual('R', 50), propulsiva: cual('P', 50) }).clave === 'ambas-altas');
check('la separación se puede cambiar desde fuera', orientacionCualidades({ reactiva: cual('R', 60), propulsiva: cual('P', 45), separacion: 20 }).clave === 'equilibrado');
check('sin una de las dos cualidades no se inventa nada, y se dice cuál falta', orientacionCualidades({ reactiva: cual('Energy Storage', null), propulsiva: cual('P', 50) }).clave === 'sin-datos'
  && /Energy Storage/.test(orientacionCualidades({ reactiva: cual('Energy Storage', null), propulsiva: cual('P', 50) }).texto));
check('sin ninguna de las dos tampoco', orientacionCualidades({}).clave === 'sin-datos' && /both/.test(orientacionCualidades({}).texto));

// ---- Corroboración con el Drop Jump: contacto largo con buena altura apunta en el mismo sentido.
const dj = (c, a, dir = true) => corroboracionDropJump({ contacto: { percentil: c, direccionDefinida: dir }, altura: { percentil: a, direccionDefinida: dir } });
check('contacto lento (percentil bajo) y altura buena → corrobora', dj(20, 70).corrobora === true && dj(20, 70).clave === 'lento-y-alto');
check('contacto rápido y altura buena → no corrobora', dj(80, 70).corrobora === false && dj(80, 70).clave === 'rapido-y-alto');
check('altura por debajo de la mediana → no reproduce el patrón', dj(20, 30).corrobora === false && dj(20, 30).clave === 'otro');
check('el texto avisa de que un percentil bajo de contacto es un contacto largo', /low contact percentile means a long contact/i.test(dj(20, 70).texto), dj(20, 70).texto);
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
// 27/12/2026: este ejemplo tenía 3 jugadores y dejó de servir al poner el suelo absoluto de la banda en 5. Se AGRANDA el ejemplo en lugar de
// bajar el suelo para que la prueba pase: el suelo está puesto porque con menos de cinco valores la SD no describe nada, y aflojarlo para
// acomodar una prueba sería ajustar la realidad al test.
const PLS = [1, 2, 3, 4, 5];
const plantillaAs = PLS.flatMap((p) => [{ ...ses('2026-09-01', p * 2), playerId: p }, { ...ses('2026-10-01', -p * 4), playerId: p }]);
const jugAs = Object.fromEntries(PLS.map((p) => [p, { id: p }]));
const entradas3 = entradasAsimetriaCalculada({ sessions: plantillaAs, variable: vAs, players: jugAs, basis: 'pa' });
check('entradas de plantilla: un valor por jugador', entradas3.length === 5, JSON.stringify(entradas3));
check('entradas de plantilla: la magnitud es la media de las magnitudes de cada jugador', entradas3.map((e) => e.magnitud).join() === '3,6,9,12,15', entradas3.map((e) => e.magnitud).join());
check('entradas de plantilla: los sintéticos quedan fuera salvo que se pidan', entradasAsimetriaCalculada({ sessions: plantillaAs, variable: vAs, players: { 1: { id: 1, synthetic: true }, 2: { id: 2 }, 3: { id: 3 } }, basis: 'pa' }).length === 2);
// Y que la cadena entera encaje: esas magnitudes son las que alimentan las bandas.
const bandasAs = bandasDe({ valores: entradas3.map((e) => e.magnitud), minN: 5 });
check('entradas de plantilla: las magnitudes alimentan las bandas', bandasAs.suficiente && casi(bandasAs.media, 9), JSON.stringify(bandasAs));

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

// ---- Quintiles de equipo y discordancia de ranking (3/12/2026). Lo que importa: que el borde exacto caiga en el quintil de abajo, como en todas las
// demás bandas del dashboard, y que la discordancia no se dispare con un solo dato ni con diferencias pequeñas.
check('hay cinco quintiles con los rangos que escribe Cohen', QUINTILES.length === 5 && QUINTILES.map((q) => q.rango).join('|') === '0–20|21–40|41–60|61–80|81–100');
check('percentil 0 → Q1 y percentil 100 → Q5', quintilDe(0) === 1 && quintilDe(100) === 5);
check('el borde EXACTO cae en el quintil de abajo', quintilDe(20) === 1 && quintilDe(40) === 2 && quintilDe(60) === 3 && quintilDe(80) === 4, [20, 40, 60, 80].map(quintilDe).join());
check('y justo por encima del borde, en el siguiente', quintilDe(20.1) === 2 && quintilDe(80.1) === 5);
check('sin percentil no hay quintil', quintilDe(null) === null && quintilDe(NaN) === null);
check('la separación mínima para hablar de discordancia es de 3 quintiles', SEPARACION_QUINTILES === 3);
check('Q1 con Q4 es discordante', discordanciaQuintiles([1, 3, 4]).discordante === true);
check('Q1 con Q5 también, y se guarda el rango', discordanciaQuintiles([1, 5]).discordante === true && discordanciaQuintiles([1, 5]).rango === 4);
check('Q2 con Q5 también', discordanciaQuintiles([2, 5]).discordante === true);
check('Q2 con Q4 NO es discordante: dos quintiles de separación es la plantilla normal', discordanciaQuintiles([2, 3, 4]).discordante === false, JSON.stringify(discordanciaQuintiles([2, 3, 4])));
check('un jugador plano no es discordante', discordanciaQuintiles([3, 3, 3]).discordante === false);
check('con una sola variable no hay discordancia que medir', discordanciaQuintiles([1]).discordante === false && discordanciaQuintiles([1]).n === 1);
check('sin variables tampoco', discordanciaQuintiles([]).discordante === false && discordanciaQuintiles(null).discordante === false);
check('los huecos no cuentan como quintil', discordanciaQuintiles([1, null, undefined, 5]).n === 2 && discordanciaQuintiles([1, null, 5]).discordante === true);
check('se explica por qué el percentil medio esconde la discordancia', /mean percentile/.test(TEXTO_DISCORDANCIA) && /averaging/.test(TEXTO_DISCORDANCIA));

// ---- Cambio longitudinal en desviaciones típicas del grupo.
const grupo = [10, 12, 14, 16, 18];                      // media 14, SD con n−1 = √10 ≈ 3,162
check('un cambio de +3,162 es +1 SD del grupo', casi(cambioEnSd({ actual: 17.162, referencia: 14, valoresGrupo: grupo }), 1, 1e-3), String(cambioEnSd({ actual: 17.162, referencia: 14, valoresGrupo: grupo })));
check('y el signo se respeta', cambioEnSd({ actual: 10, referencia: 14, valoresGrupo: grupo }) < 0);
check('sin cambio, 0 SD', cambioEnSd({ actual: 14, referencia: 14, valoresGrupo: grupo }) === 0);
check('sin dispersión en el grupo no se puede expresar en SD', cambioEnSd({ actual: 5, referencia: 4, valoresGrupo: [7, 7, 7] }) === null);
check('con un solo jugador en el grupo tampoco', cambioEnSd({ actual: 5, referencia: 4, valoresGrupo: [7] }) === null);
check('sin los dos valores del jugador tampoco', cambioEnSd({ actual: null, referencia: 4, valoresGrupo: grupo }) === null && cambioEnSd({ actual: 5, referencia: null, valoresGrupo: grupo }) === null);
check('el texto lleva siempre el signo escrito', textoSd(1.23) === '+1,2 SD' && textoSd(-1.23) === '−1,2 SD' && textoSd(0) === '+0 SD', `${textoSd(1.23)} · ${textoSd(-1.23)}`);
check('sin valor no hay texto', textoSd(null) === null && textoSd(NaN) === null);

// ---------- El texto cuando el criterio NO marca (3/12/2026): tiene que contar los hechos, no afirmar algo cierto por vacío
{
  const fila = (clave, banda, lado) => ({ def: { clave, titulo: clave }, banda, lado });
  const r1 = resumenSinMarca({ filas: [fila('a', 'normal', 'L'), fila('b', 'normal', 'R'), fila('c', 'normal', 'L')] });
  check('sin marca: si todas son NORMAL, lo dice y no habla de piernas', /the 3 graded asymmetries/.test(r1) && /below \+ 0,5 SD/.test(r1) && !/leg/.test(r1), r1);
  const r2 = resumenSinMarca({ filas: [fila('a', 'normal', 'L'), fila('b', 'mod-alta', 'R')] });
  check('sin marca con UNA sola apreciable: no afirma que «todas apuntan a la misma pierna»', /only one \(b\) exceeds \+ 0,5 SD/.test(r2) && !/same leg/.test(r2), r2);
  const r3 = resumenSinMarca({ filas: [fila('a', 'mod-alta', 'R'), fila('b', 'mod-alta', 'R'), fila('c', 'normal', 'L')] });
  check('sin marca con dos apreciables del mismo lado: ahí sí lo dice, porque lo ha comprobado', /the 2 that exceed \+ 0,5 SD point to the same leg/.test(r3), r3);
  const r4 = resumenSinMarca({ filas: [fila('a', 'mod-alta', 'R'), fila('b', 'mod-alta', 'L')] });
  check('sin marca con dos apreciables de lados distintos: lo dice en lugar de callarlo', /do not all point to the same leg/.test(r4), r4);
  check('sin marca: siempre termina diciendo que el criterio no marca', [r1, r2, r3, r4].every((x) => /the Cohen criterion does not flag this player\.$/.test(x)));
  check('sin marca: las filas sin banda no se cuentan', /the 1 graded asymmetries/.test(resumenSinMarca({ filas: [fila('a', 'normal', 'L'), fila('b', null, null)] })) || /of the 1/.test(resumenSinMarca({ filas: [fila('a', 'normal', 'L'), fila('b', null, null)] })), resumenSinMarca({ filas: [fila('a', 'normal', 'L'), fila('b', null, null)] }));
}

console.log(failed ? `\n${failed} comprobaciones FALLIDAS` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
