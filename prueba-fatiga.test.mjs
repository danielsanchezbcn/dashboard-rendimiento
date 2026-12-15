// Pruebas de fatiga.js (Load Monitoring, 3/12/2026). Lógica pura: no hace falta base de datos ni navegador.
import * as F from './fatiga.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const cerca = (a, b, tol = 1e-9) => Number.isFinite(a) && Math.abs(a - b) <= tol;

// ---------- Línea base: desviación MUESTRAL (n−1), no poblacional
{
  const b = F.lineaBase([10, 12, 14]);
  // media 12; n−1: sqrt(((4+0+4)/2)) = 2; poblacional habría dado sqrt(8/3) = 1,633
  check('línea base: media y desviación con n−1', b.n === 3 && cerca(b.media, 12) && cerca(b.sd, 2), `media ${b.media} sd ${b.sd}`);
  check('línea base: CV = sd ÷ media', cerca(b.cv, 2 / 12));
  check('línea base: con un solo valor no hay desviación', F.lineaBase([7]).sd === null && F.lineaBase([7]).media === 7);
  check('línea base: sin valores, n = 0', F.lineaBase([]).n === 0 && F.lineaBase([]).media === null);
  check('línea base: los valores no numéricos se ignoran', F.lineaBase([10, null, 12, undefined, 14, NaN]).n === 3);
  check('línea base: CV no se calcula si la media no es positiva', F.lineaBase([-2, 0, 2]).cv === null);
}

// ---------- Las cinco bandas y la regla del borde
{
  check('banda: por debajo de −1 es ALERT', F.bandaFatiga(-1.4) === 'alert');
  check('banda: el borde −1 EXACTO cae en ALERT (es el peor lado del corte del Excel)', F.bandaFatiga(-1) === 'alert');
  check('banda: −0,9 es LOW', F.bandaFatiga(-0.9) === 'low');
  check('banda: el borde −0,5 exacto es LOW', F.bandaFatiga(-0.5) === 'low');
  check('banda: −0,3 es SLIGHT', F.bandaFatiga(-0.3) === 'slight');
  check('banda: el borde −0,25 exacto es SLIGHT', F.bandaFatiga(-0.25) === 'slight');
  check('banda: 0 es NORMAL', F.bandaFatiga(0) === 'normal');
  check('banda: −0,24 y +0,24 son NORMAL', F.bandaFatiga(-0.24) === 'normal' && F.bandaFatiga(0.24) === 'normal');
  check('banda: el borde +0,25 exacto es ABOVE', F.bandaFatiga(0.25) === 'above');
  check('banda: por encima es ABOVE', F.bandaFatiga(3) === 'above');
  check('banda: sin número no hay banda', F.bandaFatiga(null) === null && F.bandaFatiga(NaN) === null);
  // El error de coma flotante no debe cambiar la banda de un valor que cae justo en el corte
  check('banda: 0,1 + 0,2 − 0,55 no se escapa de su banda por la coma flotante', F.bandaFatiga(-(0.1 + 0.2 + 0.2)) === 'low');
  check('las cinco bandas están declaradas de peor a mejor', F.BANDAS_FATIGA.map((b) => b.clave).join('|') === 'alert|low|slight|normal|above');
  check('cada banda tiene un color de la paleta de percentiles', F.BANDAS_FATIGA.every((b) => ['rojo', 'naranja', 'amarillo', 'verde-suave', 'verde'].includes(b.banda)));
}

