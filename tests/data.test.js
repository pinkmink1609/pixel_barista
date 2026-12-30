import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import { strings } from '../src/strings.js';

// judge() cuts the curve by tick index, and slice() silently rounds 48.4 down to 48.
// Past the last tick it finds nothing to check, and the line counts as met.
test('every customer time falls on a tick of the curve', () => {
  const lastTick = (rules.hours * 60) / rules.tickMinutes;
  for (const { id, sharp, asleepBy } of customers) {
    const times = { 'sharp.from': sharp?.from, 'sharp.to': sharp?.to, asleepBy };
    for (const [field, hours] of Object.entries(times)) {
      if (hours == null) continue;
      const tick = (hours * 60) / rules.tickMinutes;
      assert.ok(
        Number.isInteger(tick) && tick >= 0 && tick <= lastTick,
        `${id}: ${field} is ${hours} h, not on a ${rules.tickMinutes}-minute tick`,
      );
    }
  }
});

// A speed missing from the rules would turn the whole curve into NaN without an error.
test('every ingredient speed has a number in the rules, with and without milk', () => {
  for (const { id, speed } of ingredients) {
    if (speed === null) continue;
    assert.equal(typeof rules.ka[speed], 'number', `${id}: ${speed}`);
    assert.equal(typeof rules.ka[rules.withMilk[speed]], 'number', `${id}: ${speed} with milk`);
  }
});

// A colour name that is not in the palette would draw the layer in whatever colour came before it.
test('every ingredient that pours has a liquid colour from the palette', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const palette = [...css.matchAll(/^\s*--([\w-]+): #[0-9a-f]{6};/gm)].map(([, name]) => name);
  assert.equal(palette.length, 16);
  for (const { id, mg, tags, liquid } of ingredients) {
    if (mg > 0 || tags.includes('milk')) assert.ok(palette.includes(liquid), `${id}: ${liquid}`);
  }
});

test('every customer has a sprite for each face, and every ingredient has one', () => {
  const paths = [
    ...customers.flatMap(({ id }) => Object.keys(strings.faces).map((face) => `customers/${id}-${face}`)),
    ...ingredients.map(({ id }) => `ingredients/${id}`),
  ];
  assert.equal(paths.length, 6 * 4 + 8);
  for (const path of paths) {
    assert.ok(existsSync(new URL(`../assets/sprites/${path}.png`, import.meta.url)), path);
  }
});
