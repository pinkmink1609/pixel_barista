import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import people from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import furniture from '../data/furniture.json' with { type: 'json' };
import { customersOn } from '../src/game.js';
import { hint } from '../src/model.js';
import { strings } from '../src/strings.js';

const idsOf = (list) => list.map(({ id }) => id);

test('three nights of six people, and everyone on a night is a person', () => {
  assert.deepEqual(idsOf(nights), [1, 2, 3]);
  for (const night of nights) {
    const who = night.customers.map((visit) => visit.who);
    assert.equal(new Set(who).size, 6, `night ${night.id}`);
    for (const id of who) assert.ok(idsOf(people).includes(id), `night ${night.id}: ${id}`);
  }
});

test('customers come one per hour, from 7 PM to midnight', () => {
  for (const night of nights) {
    assert.deepEqual(night.customers.map((visit) => visit.arrivesHour), [19, 20, 21, 22, 23, 24]);
  }
});

test('what is out of stock is an ingredient', () => {
  for (const id of nights.flatMap((night) => night.outOfStock)) assert.ok(idsOf(ingredients).includes(id), id);
});

test('every order can be won with what is in stock that night', () => {
  for (const night of nights) {
    const stock = idsOf(ingredients).filter((id) => !night.outOfStock.includes(id));
    for (const customer of customersOn(night, people)) {
      const said = hint([], customer, customer.body, stock, { rules, ingredients });
      assert.equal(said.action, 'add', `night ${night.id}: ${customer.id}`);
    }
  }
});

// judge() cuts the curve by tick index, and slice() silently rounds 48.4 down to 48.
// Past the last tick it finds nothing to check, and the line counts as met.
test('every customer time falls on a tick of the curve', () => {
  const lastTick = (rules.hours * 60) / rules.tickMinutes;
  for (const { id, sharp, asleepBy } of nights.flatMap((night) => customersOn(night, people))) {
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

test('every person has a sprite for each face, and every ingredient and piece of furniture has one', () => {
  const paths = [
    ...people.flatMap(({ id }) => Object.keys(strings.faces).map((face) => `customers/${id}-${face}`)),
    ...ingredients.map(({ id }) => `ingredients/${id}`),
    ...furniture.map(({ id }) => `props/${id}`),
  ];
  assert.equal(paths.length, 8 * 4 + 8 + 4);
  for (const path of paths) {
    assert.ok(existsSync(new URL(`../assets/sprites/${path}.png`, import.meta.url)), path);
  }
});

test('who is not average says so in a clue on their first night, with the word on the switch', () => {
  const met = new Set();
  for (const night of nights) {
    for (const { id, body, clue } of customersOn(night, people)) {
      if (body === 'average' || met.has(id)) assert.equal(clue, undefined, `night ${night.id}: ${id}`);
      else assert.match(clue, new RegExp(`\\b${body}\\b`), `night ${night.id}: ${id}`);
      met.add(id);
    }
  }
});