// ---------- Dirección: la inversión de iconos del Excel sale sola
{
  check('dirección «más alto es mejor»: la Z no se toca', F.orientar(-0.8, 'higher') === -0.8);
  check('dirección «más bajo es mejor»: la Z se invierte', F.orientar(-0.8, 'lower') === 0.8);
  check('sin dirección no se orienta (no se inventa banda)', F.orientar(-0.8, null) === null);
  // Reproducción del caso del Excel: en la duración de la fase excéntrica los cortes eran −0,25 / +0,25 / +0,5 / +1 con los iconos al revés.
  // Con una sola regla y la dirección «más bajo es mejor» salen exactamente esos cortes.
  const banda = (zBruta) => F.bandaFatiga(F.orientar(zBruta, 'lower'));
  check('duración excéntrica: Z bruta +1 (más larga) = ALERT, como en el Excel', banda(1) === 'alert');
  check('duración excéntrica: Z bruta +0,5 = LOW', banda(0.5) === 'low');
  check('duración excéntrica: Z bruta +0,25 = SLIGHT', banda(0.25) === 'slight');
  check('duración excéntrica: Z bruta 0 = NORMAL', banda(0) === 'normal');
  check('duración excéntrica: Z bruta −0,25 (más corta) = ABOVE', banda(-0.25) === 'above');
}

// ---------- Modo de referencia: solo anteriores (por defecto) o todas
{
  const vals = [10, 11, 9, 12, 8, 20, 10, 10]; // la sesión 6ª (índice 5) se sale; después hay dos más
  const ant = F.zLeaveOneOut(vals, 5, { minBase: 5, modo: 'anteriores' });
  const tod = F.zLeaveOneOut(vals, 5, { minBase: 5, modo: 'todas' });
  check('modo por defecto: solo las sesiones ANTERIORES', F.MODO_BASE === 'anteriores');
  check('modo «anteriores»: la referencia son las 5 previas, ninguna posterior', ant.base.n === 5 && cerca(ant.base.media, 10));
  check('modo «todas»: la referencia son las 7 restantes, antes y después', tod.base.n === 7);
  check('los dos modos dan Z distinta en una sesión intermedia', !cerca(ant.z, tod.z, 1e-6), `${ant.z} vs ${tod.z}`);
  // En la ÚLTIMA sesión no hay posteriores, así que los dos modos coinciden: es la sesión que se mira hoy.
  const u1 = F.zLeaveOneOut(vals, 7, { minBase: 5, modo: 'anteriores' }), u2 = F.zLeaveOneOut(vals, 7, { minBase: 5, modo: 'todas' });
  check('en la última sesión los dos modos coinciden', cerca(u1.z, u2.z, 1e-12) && u1.base.n === u2.base.n);
  check('modo «anteriores»: las primeras sesiones no tienen base y se explica', F.zLeaveOneOut(vals, 2, { minBase: 5, modo: 'anteriores' }).suficiente === false && /antes de esta/.test(F.zLeaveOneOut(vals, 2, { minBase: 5, modo: 'anteriores' }).razon));
  check('los dos modos están declarados para la pantalla', F.MODOS_BASE.map((m) => m.clave).join('|') === 'anteriores|todas');
}

// ---------- Leave-one-out: la sesión no entra en su propia referencia
{
  const vals = [10, 10, 10, 10, 10, 20]; // seis sesiones, la última se sale
  const r = F.zLeaveOneOut(vals, 5, { minBase: 5 });
  // las otras cinco son todas 10: media 10, desviación 0 → no se puede calcular
  check('leave-one-out: si las otras sesiones no varían, no hay Z (y se dice por qué)', r.z === null && r.suficiente === false && /mismo valor/i.test(r.razon));
  const vals2 = [10, 11, 9, 12, 8, 20];
  const r2 = F.zLeaveOneOut(vals2, 5, { minBase: 5 });
  const base = F.lineaBase([10, 11, 9, 12, 8]); // media 10, sd √2.5 = 1,5811
  check('leave-one-out: la referencia son SOLO las otras sesiones', r2.base.n === 5 && cerca(r2.base.media, 10) && cerca(r2.base.sd, Math.sqrt(2.5), 1e-9), `n ${r2.base.n} media ${r2.base.media} sd ${r2.base.sd}`);
  check('leave-one-out: la Z sale de esa referencia', cerca(r2.z, (20 - 10) / base.sd, 1e-9), String(r2.z));
  check('leave-one-out: con la sesión dentro la Z sería MENOR (es el error del Excel)', Math.abs(r2.z) > Math.abs((20 - F.lineaBase(vals2).media) / F.lineaBase(vals2).sd));
  const r3 = F.zLeaveOneOut(vals2, 5, { minBase: 6 });
  check('mínimo de sesiones: con 5 de referencia y mínimo 6 no se pinta banda', r3.z === null && r3.suficiente === false && /referencia/i.test(r3.razon));
  check('sesión sin valor: no hay Z', F.zLeaveOneOut([1, 2, 3, 4, 5, null], 5, { minBase: 2 }).z === null);
  check('el mínimo por defecto son 5 sesiones de referencia', F.MIN_BASE === 5 && F.BASE_FIABLE === 10);
}

