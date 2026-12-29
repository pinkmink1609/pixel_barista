// The 24-hour caffeine chart: a pixel canvas, with HTML labels around it so the text stays sharp.

import { brokenTicks } from './model.js';
import { formatAxis, strings } from './strings.js';

// Fixed, so hills can be compared from pour to pour. A higher curve runs off the top.
const MAX_MG = 240;
const PLOT_HEIGHT = 100;
const TICK_WIDTH = 2;
const SCALE = 2; // screen pixels per canvas pixel, same as in style.css
const HOURS_PER_LABEL = 4;

// Rounds down, so 59 mg is drawn under the 60 line and 36 mg over the 35 line.
const yOf = (mg) => PLOT_HEIGHT - 1 - Math.floor((mg * PLOT_HEIGHT) / MAX_MG);

// `amounts` is the main curve, red where it breaks the order unless `checked` is false.
// `forecast` is a second, dimmer curve, or null.
export function createChart({ customer, rules, amounts, checked = true, forecast = null }) {
  const levels = [
    { mg: customer.jitterMg ?? rules.jitterMg, name: strings.chart.jitters, color: 'red' },
    { mg: rules.sharpMg, name: strings.chart.sharp, color: 'amber' },
    { mg: rules.sleepMg, name: strings.chart.sleep, color: 'blue' },
  ];

  const canvas = document.createElement('canvas');
  canvas.width = amounts.length * TICK_WIDTH;
  canvas.height = PLOT_HEIGHT + 1;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', strings.chart.label);
  const broken = checked ? brokenTicks(amounts, customer, rules) : [];
  paint(canvas, { customer, rules, amounts, broken, forecast, levels });

  const chart = document.createElement('div');
  chart.className = 'chart';
  chart.append(canvas);

  for (const { mg, name, color } of levels) {
    chart.append(label('mg', color, mg, { top: yOf(mg) * SCALE }));
    chart.append(label('level', color, name, { top: yOf(mg) * SCALE }));
  }
  const ticksPerHour = 60 / rules.tickMinutes;
  for (let hours = 0; hours <= rules.hours; hours += HOURS_PER_LABEL) {
    const left = hours * ticksPerHour * TICK_WIDTH * SCALE;
    chart.append(label('hour', 'cream', formatAxis(customer.arrivesHour + hours), { left }));
  }
  return chart;
}

function label(kind, color, text, position) {
  const span = document.createElement('span');
  span.className = `chart-${kind}`;
  span.style.color = `var(--${color})`;
  for (const [side, px] of Object.entries(position)) span.style.setProperty(`--${side}`, `${px}px`);
  span.textContent = text;
  return span;
}

function paint(canvas, { customer, rules, amounts, broken, forecast, levels }) {
  const ctx = canvas.getContext('2d');
  const palette = getComputedStyle(document.documentElement);
  const fill = (color, x, y, w, h) => {
    ctx.fillStyle = palette.getPropertyValue(`--${color}`);
    ctx.fillRect(x, y, w, h);
  };
  const width = canvas.width;
  const xOf = (hours) => ((hours * 60) / rules.tickMinutes) * TICK_WIDTH;
  const jitterMg = levels[0].mg;

  fill('outline', 0, 0, width, canvas.height);
  for (let hours = 0; hours <= rules.hours; hours += HOURS_PER_LABEL) {
    for (let y = 0; y < PLOT_HEIGHT; y += 4) fill('dusk', xOf(hours), y, 1, 1);
  }
  fill('dusk', 0, PLOT_HEIGHT, width, 1);

  // Dots instead of a see-through colour: the palette has no blends.
  const zone = (color, fromHours, toHours, top, bottom) => {
    for (let y = top; y < bottom; y += 2) {
      for (let x = xOf(fromHours); x < xOf(toHours) + TICK_WIDTH; x++) {
        if ((x + y) % 4 === 0) fill(color, x, y, 1, 1);
      }
    }
  };
  if (customer.sharp) {
    // Stops at the jitter line, because more than that is not what they asked for.
    zone('amber', customer.sharp.from, customer.sharp.to, yOf(jitterMg), yOf(rules.sharpMg));
  }
  if (customer.asleepBy !== null) {
    zone('blue', customer.asleepBy, rules.hours, yOf(rules.sleepMg), PLOT_HEIGHT);
  }

  for (const { mg, color } of levels) {
    for (let x = 0; x < width; x += 4) fill(color, x, yOf(mg), 2, 1);
  }

  const curve = (points, thickness, colorAt) => {
    let previous = yOf(points[0]);
    points.forEach((mg, tick) => {
      const y = yOf(mg);
      const top = Math.min(y, previous);
      const bottom = Math.max(y, previous);
      // One flat step per tick, plus the riser that joins it to the step before.
      fill(colorAt(tick), tick * TICK_WIDTH, top, 1, bottom - top + thickness);
      fill(colorAt(tick), tick * TICK_WIDTH, y, TICK_WIDTH, thickness);
      previous = y;
    });
  };
  if (forecast) curve(forecast, 1, () => 'green');
  curve(amounts, 2, (tick) => (broken[tick] ? 'red' : 'mint'));
}
