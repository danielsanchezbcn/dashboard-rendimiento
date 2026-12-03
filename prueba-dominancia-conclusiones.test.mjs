// Dominancia en las asimetrías de movilidad y conclusiones automáticas (30/11/2026, pedidos del usuario). Lo que se vigila aquí:
//  · Que el lado «dominante» de una medida de movilidad sea el de MEJOR movilidad, y que la trampa de la dorsiflexión (lleva escala clínica pero se
//    mide en centímetros, donde más es mejor) no se invierta por error.
//  · Que la orientación del ratio knee ÷ ankle siga la regla del usuario y no deje huecos: todo percentil cae en alguna rama.
//  · Que la conclusión de fuerza frente a perímetro no llame «correlación» a lo que no lo es y relativice cada asimetría con su percentil.
import { signoDominancia, pctDominancia, ladoDominante, dominanciaInvertida } from './dominancia.js';
import { orientacionRatio, conclusionPerimetro, concordanciaSegmento, textoConcordancia, ladoMenor, PCT_NIVEL_MIN, PCT_NIVEL_ALTO, RATIO_VERDE } from './iso-perimetros.js';
import { ESCALA_ROM, ESCALA_IMPINGEMENT, ESCALA_TOBILLO } from './hip.js';
import { ordenarCualidad, puestos, cualidadDe } from './pages-cualidad.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Dominancia -----------------------------------------------------------------------------------------------------------------------------
const hip = { name: 'hip internal rotation · supine position', escala: ESCALA_ROM };
const imp = { name: 'hip impingement', escala: ESCALA_IMPINGEMENT };
const tob = { name: 'WEIGHT BEARING ANKLE DORSIFLEXION', escala: ESCALA_TOBILLO };
const ely = { name: "PASSIVE ELY'S TEST", textoPorLado: true };
const psoas = { name: 'JURDAN PSOAS (THIGH ANGLE = FÉMUR vs HORIZONTAL)' };
const hams = { name: 'JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)' };
const fuerza = { name: 'Peak Force relativo (BW)', direction: 'higher' };

check('la cadera se invierte: más puntos = más limitación, así que domina el que tiene menos', signoDominancia(hip) === -1 && signoDominancia(imp) === -1);
check("passive Ely's se invierte: más centímetros = menos flexible", signoDominancia(ely) === -1);
check('jurdan psoas se invierte: más grados = menos flexible', signoDominancia(psoas) === -1);
// La trampa: el tobillo lleva escala clínica propia, pero se mide en centímetros y ahí MÁS es MEJOR. Si se mirase la escala antes que el sentido
// del test, saldría invertido y el cuadro diría la pierna equivocada.
check('la dorsiflexión de tobillo NO se invierte, aunque lleve escala clínica', signoDominancia(tob) === 1);
check('el jurdan hams y la fuerza no se invierten', signoDominancia(hams) === 1 && signoDominancia(fuerza) === 1);
check('una variable que no se conoce no se invierte (más vale no tocar que equivocarse)', signoDominancia({ name: 'lo que sea' }) === 1 && signoDominancia(null) === 1);
// 30/11/2026 (segunda vuelta): «quiero todos alineados». Cualquier variable con dirección «más bajo es mejor» se invierte, no solo las de NME.
check('el tiempo de contacto y compañía se invierten: más alto es peor',
  [{ name: 'CONTACT TIME', direction: 'lower' }, { name: 'CONTRACTION TIME', direction: 'lower' }, { name: 'ECC DECEL PHASE DURATION', direction: 'lower' }].every((v) => signoDominancia(v) === -1));
check('las de «más alto es mejor» y las que no tienen dirección se quedan como estaban',
  signoDominancia({ name: 'JH (imp-mom)', direction: 'higher' }) === 1 && signoDominancia({ name: 'MIDDLE THIGHT PERIMETER', direction: null }) === 1);
check('en una variable de tiempo, domina la pierna con el tiempo más CORTO', ladoDominante({ name: 'CONTACT TIME', direction: 'lower' }, 10) === 'L');

