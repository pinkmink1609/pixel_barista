import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import furniture from '../data/furniture.json' with { type: 'json' };
import { lastTime, nextCustomer, startShift, summary, takeHint } from '../src/game.js';
import {
  buy, canBuy, finishNight, happyTotal, hasFinishedANight, isOpen, loadProgress, newProgress,
  saveProgress,
} from '../src/progress.js';
import { playNight, serveBadly, serveWell } from './play.js';

const data = { rules, ingredients, customers, nights };
const piece = (id) => furniture.find((item) => item.id === id);
const openNights = (progress) => [1, 2, 3].filter((id) => isOpen(progress, id));

// A write to a frozen object throws, so every test also checks that nothing is changed in place.
function frozen(value) {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(frozen);
  return value;
}

const finish = (progress, nightId, isHappy) =>
  frozen(finishNight(progress, playNight(data, nightId, progress, isHappy)));
const firstHappy = (count) => (customer, index) => index < count;

function fakeStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
  };
}

const blocked = () => { throw new Error('SecurityError'); };
const BROKEN_STORAGES = {
  'missing': null,
  'throwing on every call': { getItem: blocked, setItem: blocked },
};

test('a new player has an empty wallet and only night 1', () => {
  const progress = frozen(newProgress());
  assert.equal(progress.wallet, 0);
  assert.equal(progress.howToSeen, false);
  assert.deepEqual(progress.furniture, []);
  assert.deepEqual(openNights(progress), [1]);
});

test('finishing a night keeps the tips, the best result and who was happy, and opens the next', () => {
  const progress = finish(frozen(newProgress()), 1, firstHappy(5));
  assert.deepEqual(progress, {
    howToSeen: false,
    tipsSeen: ['hint', 'iced', 'body'],
    wallet: 140,
    furniture: [],
    nights: { 1: { happy: 5, tips: 140, squares: ['green', 'green', 'green', 'green', 'green', 'red'] } },
    memory: { rosa: true, mia: true, tom: true, dev: true, sam: true, nora: false },
  });
  assert.deepEqual(openNights(progress), [1, 2]);
});

test('there is something to continue once a night is finished, however it went', () => {
  const seenHowTo = frozen({ ...newProgress(), howToSeen: true });
  assert.equal(hasFinishedANight(seenHowTo), false);
  assert.equal(hasFinishedANight(finish(seenHowTo, 1, firstHappy(0))), true);
});

test('the happy total adds up the best result of each night', () => {
  let progress = frozen(newProgress());
  assert.equal(happyTotal(progress), 0);
  progress = finish(progress, 1, firstHappy(5));
  progress = finish(progress, 1, firstHappy(2));
  progress = finish(progress, 2, firstHappy(4));
  assert.equal(happyTotal(progress), 9);
});

test('the next night opens whatever the score', () => {
  const badNight1 = finish(frozen(newProgress()), 1, firstHappy(0));
  assert.equal(badNight1.wallet, 0);
  assert.deepEqual(openNights(badNight1), [1, 2]);
  assert.deepEqual(openNights(finish(badNight1, 2, firstHappy(0))), [1, 2, 3]);
});

test('three perfect nights pay $650, and all the furniture leaves $230', () => {
  let progress = frozen(newProgress());
  const wallets = [1, 2, 3].map((nightId) => {
    progress = finish(progress, nightId);
    return progress.wallet;
  });
  assert.deepEqual(wallets, [180, 430, 650]);
  for (const item of furniture) progress = frozen(buy(progress, item));
  assert.equal(progress.wallet, 230);
  assert.deepEqual(progress.furniture, ['lamp', 'plant', 'jar', 'clock']);
});

test('a worse replay keeps the best result but still pays its tips', () => {
  const good = finish(frozen(newProgress()), 1);
  const replayed = finish(good, 1, firstHappy(1));
  assert.deepEqual(replayed.nights[1], good.nights[1]);
  assert.equal(replayed.wallet, 180 + 20);
});

test('a better replay is more happy customers, or as many and more tips', () => {
  const bestAfter = (first, second) => {
    const before = finish(frozen(newProgress()), 1, first);
    return finish(before, 1, second).nights[1];
  };
  const onlyMia = ({ id }) => id === 'mia'; // $30
  const onlyRosa = ({ id }) => id === 'rosa'; // $20
  assert.equal(bestAfter(firstHappy(2), firstHappy(3)).happy, 3);
  assert.equal(bestAfter(onlyRosa, onlyMia).tips, 30);
  assert.equal(bestAfter(onlyMia, onlyRosa).tips, 30);
});

