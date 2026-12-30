import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import people from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import { customersOn } from '../src/game.js';
import {
  brokenTicks, canServe, curve, dumpCost, face, hint, judge, roundHalfUp, tip,
} from '../src/model.js';

const data = { rules, ingredients };
// orders[2].sam is what Sam wants on night 2.
const orders = Object.fromEntries(nights.map((night) =>
  [night.id, Object.fromEntries(customersOn(night, people).map((customer) => [customer.id, customer]))]));
const byId = orders[1];

// cup({ espresso: 2, milk: 1 }) -> ['espresso', 'espresso', 'milk']
const cup = (counts) => Object.entries(counts).flatMap(([id, n]) => Array(n).fill(id));

const judgeReal = (counts, customer) => judge(cup(counts), customer, customer.body, data);
const lineOf = (verdict, kind) => verdict.lines.find((line) => line.kind === kind);

// docs/02, section 8. `at` is hours after serving -> mg. No `night` means night 1.
// `results` holds only what the table states: lines met or missed, happy, jitters.
const WORKED_EXAMPLES = [
  {
    cup: { espresso: 1 }, body: 'average', peak: 57, at: { 1: 57, 3: 44, 5: 33, 10: 17 },
    results: { rosa: { asleep: false, happy: false } },
  },
  {
    cup: { tea: 1 }, body: 'average', peak: 35, at: { 3: 27 },
    results: { rosa: { asleep: true, happy: true } },
  },
  {
    cup: { espresso: 2 }, body: 'average', peak: 113, at: { 1: 113, 5: 66, 10: 33 },
    results: { mia: { sharp: true, asleep: true, happy: true } },
  },
  {
    cup: { espresso: 3 }, body: 'average', peak: 170, at: { 5: 99, 8: 66, 10: 50, 12.5: 35 },
    results: { mia: { asleep: false, happy: false }, tom: { happy: true } },
  },
  {
    cup: { espresso: 2, milk: 1 }, body: 'average', peak: 93, at: { 1: 75, 6: 64, 10: 37 },
    results: { mia: { asleep: false, happy: false } },
  },
  {
    cup: { coldbrew: 1 }, body: 'average', peak: 73, at: { 1: 58, 6: 50 },
    results: {},
  },
  {
    cup: { coldbrew: 1, milk: 1 }, body: 'average', peak: 61, at: { 1: 37, 6: 53, 10: 34 },
    results: {},
  },
  {
    cup: { espresso: 4 }, body: 'average', peak: 226, at: {},
    results: Object.fromEntries(Object.keys(byId).map((id) => [id, { jitters: true, happy: false }])),
  },
  {
    cup: { coldbrew: 2 }, body: 'average', peak: 146, at: { 1: 117, 8: 77, 12.5: 41 },
    results: { tom: { sharp: true, asleep: false, happy: false } },
  },
  {
    cup: { coldbrew: 1, matcha: 1, ice: 1 }, body: 'average', peak: 116, at: { 1: 93, 6: 80 },
    results: { dev: { happy: true } },
  },
  {
    cup: { coldbrew: 1, matcha: 1, milk: 1, ice: 1 }, body: 'average', peak: 98, at: { 1: 58, 6: 85 },
    results: { dev: { sharp: false, jitters: false, happy: false } },
  },
  {
    cup: { coldbrew: 2, milk: 1, ice: 1 }, body: 'average', peak: 122, at: { 1: 73 },
    results: { dev: { jitters: true, happy: false } },
  },
  {
    cup: { matcha: 2 }, body: 'average', peak: 87, at: { 1: 70, 5: 69 },
    results: { sam: { happy: true } },
  },
  {
    cup: { matcha: 2 }, body: 'fast', peak: 77, at: { 1: 66, 4: 59, 5: 48 },
    results: { sam: { sharp: false, happy: false } },
  },
  {
    cup: { matcha: 3 }, body: 'fast', peak: 116, at: { 1: 100, 5: 72 },
    results: { sam: { happy: true } },
  },
  {
    cup: { espresso: 3 }, body: 'slow', peak: 176, at: { 6: 117, 14: 58 },
    results: { nora: { asleep: false, happy: false } },
  },
  {
    cup: { espresso: 1, tea: 1 }, body: 'slow', peak: 96, at: { 1: 96, 6: 63, 14: 32 },
    results: { nora: { happy: true } },
  },

  {
    night: 2, cup: { espresso: 2 }, body: 'average', peak: 113, at: { 1: 113, 5: 66, 12: 25 },
    results: { tom: { happy: true } },
  },
  {
    night: 2, cup: { espresso: 3 }, body: 'average', peak: 170, at: { 5: 99, 12: 38 },
    results: { tom: { sharp: true, asleep: false, happy: false } },
  },
  {
    night: 2, cup: { coldbrew: 1, cocoa: 1, ice: 1 }, body: 'average', peak: 80, at: { 1: 67, 4: 71, 10: 32 },
    results: { dev: { happy: true } },
  },
  {
    night: 2, cup: { coldbrew: 1, matcha: 1, ice: 1 }, body: 'average', peak: 116, at: { 1: 93, 4: 103, 10: 46 },
    results: { dev: { sharp: true, asleep: false, jitters: false, happy: false } },
  },
  {
    night: 2, cup: { tea: 1 }, body: 'average', peak: 35, at: { 3: 27 },
    results: { rosa: { happy: true } },
  },
  {
    night: 2, cup: { matcha: 1 }, body: 'average', peak: 44, at: { 3: 42 },
    results: { rosa: { asleep: false, happy: false } },
  },
  {
    night: 2, cup: { matcha: 2 }, body: 'average', peak: 87, at: { 1: 70, 6: 60, 10: 35 },
    results: { mia: { happy: true } },
  },
  {
    night: 2, cup: { espresso: 2 }, body: 'average', peak: 113, at: { 1: 113, 6: 58, 10: 33 },
    results: { mia: { sharp: false, asleep: true, happy: false } },
  },
  {
    night: 2, cup: { matcha: 3, ice: 1 }, body: 'fast', peak: 116, at: { 1: 100, 5: 72, 10: 23 },
    results: { sam: { happy: true } },
  },
  {
    night: 2, cup: { matcha: 2, ice: 1 }, body: 'fast', peak: 77, at: { 1: 66, 5: 48, 10: 15 },
    results: { sam: { sharp: false, asleep: true, happy: false } }, fineOnAverage: 'sam',
  },
  {
    night: 2, cup: { tea: 1, matcha: 1 }, body: 'slow', peak: 81, at: { 1: 73, 6: 63, 15: 29 },
    results: { nora: { happy: true } },
  },
  {
    night: 2, cup: { matcha: 2 }, body: 'slow', peak: 95, at: { 1: 72, 6: 78, 15: 36 },
    results: { nora: { sharp: true, asleep: false, happy: false } }, fineOnAverage: 'nora',
    onAverage: { 15: 17 },
  },

  {
    night: 3, cup: { espresso: 2, tea: 1 }, body: 'average', peak: 148, at: { 1: 148, 7: 66, 12: 33 },
    results: { tom: { happy: true } },
  },
  {
    night: 3, cup: { espresso: 3 }, body: 'average', peak: 170, at: { 7: 75, 12: 38 },
    results: { tom: { sharp: true, asleep: false, happy: false } },
  },
  {
    night: 3, cup: { espresso: 3, milk: 1 }, body: 'fast', peak: 124, at: { 2: 124, 6: 62 },
    results: { leo: { happy: true } },
  },
  {
    night: 3, cup: { espresso: 3 }, body: 'fast', peak: 161, at: { 2: 128, 6: 51 },
    results: { leo: { sharp: false, jitters: true, happy: false } },
  },
  {
    night: 3, cup: { espresso: 2, matcha: 1 }, body: 'fast', peak: 139, at: { 2: 124, 6: 53 },
    results: { leo: { sharp: false, jitters: false, happy: false } }, fineOnAverage: 'leo',
    onAverage: { 6: 88 },
  },
  {
    night: 3, cup: { matcha: 2, ice: 1 }, body: 'average', peak: 87, at: { 1: 70, 6: 60, 11: 30 },
    results: { dev: { happy: true } },
  },
  {
    night: 3, cup: { espresso: 2, ice: 1 }, body: 'average', peak: 113, at: { 1: 113, 6: 58 },
    results: { dev: { sharp: false, jitters: true, happy: false } },
  },
  {
    night: 3, cup: { matcha: 3, cocoa: 1 }, body: 'fast', peak: 123, at: { 2: 122, 6: 61 },
    results: { sam: { happy: true } },
  },
  {
    night: 3, cup: { matcha: 3 }, body: 'fast', peak: 116, at: { 2: 116, 6: 58 },
    results: { sam: { sharp: false, jitters: false, happy: false } },
  },
  {
    night: 3, cup: { matcha: 4 }, body: 'fast', peak: 154, at: { 2: 154, 6: 77 },
    results: { sam: { sharp: true, jitters: true, happy: false } },
  },
  {
    night: 3, cup: { matcha: 2, ice: 1 }, body: 'slow', peak: 95, at: { 1: 72, 8: 66, 16: 33 },
    results: { nora: { happy: true } },
  },
  {
    night: 3, cup: { matcha: 3, ice: 1 }, body: 'slow', peak: 143, at: { 8: 98, 16: 49 },
    results: { nora: { sharp: true, asleep: false, happy: false } }, fineOnAverage: 'nora',
    onAverage: { 16: 23 },
  },
  {
    night: 3, cup: { tea: 2, cocoa: 1, ice: 1 }, body: 'slow', peak: 83, at: { 2: 77, 5: 60, 12: 33 },
    results: { ivy: { happy: true } },
  },
  {
    night: 3, cup: { tea: 2, ice: 1 }, body: 'slow', peak: 73, at: { 2: 69, 5: 53, 12: 29 },
    results: { ivy: { sharp: false, asleep: true, happy: false } },
  },
  {
    night: 3, cup: { matcha: 2, ice: 1 }, body: 'slow', peak: 95, at: { 2: 93, 5: 84, 12: 46 },
    results: { ivy: { sharp: true, asleep: false, happy: false } }, fineOnAverage: 'ivy',
    onAverage: { 12: 26 },
  },
];