// L 1 · R 3 en la cadera: la izquierda tiene MEJOR movilidad, así que domina la izquierda, aunque su número sea menor.
check('cadera L1 · R3: la asimetría cruda apunta a la derecha y la dominancia a la izquierda', pctDominancia(hip, 3 - 1) === -2 && ladoDominante(hip, 2) === 'L');
check('tobillo L10,5 · R7: domina la izquierda, que es la que llega más lejos', ladoDominante(tob, 7 - 10.5) === 'L');
check('fuerza L30 · R33: domina la derecha, como siempre', ladoDominante(fuerza, 10) === 'R');
check('sin diferencia apreciable no hay lado dominante', ladoDominante(hip, 0) === '' && ladoDominante(fuerza, 0.01) === '');
check('un valor que no es número se devuelve tal cual, sin inventar lado', pctDominancia(hip, null) === null && ladoDominante(hip, null) === '');
check('se puede preguntar si una variable lleva la dominancia invertida, para explicarlo en pantalla', dominanciaInvertida(hip) === true && dominanciaInvertida(fuerza) === false);

// ---- Orientación del ratio knee ÷ ankle -----------------------------------------------------------------------------------------------------
const ori = (ratio, k, a) => orientacionRatio({ ratio, pctKnee: k, pctAnkle: a });
check(`los dos por debajo de P${PCT_NIVEL_MIN}: subir los dos`, ori(1.14, 20, 25).clave === 'ambos' && /KNEE \+ ANKLE/.test(ori(1.14, 20, 25).titulo));
check('con los dos bajos se dice por qué el ratio no vale todavía', /un cociente «bueno» entre dos valores bajos|dice poco/.test(ori(1.14, 20, 25).texto));
check('knee bajo y ankle alto: manda el déficit absoluto del knee', ori(1.14, 20, 60).clave === 'knee' && ori(1.14, 20, 60).mixto === true);
check('ankle bajo y knee alto: manda el déficit absoluto del ankle', ori(1.9, 60, 20).clave === 'ankle' && /Max ANKLE/.test(ori(1.9, 60, 20).titulo));
check('el caso mixto se marca como tal (uno por debajo y otro por encima de P35)', ori(1.14, 20, 60).mixto === true && ori(1.14, 20, 25).mixto !== true);
check(`los dos por encima de P${PCT_NIVEL_MIN} y ratio corto: subir el knee, que es el numerador`, ori(1.14, 60, 70).clave === 'knee' && !/ANKLE/.test(ori(1.14, 60, 70).titulo));
// 30/11/2026: la zona buena tiene techo, así que pasarse también es estar fuera, y entonces el que se queda atrás es el ANKLE.
check('pasarse por arriba de la zona manda subir el ankle, no bajar el knee',
  ori(1.62, 60, 70).clave === 'ankle' && /Max ANKLE/.test(ori(1.62, 60, 70).titulo) && /no se baja el knee/.test(ori(1.62, 60, 70).texto));
check(`dentro de la zona ${RATIO_VERDE.min}–${RATIO_VERDE.max} con los dos niveles bien: mantener`,
  ori(1.3, 60, 70).clave === 'mantener' && ori(1.5, 60, 70).clave === 'mantener' && ori(1.39, 60, 70).clave === 'mantener');
check('al mantener se señala el de percentil más bajo como margen de mejora', /en el ankle/.test(ori(1.42, 80, 60).texto) && /en el knee/.test(ori(1.42, 60, 80).texto));
// El P35 clavado no puede quedarse sin rama: es «por encima», igual que el 1,34 del criterio del ratio cae en naranja.
check('un P35 clavado cuenta como nivel alcanzado, no se queda sin respuesta', ori(1.2, 35, 35).clave === 'knee' && ori(1.4, 35, 35).clave === 'mantener');
check('sin percentil no se inventa una orientación', ori(1.2, null, 50).clave === 'sin-dato' && ori(1.2, 50, null).clave === 'sin-dato' && ori(1.2, null, null).titulo === null);
check('sin ratio tampoco', ori(null, 60, 70).clave === 'sin-dato');
check('toda combinación de percentiles y de ratio cae en alguna rama (sin huecos)',
  [0.8, 1.15, 1.25, 1.3, 1.45, 1.5, 1.55, 1.8].every((r) => [0, 20, 34, 35, 36, 50, 99].every((k) => [0, 20, 34, 35, 36, 50, 99].every((a) => ['ambos', 'knee', 'ankle', 'mantener'].includes(ori(r, k, a).clave)))));

