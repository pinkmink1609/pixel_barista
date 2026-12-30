// Screens and clicks. Every change redraws the whole screen from the shift, so what the
// player sees can never drift from what game.js knows.

import { track, trackReplay, trackShiftStart } from './analytics.js';
import { createChart } from './chart.js';
import { createCup } from './cup.js';
import {
  ask, canAsk, canDump, canHint, canPour, canServe, canSwitchBody, clueLine, cupNote,
  currentCustomer, dump, forecast, helpAnswer, inStock, isHintShown, lastTime, lastTimeLine,
  nextCustomer, pour, serve, startShift, summary, switchBody, takeHint,
} from './game.js';
import { woreOffAt } from './model.js';
import { createOutline } from './outline.js';
import {
  buy, canBuy, finishNight, happyTotal, hasFinishedANight, isOpen, loadProgress, newProgress,
  saveProgress,
} from './progress.js';
import { copyText, shareText } from './share.js';
import { bodyReason, formatClock, headline, orderDetail, orderLabel, shelfLabel, strings } from './strings.js';

const MARGIN = 16; // around the frame, same as the body padding in style.css
const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2;

const root = document.getElementById('game');
const sprites = new Map(); // place and path to its <img>
let data = null;
let progress = loadProgress();
let shift = null;
let screen = titleScreen;
let afterHowTo = null;
let askingReset = false;
let openedNight = null; // the night that just opened, for End of night
let copyState = 'idle'; // 'idle', 'copied' or 'failed'

// ---------- building blocks ----------

function h(tag, props, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key === 'onclick') element.addEventListener('click', value);
    else if (typeof value === 'boolean') element.toggleAttribute(key, value);
    else element.setAttribute(key, value);
  }
  element.append(...children.flat().filter((child) => child !== null));
  return element;
}

function button(id, text, onclick, { primary = false, disabled = false } = {}) {
  return h('button', { id, class: primary ? 'btn primary' : 'btn', type: 'button', disabled, onclick }, text);
}

// Each picture has one element that every redraw uses again. A new one would blink while it decodes.
// Without `alt` it is decoration, or the text next to it already says what it is.
// An element can only be in one spot, so a picture shown twice on a screen needs a second `place`.
function sprite(path, alt = '', place = 'scene') {
  const key = `${place} ${path}`;
  if (!sprites.has(key)) {
    const src = new URL(`../assets/sprites/${path}.png`, import.meta.url);
    sprites.set(key, h('img', { class: 'sprite', src, alt }));
  }
  return sprites.get(key);
}

function customerSprite({ id, name, role }, face) {
  return sprite(`customers/${id}-${face}`, strings.play.customer(name, role, strings.faces[face]));
}

function prop(name, picture = sprite(`props/${name}`)) {
  return h('div', { class: `prop ${name}` }, picture);
}

const isOwned = (id) => progress.furniture.includes(id);

function owned(...ids) {
  return ids.filter(isOwned).map((id) => prop(id));
}

function ownedOrOutline(...ids) {
  return ids.map((id) => (isOwned(id) ? prop(id) : prop(id, createOutline(sprite(`props/${id}`)))));
}

function squareRow(squares) {
  return h('div', { class: 'squares' }, squares.map((square) =>
    h('i', { class: square, role: 'img', 'aria-label': strings.end.squares[square] })));
}

function nightTitle({ id, name }) {
  return strings.night(id, name);
}

function render() {
  // The old buttons are thrown away, so keyboard focus has to be carried over by id.
  const focusedId = document.activeElement?.id;
  root.replaceChildren(...screen());
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
}

// Makes the frame as large as the window allows. Font sizes and the layout never change.
function fitFrame() {
  root.style.zoom = 1;
  const { offsetWidth, offsetHeight } = root;
  if (offsetWidth === 0) return; // hidden behind the narrow-window notice
  const fit = Math.min(
    (window.innerWidth - 2 * MARGIN) / offsetWidth,
    (window.innerHeight - 2 * MARGIN) / offsetHeight,
  );
  // Rounded down, so a part of a pixel never brings up a scroll bar.
  root.style.zoom = Math.floor(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, fit)) * 1000) / 1000;
}

