import { test } from 'node:test';
import assert from 'node:assert/strict';

import { trackReplay, trackShiftStart } from '../src/analytics.js';

test('every shift sends shift_start with its night and number, and a replay comes first', (t) => {
  t.mock.method(console, 'log', () => {});
  globalThis.window = {};
  trackShiftStart(1);
  trackReplay(1);
  trackReplay(2);
  assert.deepEqual(window.__events, [
    { name: 'shift_start', props: { night: 1, shift: 1 } },
    { name: 'replay', props: {} },
    { name: 'shift_start', props: { night: 1, shift: 2 } },
    { name: 'replay', props: {} },
    { name: 'shift_start', props: { night: 2, shift: 3 } },
  ]);
});
