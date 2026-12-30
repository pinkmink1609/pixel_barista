import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import ingredients from '../data/ingredients.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import nights from '../data/nights.json' with { type: 'json' };
import {
  ask, canAsk, canDump, canHint, canPour, canServe, canSwitchBody, clueLine, cupNote, currentCustomer, dump,
  forecast, helpAnswer, inStock, isHintShown, lastTime, lastTimeLine, nextCustomer, pour, serve,
  startShift, summary, switchBody, takeHint,
} from '../src/game.js';
import { serveBadly, serveWell } from './play.js';

const data = { rules, ingredients, customers, nights };
const regulars = nights[0].customers.map(({ who }) => who);

// The simple cups that win, from docs/02, section 9.
const WINNING_CUPS = {
  rosa: ['tea'],
  mia: ['espresso', 'espresso'],
  tom: ['espresso', 'espresso', 'espresso'],
  dev: ['coldbrew', 'matcha', 'ice'],
  sam: ['matcha', 'matcha', 'matcha'],
  nora: ['espresso', 'tea'],
};
const JITTERS_CUP = Array(4).fill('espresso');

const pourAll = (shift, cup) => cup.forEach((id) => pour(shift, id));

function serveCup(shift, cup) {
  pourAll(shift, cup);
  assert.equal(serve(shift), true);
  return shift.results.at(-1);
}

// Wins every customer before `id`, so the test starts on their turn.
function shiftAt(id) {
  const shift = startShift(data, 1);
  while (currentCustomer(shift).id !== id) {
    serveCup(shift, WINNING_CUPS[currentCustomer(shift).id]);
    nextCustomer(shift);
  }
  return shift;
}

function playShift(cupFor) {
  const shift = startShift(data, 1);
  while (shift.phase !== 'over') {
    serveCup(shift, cupFor(currentCustomer(shift), shift.index));
    nextCustomer(shift);
  }
  return shift;
}

test('a shift starts at customer 1 with an empty cup', () => {
  const shift = startShift(data, 1);
  assert.equal(currentCustomer(shift).id, 'rosa');
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.body, 'average');
  assert.equal(summary(shift).tips, 0);
});

test('each night has its own customers, in its own order', () => {
  const names = (nightId) => startShift(data, nightId).customers.map(({ name }) => name);
  assert.deepEqual(names(1), ['Rosa', 'Mia', 'Tom', 'Dev', 'Sam', 'Nora']);
  assert.deepEqual(names(2), ['Tom', 'Dev', 'Rosa', 'Mia', 'Sam', 'Nora']);
  assert.deepEqual(names(3), ['Tom', 'Leo', 'Dev', 'Sam', 'Nora', 'Ivy']);
});

test('a sixth pour is ignored', () => {
  const shift = startShift(data, 1);
  for (let i = 0; i < 5; i++) assert.equal(pour(shift, 'cocoa'), true);
  assert.equal(canPour(shift), false);
  assert.equal(pour(shift, 'espresso'), false);
  assert.deepEqual(shift.cup, Array(5).fill('cocoa'));
});

test('an ingredient that is not in the data is not poured', () => {
  const shift = startShift(data, 1);
  pour(shift, 'tea');
  assert.equal(pour(shift, 'sugar'), false);
  assert.equal(pour(shift, undefined), false);
  assert.deepEqual(shift.cup, ['tea']);
});

test('dump empties the cup and counts, but does nothing on an empty cup', () => {
  const shift = startShift(data, 1);
  assert.equal(canDump(shift), false);
  assert.equal(dump(shift), false);
  assert.equal(shift.dumps, 0);
  pour(shift, 'tea');
  assert.equal(dump(shift), true);
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.dumps, 1);
});

test("dumps are counted per customer, and Rosa's are free", () => {
  const shift = startShift(data, 1);
  const tips = [3, 2, 0].map((dumps) => {
    for (let i = 0; i < dumps; i++) {
      pour(shift, 'cocoa');
      dump(shift);
    }
    const result = serveCup(shift, WINNING_CUPS[currentCustomer(shift).id]);
    assert.equal(result.dumps, dumps);
    nextCustomer(shift);
    return result.tip;
  });
  assert.deepEqual(tips, [20, 20, 30]);
});

