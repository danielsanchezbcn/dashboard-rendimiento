// prueba-asimetria-contexto.test.mjs (23/12/2026) — el contexto de una asimetría.
//
// Lo que hay que proteger aquí, porque todo falla EN SILENCIO y con buena pinta:
//   · que una banda no se dibuje nunca con menos jugadores de los que el usuario fijó (una banda de seis parece un dato y no lo es);
//   · que la referencia sea la del usuario cuando se puede y la de la Premier solo cuando no se puede, nunca las dos mezcladas;
//   · que la intensidad del color salga de la banda de Cohen y no de un umbral propio, para que el gráfico y la tabla no se contradigan;
//   · que «dentro del ruido» gane a todo lo demás: si la cifra no se distingue del error de medición, no se pinta como si fuera grande.
import { cortesPlantilla, referenciaDe, nivelDe, claseNivel, asimetriaDeSesion, margenDe, rotuloNivel, ROTULO_FIABILIDAD, CONFIANZA_DEFECTO, MIN_JUGADORES } from './asimetria-contexto.js';
import { defBanda } from './cohen.js';
import { readFile, readdir } from 'node:fs/promises';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!ok) fails++; };

const VAR_LR = { id: 7, name: 'ECC DECEL RFD', testId: 1, sides: 'LR' };
const VAR_ASYM = { id: 8, name: 'ECC DECEL RFD ASYM', testId: 1 };

{
  const pocos = cortesPlantilla([1, -2, 3, 4, -5], MIN_JUGADORES);
  check('con menos jugadores del mínimo no hay cortes', pocos.cortes === null && pocos.suficiente === false);
  // 23/12/2026: un solo campo `razon`, y en inglés, porque es el que llega a la pantalla. Antes había dos, uno por idioma, y solo se usaba uno.
  check('y dice cuántos hay, no solo que faltan', /5/.test(pocos.razon ?? ''), pocos.razon);
  const xs = Array.from({ length: 21 }, (_, i) => i - 10);   // -10..10
  const c = cortesPlantilla(xs, MIN_JUGADORES);
  check('con muestra suficiente salen los cinco cortes', c.suficiente && c.cortes.length === 5, JSON.stringify(c.cortes));
  check('la mediana de -10..10 es 0', Math.abs(c.cortes[2]) < 1e-9);
  check('los cortes van en orden', c.cortes.every((v, i, a) => i === 0 || v >= a[i - 1]));
  check('el signo se conserva: hay cortes negativos y positivos', c.cortes[0] < 0 && c.cortes[4] > 0);
}

{
  const buena = { suficiente: true, cortes: [-9, -3, 0, 3, 9], n: 30, razon: null };
  const mala = { suficiente: false, cortes: null, n: 6, razon: 'it needs 10 players and there are 6.' };
  const PL = [-13, -5, 1, 6, 14];
  check('con plantilla suficiente manda la plantilla', referenciaDe(buena, PL).fuente === 'plantilla');
  check('y la Premier no se mezcla en la misma fila', referenciaDe(buena, PL).cortes === buena.cortes);
  check('sin plantilla suficiente entra la Premier', referenciaDe(mala, PL).fuente === 'premier');
  const sin = referenciaDe(mala, null);
  check('sin ninguna de las dos no se inventa una banda', sin.cortes === null && sin.fuente === null);
  check('y arrastra el motivo para poder decirlo', /6/.test(sin.razon ?? ''), sin.razon);
}