function show(nextScreen) {
  screen = nextScreen;
  render();
}

function keep(newer) {
  progress = newer;
  saveProgress(progress);
}

// ---------- moves ----------

function onStart() {
  trackShiftStart(1);
  if (progress.howToSeen) beginNight(1);
  else openHowTo(() => beginNight(1));
}

// A new player who opens How to play first is led into night 1 from there too.
function onHowTo() {
  if (progress.howToSeen) openHowTo(() => show(titleScreen));
  else openHowTo(() => {
    trackShiftStart(1);
    beginNight(1);
  });
}

function openHowTo(next) {
  afterHowTo = next;
  show(howToScreen);
}

function onHowToClosed(skipped) {
  keep({ ...progress, howToSeen: true });
  track('howto_done', { skipped });
  afterHowTo();
}

function onAskReset(asking) {
  askingReset = asking;
  render();
  document.getElementById(asking ? 'reset-no' : 'reset').focus({ preventScroll: true });
}

function onReset() {
  keep(newProgress());
  track('reset');
  askingReset = false;
  render();
}

function onPlayNight(night) {
  trackShiftStart(night.id);
  if (night.card) show(() => nightCardScreen(night));
  else beginNight(night.id);
}

function beginNight(nightId) {
  shift = startShift(data, nightId, progress);
  copyState = 'idle';
  showCustomer();
}

function showCustomer() {
  track('customer_shown', {
    customer: currentCustomer(shift).id,
    number: shift.index + 1,
    memory: lastTime(shift),
  });
  show(playScreen);
}

function onPour(ingredient) {
  if (!pour(shift, ingredient)) return;
  track('pour', { customer: currentCustomer(shift).id, ingredient, inCup: shift.cup.length });
  render();
}

function onDump() {
  const wasted = [...shift.cup];
  if (!dump(shift)) return;
  track('dump', { customer: currentCustomer(shift).id, cup: wasted, dumps: shift.dumps });
  render();
}

function onSwitchBody(body) {
  if (!switchBody(shift, body)) return;
  track('body_type_change', { customer: currentCustomer(shift).id, body });
  render();
}

function onHint() {
  if (!takeHint(shift)) return;
  track('help', {
    customer: currentCustomer(shift).id,
    kind: 'hint',
    price: data.rules.help.hint,
    said: shift.hint,
  });
  render();
}

function onAsk() {
  if (!ask(shift)) return;
  track('ask', { customer: currentCustomer(shift).id, body: shift.body });
  render();
}

function onServe() {
  if (!serve(shift)) return;
  const { customer, cup, pickedBody, dumps, tip, face, verdict } = shift.results.at(-1);
  track('serve', {
    customer: customer.id,
    cup: [...cup],
    pickedBody,
    dumps,
    tip,
    face,
    lines: verdict.lines.map(({ kind, note, met }) => (note ? { kind, note, met } : { kind, met })),
  });
  render();
}

function onNext() {
  if (!nextCustomer(shift)) return;
  if (shift.phase !== 'over') {
    showCustomer();
    return;
  }
  const { night, happy, tips, rank, hints, wallet } = summary(shift);
  const next = data.nights.find(({ id }) => id === night + 1);
  openedNight = next && !isOpen(progress, next.id) ? next.id : null;
  keep(finishNight(progress, shift));
  track('shift_end', { night, happy, tips, rank, help: hints, wallet });
  show(endScreen);
}

function onBuy(item) {
  const bought = buy(progress, item);
  if (!bought) return;
  keep(bought);
  track('buy', { item: item.id, price: item.price, wallet: progress.wallet });
  render();
}

async function onCopy() {
  const copied = await copyText(resultText());
  track('share_copy', { copied });
  copyState = copied ? 'copied' : 'failed';
  render();
  if (!copied) document.getElementById('share-text').select();
}

function onPlayAgain() {
  trackReplay(shift.night.id);
  beginNight(shift.night.id);
}

