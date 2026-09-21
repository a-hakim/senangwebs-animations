const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { createEnvironment } = require('./helpers/env');

const SRC = path.resolve(__dirname, '../src/js/swa.js');

let window, SWA, document;

function load(html) {
  const env = createEnvironment(html);
  window = env.window;
  document = window.document;
  window.eval(require('fs').readFileSync(SRC, 'utf8'));
  SWA = window.SWA;
}

function unload() {
  // jsdom window is discarded per test; nothing to clean in Node globals
}

describe('boolean option parsing', () => {
  beforeEach(() => load('<div data-swa="fade-up" data-swa-once="false" id="a">A</div>'));
  afterEach(unload);

  test('data-swa-once="false" overrides global once:true', () => {
    SWA.init({ once: true });
    const el = document.getElementById('a');
    assert.equal(SWA.getElementOptions(el).once, false);
  });

  test('data-swa-mirror="false" overrides global mirror:true', () => {
    load('<div data-swa="fade-up" data-swa-mirror="false" id="b">B</div>');
    SWA.init({ mirror: true });
    const el = document.getElementById('b');
    assert.equal(SWA.getElementOptions(el).mirror, false);
  });

  test('default falls back to config when attribute missing', () => {
    load('<div data-swa="fade-up" id="c">C</div>');
    SWA.init({ once: false, mirror: true });
    const el = document.getElementById('c');
    assert.equal(SWA.getElementOptions(el).once, false);
    assert.equal(SWA.getElementOptions(el).mirror, true);
  });
});

describe('numeric option parsing (falsy-zero fix)', () => {
  beforeEach(() => load('<div data-swa="fade" data-swa-delay="0" data-swa-offset="0" data-swa-duration="0" id="a">A</div>'));
  afterEach(unload);

  test('zero values are honored, not replaced by defaults', () => {
    SWA.init({});
    const el = document.getElementById('a');
    const o = SWA.getElementOptions(el);
    assert.equal(o.delay, 0);
    assert.equal(o.offset, 0);
    assert.equal(o.duration, 0);
  });
});

describe('once:false replays animation on re-entry', () => {
  beforeEach(() => load('<div data-swa="fade-up" data-swa-once="false" id="a">A</div>'));
  afterEach(unload);

  test('animation restarts when element re-enters viewport', () => {
    SWA.init({});
    const el = document.getElementById('a');
    const obs = window.__observers[window.__observers.length - 1];

    obs.trigger(el, true);
    window.flushRAF();
    assert.equal(el.dataset.swaAnimated, 'true');
    assert.equal(el.style.animationName, 'fade-up');

    // Leave viewport (repeatable -> resets)
    obs.trigger(el, false);
    assert.equal(el.dataset.swaAnimated, 'false');
    assert.equal(el.style.animationName, 'none');

    // Re-enter: animation must be re-applied (previously a no-op bug)
    obs.trigger(el, true);
    window.flushRAF();
    assert.equal(el.dataset.swaAnimated, 'true');
    assert.equal(el.style.animationName, 'fade-up');
  });
});

describe('rAF/stop race', () => {
  beforeEach(() => load('<div data-swa="fade-up" id="a">A</div>'));
  afterEach(unload);

  test('stop() after play() cancels the pending animation', () => {
    SWA.init({});
    const el = document.getElementById('a');

    SWA.play(el);
    SWA.stop(el);
    window.flushRAF(); // pending rAF must have been cancelled

    assert.equal(el.dataset.swaAnimated, 'false');
  });

  test('stop() after scroll-triggered rAF cancels pending animation', () => {
    SWA.init({});
    const el = document.getElementById('a');
    const obs = window.__observers[window.__observers.length - 1];

    obs.trigger(el, true); // queues rAF
    SWA.stop(el);          // cancels it
    window.flushRAF();

    assert.equal(el.dataset.swaAnimated, 'false');
  });
});

