// grafico-config.js — la CAPA DE DIBUJO de los gráficos de evolución: tema, lienzo y configuración de Chart.js.
//
// 24/12/2026: sale de `pages-evolucion.js`, que tenía 691 líneas y dependía de 54 módulos —el peor número de todo el dashboard— porque
// mezclaba cuatro responsabilidades: dibujar gráficos, editar sesiones, dar de alta datos a mano y componer la ficha del jugador. Aquí
// vive solo la primera. No hay ningún cambio de comportamiento: el reparto se comprueba con las mismas 3.597 pruebas unitarias y 787 de
// navegador que ya pasaban, que es lo que distingue repartir de reescribir.

import { FUENTE_GRAFICOS } from './fuentes.js';
import './fuentes.js';
import { html, useState, useEffect, useRef, Chart } from './libs.js';
import { fmtDay } from './fechas.js';
import { estiloRef } from './convenio.js';
import { isAsymVariable, asymText } from './catalogo.js';
import { signoDominancia } from './dominancia.js';
import { BANDA_HEX, PAL, colorLado, colorLadoSuave, modoGraficos } from './colores.js';
import { Copiable } from './copiar.js';
import { dayFromNum, dayNum } from './evolucion-formato.js';
import { nf2 as nf } from './util.js';


// Colores del tema actual (variables CSS): el gráfico se vuelve a crear si cambia el tema del sistema.
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export function useTheme() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => setN((x) => x + 1);
    m?.addEventListener?.('change', f);
    return () => m?.removeEventListener?.('change', f);
  }, []);
  return n;
}

// Gráfico con Chart.js (solo líneas/puntos/barras, D20) con el aspecto de los informes del usuario (fondo oscuro, colores de colores.js).
// `build` recibe los colores y devuelve la configuración. Clic sobre el gráfico: copiar imagen.
export function Grafico({ build, label, deps, nombre = 'grafico', alto, onPoint = null }) {
  const ref = useRef(null);
  const hit = useRef(null); // un clic sobre un punto selecciona la medida y no abre el menú de copiar
  // 23/12/2026, fallo que contó el usuario: «si quito Session average L o R y pongo otro filtro, esos dos vuelven a salir de golpe». Ocultar
  // una serie pulsando su nombre en la leyenda es cosa de Chart.js y vive DENTRO del gráfico; este componente destruye y reconstruye el gráfico
  // cada vez que cambia un filtro, el modo de color o la variable, así que lo oculto volvía solo. Aquí se recuerda qué series apagó el usuario
  // —por su nombre, que sobrevive a la reconstrucción— y se vuelven a apagar en el gráfico nuevo.
  const apagadas = useRef(new Set());
  useEffect(() => {
    if (!ref.current || !Chart) return undefined;
    const colors = { text: PAL.texto, muted: PAL.texto, line: PAL.rejilla, accent: PAL.jugador, ok: PAL.texto, fail: PAL.jugador, warn: PAL.texto };
    let chart;
    try {
      const cfg = build(colors);
      if (onPoint) {
        const punto = (els) => { const x = els.find((el) => cfg.data.datasets[el.datasetIndex].side && cfg.data.datasets[el.datasetIndex].data[el.index]?.p); return x ? { side: cfg.data.datasets[x.datasetIndex].side, p: cfg.data.datasets[x.datasetIndex].data[x.index].p } : null; };
        cfg.options.interaction = { mode: 'nearest', intersect: true };
        cfg.options.onClick = (e, els) => { const pt = punto(els); if (pt) onPoint(pt.side, pt.p); };
        hit.current = { punto, cfg };
        cfg.options.onHover = (e, els) => { if (e.native?.target) e.native.target.style.cursor = punto(els) ? 'pointer' : 'default'; };
      }
      // La leyenda recuerda: se apunta lo que el usuario apaga y se respeta al reconstruir.
      const leyenda = (cfg.options.plugins ??= {}).legend ??= {};
      if (leyenda.display !== false) {
        leyenda.onClick = (e, item, lg) => {
          const ch = lg.chart; const vis = ch.isDatasetVisible(item.datasetIndex);
          ch.setDatasetVisibility(item.datasetIndex, !vis);
          const nombreSerie = ch.data.datasets[item.datasetIndex]?.label;
          if (nombreSerie) { if (vis) apagadas.current.add(nombreSerie); else apagadas.current.delete(nombreSerie); }
          ch.update();
        };
      }
      chart = new Chart(ref.current, cfg);
      if (apagadas.current.size) {
        let cambio = false;
        chart.data.datasets.forEach((d, i) => { if (d.label && apagadas.current.has(d.label)) { chart.setDatasetVisibility(i, false); cambio = true; } });
        if (cambio) chart.update();
      }
      if (hit.current) hit.current.chart = chart;
    } catch (e) {
      // 23/12/2026: este `catch` se tragaba el error y dejaba un lienzo en blanco sin una sola pista. Al reescribir el fondo se perdió el
      // complemento de los rótulos y el gráfico desapareció entero: las pruebas pasaron, la consola estaba limpia y solo se vio mirando la
      // captura. Ahora el fallo se escribe en la consola, que es donde la prueba de navegador sí lo caza.
      console.error('The asymmetry chart could not be built:', e?.message ?? e);
    }
    return () => chart?.destroy();
    // 22/12/2026 — `modoGraficos()` ES una dependencia, y olvidarla fue el fallo del primer intento del modo blanco. Un gráfico de
    // lienzo no reacciona a un cambio de CSS: sus colores están DENTRO de la configuración con la que se creó. Al pasar a blanco, el
    // contenedor se ponía blanco y el gráfico seguía con el texto, la rejilla y los ejes en blanco: desaparecían. Hay que destruirlo y
    // volver a construirlo, que es lo que hace este efecto cuando cambia esta dependencia.
  }, [...deps, modoGraficos()]);
  return html`<${Copiable} nombre=${nombre} omitir=${(e) => !!(onPoint && hit.current?.chart && hit.current.punto(hit.current.chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, false)))}><div class="chart-box doc" style=${alto ? `height:${alto}` : ''}><canvas ref=${ref} role="img" aria-label=${label}></canvas></div><//>`;
}

