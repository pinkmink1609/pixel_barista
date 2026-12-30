import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import people from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import { customersOn } from '../src/game.js';
import { face, judge, woreOffAt } from '../src/model.js';
import {
  bodyReason, formatAxis, formatClock, formatTime, headline, orderDetail, orderLabel, shelfLabel, strings,
} from '../src/strings.js';

const data = { rules, ingredients };
const customers = customersOn(nights[0], people);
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

test('two notes read as two lines, each with its own words', () => {
  const sam = customersOn(nights[1], people).find(({ id }) => id === 'sam');
  const notes = judge(['coldbrew'], sam, 'fast', data).lines.filter(({ kind }) => kind === 'note');
  assert.deepEqual(notes.map((line) => [orderLabel(line, sam), orderDetail(line, sam, false)]),
    [['ICED', 'no ice yet'], ['NO COFFEE', 'tastes of coffee']]);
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

test('a missed line says when it is off and which way to go', () => {
  const details = (id, cup) => {
    const { customer, verdict } = resultFor(id, cup);
    return verdict.lines.map((line) => orderDetail(line, customer, false));
  };
  assert.equal(details('tom', ['cocoa', 'cocoa'])[0], '7 mg at 5 AM · needs more');
  assert.deepEqual(details('sam', ['matcha', 'matcha']),
    ['48 mg at 4 AM · needs more', 'no coffee taste']);
  assert.deepEqual(details('mia', Array(3).fill('espresso')),
    ['lowest 99 mg', '50 mg at 6 AM · needs less']);
  assert.deepEqual(details('rosa', ['matcha', 'milk']), ['37 mg at 10:15 PM · needs less']);
  // The number moves with every pour, even while the line is still missed.
  assert.equal(details('mia', ['tea'])[0], '21 mg at 1 AM · needs more');
  assert.equal(details('mia', ['tea', 'tea'])[0], '41 mg at 1 AM · needs more');
});

test('the jitter row', () => {
  const { verdict } = resultFor('tom', Array(4).fill('espresso'));
  assert.equal(strings.order.jitters(verdict.peak), 'JITTERS: peaks at 226 mg · needs less');
});

test('the dump line', () => {
  assert.equal(strings.result.dumps(1, 5), '1 dump: -$5');
  assert.equal(strings.result.dumps(2, 10), '2 dumps: -$10');
});

test('shelf labels follow mg and speed', () => {
  assert.deepEqual(ingredients.map(shelfLabel),
    ['64 mg', '100 · slow', '40 mg', '60 · slow', '3 mg', 'slows all', '10 mg', 'iced']);
  assert.equal(shelfLabel({ mg: 70, speed: 'slow' }), '70 · slow');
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
    'Sam burns caffeine fast. It wore off sooner than forecast.');
  assert.equal(reasonFor('sam', ['tea']),
    'Sam burns caffeine fast. It wore off sooner than forecast.', 'never sharp, so nothing wore off');
  assert.equal(reasonFor('nora', Array(3).fill('espresso')),
    'Nora clears caffeine slowly. There was still 58 mg at 2 PM.');
  assert.equal(reasonFor('nora', ['espresso', 'tea']),
    'Nora clears caffeine slowly. It stayed higher than forecast.');
});

test('what help says, word for word as in docs/02, section 7, and docs/03, section 6', () => {
  const { play } = strings;
  assert.equal(play.hintAdd('Matcha'), 'Try adding Matcha.');
  assert.equal(play.hintDump, 'This cup cannot be saved. Dump it.');
  assert.equal(play.hintServe, 'This cup already works. Serve it.');
  assert.equal(play.asked('Sam', 'fast'), "Sam: I'm a fast burner.");
  assert.equal(play.asked('Nora', 'slow'), "Nora: I'm a slow burner.");
  assert.equal(play.asked('Rosa', 'average'), "Rosa: I'm average.");
});

test('first-time tips, word for word as in docs/03, section 2', () => {
  assert.equal(strings.firstTips.hint(rules.help.hint), 'Stuck? A hint costs $20 from your wallet.');
  assert.equal(strings.firstTips.iced, 'ICED: the drink needs ice.');
  assert.equal(strings.firstTips.body, 'Not everyone is average. The marked line tells you. Or ASK: it is free.');
  assert.equal(strings.end.opened(2), 'Tips are yours to spend. Night 2 is open.');
  assert.equal(strings.end.opened(3), 'Night 3 is open.');
});
