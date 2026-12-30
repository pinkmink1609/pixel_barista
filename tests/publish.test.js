import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const isThere = (path) => existsSync(new URL(path, root));

const html = read('index.html');
const css = read('src/style.css');

// The content of a <meta> tag, found by its name or property.
const meta = (key) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)">`))?.[1];

test('the page and its styles name no other site, apart from og:url and og:image', () => {
  const page = html.replace(/<meta property="og:(url|image)" .*>/g, '');
  for (const text of [page, css]) assert.doesNotMatch(text, /\/\/[\w-]+\.\w+/);
});

test('the link preview has everything it needs', () => {
  for (const key of ['description', 'og:title', 'og:description', 'og:image', 'og:url']) {
    assert.ok(meta(key)?.trim(), key);
  }
  assert.equal(meta('og:title'), html.match(/<title>(.*)<\/title>/)[1]);
  assert.equal(meta('og:description'), meta('description'));
  assert.equal(meta('og:image'), `${meta('og:url')}assets/preview.png`);
});

test('the preview picture and the fonts are there, where the page and the styles look for them', () => {
  assert.ok(isThere('assets/preview.png'));
  const preloaded = [...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map(([, path]) => path);
  const declared = [...css.matchAll(/url\("\.\.\/([^"]+)"\)/g)].map(([, path]) => path);
  assert.equal(preloaded.length, 2);
  assert.deepEqual(preloaded, declared);
  for (const path of preloaded) assert.ok(isThere(path), path);
});

test('every relative link and picture in the README points at a file', () => {
  const targets = [...read('README.md').matchAll(/\]\(([^)\s]+)\)/g)].map(([, target]) => target);
  const relative = targets.filter((target) => !/^(https?:|#)/.test(target));
  assert.ok(relative.length > 0);
  for (const path of relative) assert.ok(isThere(path), path);
});
