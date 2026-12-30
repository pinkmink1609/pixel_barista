// The cup on the counter, drawn from what was poured. Ported from docs/art/style-board.html.

const WIDTH = 24;
const HEIGHT = 32;
const TOP = 3;
const BOTTOM = 29;
const ROWS_PER_POUR = 5;

const CUBE_SIZE = 6;
const CUBE = ['.bbbb.', 'bhhbbb', 'bhbbbb', 'bbbbbd', 'bbbbdd', '.bddd.'];
const CUBE_COLORS = { b: 'blue', h: 'white', d: 'dusk' };

// Left and right wall of the glass in one row. It gets narrower twice on the way down.
function walls(y) {
  const step = Math.floor((y - TOP) / 9);
  return [2 + step, WIDTH - 3 - step];
}

// What to draw for a cup of ingredient ids: layers from the bottom up, `top` and `bottom` being
// their first and last canvas row, and the top left corner of each ice cube.
export function fillCup(cup, ingredients) {
  const poured = cup.map((id) => ingredients.find((item) => item.id === id));
  const layers = [];
  let surface = BOTTOM;
  for (const { liquid } of poured) {
    if (!liquid || surface === TOP + 1) continue;
    const top = Math.max(TOP + 1, surface - ROWS_PER_POUR);
    layers.push({ color: liquid, top, bottom: surface - 1 });
    surface = top;
  }
  return { layers, cubes: pileIce(poured.filter(({ tags }) => tags.includes('ice')).length, surface) };
}

// The pile sticks out of the liquid by 2 pixels, or stands on the bottom when there is too little
// to float in. An odd cube goes on top. In a pair the left one sits lower, so it looks less stacked.
function pileIce(count, surface) {
  if (count === 0) return [];
  const pairs = Math.floor(count / 2);
  const odd = count % 2;
  const pileHeight = odd * 5 + pairs * CUBE_SIZE + (pairs ? 2 : 1);
  let y = Math.max(TOP + 1, Math.min(surface - 2, BOTTOM - pileHeight));
  const cubes = [];
  if (odd) {
    const [left, right] = walls(Math.min(y + 5, BOTTOM - 1));
    cubes.push({ x: Math.floor((left + right + 1) / 2) - CUBE_SIZE / 2, y });
    y += 5;
  }
  for (let pair = 0; pair < pairs; pair++, y += CUBE_SIZE) {
    const [left, right] = walls(Math.min(y + 7, BOTTOM - 1));
    const gap = Math.floor((right - left - 1 - 2 * CUBE_SIZE) / 3);
    cubes.push({ x: left + 1 + gap, y: y + 2 }, { x: right - CUBE_SIZE - gap, y });
  }
  return cubes;
}

export function createCup(cup, ingredients) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cup';
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  // The panel next to it lists the same contents as text.
  canvas.setAttribute('aria-hidden', 'true');
  paint(canvas, fillCup(cup, ingredients));
  return canvas;
}

function paint(canvas, { layers, cubes }) {
  const ctx = canvas.getContext('2d');
  const palette = getComputedStyle(document.documentElement);
  const fill = (color, x, y, w, h) => {
    ctx.fillStyle = palette.getPropertyValue(`--${color}`);
    ctx.fillRect(x, y, w, h);
  };

  for (const { color, top, bottom } of layers) {
    for (let y = top; y <= bottom; y++) {
      const [left, right] = walls(y);
      fill(color, left + 1, y, right - left - 1, 1);
    }
  }

  // A broken line of light down the left side of the glass.
  for (let y = TOP + 2; y <= BOTTOM - 3; y++) {
    if (y % 5 !== 0) fill('white', walls(y)[0] + 2, y, 1, 1);
  }

  for (const cube of cubes) {
    CUBE.forEach((row, dy) => [...row].forEach((key, dx) => {
      if (key !== '.') fill(CUBE_COLORS[key], cube.x + dx, cube.y + dy, 1, 1);
    }));
  }

  for (let y = TOP; y <= BOTTOM; y++) {
    const [left, right] = walls(y);
    fill('outline', left, y, 1, 1);
    fill('outline', right, y, 1, 1);
  }
  const [left, right] = walls(BOTTOM);
  fill('outline', left, BOTTOM, right - left + 1, 1);
}