test('more happy customers win over more tips', () => {
  const before = frozen({ ...newProgress(), nights: { 1: { happy: 1, tips: 100, squares: [] } } });
  const best = finish(before, 1, firstHappy(2)).nights[1];
  assert.deepEqual([best.happy, best.tips], [2, 50]);

  const threeHappy = frozen({ ...newProgress(), nights: { 1: { happy: 3, tips: 10, squares: [] } } });
  assert.deepEqual(finish(threeHappy, 1, firstHappy(2)).nights[1], threeHappy.nights[1]);
});

test('the last serve is what a regular remembers, whichever night it was', () => {
  const isHappyExcept = (id) => (customer) => customer.id !== id;
  const samAtNight2 = (progress) => {
    const shift = startShift(data, 2, progress);
    while (shift.customers[shift.index].id !== 'sam') {
      serveBadly(shift);
      nextCustomer(shift);
    }
    return lastTime(shift);
  };
  let progress = finish(frozen(newProgress()), 1, isHappyExcept('sam'));
  assert.equal(samAtNight2(progress), 'unhappy');
  progress = finish(progress, 2);
  assert.equal(samAtNight2(progress), 'happy');
  progress = finish(progress, 1, isHappyExcept('sam'));
  assert.equal(samAtNight2(progress), 'unhappy');
});

test('who does not come tonight keeps their memory', () => {
  const afterTwo = finish(finish(frozen(newProgress()), 1), 2);
  const afterThree = finish(afterTwo, 3, firstHappy(0));
  assert.deepEqual(afterThree.memory, {
    rosa: true, mia: true, tom: false, dev: false, sam: false, nora: false, leo: false, ivy: false,
  });
});

test('a night left half-way changes nothing, and cannot be finished', () => {
  const progress = finish(frozen(newProgress()), 1);
  const before = structuredClone(progress);
  const shift = startShift(data, 2, progress);
  takeHint(shift);
  serveWell(shift);
  nextCustomer(shift);
  serveBadly(shift);
  assert.notEqual(summary(shift).wallet, before.wallet);
  assert.equal(finishNight(progress, shift), null);
  assert.deepEqual(progress, before);
});

test('help is paid from the wallet the night started with', () => {
  const progress = frozen({ ...newProgress(), wallet: 50 });
  const shift = startShift(data, 1, progress);
  takeHint(shift);
  while (shift.phase !== 'over') {
    serveWell(shift);
    nextCustomer(shift);
  }
  assert.equal(finishNight(progress, shift).wallet, 50 - 20 + 180);
});

test('furniture: the price leaves the wallet, down to exactly $0', () => {
  const progress = frozen({ ...newProgress(), wallet: 60 });
  const after = buy(progress, piece('lamp'));
  assert.equal(after.wallet, 0);
  assert.deepEqual(after.furniture, ['lamp']);
});

test('furniture is refused when the wallet is short or the piece is owned', () => {
  const short = frozen({ ...newProgress(), wallet: 59 });
  const owned = frozen({ ...newProgress(), wallet: 500, furniture: ['lamp'] });
  for (const progress of [short, owned]) {
    assert.equal(canBuy(progress, piece('lamp')), false);
    assert.equal(buy(progress, piece('lamp')), null);
  }
  assert.equal(canBuy(owned, piece('plant')), true);
});

test('progress comes back as it was saved', () => {
  const storage = fakeStorage();
  const progress = buy(finish(frozen(newProgress()), 1), piece('plant'));
  saveProgress(progress, storage);
  assert.deepEqual(loadProgress(storage), progress);
});

test('the old "seen How to play" flag is carried over', () => {
  assert.deepEqual(loadProgress(fakeStorage()), newProgress());
  assert.deepEqual(
    loadProgress(fakeStorage({ 'pixel-barista-returning': '1' })),
    { ...newProgress(), howToSeen: true },
  );
});

test('the old flag no longer counts once there is saved progress, so a reset stays a reset', () => {
  const storage = fakeStorage({ 'pixel-barista-returning': '1' });
  saveProgress(newProgress(), storage);
  assert.equal(loadProgress(storage).howToSeen, false);
});

test('progress saved without a newer field gets its starting value', () => {
  const storage = fakeStorage({ 'pixel-barista-progress': '{"wallet":30}' });
  assert.deepEqual(loadProgress(storage), { ...newProgress(), wallet: 30 });
});

test('saved progress that cannot be read starts over', () => {
  assert.deepEqual(loadProgress(fakeStorage({ 'pixel-barista-progress': '{"wallet":' })), newProgress());
});

for (const [name, storage] of Object.entries(BROKEN_STORAGES)) {
  test(`the game plays on with storage ${name}`, () => {
    let progress = frozen(loadProgress(storage));
    assert.deepEqual(progress, newProgress());
    progress = finish(progress, 1);
    assert.doesNotThrow(() => saveProgress(progress, storage));
    assert.equal(progress.wallet, 180);
    assert.deepEqual(openNights(progress), [1, 2]);
  });
}
