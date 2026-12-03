// contrastes.js — los contrastes que necesita «Evolución del grupo» (3/12/2026). Lógica pura: ni base de datos ni interfaz.
//
// POR QUÉ ESTE MÓDULO. El usuario trajo un informe de un compañero suyo —primer CMJ contra último CMJ de un grupo de jugadores— con contrastes
// apareados, intervalos de confianza, corrección por comparaciones múltiples y pendientes individuales, y pidió llevarlo al dashboard. Nada de eso
// se puede improvisar: un intervalo de confianza mal calculado no avisa de que está mal, simplemente miente con buena letra. Así que la aritmética
// vive aquí, aparte, y cada función está comprobada contra los valores de SciPy en `prueba-contrastes.test.mjs`, no contra mi propia cuenta.
//
// LO QUE NO HACE, a propósito: modelos mixtos. El informe original ajusta por momento de temporada, MD-1 y etiquetas con modelos longitudinales de
// efectos aleatorios. Eso no se improvisa en JavaScript sin una librería contrastada, y además es justo donde el efecto del informe se encogía
// (potencia pasaba de p=0,002 a p=0,120). Si hace falta ese ajuste, lo honesto es exportar los datos y correrlo en R o Python.

// ---------- Núcleo numérico ----------

// Logaritmo de la función gamma (Lanczos). Base de todo lo demás.
export function lnGamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += g[j] / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