// ---------- Por qué hace falta el mínimo: la cota del método del Excel
{
  // Con desviación POBLACIONAL y la sesión dentro de su propia referencia, |Z| no puede pasar de √(n−1). Con n = 2 vale SIEMPRE 1 exactamente,
  // así que la peor de dos sesiones sale ALERT y la mejor ABOVE pase lo que pase. Se comprueba con la aritmética del Excel, no con la nuestra.
  const zExcel = (xs, i) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); return (xs[i] - m) / sd; };
  const pares = [[10, 10.1], [40, 41], [100, 300], [0.5, 0.51]];
  check('con el método del Excel, dos sesiones dan SIEMPRE |Z| = 1 (falsa alarma garantizada)', pares.every(([a, b]) => cerca(Math.abs(zExcel([a, b], 0)), 1, 1e-9) && cerca(Math.abs(zExcel([a, b], 1)), 1, 1e-9)));
  check('con el método del Excel, |Z| nunca pasa de √(n−1)', [3, 4, 5, 6].every((n) => { const xs = [...Array(n - 1).fill(10), 1000]; return Math.abs(zExcel(xs, n - 1)) <= Math.sqrt(n - 1) + 1e-9; }));
  // Y nuestro método, con el mínimo puesto, se niega a dar banda en ese caso en lugar de inventarla.
  check('nuestro método con 2 sesiones no da banda: dice que falta normalidad', F.zLeaveOneOut([10, 10.1], 1).suficiente === false);
}

// ---------- Una serie completa
{
  const puntos = [10, 11, 9, 12, 8, 10, 6].map((valor, i) => ({ fecha: `2026-11-0${i + 1}`, valor }));
  const s = F.serieFatiga({ puntos, direccion: 'higher', minBase: 5 });
  check('serie: una celda por sesión', s.length === 7);
  check('serie: con el modo por defecto, las cinco primeras no tienen base suficiente', s.slice(0, 5).every((c) => c.suficiente === false));
  check('serie: la última sí, y cae en ALERT', s[6].suficiente === true && s[6].banda === 'alert', `${s[6].banda} ${s[6].z}`);
  check('serie: cada celda guarda la línea base con la que se juzgó (para comprobarlo a mano)', s[6].base.n === 6 && Number.isFinite(s[6].base.media) && Number.isFinite(s[6].base.sd));
  check('serie: por debajo de 10 sesiones de referencia se marca como orientativa', s[6].fiable === false);
  const sinDir = F.serieFatiga({ puntos, direccion: null, minBase: 5 });
  check('serie: sin dirección en el catálogo no se inventa banda y se explica', sinDir[6].banda === null && /dirección/i.test(sinDir[6].razon));
  // Magnitud: una asimetría de 10 % a la izquierda y otra de 10 % a la derecha son la MISMA desviación de la simetría
  const asim = [2, -2, 3, -3, 1, -1, 18].map((valor, i) => ({ fecha: `2026-11-0${i + 1}`, valor }));
  const sa = F.serieFatiga({ puntos: asim, direccion: 'lower', minBase: 5, magnitud: true });
  check('serie en magnitud: el signo del lado no cancela la asimetría', sa.every((c) => c.valor >= 0) && cerca(sa[6].valor, 18));
  check('serie en magnitud: una asimetría muy grande con dirección «menos es mejor» es ALERT', sa[6].banda === 'alert', `${sa[6].banda} ${sa[6].z}`);
  check('serie en magnitud: se guarda también el valor con signo', sa[1].crudo === -2 && sa[1].valor === 2);
}

