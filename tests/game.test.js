import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import {
  canDump, canPour, canServe, canSwitchBody, cupNote, currentCustomer, dump, forecast,
  nextCustomer, pour, serve, startShift, summary, switchBody,
} from '../src/game.js';

const data = { rules, ingredients, customers, nights };
const regulars = nights[0].customers.map(({ who }) => who);

// The simple cups that win, from docs/02, section 9.
const WINNING_CUPS = {
  rosa: ['tea'],
  mia: ['espresso', 'espresso'],
  tom: ['espresso', 'espresso', 'espresso'],
  dev: ['coldbrew', 'matcha', 'ice'],
  sam: ['matcha', 'matcha', 'matcha'],
  nora: ['espresso', 'tea'],
};
const JITTERS_CUP = Array(4).fill('espresso');

const pourAll = (shift, cup) => cup.forEach((id) => pour(shift, id));

function serveCup(shift, cup) {
  pourAll(shift, cup);
  assert.equal(serve(shift), true);
  return shift.results.at(-1);
}

// Wins every customer before `id`, so the test starts on their turn.
function shiftAt(id) {
  const shift = startShift(data, 1);
  while (currentCustomer(shift).id !== id) {
    serveCup(shift, WINNING_CUPS[currentCustomer(shift).id]);
    nextCustomer(shift);
  }
  return shift;
}

function playShift(cupFor) {
  const shift = startShift(data, 1);
  while (shift.phase !== 'over') {
    serveCup(shift, cupFor(currentCustomer(shift), shift.index));
    nextCustomer(shift);
  }
  return shift;
}

test('a shift starts at customer 1 with an empty cup', () => {
  const shift = startShift(data, 1);
  assert.equal(currentCustomer(shift).id, 'rosa');
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.body, 'average');
  assert.equal(summary(shift).tips, 0);
});

test('each night has its own customers, in its own order', () => {
  const names = (nightId) => startShift(data, nightId).customers.map(({ name }) => name);
  assert.deepEqual(names(1), ['Rosa', 'Mia', 'Tom', 'Dev', 'Sam', 'Nora']);
  assert.deepEqual(names(2), ['Tom', 'Dev', 'Rosa', 'Mia', 'Sam', 'Nora']);
  assert.deepEqual(names(3), ['Tom', 'Leo', 'Dev', 'Sam', 'Nora', 'Ivy']);
});

test('a sixth pour is ignored', () => {
  const shift = startShift(data, 1);
  for (let i = 0; i < 5; i++) assert.equal(pour(shift, 'cocoa'), true);
  assert.equal(canPour(shift), false);
  assert.equal(pour(shift, 'espresso'), false);
  assert.deepEqual(shift.cup, Array(5).fill('cocoa'));
});

test('an ingredient that is not in the data is not poured', () => {
  const shift = startShift(data, 1);
  pour(shift, 'tea');
  assert.equal(pour(shift, 'sugar'), false);
  assert.equal(pour(shift, undefined), false);
  assert.deepEqual(shift.cup, ['tea']);
});

test('dump empties the cup and counts, but does nothing on an empty cup', () => {
  const shift = startShift(data, 1);
  assert.equal(canDump(shift), false);
  assert.equal(dump(shift), false);
  assert.equal(shift.dumps, 0);
  pour(shift, 'tea');
  assert.equal(dump(shift), true);
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.dumps, 1);
});

test("dumps are counted per customer, and Rosa's are free", () => {
  const shift = startShift(data, 1);
  const tips = [3, 2, 0].map((dumps) => {
    for (let i = 0; i < dumps; i++) {
      pour(shift, 'cocoa');
      dump(shift);
    }
    const result = serveCup(shift, WINNING_CUPS[currentCustomer(shift).id]);
    assert.equal(result.dumps, dumps);
    nextCustomer(shift);
    return result.tip;
  });
  assert.deepEqual(tips, [20, 20, 30]);
});

test('serve is ignored for an empty cup and for a cup of only ice', () => {
  const shift = startShift(data, 1);
  assert.equal(canServe(shift), false);
  assert.equal(serve(shift), false);
  pour(shift, 'ice');
  assert.equal(canServe(shift), false);
  assert.equal(serve(shift), false);
  assert.equal(shift.results.length, 0);
  pour(shift, 'tea');
  assert.equal(canServe(shift), true);
});

test('the cup note: ice alone, milk, or nothing', () => {
  const noteFor = (...cup) => {
    const shift = startShift(data, 1);
    pourAll(shift, cup);
    return cupNote(shift);
  };
  assert.equal(noteFor(), null);
  assert.equal(noteFor('tea'), null);
  assert.equal(noteFor('ice', 'ice'), 'iceOnly');
  assert.equal(noteFor('ice', 'tea'), null);
  assert.equal(noteFor('ice', 'milk'), 'milk');
});