for (const row of WORKED_EXAMPLES) {
  const { night = 1 } = row;
  test(`worked example, night ${night}: ${JSON.stringify(row.cup)} on ${row.body}`, () => {
    const amounts = curve(cup(row.cup), row.body, data);
    assert.equal(Math.max(...amounts), row.peak, 'peak');
    for (const [hours, mg] of Object.entries(row.at)) {
      assert.equal(amounts[Number(hours) * 4], mg, `${hours} h`);
    }
    for (const [id, expected] of Object.entries(row.results)) {
      const verdict = judge(cup(row.cup), orders[night][id], row.body, data);
      for (const [key, value] of Object.entries(expected)) {
        const actual = lineOf(verdict, key)?.met ?? verdict[key];
        assert.equal(actual, value, `${id}: ${key}`);
      }
    }
    if (row.fineOnAverage) {
      const forecast = judge(cup(row.cup), orders[night][row.fineOnAverage], 'average', data);
      assert.equal(forecast.happy, true, 'fine on Average');
      for (const [hours, mg] of Object.entries(row.onAverage ?? {})) {
        assert.equal(forecast.curve[Number(hours) * 4], mg, `${hours} h on Average`);
      }
    }
  });
}

// docs/02, section 9, judged on the real body type.
const SIMPLE_WINS = {
  1: {
    rosa: { tea: 1 },
    mia: { espresso: 2 },
    tom: { espresso: 3 },
    dev: { coldbrew: 1, matcha: 1, ice: 1 },
    sam: { matcha: 3 },
    nora: { espresso: 1, tea: 1 },
  },
  2: {
    tom: { espresso: 2 },
    dev: { coldbrew: 1, cocoa: 1, ice: 1 },
    rosa: { tea: 1 },
    mia: { matcha: 2 },
    sam: { matcha: 3, ice: 1 },
    nora: { tea: 1, matcha: 1 },
  },
  3: {
    tom: { espresso: 2, tea: 1 },
    leo: { espresso: 3, milk: 1 },
    dev: { matcha: 2, ice: 1 },
    sam: { matcha: 3, cocoa: 1 },
    nora: { matcha: 2, ice: 1 },
    ivy: { tea: 2, cocoa: 1, ice: 1 },
  },
};