// ---------- La síntesis: por bloques, no por series
{
  // Cinco series del bloque de impulso a −1, la altura a +1 y el aterrizaje a +1.
  const celdas = [
    { clave: 'rsi', bloque: 'impulso', z: -1 }, { clave: 'ci100', bloque: 'impulso', z: -1 }, { clave: 'ci100-l', bloque: 'impulso', z: -1 },
    { clave: 'ci100-r', bloque: 'impulso', z: -1 }, { clave: 'eccdur', bloque: 'impulso', z: -1 },
    { clave: 'jh', bloque: 'altura', z: 1 }, { clave: 'plf-asym', bloque: 'aterrizaje', z: 1 },
  ];
  const r = F.sintesisSesion(celdas);
  const mediaPlana = celdas.reduce((a, c) => a + c.z, 0) / celdas.length; // −0,4286: el impulso se lleva cinco votos de siete
  check('síntesis: promedia los TRES bloques, no las siete series', cerca(r.z, (-1 + 1 + 1) / 3, 1e-9) && !cerca(r.z, mediaPlana, 1e-9), `${r.z} vs media plana ${mediaPlana}`);
  check('síntesis: la media plana y la por bloques dan bandas DISTINTAS (por eso importa)', F.bandaFatiga(mediaPlana) === 'slight' && r.banda === 'above', `${F.bandaFatiga(mediaPlana)} / ${r.banda}`);
  check('síntesis: cuenta los bloques con dato y las series usadas', r.bloquesConDato === 3 && r.series === 7);
  check('síntesis: cuenta los avisos (ALERT y LOW) y dice cuáles', r.avisos === 5 && r.clavesAviso.includes('rsi') && !r.clavesAviso.includes('jh'));
  const soloImpulso = F.sintesisSesion(celdas.filter((c) => c.bloque === 'impulso'));
  check('síntesis: con un solo bloque con dato, la síntesis es ese bloque', cerca(soloImpulso.z, -1) && soloImpulso.bloquesConDato === 1 && soloImpulso.banda === 'alert');
  check('síntesis: sin ninguna serie con base, no hay síntesis', F.sintesisSesion([{ clave: 'a', bloque: 'impulso', z: null }]).z === null && F.sintesisSesion([]).banda === null);
  check('síntesis: devuelve los tres bloques siempre, con o sin dato', F.sintesisSesion([]).bloques.map((b) => b.clave).join('|') === 'impulso|altura|aterrizaje');
}

// ---------- Señal y ruido (criterio CV < SWC bien planteado: dos desviaciones distintas)
{
  // SWC = 0,2 × desviación ENTRE jugadores. «Bueno» si el ruido del jugador es menor que el SWC; «ideal» si es menor que la mitad.
  check('señal/ruido: ruido mucho menor que el SWC = ideal', F.senalRuido({ sdDentro: 0.4, sdEntre: 10 }).clase === 'ideal');
  check('señal/ruido: ruido algo menor que el SWC = bueno', F.senalRuido({ sdDentro: 1.5, sdEntre: 10 }).clase === 'bueno');
  check('señal/ruido: ruido mayor que el SWC = justo', F.senalRuido({ sdDentro: 3, sdEntre: 10 }).clase === 'justo');
  check('señal/ruido: el SWC es 0,2 × la desviación de la plantilla', cerca(F.senalRuido({ sdDentro: 1, sdEntre: 10 }).swc, 2));
  check('señal/ruido: sin una de las dos desviaciones no se clasifica', F.senalRuido({ sdDentro: 1 }).clase === null && F.senalRuido({ sdDentro: 0, sdEntre: 5 }).clase === null);
}

