// Every string the player reads, except what is in data/: customer speech, names and night cards.

// `hour` counts from the first midnight and may pass 24: 28 is 4 AM the next morning.
function clockParts(hour) {
  const minutes = Math.round(hour * 60) % (24 * 60);
  const h = Math.floor(minutes / 60);
  return {
    minutes,
    h12: h % 12 || 12,
    mm: String(minutes % 60).padStart(2, '0'),
    half: h < 12 ? 'AM' : 'PM',
  };
}

// In sentences: 9 PM, 9:30 AM, midnight, noon.
export function formatTime(hour) {
  const { minutes, h12, mm, half } = clockParts(hour);
  if (minutes === 0) return 'midnight';
  if (minutes === 12 * 60) return 'noon';
  return mm === '00' ? `${h12} ${half}` : `${h12}:${mm} ${half}`;
}

// The clock at the top of the screen: 8:00 PM.
export function formatClock(hour) {
  const { h12, mm, half } = clockParts(hour);
  return `${h12}:${mm} ${half}`;
}

// Under the chart, where space is short: 8PM.
export function formatAxis(hour) {
  const { h12, half } = clockParts(hour);
  return `${h12}${half}`;
}

// "no ice yet" only makes sense while the cup can still change, so the result has its own words.
const NOTE_DETAILS = {
  'ICED': { met: 'has ice', missed: 'no ice yet', missedServed: 'no ice' },
  'HOT': { met: 'nothing cold', missed: 'has something cold', missedServed: 'had something cold' },
  'NO COFFEE': { met: 'no coffee taste', missed: 'tastes of coffee', missedServed: 'tasted of coffee' },
};

// Fast is the normal case, so only the slow ones say it.
const SPEED_WORDS = { slow: 'slow', slower: 'slower' };

const BODY_TYPES = { fast: 'fast burner', average: 'average', slow: 'slow burner' };

const DISCLAIMER = 'A just-for-fun simulation, not health advice.';

export const strings = {
  logo: 'PIXEL BARISTA',
  subtitle: 'NIGHT SHIFT',
  disclaimer: DISCLAIMER,
  loadError: 'The cafe could not open. Please reload the page.',

  notice: {
    title: 'Best played on a computer',
    body: 'This window is too narrow for the whole cafe.',
    button: 'CONTINUE ANYWAY',
  },

  title: {
    start: 'START SHIFT',
    continue: 'CONTINUE',
    howTo: 'HOW TO PLAY',
    reset: 'RESET PROGRESS',
    resetQuestion: 'Start over? Your wallet, furniture and nights will be cleared.',
    resetYes: 'YES',
    resetNo: 'NO',
  },

  howTo: {
    heading: 'HOW TO PLAY',
    cards: [
      {
        title: 'Read the order',
        body: 'Every customer needs to be sharp at some hours and asleep at others.',
      },
      {
        title: 'Pour and watch',
        body: 'Each ingredient changes the caffeine forecast. Poured is poured: you can dump the cup, but it costs tips.',
      },
      {
        title: 'Serve',
        body: 'Meet every line of the order and they leave happy.',
      },
    ],
    done: 'GOT IT',
    skip: 'SKIP',
  },

  night: (id, name) => `NIGHT ${id} · ${name.toUpperCase()}`,
  nightCard: { start: 'START' },

  cafe: {
    heading: 'THE CAFE',
    best: (happy, total, tips) => `best ${happy}/${total} · $${tips}`,
    notPlayed: 'not played yet',
    play: 'PLAY',
    locked: (previous) => `Finish night ${previous} first`,
    happyTotal: (happy, total) => `Happy customers: ${happy} of ${total}`,
    furniture: 'FURNITURE',
    buy: (price) => `$${price} · BUY`,
    owned: 'OWNED',
  },

  hud: {
    customer: (night, number, total) => `NIGHT ${night} · CUSTOMER ${number}/${total}`,
    tonight: 'TONIGHT',
    wallet: 'WALLET',
    money: (amount) => `$${amount}`,
  },

  // One per entry of FIRST_TIPS in game.js.
  firstTips: {
    hint: (price) => `Stuck? A hint costs $${price} from your wallet.`,
    iced: 'ICED: the drink needs ice.',
    body: 'Not everyone is average. The marked line tells you. Or ASK: it is free.',
  },

  // The keys are also the last part of each customer's sprite file name.
  faces: { neutral: 'neutral', happy: 'happy', wired: 'wired', sleepy: 'sleepy' },

  play: {
    customer: (name, role, face) => `${name}, ${role}, ${face}`,
    forecast: '24H FORECAST',
    averagePerson: 'AVERAGE PERSON',
    bodySwitch: { fast: 'FAST BURNER', average: 'AVERAGE', slow: 'SLOW BURNER' },
    bodySwitchLabel: 'Forecast for',
    order: 'THE ORDER',
    inTheCup: (count, size) => `IN THE CUP · ${count} OF ${size}`,
    emptyCup: 'Nothing yet',
    ingredient: (name, count) => (count > 1 ? `${name} x${count}` : name),
    totalMg: (mg) => `${mg} mg caffeine`,
    cupFull: 'The cup is full',
    cupNotes: {
      milk: 'Milk: everything kicks in slower',
      iceOnly: 'Ice alone is not a drink',
    },
    dump: (cost) => `DUMP -$${cost}`,
    dumpFree: 'DUMP · FREE',
    serve: 'SERVE',
    out: 'OUT',
    hint: (price) => `HINT $${price}`,
    ask: 'ASK',
    hintAdd: (ingredient) => `Try adding ${ingredient}.`,
    hintDump: 'This cup cannot be saved. Dump it.',
    hintServe: 'This cup already works. Serve it.',
    asked: (name, body) => `${name}: I'm ${body === 'average' ? '' : 'a '}${BODY_TYPES[body]}.`,
  },

  chart: {
    label: 'Caffeine in the body over 24 hours',
    jitters: 'jitters',
    sharp: 'sharp',
    sleep: 'sleep',
    sharpZone: 'must be sharp',
    sleepZone: 'must be asleep',
    curve: 'caffeine in body',
    realCurve: 'what happened',
    forecastCurve: 'forecast',
  },

  order: {
    met: 'met',
    missed: 'missed',
    notChecked: 'not checked yet',
    jitters: (peak) => `JITTERS: peaks at ${peak} mg · needs less`,
  },

  result: {
    tip: (amount) => `TIP $${amount}`,
    dumps: (count, cost) => `${count} ${count === 1 ? 'dump' : 'dumps'}: -$${cost}`,
    bodyType: (body) => `Body type: ${BODY_TYPES[body]}`,
    next: 'NEXT',
  },

  end: {
    heading: (night) => `NIGHT ${night} OVER`,
    happy: (happy, total) => `${happy}/${total} HAPPY`,
    tips: (amount) => `$${amount} TIPS`,
    customerTip: (name, amount) => `${name} $${amount}`,
    squares: { green: 'happy', yellow: 'some lines met', red: 'unhappy' },
    copy: 'COPY RESULT',
    copied: 'COPIED',
    copyByHand: 'Copying did not work here. Select the text and copy it by hand:',
    hints: (count) => `Hints: ${count}`,
    wallet: (amount) => `Wallet: $${amount}`,
    // Night 2 opens before the player has ever seen the café, so that line also says what tips are for.
    opened: (night) => `${night === 2 ? 'Tips are yours to spend. ' : ''}Night ${night} is open.`,
    toCafe: 'BACK TO CAFE',
    playAgain: 'PLAY AGAIN',
  },

  share: {
    title: 'Pixel Barista: Night Shift',
    score: (night, happy, customers, tips) => `Night ${night} · ${happy}/${customers} happy · $${tips} tips`,
  },
};

