import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/theme.js', import.meta.url), 'utf8');
function setup({images = []} = {}) {
  const listeners = new Map(), timers = new Map(), classes = new Set();
  const loader = {hidden: true};
  let resolveFonts;
  const fonts = new Promise(resolve => { resolveFonts = resolve; });
  let next = 0;
  const listen = (name, callback) => listeners.set(name, callback);
  runInNewContext(source, {
    document: {
      readyState: 'loading', fonts: {ready: fonts},
      documentElement: {dataset: {}, classList: {add: name => classes.add(name), remove: name => classes.delete(name)}},
      getElementById: () => loader,
      querySelectorAll: () => images, addEventListener: listen,
      removeEventListener: (name, callback) => {
        if (listeners.get(name) === callback) listeners.delete(name);
      },
    },
    window: {addEventListener: listen},
    localStorage: {getItem: () => null, removeItem() {}},
    setTimeout: (callback, delay) => { timers.set(++next, {callback, delay}); return next; },
    clearTimeout: id => timers.delete(id),
  });
  return {loader, classes, resolveFonts, emit: (name, event = {}) => listeners.get(name)?.(event),
    run: delay => { for (const [id, timer] of [...timers]) if (timer.delay === delay) { timers.delete(id); timer.callback(); } }};
}

test('the loader waits for pending image decoding', async () => {
  let resolveImage;
  const decoding = new Promise(resolve => { resolveImage = resolve; });
  const page = setup({images: [{decode: () => decoding}]});
  page.emit('DOMContentLoaded'); page.run(180);
  assert.equal(page.loader.hidden, false);
  page.resolveFonts();
  const finished = page.emit('load');
  await Promise.resolve();
  assert.equal(page.loader.hidden, false);
  resolveImage(); await finished;
  assert.equal(page.loader.hidden, true);
});

test('slow initial loads remain covered until load and fonts are ready', async () => {
  const page = setup();
  page.emit('DOMContentLoaded'); page.run(180);
  assert.equal(page.loader.hidden, false);
  assert(page.classes.has('page-is-loading'));
  const finished = page.emit('load');
  assert.equal(page.loader.hidden, false);
  page.resolveFonts(); await finished;
  assert.equal(page.loader.hidden, true);
  assert.equal(page.classes.size, 0);
});

test('fast loads do not reveal the loader and cached pages are restored', async () => {
  const page = setup();
  page.emit('DOMContentLoaded');
  page.resolveFonts(); await page.emit('load'); page.run(180);
  assert.equal(page.loader.hidden, true);
  const cached = setup(); cached.emit('DOMContentLoaded'); cached.run(180);
  cached.emit('pageshow', {persisted: true});
  assert.equal(cached.loader.hidden, true);
});

test('Escape or the fallback timer dismisses the loader while resources are pending', () => {
  const escaped = setup();
  escaped.emit('DOMContentLoaded'); escaped.run(180);
  escaped.emit('keydown', {key: 'Escape'});
  assert.equal(escaped.loader.hidden, true);
  assert.equal(escaped.classes.size, 0);

  const stalled = setup();
  stalled.emit('DOMContentLoaded'); stalled.run(180);
  stalled.run(1500);
  assert.equal(stalled.loader.hidden, true);
  assert.equal(stalled.classes.size, 0);
});