// ---------- Las series y los bloques declarados
{
  check('siete series declaradas, todas con bloque conocido', F.SERIES_FATIGA.length === 7 && F.SERIES_FATIGA.every((s) => F.BLOQUES_FATIGA.some((b) => b.clave === s.bloque)));
  check('las claves de las series no se repiten', new Set(F.SERIES_FATIGA.map((s) => s.clave)).size === F.SERIES_FATIGA.length);
  check('el bloque de impulso lleva cinco series y los otros dos una cada uno', ['impulso', 'altura', 'aterrizaje'].map((b) => F.SERIES_FATIGA.filter((s) => s.bloque === b).length).join('|') === '5|1|1');
  check('donde el Excel usa FT:CT, aquí va el RSI modificado (decisión del usuario)', F.SERIES_FATIGA.some((s) => s.variable === 'RSI MOD'));
  check('el impulso de 100 ms se vigila bilateral y por las dos piernas', F.SERIES_FATIGA.filter((s) => /CON IMPULSE 100ms/.test(s.variable)).length === 3);
  check('la única serie de aterrizaje es la asimetría, en magnitud y «menos es mejor»', (() => { const s = F.SERIES_FATIGA.find((x) => x.bloque === 'aterrizaje'); return s.variable === F.VAR_PLF_ASIM && s.magnitud === true && s.direccion === 'lower'; })());
  check('el test del que sale todo es el CMJ', F.TEST_FATIGA === 'CMJ');
  check('hay texto explicativo para la pantalla', [F.NOTA_FATIGA, F.TEXTO_FALSAS_ALERTAS, F.TEXTO_SENAL_RUIDO, F.FUENTE_FATIGA].every((t) => typeof t === 'string' && t.length > 40));
}

// ---------- Lecturas de causa (14/12/2026, conceptos aportados por el usuario) ----------
// Lo que se protege aquí es la traducción de sus reglas a bandas ORIENTADAS. En la duración de la fase de deceleración menos es mejor, así que
// «se alarga la duración» —lo malo— es banda BAJA y «se acorta» es ALTA. Escrito al revés, la pantalla diría la causa contraria.
{
  const claves = (b, extra) => F.lecturasFatiga(b, extra).map((l) => l.clave).sort().join(',');

  check('altura por encima: efecto positivo del trabajo de alta velocidad', claves({ jh: 'above', eccdur: 'low' }) === 'jh-sube');
  check('…y lleva su matiz, que puede puntuar bien y estar fatigado',
    F.lecturasFatiga({ jh: 'above', eccdur: 'low' })[0].matiz !== null);

  check('baja la altura y se acorta la deceleración: fatiga por alta velocidad', claves({ jh: 'alert', eccdur: 'above' }) === 'hsr');
  check('baja la altura con la deceleración normal: fatiga central y sin daño mecánico',
    claves({ jh: 'low', eccdur: 'normal' }) === 'central,sin-dano', claves({ jh: 'low', eccdur: 'normal' }));
  check('deceleración en su normalidad: no hay daño mecánico', claves({ eccdur: 'normal' }) === 'sin-dano');
  check('RSI y altura normales con la deceleración alargada: no recupera',
    claves({ rsi: 'normal', jh: 'normal', eccdur: 'alert' }) === 'no-recupera', claves({ rsi: 'normal', jh: 'normal', eccdur: 'alert' }));
  check('con la deceleración alargada NO se dice que no haya daño mecánico', !claves({ eccdur: 'low' }).includes('sin-dano'));
  check('sin bandas no se inventa ninguna lectura', claves({}) === '');
  check('una serie sin base suficiente (banda nula) no dispara nada', claves({ jh: null, eccdur: null, rsi: null }) === '');

  // El lado que evita: la asimetría va con signo y la derecha es positiva (aterriza con MÁS fuerza), así que la que descarga es la izquierda.
  check('asimetría positiva: la que evita es la izquierda', F.ladoQueEvita(8) === 'L');
  check('asimetría negativa: la que evita es la derecha', F.ladoQueEvita(-8) === 'R');
  check('sin asimetría no se nombra ninguna pierna', F.ladoQueEvita(0) === null && F.ladoQueEvita(null) === null);
  const conLado = F.lecturasFatiga({}, { plf: 8 });
  check('la lectura del aterrizaje nombra la pierna que descarga', conLado.length === 1 && /izquierda/.test(conLado[0].texto), JSON.stringify(conLado));
  check('…y dice que recibe menos fuerza, no más', /menos fuerza/.test(conLado[0].texto), conLado[0].texto);
}

