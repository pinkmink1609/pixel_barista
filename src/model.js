// Pure math for one drink. No DOM, no state, no file reading.
// A cup is a list of ingredient ids. `data` is { rules, ingredients }, straight from data/*.json.

// The rulebook says 0.693, not Math.LN2. tools/balance.py uses the same value.
const LN2 = 0.693;

const NOTE_CHECKS = {
  'ICED': (tags) => tags.includes('ice'),
  'HOT': (tags) => !tags.includes('cold'),
  'NO COFFEE': (tags) => !tags.includes('coffee'),
};

export function roundHalfUp(x) {
  return Math.floor(x + 0.5);
}

function itemsIn(cup, data) {
  return cup.map((id) => data.ingredients.find((item) => item.id === id));
}

function tagsIn(cup, data) {
  return itemsIn(cup, data).flatMap((item) => item.tags);
}

// Caffeine in the body at every tick, in whole mg. The first entry is the serve time.
export function curve(cup, body, data) {
  const { rules } = data;
  const ke = LN2 / rules.halfLifeHours[body];
  const hasMilk = tagsIn(cup, data).includes('milk');
  const hills = itemsIn(cup, data)
    .filter((item) => item.speed !== null)
    .map(({ mg, speed }) => ({ mg, ka: rules.ka[hasMilk ? rules.withMilk[speed] : speed] }));

  const lastTick = (rules.hours * 60) / rules.tickMinutes;
  const amounts = [];
  for (let tick = 0; tick <= lastTick; tick++) {
    const t = (tick * rules.tickMinutes) / 60;
    let total = 0;
    for (const { mg, ka } of hills) {
      total += ((mg * ka) / (ka - ke)) * (Math.exp(-ke * t) - Math.exp(-ka * t));
    }
    amounts.push(roundHalfUp(total));
  }
  return amounts;
}

const jitterLine = (customer, rules) => customer.jitterMg ?? rules.jitterMg;

// Checks one cup against one customer. Used twice in the game: with the body type the
// player picked for the forecast, and with the customer's real one for the result.
// Each line carries the amount that decided it, `at` (hours after serving) and the `limit`.
export function judge(cup, customer, body, data) {
  const { rules } = data;
  const amounts = curve(cup, body, data);
  const tickAt = (hours) => (hours * 60) / rules.tickMinutes;
  const hoursAt = (tick) => (tick * rules.tickMinutes) / 60;
  const lines = [];

  // Rounding makes neighbours equal. Of the lowest ticks take the last and of the highest the
  // first, so a falling curve gives the end of the sharp stretch and bedtime itself.
  if (customer.sharp) {
    const end = tickAt(customer.sharp.to) + 1;
    const stretch = amounts.slice(tickAt(customer.sharp.from), end);
    const mg = Math.min(...stretch);
    const at = hoursAt(tickAt(customer.sharp.from) + stretch.lastIndexOf(mg));
    lines.push({ kind: 'sharp', met: mg >= rules.sharpMg, mg, at, limit: rules.sharpMg });
  }
  if (customer.asleepBy !== null) {
    const night = amounts.slice(tickAt(customer.asleepBy));
    const mg = Math.max(...night);
    const at = hoursAt(tickAt(customer.asleepBy) + night.indexOf(mg));
    lines.push({ kind: 'asleep', met: mg <= rules.sleepMg, mg, at, limit: rules.sleepMg });
  }
  for (const note of customer.notes) {
    lines.push({ kind: 'note', note, met: NOTE_CHECKS[note](tagsIn(cup, data)) });
  }

  const peak = Math.max(...amounts);
  const jitterMg = jitterLine(customer, rules);
  const jitters = peak > jitterMg;
  const happy = !jitters && lines.every((line) => line.met);
  return { curve: amounts, peak, jitterMg, lines, jitters, happy };
}

// One true or false per tick: is this the part of the curve that breaks the order?
export function brokenTicks(amounts, customer, rules) {
  const { sharp, asleepBy } = customer;
  return amounts.map((mg, tick) => {
    const hours = (tick * rules.tickMinutes) / 60;
    const notSharp = sharp && hours >= sharp.from && hours <= sharp.to && mg < rules.sharpMg;
    const notAsleep = asleepBy !== null && hours >= asleepBy && mg > rules.sleepMg;
    return Boolean(notSharp || notAsleep || mg > jitterLine(customer, rules));
  });
}

export function canServe(cup, data) {
  return itemsIn(cup, data).some((item) => !item.tags.includes('ice'));
}

// What a paid hint says, by the rule "How HINT picks" in docs/02, section 7. `body` is the
// customer's real body type, `stock` the ids of what is not out tonight.
export function hint(cup, customer, body, stock, data) {
  const shelf = data.ingredients.map(({ id }) => id).filter((id) => stock.includes(id));
  const wins = (fuller) => canServe(fuller, data) && judge(fuller, customer, body, data).happy;
  // Fewest extra pours first, each count in shelf order, so the first win is the nearest cup.
  for (let count = 0; count <= data.rules.cupSize - cup.length; count++) {
    const extra = mixes(shelf, count).find((pours) => wins([...cup, ...pours]));
    if (extra) return count === 0 ? { action: 'serve' } : { action: 'add', ingredient: extra[0] };
  }
  return { action: 'dump' };
}

// Every mix of `count` ids in the order of the list: aa, ab, ac, bb, bc, cc.
function mixes(ids, count) {
  if (count === 0) return [[]];
  return ids.flatMap((id, i) => mixes(ids.slice(i), count - 1).map((rest) => [id, ...rest]));
}

function earned(verdict, data) {
  if (verdict.jitters) return 0;
  const { perLine, allMetBonus } = data.rules.tip;
  const met = verdict.lines.filter((line) => line.met).length;
  return met * perLine + (verdict.happy ? allMetBonus : 0);
}

// What the dumps took off the tip. Nothing when there was no tip to take from.
export function dumpCost(verdict, customer, dumps, data) {
  if (customer.freeDumps || earned(verdict, data) === 0) return 0;
  return dumps * data.rules.tip.dumpCost;
}

export function tip(verdict, customer, dumps, data) {
  return Math.max(0, earned(verdict, data) - dumpCost(verdict, customer, dumps, data));
}

export function face(verdict) {
  const missed = (kind) => verdict.lines.some((line) => line.kind === kind && !line.met);
  if (verdict.happy) return 'happy';
  if (verdict.jitters) return 'wired';
  if (missed('sharp')) return 'sleepy';
  if (missed('asleep')) return 'wired';
  return 'neutral';
}

// Hours after serving when the caffeine drops under the sharp line inside the sharp stretch.
// Null when it never does, or when it was already under the line at the start.
export function woreOffAt(amounts, customer, rules) {
  if (!customer.sharp) return null;
  const tickAt = (hours) => (hours * 60) / rules.tickMinutes;
  const start = tickAt(customer.sharp.from);
  const stretch = amounts.slice(start, tickAt(customer.sharp.to) + 1);
  const drop = stretch.findIndex((mg) => mg < rules.sharpMg);
  return drop > 0 ? ((start + drop) * rules.tickMinutes) / 60 : null;
}