test('serve is ignored for an empty cup and for a cup of only ice', () => {
  const shift = startShift(data, 1);
  assert.equal(canServe(shift), false);
  assert.equal(serve(shift), false);
  pour(shift, 'ice');
  assert.equal(canServe(shift), false);
  assert.equal(serve(shift), false);
  assert.equal(shift.results.length, 0);
  pour(shift, 'tea');
  assert.equal(canServe(shift), true);
});

test('the cup note: ice alone, milk, or nothing', () => {
  const noteFor = (...cup) => {
    const shift = startShift(data, 1);
    pourAll(shift, cup);
    return cupNote(shift);
  };
  assert.equal(noteFor(), null);
  assert.equal(noteFor('tea'), null);
  assert.equal(noteFor('ice', 'ice'), 'iceOnly');
  assert.equal(noteFor('ice', 'tea'), null);
  assert.equal(noteFor('ice', 'milk'), 'milk');
});

test('the result keeps what the dumps cost', () => {
  const shift = shiftAt('mia');
  pour(shift, 'tea');
  dump(shift);
  const result = serveCup(shift, WINNING_CUPS.mia);
  assert.deepEqual([result.dumps, result.dumpCost, result.tip], [1, 5, 25]);
});

test('the body type switch works only from customer 5 on', () => {
  for (const id of regulars.slice(0, 4)) {
    const shift = shiftAt(id);
    assert.equal(canSwitchBody(shift), false, id);
    assert.equal(switchBody(shift, 'fast'), false, id);
    assert.equal(shift.body, 'average', id);
  }
  for (const id of regulars.slice(4)) {
    const shift = shiftAt(id);
    assert.equal(canSwitchBody(shift), true, id);
    assert.equal(switchBody(shift, 'average'), false, `${id}: already on average`);
    assert.equal(switchBody(shift, 'slow'), true, id);
    assert.equal(shift.body, 'slow', id);
  }
});

test('the switch is back on average for the next customer', () => {
  const shift = shiftAt('sam');
  switchBody(shift, 'fast');
  serveCup(shift, WINNING_CUPS.sam);
  nextCustomer(shift);
  assert.equal(currentCustomer(shift).id, 'nora');
  assert.equal(shift.body, 'average');
});

test('a dump keeps the body type the player picked', () => {
  const shift = shiftAt('sam');
  switchBody(shift, 'fast');
  pour(shift, 'matcha');
  dump(shift);
  assert.equal(shift.body, 'fast');
});

test('the forecast uses the picked body type, the result uses the real one', () => {
  const shift = shiftAt('sam');
  pourAll(shift, ['matcha', 'matcha']);
  assert.equal(forecast(shift).happy, true);
  switchBody(shift, 'fast');
  assert.equal(forecast(shift).happy, false);
  switchBody(shift, 'average');
  serve(shift);

  const result = shift.results.at(-1);
  assert.equal(result.pickedBody, 'average');
  assert.equal(result.forecast.happy, true);
  assert.equal(result.verdict.happy, false);
  assert.equal(result.face, 'sleepy');
  assert.equal(result.tip, 10);
});

test('serving locks in the result: no move works until the next customer', () => {
  const shift = shiftAt('sam');
  serveCup(shift, ['matcha', 'matcha']);
  const before = structuredClone(shift);
  assert.equal(pour(shift, 'matcha'), false);
  assert.equal(dump(shift), false);
  assert.equal(switchBody(shift, 'fast'), false);
  assert.equal(serve(shift), false);
  assert.deepEqual(shift, before);
});

test('next does nothing before serving, then clears the turn', () => {
  const shift = startShift(data, 1);
  assert.equal(nextCustomer(shift), false);
  assert.equal(shift.index, 0);
  pour(shift, 'cocoa');
  dump(shift);
  serveCup(shift, ['tea']);
  assert.equal(nextCustomer(shift), true);
  assert.equal(currentCustomer(shift).id, 'mia');
  assert.deepEqual(shift.cup, []);
  assert.equal(shift.dumps, 0);
  assert.deepEqual(shift.results[0].cup, ['tea'], 'the served cup is kept');
});