// Puntos donde una serie con signo cruza el cero. Sin ellos el color del tramo tendría que decidirse en el punto de dato y medio tramo quedaría
// pintado del lado equivocado: el gráfico diría que la asimetría es de una pierna cuando ya es de la otra. Se interpola la fecha del cruce y se
// marca `cruce` para que ese punto no lleve marcador ni salga en el tooltip: es geometría, no una sesión (14/12/2026, pedido del usuario).
export function conCrucesCero(datos) {
  const out = [];
  for (let i = 0; i < datos.length; i++) {
    const a = datos[i], b = datos[i + 1];
    out.push(a);
    if (!b || !Number.isFinite(a.y) || !Number.isFinite(b.y)) continue;
    if ((a.y < 0 && b.y > 0) || (a.y > 0 && b.y < 0)) {
      const t = a.y / (a.y - b.y); // proporción del tramo hasta el cero
      out.push({ x: a.x + (b.x - a.x) * t, y: 0, cruce: true });
    }
  }
  return out;
}

const baseOptions = (c, unit, yMin, yMax) => ({
  responsive: true, maintainAspectRatio: false, animation: false,
  plugins: { legend: { labels: { color: c.text, usePointStyle: false, boxWidth: 28 } }, tooltip: { callbacks: { title: (items) => fmtDay(dayFromNum(items[0].parsed.x)) } } },
  scales: {
    x: { type: 'linear', ticks: { color: c.muted, maxTicksLimit: 8, callback: (v) => fmtDay(dayFromNum(v)) }, grid: { color: c.line } },
    y: { min: yMin, max: yMax, title: { display: !!unit, text: unit ?? '', color: c.muted }, ticks: { color: c.muted }, grid: { color: c.line } },
  },
});

