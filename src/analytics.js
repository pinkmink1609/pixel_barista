// Only the console and window.__events for now. No network and no personal data.
export function track(name, props = {}) {
  window.__events ??= [];
  window.__events.push({ name, props });
  console.log('[event]', name, props);
}

let shiftsStarted = 0;

// Every shift sends this, replays too, so shift_end divided by shift_start is the finish rate.
export function trackShiftStart(night) {
  shiftsStarted += 1;
  track('shift_start', { night, shift: shiftsStarted });
}

export function trackReplay(night) {
  track('replay');
  trackShiftStart(night);
}
