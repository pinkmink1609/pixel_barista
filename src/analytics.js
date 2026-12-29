// Only the console and window.__events for now. No network and no personal data.
export function track(name, props = {}) {
  window.__events ??= [];
  window.__events.push({ name, props });
  console.log('[event]', name, props);
}