// Gráfico único con los dos lados (azul = izquierda, naranja = derecha): sesiones, Personal Average (discontinua) y Personal Best (punteada).
export function lineConfig(c, { sides, series, unit, yMin, yMax, refLines = [], info, sel = [], relleno = true, asimetria = false, margenRuido = null }) {
  const lr = sides.length === 2;
  const sfx = (sd) => (lr ? ` (${sd})` : '');
  const all = sides.flatMap((sd) => series[sd].valid.map((p) => dayNum(p.date)));
  const x0 = all.length ? Math.min(...all) : 0, x1 = all.length ? Math.max(...all) : 1;
  const datasets = [];
  for (const sd of sides) {
    const col = colorLado(sd);
    // 14/12/2026, pedido del usuario: en una variable de asimetría el signo ES la pierna (derecha positiva), así que la serie se pinta con el código
    // de color del resto del dashboard —azul la izquierda, naranja la derecha— y cambia EN EL CRUCE del cero, no en la sesión siguiente.
    const datos = asimetria ? conCrucesCero(series[sd].valid.map((p) => ({ x: dayNum(p.date), y: p.value, p }))) : series[sd].valid.map((p) => ({ x: dayNum(p.date), y: p.value, p }));
    const colorSigno = (y) => colorLado(y >= 0 ? 'R' : 'L');
    const marca = (d, grande, normal) => (d.cruce ? 0 : sel.includes(sd + ':' + d.p.sessionId) ? grande : normal);
    if (asimetria) datasets.push({ side: sd, label: `Session average${sfx(sd)}`, data: datos,
      borderColor: PAL.texto, backgroundColor: PAL.texto,
      segment: { borderColor: (x) => colorSigno((x.p0.parsed.y + x.p1.parsed.y) / 2) },
      pointBackgroundColor: datos.map((d) => (d.cruce ? 'transparent' : colorSigno(d.y))),
      pointBorderColor: datos.map((d) => (d.cruce ? 'transparent' : sel.includes(sd + ':' + d.p.sessionId) ? PAL.texto : colorSigno(d.y))),
      pointBorderWidth: datos.map((d) => marca(d, 3, 1)), pointRadius: datos.map((d) => marca(d, 9, 4)),
      fill: relleno ? { value: 0, above: colorLadoSuave('R'), below: colorLadoSuave('L') } : false,
      hitRadius: 12, tension: 0, borderWidth: 2 });
    else datasets.push({ side: sd, label: `Session average${sfx(sd)}`, data: datos, borderColor: col, backgroundColor: col, pointRadius: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 9 : 4)), pointBorderColor: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? PAL.texto : col)), pointBorderWidth: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 3 : 1)), hitRadius: 12, tension: 0, borderWidth: 2 });
    if (series[sd].excluded.length) datasets.push({ label: `Excluded session${sfx(sd)}`, data: series[sd].excluded.map((p) => ({ x: dayNum(p.date), y: p.value })), showLine: false, borderColor: PAL.texto, backgroundColor: 'transparent', pointStyle: 'crossRot', pointRadius: 6, borderWidth: 2 });
    // el Personal Best no se dibuja como línea (es el punto más alto) y el Personal Average solo si se marca entre las líneas de referencia (10/11/2026)
  }
  // 29/11/2026, pedido del usuario: el hueco entre las dos piernas se rellena con el color de la que va por ENCIMA, en tono suave. Es una sola
  // superficie entre las dos líneas: donde la izquierda va arriba se tiñe de azul y donde va arriba la derecha, de naranja. Se monta sobre la serie
  // de la izquierda, con la de la derecha como objetivo (`fill.target`), y los índices se buscan por el lado y no por su posición en el array: entre
  // una serie y otra puede haberse colado la de las sesiones excluidas. Sin dos piernas no hay hueco que rellenar y no se toca nada.
  if (relleno && lr) {
    const idx = (sd) => datasets.findIndex((d) => d.side === sd);
    const iL = idx('L'), iR = idx('R');
    // `above` es el área en la que ESTA serie (la izquierda) queda por encima del objetivo (la derecha); `below`, al revés. Así cada zona lleva el
    // color de la pierna que la domina, que es lo que se quiere leer de un vistazo.
    if (iL >= 0 && iR >= 0) datasets[iL].fill = { target: iR, above: colorLadoSuave('L'), below: colorLadoSuave('R') };
  }
  refLines.forEach((r) => datasets.push({ label: r.label, data: [{ x: x0, y: r.value }, { x: x1 === x0 ? x0 + 1 : x1, y: r.value }], borderColor: r.color, borderDash: r.dash, borderCapStyle: r.cap ?? 'butt', pointRadius: 0, borderWidth: r.w, fill: false }));
  // El cero es la línea más importante de un gráfico de asimetría, porque es donde cambia la pierna, y hasta hoy era una raya de rejilla más. Se
  // dibuja aparte (no como dataset) para que no aparezca en la leyenda ni en el tooltip, junto a los rótulos que dicen qué lado es cada extremo:
  // así no hay que recordar que el positivo es la derecha (14/12/2026, pedido del usuario).
  const ladosCero = { id: 'asimetriaLados', beforeDatasetsDraw(ch) {
    // La banda del suelo de ruido va DEBAJO de las series: marca la zona indistinguible de cero, donde el vaivén no es información
    // (16/12/2026, pedido del usuario). Solo se pinta si hay margen medido; si no, no hay banda.
    if (!Number.isFinite(margenRuido) || margenRuido <= 0) return;
    const { ctx: g, chartArea: ar, scales } = ch;
    const yA = scales.y.getPixelForValue(margenRuido), yB = scales.y.getPixelForValue(-margenRuido);
    g.save(); g.fillStyle = PAL.ruido; g.fillRect(ar.left, Math.min(yA, yB), ar.right - ar.left, Math.abs(yB - yA)); g.restore();
  },
  afterDatasetsDraw(ch) {
    const { ctx: g, chartArea: ar, scales } = ch; const y0 = scales.y.getPixelForValue(0);
    g.save();
    if (y0 >= ar.top && y0 <= ar.bottom) { g.strokeStyle = PAL.texto; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ar.left, y0); g.lineTo(ar.right, y0); g.stroke(); }
    g.font = `${Chart.defaults.font.size}px ${FUENTE_GRAFICOS}`; g.textAlign = 'right';
    g.fillStyle = colorLado('R'); g.textBaseline = 'top'; g.fillText('Right higher', ar.right - 4, ar.top + 3);
    g.fillStyle = colorLado('L'); g.textBaseline = 'bottom'; g.fillText('Left higher', ar.right - 4, ar.bottom - 3);
    if (Number.isFinite(margenRuido) && margenRuido > 0) {
      g.fillStyle = PAL.muted; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(`± ${nf(margenRuido, 1)} · measurement margin`, ar.left + 4, ar.top + 3);
    }
    g.restore();
  } };
  const o = baseOptions(c, unit, yMin, yMax);
  if (asimetria) o.plugins.tooltip.filter = (it) => !it.raw?.cruce; // los cruces son geometría, no sesiones
  o.plugins.tooltip.callbacks.label = (it) => {
    const p = it.raw?.p;
    return p ? `${it.dataset.label}: ${nf(p.value)} ${unit ?? ''} · ${p.reps ?? '?'} reps` : `${it.dataset.label}: ${nf(it.parsed.y)} ${unit ?? ''}`;
  };
  o.plugins.tooltip.callbacks.afterLabel = (it) => (it.raw?.p && info ? info(it.raw.p.value) : []); // percentil de La Liga y zona de la Premier League del punto
  return { type: 'line', data: { datasets }, options: o, plugins: asimetria ? [ladosCero] : [] };
}