describe('overflow accounting', () => {
  beforeEach(() => load(
    '<div data-swa="fade-left" id="a">A</div>' +
    '<div data-swa="fade-right" id="b">B</div>' +
    '<div data-swa="fade" id="c">C</div>'
  ));
  afterEach(unload);

  test('body overflow class added/removed with counter, no negative drift', () => {
    SWA.init({});
    const a = document.getElementById('a');
    const b = document.getElementById('b');
    const c = document.getElementById('c');
    const obs = window.__observers[window.__observers.length - 1];

    obs.triggerAll(true);
    window.flushRAF();

    assert.equal(document.body.classList.contains(SWA.overflowBodyClass), true);
    assert.equal(SWA.activeOverflowAnimations, 2); // a + b, not c

    window.advanceTime(1000); // past duration 600
    assert.equal(SWA.activeOverflowAnimations, 0);
    assert.equal(document.body.classList.contains(SWA.overflowBodyClass), false);
  });

  test('replay does not double-count overflow', () => {
    SWA.init({});
    const a = document.getElementById('a');
    const obs = window.__observers[window.__observers.length - 1];

    obs.trigger(a, true);
    window.flushRAF();
    obs.trigger(a, false); // repeatable? default once:true + no mirror -> not repeatable, stays
    window.flushRAF();
    // manual replay via play()
    SWA.play(a);
    window.flushRAF();
    window.advanceTime(1000);

    assert.equal(SWA.activeOverflowAnimations, 0);
  });
});

describe('no animation name -> reveal instead of stuck-hidden', () => {
  test('child in a bare data-swa-group (no animation defined) gets revealed', () => {
    load('<div data-swa-group id="g"><div>Child1</div></div>');
    SWA.init({});
    const g = document.getElementById('g');
    const obs = window.__observers[window.__observers.length - 1];
    obs.trigger(g, true);
    window.flushRAF();
    const child = g.children[0];
    assert.equal(child.dataset.swaAnimated, 'true');
    assert.equal(child.style.opacity, '1');
    assert.equal(child.style.animationName, 'none');
  });

  test('child with own data-swa overrides group animation', () => {
    load('<div data-swa-group="fade-up" id="g"><div data-swa="zoom-in">Child1</div></div>');
    SWA.init({});
    const g = document.getElementById('g');
    const obs = window.__observers[window.__observers.length - 1];
    obs.trigger(g, true);
    window.flushRAF();
    const child = g.children[0];
    assert.equal(child.style.animationName, 'zoom-in');
  });
});

describe('disabled mode', () => {
  beforeEach(() => load('<div data-swa="fade-up" id="a">A</div><div data-swa-group="fade" id="g"><div>C1</div></div>'));
  afterEach(unload);

  test('disabled:true shows everything immediately, no observer', () => {
    SWA.init({ disabled: true });
    const el = document.getElementById('a');
    assert.equal(el.style.opacity, '1');
    assert.equal(el.dataset.swaAnimated, 'true');
    assert.equal(window.__observers.filter((o) => o.observed.size > 0).length, 0);
  });

  test('play() works while globally disabled', () => {
    SWA.init({ disabled: true });
    const el = document.getElementById('a');
    SWA.play(el);
    window.flushRAF();
    window.advanceTime(1000);
    assert.equal(el.dataset.swaAnimated, 'true');
  });
});

describe('prefers-reduced-motion', () => {
  test('auto-disables when user prefers reduced motion', () => {
    load('<div data-swa="fade-up" id="a">A</div>');
    window.matchMedia = (q) => ({ matches: q.includes('reduce'), media: q });
    SWA.init({});
    const el = document.getElementById('a');
    assert.equal(el.style.opacity, '1');
  });

  test('explicit disabled:false overrides reduced motion', () => {
    load('<div data-swa="fade-up" id="a">A</div>');
    window.matchMedia = (q) => ({ matches: q.includes('reduce'), media: q });
    SWA.init({ disabled: false });
    // observers should exist
    assert.equal(window.__observers.some((o) => o.observed.size > 0), true);
  });
});

describe('observer lifecycle', () => {
  beforeEach(() => load('<div data-swa="fade-up" id="a">A</div>'));
  afterEach(unload);

  test('re-init disconnects previous observers', () => {
    SWA.init({});
    const first = window.__observers[0];
    SWA.init({});
    // first observer should have no observed elements
    assert.equal(first.observed.size, 0);
    assert.equal(window.__observers.length >= 2, true);
  });

  test('non-repeatable elements are unobserved after animation', () => {
    load('<div data-swa="fade-up" id="a">A</div>'); // once:true default
    SWA.init({});
    const el = document.getElementById('a');
    const obs = window.__observers[window.__observers.length - 1];
    obs.trigger(el, true);
    window.flushRAF();
    assert.equal(obs.observed.has(el), false);
  });

  test('destroy() disconnects observers and clears state', () => {
    SWA.init({});
    const el = document.getElementById('a');
    const obs = window.__observers[0];
    obs.trigger(el, true);
    window.flushRAF();
    SWA.destroy();
    assert.equal(obs.observed.size, 0);
    assert.equal(document.documentElement.classList.contains(SWA.initClass), false);
    assert.equal(SWA.activeOverflowAnimations, 0);
  });

  test('refresh() picks up dynamically added elements', () => {
    SWA.init({});
    const div = document.createElement('div');
    div.setAttribute('data-swa', 'fade-up');
    div.id = 'dynamic';
    document.body.appendChild(div);
    SWA.refresh();
    const obs = window.__observers[window.__observers.length - 1];
    assert.equal(obs.observed.has(div), true);
  });
});

