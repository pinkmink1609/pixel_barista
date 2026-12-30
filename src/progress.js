// What the player keeps between nights and visits: one plain object, never changed in place.
// A move returns a new object, or null when it refuses.
// It is saved at the end of a night, when furniture is bought and when How to play closes, never
// during a night, so a night left half-way never happened.

import { summary } from './game.js';

const KEY = 'pixel-barista-progress';
const OLD_HOW_TO_KEY = 'pixel-barista-returning'; // the only thing the one-night build kept

export function newProgress() {
  return {
    howToSeen: false,
    tipsSeen: [], // which first-time tips were shown, see FIRST_TIPS in game.js
    wallet: 0,
    furniture: [], // ids of what is owned
    nights: {}, // night id to its best { happy, tips, squares }. Not in here: never finished.
    memory: {}, // person id to true or false: did their last drink make them happy?
  };
}

export function isOpen(progress, nightId) {
  return nightId === 1 || nightId - 1 in progress.nights;
}

export function hasFinishedANight(progress) {
  return Object.keys(progress.nights).length > 0;
}

// Best results of all nights added up.
export function happyTotal(progress) {
  return Object.values(progress.nights).reduce((sum, best) => sum + best.happy, 0);
}

const isBetter = (result, best) =>
  !best || result.happy > best.happy || (result.happy === best.happy && result.tips > best.tips);

// `shift` must have been started from this same progress, because its wallet replaces the old one.
export function finishNight(progress, shift) {
  if (shift.phase !== 'over') return null;
  const { night, happy, tips, squares, wallet } = summary(shift);
  const result = { happy, tips, squares };
  const best = progress.nights[night];
  const served = shift.results.map(({ customer, verdict }) => [customer.id, verdict.happy]);
  return {
    ...progress,
    tipsSeen: shift.tipsSeen,
    wallet,
    nights: { ...progress.nights, [night]: isBetter(result, best) ? result : best },
    memory: { ...progress.memory, ...Object.fromEntries(served) },
  };
}

// `item` is one entry of data/furniture.json.
export function canBuy(progress, { id, price }) {
  return !progress.furniture.includes(id) && progress.wallet >= price;
}

export function buy(progress, item) {
  if (!canBuy(progress, item)) return null;
  return {
    ...progress,
    wallet: progress.wallet - item.price,
    furniture: [...progress.furniture, item.id],
  };
}

// ---------- the browser's storage ----------

// A browser that blocks storage throws as soon as localStorage is touched.
function browserStorage() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

// Starts from nothing when storage is blocked, empty or unreadable.
export function loadProgress(storage = browserStorage()) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    if (saved) return { ...newProgress(), ...saved };
    return { ...newProgress(), howToSeen: storage.getItem(OLD_HOW_TO_KEY) !== null };
  } catch {
    return newProgress();
  }
}

// When this fails, the caller's own object still holds everything until the page is closed.
export function saveProgress(progress, storage = browserStorage()) {
  try {
    storage.setItem(KEY, JSON.stringify(progress));
  } catch { /* nothing to do */ }
}
