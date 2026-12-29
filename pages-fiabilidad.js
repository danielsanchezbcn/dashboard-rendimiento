// pages-fiabilidad.js — «¿cuánto baila cada test por sí solo?» (5/12/2026).
//
// Es la pantalla que sostiene todo lo demás del suelo de ruido: aquí se ve, test por test y variable por variable, cuánto se mueve el número sin
// que haya pasado nada, y si ese baile es menor o mayor que el cambio que al usuario le importaría detectar. Las cuentas están en ruido.js.
//
// LO QUE NO HACE, A PROPÓSITO: no esconde ni corrige nada. Una variable que baila mucho sigue mostrándose en todas las demás pantallas; lo que
// cambia es que ahora se sabe cuánto fiarse. Y no inventa un suelo de ruido donde no hay datos: por debajo de diez parejas de sesiones cercanas
// no se publica ninguna cifra, porque un error típico mal medido es peor que ninguno.

import { html, useMemo, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Msg, useLoad } from './componentes.js';
import { Copiable } from './copiar.js';
import { dn } from './nombres.js';
import { playerLabel } from './jugadores.js';
import { nf } from './util.js';
import { isViewable } from './relativos.js';
import * as EX from './excentrica.js';
import { asimetriaCohen } from './percentiles.js';
import { isAsymVariable } from './catalogo.js';
import { valoresSospechosos, sesionesDuplicadas, variablesSinCriterio, paresDuplicados, sesionesIncompletas, FACTOR_SOSPECHA, HABITUAL } from './salud-datos.js';
import { Calidad } from './ruido-ui.js';
import * as RU from './ruido.js';

const VENTANAS = [[3, '3 days'], [7, '7 days'], [14, '14 days'], [21, '21 days'], [30, '30 days']];