test('tempting cup that loses: rosa, 44 mg at bedtime', () => {
  const verdict = judgeReal({ espresso: 1 }, byId.rosa);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 44, at: 3, limit: 35 });
});

test('tempting cup that loses: mia, 50 mg at 6 AM', () => {
  const verdict = judgeReal({ espresso: 3 }, byId.mia);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 50, at: 10, limit: 35 });
});

test('tempting cup that loses: tom, 41 mg at 9:30 AM', () => {
  const verdict = judgeReal({ coldbrew: 2 }, byId.tom);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 41, at: 12.5, limit: 35 });
});

test('tempting cup that loses: dev, peaks at 170, over his own line', () => {
  const verdict = judgeReal({ espresso: 3, ice: 1 }, byId.dev);
  assert.equal(verdict.peak, 170);
  assert.equal(verdict.jitters, true);
  assert.equal(verdict.happy, false);
});

test('tempting cup that loses: sam, fine on average, gone by 4 AM for him', () => {
  assert.equal(judge(cup({ matcha: 2 }), byId.sam, 'average', data).happy, true);
  const verdict = judgeReal({ matcha: 2 }, byId.sam);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'sharp'), { kind: 'sharp', met: false, mg: 48, at: 5, limit: 60 });
});

test('tempting cup that loses: nora, fine on average, 58 mg at 2 PM for her', () => {
  assert.equal(judge(cup({ espresso: 3 }), byId.nora, 'average', data).happy, true);
  const verdict = judgeReal({ espresso: 3 }, byId.nora);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 58, at: 14, limit: 35 });
});