// Asimetría horizontal como en VALD: eje central en 0, azul (izquierda) hacia la izquierda y naranja (derecha) hacia la derecha, con la fecha en el eje vertical.
const ESCALA_FONDO = 2;

export function asymConfig(c, asym, variable, deg = false, ctx = null) {
  // 30/11/2026, decisión del usuario («quiero todos alineados»): el gráfico marca el mismo lado dominante que las tablas. En las variables donde el
  // número más alto es el PEOR —movilidad, tiempo de contacto y demás «más bajo es mejor»— la barra se va hacia el lado bueno, no hacia el grande.
  // Las variables de asimetría de VALD se quedan como están: ahí el signo YA es el lado, no una calidad, y voltearlo sería mentir sobre la pierna.
  const sg = isAsymVariable(variable) ? 1 : signoDominancia(variable);
  const pct = (a) => a.pct * sg;
  const fmtA = (v, d = 1) => (deg ? `${nf(Math.abs(v), d)} °${Math.abs(v) < 0.05 ? '' : v > 0 ? ' R' : ' L'}` : asymText(v, d));
  // 23/12/2026 — EL FONDO DEL GRÁFICO. Dos capas, dibujadas antes que las barras, que contestan lo que una barra sola no puede:
  //   · la franja central gris es el SUELO DE RUIDO: dentro de ella la asimetría no se distingue del error de medición;
  //   · las dos bandas de color son la DISTRIBUCIÓN DE LA PLANTILLA en esa variable (P25–P75 la interior, P5–P95 la exterior),
  //     partidas por el cero para que el azul siga siendo izquierda y el naranja derecha también en el fondo.
  // Chart.js no lee variables CSS, así que los colores entran como texto desde `colores.js` (esa es la regla de los gráficos de lienzo).
  const bz = ctx?.actual?.cohen?.bandas ?? null;
  const l05 = Number.isFinite(bz?.limite05) ? bz.limite05 : null;
  const l1 = Number.isFinite(bz?.limite1) ? bz.limite1 : null;
  const mediana = Number.isFinite(ctx?.ref?.cortes?.[2]) ? ctx.ref.cortes[2] : null;
  const mdc = Number.isFinite(ctx?.margen) ? ctx.margen : null;
  const m = Math.max(1, ...asym.map((a) => Math.abs(a.pct)), l1 ? l1 * 1.2 : 0, mdc ?? 0); const lim = Math.ceil(m * 1.2);
  const fondo = { id: 'fondoAsim', beforeDatasetsDraw(ch) {
    const { ctx: g, chartArea: ar, scales } = ch; if (!ar || !scales.x) return;
    const X = (v) => scales.x.getPixelForValue(v);
    const franja = (a, b, color, alfa) => { const d = X(Math.min(a, b)), h = X(Math.max(a, b)); g.save(); g.globalAlpha = alfa; g.fillStyle = color; g.fillRect(d, ar.top, Math.max(0, h - d), ar.bottom - ar.top); g.restore(); };
    // Las mismas zonas de Cohen que el cuadro métrica a métrica: verde hasta ½ SD, amarillo hasta 1 SD, rojo más allá. La barra que entra en
    // una zona tiene ese grado, y no hay que leer nada para saberlo.
    if (l05 && l1) {
      franja(-lim, lim, BANDA_HEX.verde, 0.26);
      for (const [a, b] of [[-l1, -l05], [l05, l1]]) franja(a, b, BANDA_HEX.amarillo, 0.30);
      for (const [a, b] of [[-lim, -l1], [l1, lim]]) franja(a, b, BANDA_HEX.rojo, 0.32);
    }
    const raya = (v, color, ancho, guion) => { g.save(); g.strokeStyle = color; g.lineWidth = ancho; if (guion) g.setLineDash(guion); g.beginPath(); g.moveTo(X(v), ar.top); g.lineTo(X(v), ar.bottom); g.stroke(); g.restore(); };
    // Del convenio, no a mano: es la misma referencia que dibuja el cuadro métrica a métrica, así que tiene que salir del mismo sitio.
    if (mediana !== null) { const e = estiloRef('p50', ESCALA_FONDO); raya(mediana, e.color, e.w, null); }
    if (mdc !== null) for (const v of [-mdc, mdc]) raya(v, PAL.muted, 1.2, [3, 2]);
  } };
  const etiquetas = { id: 'etiquetasAsim', afterDatasetsDraw(ch) {
    const meta = ch.getDatasetMeta(0); const g = ch.ctx; g.save(); // 13/12/2026: estos rótulos se dibujaban con «bold 12px sans-serif» escrito a mano, así que NUNCA usaron la letra de los gráficos: dentro
    // del mismo dibujo convivían dos tipografías. Lo vio el usuario en una captura. Ahora usan la misma que Chart.js.
    g.font = `bold ${Chart.defaults.font.size}px ${FUENTE_GRAFICOS}`; g.fillStyle = PAL.texto; g.textBaseline = 'middle';
    meta.data.forEach((bar, i) => { const v = pct(asym[i]); g.textAlign = v >= 0 ? 'left' : 'right'; g.fillText(deg ? `${nf(Math.abs(v), 1)} °` : `${nf(Math.abs(v), 1)} %`, bar.x + (v >= 0 ? 6 : -6), bar.y); });
    g.restore(); } };
  return { type: 'bar', plugins: [fondo, etiquetas], data: { labels: asym.map((a) => fmtDay(a.date)), datasets: [{ label: deg ? 'Asymmetry (°)' : 'Asymmetry (%)', data: asym.map(pct), backgroundColor: asym.map((a) => (pct(a) >= 0 ? PAL.der : PAL.izq)), barPercentage: 0.7 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: { padding: { right: 36, left: 4 } },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (it) => { const a = asym[it.dataIndex]; return `${fmtA(it.parsed.x)}${a.left === null || a.right === null ? '' : ` · L ${nf(a.left)} / R ${nf(a.right)} ${variable.unit ?? ''}`}`; } } } },
      scales: { x: { min: -lim, max: lim, title: { display: true, text: deg ? 'Interlimb asymmetry (°, right − left) · left ◄  ► right' : 'Interlimb asymmetry (%) · left ◄  ► right', color: PAL.texto }, ticks: { color: PAL.texto, callback: (v) => `${Math.abs(v)}` }, grid: { color: (ctx) => (ctx.tick.value === 0 ? PAL.texto : PAL.rejilla) } },
        y: { ticks: { color: PAL.texto }, grid: { display: false } } } } };
}

// Comparar dos medidas de un jugador (clic en dos puntos del gráfico o elección aquí). 26/11/2026, pedido del usuario: el cuadro deja de hacer
// análisis estadístico —fuera el valor de p, el intervalo de confianza, el cambio mínimo detectable y el cambio mínimo importante (SWC)— y pasa a
// enseñar las tres diferencias que se miran de verdad: entre las dos medidas elegidas, y la medida posterior frente al Personal Average y al
// Personal Best del jugador en esa variable y ese lado.