const timeFor = (customer, hoursAfterServing) => formatTime(customer.arrivesHour + hoursAfterServing);

export function orderLabel(line, customer) {
  if (line.kind === 'sharp') {
    return `SHARP ${timeFor(customer, customer.sharp.from)} to ${timeFor(customer, customer.sharp.to)}`;
  }
  if (line.kind === 'asleep') return `ASLEEP by ${timeFor(customer, customer.asleepBy)}`;
  return line.note;
}

// Under the ingredient's name on the shelf: "64 mg", "100 · slow", or its own words.
export function shelfLabel({ label, mg, speed }) {
  if (label) return label;
  return SPEED_WORDS[speed] ? `${mg} · ${SPEED_WORDS[speed]}` : `${mg} mg`;
}

// A met line stays short. A missed one says when it is off and which way to go. It leaves out
// the level, which is on the chart: a part that never changes looks like a pour did nothing.
export function orderDetail(line, customer, served) {
  const { kind, met, mg, at, note } = line;
  if (kind === 'sharp') {
    return met ? `lowest ${mg} mg` : `${mg} mg at ${timeFor(customer, at)} · needs more`;
  }
  if (kind === 'asleep') {
    const amount = `${mg} mg at ${timeFor(customer, at)}`;
    return met ? amount : `${amount} · needs less`;
  }
  const words = NOTE_DETAILS[note];
  if (met) return words.met;
  return served ? words.missedServed : words.missed;
}

export function headline({ customer, face, verdict }) {
  const name = customer.name.toUpperCase();
  if (face === 'happy') return `${name} IS HAPPY`;
  if (verdict.jitters) return `${name} HAS THE JITTERS`;
  if (face === 'sleepy') return `${name} DOZED OFF`;
  if (face === 'wired') return `${name} CAN'T SLEEP`;
  return `NOT WHAT ${name} ORDERED`;
}

// Why the forecast was off, for a wrong body type pick. Has to fit on one line next to NEXT.
// `woreOffAt` is hours after serving, or null.
export function bodyReason({ customer, verdict }, woreOffAt) {
  const { name, body } = customer;
  if (body === 'fast') {
    const effect = woreOffAt === null
      ? 'It wore off sooner than forecast.'
      : `It wore off by ${timeFor(customer, woreOffAt)}.`;
    return `${name} burns caffeine fast. ${effect}`;
  }
  if (body === 'slow') {
    const asleep = verdict.lines.find((line) => line.kind === 'asleep');
    const effect = asleep && !asleep.met
      ? `There was still ${asleep.mg} mg at ${timeFor(customer, asleep.at)}.`
      : 'It stayed higher than forecast.';
    return `${name} clears caffeine slowly. ${effect}`;
  }
  return `${name} is an average person. The forecast was off.`;
}
