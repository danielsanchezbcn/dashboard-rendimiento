// Población y nombres de los cuadros de Team-Wide (17/12/2026). Protege las dos reglas que el usuario pidió y la que no pidió pero importa más:
// que al ocultar los nombres NO quede el nombre real en ningún campo, porque viaja en el texto emergente y saldría con el gráfico al exportarlo.
import { poblacion, etiquetador, correspondenciaAnonima, esFiltroTemporada } from './poblacion.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

const P = {
  1: { id: 1, jerseyName: 'Ander', fullName: 'Ander Uno', dorsal: 7, season: 'actual' },
  2: { id: 2, jerseyName: 'Bieito', fullName: 'Bieito Dos', dorsal: 2, season: 'actual' },
  3: { id: 3, jerseyName: 'Cosme', fullName: 'Cosme Tres', dorsal: 11, season: 'previous' },
  4: { id: 4, jerseyName: 'Dunia', fullName: 'Dunia Cuatro', season: 'actual' },        // sin dorsal
  9: { id: 9, jerseyName: 'Sintetico', fullName: 'Sintetico Nueve', dorsal: 99, synthetic: true, season: 'actual' },
};
const H = { 1: [{ playerId: 1, positionId: 5, role: 'principal' }], 2: [{ playerId: 2, positionId: 5, role: 'principal' }] };
const ids = (xs) => xs.map((p) => p.id).join(',');

{
  check('sin filtros salen todos menos los sintéticos', ids(poblacion({ players: P, histories: H })) === '1,2,3,4', ids(poblacion({ players: P, histories: H })));
  check('con la casilla de sintéticos entran también', ids(poblacion({ players: P, histories: H, includeSynthetic: true })) === '1,2,3,4,9');
  check('el filtro de temporada deja solo la que se pide', ids(poblacion({ players: P, histories: H, season: 'previous' })) === '3');
  check('«actual» incluye a quien no tiene temporada escrita', ids(poblacion({ players: { ...P, 4: { id: 4 } }, histories: H, season: 'actual' })) === '1,2,4');
  check('el filtro de posición sigue funcionando', ids(poblacion({ players: P, histories: H, posQ: '5' })) === '1,2');
  check('«sin posición» deja a los que no la tienen', ids(poblacion({ players: P, histories: H, posQ: 'none' })) === '3,4');
}

{
  // La regla que pidió el usuario: la lista manda.
  const lista = poblacion({ players: P, histories: H, posQ: '5', season: 'previous', ids: [1, 4] });
  check('con lista explícita se ignoran posición y temporada', ids(lista) === '1,4', ids(lista));
  check('la lista puede nombrar a un sintético aunque la casilla esté apagada', ids(poblacion({ players: P, histories: H, ids: [9] })) === '9');
  check('una lista vacía no cuenta como lista', ids(poblacion({ players: P, histories: H, ids: [] })) === '1,2,3,4');
  check('un id que no existe no inventa un jugador', ids(poblacion({ players: P, histories: H, ids: [1, 777] })) === '1');
}

{
  const normal = etiquetador(P, false), anon = etiquetador(P, true);
  check('sin ocultar, el nombre es el de siempre', normal(P[1]).alias === 'Ander' && normal(P[1]).name === 'Ander Uno (Ander)', JSON.stringify(normal(P[1])));
  // Orden por dorsal: 2 (Bieito), 7 (Ander), 11 (Cosme), 99 (sintético), y al final el que no tiene dorsal.
  check('los números se reparten por dorsal sobre TODA la base',
    [2, 1, 3, 9, 4].map((k) => anon(P[k]).alias).join(',') === 'J1,J2,J3,J4,J5', [2, 1, 3, 9, 4].map((k) => anon(P[k]).alias).join(','));
  check('al ocultar NO queda el nombre real en ningún campo', anon(P[1]).alias === 'J2' && anon(P[1]).name === 'J2', JSON.stringify(anon(P[1])));
  const textos = Object.values(P).flatMap((p) => Object.values(anon(p)));
  check('ningún nombre real se cuela en ninguna etiqueta',
    !textos.some((t) => /Ander|Bieito|Cosme|Dunia|Sintetico/.test(t)), JSON.stringify(textos));
  // Lo que hace que el número sea de fiar: no depende de a quién se esté viendo.
  const filtrado = Object.fromEntries(poblacion({ players: P, histories: H, ids: [1, 3] }).map((p) => [p.id, p]));
  check('el número de un jugador no cambia al filtrar la población',
    etiquetador(P, true)(P[1]).alias === 'J2' && etiquetador(P, true)(P[3]).alias === 'J3' && Object.keys(filtrado).length === 2);
}

{
  const q = correspondenciaAnonima(P, true);
  check('la correspondencia va en orden de dorsal y lleva el nombre real', q.map((x) => `${x.etiqueta}=${x.nombre.split(' ')[0]}`).join('|') === 'J1=Bieito|J2=Ander|J3=Cosme|J4=Sintetico|J5=Dunia',
    q.map((x) => `${x.etiqueta}=${x.nombre}`).join('|'));
  check('sin ocultar nombres no hay correspondencia que enseñar', correspondenciaAnonima(P, false).length === 0);
}

check('el filtro de temporada solo acepta sus tres valores', esFiltroTemporada('all') && esFiltroTemporada('actual') && esFiltroTemporada('previous') && !esFiltroTemporada('otra'));

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