// ---- Concordancia del segmento, la que se lleva a Déficits (30/11/2026) ---------------------------------------------------------------------
const lado2 = (v) => ({ valor: v });
const fzaConc = { L: lado2(2.2), R: lado2(2.5) };
const tresPerim = [{ etiqueta: 'middle thight', L: lado2(46), R: lado2(49) }, { etiqueta: '10 cm above', L: lado2(43), R: lado2(42) }, { etiqueta: '5 cm above', L: lado2(38), R: lado2(40) }];
const c3 = concordanciaSegmento({ fuerza: fzaConc, perimetros: tresPerim });
check('en el muslo, 2 de 3 perímetros coinciden con la pierna menos fuerte: eso es mayoría', c3.lado === 'L' && c3.n === 2 && c3.total === 3 && c3.mayoria === true);
check('el texto dice cuántos de cuántos y nombra los que coinciden', /2 de 3 perímetros del muslo/.test(textoConcordancia(c3, 'del muslo')) && /middle thight, 5 cm above/.test(textoConcordancia(c3, 'del muslo')));
check('con un solo perímetro (gemelo) la mayoría es ese uno', concordanciaSegmento({ fuerza: fzaConc, perimetros: [{ etiqueta: 'max calf', L: lado2(32), R: lado2(34) }] }).mayoria === true);
check('1 de 2 es empate, no mayoría: no se dice nada', concordanciaSegmento({ fuerza: fzaConc, perimetros: [tresPerim[0], tresPerim[1]] }).mayoria === false);
check('si solo coincide 1 de 3, no hay mayoría y no se dice nada',
  (() => { const c = concordanciaSegmento({ fuerza: fzaConc, perimetros: [tresPerim[1], tresPerim[1], tresPerim[0]] }); return c.n === 1 && c.mayoria === false && textoConcordancia(c, 'del muslo') === null; })());
check('sin lado menor en la fuerza no se concluye nada', concordanciaSegmento({ fuerza: { L: lado2(2.2), R: lado2(2.2) }, perimetros: tresPerim }) === null);
check('sin perímetros medidos tampoco', concordanciaSegmento({ fuerza: fzaConc, perimetros: [{ etiqueta: 'x', L: lado2(null), R: lado2(40) }] }) === null);

// ---- Fuerza frente a perímetro --------------------------------------------------------------------------------------------------------------
const lado = (valor, pct) => ({ valor, pct });
// Datos reales del cuadro del usuario: fuerza L 2,52 (P17) · R 2,48 (P15); perímetro de gemelo L 35,8 (P21) · R 36,8 (P36).
const fza = { L: lado(2.52, 17), R: lado(2.48, 15), asim: -1.6, asimBanda: 'normal' };
const per = { L: lado(35.8, 21), R: lado(36.8, 36), asim: 2.7, asimBanda: 'alta' };
const c1 = conclusionPerimetro({ fuerza: fza, perimetro: per });
check('la pierna con menos fuerza es la derecha y la de menos perímetro la izquierda: no coinciden', c1.lineas[0].clave === 'discrepan' && c1.clave === 'discrepan');
check('el resumen corto cabe en una celda y dice lo esencial', c1.resumen === 'La pierna menos fuerte NO es la de menor perímetro' && c1.resumen.length < 60);
check('el aviso de nivel va aparte, corto y con su pierna (y dice cuál, para poder pintarlo de su color)',
  c1.avisos.length === 1 && c1.avisos[0].lado === 'L' && c1.avisos[0].texto === 'Izquierda: fuerza y perímetro bajos');
check('el detalle completo sigue disponible para el título emergente', /NORMAL para la plantilla/.test(c1.detalle) && c1.detalle.length > c1.resumen.length);
check('cada asimetría se relativiza con su grado de Cohen, no con un percentil', /NORMAL para la plantilla/.test(c1.lineas[0].texto) && /HIGH: por encima de media \+ 1 SD/.test(c1.lineas[0].texto) && !/P\d+ de asimetría/.test(c1.lineas[0].texto), c1.lineas[0].texto);
check('sin grado (muestra insuficiente) se dice, en lugar de callarlo', /sin grado: muestra insuficiente/.test(conclusionPerimetro({ fuerza: { ...fza, asimBanda: null }, perimetro: per }).lineas[0].texto));
check('con fuerza baja y perímetro bajo en la misma pierna, se dice', c1.lineas.some((l) => l.clave === 'bajo-bajo' && l.lado === 'L'));
check('no se llama correlación a una concordancia de lado', c1.lineas.every((l) => !/correlacion(an|a)\b/i.test(l.texto)) && /no hay correlación que calcular|Mirar primero/.test(c1.lineas.map((l) => l.texto).join(' ')));