// Without the query, so a tracking tag on the player's own link does not travel on.
function resultText() {
  return shareText(summary(shift), location.origin + location.pathname);
}

// ---------- Title and How to play ----------

function titleScreen() {
  return [
    h('div', { class: 'title-screen' },
      h('div', { class: 'scene' },
        h('div', { class: 'window' }),
        h('div', { class: 'window second' }),
        h('div', { class: 'title-logo' },
          h('h1', null, strings.logo),
          h('p', null, strings.subtitle)),
        owned('clock', 'lamp'),
        h('div', { class: 'counter' }),
        prop('machine'),
        owned('jar', 'plant')),
      askingReset ? resetQuestion() : titleButtons(),
      h('p', null, strings.disclaimer)),
  ];
}

function titleButtons() {
  const { title } = strings;
  const isReturning = hasFinishedANight(progress);
  return h('div', { class: 'button-row' },
    isReturning
      ? button('continue', title.continue, () => show(cafeScreen), { primary: true })
      : button('start', title.start, onStart, { primary: true }),
    button('how-to', title.howTo, onHowTo),
    isReturning ? button('reset', title.reset, () => onAskReset(true)) : null);
}

function resetQuestion() {
  return h('div', { class: 'button-row' },
    h('p', null, strings.title.resetQuestion),
    button('reset-yes', strings.title.resetYes, onReset),
    button('reset-no', strings.title.resetNo, () => onAskReset(false), { primary: true }));
}

function howToScreen() {
  const cards = strings.howTo.cards.map(({ title, body }, index) =>
    h('li', { class: 'card' },
      h('b', { class: 'big' }, String(index + 1)),
      h('h2', null, title),
      h('p', null, body)));
  return [
    h('div', { class: 'howto-screen' },
      h('h1', { class: 'big' }, strings.howTo.heading),
      h('ol', { class: 'cards' }, cards),
      h('div', { class: 'button-row' },
        button('got-it', strings.howTo.done, () => onHowToClosed(false), { primary: true }),
        button('skip', strings.howTo.skip, () => onHowToClosed(true)))),
  ];
}

// ---------- Café and night card ----------

function cafeScreen() {
  return [
    topBar(strings.cafe.heading, money(strings.hud.wallet, progress.wallet)),
    h('div', { class: 'stage' }, cafeScene(), nightList()),
    shop(),
  ];
}

function cafeScene() {
  return h('div', { class: 'scene cafe-scene' },
    h('div', { class: 'window' }),
    ownedOrOutline('clock', 'lamp'),
    h('div', { class: 'counter' }),
    prop('machine'),
    ownedOrOutline('jar', 'plant'));
}

function nightList() {
  const customers = data.nights.reduce((sum, night) => sum + night.customers.length, 0);
  return h('section', { class: 'panel' },
    h('ol', { class: 'nights' }, data.nights.map(nightEntry)),
    h('p', { class: 'happy-total' }, strings.cafe.happyTotal(happyTotal(progress), customers)));
}

function nightEntry(night) {
  const best = progress.nights[night.id];
  return h('li', null,
    h('div', null,
      h('h2', null, nightTitle(night)),
      h('p', null, best
        ? strings.cafe.best(best.happy, night.customers.length, best.tips)
        : strings.cafe.notPlayed),
      best ? squareRow(best.squares) : null),
    isOpen(progress, night.id)
      ? button(`play-${night.id}`, strings.cafe.play, () => onPlayNight(night), { primary: !best })
      : h('p', { class: 'aside' }, strings.cafe.locked(night.id - 1)));
}

function shop() {
  return h('section', { class: 'shop' },
    h('h2', null, strings.cafe.furniture),
    data.furniture.map((item) =>
      h('button', {
        id: `buy-${item.id}`,
        class: isOwned(item.id) ? 'ingredient owned' : 'ingredient',
        type: 'button',
        disabled: !canBuy(progress, item),
        onclick: () => onBuy(item),
      },
      sprite(`props/${item.id}`, '', 'shop'),
      h('b', null, item.name),
      h('small', null, isOwned(item.id) ? strings.cafe.owned : strings.cafe.buy(item.price)))));
}