{
  // `margen` (te · 1,96) es lo que decide si la cifra de HOY se distingue de cero; el `mdc95` (te · 1,96 · √2) es el umbral del cambio
  // entre dos fechas y aquí NO manda. Corrección del 23/12/2026: el gráfico usaba el segundo y descartaba como ruido asimetrías reales.
  // El margen ya no viene dado: se calcula con el error típico y el nivel de confianza elegido en Ajustes (23/12/2026).
  // te = 3,0612 → al 95 % el margen es 6,0; al 90 %, 5,04.
  const ruido = { te: 6 / 1.96, margen: 6, mdc95: 8.49, n: 14 };
  const alta = { banda: 'alta' }, modAlta = { banda: 'mod-alta' }, normal = { banda: 'normal' };
  check('a la izquierda del cero el lado es L', nivelDe(-12, { ruido, cohen: alta }).lado === 'L');
  check('a la derecha es R', nivelDe(12, { ruido, cohen: alta }).lado === 'R');
  check('dentro del margen de la medición manda el margen, aunque Cohen diga ALTA',
    nivelDe(4, { ruido, cohen: alta }).nivel === 'ruido', JSON.stringify(nivelDe(4, { ruido, cohen: alta })));
  check('justo en el borde todavía es ruido', nivelDe(6, { ruido, cohen: alta }).nivel === 'ruido');
  check('pasado el borde ya manda Cohen', nivelDe(6.1, { ruido, cohen: alta }).nivel === 'alta');
  check('el MDC95 NO estrecha el juicio de hoy: entre el margen y el MDC la cifra ya cuenta',
    nivelDe(7.5, { ruido, cohen: alta }).nivel === 'alta', JSON.stringify(nivelDe(7.5, { ruido, cohen: alta })));
  check('la intensidad es la banda de Cohen y nada más', nivelDe(20, { ruido, cohen: modAlta }).i === 2 && nivelDe(20, { ruido, cohen: normal }).i === 1);
  check('sin suelo de ruido medido, no se inventa: se gradúa solo con Cohen', nivelDe(2, { ruido: null, cohen: normal }).nivel === 'normal');
  check('sin grado de plantilla tampoco se inventa un grado alto', nivelDe(2, { ruido: null, cohen: { banda: null, razon: 'x' } }).i === 1);
  check('la clase CSS lleva lado e intensidad', claseNivel(nivelDe(-20, { ruido, cohen: alta })) === 'asim-izq-3');
  // 23/12/2026: el grado también va ESCRITO, y con las palabras de las tablas, no con unas inventadas para el gráfico. Esta prueba es la que
  // impide que vuelvan a separarse: si alguien cambia el texto en `BANDAS_COHEN`, el gráfico lo sigue; si alguien lo escribe aparte, cae.
  check('el nivel trae el grado escrito, y con su grupo', nivelDe(-20, { ruido, cohen: alta }).rotulo === 'HIGH in La Liga');
  check('y es literalmente el de las tablas de Cohen', rotuloNivel('alta') === defBanda('alta').titulo && rotuloNivel('mod-alta') === defBanda('mod-alta').titulo && rotuloNivel('normal') === defBanda('normal').titulo);
  // 26/12/2026 — LOS DOS EJES VIAJAN JUNTOS, que es el fallo de fondo que se arregló hoy. Antes, si la asimetría cabía dentro de la franja,
  // `nivelDe` devolvía «ruido» y SALÍA de la función: la banda de Cohen no llegaba a calcularse. Una asimetría grande que no se distingue del
  // ruido se presentaba solo como ruido, y el lector no podía enterarse de que además era grande. Son dos preguntas con dos datos distintos
  // —«¿es rara en La Liga?» la gradúa comparando jugadores, «¿es real en este jugador?» la gradúa repitiéndole el test— y ninguna contesta
  // por la otra. Estas pruebas son las que impiden que vuelvan a aplastarse en una sola escalera.
  {
    const dentro = nivelDe(4, { ruido, cohen: alta });
    check('dentro de la franja el grado de Cohen NO se pierde', dentro.banda === 'alta' && dentro.rotuloBanda === 'HIGH in La Liga');
    check('…y el eje de fiabilidad dice que una repetición lo borraría', dentro.fiabilidad === 'dentro' && dentro.rotuloFiab === ROTULO_FIABILIDAD.dentro);
    check('…y el color sigue siendo el apagado de siempre', dentro.i === 0 && claseNivel(dentro) === 'asim-der-0');
    const sinDatos = nivelDe(20, { ruido: null, cohen: alta });
    check('sin datos de fiabilidad se dice, no se calla', sinDatos.fiabilidad === 'sin-datos' && /no reliability data/.test(sinDatos.rotuloFiab));
    // La casilla que hasta hoy no se marcaba en ninguna parte: una asimetría NORMAL que SÍ supera la franja es real y además típica. Antes
    // salía sin marca ninguna, que se lee como «aquí no hay nada», cuando lo que hay es un rasgo estable del jugador.
    const realTipica = nivelDe(20, { ruido, cohen: normal });
    check('normal pero real: la cuarta casilla existe', realTipica.fiabilidad === 'fuera' && realTipica.rotuloBanda === 'NORMAL in La Liga');
    check('ningún rótulo visible escribe ya «margin»', !/margin/i.test(JSON.stringify(Object.values(ROTULO_FIABILIDAD))));
  }
  check('sin valor no hay nivel ni clase', nivelDe(NaN, {}) === null && claseNivel(null) === 'asim-sin');
  // El nivel de confianza es del usuario (Ajustes) y mueve la raya, nada más: bajar al 90 % estrecha el margen y una cifra que al 95 %
  // era indistinguible pasa a contar. Es exactamente lo que el usuario pidió poder elegir, y por eso tiene prueba propia.
  check('al 90 % el margen se estrecha', margenDe(ruido, 90) < margenDe(ruido, 95));
  check('5,5 es ruido al 95 % y deja de serlo al 90 %',
    nivelDe(5.5, { ruido, cohen: alta, confianza: 95 }).nivel === 'ruido' && nivelDe(5.5, { ruido, cohen: alta, confianza: 90 }).nivel === 'alta');
  check('por defecto se usa el criterio más conservador, el 95 %', CONFIANZA_DEFECTO === 95 && Math.abs(margenDe(ruido) - margenDe(ruido, 95)) < 1e-9);
  check('un nivel que no existe no rompe nada: cae al 95 %', Math.abs(margenDe(ruido, 77) - margenDe(ruido, 95)) < 1e-9);
  check('sin error típico medido no hay margen que valga', margenDe(null, 95) === null && margenDe({ n: 3 }, 95) === null);
}

