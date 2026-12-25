// Las frases del artículo de Aspetar: cuándo salen, cuándo callan y qué dicen (24/12/2026).
import { readFile } from 'node:fs/promises';
import * as C from './confusores.js';
import { ruidoDerivado, ruidoPorColumna } from './ruido.js';
import { puertaDe } from './excentrica.js';

let fails = 0;
const check = (t, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'OK  ' : 'FAIL'} ${t}${info ? ` ${info}` : ''}`); };

const V = { DEPTH: { id: 1, testId: 1, name: 'DEPTH', unit: 'cm' }, EPV: { id: 2, testId: 1, name: 'ECC PEAK VELOCITY', unit: 'm/s' },
  RFD: { id: 3, testId: 1, name: 'ECC DECEL RFD', unit: 'N/s/kg' }, JH: { id: 4, testId: 1, name: 'JH (imp-mom)', unit: 'cm' } };
const vars = Object.values(V);
const confs = C.confusoresDe(1, vars);

// ---- Qué está confundido y por qué
check('los dos confusores del artículo se reconocen en el catálogo', confs.map((c) => c.clave).join(',') === 'profundidad,velocidad');
check('una variable excéntrica está confundida', C.esConfundida(V.RFD));
check('la propia velocidad no se confunde a sí misma', !C.esConfundida(V.EPV));
check('la profundidad tampoco: es técnica, no un resultado de frenar', !C.esConfundida(V.DEPTH));
check('y la altura del salto no está confundida: el usuario limitó esto a las excéntricas', !C.esConfundida(V.JH));

// ---- «Cambió de verdad» no es un número elegido: es el margen de la propia variable
const ses = (pid, date, dep, epv, rfd) => ({ id: `${pid}-${date}`, playerId: pid, testId: 1, date, status: 'valid', values: { 1: { S: -dep }, 2: { S: -epv }, 3: { S: rfd } } });
// Doce jugadores con dos sesiones próximas: la profundidad se mueve poco, así que su margen sale pequeño.
const base = [];
// Los deltas tienen que VARIAR entre jugadores: si todos repitieran exactamente el mismo cambio, la desviación sería cero, el margen cero y
// cualquier movimiento contaría como «cambió de verdad». Un margen de cero no es un margen estrecho, es un margen que no se ha podido medir.
const jitter = [0.4, -0.6, 1.1, -0.2, 0.8, -1.3, 0.3, 0.9, -0.7, 1.4, -0.4, 0.5];
for (let i = 1; i <= 12; i++) { base.push(ses(i, '2026-01-01', 30 + i * 0.1, 1.5, 120 + i)); base.push(ses(i, '2026-01-04', 30 + i * 0.1 + jitter[i - 1], 1.5 + jitter[i - 1] / 40, 124 + i)); }
const marg = C.margenesConfusores(base, confs, { testId: 1 });
check('se calcula un margen para cada confusor', Number.isFinite(marg.profundidad) && Number.isFinite(marg.velocidad), JSON.stringify(marg));
const a = ses(99, '2026-02-01', 30, 1.5, 120);
const igual = ses(99, '2026-02-04', 30.3, 1.51, 150);
const hondo = ses(99, '2026-02-04', 30 + marg.profundidad + 3, 1.5, 90);
check('moverse menos que el margen no es cambiar la técnica', C.cambioTecnica(a, igual, confs, marg).length === 0);
check('moverse más, sí', C.cambioTecnica(a, hondo, confs, marg).map((c) => c.clave).join(',') === 'profundidad');

// ---- La frase de entre dos sesiones
check('sin cambio de técnica no hay frase: el silencio es la señal', C.fraseCambio(V.RFD, C.cambioTecnica(a, igual, confs, marg)) === null);
const f1 = C.fraseCambio(V.RFD, C.cambioTecnica(a, hondo, confs, marg));
check('con cambio de técnica, la frase dice cuánto y en qué sentido', /countermovement depth changed .*deeper/.test(f1 ?? ''), f1 ?? 'null');
check('…y que por eso el cambio no se puede leer como capacidad', /cannot be read as a change in capacity/.test(f1 ?? ''));
check('una variable no confundida no recibe frase aunque la técnica cambie', C.fraseCambio(V.JH, C.cambioTecnica(a, hondo, confs, marg)) === null);

// ---- La frase de una sola sesión
check('bajada por debajo del objetivo: hay frase, con los dos números', /0,94 m\/s/.test(C.fraseBajadaLenta(-0.94, 1.2) ?? '') && /1,2 m\/s/.test(C.fraseBajadaLenta(-0.94, 1.2) ?? ''));
check('bajada por encima del objetivo: no hay frase', C.fraseBajadaLenta(-1.6, 1.2) === null);
check('sin medida de velocidad tampoco: un dato que falta no es un dato malo', C.fraseBajadaLenta(null, 1.2) === null);
check('el objetivo sale del artículo, por prueba', puertaDe({ name: 'CMJ' }).sugeridoVel === 1.2 && puertaDe({ name: 'SL CMJ' }).sugeridoVel === 0.6);

// ---- El suelo de ruido condicionado: lo que sostiene a las frases
{
  // Doce jugadores. En seis, la segunda sesión va mucho más honda y con ella se desploma el RFD; en los otros seis la técnica se mantiene.
  // Catorce jugadores. Doce repiten el salto igual y su RFD apenas se mueve; dos bajan mucho más hondo y su RFD se desploma. Es la forma que
  // tienen los datos reales del usuario: la técnica cambia de verdad en una de cada catorce comparaciones, no en la mitad.
  const s = [];
  for (let i = 1; i <= 14; i++) {
    s.push(ses(i, '2026-03-01', 30, 1.5, 120 + i));
    // Los doce estables también mueven su RFD un poco y de forma distinta cada uno: ese vaivén es el suelo de ruido de verdad. Si todos
    // repitieran el mismo valor, el suelo filtrado saldría CERO y la prueba pasaría por el motivo equivocado.
    s.push(i <= 2 ? ses(i, '2026-03-04', 48, 1.5, 55 + i) : ses(i, '2026-03-04', 30 + (i % 3) * 0.4, 1.5, 120 + i + [3, -4, 6, -2, 5, -6, 2, 4, -3, 7, -5, 1][i - 3]));
  }
  const cf = C.confusoresDe(1, vars);
  const mg = C.margenesConfusores(s, cf, { testId: 1 });
  const sinFiltrar = ruidoDerivado(s, { testId: 1, valorDe: (x) => x.values?.[3]?.S ?? null, minParejas: 3 });
  const filtro = C.filtroParejas(V.RFD, cf, mg);
  const filtrado = ruidoDerivado(s, { testId: 1, valorDe: (x) => x.values?.[3]?.S ?? null, minParejas: 3, admitePareja: filtro });
  check('el filtro existe para una variable confundida y no para una que no lo está', !!filtro && C.filtroParejas(V.JH, cf, mg) === null);
  check('el suelo de ruido baja al dejar fuera las parejas con la técnica cambiada', filtrado.mdc95 < sinFiltrar.mdc95,
    `${sinFiltrar.mdc95.toFixed(1)} → ${filtrado.mdc95.toFixed(1)}`);
  check('…y lo que queda es un suelo de verdad, no un cero por falta de variación', filtrado.mdc95 > 0, String(filtrado.mdc95));
  check('se han descartado parejas, no todas', filtrado.n < sinFiltrar.n && filtrado.n >= 10, `${sinFiltrar.n} → ${filtrado.n}`);
  check('y queda marcado como filtrado, para que la pantalla pueda decirlo', filtrado.filtrado === true && sinFiltrar.filtrado === false);
  // Y el mismo filtro, por columna: solo afecta a la columna confundida.
  const porCol = ruidoPorColumna(s, { minParejas: 3, admiteColumna: (vid, x, y) => { const f = C.filtroParejas(vars.find((v) => v.id === vid), cf, mg); return f ? f(x, y) : null; } });
  check('por columna, la excéntrica sale filtrada y la profundidad no', porCol.get('1.3.S')?.filtrado === true && porCol.get('1.1.S')?.filtrado !== true,
    [...porCol.keys()].join(' | '));
}

// ---- La frase del aterrizaje
{
  const { fraseAterrizaje } = await import('./comparacion-saltos.js');
  const idx = { name: 'LANDING FORCE PER CM JUMPED' };
  check('con una diferencia de altura apreciable, se explica por qué la fila va por cm', /jumps 14,2 % higher/.test(fraseAterrizaje({ clave: 'fuerza-aterrizaje', variableSl: idx, asimAltura: 14.2 }) ?? ''));
  check('sin diferencia de altura no se dice nada', fraseAterrizaje({ clave: 'fuerza-aterrizaje', variableSl: idx, asimAltura: 1.5 }) === null);
  check('y en otra fila tampoco', fraseAterrizaje({ clave: 'ecc-decel-rfd', variableSl: idx, asimAltura: 14.2 }) === null);
  check('ni cuando la variable sigue siendo la fuerza cruda', fraseAterrizaje({ clave: 'fuerza-aterrizaje', variableSl: { name: 'PEAK LANDING FORCE / BM' }, asimAltura: 14.2 }) === null);
}

// ---- Un solo sitio donde se decide esto
{
  const otros = ['pages-evolucion.js', 'pages-cohen.js', 'vista-percentiles.js'];
  const malos = [];
  for (const f of otros) {
    const txt = await readFile(new URL(`./${f}`, import.meta.url), 'utf8');
    for (const l of txt.split('\n')) {
      if (l.trim().startsWith('//')) continue;
      if (/countermovement (depth|was)|descended at/.test(l)) malos.push(`${f}: ${l.trim().slice(0, 60)}`);
    }
  }
  check('ninguna pantalla escribe estas frases por su cuenta', malos.length === 0, malos.join(' | '));
}

// ---------- La asimetría sola es un instrumento romo (24/12/2026) ----------
{
  const { lecturaPiernas } = await import('./cambio.js');
  const P = (l, r, pct) => ({ left: l, right: r, pct });
  const alta = (o = {}) => lecturaPiernas({ antes: P(100, 120, 16.7), despues: P(118, 161, 26.7), direction: 'higher', unidad: 'N/s/kg', ...o });
  // El caso del artículo: la brecha se abre con las dos piernas subiendo. Es el que hoy se leería al revés.
  check('asimetría al alza con las dos piernas mejor: se dice que la brecha creció por arriba', /both legs improved/.test(alta() ?? '') && /gained more, not because the other lost ground/.test(alta() ?? ''), (alta() ?? '').slice(0, 80));
  check('…y se nombra la pierna que más ganó', /the right leg gained more/.test(alta() ?? ''));
  // Decisión del usuario del 24/12/2026: el ruido se menciona SIEMPRE, y en el SL CMJ hoy no hay margen que mencionar.
  check('sin margen, la frase dice que este test no lo tiene', /no measurement margin yet/.test(alta({ nombreTest: 'The SL CMJ' }) ?? ''));
  check('con margen, la frase dice cuánto hace falta', /A change of 12 N\/s\/kg/.test(alta({ mdc: 12 }) ?? ''));
  // El progreso ideal que describe el artículo.
  const ideal = lecturaPiernas({ antes: P(100, 140, 28.6), despues: P(130, 150, 13.3), direction: 'higher', unidad: 'N/s/kg', mdc: 12 });
  check('asimetría a la baja con las dos piernas mejor: progreso', /both legs improved/.test(ideal ?? '') && /describe as progress/.test(ideal ?? ''));
  // Y la brecha que se cierra porque la buena cae: no es progreso, y se dice.
  const falso = lecturaPiernas({ antes: P(100, 140, 28.6), despues: P(95, 105, 9.5), direction: 'higher', unidad: 'N/s/kg', mdc: 12 });
  check('asimetría a la baja con las dos piernas peor: se dice que se cerró por abajo', /closed from below, which is not progress/.test(falso ?? ''), (falso ?? '').slice(0, 70));
  // Cuándo CALLA.
  check('piernas en sentidos opuestos: no hay nada que añadir, la asimetría ya lo cuenta', lecturaPiernas({ antes: P(100, 120, 16.7), despues: P(90, 140, 35.7), direction: 'higher' }) === null);
  check('sin dirección en la variable no se dice «mejora»', lecturaPiernas({ antes: P(100, 120, 16.7), despues: P(118, 161, 26.7), direction: null }) === null);
  check('si la asimetría apenas se mueve, no hay lectura que corregir', lecturaPiernas({ antes: P(100, 120, 16.7), despues: P(102, 122.4, 16.7), direction: 'higher' }) === null);
  check('sin dos sesiones, nada', lecturaPiernas({ antes: null, despues: P(100, 120, 16.7), direction: 'higher' }) === null);
}

// ---------- El frenado tiene dos medidas y no dicen lo mismo (24/12/2026) ----------
{
  const { notaFrenado } = await import('./cohen.js');
  const f = (clave, banda) => ({ def: { clave, titulo: clave }, banda });
  const nota = notaFrenado([f('ecc-decel-rfd', 'alta'), f('ecc-decel-impulso', 'normal')]);
  check('impulso normal con RFD alta: se explica que es un patrón conocido', /documented pattern, not a contradiction/.test(nota ?? ''), (nota ?? '').slice(0, 70));
  check('…y se dice cuál es la fiable y cuál la sensible', /the impulse is the more reliable and the RFD the more sensitive/.test(nota ?? ''));
  check('al revés NO se dice nada: ese patrón no está en el artículo', notaFrenado([f('ecc-decel-rfd', 'normal'), f('ecc-decel-impulso', 'alta')]) === null);
  check('con las dos normales tampoco', notaFrenado([f('ecc-decel-rfd', 'normal'), f('ecc-decel-impulso', 'normal')]) === null);
  check('con las dos altas tampoco: ahí no hay desacuerdo que explicar', notaFrenado([f('ecc-decel-rfd', 'alta'), f('ecc-decel-impulso', 'alta')]) === null);
  check('y sin grado en una de las dos, nada', notaFrenado([f('ecc-decel-rfd', 'alta'), f('ecc-decel-impulso', null)]) === null);
}

// ---------- La frase ESTÁ ENCHUFADA a una pantalla (24/12/2026) ----------
// Hasta hoy `fraseCambio` existía, estaba probada y no la veía nadie: el módulo entero era código muerto por el único sitio que importa,
// la pantalla. Esta prueba fija dónde vive, para que no se vuelva a quedar colgando.
{
  const vista = await readFile('./pages-evolucion.js', 'utf8');
  check('el gráfico longitudinal importa las piezas de confusores.js', /import \{[^}]*fraseCambio[^}]*\} from '\.\/confusores\.js'/.test(vista));
  check('…y las llama de verdad', /fraseCambio\(variable, cambioTecnica\(/.test(vista));
  check('…solo en variables confundidas', /esConfundida\(variable\)/.test(vista));
  check('…con los márgenes que ya calcula useRefData, sin recalcularlos aquí', /refData\.margenesConf/.test(vista) && !/margenesConfusores\(/.test(vista));
  check('…y la frase se pinta en pantalla, no se queda en una variable', /\$\{!rejilla && avisoConfusor \?/.test(vista));
  const ref = await readFile('./vista-percentiles.js', 'utf8');
  check('useRefData sigue entregando confusores y márgenes a las pantallas', /confusores,\s*margenesConf/.test(ref));
}

console.log(fails ? `\nHAY FALLOS: ${fails}` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
