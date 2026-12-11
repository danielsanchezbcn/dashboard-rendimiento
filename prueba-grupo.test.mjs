// Pruebas de grupo.js — «Evolución del grupo» (3/12/2026). Lógica pura, sin navegador.
// La aritmética de fondo (t apareada, IC, Wilcoxon, FDR, pendiente) está comprobada contra SciPy en prueba-contrastes.test.mjs. Aquí se comprueba
// lo de encima: que se elijan bien el primer y el último registro, que los jugadores que no cumplen el mínimo queden FUERA y se diga por qué, que
// las dos familias de contrastes se corrijan por separado, y que la lectura en prosa no afirme más de lo que el número sostiene.
import * as G from './grupo.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const cerca = (a, b, tol = 1e-9) => Number.isFinite(a) && Math.abs(a - b) <= tol;
const jug = (playerId, puntos) => ({ playerId, puntos: puntos.map(([fecha, valor]) => ({ fecha, valor })) });

// ---------- Primero contra último
{
  // Las fechas van a propósito DESORDENADAS: el primero y el último son por fecha, no por el orden en que llegan.
  const jugadores = [
    jug(1, [['2026-05-10', 52], ['2026-01-10', 50], ['2026-03-10', 51]]),   // primero 50, último 52 → +2
    jug(2, [['2026-02-01', 60], ['2026-06-01', 63]]),                        // +3
    jug(3, [['2026-02-01', 44], ['2026-06-01', 42]]),                        // −2
    jug(4, [['2026-02-01', 55]]),                                            // una sola: fuera
    jug(5, []),                                                              // ninguna: fuera
  ];
  const r = G.primeroUltimo(jugadores);
  check('primero-último: toma el primero y el último POR FECHA, no por el orden de llegada', r.pares[0].antes === 50 && r.pares[0].despues === 52, JSON.stringify(r.pares[0]));
  check('primero-último: entran los 3 jugadores con dos o más fechas', r.n === 3, String(r.n));
  check('primero-último: los demás quedan fuera y se dice por qué', r.fuera.length === 2 && /only one measurement/.test(r.fuera[0].motivo) && /no data/.test(r.fuera[1].motivo), JSON.stringify(r.fuera));
  check('primero-último: el cambio medio es el de los que entran', cerca(r.cambio, (2 + 3 - 2) / 3), String(r.cambio));
  check('primero-último: medias inicial y final', cerca(r.inicial, (50 + 60 + 44) / 3) && cerca(r.final, (52 + 63 + 42) / 3), `${r.inicial} → ${r.final}`);
  check('primero-último: cuenta cuántos suben y cuántos bajan', r.suben === 2 && r.bajan === 1);
  check('primero-último: el intervalo de confianza contiene al cambio medio', r.ic[0] <= r.cambio && r.cambio <= r.ic[1], JSON.stringify(r.ic));
  check('primero-último: el seguimiento se mide en días entre la primera y la última', r.seguimiento.n === 3 && cerca(r.seguimiento.mediana, 120, 1), JSON.stringify(r.seguimiento));
}

// ---------- Pendientes individuales
{
  // Fechas separadas EXACTAMENTE 100 días, para que la recta sea exacta y el r² valga 1 sin depender de los días de cada mes.
  const sube = (id, k) => jug(id, [['2026-01-01', 50], ['2026-04-11', 50 + k], ['2026-07-20', 50 + 2 * k], ['2026-10-28', 50 + 3 * k]]);
  const jugadores = [sube(1, 1), sube(2, 1.1), sube(3, 0.9), sube(6, 1.05), sube(7, 0.95),
    jug(4, [['2026-01-01', 50], ['2026-06-01', 55]]),                        // solo 2 fechas: fuera
    jug(5, [['2026-01-01', 50], ['2026-01-20', 51], ['2026-02-05', 52]])];   // 3 fechas pero 35 días: fuera
  const r = G.pendientesIndividuales(jugadores);
  check('pendientes: solo entran los jugadores con 3 o más fechas Y 90 días de seguimiento', r.n === 5, String(r.n));
  check('pendientes: se dice por qué queda fuera cada uno', r.fuera.length === 2 && /2 date\(s\)/.test(r.fuera[0].motivo) && /days of follow-up/.test(r.fuera[1].motivo), JSON.stringify(r.fuera));
  // 3 incrementos de k cada 100 días = 300 días = 0,8213 años → pendiente = 3k/0,8213 = 3,6525k por año
  check('pendientes: la pendiente va POR AÑO, no por medición', cerca(r.pendientes[0].pendiente, 3.6525, 0.001), String(r.pendientes[0].pendiente));
  check('pendientes: todas suben, y la mediana es la del de en medio', r.positivas === 5 && cerca(r.mediana, r.pendientes.map((x) => x.pendiente).sort((a, b) => a - b)[2], 1e-12), String(r.mediana));
  check('pendientes: una recta exacta tiene r² = 1', cerca(r.pendientes[0].r2, 1, 1e-12));
  check('pendientes: el contraste es contra cero y sale que suben', r.p !== null && r.p < 0.05 && r.cambio > 0, `p=${r.p} media=${r.cambio}`);
  const plano = G.pendientesIndividuales([sube(1, 0), sube(2, 0), sube(3, 0)]);
  check('pendientes: si nadie cambia, no se inventa un contraste', plano.p === null && /no hay variabilidad/.test(plano.razon ?? ''), JSON.stringify({ p: plano.p, razon: plano.razon }));
  const mezcla = G.pendientesIndividuales([sube(1, 1), sube(2, -1), sube(3, 1), sube(4, -1), sube(8, 1), sube(9, -1)]);
  check('pendientes: subidas y bajadas que se cancelan NO dan tendencia', mezcla.p > 0.5 && mezcla.positivas === 3, `p=${mezcla.p}`);
}