test('the result keeps what the dumps cost', () => {
  const shift = shiftAt('mia');
  pour(shift, 'tea');
  dump(shift);
  const result = serveCup(shift, WINNING_CUPS.mia);
  assert.deepEqual([result.dumps, result.dumpCost, result.tip], [1, 5, 25]);
});

test('the body type switch works only from customer 5 on', () => {
  for (const id of regulars.slice(0, 4)) {
    const shift = shiftAt(id);
    assert.equal(canSwitchBody(shift), false, id);
    assert.equal(switchBody(shift, 'fast'), false, id);
    assert.equal(shift.body, 'average', id);
  }
  for (const id of regulars.slice(4)) {
    const shift = shiftAt(id);
    assert.equal(canSwitchBody(shift), true, id);
    assert.equal(switchBody(shift, 'average'), false, `${id}: already on average`);
    assert.equal(switchBody(shift, 'slow'), true, id);
    assert.equal(shift.body, 'slow', id);
  }
});

test('the switch is back on average for the next customer', () => {
  const shift = shiftAt('sam');
  switchBody(shift, 'fast');
  serveCup(shift, WINNING_CUPS.sam);
  nextCustomer(shift);
  assert.equal(currentCustomer(shift).id, 'nora');
  assert.equal(shift.body, 'average');
});

test('a dump keeps the body type the player picked', () => {
  const shift = shiftAt('sam');
  switchBody(shift, 'fast');
  pour(shift, 'matcha');
  dump(shift);
  assert.equal(shift.body, 'fast');
});

test('the forecast uses the picked body type, the result uses the real one', () => {
  const shift = shiftAt('sam');
  pourAll(shift, ['matcha', 'matcha']);
  assert.equal(forecast(shift).happy, true);
  switchBody(shift, 'fast');
  assert.equal(forecast(shift).happy, false);
  switchBody(shift, 'average');
  serve(shift);

  const result = shift.results.at(-1);
  assert.equal(result.pickedBody, 'average');
  assert.equal(result.forecast.happy, true);
  assert.equal(result.verdict.happy, false);
  assert.equal(result.face, 'sleepy');
  assert.equal(result.tip, 10);
});

test('serving locks in the result: no move works until the next customer', () => {
  const shift = shiftAt('sam');
  serveCup(shift, ['matcha', 'matcha']);
  const before = structuredClone(shift);
  assert.equal(pour(shift, 'matcha'), false);
  assert.equal(dump(shift), false);
  assert.equal(switchBody(shift, 'fast'), false);
  assert.equal(serve(shift), false);
  assert.deepEqual(shift, before);
});

test('next does nothing before serving, then clears the turn', () => {
  const shift = startShift(data, 1);
  assert.equal(nextCustomer(shift), false);
  assert.equal(shift.index, 0);
  pour(shift, 'cocoa');
  dump(shift);
  serveCup(shift, ['tea']);
  assert.equal(nextCustomer(shift), true);
  assert.equal(currentCustomer(shift).id, 'mia');
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.dumps, 0);
  assert.deepEqual(shift.results[0].cup, ['tea'], 'the served cup is kept');
});

test('a perfect shift is $180, and the shift ends after customer 6', () => {
  const shift = playShift((customer) => WINNING_CUPS[customer.id]);
  assert.deepEqual(shift.results.map((result) => result.tip), [20, 30, 30, 30, 30, 40]);
  assert.deepEqual(summary(shift), {
    happy: 6,
    customers: 6,
    tips: 180,
    rank: 'Night Shift Legend',
    squares: Array(6).fill('green'),
  });
  assert.equal(nextCustomer(shift), false);
  assert.equal(pour(shift, 'tea'), false);
  assert.equal(serve(shift), false);
});

test('squares: green happy, yellow some lines met, red none met or jitters', () => {
  const squareFor = (id, cup) => serveCup(shiftAt(id), cup).square;
  assert.equal(squareFor('mia', WINNING_CUPS.mia), 'green');
  assert.equal(squareFor('mia', ['espresso', 'espresso', 'espresso']), 'yellow');
  assert.equal(squareFor('rosa', ['espresso']), 'red', 'her only line is missed');
  assert.equal(squareFor('dev', ['espresso', 'espresso', 'espresso', 'ice']), 'red', 'jitters, every line met');
});

const RANKS = [
  'Decaf Disaster', 'Decaf Disaster', 'Trainee', 'Trainee',
  'Solid Barista', 'Solid Barista', 'Night Shift Legend',
];

RANKS.forEach((rank, happy) => {
  test(`rank with ${happy} happy: ${rank}`, () => {
    const shift = playShift((customer, index) =>
      (index < happy ? WINNING_CUPS[customer.id] : JITTERS_CUP));
    assert.equal(summary(shift).happy, happy);
    assert.equal(summary(shift).rank, rank);
  });
});
