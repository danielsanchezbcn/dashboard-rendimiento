// prueba-carta.test.mjs (23/12/2026) — la carta del jugador.
//
// Lo que se protege aquí es lo que falla sin dar la cara: una cualidad sin datos contada como cero hundiría la puntuación de un jugador
// al que simplemente le falta un test, y unos cortes al revés dejarían la plata sin banda y nadie lo notaría mirando una carta suelta.
import { globalDe, nivelCarta, cortesDe, claseNivelCarta, cortoDe, CORTES_DEFAULT } from './carta.js';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!ok) fails++; };
const q = (id, score) => ({ id, nombre: id, score, estado: score === null ? 'sin-datos' : 'ok' });

{
  const seis = [q('isometric', 60), q('propulsive', 70), q('decel', 50), q('reactivity', 40), q('explosive', 80), q('shortgct', 30)];
  const g = globalDe(seis);
  check('la global es la media simple de las seis', g.valor === 55 && g.usadas === 6, JSON.stringify(g));
  // La regla del 12/11: un dato que falta no es un mal resultado. Si las vacías contaran como cero, este jugador caería de 60 a 30.
  const conHuecos = [q('isometric', 60), q('propulsive', 60), q('decel', null), q('reactivity', null), q('explosive', 60), q('shortgct', null)];
  const h = globalDe(conHuecos);
  check('una cualidad sin datos NO cuenta como cero', h.valor === 60, JSON.stringify(h));
  check('y la carta sabe cuántas entraron, para poder decirlo', h.usadas === 3 && h.total === 6);
  const nada = globalDe([q('isometric', null), q('propulsive', null)]);
  check('sin ninguna cualidad con datos no hay número', nada.valor === null && nada.usadas === 0);
  check('sin cualidades tampoco', globalDe([]).valor === null && globalDe(null).valor === null);
  check('la global se redondea a entero, como el número de una carta', globalDe([q('a', 50), q('b', 51)]).valor === 51);
}

{
  check('por defecto, bronce por debajo de 35', nivelCarta(34) === 'bronce' && nivelCarta(0) === 'bronce');
  check('plata de 35 a 65', nivelCarta(35) === 'plata' && nivelCarta(64) === 'plata');
  check('oro de 65 arriba', nivelCarta(65) === 'oro' && nivelCarta(100) === 'oro');
  check('los cortes son del usuario: con los de EA, un 70 baja de oro a plata',
    nivelCarta(70) === 'oro' && nivelCarta(70, { plata: 65, oro: 75 }) === 'plata');
  check('sin número no hay nivel', nivelCarta(null) === null && nivelCarta(NaN) === null);
  check('la clase CSS lleva el nivel', claseNivelCarta(nivelCarta(80)) === 'carta-oro' && claseNivelCarta(null) === 'carta-sin');
}

{
  check('los cortes de partida son los p35 y p65 que ya colorean las tablas', CORTES_DEFAULT.plata === 35 && CORTES_DEFAULT.oro === 65);
  // Un corte de oro por debajo del de plata dejaría la plata sin banda y la carta no podría enseñar nunca ese nivel: se ordenan.
  const vuelta = cortesDe({ plata: 70, oro: 40 });
  check('unos cortes al revés se enderezan en vez de vaciar la plata', vuelta.plata === 40 && vuelta.oro === 70, JSON.stringify(vuelta));
  check('un corte fuera de 0-100 vuelve al de partida', cortesDe({ plata: -5, oro: 140 }).plata === 35 && cortesDe({ plata: -5, oro: 140 }).oro === 65);
  check('sin nada guardado, los de partida', cortesDe(null).plata === 35 && cortesDe(undefined).oro === 65);
  check('texto en vez de número tampoco rompe', cortesDe({ plata: 'x', oro: 'y' }).oro === 65);
  check('cero es un corte válido, no un hueco', cortesDe({ plata: 0, oro: 50 }).plata === 0);
}

{
  check('cada cualidad tiene su nombre corto para la carta', cortoDe('isometric') === 'Isometric' && cortoDe('reactivity') === 'Energy storage');
  // Una cualidad nueva en el COMPOSITE no puede dejar la carta en blanco ni sacar un nombre cortado a mitad de palabra: se queda con lo que
  // hay antes de la barra, que es como se nombran todas («Propulsive / Dynamic Strength» → «Propulsive»).
  check('una cualidad nueva no rompe la carta', cortoDe('nueva', 'Agility / Change of Direction') === 'Agility');
  check('y sin nombre tampoco', cortoDe('otra') === '');
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
