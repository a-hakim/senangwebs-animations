// Test environment: DOM + IntersectionObserver stub + rAF/timer control.
// Uses jsdom; IntersectionObserver is a controllable fake so tests can
// simulate entries synchronously.

const { JSDOM } = require('jsdom');

function createEnvironment(html) {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${html || ''}</body></html>`, {
    pretendToBeVisual: true,
    url: 'https://example.org/',
    runScripts: 'outside-only',
  });

  const { window } = dom;
  // window.eval runs in the jsdom window context only if the window has its
  // own script context; ensure `window` is resolvable inside evaluated code.
  window.window = window;

  // --- Fake timers for deterministic setTimeout ---
  let now = 0;
  const timers = new Map();
  let timerId = 1;
  window.setTimeout = (fn, ms) => {
    const id = timerId++;
    timers.set(id, { fn, at: now + (ms || 0) });
    return id;
  };
  window.clearTimeout = (id) => timers.delete(id);
  window.advanceTime = (ms) => {
    now += ms;
    for (const [id, t] of [...timers.entries()]) {
      if (t.at <= now) {
        timers.delete(id);
        t.fn();
      }
    }
  };

  // --- rAF: synchronous queue we can flush ---
  const rafQueue = [];
  let rafId = 1;
  window.requestAnimationFrame = (fn) => {
    const id = rafId++;
    rafQueue.push({ id, fn });
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const i = rafQueue.findIndex((r) => r.id === id);
    if (i !== -1) rafQueue.splice(i, 1);
  };
  window.flushRAF = () => {
    const pending = rafQueue.splice(0, rafQueue.length);
    pending.forEach((r) => r.fn());
  };

  // --- IntersectionObserver stub ---
  const observerInstances = [];
  class FakeIntersectionObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options || {};
      this.observed = new Set();
      observerInstances.push(this);
    }
    observe(el) {
      this.observed.add(el);
    }
    unobserve(el) {
      this.observed.delete(el);
    }
    disconnect() {
      this.observed.clear();
    }
    // Simulate viewport entry for an element
    trigger(el, isIntersecting = true) {
      this.callback(
        [{ target: el, isIntersecting }],
        this
      );
    }
    triggerAll(isIntersecting = true) {
      [...this.observed].forEach((el) => this.trigger(el, isIntersecting));
    }
  }
  window.IntersectionObserver = FakeIntersectionObserver;
  window.__observers = observerInstances;

  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q }));

  return { window, dom };
}

module.exports = { createEnvironment };
