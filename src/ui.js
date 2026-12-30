// Screens and clicks. Every change redraws the whole screen from the shift, so what the
// player sees can never drift from what game.js knows.

import { track, trackReplay, trackShiftStart } from './analytics.js';
import { createChart } from './chart.js';
import { createCup } from './cup.js';
import {
  canDump, canPour, canServe, canSwitchBody, cupNote, currentCustomer, dump, forecast,
  nextCustomer, pour, serve, startShift, summary, switchBody,
} from './game.js';
import { woreOffAt } from './model.js';
import { copyText, shareText } from './share.js';
import { bodyReason, formatClock, headline, orderDetail, orderLabel, shelfLabel, strings } from './strings.js';

const RETURNING_KEY = 'pixel-barista-returning';

const MARGIN = 16; // around the frame, same as the body padding in style.css
const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2;

const PROPS = ['lamp', 'plant', 'clock', 'machine', 'jar'];

const root = document.getElementById('game');
const sprites = new Map(); // path to its <img>
let data = null;
let shift = null;
let screen = titleScreen;
let shiftStartTracked = false;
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
function sprite(path, alt = '') {
  if (!sprites.has(path)) {
    const src = new URL(`../assets/sprites/${path}.png`, import.meta.url);
    sprites.set(path, h('img', { class: 'sprite', src, alt }));
  }
  return sprites.get(path);
}

function customerSprite({ id, name, role }, face) {
  return sprite(`customers/${id}-${face}`, strings.play.customer(name, role, strings.faces[face]));
}

function prop(name) {
  return h('div', { class: `prop ${name}` }, sprite(`props/${name}`));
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

// Storage can be blocked. The player then just sees How to play again.
function isReturning() {
  try {
    return localStorage.getItem(RETURNING_KEY) !== null;
  } catch {
    return false;
  }
}

function rememberPlayer() {
  try {
    localStorage.setItem(RETURNING_KEY, '1');
  } catch { /* see isReturning */ }
}

// ---------- moves ----------

function onStart() {
  trackShiftStart();
  shiftStartTracked = true;
  if (isReturning()) beginShift();
  else show(howToScreen);
}

function onHowToClosed(skipped) {
  rememberPlayer();
  track('howto_done', { skipped });
  // How to play was opened from Title, so no Start click has been counted yet.
  if (!shiftStartTracked) trackShiftStart();
  beginShift();
}

function beginShift() {
  shift = startShift(data, 1);
  copyState = 'idle';
  showCustomer();
}

function showCustomer() {
  track('customer_shown', { customer: currentCustomer(shift).id, number: shift.index + 1 });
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
    lines: verdict.lines.map(({ kind, met }) => ({ kind, met })),
  });
  render();
}

function onNext() {
  if (!nextCustomer(shift)) return;
  if (shift.phase !== 'over') {
    showCustomer();
    return;
  }
  const { happy, tips, rank } = summary(shift);
  track('shift_end', { happy, tips, rank });
  show(endScreen);
}

async function onCopy() {
  const copied = await copyText(resultText());
  track('share_copy', { copied });
  copyState = copied ? 'copied' : 'failed';
  render();
  if (!copied) document.getElementById('share-text').select();
}

function onPlayAgain() {
  trackReplay();
  beginShift();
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
        prop('clock'),
        h('div', { class: 'counter' }),
        ['machine', 'jar', 'plant'].map(prop)),
      h('div', { class: 'button-row' },
        button('start', strings.title.start, onStart, { primary: true }),
        button('how-to', strings.title.howTo, () => {
          shiftStartTracked = false;
          show(howToScreen);
        })),
      h('p', null, strings.disclaimer)),
  ];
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

// ---------- Play and Result ----------

// The result only replaces the right half, so the customer stays in view.
function playScreen() {
  return [
    hud(),
    h('div', { class: 'stage' }, scene(), shift.phase === 'served' ? resultPanel() : forecastPanel()),
    h('div', { class: 'bar' }, shelf(), cupPanel()),
  ];
}