{
  const ses = (values, status = 'valid') => ({ id: 1, testId: 1, status, values });
  check('asimetría calculada a partir de las dos piernas', Number.isFinite(asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100, R: 120 } }))));
  check('las ASYM que ya vienen de VALD se leen del lado S', asimetriaDeSesion(VAR_ASYM, ses({ 8: { S: -7.5 } })) === -7.5);
  check('una sesión excluida no entra', asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100, R: 120 } }, 'excluded')) === null);
  check('una pierna sin medir no da asimetría', asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100 } })) === null);
}

// ---------- El nombre de la referencia (23/12/2026) ----------
//
// La referencia construida con TODOS los jugadores de la base se llama «La Liga» en el dashboard, y su mediana, «P50 La Liga». El cuadro de
// asimetrías la rotuló «squad», un nombre que no existe en ninguna otra pantalla, y el usuario lo vio al primer vistazo: «squad no existe en
// mi base de datos, se llama p50 La Liga». Esta prueba impide que vuelva a bautizarse sola.
{
  const vista = await readFile(new URL('./asimetria-metricas.js', import.meta.url), 'utf8');
  const rotulos = [...vista.matchAll(/>([^<>{}$`]{3,40})<\/text>/g)].map((m) => m[1].trim());
  check('la mediana de la referencia se rotula «P50 La Liga»', vista.includes('P50 La Liga'));
  check('y ningún rótulo del cuadro la llama de otra forma', !rotulos.some((t) => /\bsquad\b|\bplantilla\b|\bteam\b/i.test(t)),
    JSON.stringify(rotulos.filter((t) => /\bsquad\b|\bplantilla\b|\bteam\b/i.test(t))));
  check('tampoco la leyenda', !/texto="[^"]*\b(squad|team)\b/i.test(vista), (vista.match(/texto="[^"]*\b(squad|team)\b[^"]*"/i) ?? [''])[0]);
}

// ---------- El convenio de las referencias (23/12/2026) ----------
//
// El dashboard tiene un convenio: EL COLOR DICE LA FUENTE (blanco el jugador, amarillo La Liga, morado la Premier) y EL TRAZO DICE QUÉ
// REFERENCIA ES. El cuadro de asimetrías lo rompía en los dos sentidos —pintaba la mediana de La Liga en blanco, que es el color del
// jugador, y la de la Premier en amarillo, que es el de La Liga— y no lo vio ninguna prueba porque ninguna miraba los colores.
//
// Desde hoy el convenio vive en `convenio.js` y NADIE escribe un color a mano. Esto vigila las dos cosas: que cada línea use la clave que
// le toca, y que no haya colores escritos a mano en las líneas de referencia.
{
  const vista = await readFile(new URL('./asimetria-metricas.js', import.meta.url), 'utf8');
  const lineaDe = (txt) => (vista.split('\n').find((l) => l.includes(txt)) ?? '');
  const laLiga = lineaDe('f.mediana) ? html`<line');
  const premier = lineaDe('f.premier ? html`<line');
  // 29/12/2026 — antes esto comprobaba que el COLOR saliera de `estiloRef`. Ahora el contrato es más fuerte: el trazo ENTERO sale de `trazoRef`,
  // que devuelve los cuatro atributos montados. Así no hay piezas que listar y, por tanto, no hay piezas que olvidar — que es como se apagaron
  // el P50 de la Premier en Evolución (23/12) y el P50 por posición en el radar del COMPOSITE (29/12).
  check('la mediana de La Liga sale del convenio, con la clave p50', /trazoRef\('p50', 2\)/.test(laLiga), laLiga.slice(0, 120));
  check('la de la Premier, con la clave premier50', /trazoRef\('premier50', 2\)/.test(premier), premier.slice(0, 120));
  check('y ninguna de las dos escribe a mano color, grosor ni trazo', ![laLiga, premier].some((l) => /stroke=\$\{|stroke-width=\$\{|stroke-dasharray=\$\{/.test(l)), JSON.stringify([laLiga.slice(0, 80), premier.slice(0, 80)]));
}

// Y el convenio en sí: que las fuentes no se pisen el color y que cada referencia conserve su jerarquía.
{
  // Exenta con motivo, no por comodidad: «Balanced» es la referencia del Excel del usuario y lleva el amarillo de La Liga desde el 10/11/2026
  // por decisión suya («referencia balanced en amarillo»). Está señalada como discrepancia pendiente de que él decida, no como fallo.
  const EXENTAS = ['pages-fv.js'];
  const { estiloRef, REFERENCIAS } = await import('./convenio.js');
  const colorDe = (k) => estiloRef(k).color;
  check('La Liga y la Premier no comparten color', colorDe('p50') !== colorDe('premier50'));
  check('el jugador tampoco comparte color con La Liga', colorDe('pa') !== colorDe('p50'));
  check('la mediana siempre pesa más que su P75', estiloRef('p50').w > estiloRef('p75').w && estiloRef('premier50').w > estiloRef('premier75').w);
  check('una referencia posicional se rotula con la posición', /\(Winger\)/.test((await import('./convenio.js')).rotuloRef('p50pos', 'Winger')));
  check('y la no posicional, sin ella', !/\(/.test((await import('./convenio.js')).rotuloRef('p50', 'Winger')));
  // El mismo trazo en todas las pantallas: lo que se unificó hoy. P75 La Liga llevaba «12 7», «10 6» y «2 3» según dónde se mirara.
  check('cada referencia tiene un único trazo', Object.keys(REFERENCIAS).every((k) => REFERENCIAS[k].dash === null || Array.isArray(REFERENCIAS[k].dash)));
  // La comprobación que de verdad importa: que ninguna pantalla vuelva a escribir a mano el color de una referencia. Mientras esto pase,
  // el convenio tiene un solo dueño y una discrepancia como la de hoy no puede volver a aparecer sin que caiga una prueba.
  // 23/12/2026, segunda pasada: la lista ya no son cinco pantallas elegidas a mano sino TODAS las que dibujan. Al ampliarla aparecieron tres
  // más que escribían el color a mano: los cortes de cuadrantes de Relaciones (la mediana de La Liga, dibujada discontinua), la nube de
  // fondo de ese mismo cuadro y la línea «Balanced» del perfil carga-velocidad, que lleva el amarillo exacto de La Liga sin ser La Liga.
  const TODOS = (await readdir(new URL('./', import.meta.url))).filter((f) => /^(pages-|vista-|asimetria-|iso-|comparacion-)/.test(f) && f.endsWith('.js'));
  const PANTALLAS = TODOS.filter((f) => !EXENTAS.includes(f));
  for (const f of PANTALLAS) {
    const txt = await readFile(new URL(`./${f}`, import.meta.url), 'utf8');
    const sueltos = txt.split('\n').filter((l) => /PAL\.(laLiga|premier)/.test(l) && !l.trim().startsWith('//'));
    check(`${f} no escribe a mano el color de una referencia`, sueltos.length === 0, sueltos.join(' | ').slice(0, 120));
  }
}

// ---------- Un solo mínimo de muestra (23/12/2026) ----------
//
// «Muestra mínima» es UN ajuste del usuario (`percentileMinN`, Ajustes). Estaba escrito como número suelto en tres sitios más: las bandas de
// Cohen (`minN = 10` por defecto, justo debajo de un comentario que decía que el mínimo es el configurable), el contexto de asimetrías
// (`MIN_JUGADORES = 10`) y un texto de Evolución. Con eso, subir el mínimo en Ajustes cambiaba los percentiles y dejaba las asimetrías
// calculadas con 10, sin avisar. Y la leyenda del cuadro escribía «10 players» pasara lo que pasara.
{
  const { bandasDe } = await import('./cohen.js');
  const { MIN_N_DEFAULT } = await import('./percentiles.js');
  check('el mínimo de las asimetrías ES el de los percentiles', MIN_JUGADORES === MIN_N_DEFAULT, `${MIN_JUGADORES} vs ${MIN_N_DEFAULT}`);
  const sinMin = bandasDe({ valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
  check('sin mínimo, las bandas de Cohen no se inventan uno', sinMin.suficiente === false && /minimum sample was not supplied/.test(sinMin.razon), sinMin.razon ?? '');
  const conMin = bandasDe({ valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], minN: MIN_N_DEFAULT });
  check('y con el mínimo puesto, sí', conMin.suficiente === true);
  // Ningún archivo vuelve a escribir el número a mano en un texto que el usuario lee.
  const malos = [];
  for (const f of ['asimetria-metricas.js', 'pages-evolucion.js', 'cohen.js', 'asimetria-contexto.js']) {
    const txt = await readFile(new URL(`./${f}`, import.meta.url), 'utf8');
    for (const l of txt.split('\n')) {
      if (l.trim().startsWith('//')) continue;
      if (/(minimum|mínimo)\s+10\b/.test(l) || /\?\?\s*10\b/.test(l) || /minN\s*=\s*10\b/.test(l)) malos.push(`${f}: ${l.trim().slice(0, 70)}`);
    }
  }
  check('ni un 10 suelto donde debe ir el mínimo configurado', malos.length === 0, malos.slice(0, 3).join(' | '));
}

// ---------- El remate viaja con el trazo (23/12/2026) ----------
//
// Lo contó el usuario mirando el cuadro: «P50 Premier League apenas se ve», «P50 La Liga posición apenas se ve». El convenio dibuja esas dos
// punteadas con un trazo de 0,1 y REMATE REDONDO —el remate es lo que convierte un trazo de 0,1 en un punto—. Al traer el convenio al gráfico
// longitudinal viajó el trazo y no el remate: en lienzo, un trazo de 0,1 con remate plano no pinta casi nada. Y además el hueco iba en píxeles
// fijos, medidos en el radar, donde la línea es casi el doble de gruesa. Las pruebas miraban color y grosor; el remate, nadie.
{
  const { lineConfig } = await import('./grafico-config.js'); // 24/12/2026: la capa de dibujo salió de pages-evolucion
  const { estiloRef } = await import('./convenio.js');
  const ESC = 2;
  const refLines = ['p50', 'p50pos', 'premier50', 'p75'].map((k) => { const e = estiloRef(k, ESC); return { k, label: k, value: 10, dash: e.dash ?? [], w: e.w, color: e.color, cap: e.cap }; });
  const cfg = lineConfig({ text: '#fff', muted: '#fff', line: '#333', accent: '#fff', ok: '#fff', fail: '#fff', warn: '#fff' },
    { sides: ['S'], series: { S: { valid: [{ x: 1, y: 1, date: '2026-01-01' }], excluded: [] } }, unit: 'N', yMin: 0, yMax: 20, refLines });
  const de = (k) => cfg.data.datasets.find((d) => d.label === k);
  for (const k of ['p50pos', 'premier50']) {
    const d = de(k);
    check(`${k}: la línea llega al lienzo`, !!d, '');
    check(`${k}: con remate redondo, que es lo que la hace visible`, d?.borderCapStyle === 'round', String(d?.borderCapStyle));
    check(`${k}: el hueco escala con el grosor y no son 9 px fijos`, Array.isArray(d?.borderDash) && d.borderDash[1] < 9 && d.borderDash[1] > d.borderWidth, JSON.stringify({ dash: d?.borderDash, w: d?.borderWidth }));
  }
  check('una referencia continua no pide remate redondo', de('p50')?.borderCapStyle === 'butt', String(de('p50')?.borderCapStyle));
  // Y el trazo del radar no se ha movido: es la escala en la que se midió el convenio.
  const r = estiloRef('premier50', 3.3);
  check('el punteado del radar sigue siendo el de siempre', Math.abs(r.dash[1] - 9) < 0.2 && Math.abs(r.dash[0] - 0.1) < 0.05, JSON.stringify(r.dash));
}

// ---------- Qué variable tiene asimetría se decide en UN sitio (24/12/2026) ----------
//
// La pantalla de Asimetrías usaba `candidatas`, que respeta la casilla «excluir de asimetrías» del Catálogo. El gráfico por métrica de Evolución
// construía su propia lista y no la miraba. Mientras nadie excluyó nada, las dos listas coincidieron y nadie lo notó. Al retirar la asimetría cruda
// del aterrizaje del SL CMJ —sustituida por el índice ajustado por altura— desapareció de una pantalla y siguió graduándose en la otra.
{
  const { candidatas } = await import('./asimetrias.js');
  const evo = await readFile(new URL('./pages-evolucion.js', import.meta.url), 'utf8');
  check('Evolución toma sus asimetrías de `candidatas`, no de una lista propia', /candidatas\(test, catalog\)/.test(evo), '');
  // La línea 481 construye la lista GENERAL de variables del test (el selector), que no es una lista de asimetrías: esa sigue siendo suya.
  check('…y ya no decide por su cuenta qué variable tiene asimetría', !/sides === 'LR' \|\| isAsymVariable/.test(evo), '');

  const test = { id: 1, name: 'SL CMJ' };
  const catalog = { variables: [
    { id: 1, testId: 1, name: 'PEAK LANDING FORCE / BM', sides: 'LR', archived: false, kind: 'raw', excluirAsimetrias: true },
    { id: 2, testId: 1, name: 'LANDING FORCE PER CM JUMPED', sides: 'LR', archived: false, kind: 'derived', formula: { op: 'LANDING_IDX', operands: [1, 3], params: {} } },
    { id: 3, testId: 1, name: 'JH (imp-mom)', sides: 'LR', archived: false, kind: 'raw' },
  ] };
  const nombres = candidatas(test, catalog).map((v) => v.name);
  check('la excluida no es candidata a asimetría', !nombres.includes('PEAK LANDING FORCE / BM'), nombres.join(' | '));
  check('y el índice que la sustituye sí lo es', nombres.includes('LANDING FORCE PER CM JUMPED'), nombres.join(' | '));
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