// ---------- Las dos familias, corregidas por separado
{
  const serie = (id, base, k) => jug(id, [['2026-01-01', base], ['2026-04-11', base + k], ['2026-07-20', base + 2 * k], ['2026-10-28', base + 3 * k]]);
  const conJugadores = (k, ruido = 0) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => serie(i, 50 + i, k + (i % 2 ? ruido : -ruido)));
  const entradas = [
    { clave: 'a', etiqueta: 'Sube claramente', jugadores: conJugadores(2, 0.1) },
    { clave: 'b', etiqueta: 'Plana con ruido', jugadores: conJugadores(0, 1.5) },
    { clave: 'c', etiqueta: 'Pocos jugadores', jugadores: [serie(1, 50, 2), serie(2, 51, 2)] },
  ];
  const r = G.evolucionGrupo(entradas);
  check('evolución: una fila por variable', r.filas.length === 3);
  check('evolución: la variable con pocos jugadores se marca como insuficiente y no entra en el FDR', r.filas[2].suficientePu === false && r.filas[2].pu.q === null, JSON.stringify({ suf: r.filas[2].suficientePu, q: r.filas[2].pu.q }));
  check('evolución: la que sube claramente sale significativa tras la corrección', r.filas[0].pu.q !== null && r.filas[0].pu.q < 0.05, String(r.filas[0].pu.q));
  check('evolución: la plana no', !(r.filas[1].pu.q < 0.05), String(r.filas[1].pu.q));
  check('evolución: el q nunca es menor que su p', r.filas.every((f) => !Number.isFinite(f.pu.q) || f.pu.q >= f.pu.p - 1e-12));
  check('evolución: las dos familias se corrigen por separado (cambios y pendientes tienen su propio q)', r.filas.every((f) => (f.pu.q === null) === (f.pu.p === null || !f.suficientePu)) && r.filas[0].pe.q !== undefined);
  check('evolución: cuenta los jugadores distintos y las fechas, sin contar dos veces al mismo', r.jugadores === 8 && r.sesiones === 8 * 4, JSON.stringify({ jugadores: r.jugadores, sesiones: r.sesiones }));
  check('evolución: resume cuántas variables cambian y cuántas tienen tendencia', Number.isInteger(r.conCambio) && Number.isInteger(r.conTendencia) && r.conCambio >= 1, JSON.stringify({ conCambio: r.conCambio, conTendencia: r.conTendencia }));
  check('evolución: devuelve los mínimos que ha usado, para poder escribirlos en pantalla', r.minJugadores === 5 && r.minFechas === 3 && r.minDias === 90);
}

// ---------- La lectura en prosa: que no afirme más de lo que el número sostiene
{
  const serie = (id, base, k) => jug(id, [['2026-01-01', base], ['2026-04-11', base + k], ['2026-07-20', base + 2 * k], ['2026-10-28', base + 3 * k]]);
  const muchos = (k, ruido) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => serie(i, 50 + i, k + (i % 2 ? ruido : -ruido)));
  const r = G.evolucionGrupo([
    { clave: 'a', etiqueta: 'Sube', jugadores: muchos(2, 0.1) },
    { clave: 'b', etiqueta: 'Plana', jugadores: muchos(0, 1.5) },
    { clave: 'c', etiqueta: 'Pocos', jugadores: [serie(1, 50, 2)] },
  ]);
  const t0 = G.lecturaFila(r.filas[0]), t1 = G.lecturaFila(r.filas[1]), t2 = G.lecturaFila(r.filas[2]);
  check('lectura: nunca usa la palabra «mejora» (depende de la dirección de la variable, y eso lo dice el color)', ![t0, t1, t2].some((t) => /mejor/i.test(t)), [t0, t1, t2].join(' | '));
  check('lectura: la que sube lo dice y dice que aguanta la corrección', /goes up/.test(t0) && /survives the correction/.test(t0) && !/does NOT survive/.test(t0), t0);
  check('lectura: la plana avisa de que el contraste no aguanta', /does NOT survive/.test(t1), t1);
  check('lectura: con un solo jugador no contrasta nada y lo dice', /more are needed/.test(t2), t2);
  check('lectura: siempre habla de la tendencia aparte del cambio', [t0, t1].every((t) => /trend/.test(t)));
}

// ---------- Los avisos que acompañan a todo esto
{
  check('está la advertencia de que sin grupo control no hay causalidad', /grupo de control/i.test(G.NOTA_SIN_CONTROL) && /no se puede atribuir/i.test(G.NOTA_SIN_CONTROL));
  check('está la explicación de la corrección por comparaciones múltiples', /Benjamini/i.test(G.NOTA_FDR));
  check('los mínimos están exportados para poder enseñarlos', G.MIN_JUGADORES === 5 && G.MIN_FECHAS_PENDIENTE === 3 && G.MIN_DIAS_PENDIENTE === 90);
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
