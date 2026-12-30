import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import { ask, startShift, summary } from '../src/game.js';
import { copyText, shareText } from '../src/share.js';
import { serveWell } from './play.js';

const totals = {
  night: 1, happy: 3, customers: 6, tips: 105, rank: 'Trainee',
  squares: ['green', 'green', 'red', 'yellow', 'green', 'yellow'],
  hints: 0, wallet: 105,
};

test('share text, character for character', () => {
  assert.equal(
    shareText(totals, 'https://example.com/barista/'),
    'Pixel Barista: Night Shift\nNight 1 · 3/6 happy · $105 tips\n🟩🟩🟥🟨🟩🟨\nhttps://example.com/barista/',
  );
});

test('share text with hints bought, as in docs/02, section 7', () => {
  const squares = ['green', 'green', 'green', 'yellow', 'green', 'green'];
  assert.equal(
    shareText({ ...totals, night: 2, happy: 5, tips: 210, squares, hints: 2 }, '(link)'),
    'Pixel Barista: Night Shift\nNight 2 · 5/6 happy · $210 tips\n🟩🟩🟩🟨🟩🟩 💡2\n(link)',
  );
});

test('copy reports whether the text reached the clipboard', async () => {
  let copied = null;
  const works = { writeText: async (text) => { copied = text; } };
  const refuses = { writeText: async () => { throw new Error('denied'); } };
  assert.equal(await copyText('hello', works), true);
  assert.equal(copied, 'hello');
  assert.equal(await copyText('hello', refuses), false);
  assert.equal(await copyText('hello', undefined), false, 'no clipboard in this browser');
});

test('an Ask alone adds no light bulb', () => {
  const shift = startShift({ rules, ingredients, customers, nights }, 2);
  ask(shift);
  serveWell(shift);
  assert.ok(!shareText(summary(shift), '(link)').includes('💡'));
});