test('the curve has 97 whole numbers and starts at 0', () => {
  const amounts = curve(cup({ espresso: 1, matcha: 1 }), 'average', data);
  assert.equal(amounts.length, 97);
  assert.ok(amounts.every(Number.isInteger));
  assert.equal(amounts[0], 0);
});

test('rounding: halves go up', () => {
  assert.equal(roundHalfUp(0.5), 1);
  assert.equal(roundHalfUp(1.5), 2);
  assert.equal(roundHalfUp(2.5), 3);
  assert.equal(roundHalfUp(2.49), 2);
});

test('milk moves every ingredient one speed down, and a second milk changes nothing', () => {
  const oneDown = { fast: 'slow', slow: 'slower' };
  const slowed = ingredients.map((item) => (item.speed ? { ...item, speed: oneDown[item.speed] } : item));
  const mixed = { espresso: 1, matcha: 1 };
  const oneMilk = curve(cup({ ...mixed, milk: 1 }), 'average', data);
  assert.deepEqual(oneMilk, curve(cup(mixed), 'average', { rules, ingredients: slowed }));
  assert.deepEqual(curve(cup({ ...mixed, milk: 2 }), 'average', data), oneMilk);
});

test('milk changes the curve of every ingredient that has caffeine', () => {
  for (const { id, mg } of ingredients.filter((item) => item.mg > 0)) {
    const plain = curve([id], 'average', data);
    const withMilk = curve([id, 'milk'], 'average', data);
    assert.notDeepEqual(withMilk, plain, id);
    assert.ok(Math.max(...withMilk) < Math.max(...plain), `${id}, ${mg} mg: lower peak`);
  }
});

test('order lines come in the order sharp, asleep, note, with the number to show', () => {
  const verdict = judgeReal({ espresso: 1, tea: 1 }, byId.nora);
  assert.deepEqual(verdict.lines, [
    { kind: 'sharp', met: true, mg: 63, at: 6, limit: 60 },
    { kind: 'asleep', met: true, mg: 32, at: 14, limit: 35 },
    { kind: 'note', note: 'HOT', met: true },
  ]);
  assert.equal(verdict.jitterMg, 200);
  assert.equal(judgeReal({ tea: 1 }, byId.dev).jitterMg, 120, 'his own line');
});

test('each line says when its number happens', () => {
  const at = (counts, customer, kind) => lineOf(judgeReal(counts, customer), kind).at;
  // 7 mg shows for several ticks in a row. The last one is the end of the stretch.
  const weak = judgeReal({ cocoa: 2 }, byId.tom);
  assert.equal(weak.curve[31], weak.curve[32]);
  assert.deepEqual(lineOf(weak, 'sharp'), { kind: 'sharp', met: false, mg: 7, at: 8, limit: 60 });
  assert.equal(at({ coldbrew: 1, matcha: 1, milk: 1, ice: 1 }, byId.dev, 'sharp'), 1, 'still rising: the start');
  // With milk the peak can come after Rosa's bedtime.
  assert.deepEqual(lineOf(judgeReal({ matcha: 1, milk: 1 }, byId.rosa), 'asleep'),
    { kind: 'asleep', met: false, mg: 37, at: 3.25, limit: 35 });
});

