import { test } from 'node:test';
import assert from 'node:assert/strict';

import { trackReplay, trackShiftStart } from '../src/analytics.js';

test('every shift sends shift_start with its number, and a replay comes first', (t) => {
  t.mock.method(console, 'log', () => {});
  globalThis.window = {};
  trackShiftStart();
  trackReplay();
  trackReplay();
  assert.deepEqual(window.__events, [
    { name: 'shift_start', props: { shift: 1 } },
    { name: 'replay', props: {} },
    { name: 'shift_start', props: { shift: 2 } },
    { name: 'replay', props: {} },
    { name: 'shift_start', props: { shift: 3 } },
  ]);
});
