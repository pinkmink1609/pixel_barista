import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import { canServe, curve, face, judge, roundHalfUp, tip } from '../src/model.js';

const data = { rules, ingredients };
const byId = Object.fromEntries(customers.map((customer) => [customer.id, customer]));

// cup({ espresso: 2, milk: 1 }) -> ['espresso', 'espresso', 'milk']
const cup = (counts) => Object.entries(counts).flatMap(([id, n]) => Array(n).fill(id));

const judgeReal = (counts, customer) => judge(cup(counts), customer, customer.body, data);
const lineOf = (verdict, kind) => verdict.lines.find((line) => line.kind === kind);

// docs/02, section 8. `at` is hours after serving -> mg.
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
    results: Object.fromEntries(customers.map(({ id }) => [id, { jitters: true, happy: false }])),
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
];

for (const row of WORKED_EXAMPLES) {
  test(`worked example: ${JSON.stringify(row.cup)} on ${row.body}`, () => {
    const amounts = curve(cup(row.cup), row.body, data);
    assert.equal(Math.max(...amounts), row.peak, 'peak');
    for (const [hours, mg] of Object.entries(row.at)) {
      assert.equal(amounts[Number(hours) * 4], mg, `${hours} h`);
    }
    for (const [id, expected] of Object.entries(row.results)) {
      const verdict = judge(cup(row.cup), byId[id], row.body, data);
      for (const [key, value] of Object.entries(expected)) {
        const actual = lineOf(verdict, key)?.met ?? verdict[key];
        assert.equal(actual, value, `${id}: ${key}`);
      }
    }
  });
}

// docs/02, section 9, judged on the real body type.
const SIMPLE_WINS = {
  rosa: { tea: 1 },
  mia: { espresso: 2 },
  tom: { espresso: 3 },
  dev: { coldbrew: 1, matcha: 1, ice: 1 },
  sam: { matcha: 3 },
  nora: { espresso: 1, tea: 1 },
};

for (const [id, counts] of Object.entries(SIMPLE_WINS)) {
  test(`simple cup that wins: ${id}`, () => {
    assert.equal(judgeReal(counts, byId[id]).happy, true);
  });
}

test('tempting cup that loses: rosa, 44 mg at bedtime', () => {
  const verdict = judgeReal({ espresso: 1 }, byId.rosa);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 44 });
});

test('tempting cup that loses: mia, 50 mg at 6 AM', () => {
  const verdict = judgeReal({ espresso: 3 }, byId.mia);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 50 });
});

test('tempting cup that loses: tom, 41 mg at 9:30 AM', () => {
  const verdict = judgeReal({ coldbrew: 2 }, byId.tom);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 41 });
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
  assert.deepEqual(lineOf(verdict, 'sharp'), { kind: 'sharp', met: false, mg: 48 });
});

test('tempting cup that loses: nora, fine on average, 58 mg at 2 PM for her', () => {
  assert.equal(judge(cup({ espresso: 3 }), byId.nora, 'average', data).happy, true);
  const verdict = judgeReal({ espresso: 3 }, byId.nora);
  assert.equal(verdict.happy, false);
  assert.deepEqual(lineOf(verdict, 'asleep'), { kind: 'asleep', met: false, mg: 58 });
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
    { kind: 'sharp', met: true, mg: 63 },
    { kind: 'asleep', met: true, mg: 32 },
    { kind: 'note', met: true, mg: null },
  ]);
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

test('an empty cup and an ice-only cup cannot be served', () => {
  assert.equal(canServe([], data), false);
  assert.equal(canServe(cup({ ice: 1 }), data), false);
  assert.equal(canServe(cup({ ice: 5 }), data), false);
  assert.equal(canServe(cup({ ice: 1, milk: 1 }), data), true);
  assert.equal(canServe(cup({ decaf: 1 }), data), true);
});

test('tips: a perfect shift is $180', () => {
  const tips = customers.map((customer) =>
    tip(judgeReal(SIMPLE_WINS[customer.id], customer), customer, 0, data));
  assert.deepEqual(tips, [20, 30, 30, 30, 30, 40]);
  assert.equal(tips.reduce((a, b) => a + b), 180);
});

test('tips: some lines met pays per line, with no bonus', () => {
  assert.equal(tip(judgeReal({ espresso: 3 }, byId.mia), byId.mia, 0, data), 10);
});

test('tips: dumps cost $5 each and stop at $0', () => {
  const win = judgeReal({ espresso: 2 }, byId.mia);
  assert.equal(tip(win, byId.mia, 1, data), 25);
  assert.equal(tip(win, byId.mia, 6, data), 0);
  assert.equal(tip(win, byId.mia, 7, data), 0);
});

test("tips: Rosa's dumps are free", () => {
  assert.equal(tip(judgeReal({ tea: 1 }, byId.rosa), byId.rosa, 9, data), 20);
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