function nightCardScreen(night) {
  return [
    h('div', { class: 'howto-screen' },
      h('div', { class: 'cards one' },
        h('div', { class: 'card' },
          h('h2', null, nightTitle(night)),
          h('p', null, night.card))),
      h('div', { class: 'button-row' },
        button('start-night', strings.nightCard.start, () => beginNight(night.id), { primary: true }))),
  ];
}

// ---------- Play and Result ----------

// The result only replaces the right half, so the customer stays in view.
function playScreen() {
  return [
    hud(),
    h('div', { class: 'stage' }, scene(), shift.phase === 'served' ? resultPanel() : forecastPanel()),
    h('div', { class: 'bar' }, shelf(), cupPanel()),
  ];
}

function topBar(middle, ...right) {
  return h('header', { class: 'hud' },
    h('div', { class: 'logo' }, strings.logo),
    h('div', null, middle),
    h('div', { class: 'hud-right' }, right));
}

function money(label, amount) {
  return h('span', null, `${label} `, h('b', null, strings.hud.money(amount)));
}

function hud() {
  const { night, tips, customers, wallet } = summary(shift);
  return topBar(strings.hud.customer(night, shift.index + 1, customers),
    h('span', null, formatClock(currentCustomer(shift).arrivesHour)),
    money(strings.hud.tonight, tips),
    money(strings.hud.wallet, wallet));
}

function scene() {
  const customer = currentCustomer(shift);
  const face = shift.phase === 'served' ? shift.results.at(-1).face : 'neutral';
  const greeting = lastTimeLine(shift);
  const clue = clueLine(shift);
  return h('div', { class: 'scene' },
    h('div', { class: 'window' }),
    owned('lamp'),
    h('div', { class: 'customer' }, customerSprite(customer, face)),
    h('div', { class: 'bubble' },
      greeting ? h('p', null, greeting) : null,
      h('p', null, customer.says),
      clue ? h('p', null, h('mark', null, clue)) : null,
      h('small', null, `${customer.name} · ${customer.role}`)),
    h('div', { class: 'counter' }),
    createCup(shift.cup, data.ingredients),
    owned('plant'));
}

function forecastPanel() {
  const customer = currentCustomer(shift);
  const verdict = forecast(shift);
  const checked = canServe(shift);
  const firstTip = (tip) =>
    (shift.firstTips.includes(tip) ? h('p', { class: 'aside' }, strings.firstTips[tip]) : null);
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' },
      h('h2', null, strings.play.forecast),
      canSwitchBody(shift) ? bodySwitch() : h('span', null, strings.play.averagePerson)),
    firstTip('body'),
    createChart({ customer, rules: data.rules, amounts: verdict.curve, checked }),
    legend(customer, strings.chart.curve),
    h('h2', null, strings.play.order),
    orderList(verdict, customer, { checked, served: false }),
    firstTip('iced'),
    helpRow());
}

function helpRow() {
  const showAsk = canSwitchBody(shift);
  if (!isHintShown(shift) && !showAsk) return null;
  const price = data.rules.help.hint;
  const helpButton = (id, text, enabled, onclick) =>
    h('button', { id, type: 'button', disabled: !enabled, onclick }, text);
  const tip = shift.firstTips.includes('hint')
    ? h('p', { class: 'aside' }, strings.firstTips.hint(price))
    : null;
  return h('div', { class: 'help' },
    isHintShown(shift) ? helpButton('hint', strings.play.hint(price), canHint(shift), onHint) : null,
    showAsk ? helpButton('ask', strings.play.ask, canAsk(shift), onAsk) : null,
    helpAnswer(shift) ? h('p', { role: 'status' }, helpText(helpAnswer(shift))) : tip);
}

function helpText({ kind, said }) {
  if (kind === 'ask') return strings.play.asked(currentCustomer(shift).name, said);
  if (said === 'dump') return strings.play.hintDump;
  if (said === 'serve') return strings.play.hintServe;
  return strings.play.hintAdd(ingredient(said).name);
}