// Función beta incompleta regularizada I_x(a,b), por fracción continua (Lentz). Es lo que convierte una t en una probabilidad.
export function betaI(x, a, b) {
  if (!(x > 0)) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  // La fracción continua converge rápido solo en un lado; en el otro se usa la simetría I_x(a,b) = 1 − I_{1−x}(b,a).
  if (x < (a + 1) / (a + b + 2)) return (bt * cf(x, a, b)) / a;
  return 1 - (Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + b * Math.log(1 - x) + a * Math.log(x)) * cf(1 - x, b, a)) / b;
}
function cf(x, a, b) {
  const EPS = 3e-16, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

// Función gamma incompleta regularizada P(a,x): serie por debajo del punto de corte, fracción continua por encima. Solo se usa para la normal.
function gammaP(a, x) {
  if (!(x > 0)) return 0;
  if (x < a + 1) {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  }
  const FPMIN = 1e-300;
  let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
  for (let i = 1; i <= 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

// Función de distribución de la normal tipificada.
export function normCdf(z) {
  if (!Number.isFinite(z)) return Number.isNaN(z) ? NaN : z > 0 ? 1 : 0;
  const erf = z >= 0 ? gammaP(0.5, (z * z) / 2) : -gammaP(0.5, (z * z) / 2);
  return 0.5 * (1 + erf);
}

// Función de distribución de la t de Student con `df` grados de libertad.
export function tCdf(t, df) {
  if (!Number.isFinite(t) || !(df > 0)) return NaN;
  const p = 0.5 * betaI(df / (df + t * t), df / 2, 0.5);
  return t > 0 ? 1 - p : p;
}

// p bilateral de una t. Es lo que se publica en las tablas.
export function pBilateralT(t, df) {
  if (!Number.isFinite(t) || !(df > 0)) return NaN;
  return betaI(df / (df + t * t), df / 2, 0.5);
}

// Cuantil de la t (la inversa de tCdf), por bisección. Se usa para el intervalo de confianza: t(0,975; n−1).
export function tInv(p, df) {
  if (!(p > 0) || !(p < 1) || !(df > 0)) return NaN;
  let lo = -200, hi = 200;
  for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ---------- Resúmenes básicos ----------

export const finitos = (xs) => (xs ?? []).filter((x) => Number.isFinite(x));
export function media(xs) { const v = finitos(xs); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
// Desviación típica MUESTRAL (n − 1), como en todo el dashboard.
export function sd(xs) {
  const v = finitos(xs);
  if (v.length < 2) return null;
  const m = media(v);
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
}
export function mediana(xs) {
  const v = finitos(xs).slice().sort((a, b) => a - b);
  if (!v.length) return null;
  const k = v.length >> 1;
  return v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2;
}
// Cuantil por interpolación lineal entre órdenes (el método 7 de R, que es el habitual).
export function cuantil(xs, q) {
  const v = finitos(xs).slice().sort((a, b) => a - b);
  if (!v.length) return null;
  if (v.length === 1) return v[0];
  const h = (v.length - 1) * q, lo = Math.floor(h), hi = Math.ceil(h);
  return v[lo] + (h - lo) * (v[hi] - v[lo]);
}

// ---------- Contraste apareado ----------

// `pares` = [{ antes, despues }]. Devuelve el cambio medio, su intervalo de confianza y la t apareada, que es la del informe original.
// Si todos los cambios son idénticos la desviación es 0 y no hay contraste posible: se dice, en vez de devolver un p imposible.
export function contrasteApareado(pares, { confianza = 0.95 } = {}) {
  // Se exigen las DOS medidas. Restar sin comprobarlo sería un error silencioso: `4 - null` da 4 en JavaScript, así que un jugador sin medida
  // inicial entraría en el contraste con una mejora inventada de +4. Lo encontró la prueba, no la lectura del código.
  const dif = (pares ?? []).filter((p) => Number.isFinite(p?.antes) && Number.isFinite(p?.despues)).map((p) => p.despues - p.antes);
  const n = dif.length;
  if (n < 2) return { n, cambio: n === 1 ? dif[0] : null, sd: null, ic: null, t: null, df: null, p: null, suben: n === 1 && dif[0] > 0 ? 1 : 0, razon: 'Hacen falta al menos 2 jugadores con dos medidas.' };
  const m = media(dif), s = sd(dif);
  const suben = dif.filter((x) => x > 0).length, bajan = dif.filter((x) => x < 0).length;
  if (!(s > 0)) return { n, cambio: m, sd: 0, ic: [m, m], t: null, df: n - 1, p: null, suben, bajan, razon: 'Todos los jugadores cambian exactamente lo mismo: no hay variabilidad con la que contrastar.' };
  const ee = s / Math.sqrt(n), df = n - 1;
  const t = m / ee, tc = tInv(1 - (1 - confianza) / 2, df);
  return { n, cambio: m, sd: s, ee, ic: [m - tc * ee, m + tc * ee], t, df, p: pBilateralT(t, df), suben, bajan, razon: null };
}

// ---------- Wilcoxon de rangos con signo ----------

// La comprobación no paramétrica que el informe usa al lado de la t. Aproximación normal con corrección por continuidad y por empates, que es la
// que se usa con muestras de este tamaño; con muy pocos datos el p es orientativo y por eso se devuelve `aprox`.
export function wilcoxon(diferencias) {
  const d = finitos(diferencias).filter((x) => x !== 0);
  const n = d.length;
  if (n < 1) return { n, W: null, z: null, p: null, razon: 'No hay ninguna diferencia distinta de cero.' };
  const abs = d.map((x) => Math.abs(x));
  const orden = abs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const rango = new Array(n);
  let empates = 0;
  for (let i = 0; i < n;) {
    let j = i;
    while (j + 1 < n && orden[j + 1][0] === orden[i][0]) j++;
    const r = (i + j + 2) / 2;                                  // rango medio del grupo de empatados
    for (let k = i; k <= j; k++) rango[orden[k][1]] = r;
    const t = j - i + 1;
    if (t > 1) empates += t ** 3 - t;
    i = j + 1;
  }
  const wMas = d.reduce((a, x, i) => a + (x > 0 ? rango[i] : 0), 0);
  const wMenos = (n * (n + 1)) / 2 - wMas;
  const W = Math.min(wMas, wMenos);
  const mu = (n * (n + 1)) / 4;
  const varianza = (n * (n + 1) * (2 * n + 1)) / 24 - empates / 48;
  if (!(varianza > 0)) return { n, W, z: null, p: null, razon: 'Todas las diferencias son iguales: el contraste no se puede calcular.' };
  const z = (W - mu + 0.5) / Math.sqrt(varianza);               // corrección por continuidad hacia la hipótesis nula
  return { n, W, wMas, wMenos, z, p: 2 * normCdf(-Math.abs(z)), aprox: true, razon: n < 10 ? 'Con menos de 10 diferencias la aproximación normal es solo orientativa.' : null };
}

// ---------- Comparaciones múltiples ----------

// Benjamini-Hochberg: controla la proporción esperada de falsos positivos entre los resultados que se declaran significativos. Con 8 variables
// contrastadas a la vez, sin esto uno de cada dos informes encontraría «algo» por puro azar. Devuelve el q de cada p, en el orden de entrada.
export function fdrBH(ps) {
  const idx = (ps ?? []).map((p, i) => [p, i]).filter(([p]) => Number.isFinite(p));
  const m = idx.length;
  if (!m) return (ps ?? []).map(() => null);
  idx.sort((a, b) => a[0] - b[0]);
  const q = new Array((ps ?? []).length).fill(null);
  let previo = 1;
  for (let k = m - 1; k >= 0; k--) {
    const ajustado = Math.min(previo, (idx[k][0] * m) / (k + 1));
    previo = ajustado;
    q[idx[k][1]] = Math.min(1, ajustado);
  }
  return q;
}

// ---------- Pendiente individual ----------

// Regresión lineal simple de `y` sobre `x`. Para las pendientes por jugador, `x` va en AÑOS, de modo que la pendiente se lee «por año».
export function pendiente(puntos) {
  const p = (puntos ?? []).filter((o) => Number.isFinite(o.x) && Number.isFinite(o.y));
  const n = p.length;
  if (n < 2) return { n, pendiente: null, intercepto: null, r2: null };
  const mx = media(p.map((o) => o.x)), my = media(p.map((o) => o.y));
  const sxx = p.reduce((a, o) => a + (o.x - mx) ** 2, 0);
  if (!(sxx > 0)) return { n, pendiente: null, intercepto: null, r2: null };
  const sxy = p.reduce((a, o) => a + (o.x - mx) * (o.y - my), 0);
  const b = sxy / sxx, a0 = my - b * mx;
  const syy = p.reduce((a, o) => a + (o.y - my) ** 2, 0);
  return { n, pendiente: b, intercepto: a0, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : null };
}

// Contraste de una muestra contra cero: para preguntar si la pendiente MEDIA de los jugadores es distinta de cero.
export function contrasteContraCero(xs, { confianza = 0.95 } = {}) {
  return contrasteApareado(finitos(xs).map((x) => ({ antes: 0, despues: x })), { confianza });
}

export const DIAS_POR_ANIO = 365.25;
export const NOTA_SIN_CONTROL = 'Sin grupo de control, sin saber el punto de partida de cada jugador y sin la dosis de entrenamiento, un cambio en el grupo NO se puede atribuir a lo que se haya hecho entre las dos medidas. Describe lo que pasó, no por qué pasó.';
export const NOTA_FDR = 'Los contrastes se corrigen por Benjamini-Hochberg dentro de cada familia de variables: con varias variables a la vez, alguna sale «significativa» por azar, y el q es el p después de tener eso en cuenta.';