test('broken ticks are the parts of the curve that miss the order', () => {
  const brokenHours = (counts, customer) => {
    const broken = brokenTicks(judgeReal(counts, customer).curve, customer, rules);
    assert.equal(broken.length, 97);
    return broken.flatMap((isBroken, tick) => (isBroken ? [tick / 4] : []));
  };
  assert.deepEqual(brokenHours({ espresso: 2 }, byId.mia), [], 'a cup that wins has none');

  const sam = brokenHours({ matcha: 2 }, byId.sam);
  assert.deepEqual([sam[0], sam.at(-1)], [4, 5], 'under the sharp line, only inside the stretch');

  const mia = judgeReal({ espresso: 3 }, byId.mia).curve;
  const late = brokenHours({ espresso: 3 }, byId.mia);
  assert.equal(late[0], 10, 'over the sleep line, from bedtime on');
  assert.equal(late.at(-1), mia.findLastIndex((mg) => mg > 35) / 4);

  const jitters = brokenHours({ espresso: 3, ice: 1 }, byId.dev);
  assert.ok(jitters.length > 0);
  const dev = judgeReal({ espresso: 3, ice: 1 }, byId.dev).curve;
  assert.ok(jitters.every((hours) => dev[hours * 4] > 120), 'over his own jitter line');
});

test('sharp counts the first tick of the stretch too', () => {
  // A slow drink in a slow burner is still rising at 1 h, so the lowest point is the start.
  const verdict = judge(cup({ espresso: 2, milk: 1 }), byId.mia, 'slow', data);
  assert.ok(verdict.curve[4] < verdict.curve[20]);
  assert.equal(lineOf(verdict, 'sharp').mg, verdict.curve[4]);
});

test('exactly on a line is fine', () => {
  // Espresso x2 for Mia: peak 113, lowest 66, 33 at bedtime.
  const withRules = (change, customer = byId.mia) =>
    judge(cup({ espresso: 2 }), customer, 'average', { rules: { ...rules, ...change }, ingredients });
  assert.equal(lineOf(withRules({ sharpMg: 66 }), 'sharp').met, true);
  assert.equal(lineOf(withRules({ sharpMg: 67 }), 'sharp').met, false);
  assert.equal(lineOf(withRules({ sleepMg: 33 }), 'asleep').met, true);
  assert.equal(lineOf(withRules({ sleepMg: 32 }), 'asleep').met, false);
  assert.equal(withRules({ jitterMg: 113 }).jitters, false);
  assert.equal(withRules({ jitterMg: 112 }).jitters, true);
  assert.equal(withRules({}, { ...byId.mia, jitterMg: 112 }).jitters, true);
});

test('order notes read the tags', () => {
  const noteMet = (counts, customer) => lineOf(judgeReal(counts, customer), 'note').met;
  assert.equal(noteMet({ coldbrew: 1 }, byId.dev), false, 'cold brew alone is not iced');
  assert.equal(noteMet({ coldbrew: 1, ice: 1 }, byId.dev), true);
  assert.equal(noteMet({ tea: 1 }, byId.nora), true);
  assert.equal(noteMet({ tea: 1, ice: 1 }, byId.nora), false);
  assert.equal(noteMet({ coldbrew: 1 }, byId.nora), false);
  for (const id of ['espresso', 'coldbrew', 'decaf']) {
    assert.equal(noteMet({ matcha: 1, [id]: 1 }, byId.sam), false, id);
  }
  assert.equal(noteMet({ matcha: 1, cocoa: 1, tea: 1 }, byId.sam), true);
});