function bodySwitch() {
  const options = Object.keys(data.rules.halfLifeHours).map((body) =>
    h('button', {
      id: `body-${body}`,
      type: 'button',
      'aria-pressed': String(body === shift.body),
      onclick: () => onSwitchBody(body),
    }, strings.play.bodySwitch[body]));
  return h('div', { class: 'body-switch', role: 'group', 'aria-label': strings.play.bodySwitchLabel }, options);
}

function legend(customer, curveName, forecastName = null) {
  const item = (color, text) => h('span', null, h('i', { style: `background: var(--${color})` }), text);
  return h('div', { class: 'legend' },
    customer.sharp ? item('amber', strings.chart.sharpZone) : null,
    customer.asleepBy !== null ? item('blue', strings.chart.sleepZone) : null,
    item('mint', curveName),
    forecastName ? item('green', forecastName) : null);
}

function orderList(verdict, customer, { checked, served, dumps = null }) {
  const rows = verdict.lines.map((line) => {
    const state = !checked ? 'notChecked' : line.met ? 'met' : 'missed';
    return h('li', { class: state },
      h('i', { class: 'mark', role: 'img', 'aria-label': strings.order[state] }),
      h('span', null, orderLabel(line, customer)),
      h('span', { class: 'detail' }, checked ? orderDetail(line, customer, served) : ''));
  });
  const warning = verdict.jitters
    ? h('li', { class: 'jitters' }, strings.order.jitters(verdict.peak))
    : null;
  return h('ul', { class: 'order' }, rows, warning, dumps && h('li', { class: 'dumps' }, dumps));
}

function resultPanel() {
  const result = shift.results.at(-1);
  const { customer, verdict, pickedBody } = result;
  const pickedWrong = pickedBody !== customer.body;
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head result-head' },
      h('h2', null, headline(result)),
      h('b', null, strings.result.tip(result.tip))),
    createChart({
      customer,
      rules: data.rules,
      amounts: verdict.curve,
      forecast: pickedWrong ? result.forecast.curve : null,
    }),
    pickedWrong
      ? legend(customer, strings.chart.realCurve, strings.chart.forecastCurve)
      : legend(customer, strings.chart.curve),
    orderList(verdict, customer, {
      checked: true,
      served: true,
      dumps: result.dumpCost > 0 ? strings.result.dumps(result.dumps, result.dumpCost) : null,
    }),
    h('div', { class: 'result-foot' },
      h('div', null,
        h('p', null, strings.result.bodyType(customer.body)),
        pickedWrong
          ? h('p', { class: 'aside' }, bodyReason(result, woreOffAt(verdict.curve, customer, data.rules)))
          : null),
      button('next', strings.result.next, onNext, { primary: true })));
}

function ingredient(id) {
  return data.ingredients.find((item) => item.id === id);
}

function shelf() {
  const stock = inStock(shift);
  return h('div', { class: 'shelf' }, data.ingredients.map((item) => {
    const isOut = !stock.includes(item.id);
    return h('button', {
      id: `pour-${item.id}`,
      class: 'ingredient',
      type: 'button',
      disabled: isOut || !canPour(shift),
      onclick: () => onPour(item.id),
    },
    sprite(`ingredients/${item.id}`),
    h('b', null, item.name),
    h('small', { class: isOut ? 'out' : '' }, isOut ? strings.play.out : shelfLabel(item)));
  }));
}

