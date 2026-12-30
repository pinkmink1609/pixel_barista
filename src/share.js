import { strings } from './strings.js';

const EMOJI = { green: '🟩', yellow: '🟨', red: '🟥' };

// `totals` is what summary() in game.js returns.
export function shareText(totals, link) {
  const squares = totals.squares.map((square) => EMOJI[square]).join('');
  return [
    strings.share.title,
    strings.share.score(totals.night, totals.happy, totals.customers, totals.tips),
    totals.hints > 0 ? `${squares} 💡${totals.hints}` : squares,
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