export function Fiabilidad({ query = {}, setQ = null }) {
  const { db, version } = useApp();
  const [ventana, setVentana] = useState(RU.VENTANA_DIAS);
  const { data, error } = useLoad(async () => {
    const [sessions, tests, variables, players] = await Promise.all([db.sessions.toArray(), db.tests.toArray(), db.variables.toArray(), db.players.toArray()]);
    return { sessions: sessions.filter((s) => !s.status || s.status === 'valid'), tests, variables, players };
  }, [db, version]);

  const filas = useMemo(() => {
    if (!data) return [];
    const nomTest = new Map(data.tests.map((t) => [t.id, t.name]));
    const porVar = new Map(data.variables.map((v) => [v.id, v]));
    const mapa = RU.ruidoPorColumna(data.sessions, { ventana });
    const out = [];
    for (const r of mapa.values()) {
      const v = porVar.get(r.variableId);
      if (!v || !isViewable(v)) continue;
      out.push({ ...r, test: nomTest.get(r.testId) ?? '—', variable: v.name, esAsim: isAsymVariable(v), unidad: v.unit ?? '' });
    }
    // Primero lo que peor se porta: es lo que hay que saber.
    return out.sort((a, b) => (b.calidad?.ratio ?? -1) - (a.calidad?.ratio ?? -1));
  }, [data, ventana]);

  // ---- SALUD DE LOS DATOS (28/12/2026). Va en esta pantalla porque contesta a la misma pregunta que el resto: cuánto me puedo fiar de estos
  // números. La diferencia es que arriba el enemigo es el ruido de medida y aquí es un dato concreto que está moviendo el listón de todos.
  // El nombre se resuelve con `playerLabel`, el mismo de todo el dashboard, para que un jugador se llame igual en todas las pantallas.
  const nombreJugador = (id) => { const p = (data?.players ?? []).find((x) => x.id === id); return p ? playerLabel(p) : `#${id}`; };
  const salud = useMemo(() => (data ? {
    sospechosos: valoresSospechosos(data),
    duplicadas: sesionesDuplicadas(data),
    sinCriterio: variablesSinCriterio(data),
    pares: paresDuplicados(data),
    incompletas: sesionesIncompletas(data),
  } : null), [data]);

  // ---- LA PUERTA DE LA FASE EXCÉNTRICA (23/12/2026). Dos preguntas distintas, y con los datos del usuario solo una tiene respuesta:
  //   1. ¿Se estrecharía el SUELO DE RUIDO? No se puede saber sin parejas de sesiones próximas, y el SL CMJ casi nunca las tiene.
  //      Se enseña igualmente, diciendo cuántas parejas hay, porque el hueco ES la información: sin sesiones repetidas, la fiabilidad
  //      de ese test no está establecida y la regla de «cambio real» no se apoya en nada medido.
  //   2. ¿Se estrecharía la DISPERSIÓN DE LA PLANTILLA, que es la que fija las bandas de Cohen? Esta sí se puede contestar, y es
  //      además donde el daño ocurre hoy: una dispersión inflada ensancha la banda y vuelve «normal» una asimetría que no lo es.
  // Se llama a `asimetriaCohen`, la misma función que usan las pantallas, y no a una cuenta paralela: dos cuentas del mismo concepto
  // acabarían dando dos números distintos.
  const puerta = useMemo(() => {
    if (!data) return null;
    const test = data.tests.find((t) => EX.puertaDe(t));
    if (!test) return null;
    const cfg = EX.puertaDe(test);
    const suyas = data.variables.filter((v) => v.testId === test.id);
    const p = EX.puertaPara({ ...test }, data.variables, { velocidad: cfg.sugeridoVel });
    if (!p) return null;
    const exc = suyas.filter(EX.esVariableExcentrica);
    const sesTest = data.sessions.filter((x) => x.testId === test.id);
    const cuenta = EX.recuento(sesTest, p);
    const filtradas = EX.sesionesFiltradas(sesTest, p);
    const antes = RU.ruidoPorColumna(sesTest, { ventana });
    const despues = RU.ruidoPorColumna(filtradas, { ventana });
    const players = Object.fromEntries(data.players.map((pl) => [pl.id, pl]));
    const filas = [];
    for (const v of exc) {
      const ba = asimetriaCohen({ sessions: sesTest, variable: v, players, basis: 'pa', minN: 2 });
      const bd = asimetriaCohen({ sessions: filtradas, variable: v, players, basis: 'pa', minN: 2, puerta: null });
      const ruidoDe = (mapa) => ['L', 'R'].map((l) => mapa.get(RU.claveRuido(test.id, v.id, l))).filter(Boolean);
      filas.push({ v, sdA: ba.bandas?.sd ?? null, nA: ba.bandas?.n ?? 0, sdD: bd.bandas?.sd ?? null, nD: bd.bandas?.n ?? 0,
        ruidoA: ruidoDe(antes), ruidoD: ruidoDe(despues) });
    }
    const paresTest = RU.parejasCercanas(sesTest, { ventana }).length;
    return { test, cfg, cuenta, filas, paresTest };
  }, [data, ventana]);

  const parejas = useMemo(() => (data ? RU.parejasCercanas(data.sessions, { ventana }).length : 0), [data, ventana]);
  const malas = filas.filter((f) => f.calidad?.clave === 'mala').length;

  return html`<div>
    <h1 class="page-title">Test reliability</h1>
    <${Card} titulo="How much each test moves on its own">
      <p>If you repeat a test on a player with nothing happening in between, the number does not come out the same. This screen measures that movement with <strong>your own data</strong>: it looks for pairs of sessions of the same player and the same test a few days apart and sees how much the value moved.</p>
      <p class="muted">The two columns that matter are <strong>«Moves»</strong> —how much the number moves on its own— and <strong>«Change that matters»</strong> —how big a change has to be to mean something—. If the first is larger than the second, that test is no use for following a player over time, although it still works for comparing them with their team-mates.</p>
      <div class="filters">
        <label>Maximum gap between the two sessions
          <select value=${String(ventana)} onChange=${(e) => { setVentana(Number(e.target.value)); setQ?.({ fv: e.target.value }); }}>
            ${VENTANAS.map(([d, n]) => html`<option key=${d} value=${String(d)}>${n}</option>`)}
          </select>
        </label>
      </div>
      <p class="muted">The longer the window, the more pairs there are —and the steadier the measure— but more of the player’s genuine change leaks in too, and the movement comes out inflated. Seven days is the default.</p>
      ${error ? html`<p class="status fail" role="status">${error}</p>` : null}
      ${!data ? html`<p class="muted">Computing…</p>` : html`
        <p><strong>${parejas}</strong> usable session pairs with this window. ${filas.length} variables are published; the rest do not reach ${RU.MIN_PAREJAS} pairs and are deliberately left blank, because with fewer the measure of the movement is itself noise.</p>
        ${malas ? html`<p class="status warn" role="status">${malas} of ${filas.length} variables move more than what you would care to detect. They work for comparing between players, not for following one.</p>` : null}`}
    <//>
    ${filas.length ? html`<${Card} titulo="Variable a variable">
      <${Copiable} nombre="fiabilidad"><div class="table-wrap alto-limitado"><table class="calor fiabilidad">
        <thead><tr>
          <th scope="col">Test · variable</th>
          <th scope="col" class="num" title="How much the number moves on its own, in its own units. It is the typical error.">Moves</th>
          <th scope="col" class="num" title="The same movement as a percentage. It is not computed on variables that can be negative, such as the asymmetries.">Moves %</th>
          <th scope="col" class="num" title="How big a change has to be to mean something: a fifth of what the players spread between themselves.">Change that matters</th>
          ${/* 27/12/2026: los dos acrónimos se escriben AQUÍ, que es donde se calculan y donde el usuario puede ir a ver el número. Las marcas de
               las otras pantallas dicen «reliable change» y «reliable asymmetry» sin nombrar umbral, precisamente porque el umbral no es el mismo
               en las dos: el del cambio arrastra el error de DOS mediciones (×√2) y el de una asimetría el de una sola. Son columnas distintas, y
               «Change that matters» no es ninguna de las dos: es el SWC, un quinto de lo que se separan los jugadores entre sí. */ ''}
          <th scope="col" class="num" title="How much a player has to move between two tests before you can say they really moved. This is the threshold behind «reliable change»: the typical error for two measurements, hence the √2.">Detectable change (MDC₉₅)</th>
          <th scope="col" class="num" title="How much a single measurement can be out by. An asymmetry smaller than this cannot be told apart from zero. This is the threshold behind «reliable asymmetry», and it is smaller than the one above because only one measurement is involved.">Single-measure margin</th>
          <th scope="col" class="num">Pairs</th>
          <th scope="col">What it is good for</th>
        </tr></thead>
        <tbody>${filas.map((f) => html`<tr key=${f.clave}>
          <th scope="row">${dn(f.test)} · ${dn(f.variable)}${f.lado !== 'S' ? html` <small class=${f.lado === 'L' ? 'asim-l' : f.lado === 'R' ? 'asim-r' : 'asim-m'}>${f.lado}</small>` : null}</th>
          <td class="num">${nf(f.te, 2)}${f.unidad ? html` <small class="muted">${f.unidad}</small>` : null}</td>
          <td class="num">${f.cv === null ? html`<span class="muted">—</span>` : `${nf(f.cv, 1)} %`}</td>
          <td class="num">${f.swc === null ? html`<span class="muted">—</span>` : nf(f.swc, 2)}</td>
          <td class="num">${nf(f.mdc95, 2)}</td>
          <td class="num">${f.esAsim || f.lado !== 'S' ? `± ${nf(f.margen, 1)}` : html`<span class="muted">± ${nf(f.margen, 1)}</span>`}</td>
          <td class="num">${f.n}</td>
          <td><${Calidad} calidad=${f.calidad} /></td>
        </tr>`)}</tbody>
      </table></div><//>
      <p class="muted">Hopkins’ method: the movement is the standard deviation of the differences between the two sessions divided by √2 (divided because the difference between two measurements carries the error of both). The change that matters is 0,2 × the between-player spread, Cohen’s convention for a «small effect». The detectable change is the movement × 2,77.</p>
    <//>` : null}
    ${puerta && puerta.cuenta.total ? html`<${Card} titulo=${`Did that repetition actually demand the eccentric phase? · ${dn(puerta.test.name)}`}>
      <p>To measure the ability to brake, braking has to have happened. A jump in which the player descends slowly still produces an
        eccentric value, with its decimals and its colour, but it does not measure what it claims to. Cohen and colleagues put it like this:
        «it cannot be stressed enough that taxing eccentric deceleration capability is a prerequisite to quantifying it», and they propose
        ${nf(puerta.cfg.sugeridoVel, 2)} m/s of descent velocity as a target in this test.</p>
      <p class="muted">This table changes nothing: it shows what would happen if you switched the threshold on in Settings. <strong>${puerta.cuenta.fuera}</strong> of ${puerta.cuenta.total} eccentric readings (leg by leg) would be left out.
        ${puerta.cuenta.sinMedida ? html` ${puerta.cuenta.sinMedida} have no velocity measured: those are never discarded, because a missing value is not a bad value.` : null}</p>
      <div class="table-wrap"><table>
        <thead><tr><th scope="col">Variable</th><th scope="col" class="num" title="Standard deviation of the asymmetry across this team, with every repetition.">Spread: all</th><th scope="col" class="num" title="The same standard deviation with only the repetitions that pass the threshold.">Spread: only the qualifying ones</th><th scope="col" class="num">Difference</th><th scope="col" class="num">Players</th></tr></thead>
        <tbody>${puerta.filas.filter((f) => f.nA > 0).map((f) => {
    const d = f.sdA && f.sdD ? ((f.sdD - f.sdA) / f.sdA) * 100 : null;
    return html`<tr key=${f.v.id}>
          <th scope="row">${dn(f.v.name)}</th>
          <td class="num">${f.sdA === null ? html`<span class="muted">—</span>` : nf(f.sdA, 1)}</td>
          <td class="num">${f.sdD === null ? html`<span class="muted">—</span>` : nf(f.sdD, 1)}</td>
          <td class="num">${d === null ? html`<span class="muted">—</span>` : html`<span class=${d < 0 ? 'ok' : 'muted'}>${d > 0 ? '+' : ''}${nf(d, 0)} %</span>`}</td>
          <td class="num">${f.nA}${f.nD !== f.nA ? html` <small class="muted">→ ${f.nD}</small>` : null}</td>
        </tr>`;
  })}</tbody>
      </table></div>
      <p class="muted">The <strong>between-player spread</strong> is the standard deviation of the asymmetry across this team, and it is what sets
        Cohen’s bands: the band starts at the mean plus half a standard deviation. If the spread drops, the bands narrow and an asymmetry
        that reads as normal today may stop being normal. Put the other way round: a few jumps in which nobody braked are raising the bar
        for everyone else.</p>
      ${puerta.paresTest < RU.MIN_PAREJAS ? html`<p class="muted"><strong>What this table can NOT answer.</strong> The other question
        —whether the noise floor would narrow— needs pairs of sessions of the same player a few days apart, and this test has ${puerta.paresTest} (the minimum is ${RU.MIN_PAREJAS}). That means something bigger than an empty table: <strong>the reliability of ${dn(puerta.test.name)} is not established</strong>, so the «reliable change» rule on its variables rests on nothing
        measured. It is fixed by repeating the test on about ten healthy players three or four days apart, once.</p>` : null}
      <p class="muted">The ${nf(puerta.cfg.sugeridoVel, 2)} m/s threshold is the one the authors <em>suggest</em>, not a validated cut-off:
        their words are «we propose it as a potential target». There is no countermovement depth criterion because the article proposes
        none, and a number put there by the dashboard would look like theirs.</p>
    <//>` : null}
    ${salud && (salud.sospechosos.length || salud.duplicadas.length || salud.sinCriterio.length || salud.pares.length || salud.incompletas.length) ? html`<${Card} titulo="Data health">
      <p>The asymmetry grades come from the <strong>mean + SD</strong> across all your players, which is Daniel Cohen's convention and is not going to change. But a
        mean and a standard deviation move with a single extreme value, so one record can raise the bar for everybody. Nothing here is excluded
        automatically: a strange value can be a bad measurement or the finding of the year, and that is not the dashboard's call.</p>

      ${salud.sospechosos.length ? html`<h4 class="sec-titulo">Values far from their own variable</h4>
      <p class="muted">At or above ${FACTOR_SOSPECHA}× the median of that variable, magnitudes only. <strong>Asymmetries are never listed here</strong>: a real
        50 % asymmetry sits far above its median by definition, and flagging it would be asking you to delete your best findings.</p>
      <div class="table-wrap alto-limitado"><table>
        <thead><tr>
          <th scope="col">Test · variable</th><th scope="col" class="num">Value</th><th scope="col" class="num">× median</th>
          <th scope="col">Player · date</th><th scope="col">HIGH threshold if you excluded it</th>
        </tr></thead>
        <tbody>${salud.sospechosos.map((r) => {
    const sube = r.umbrales.altaSin > 0 ? (100 * (r.umbrales.alta - r.umbrales.altaSin)) / r.umbrales.altaSin : 0;
    return html`<tr key=${`${r.variableId}-${r.playerId}-${r.fecha}-${r.lado}-${r.valor}`}>
          <th scope="row">${dn(r.test)} · ${dn(r.variable)}</th>
          <td class="num">${nf(r.valor, 0)}${r.unidad ? html` <small class="muted">${r.unidad}</small>` : null}</td>
          <td class="num">${nf(r.veces, 1)}</td>
          <td>${nombreJugador(r.playerId)} <small class="muted">${r.fecha ?? ''}${r.lado !== 'S' ? ` · ${r.lado}` : ''}</small></td>
          <td>${nf(r.umbrales.alta, 0)} → <strong>${nf(r.umbrales.altaSin, 0)}</strong> ${sube >= 1 ? html`<span class="status warn">−${nf(sube, 0)} %</span>` : html`<span class="muted">barely moves it</span>`}</td>
        </tr>`;
  })}</tbody>
      </table></div>` : null}

      ${salud.duplicadas.length ? html`<h4 class="sec-titulo">The same session recorded twice</h4>
      <p class="muted">Same player, same test, same day. One of the two is usually left over, but which one is yours to say.</p>
      <ul>${salud.duplicadas.map((x) => html`<li key=${`${x.playerId}-${x.testId}-${x.fecha}`}>${nombreJugador(x.playerId)} · ${dn(x.test)} · ${x.fecha} <strong>×${x.n}</strong></li>`)}</ul>` : null}

      ${/* 29/12/2026 — nace de un caso real: el cuadro «Compensation or capacity?» de Unai decía «No SL CMJ for this player» y el jugador sí tenía
            SL CMJ; lo que le faltaba a su sesión del 02/12 eran dos variables. Una sesión incompleta no da error: se cuela y hace hablar a una
            pantalla de una ausencia que no es la que parece. */ ''}
      ${salud.incompletas.length ? html`<h4 class="sec-titulo">Sessions missing a variable the rest of that test has</h4>
      <p class="muted">The variable is in at least ${Math.round(HABITUAL * 100)} % of that test's sessions and is not in this one, so it was in routine use when this session was recorded. Usually an import that arrived short. Nothing is wrong with the session itself; what it does is make a screen say a measure is missing without saying it is only missing <em>here</em>.</p>
      <ul>${salud.incompletas.map((x) => html`<li key=${`${x.playerId}-${x.testId}-${x.fecha}`}>${nombreJugador(x.playerId)} · ${dn(x.test)} · ${x.fecha} — missing <strong>${x.faltan.map((f) => dn(f.nombre)).join(', ')}</strong> <small class="muted">(present in the other sessions of this test)</small></li>`)}</ul>` : null}

      ${salud.pares.length ? html`<h4 class="sec-titulo">Two variables that will show the same asymmetry</h4>
      <p class="muted">A relative variable divides both sides by the same body mass, so its asymmetry is identical to the absolute one it comes
        from. With both switched on for Asymmetries, the table shows the same figure twice under two names. Which of the two you keep is yours to
        decide, in the catalogue: the dashboard shows what you configured and does not pick for you.</p>
      <ul>${salud.pares.map((x) => html`<li key=${`${x.testId}-${x.relativaId}`}>${dn(x.test)} · <strong>${dn(x.absoluta)}</strong> and <strong>${dn(x.relativa)}</strong></li>`)}</ul>` : null}

      ${salud.sinCriterio.length ? html`<h4 class="sec-titulo">Variables with data that cannot be graded</h4>
      <p class="muted">No direction and no scale of their own, so the dashboard does not know whether more is better or worse and leaves them out of
        every percentile. Asymmetries are not listed: having no direction is correct for them.</p>
      <ul>${salud.sinCriterio.map((x) => html`<li key=${x.variableId}>${dn(x.test)} · <strong>${dn(x.variable)}</strong></li>`)}</ul>` : null}
    <//>` : null}
  </div>`;
}