test('a perfect shift is $180, and the shift ends after customer 6', () => {
  const shift = playShift((customer) => WINNING_CUPS[customer.id]);
  assert.deepEqual(shift.results.map((result) => result.tip), [20, 30, 30, 30, 30, 40]);
  assert.deepEqual(summary(shift), {
    night: 1,
    happy: 6,
    customers: 6,
    tips: 180,
    rank: 'Night Shift Legend',
    squares: Array(6).fill('green'),
    hints: 0,
    wallet: 180,
  });
  assert.equal(nextCustomer(shift), false);
  assert.equal(pour(shift, 'tea'), false);
  assert.equal(serve(shift), false);
});

test('squares: green happy, yellow some lines met, red none met or jitters', () => {
  const squareFor = (id, cup) => serveCup(shiftAt(id), cup).square;
  assert.equal(squareFor('mia', WINNING_CUPS.mia), 'green');
  assert.equal(squareFor('mia', ['espresso', 'espresso', 'espresso']), 'yellow');
  assert.equal(squareFor('rosa', ['espresso']), 'red', 'her only line is missed');
  assert.equal(squareFor('dev', ['espresso', 'espresso', 'espresso', 'ice']), 'red', 'jitters, every line met');
});

const RANKS = [
  'Decaf Disaster', 'Decaf Disaster', 'Trainee', 'Trainee',
  'Solid Barista', 'Solid Barista', 'Night Shift Legend',
];

RANKS.forEach((rank, happy) => {
  test(`rank with ${happy} happy: ${rank}`, () => {
    const shift = playShift((customer, index) =>
      (index < happy ? WINNING_CUPS[customer.id] : JITTERS_CUP));
    assert.equal(summary(shift).happy, happy);
    assert.equal(summary(shift).rank, rank);
  });
});

// ---------- brief 4: wallet, help, stock, memory ----------

// The turn of `id` on a night, after serving everyone before them well.
function nightAt(nightId, id, start) {
  const shift = startShift(data, nightId, start);
  while (currentCustomer(shift).id !== id) {
    serveWell(shift);
    nextCustomer(shift);
  }
  return shift;
}

test('the wallet goes up by the tip at each serve', () => {
  const shift = startShift(data, 1, { wallet: 15 });
  serveCup(shift, ['tea']);
  assert.equal(shift.wallet, 15 + 20);
  nextCustomer(shift);
  serveCup(shift, ['espresso', 'espresso', 'espresso']);
  assert.equal(shift.wallet, 35 + 10, 'one line met');
  nextCustomer(shift);
  serveCup(shift, JITTERS_CUP);
  assert.equal(shift.wallet, 45, 'jitters pay nothing');
  assert.equal(summary(shift).tips, 30, 'the tips are only what tonight paid');
});

test('a hint costs $20 and names an ingredient, dump or serve', () => {
  const shift = nightAt(1, 'mia', { wallet: 40 });
  assert.equal(shift.wallet, 60);
  const says = [[], ['espresso', 'espresso'], ['espresso']].map((poured) => {
    pourAll(shift, poured);
    assert.equal(takeHint(shift), true);
    return [helpAnswer(shift), shift.wallet];
  });
  assert.deepEqual(says, [
    [{ kind: 'hint', said: 'espresso' }, 40],
    [{ kind: 'hint', said: 'serve' }, 20],
    [{ kind: 'hint', said: 'dump' }, 0],
  ]);
  assert.equal(summary(shift).hints, 3);
});

test('a hint is refused when the wallet is short, and nothing changes', () => {
  const shift = startShift(data, 1, { wallet: 19 });
  const before = structuredClone(shift);
  assert.equal(canHint(shift), false);
  assert.equal(takeHint(shift), false);
  assert.deepEqual(shift, before);
});

test('a hint follows the real body type, not the picked one', () => {
  const shift = nightAt(1, 'sam', { wallet: 100 });
  pourAll(shift, ['matcha', 'matcha']);
  assert.equal(forecast(shift).happy, true, 'fine on the average forecast');
  takeHint(shift);
  assert.equal(helpAnswer(shift).said, 'tea');
  assert.equal(shift.body, 'average', 'the switch stays where the player put it');
});

test('a pour or a dump clears the hint and gives no money back', () => {
  const shift = nightAt(1, 'mia', { wallet: 100 });
  takeHint(shift);
  pour(shift, 'cocoa');
  assert.equal(helpAnswer(shift), null);
  takeHint(shift);
  dump(shift);
  assert.equal(helpAnswer(shift), null);
  assert.equal(shift.wallet, 120 - 2 * 20);
});