// ---------- Impulso concéntrico de 100 ms: bilateral y de dónde sale (15/12/2026, pedido del usuario) ----------
// Lo que importa de estas comprobaciones: un bilateral que baja puede esconder una pierna que ha MEJORADO, y un bilateral normal puede estar
// tapando una pierna que se descuelga. Si estas dos ramas se escriben al revés, la pantalla manda a trabajar la pierna equivocada.
{
  const L = (b) => F.lecturasImpulso100(b);
  const claves = (b) => L(b).map((x) => x.clave).join(',');
  const txt = (b, k) => (L(b).find((x) => x.clave === k) ?? {}).texto ?? '';

  check('sin base para el bilateral no se dice nada del impulso', claves({}) === '' && claves({ 'ci100-l': 'low' }) === '');
  check('con base, el bilateral se nombra siempre', claves({ ci100: 'normal' }).startsWith('ci100-bipodal'));
  check('y el texto dice en qué banda está', /dentro de su normalidad/.test(txt({ ci100: 'normal' }, 'ci100-bipodal')));
  check('…también cuando está por encima', /por encima/.test(txt({ ci100: 'above' }, 'ci100-bipodal')));
  check('sin piernas con historial, se dice que aún no hay desglose',
    claves({ ci100: 'low' }) === 'ci100-bipodal,ci100-sin-piernas');

  // El caso que pidió el usuario: baja el bilateral y una pierna ha mejorado.
  const div = { ci100: 'low', 'ci100-l': 'above', 'ci100-r': 'alert' };
  check('baja el bilateral pero una pierna sube: se dice que la bajada no es general', claves(div) === 'ci100-bipodal,ci100-divergencia', claves(div));
  check('…nombrando la que sube', /izquierda está por encima/.test(txt(div, 'ci100-divergencia')), txt(div, 'ci100-divergencia'));
  check('…y la que baja', /derecha por debajo/.test(txt(div, 'ci100-divergencia')), txt(div, 'ci100-divergencia'));
  check('…con el aviso de que el bilateral no es la suma de las piernas',
    /no es la suma/.test((L(div).find((x) => x.clave === 'ci100-divergencia') ?? {}).matiz ?? ''));

  check('bajan las dos piernas: se dice que no sale de una sola',
    claves({ ci100: 'alert', 'ci100-l': 'low', 'ci100-r': 'alert' }) === 'ci100-bipodal,ci100-ambas');
  check('baja solo una: se nombra la que se descuelga',
    /derecha/.test(txt({ ci100: 'low', 'ci100-l': 'normal', 'ci100-r': 'low' }, 'ci100-una')));

  // El espejo: el bilateral no delata una pierna por debajo.
  const oculto = { ci100: 'normal', 'ci100-l': 'normal', 'ci100-r': 'alert' };
  check('bilateral normal con una pierna por debajo: se avisa igualmente', claves(oculto) === 'ci100-bipodal,ci100-oculto', claves(oculto));
  check('…nombrando la pierna que se descuelga', /derecha está por debajo/.test(txt(oculto, 'ci100-oculto')), txt(oculto, 'ci100-oculto'));
  check('con todo en su normalidad no se añade desglose', claves({ ci100: 'normal', 'ci100-l': 'normal', 'ci100-r': 'normal' }) === 'ci100-bipodal');

  // Y que la lectura del impulso encabeza el conjunto, por delante de las de causa.
  const todas = F.lecturasFatiga({ ci100: 'low', 'ci100-l': 'above', 'ci100-r': 'low', jh: 'low', eccdur: 'normal' });
  check('el impulso de 100 ms encabeza las lecturas', todas[0].clave === 'ci100-bipodal', todas.map((x) => x.clave).join(','));
  check('y las lecturas de causa siguen saliendo detrás', todas.some((x) => x.clave === 'central'), todas.map((x) => x.clave).join(','));
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
