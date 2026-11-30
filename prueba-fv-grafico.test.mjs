// Aspecto del gráfico carga-velocidad (10/11/2026): Balanced en el amarillo del P50 La Liga; ecuación arriba a la derecha, pequeña y sin negrita. Datos sintéticos.
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><body></body>'); globalThis.window = dom.window; globalThis.document = dom.window.document;
const { fvChartConfig } = await import('./pages-fv.js');
const { PAL } = await import('./colores.js');
let failed = 0;
const check = (n, c, x = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${x}`); if (!c) failed++; };
const pts = [{ load: 50, velocity: 1.3 }, { load: 70, velocity: 1.1 }, { load: 90, velocity: 0.9 }];
const REF = [{ load: 50, velocity: 1.1 }, { load: 100, velocity: 0.6 }];
const fit1 = { points: pts, a: -0.01, b: 1.8, r2: 0.99, ok: true, rm1: 147, mvt: 0.33, pmaxLoad: 90, pmaxVel: 0.9 };
const cfg = fvChartConfig({ series: [{ fit: fit1, label: 'X · 30/11/2026', principal: true }], reference: REF, name: 'X' });
const bal = cfg.data.datasets.find((d) => /Balanced/.test(d.label));
check('Balanced en el amarillo de La Liga (P50)', bal.borderColor === PAL.laLiga && bal.backgroundColor === PAL.laLiga, bal.borderColor);
const calls = []; const ctx = { save() {}, restore() {}, fillText: (t, x, y) => calls.push({ t, x, y, font: ctx.font, align: ctx.textAlign }), set font(v) { this._f = v; }, get font() { return this._f; } };
const area = { left: 80, right: 900, top: 20 };
cfg.plugins.find((p) => p.id === 'fvfondo').afterDraw({ ctx, chartArea: area });
const c = calls[0];
check('ecuación dibujada una vez, con y = … y R²', calls.length === 1 && /y = /.test(c.t) && /R²/.test(c.t), JSON.stringify(c));
check('ecuación arriba a la derecha (alineada a la derecha, junto al borde del área)', c.align === 'right' && c.x > area.right - 30 && c.x <= area.right, `${c.align} ${c.x}`);
check('ecuación sin negrita y de tamaño pequeño (≤ 12 px)', !/bold/.test(c.font) && Number(/(\d+)px/.exec(c.font)?.[1]) <= 12, c.font);

// --- 30/11/2026, pedido del usuario: el 1RM estimado y la potencia óptima marcados en el gráfico, y varias fechas superpuestas.
const et = (re) => cfg.data.datasets.find((d) => re.test(d.label ?? ''));
const m1 = et(/^1RM est\./);
check('el 1RM estimado se marca con su valor en kg', !!m1 && /147/.test(m1.label), m1?.label);
check('…en el punto (1RM, MVT), con una línea de puntos que enseña que es una extrapolación',
  !!m1 && m1.data.at(-1).x === 147 && m1.data.at(-1).y === 0.33 && Array.isArray(m1.borderDash) && m1.borderDash.length > 0, JSON.stringify(m1?.data));
const mp = et(/^Potencia óptima/);
check('la potencia óptima se marca con su CARGA en kg, no en vatios', !!mp && /90,0 kg/.test(mp.label) && !/W/.test(mp.label), mp?.label);
check('…en el punto (Fo÷2, Vo÷2), como un punto suelto sin línea', !!mp && mp.data[0].x === 90 && mp.data[0].y === 0.9 && mp.showLine === false);
check('el eje llega hasta el 1RM estimado, que queda a la derecha de las cargas probadas', cfg.options.scales.x.max >= 147, String(cfg.options.scales.x.max));
check('el eje de velocidad baja hasta la MVT, para que el punto del 1RM se vea', cfg.options.scales.y.min <= 0.33, String(cfg.options.scales.y.min));

const fit2 = { points: [{ load: 50, velocity: 1.2 }, { load: 90, velocity: 0.8 }], a: -0.01, b: 1.7, r2: 0.98, ok: true, rm1: 137, mvt: 0.33, pmaxLoad: 85, pmaxVel: 0.85 };
const dos = fvChartConfig({ series: [{ fit: fit1, label: 'X · 30/11/2026', principal: true }, { fit: fit2, label: '01/09/2026', principal: false }], reference: REF, name: 'X' });
const curvas = dos.data.datasets.filter((d) => !/Balanced|regresión|1RM est\.|Potencia óptima/.test(d.label ?? ''));
check('con dos fechas se dibujan dos curvas, cada una con su fecha en la leyenda', curvas.length === 2 && /30\/11\/2026/.test(curvas[0].label) && /01\/09\/2026/.test(curvas[1].label), JSON.stringify(curvas.map((d) => d.label)));
check('la fecha elegida va en blanco y la superpuesta en otro color', curvas[0].borderColor === '#FFFFFF' && curvas[1].borderColor !== '#FFFFFF', `${curvas[0].borderColor} / ${curvas[1].borderColor}`);
check('cada curva lleva su propia recta de regresión', dos.data.datasets.filter((d) => /· regresión$/.test(d.label ?? '')).length === 2);
check('las rectas de regresión no ensucian la leyenda', dos.options.plugins.legend.labels.filter({ text: 'X · 30/11/2026 · regresión' }) === false);
check('los marcadores se dibujan solo para la fecha elegida, no para cada curva',
  dos.data.datasets.filter((d) => /^1RM est\.|^Potencia óptima/.test(d.label ?? '')).length === 2 && /147/.test(dos.data.datasets.find((d) => /^1RM est\./.test(d.label)).label));
check('la superposición mete los puntos de las dos fechas en el rango del eje', dos.options.scales.x.min <= 50);
const sinMarcas = fvChartConfig({ series: [{ fit: fit1, label: 'X', principal: true }], reference: REF, name: 'X', marcadores: false });
check('se pueden quitar los marcadores', !sinMarcas.data.datasets.some((d) => /^1RM est\.|^Potencia óptima/.test(d.label ?? '')));

process.exit(failed ? 1 : 0);
