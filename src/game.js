// One shift: whose turn it is, what is in the cup, what each customer paid. No DOM.
// `data` is { rules, ingredients, customers, nights }, straight from data/*.json.
// Every move changes the shift in place and returns false when it did nothing.

import { canServe as isDrink, dumpCost, face, hint, judge, tip } from './model.js';

// phase: 'mixing' until the cup is served, then 'served', and 'over' after the last customer.
// hint: an ingredient id, 'dump' or 'serve', for as long as the cup stays as it was, or null.
const newTurn = (index) => ({
  index, phase: 'mixing', cup: [], body: 'average', dumps: 0, asked: false, hint: null,
});

// Everyone who comes in on one night: who they are, joined with what they want this time.
export function customersOn(night, people) {
  return night.customers.map((visit) => ({ ...people.find(({ id }) => id === visit.who), ...visit }));
}

// The last argument is what the player brings into the night. A progress object fits as it is.
export function startShift(data, nightId, { wallet = 0, memory = {}, nights = {}, tipsSeen = [] } = {}) {
  const night = data.nights.find(({ id }) => id === nightId);
  const customers = customersOn(night, data.customers);
  const isFirstNight = nightId === 1 && !(1 in nights);
  const shift = { data, night, customers, isFirstNight, memory, tipsSeen, wallet, hintsBought: 0, results: [] };
  startTurn(shift, 0);
  return shift;
}

// What gets a one-line tip on the first turn it is there, once ever.
const FIRST_TIPS = {
  hint: isHintShown,
  iced: (shift) => currentCustomer(shift).notes.includes('ICED'),
  body: canSwitchBody,
};

function startTurn(shift, index) {
  Object.assign(shift, newTurn(index));
  const isDue = (tip) => !shift.tipsSeen.includes(tip) && FIRST_TIPS[tip](shift);
  shift.firstTips = Object.keys(FIRST_TIPS).filter(isDue);
  shift.tipsSeen = [...shift.tipsSeen, ...shift.firstTips];
}

export function currentCustomer(shift) {
  return shift.customers[shift.index];
}

// How the last drink went for the customer at the counter: 'happy', 'unhappy' or null.
// Night 1 is where the player meets everyone, so nobody brings up an earlier visit there.
export function lastTime(shift) {
  const wasHappy = shift.memory[currentCustomer(shift).id];
  if (shift.night.id === 1 || wasHappy === undefined) return null;
  return wasHappy ? 'happy' : 'unhappy';
}

// What the customer adds to their order about last time, or null.
export function lastTimeLine(shift) {
  const { saysWhenHappy, saysWhenNot } = currentCustomer(shift);
  return { happy: saysWhenHappy, unhappy: saysWhenNot }[lastTime(shift)] ?? null;
}

// What someone who is not average says about caffeine when the player meets them, or null.
// A happy regular has just said their body type in the greeting.
export function clueLine(shift) {
  if (lastTime(shift) === 'happy') return null;
  return currentCustomer(shift).clue ?? null;
}

// Ids of the ingredients that are not out tonight, in shelf order.
export function inStock(shift) {
  return shift.data.ingredients.map(({ id }) => id).filter((id) => !shift.night.outOfStock.includes(id));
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

// The very first customer comes before there is any money, so the button would only confuse.
export function isHintShown(shift) {
  return !(shift.isFirstNight && shift.index === 0);
}

export function canHint(shift) {
  return shift.phase === 'mixing' && shift.wallet >= shift.data.rules.help.hint;
}

export function canAsk(shift) {
  return canSwitchBody(shift) && !shift.asked;
}

// What the line next to the Hint and Ask buttons holds: the hint, or else the answer to Ask, or null.
export function helpAnswer(shift) {
  if (shift.hint) return { kind: 'hint', said: shift.hint };
  return shift.asked ? { kind: 'ask', said: currentCustomer(shift).body } : null;
}

// The one thing worth saying about what is in the cup: 'iceOnly', 'milk' or null.
export function cupNote(shift) {
  const { cup, data } = shift;
  if (cup.length > 0 && !isDrink(cup, data)) return 'iceOnly';
  const hasMilk = cup.some((id) => data.ingredients.find((item) => item.id === id).tags.includes('milk'));
  return hasMilk ? 'milk' : null;
}

export function pour(shift, ingredientId) {
  if (!canPour(shift) || !inStock(shift).includes(ingredientId)) return false;
  shift.cup.push(ingredientId);
  shift.hint = null;
  return true;
}

export function dump(shift) {
  if (!canDump(shift)) return false;
  shift.cup = [];
  shift.dumps += 1;
  shift.hint = null;
  return true;
}

export function switchBody(shift, body) {
  if (!canSwitchBody(shift) || body === shift.body) return false;
  shift.body = body;
  return true;
}

export function takeHint(shift) {
  if (!canHint(shift)) return false;
  const customer = currentCustomer(shift);
  const { action, ingredient } = hint(shift.cup, customer, customer.body, inStock(shift), shift.data);
  shift.hint = ingredient ?? action;
  shift.wallet -= shift.data.rules.help.hint;
  shift.hintsBought += 1;
  return true;
}

// The customer says their body type and the switch moves to it. The player can still move it away.
export function ask(shift) {
  if (!canAsk(shift)) return false;
  shift.body = currentCustomer(shift).body;
  shift.asked = true;
  shift.hint = null; // there is room for one line, and the answer is what was asked for last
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
  const earned = tip(verdict, customer, dumps, data);
  shift.results.push({
    customer,
    cup,
    dumps,
    pickedBody: body,
    forecast: forecast(shift),
    verdict,
    face: face(verdict),
    tip: earned,
    dumpCost: dumpCost(verdict, customer, dumps, data),
    square: squareFor(verdict),
  });
  shift.wallet += earned;
  shift.phase = 'served';
  return true;
}

export function nextCustomer(shift) {
  if (shift.phase !== 'served') return false;
  if (shift.index + 1 < shift.customers.length) {
    startTurn(shift, shift.index + 1);
  } else {
    shift.phase = 'over';
  }
  return true;
}

// Totals so far. After the last customer these are the end-of-night numbers.
export function summary(shift) {
  const { rules } = shift.data;
  const happy = shift.results.filter((result) => result.verdict.happy).length;
  return {
    night: shift.night.id,
    happy,
    customers: shift.customers.length,
    tips: shift.results.reduce((sum, result) => sum + result.tip, 0),
    rank: rules.ranks.find((rank) => happy >= rank.minHappy).name,
    squares: shift.results.map((result) => result.square),
    hints: shift.hintsBought,
    wallet: shift.wallet,
  };
}

function squareFor(verdict) {
  if (verdict.happy) return 'green';
  if (verdict.jitters || !verdict.lines.some((line) => line.met)) return 'red';
  return 'yellow';
}
