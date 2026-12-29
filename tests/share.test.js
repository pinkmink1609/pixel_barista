import { test } from 'node:test';
import assert from 'node:assert/strict';

import { copyText, shareText } from '../src/share.js';

test('share text, character for character', () => {
  const totals = {
    happy: 3, customers: 6, tips: 105, rank: 'Trainee',
    squares: ['green', 'green', 'red', 'yellow', 'green', 'yellow'],
  };
  assert.equal(
    shareText(totals, 'https://example.com/barista/'),
    'Pixel Barista: Night Shift\n3/6 happy · $105 tips\n🟩🟩🟥🟨🟩🟨\nhttps://example.com/barista/',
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