function cupPanel() {
  const { cup } = shift;
  const { cupSize, tip } = data.rules;
  const counts = new Map();
  for (const id of cup) counts.set(id, (counts.get(id) ?? 0) + 1);
  const contents = [...counts].map(([id, count]) => strings.play.ingredient(ingredient(id).name, count));
  const note = cupNote(shift);
  const totalMg = cup.reduce((sum, id) => sum + ingredient(id).mg, 0);
  const dumpText = currentCustomer(shift).freeDumps ? strings.play.dumpFree : strings.play.dump(tip.dumpCost);

  return h('div', { class: 'cup-side' },
    h('div', { class: 'cup-panel' },
      h('b', null, strings.play.inTheCup(cup.length, cupSize)),
      h('p', { class: 'contents' }, contents.join(' · ') || strings.play.emptyCup),
      h('p', { class: 'cup-note' }, note ? strings.play.cupNotes[note] : ''),
      h('p', { class: 'total' },
        h('span', null, strings.play.totalMg(totalMg)),
        cup.length === cupSize ? h('span', { class: 'cup-full' }, strings.play.cupFull) : null)),
    h('div', { class: 'cup-buttons' },
      button('dump', dumpText, onDump, { disabled: !canDump(shift) }),
      button('serve', strings.play.serve, onServe, { primary: true, disabled: !canServe(shift) })));
}

// ---------- End of night ----------

function endScreen() {
  const { night, happy, customers, tips, rank, squares, hints, wallet } = summary(shift);
  return [
    h('div', { class: 'end-screen' },
      h('div', null,
        h('h1', { class: 'logo' }, strings.end.heading(night)),
        h('p', null, shift.night.name)),
      h('p', { class: 'score' },
        h('span', null, strings.end.happy(happy, customers)),
        h('span', null, strings.end.tips(tips))),
      h('p', { class: 'rank' }, rank.toUpperCase()),
      squareRow(squares),
      h('p', null, shift.results
        .map((result) => strings.end.customerTip(result.customer.name, result.tip))
        .join(' · ')),
      h('div', { class: 'end-money' },
        h('span', null, strings.end.hints(hints)),
        h('span', null, strings.end.wallet(wallet))),
      openedNight ? h('p', { class: 'aside' }, strings.end.opened(openedNight)) : null,
      h('div', { class: 'button-row' },
        button('copy', copyState === 'copied' ? strings.end.copied : strings.end.copy, onCopy, { primary: true }),
        button('to-cafe', strings.end.toCafe, () => show(cafeScreen)),
        button('play-again', strings.end.playAgain, onPlayAgain)),
      copyState === 'failed' ? copyBox() : null,
      h('p', null, strings.disclaimer)),
  ];
}

function copyBox() {
  return h('div', { class: 'copy-box' },
    h('label', { for: 'share-text' }, strings.end.copyByHand),
    h('textarea', { id: 'share-text', rows: '4', readonly: true }, resultText()));
}

// ---------- start-up ----------

function buildNotice() {
  document.getElementById('notice').append(
    h('h1', null, strings.notice.title),
    h('p', null, strings.notice.body),
    button('continue-anyway', strings.notice.button, () => {
      document.body.classList.add('narrow-ok');
      fitFrame();
    }, { primary: true }));
}

async function loadJson(name) {
  // no-cache: ask the server every time, so an edited number shows up on the next reload.
  const response = await fetch(new URL(`../data/${name}.json`, import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  return response.json();
}

// A sprite that fails to load leaves its alt text, so it must not stop the game.
function loaded(image) {
  return image.decode().catch(() => {});
}

buildNotice();
try {
  const [rules, ingredients, customers, nights, furniture] =
    await Promise.all(['rules', 'ingredients', 'customers', 'nights', 'furniture'].map(loadJson));
  data = { rules, ingredients, customers, nights, furniture };
  await Promise.all([
    ...customers.map((customer) => customerSprite(customer, 'neutral')),
    ...ingredients.map(({ id }) => sprite(`ingredients/${id}`)),
    sprite('props/machine'),
    ...furniture.flatMap(({ id }) => [sprite(`props/${id}`), sprite(`props/${id}`, '', 'shop')]),
  ].map(loaded));
  render();
  // The other faces are first needed after a serve, so they load behind the Title screen.
  for (const customer of customers) {
    for (const face of Object.keys(strings.faces)) customerSprite(customer, face);
  }
} catch (error) {
  console.error(error);
  root.append(h('p', { class: 'load-error' }, strings.loadError));
}

fitFrame();
window.addEventListener('resize', fitFrame);
// The frame can be a little taller until the pixel fonts are in.
document.fonts.ready.then(fitFrame);
