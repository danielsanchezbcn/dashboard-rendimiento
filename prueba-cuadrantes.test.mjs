// Cuadrantes de la dispersión (17/12/2026, idea traída por el usuario de otro departamento y adaptada).
// Lo que se protege: las dos medianas, el reparto por esquinas, y sobre todo la regla que NO traía la idea original —apartar a quien cae dentro
// del margen de medida en lugar de clasificarlo—, porque es lo que impide leer como tipos opuestos a dos jugadores que solo difieren en ruido.
import { cuadrantes } from './pages-asociaciones.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

const obs = (pares) => pares.map(([x, y], i) => ({ x, y, id: i + 1, alias: 'J' + (i + 1), name: 'Jugador ' + (i + 1) }));
const vx = (dir) => ({ variable: { direction: dir } });

// Nueve jugadores en rejilla: medianas en 20 y 200.
const rejilla = obs([[10, 100], [10, 200], [10, 300], [20, 100], [20, 200], [20, 300], [30, 100], [30, 200], [30, 300]]);

{
  const q = cuadrantes(rejilla, vx('higher'), vx('higher'), null, null);
  check('las medianas son las de los datos', q.mx === 20 && q.my === 200, `${q.mx} ${q.my}`);
  check('sin margen no se aparta a nadie', q.apartados === 0 && q.n === 9, `${q.apartados} ${q.n}`);
  check('las cuatro esquinas suman los clasificables', Object.values(q.cuenta).reduce((a, b) => a + b, 0) === 9, JSON.stringify(q.cuenta));
  check('quien está justo en la mediana cuenta como «por debajo», no se duplica', q.cuenta.bb === 4, JSON.stringify(q.cuenta));
  check('arriba a la derecha hay uno solo', q.cuenta.aa === 1, JSON.stringify(q.cuenta));
}

{
  // Con margen 6 en x, los tres de x = 20 y nadie más quedan fuera: |20 − 20| = 0 < 6, y |10 − 20| = 10 no.
  const q = cuadrantes(rejilla, vx('higher'), vx('higher'), 6, null);
  check('el margen aparta a quien está pegado a la mediana', q.apartados === 3 && q.n === 6, `${q.apartados} ${q.n}`);
  check('y los porcentajes se calculan sobre los clasificables', q.cuenta.aa + q.cuenta.ab + q.cuenta.ba + q.cuenta.bb === 6, JSON.stringify(q.cuenta));
  const q2 = cuadrantes(rejilla, vx('higher'), vx('higher'), 6, 150);
  check('el margen del otro eje también aparta', q2.apartados === 9 && q2.n === 0, `${q2.apartados} ${q2.n}`);
  const q3 = cuadrantes(rejilla, vx('higher'), vx('higher'), 11, null);
  check('un margen que se come toda la nube deja cero clasificables', q3.n === 0, String(q3.n));
}

{
  // Discordante: por encima de la mediana en una y por debajo en la otra, leído en clave de rendimiento.
  const q = cuadrantes(rejilla, vx('higher'), vx('higher'), null, null);
  check('con las dos «más es mejor», discordantes son las esquinas cruzadas',
    q.esDis('a', 'b') && q.esDis('b', 'a') && !q.esDis('a', 'a') && !q.esDis('b', 'b'));
  const qL = cuadrantes(rejilla, vx('higher'), vx('lower'), null, null);
  check('si una variable es «menos es mejor», las esquinas discordantes se invierten',
    qL.esDis('a', 'a') && qL.esDis('b', 'b') && !qL.esDis('a', 'b'), 'aa=' + qL.esDis('a', 'a'));
  const qN = cuadrantes(rejilla, vx(null), vx('higher'), null, null);
  check('sin dirección en el catálogo no se marca ninguna esquina', qN.hayDir === false && !qN.esDis('a', 'b'));
}

{
  check('sin observaciones no hay cuadrantes', cuadrantes([], vx('higher'), vx('higher'), null, null) === null);
  const q = cuadrantes(obs([[5, 5], [7, 9]]), vx('higher'), vx('higher'), null, null);
  check('con dos jugadores la mediana es el punto medio', q.mx === 6 && q.my === 7, `${q.mx} ${q.my}`);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
