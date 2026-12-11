// 1RM estimado del perfil carga-velocidad, por los dos caminos (30/11/2026). Lo que se vigila: que los coeficientes publicados estén escritos tal cual
// en el artículo, que la MVT y la ecuación de un ejercicio no se puedan mezclar con las de otro, y que ninguno de los dos métodos invente un número
// cuando no hay datos para darlo. El caso de prueba son las 8 cargas reales del jugador que trajo el usuario, con los resultados ya comprobados a mano.
import { fitLoadVelocity, avisosFv, rm1PorEcuacion, pctDeVelocidad, ejercicioRef, EJERCICIOS_REF, EJERCICIO_REF_DEFAULT, MVT_DEFAULT, PCT_CARGA_PESADA_MIN, G, FV_METRICS } from './fuerzavelocidad.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };
const cerca = (a, b, e = 0.05) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= e;

// Las 8 cargas reales (Javi Sarasa, 30/11/2026, media sentadilla), con su masa.
const PUNTOS = [[50, 1.16], [60, 1.09], [70, 1.0], [80, 0.94], [90, 0.91], [100, 0.78], [110, 0.71], [120, 0.69]].map(([load, velocity]) => ({ load, velocity }));
const fit = fitLoadVelocity(PUNTOS, { mass: 72 });

// ---- Lo que ya hacía, que no se puede haber movido
check('la recta es la de siempre: v = −0,0070·L + 1,5050', cerca(fit.a, -0.007, 1e-6) && cerca(fit.b, 1.505, 1e-4));
check('Fo 215,0 kg · Vo 1,505 m/s · pendiente 7,00 · R² 0,9837', cerca(fit.fo, 215, 0.05) && cerca(fit.vo, 1.505, 1e-4) && cerca(fit.slope, 7, 0.01) && cerca(fit.r2, 0.9837, 1e-4));
check('Fo ÷ masa = 2,99 con 72 kg', cerca(fit.relativeForce, 2.986, 0.002));

// ---- 1RM por la recta del propio jugador
check(`la MVT por defecto es ${MVT_DEFAULT} m/s (media sentadilla)`, MVT_DEFAULT === 0.33 && ejercicioRef(EJERCICIO_REF_DEFAULT).mvt === 0.33);
check('el 1RM es la carga que la recta predice a la MVT: 167,9 kg', cerca(fit.rm1, 167.9, 0.05), String(fit.rm1));
check('con la MVT igual a la velocidad de la FDM, el 1RM y la FDM son el mismo número, y se dice', fit.rm1EsFdm === true && cerca(fit.rm1, fit.fdm, 1e-9));
check('con otra MVT el 1RM cambia y deja de coincidir con la FDM', (() => { const f = fitLoadVelocity(PUNTOS, { mvt: 0.3 }); return cerca(f.rm1, 172.1, 0.05) && f.rm1EsFdm === false; })(), String(fitLoadVelocity(PUNTOS, { mvt: 0.3 }).rm1));
check('una MVT imposible no se usa: se vuelve a la de por defecto', fitLoadVelocity(PUNTOS, { mvt: 0 }).mvt === MVT_DEFAULT && fitLoadVelocity(PUNTOS, { mvt: -1 }).mvt === MVT_DEFAULT);

// ---- Potencia óptima: tres números distintos que antes se confundían en uno
check('la potencia óptima es Fo × Vo ÷ 4 = 80,9 kg·m/s', cerca(fit.pmax, 80.89, 0.01));
check('…que en vatios son 793 (× g), no 80,9', cerca(fit.pmaxW, 80.89 * G, 0.1) && cerca(fit.pmaxW, 793.3, 0.5));
check('…y la CARGA a la que se alcanza es Fo ÷ 2 = 107,5 kg, a Vo ÷ 2 = 0,75 m/s', cerca(fit.pmaxLoad, 107.5, 0.05) && cerca(fit.pmaxVel, 0.7525, 1e-4));

// ---- Avisos de fiabilidad
check('la carga más pesada es el 71 % del 1RM estimado', cerca(fit.pctPesada, 71.5, 0.5), String(fit.pctPesada));
check(`se avisa de que no se llega al ${PCT_CARGA_PESADA_MIN} %`, avisosFv(fit).some((a) => /85–90 %/.test(a)));
check('se avisa de que Fo es una extrapolación larga (79 % sobre la carga máxima)', cerca(fit.extrapolacionFo, 79, 0.5) && avisosFv(fit).some((a) => /extrapolations, not measurements/.test(a)));
check('un perfil que sí llega a lo pesado no genera ese aviso',
  (() => { const f = fitLoadVelocity([[100, 0.9], [130, 0.6], [160, 0.35]].map(([load, velocity]) => ({ load, velocity }))); return !avisosFv(f).some((a) => /85–90 %/.test(a)); })());
check('un ajuste flojo se avisa', avisosFv(fitLoadVelocity([[50, 1.1], [60, 1.15], [70, 0.8], [80, 1.0], [90, 0.6]].map(([load, velocity]) => ({ load, velocity })))).some((a) => /fit is weak/.test(a)));
check('un perfil inválido no genera avisos (ya tiene su propio error)', avisosFv({ ok: false }).length === 0);

