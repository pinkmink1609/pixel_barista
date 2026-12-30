import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import { fillCup } from '../src/cup.js';

const fill = (...cup) => fillCup(cup, ingredients);
const colors = ({ layers }) => layers.map(({ color }) => color);

test('an empty cup has nothing to draw', () => {
  assert.deepEqual(fill(), { layers: [], cubes: [] });
});

test('one pour is one layer of five rows on the bottom', () => {
  assert.deepEqual(fill('espresso'), { layers: [{ color: 'espresso', top: 24, bottom: 28 }], cubes: [] });
});

test('a full cup of five pours is five layers in pour order, up to the rim', () => {
  const full = fill('tea', 'milk', 'tea', 'matcha', 'cocoa');
  assert.equal(full.layers.length, rules.cupSize);
  assert.deepEqual(colors(full), ['caramel', 'cream', 'caramel', 'green', 'tan']);
  assert.deepEqual(full.layers.map(({ top, bottom }) => [top, bottom]),
    [[24, 28], [19, 23], [14, 18], [9, 13], [4, 8]]);
});

test('ice alone lies on the bottom, one cube per pour', () => {
  assert.deepEqual(fill('ice'), { layers: [], cubes: [{ x: 9, y: 23 }] });
  for (let count = 1; count <= rules.cupSize; count++) {
    const { layers, cubes } = fill(...Array(count).fill('ice'));
    assert.equal(layers.length, 0);
    assert.equal(cubes.length, count);
    assert.equal(Math.max(...cubes.map(({ y }) => y)) + 6, 29, `${count} cubes touch the bottom`);
  }
});

test('ice floats on the liquid and does not change the layers, wherever it was poured', () => {
  const latte = fill('espresso', 'milk', 'ice', 'ice');
  assert.deepEqual(colors(latte), ['espresso', 'cream']);
  const surface = latte.layers.at(-1).top;
  assert.equal(latte.cubes.length, 2);
  assert.ok(latte.cubes.every(({ y }) => y <= surface && y + 6 > surface), 'both cubes cross the surface');
  assert.deepEqual(fill('ice', 'espresso', 'ice', 'milk'), latte);
});

test('a cup with every kind of ingredient stops at the rim', () => {
  const { layers, cubes } = fill(...ingredients.map(({ id }) => id));
  assert.deepEqual(layers.map(({ color }) => color), ['espresso', 'wood-dk', 'caramel', 'green', 'wood']);
  assert.equal(layers.at(-1).top, 4);
  assert.deepEqual(cubes, [{ x: 9, y: 4 }]);
});
