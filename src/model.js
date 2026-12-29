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

// Checks one cup against one customer. Used twice in the game: with the body type the
// player picked for the forecast, and with the customer's real one for the result.
export function judge(cup, customer, body, data) {
  const { rules } = data;
  const amounts = curve(cup, body, data);
  const tickAt = (hours) => (hours * 60) / rules.tickMinutes;
  const lines = [];

  if (customer.sharp) {
    const { from, to } = customer.sharp;
    const lowest = Math.min(...amounts.slice(tickAt(from), tickAt(to) + 1));
    lines.push({ kind: 'sharp', met: lowest >= rules.sharpMg, mg: lowest });
  }
  if (customer.asleepBy !== null) {
    const highest = Math.max(...amounts.slice(tickAt(customer.asleepBy)));
    lines.push({ kind: 'asleep', met: highest <= rules.sleepMg, mg: highest });
  }
  if (customer.note) {
    lines.push({ kind: 'note', met: NOTE_CHECKS[customer.note](tagsIn(cup, data)), mg: null });
  }

  const peak = Math.max(...amounts);
  const jitters = peak > (customer.jitterMg ?? rules.jitterMg);
  const happy = !jitters && lines.every((line) => line.met);
  return { curve: amounts, peak, lines, jitters, happy };
}

export function canServe(cup, data) {
  return itemsIn(cup, data).some((item) => !item.tags.includes('ice'));
}

export function tip(verdict, customer, dumps, data) {
  if (verdict.jitters) return 0;
  const { perLine, allMetBonus, dumpCost } = data.rules.tip;
  const earned = verdict.lines.filter((line) => line.met).length * perLine;
  const bonus = verdict.happy ? allMetBonus : 0;
  const cost = customer.freeDumps ? 0 : dumps * dumpCost;
  return Math.max(0, earned + bonus - cost);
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