describe('anchorPlacement rootMargin mapping', () => {
  beforeEach(() => load('<div data-swa="fade-up" id="a">A</div>'));
  afterEach(unload);

  test('top-bottom with offset 120 maps to -120px bottom margin', () => {
    SWA.init({});
    const obs = window.__observers[window.__observers.length - 1];
    assert.equal(obs.options.rootMargin, '0px 0px -120px 0px');
  });

  test('offset 0 is honored (not default 120)', () => {
    load('<div data-swa="fade-up" data-swa-offset="0" id="a">A</div>');
    SWA.init({});
    const obs = window.__observers[window.__observers.length - 1];
    assert.equal(obs.options.rootMargin, '0px 0px -0px 0px');
  });
});

describe('play/stop/reset API', () => {
  beforeEach(() => load('<div data-swa="fade-up" id="a">A</div><div data-swa="fade" id="b">B</div>'));
  afterEach(unload);

  test('play() with no args does not throw', () => {
    SWA.init({});
    assert.doesNotThrow(() => SWA.play());
    assert.doesNotThrow(() => SWA.stop());
    assert.doesNotThrow(() => SWA.reset());
  });

  test('reset() shows element in final state without replaying', () => {
    SWA.init({});
    const el = document.getElementById('a');
    SWA.reset(el);
    assert.equal(el.style.opacity, '1');
    assert.equal(el.dataset.swaAnimated, 'true');
  });

  test('reset() on group reveals children', () => {
    load('<div data-swa-group="fade" id="g"><div>C1</div><div>C2</div></div>');
    SWA.init({});
    const g = document.getElementById('g');
    SWA.reset(g);
    Array.from(g.children).forEach((c) => {
      assert.equal(c.style.opacity, '1');
      assert.equal(c.dataset.swaAnimated, 'true');
    });
  });

  test('play() accepts NodeList and selector strings', () => {
    SWA.init({});
    assert.doesNotThrow(() => SWA.play('[data-swa]'));
    window.flushRAF();
    assert.doesNotThrow(() => SWA.play(document.querySelectorAll('[data-swa]')));
  });
});

describe('group sequence', () => {
  test('sequential children get incremental delays', () => {
    load('<div data-swa-group="fade" data-swa-group-type="sequence" data-swa-group-interval-duration="200" id="g"><div>C1</div><div>C2</div><div>C3</div></div>');
    SWA.init({});
    const g = document.getElementById('g');
    const obs = window.__observers[window.__observers.length - 1];
    obs.trigger(g, true);
    window.flushRAF();
    const delays = Array.from(g.children).map((c) => c.style.animationDelay);
    assert.deepEqual(delays, ['0ms', '200ms', '400ms']);
  });

  test('group interval duration of 0 is valid', () => {
    load('<div data-swa-group="fade" data-swa-group-type="sequence" data-swa-group-interval-duration="0" id="g"><div>C1</div><div>C2</div></div>');
    SWA.init({});
    const g = document.getElementById('g');
    const obs = window.__observers[window.__observers.length - 1];
    obs.trigger(g, true);
    window.flushRAF();
    // both animate with 0 delay
    Array.from(g.children).forEach((c) => assert.equal(c.style.animationDelay, '0ms'));
  });
});

describe('timer cleanup', () => {
  test('destroy() clears pending timers', () => {
    load('<div data-swa="fade-left" id="a">A</div>');
    SWA.init({});
    const el = document.getElementById('a');
    const obs = window.__observers[0];
    obs.trigger(el, true);
    window.flushRAF();
    assert.equal(SWA.activeOverflowAnimations, 1);
    SWA.destroy(); // must settle overflow even though timer hasn't fired
    assert.equal(SWA.activeOverflowAnimations, 0);
  });
});