test('a refused pour or dump leaves the hint', () => {
  const shift = startShift(data, 3, { wallet: 100 });
  takeHint(shift);
  assert.equal(pour(shift, 'coldbrew'), false);
  assert.equal(dump(shift), false);
  assert.equal(helpAnswer(shift).kind, 'hint');
});

test('the answer to Ask stays for the whole customer, behind a newer hint', () => {
  const shift = nightAt(1, 'nora', { wallet: 0 });
  const slow = { kind: 'ask', said: 'slow' };
  takeHint(shift);
  ask(shift);
  assert.deepEqual(helpAnswer(shift), slow, 'the newest answer takes the line');
  takeHint(shift);
  assert.equal(helpAnswer(shift).kind, 'hint');
  pour(shift, 'cocoa');
  assert.deepEqual(helpAnswer(shift), slow);
  dump(shift);
  assert.deepEqual(helpAnswer(shift), slow);
  switchBody(shift, 'fast');
  assert.deepEqual(helpAnswer(shift), slow, 'the switch does not change what was said');
});

test('the next customer starts with no answer, and Ask works again', () => {
  const shift = nightAt(1, 'sam', { wallet: 0 });
  ask(shift);
  takeHint(shift);
  serveWell(shift);
  nextCustomer(shift);
  assert.equal(helpAnswer(shift), null);
  assert.equal(shift.body, 'average');
  assert.equal(canAsk(shift), true);
  assert.equal(summary(shift).hints, 1, 'the hint count is for the whole night');
});

test('Ask is free, sets the real body type, and works once per customer', () => {
  const shift = nightAt(1, 'sam', { wallet: 0 });
  const { wallet } = shift;
  switchBody(shift, 'slow');
  assert.equal(ask(shift), true);
  assert.equal(shift.body, 'fast');
  assert.deepEqual(helpAnswer(shift), { kind: 'ask', said: 'fast' });
  assert.equal(canAsk(shift), false);
  assert.equal(ask(shift), false);
  assert.equal(shift.wallet, wallet);
  assert.equal(summary(shift).hints, 0, 'Ask is not a hint');
  assert.equal(switchBody(shift, 'average'), true, 'the player can still move the switch');
});

test('Ask is refused while the switch is hidden', () => {
  for (const id of regulars.slice(0, 4)) {
    const shift = nightAt(1, id, { wallet: 100 });
    assert.equal(canAsk(shift), false, id);
    assert.equal(ask(shift), false, id);
  }
});

test('Ask works for everyone on nights 2 and 3, with an empty wallet and after any greeting', () => {
  for (const nightId of [2, 3]) {
    for (const wasHappy of [true, false, undefined]) {
      const memory = Object.fromEntries(customers.map(({ id }) => [id, wasHappy]));
      const shift = startShift(data, nightId, { wallet: 0, memory });
      while (shift.phase !== 'over') {
        const { id, body } = currentCustomer(shift);
        assert.equal(ask(shift), true, `night ${nightId}: ${id}, happy: ${wasHappy}`);
        assert.equal(shift.body, body);
        assert.equal(shift.wallet, 0);
        serveBadly(shift);
        nextCustomer(shift);
      }
      assert.equal(summary(shift).hints, 0);
    }
  }
});

test('Hint and Ask are refused after serving and after the night', () => {
  const shift = startShift(data, 2, { wallet: 100 });
  const refused = () => {
    const before = structuredClone(shift);
    assert.equal(takeHint(shift), false);
    assert.equal(ask(shift), false);
    assert.deepEqual(shift, before);
  };
  while (shift.phase !== 'over') {
    serveBadly(shift);
    refused();
    nextCustomer(shift);
  }
  refused();
});

test('what is out tonight is not in stock and is not poured', () => {
  const night2 = startShift(data, 2);
  assert.deepEqual(inStock(night2), ingredients.map(({ id }) => id));
  assert.equal(pour(night2, 'coldbrew'), true);

  const night3 = startShift(data, 3);
  assert.deepEqual(inStock(night3), ['espresso', 'tea', 'matcha', 'decaf', 'milk', 'cocoa', 'ice']);
  assert.equal(pour(night3, 'coldbrew'), false);
  assert.deepEqual(night3.cup, []);
});

