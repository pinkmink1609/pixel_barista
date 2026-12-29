import { test } from 'node:test';
import assert from 'node:assert/strict';

import rules from '../data/rules.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };

// judge() cuts the curve by tick index, and slice() silently rounds 48.4 down to 48.
// Past the last tick it finds nothing to check, and the line counts as met.
test('every customer time falls on a tick of the curve', () => {
  const lastTick = (rules.hours * 60) / rules.tickMinutes;
  for (const { id, sharp, asleepBy } of customers) {
    const times = { 'sharp.from': sharp?.from, 'sharp.to': sharp?.to, asleepBy };
    for (const [field, hours] of Object.entries(times)) {
      if (hours == null) continue;
      const tick = (hours * 60) / rules.tickMinutes;
      assert.ok(
        Number.isInteger(tick) && tick >= 0 && tick <= lastTick,
        `${id}: ${field} is ${hours} h, not on a ${rules.tickMinutes}-minute tick`,
      );
    }
  }
});