test('two notes are two lines, each met or missed on its own', () => {
  const notes = (counts, customer) => judgeReal(counts, customer).lines
    .filter(({ kind }) => kind === 'note').map(({ note, met }) => [note, met]);
  const sam = orders[2].sam;
  assert.deepEqual(notes({ matcha: 1, ice: 1 }, sam), [['ICED', true], ['NO COFFEE', true]]);
  assert.deepEqual(notes({ matcha: 1 }, sam), [['ICED', false], ['NO COFFEE', true]]);
  assert.deepEqual(notes({ coldbrew: 1, ice: 1 }, sam), [['ICED', true], ['NO COFFEE', false]]);
  const rosa = orders[2].rosa;
  assert.deepEqual(notes({ tea: 1 }, rosa), [['HOT', true], ['NO COFFEE', true]]);
  assert.deepEqual(notes({ decaf: 1 }, rosa), [['HOT', true], ['NO COFFEE', false]]);
  assert.deepEqual(notes({ tea: 1, ice: 1 }, rosa), [['HOT', false], ['NO COFFEE', true]]);
  assert.deepEqual(notes({ coldbrew: 1 }, rosa), [['HOT', false], ['NO COFFEE', false]]);
});

// What is on the shelf tonight.
const stockOn = (night) =>
  ingredients.map(({ id }) => id).filter((id) => !nights[night - 1].outOfStock.includes(id));
const hintFor = (night, id, counts) =>
  hint(cup(counts), orders[night][id], orders[night][id].body, stockOn(night), data);
const add = (ingredient) => ({ action: 'add', ingredient });
const SERVE = { action: 'serve' };
const DUMP = { action: 'dump' };

// docs/02, section 8, "What HINT says".
const HINTS = [
  [1, 'mia', {}, add('espresso')],
  [1, 'mia', { espresso: 2 }, SERVE],
  [1, 'mia', { espresso: 3 }, DUMP],
  [1, 'dev', { coldbrew: 1 }, add('tea')],
  [1, 'dev', { milk: 1 }, add('espresso')],
  [1, 'sam', { matcha: 2 }, add('tea')],
  [1, 'nora', {}, add('espresso')],
  [1, 'nora', { espresso: 2 }, DUMP],
  [3, 'leo', { espresso: 3 }, add('milk')],
  [3, 'ivy', { tea: 1, ice: 1 }, add('tea')],
];

for (const [night, id, counts, expected] of HINTS) {
  test(`hint, night ${night}: ${id} with ${JSON.stringify(counts)}`, () => {
    assert.deepEqual(hintFor(night, id, counts), expected);
  });
}

test('following hints from an empty cup always ends in a cup that wins', () => {
  for (const { id: night } of nights) {
    for (const [id, customer] of Object.entries(orders[night])) {
      const poured = [];
      let said = hintFor(night, id, {});
      while (said.action === 'add') {
        assert.ok(stockOn(night).includes(said.ingredient), `night ${night}, ${id}: ${said.ingredient} is out`);
        poured.push(said.ingredient);
        said = hint(poured, customer, customer.body, stockOn(night), data);
      }
      assert.deepEqual(said, SERVE, `night ${night}, ${id}: ${poured}`);
      assert.equal(judge(poured, customer, customer.body, data).happy, true);
    }
  }
});

test('a hint never names what is out, even when that would be the nearest cup', () => {
  const forDev = (stock) => hint([], byId.dev, 'average', stock, data);
  assert.deepEqual(forDev(stockOn(1)), add('coldbrew'));
  assert.deepEqual(forDev(stockOn(3)), add('matcha'));
});

test('hint ties go to shelf order, whatever order the stock comes in', () => {
  // Decaf, milk and cocoa win for Rosa with one pour as well. Black Tea is first on the shelf.
  assert.deepEqual(hint([], byId.rosa, 'average', stockOn(1).reverse(), data), add('tea'));
});

test('a hint follows the body type it is given', () => {
  const sam = (body) => hint(cup({ matcha: 2 }), byId.sam, body, stockOn(1), data);
  assert.deepEqual(sam('average'), SERVE);
  assert.deepEqual(sam('fast'), add('tea'));
});

test('a hint never says to serve ice alone', () => {
  // Rosa's one line is met by a cup with no caffeine, but ice is not a drink.
  assert.deepEqual(hint(['ice'], byId.rosa, 'average', stockOn(1), data), add('tea'));
  assert.deepEqual(hint(cup({ ice: 5 }), byId.rosa, 'average', stockOn(1), data), DUMP);
});

