// Plays whole nights for the tests. Not a test file itself.

import { currentCustomer, inStock, nextCustomer, pour, serve, startShift } from '../src/game.js';
import { hint } from '../src/model.js';

// Mixes the nearest winning cup, the way a hint would, but without paying for it.
export function serveWell(shift) {
  const customer = currentCustomer(shift);
  const next = () => hint(shift.cup, customer, customer.body, inStock(shift), shift.data);
  for (let said = next(); said.action === 'add'; said = next()) pour(shift, said.ingredient);
  serve(shift);
}

// Jitters for anyone, on any night, so the tip is $0.
export function serveBadly(shift) {
  for (let i = 0; i < 4; i++) pour(shift, 'espresso');
  serve(shift);
}

// `isHappy(customer, index)` says who is served well.
export function playNight(data, nightId, progress, isHappy = () => true) {
  const shift = startShift(data, nightId, progress);
  while (shift.phase !== 'over') {
    if (isHappy(currentCustomer(shift), shift.index)) serveWell(shift);
    else serveBadly(shift);
    nextCustomer(shift);
  }
  return shift;
}
