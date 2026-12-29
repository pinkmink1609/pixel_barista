import { strings } from './strings.js';

const EMOJI = { green: '🟩', yellow: '🟨', red: '🟥' };

// `totals` is what summary() in game.js returns.
export function shareText(totals, link) {
  return [
    strings.share.title,
    strings.share.score(totals.happy, totals.customers, totals.tips),
    totals.squares.map((square) => EMOJI[square]).join(''),
    link,
  ].join('\n');
}

// False when the browser has no clipboard or refuses. The caller then shows the text in a box.
export async function copyText(text, clipboard = navigator.clipboard) {
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
