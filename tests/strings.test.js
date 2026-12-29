import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import { face, judge, woreOffAt } from '../src/model.js';
import { bodyReason, formatAxis, formatClock, formatTime, headline, orderDetail, orderLabel } from '../src/strings.js';

const data = { rules, ingredients };
const byId = Object.fromEntries(customers.map((customer) => [customer.id, customer]));

function resultFor(id, cup) {
  const customer = byId[id];
  const verdict = judge(cup, customer, customer.body, data);
  return { customer, verdict, face: face(verdict) };
}

const reasonFor = (id, cup) => {
  const result = resultFor(id, cup);
  return bodyReason(result, woreOffAt(result.verdict.curve, result.customer, rules));
};

test('time formatter: 9 PM, 9:30 AM, midnight, noon', () => {
  assert.equal(formatTime(21), '9 PM');
  assert.equal(formatTime(33.5), '9:30 AM');
  assert.equal(formatTime(24), 'midnight');
  assert.equal(formatTime(36), 'noon');
  assert.equal(formatTime(24.25), '12:15 AM');
  assert.equal(formatTime(12.5), '12:30 PM');
});

test('the top clock and the chart axis have their own short forms', () => {
  assert.equal(formatClock(20), '8:00 PM');
  assert.equal(formatClock(24), '12:00 AM');
  assert.equal(formatAxis(20), '8PM');
  assert.equal(formatAxis(24), '12AM');
  assert.equal(formatAxis(36), '12PM');
});

test('order lines read as in docs/02, section 6', () => {
  const labels = customers.map((customer) =>
    judge([], customer, 'average', data).lines.map((line) => orderLabel(line, customer)));
  assert.deepEqual(labels, [
    ['ASLEEP by 10 PM'],
    ['SHARP 9 PM to 1 AM', 'ASLEEP by 6 AM'],
    ['SHARP 10 PM to 5 AM', 'ASLEEP by 9:30 AM'],
    ['SHARP 11 PM to 4 AM', 'ICED'],
    ['SHARP midnight to 4 AM', 'NO COFFEE'],
    ['SHARP 1 AM to 6 AM', 'ASLEEP by 2 PM', 'HOT'],
  ]);
});

test('the number behind each line', () => {
  const details = (id, cup, served = false) => {
    const { customer, verdict } = resultFor(id, cup);
    return verdict.lines.map((line) => orderDetail(line, customer, served));
  };
  assert.deepEqual(details('mia', ['espresso', 'espresso']), ['lowest 66 mg', '33 mg at 6 AM']);
  assert.equal(details('dev', ['coldbrew', 'ice'])[1], 'has ice');
  assert.equal(details('dev', ['coldbrew'])[1], 'no ice yet');
  assert.equal(details('dev', ['coldbrew'], true)[1], 'no ice');
});

test('headlines match the face', () => {
  const headlineFor = (id, cup) => headline(resultFor(id, cup));
  assert.equal(headlineFor('mia', ['espresso', 'espresso']), 'MIA IS HAPPY');
  assert.equal(headlineFor('tom', Array(4).fill('espresso')), 'TOM HAS THE JITTERS');
  assert.equal(headlineFor('mia', ['tea']), 'MIA DOZED OFF');
  assert.equal(headlineFor('mia', Array(3).fill('espresso')), "MIA CAN'T SLEEP");
  assert.equal(headlineFor('dev', ['coldbrew', 'matcha']), 'NOT WHAT DEV ORDERED');
});

test('the reason line after a wrong body type pick', () => {
  assert.equal(reasonFor('sam', ['matcha', 'matcha']), 'Sam burns caffeine fast. It wore off by 3 AM.');
  assert.equal(reasonFor('sam', Array(3).fill('matcha')),
    'Sam burns caffeine fast. The real curve fell sooner than the forecast.');
  assert.equal(reasonFor('sam', ['tea']),
    'Sam burns caffeine fast. The real curve fell sooner than the forecast.', 'never sharp, so nothing wore off');
  assert.equal(reasonFor('nora', Array(3).fill('espresso')),
    'Nora clears caffeine slowly. There was still 58 mg at 2 PM.');
  assert.equal(reasonFor('nora', ['espresso', 'tea']),
    'Nora clears caffeine slowly. The real curve stayed higher than the forecast.');
});