test('a hint never names what is out tonight', () => {
  const shift = startShift(data, 3, { wallet: 10_000 });
  while (shift.phase !== 'over') {
    do {
      takeHint(shift);
      assert.notEqual(helpAnswer(shift).said, 'coldbrew');
    } while (pour(shift, helpAnswer(shift).said));
    assert.equal(helpAnswer(shift).said, 'serve');
    serve(shift);
    nextCustomer(shift);
  }
  assert.equal(summary(shift).happy, 6);
});

test('on nights 2 and 3 a customer says how last time went', () => {
  const lineOf = (nightId, id, memory) => lastTimeLine(nightAt(nightId, id, { memory }));
  assert.equal(lineOf(2, 'sam', { sam: true }), 'You nailed it before. Remember, I burn fast.');
  assert.equal(lineOf(2, 'sam', { sam: false }), 'Last stream was rough. Do better?');
  assert.equal(lineOf(3, 'leo', { tom: true }), null, 'never served before');
  assert.equal(lineOf(3, 'leo', { leo: true }), 'Worked a treat. I told you, I burn fast.');
});

test('on night 1 nobody brings up last time', () => {
  for (const wasHappy of [true, false]) {
    const shift = nightAt(1, 'sam', { memory: { sam: wasHappy } });
    assert.equal(lastTime(shift), null);
    assert.equal(lastTimeLine(shift), null);
    assert.equal(canAsk(shift), true);
  }
});

test('serving someone tonight does not change what the shift started with', () => {
  const memory = Object.freeze({ tom: false });
  const shift = startShift(data, 2, { memory });
  serveWell(shift);
  assert.equal(lastTime(shift), 'unhappy');
});

// What each customer of a night has: [Hint button, first-time tips].
function newThings(nightId, start) {
  const shift = startShift(data, nightId, start);
  const seen = [];
  while (shift.phase !== 'over') {
    seen.push([isHintShown(shift), shift.firstTips]);
    serveBadly(shift);
    nextCustomer(shift);
  }
  return { seen, tipsSeen: shift.tipsSeen };
}

test('first night: no Hint for Rosa, and one tip each at customers 2, 4 and 5', () => {
  const { seen, tipsSeen } = newThings(1);
  assert.deepEqual(seen, [
    [false, []], [true, ['hint']], [true, []], [true, ['iced']], [true, ['body']], [true, []],
  ]);
  assert.deepEqual(tipsSeen, ['hint', 'iced', 'body']);
});

test('once night 1 is finished, Hint is always there and no tip comes back', () => {
  const start = { nights: { 1: {} }, tipsSeen: ['hint', 'iced', 'body'] };
  for (const nightId of [1, 2, 3]) {
    assert.deepEqual(newThings(nightId, start).seen, Array(6).fill([true, []]), `night ${nightId}`);
  }
});

test('a first-time tip stays while its customer is served, whatever is poured', () => {
  const shift = nightAt(1, 'mia');
  pour(shift, 'cocoa');
  dump(shift);
  assert.deepEqual(shift.firstTips, ['hint']);
});

test('the ICED tip waits for an ICED order, not just any note', () => {
  assert.deepEqual(startShift(data, 2).firstTips, ['hint', 'body'], 'Tom wants it HOT');
  assert.ok(nightAt(2, 'dev').firstTips.includes('iced'));
});

test('a clue is shown when never served and when not happy last time, but not after a happy greeting', () => {
  const clueOf = (nightId, id, memory) => clueLine(nightAt(nightId, id, { memory }));
  const leo = "I burn caffeine fast. Coffee's gone from me in an hour.";
  assert.equal(clueOf(3, 'leo', {}), leo);
  assert.equal(clueOf(3, 'leo', { leo: false }), leo);
  assert.equal(clueOf(3, 'leo', { leo: true }), null);
  assert.equal(clueOf(3, 'dev', {}), null, 'an average person has none');
  assert.equal(clueOf(2, 'sam', {}), null, 'and it is not repeated on a later night');
});

test('night 1 always shows the clue of Sam and Nora', () => {
  for (const id of ['sam', 'nora']) {
    const { clue } = nights[0].customers.find(({ who }) => who === id);
    for (const memory of [{}, { [id]: false }, { [id]: true }]) {
      assert.equal(clueLine(nightAt(1, id, { memory })), clue);
    }
  }
});
