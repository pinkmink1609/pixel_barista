// One shift: whose turn it is, what is in the cup, what each customer paid. No DOM.
// `data` is { rules, ingredients, customers, nights }, straight from data/*.json.
// Every move changes the shift in place and returns false when it did nothing.

import { canServe as isDrink, dumpCost, face, judge, tip } from './model.js';

// phase: 'mixing' until the cup is served, then 'served', and 'over' after the last customer.
const newTurn = (index) => ({ index, phase: 'mixing', cup: [], body: 'average', dumps: 0 });

// Everyone who comes in on one night: who they are, joined with what they want this time.
export function customersOn(night, people) {
  return night.customers.map((visit) => ({ ...people.find(({ id }) => id === visit.who), ...visit }));
}

export function startShift(data, nightId) {
  const night = data.nights.find(({ id }) => id === nightId);
  return { data, night, customers: customersOn(night, data.customers), results: [], ...newTurn(0) };
}

export function currentCustomer(shift) {
  return shift.customers[shift.index];
}

export function canPour(shift) {
  return shift.phase === 'mixing' && shift.cup.length < shift.data.rules.cupSize;
}

export function canDump(shift) {
  return shift.phase === 'mixing' && shift.cup.length > 0;
}

export function canSwitchBody(shift) {
  return shift.phase === 'mixing' && shift.index + 1 >= shift.night.bodySwitchFromCustomer;
}

export function canServe(shift) {
  return shift.phase === 'mixing' && isDrink(shift.cup, shift.data);
}

// The one thing worth saying about what is in the cup: 'iceOnly', 'milk' or null.
export function cupNote(shift) {
  const { cup, data } = shift;
  if (cup.length > 0 && !isDrink(cup, data)) return 'iceOnly';
  const hasMilk = cup.some((id) => data.ingredients.find((item) => item.id === id).tags.includes('milk'));
  return hasMilk ? 'milk' : null;
}

export function pour(shift, ingredientId) {
  const known = shift.data.ingredients.some((item) => item.id === ingredientId);
  if (!known || !canPour(shift)) return false;
  shift.cup.push(ingredientId);
  return true;
}

export function dump(shift) {
  if (!canDump(shift)) return false;
  shift.cup = [];
  shift.dumps += 1;
  return true;
}

export function switchBody(shift, body) {
  if (!canSwitchBody(shift) || body === shift.body) return false;
  shift.body = body;
  return true;
}

// What the player sees before serving: judged on the body type they picked.
export function forecast(shift) {
  return judge(shift.cup, currentCustomer(shift), shift.body, shift.data);
}

export function serve(shift) {
  if (!canServe(shift)) return false;
  const { data, cup, body, dumps } = shift;
  const customer = currentCustomer(shift);
  const verdict = judge(cup, customer, customer.body, data);
  shift.results.push({
    customer,
    cup,
    dumps,
    pickedBody: body,
    forecast: forecast(shift),
    verdict,
    face: face(verdict),
    tip: tip(verdict, customer, dumps, data),
    dumpCost: dumpCost(verdict, customer, dumps, data),
    square: squareFor(verdict),
  });
  shift.phase = 'served';
  return true;
}

export function nextCustomer(shift) {
  if (shift.phase !== 'served') return false;
  if (shift.index + 1 < shift.customers.length) {
    Object.assign(shift, newTurn(shift.index + 1));
  } else {
    shift.phase = 'over';
  }
  return true;
}

// Totals so far. After the last customer these are the end-of-shift numbers.
export function summary(shift) {
  const { rules } = shift.data;
  const happy = shift.results.filter((result) => result.verdict.happy).length;
  return {
    happy,
    customers: shift.customers.length,
    tips: shift.results.reduce((sum, result) => sum + result.tip, 0),
    rank: rules.ranks.find((rank) => happy >= rank.minHappy).name,
    squares: shift.results.map((result) => result.square),
  };
}

function squareFor(verdict) {
  if (verdict.happy) return 'green';
  if (verdict.jitters || !verdict.lines.some((line) => line.met)) return 'red';
  return 'yellow';
}