test('an empty cup and an ice-only cup cannot be served', () => {
  assert.equal(canServe([], data), false);
  assert.equal(canServe(cup({ ice: 1 }), data), false);
  assert.equal(canServe(cup({ ice: 5 }), data), false);
  assert.equal(canServe(cup({ ice: 1, milk: 1 }), data), true);
  assert.equal(canServe(cup({ decaf: 1 }), data), true);
});

const PERFECT_TIPS = {
  1: { rosa: 20, mia: 30, tom: 30, dev: 30, sam: 30, nora: 40, total: 180 },
  2: { tom: 40, dev: 40, rosa: 40, mia: 30, sam: 50, nora: 50, total: 250 },
  3: { tom: 30, leo: 30, dev: 40, sam: 30, nora: 50, ivy: 40, total: 220 },
};

for (const { id: night } of nights) {
  test(`night ${night}: the simple cups all win, and pay $${PERFECT_TIPS[night].total}`, () => {
    const tips = {};
    for (const [id, customer] of Object.entries(orders[night])) {
      const verdict = judgeReal(SIMPLE_WINS[night][id], customer);
      assert.equal(verdict.happy, true, id);
      tips[id] = tip(verdict, customer, 0, data);
    }
    tips.total = Object.values(tips).reduce((a, b) => a + b);
    assert.deepEqual(tips, PERFECT_TIPS[night]);
  });
}

test('tips: some lines met pays per line, with no bonus', () => {
  assert.equal(tip(judgeReal({ espresso: 3 }, byId.mia), byId.mia, 0, data), 10);
});

test('tips: dumps cost $5 each and stop at $0', () => {
  const win = judgeReal({ espresso: 2 }, byId.mia);
  assert.equal(tip(win, byId.mia, 1, data), 25);
  assert.equal(tip(win, byId.mia, 6, data), 0);
  assert.equal(tip(win, byId.mia, 7, data), 0);
});

test('what the dumps took: nothing when free, on jitters, or with no tip to take from', () => {
  const cost = (counts, customer, dumps) => dumpCost(judgeReal(counts, customer), customer, dumps, data);
  assert.equal(cost({ espresso: 2 }, byId.mia, 0), 0);
  assert.equal(cost({ espresso: 2 }, byId.mia, 1), 5);
  assert.equal(cost({ espresso: 2 }, byId.mia, 2), 10);
  assert.equal(cost({ tea: 1 }, byId.rosa, 2), 0, 'free for Rosa');
  assert.equal(cost({ espresso: 4 }, byId.mia, 2), 0, 'jitters');
  assert.equal(cost({ espresso: 1 }, byId.dev, 2), 0, 'no line met');
});

test("tips: Rosa's dumps are free on night 1 only", () => {
  assert.equal(tip(judgeReal({ tea: 1 }, byId.rosa), byId.rosa, 9, data), 20);
  assert.equal(tip(judgeReal({ tea: 1 }, orders[2].rosa), orders[2].rosa, 1, data), 35);
});

test('tips: jitters pay $0, even with every line met', () => {
  const verdict = judgeReal({ espresso: 3, ice: 1 }, byId.dev);
  assert.ok(verdict.lines.every((line) => line.met));
  assert.equal(tip(verdict, byId.dev, 0, data), 0);
});

test('faces, in the order the rulebook gives', () => {
  const faceFor = (counts, customer) => face(judgeReal(counts, customer));
  assert.equal(faceFor({ espresso: 2 }, byId.mia), 'happy');
  assert.equal(faceFor({ espresso: 3, ice: 1 }, byId.dev), 'wired', 'jitters, every line met');
  assert.equal(faceFor({ tea: 1 }, byId.mia), 'sleepy', 'not sharp');
  assert.equal(faceFor({ espresso: 3 }, byId.mia), 'wired', 'cannot sleep');
  assert.equal(faceFor({ coldbrew: 1, matcha: 1 }, byId.dev), 'neutral', 'only the note missed');

  const missesBoth = {
    happy: false, jitters: false,
    lines: [{ kind: 'sharp', met: false }, { kind: 'asleep', met: false }],
  };
  assert.equal(face(missesBoth), 'sleepy', 'not sharp comes before cannot sleep');
  assert.equal(face({ ...missesBoth, jitters: true }), 'wired', 'jitters come first');
});