// ---- Ecuaciones de grupo, copiadas del artículo
const media = ejercicioRef('media-sentadilla'), prof = ejercicioRef('sentadilla-profunda');
check('media sentadilla: load = −80,372·VMP + 125,19 (Conceição 2016)', media.lin[0] === -80.372 && media.lin[1] === 125.19 && media.r2 === 0.96);
check('sentadilla 115°: load = −71,684·VMP + 121,03', ejercicioRef('sentadilla-115').lin.join() === '-71.684,121.03');
check('prensa: load = −55,509·VMP + 109,29', ejercicioRef('prensa').lin.join() === '-55.509,109.29');
check('sentadilla profunda: cuadrática −5,961·v² − 50,71·v + 117,0 (Sánchez-Medina 2017)', prof.cuad.join() === '-5.961,-50.71,117');
check('cada ejercicio lleva su MVT, su fuente y su DOI', EJERCICIOS_REF.every((e) => e.mvt > 0 && e.doi && e.fuente && e.protocolo && e.vmax > 0));
check('un ejercicio desconocido no rompe nada: se usa el de por defecto', ejercicioRef('lo que sea').clave === EJERCICIO_REF_DEFAULT && ejercicioRef(null).clave === EJERCICIO_REF_DEFAULT);

// Comprobación cruzada con los números publicados: la cuadrática invertida al 40 % y al 90 % tiene que dar el 1,32 y el 0,50 que cita la literatura.
check('la cuadrática da 40 %1RM a 1,315 m/s y 90 % a 0,503', cerca(pctDeVelocidad(prof, 1.315), 40, 0.05) && cerca(pctDeVelocidad(prof, 0.503), 90, 0.05));
check('la de media sentadilla da el 100 % a 0,313 m/s, cerca de su MVT de 0,33', cerca(pctDeVelocidad(media, 0.3134), 100, 0.05));
check('sin velocidad no hay %1RM inventado', pctDeVelocidad(media, 0) === null && pctDeVelocidad(media, null) === null);

// ---- 1RM por la ecuación de grupo, con los 8 datos reales
const rMedia = rm1PorEcuacion(PUNTOS, media);
const rProf = rm1PorEcuacion(PUNTOS, prof);
check('con la referencia correcta (media sentadilla) el 1RM sale 162,5 kg', cerca(rMedia.media, 162.5, 0.1), String(rMedia.media));
check('…y las 8 cargas se ponen de acuerdo en 16,7 kg', cerca(rMedia.dispersion, 16.7, 0.1), String(rMedia.dispersion));
check('con la referencia equivocada (sentadilla profunda) sale 126,9 kg', cerca(rProf.media, 126.9, 0.1), String(rProf.media));
check('…y las cargas se desparraman 51,9 kg: la referencia equivocada se nota en la dispersión', cerca(rProf.dispersion, 51.9, 0.1), String(rProf.dispersion));
check('los dos métodos concuerdan al 3 % con la referencia correcta', Math.abs(fit.rm1 - rMedia.media) / rMedia.media < 0.04, String(Math.abs(fit.rm1 - rMedia.media)));
check('y discrepan un 32 % con la equivocada: esa distancia es el aviso', Math.abs(fit.rm1 - rProf.media) / rProf.media > 0.3);
check('sale una fila por carga, con su %1RM y su 1RM', rMedia.filas.length === 8 && rMedia.filas.every((f) => f.pct > 0 && f.rm1 > 0));
check('la mediana y los extremos se dan para poder ver la dispersión', cerca(rMedia.mediana, 160.6, 0.1) && cerca(rMedia.min, 156.2, 0.1) && cerca(rMedia.max, 172.9, 0.1));

// Fuera del rango en que los autores dan por buena su ecuación, la carga se marca y NO entra en la media.
const conRapida = rm1PorEcuacion(PUNTOS.concat([{ load: 20, velocity: 1.6 }]), media);
check('una carga más rápida que el límite de la ecuación se marca', conRapida.filas.some((f) => f.fuera) && conRapida.fuera === 1);
check('…y no entra en la media, que sigue siendo la de las 8 válidas', conRapida.n === 8 && cerca(conRapida.media, rMedia.media, 1e-9));
check('sin ninguna carga válida no se da un 1RM', rm1PorEcuacion([{ load: 20, velocity: 1.9 }, { load: 25, velocity: 1.8 }], media).media === null);

// ---- La lista de métricas con percentil
check('solo se comparan con la plantilla el 1RM, Fo÷masa, Vo y la potencia óptima', FV_METRICS.map((m) => m.key).join() === 'rm1,rel,vo,pmax');
check('las cuatro van con «más alto es mejor» y con unidad', FV_METRICS.every((m) => m.direction === 'higher' && m.unit));
check('el 1RM de la lista es el mismo que el del ajuste', FV_METRICS[0].get(fit) === fit.rm1);

process.exit(failed ? 1 : 0);