const mismoLado = conclusionPerimetro({ fuerza: { L: lado(2.4, 20), R: lado(2.9, 60), asim: 17, asimBanda: 'mod-alta' }, perimetro: { L: lado(34, 25), R: lado(37, 55), asim: 8, asimBanda: 'mod-alta' } });
check('cuando coinciden, se dice que coinciden y que eso no es una correlación', mismoLado.lineas[0].clave === 'coinciden' && /no es lo mismo que estar correlacionadas/.test(mismoLado.lineas[0].texto));
check('y el resumen corto lo dice en afirmativo', mismoLado.resumen === 'La pierna menos fuerte es la de menor perímetro');
const altoBajo = conclusionPerimetro({ fuerza: { L: lado(2.0, 15), R: lado(2.9, 70), asim: 30, asimBanda: 'alta' }, perimetro: { L: lado(40, 80), R: lado(39, 75), asim: 2, asimBanda: 'normal' } });
check(`fuerza baja con perímetro alto (P${PCT_NIVEL_ALTO} o más) se señala aparte`, altoBajo.lineas.some((l) => l.clave === 'bajo-alto' && l.lado === 'L'));
check('sin una de las dos piernas no se concluye nada', conclusionPerimetro({ fuerza: { L: lado(2, 20), R: lado(null, null) }, perimetro: per }).lineas[0].clave === 'sin-dato');
check('con las dos piernas iguales se dice que no hay lado menor', conclusionPerimetro({ fuerza: { L: lado(2.5, 30), R: lado(2.5, 30), asim: 0, asimBanda: 'normal' }, perimetro: per }).lineas[0].clave === 'simetrico');
check('ladoMenor distingue entre «iguales» y «falta un dato»', ladoMenor({ L: lado(1, 1), R: lado(1, 1) }) === null && ladoMenor({ L: lado(1, 1), R: lado(null, null) }) === undefined && ladoMenor({ L: lado(1, 1), R: lado(2, 2) }) === 'L');

// ---- Tabla de una cualidad en toda la plantilla ----------------------------------------------------------------------------------------------
const filas = [{ playerId: 1, score: 60 }, { playerId: 2, score: 80 }, { playerId: 3, score: null }, { playerId: 4, score: 80 }];
const nombreDe = (f) => `J${f.playerId}`;
check('por defecto manda la puntuación más alta', ordenarCualidad(filas, 'alta', nombreDe).map((f) => f.playerId).join() === '2,4,1,3');
check('también se puede ver de la más baja a la más alta', ordenarCualidad(filas, 'baja', nombreDe).map((f) => f.playerId).join() === '1,2,4,3');
check('quien no tiene puntuación va siempre al final, ordene como ordene', ordenarCualidad(filas, 'baja', nombreDe).at(-1).playerId === 3 && ordenarCualidad(filas, 'alta', nombreDe).at(-1).playerId === 3);
check('por nombre se ordena por nombre, con los sin puntuación incluidos', ordenarCualidad(filas, 'jugador', nombreDe).map((f) => f.playerId).join() === '1,2,3,4');
const p = puestos(filas);
check('los empates comparten puesto y el siguiente no se salta la cuenta', p.puestoDe(2) === 1 && p.puestoDe(4) === 1 && p.puestoDe(1) === 3);
check('quien no puntúa no tiene puesto, y el total solo cuenta a los que puntúan', p.puestoDe(3) === null && p.total === 3);
check('una cualidad desconocida no rompe la pantalla: se cae a la primera', cualidadDe('no-existe').id === cualidadDe(undefined).id && cualidadDe('propulsive').id === 'propulsive');

process.exit(failed ? 1 : 0);