function hud() {
  const { tips, customers } = summary(shift);
  return h('header', { class: 'hud' },
    h('div', { class: 'logo' }, strings.logo),
    h('div', null, strings.hud.customer(shift.index + 1, customers)),
    h('div', { class: 'hud-right' },
      h('span', null, formatClock(currentCustomer(shift).arrivesHour)),
      h('span', null, `${strings.hud.tips} `, h('b', null, strings.hud.money(tips)))));
}

function scene() {
  const customer = currentCustomer(shift);
  const face = shift.phase === 'served' ? shift.results.at(-1).face : 'neutral';
  return h('div', { class: 'scene' },
    h('div', { class: 'window' }),
    prop('lamp'),
    h('div', { class: 'customer' }, customerSprite(customer, face)),
    h('div', { class: 'bubble' }, customer.says, h('small', null, `${customer.name} · ${customer.role}`)),
    h('div', { class: 'counter' }),
    createCup(shift.cup, data.ingredients),
    prop('plant'));
}

function forecastPanel() {
  const customer = currentCustomer(shift);
  const verdict = forecast(shift);
  const checked = canServe(shift);
  const switchIsNew = shift.index + 1 === shift.night.bodySwitchFromCustomer;
  const noteIsNew = customer === shift.customers.find(({ notes }) => notes.length > 0);
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' },
      h('h2', null, strings.play.forecast),
      canSwitchBody(shift) ? bodySwitch() : h('span', null, strings.play.averagePerson)),
    switchIsNew ? h('p', { class: 'hint' }, strings.play.bodyHint(customer.name)) : null,
    createChart({ customer, rules: data.rules, amounts: verdict.curve, checked }),
    legend(customer, strings.chart.curve),
    h('h2', null, strings.play.order),
    orderList(verdict, customer, { checked, served: false }),
    noteIsNew ? h('p', { class: 'hint' }, strings.play.noteHint) : null);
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
        h('p', null, strings.result.bodyType[customer.body]),
        pickedWrong
          ? h('p', { class: 'hint' }, bodyReason(result, woreOffAt(verdict.curve, customer, data.rules)))
          : null),
      button('next', strings.result.next, onNext, { primary: true })));
}

function ingredient(id) {
  return data.ingredients.find((item) => item.id === id);
}

function shelf() {
  const disabled = !canPour(shift);
  return h('div', { class: 'shelf' }, data.ingredients.map((item) =>
    h('button', { id: `pour-${item.id}`, class: 'ingredient', type: 'button', disabled, onclick: () => onPour(item.id) },
      sprite(`ingredients/${item.id}`),
      h('b', null, item.name),
      h('small', null, shelfLabel(item)))));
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

// ---------- End of shift ----------

function endScreen() {
  const { happy, customers, tips, rank, squares } = summary(shift);
  return [
    h('div', { class: 'end-screen' },
      h('h1', { class: 'logo' }, strings.end.heading),
      h('p', { class: 'score' },
        h('span', null, strings.end.happy(happy, customers)),
        h('span', null, strings.end.tips(tips))),
      h('p', { class: 'rank' }, rank.toUpperCase()),
      h('div', { class: 'squares' }, squares.map((square) =>
        h('i', { class: square, role: 'img', 'aria-label': strings.end.squares[square] }))),
      h('p', null, shift.results
        .map((result) => strings.end.customerTip(result.customer.name, result.tip))
        .join(' · ')),
      h('div', { class: 'button-row' },
        button('copy', copyState === 'copied' ? strings.end.copied : strings.end.copy, onCopy, { primary: true }),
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
  const [rules, ingredients, customers, nights] =
    await Promise.all(['rules', 'ingredients', 'customers', 'nights'].map(loadJson));
  data = { rules, ingredients, customers, nights };
  await Promise.all([
    ...customers.map((customer) => customerSprite(customer, 'neutral')),
    ...ingredients.map(({ id }) => sprite(`ingredients/${id}`)),
    ...PROPS.map((name) => sprite(`props/${name}`)),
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
