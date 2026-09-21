// SenangWebs Animations (swa.js)

(function (global) {
  const SWA = {
    config: {
      offset: 120,
      duration: 600,
      easing: 'ease-out',
      once: true,
      mirror: false,
      anchorPlacement: 'top-bottom',
      disabled: false,
      respectReducedMotion: true,
    },
    activeOverflowAnimations: 0, // Counter for overflow-causing animations
    overflowBodyClass: 'swa-body-overflow-hidden', // CSS class to add to body
    initClass: 'swa-init', // Class added to <html> to gate initial hiding

    init(options = {}) {
      // Re-initialization: tear down previous observers/timers first
      if (this._initialized) this.destroy();

      this.config = { ...this.config, ...options };

      // Respect prefers-reduced-motion unless explicitly overridden
      if (
        this.config.respectReducedMotion &&
        options.disabled === undefined &&
        typeof global.matchMedia === 'function' &&
        global.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        this.config.disabled = true;
      }

      this.elements = Array.from(document.querySelectorAll('[data-swa], [data-swa-group]'));
      this._observers = new Map(); // rootMargin -> IntersectionObserver
      this._elementObservers = new WeakMap(); // element -> its observer
      this._styleId = 'swa-overflow-style';

      this.injectOverflowStyle();
      // Gate CSS hiding behind this class so content stays visible if JS fails
      document.documentElement.classList.add(this.initClass);

      if (this.config.disabled) {
        this.applyDisabledToAll();
      } else {
        this.elements.forEach((el) => this.observeElement(el));
      }

      this._initialized = true;
      return this;
    },

    // --- Parsing helpers (0 is a valid value; booleans honor explicit "false") ---
    parseNumber(value, fallback) {
      const n = parseFloat(value);
      return Number.isFinite(n) ? n : fallback;
    },
    parseBool(value, fallback) {
      if (value === '') return true; // bare attribute counts as true
      if (value === undefined || value === null) return fallback;
      return value === 'true' || value === true;
    },

    // Helper function to check if animation might cause overflow
    isOverflowAnimation(animationName) {
      return animationName && (animationName.includes('left') || animationName.includes('right') || animationName.includes('zoom-out'));
    },

    // Whether the element should reset/replay (mirror or once:false)
    isRepeatable(el) {
      const opts = el.hasAttribute('data-swa-group') ? this.getGroupOptions(el) : this.getElementOptions(el);
      return opts.mirror || !opts.once;
    },

    // Inject CSS rule into the head
    injectOverflowStyle() {
      if (document.getElementById(this._styleId)) return; // Avoid duplicate injection

      const css = `body.${this.overflowBodyClass} { overflow-x: hidden !important; }`;
      const head = document.head || document.getElementsByTagName('head')[0];
      const style = document.createElement('style');
      style.id = this._styleId;
      style.appendChild(document.createTextNode(css));
      head.appendChild(style);
    },

    // --- Observer lifecycle ---
    // Map anchorPlacement + offset to an IntersectionObserver rootMargin.
    // Semantics: trigger when the element anchor has scrolled `offset` px
    // past the viewport anchor line. Distance is clamped to the viewport.
    getTriggerDistance(el, offset, anchorPlacement) {
      const vh = global.innerHeight || document.documentElement.clientHeight || 0;
      const parts = String(anchorPlacement || 'top-bottom').split('-');
      const elAnchor = parts[0] || 'top';
      const viewAnchor = parts[1] || 'bottom';

      let d;
      if (viewAnchor === 'top') d = vh - offset;
      else if (viewAnchor === 'center') d = vh / 2 + offset;
      else d = offset;

      if (elAnchor === 'center' || elAnchor === 'bottom') {
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { height: 0 };
        d -= elAnchor === 'center' ? rect.height / 2 : rect.height;
      }

      return Math.min(Math.max(d, 0), vh);
    },

    computeRootMargin(el) {
      const opts = el.hasAttribute('data-swa-group') ? this.getGroupOptions(el) : this.getElementOptions(el);
      const d = this.getTriggerDistance(el, opts.offset, opts.anchorPlacement);
      return `0px 0px -${d}px 0px`;
    },

    createObserver(rootMargin) {
      return new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (this.config.disabled) return;

          if (entry.isIntersecting) {
            this.addWillChange(el);
            const raf = requestAnimationFrame(() => {
              delete el._swaRaf;
              this.animateElement(el);
            });
            el._swaRaf = raf;
            const repeat = this.isRepeatable(el);
            if (!repeat) {
              const obs = this._elementObservers.get(el);
              if (obs) obs.unobserve(el);
              this._elementObservers.delete(el);
            }
          } else if (this.isRepeatable(el) && el.dataset.swaAnimated === 'true') {
            this.resetElement(el);
          }
        });
      }, {
        threshold: 0,
        rootMargin,
      });
    },

    observeElement(el) {
      const rootMargin = this.computeRootMargin(el);
      let observer = this._observers.get(rootMargin);
      if (!observer) {
        observer = this.createObserver(rootMargin);
        this._observers.set(rootMargin, observer);
      }
      observer.observe(el);
      this._elementObservers.set(el, observer);
    },

    // Re-scan the DOM for new [data-swa] / [data-swa-group] elements
    refresh() {
      this.elements = Array.from(document.querySelectorAll('[data-swa], [data-swa-group]'));
      if (this.config.disabled) {
        this.applyDisabledToAll();
      } else {
        this.elements.forEach((el) => {
          if (!this._elementObservers.has(el)) this.observeElement(el);
        });
      }
      return this;
    },

    // Tear down observers, timers, and injected styles; restore elements
    destroy() {
      if (this._observers) {
        this._observers.forEach((observer) => observer.disconnect());
        this._observers = new Map();
      }
      (this.elements || []).forEach((el) => {
        this.clearPending(el);
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach((child) => {
            this.clearPending(child);
            this.clearInlineStyles(child);
          });
        }
        this.clearInlineStyles(el);
      });
      document.body.classList.remove(this.overflowBodyClass);
      this.activeOverflowAnimations = 0;
      const style = document.getElementById(this._styleId);
      if (style && style.parentNode) style.parentNode.removeChild(style);
      document.documentElement.classList.remove(this.initClass);
      this._elementObservers = new WeakMap();
      this.elements = [];
      this._initialized = false;
    },

    clearInlineStyles(el) {
      el.style.animationName = '';
      el.style.animationDelay = '';
      el.style.animationDuration = '';
      el.style.animationTimingFunction = '';
      el.style.animationFillMode = '';
      el.style.opacity = '';
      el.style.transform = '';
      el.style.willChange = '';
      delete el.dataset.swaAnimated;
      delete el.dataset.swaCausedOverflow;
    },

    // Cancel a pending rAF + cleanup timer, and settle overflow accounting
    clearPending(el) {
      if (el._swaRaf) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(el._swaRaf);
        delete el._swaRaf;
      }
      if (el._swaTimer) {
        clearTimeout(el._swaTimer);
        delete el._swaTimer;
      }
      this.settleOverflow(el);
    },

    // Decrement overflow counter if this element contributed to it
    settleOverflow(el) {
      if (el.dataset.swaCausedOverflow === 'true') {
        delete el.dataset.swaCausedOverflow;
        this.activeOverflowAnimations = Math.max(0, this.activeOverflowAnimations - 1);
        if (this.activeOverflowAnimations === 0) {
          document.body.classList.remove(this.overflowBodyClass);
        }
      }
    },

    animateElement(el) {
      if (el.hasAttribute('data-swa-group')) {
        this.animateGroup(el);
      } else {
        this.applySingleAnimation(el);
      }
    },

    animateGroup(groupEl) {
      const groupOptions = this.getGroupOptions(groupEl);
      const groupType = groupEl.getAttribute('data-swa-group-type') || 'simultaneous';
      const groupAnimation = groupEl.getAttribute('data-swa-group');
      const intervalDuration = this.parseNumber(groupEl.getAttribute('data-swa-group-interval-duration'), 0);

      const children = Array.from(groupEl.children);

      children.forEach((child, index) => {
        const childDelay = groupType === 'sequence' ? index * intervalDuration : 0;
        const childAnimation = child.getAttribute('data-swa') || groupAnimation;

        if (this.config.disabled) {
          this.applyDisabledState(child);
        } else {
          this.applySingleAnimation(child, {
            ...groupOptions,
            animation: childAnimation,
            delay: groupOptions.delay + childDelay,
            _originalAnimationName: childAnimation,
          });
        }
      });

      groupEl.dataset.swaAnimated = 'true';
    },

    applyDisabledState(el) {
      this.clearPending(el);
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.animationName = 'none';
      el.style.animationDelay = '';
      el.style.animationDuration = '';
      el.style.animationTimingFunction = '';
      el.style.animationFillMode = '';
      el.dataset.swaAnimated = 'true';
      this.removeWillChange(el);
    },

    // Immediately show the element in its final (post-animation) state
    revealElement(el) {
      this.clearPending(el);
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.animationName = 'none';
      el.style.animationDelay = '';
      el.style.animationDuration = '';
      el.style.animationTimingFunction = '';
      el.style.animationFillMode = '';
      el.dataset.swaAnimated = 'true';
      this.removeWillChange(el);
    },

    applySingleAnimation(el, options = {}) {
      if (this.config.disabled) {
        this.applyDisabledState(el);
        return;
      }

      // Settle any pending run (timer/rAF/overflow) before starting a new one
      this.clearPending(el);

      const elOptions = this.getElementOptions(el);
      const finalOptions = { ...elOptions, ...options };
      const animationName = finalOptions.animation || el.dataset.swa;
      const originalAnimationName = finalOptions._originalAnimationName || animationName;

      // No animation defined: reveal immediately so the element is never stuck hidden
      if (!animationName) {
        this.revealElement(el);
        return;
      }

      // mirror:true implies repeatable, regardless of once
      const playsOnce = finalOptions.once && !finalOptions.mirror;
      if (playsOnce && el.dataset.swaAnimated === 'true') {
        this.removeWillChange(el);
        return;
      }

      // Restart the CSS animation if it already ran (same animationName
      // assignment would otherwise be a no-op)
      if (el.dataset.swaAnimated === 'true' || (el.style.animationName && el.style.animationName !== 'none')) {
        el.style.animationName = 'none';
        void el.offsetHeight; // force reflow so the animation restarts
      }

      // Manage overflow class
      if (this.isOverflowAnimation(originalAnimationName)) {
        if (this.activeOverflowAnimations === 0) {
          document.body.classList.add(this.overflowBodyClass);
        }
        this.activeOverflowAnimations++;
        el.dataset.swaCausedOverflow = 'true';
      }

      // Apply animation styles
      el.style.animationDelay = `${finalOptions.delay}ms`;
      el.style.animationDuration = `${finalOptions.duration}ms`;
      el.style.animationTimingFunction = finalOptions.easing;
      el.style.animationFillMode = 'both';
      el.style.animationName = animationName;

      el.dataset.swaAnimated = 'true';

      const totalDuration = finalOptions.duration + finalOptions.delay;
      el._swaTimer = setTimeout(() => {
        delete el._swaTimer;
        if (el.dataset.swaAnimated === 'true') {
          this.removeWillChange(el);
          this.settleOverflow(el);
        }
      }, totalDuration);
    },

    resetElement(el) {
      const resetTarget = (element) => {
        this.clearPending(element);
        element.style.animationName = 'none';
        element.style.animationDelay = '';
        element.style.animationDuration = '';
        element.style.animationTimingFunction = '';
        element.style.animationFillMode = '';
        this.removeWillChange(element);
        element.dataset.swaAnimated = 'false';
        element.offsetHeight; // Trigger reflow
      };

      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach((child) => resetTarget(child));
        el.dataset.swaAnimated = 'false';
      } else {
        resetTarget(el);
      }
    },

    // --- Helper functions for will-change ---
    addWillChange(el) {
      const applyWillChange = (element) => {
        if (!element.style.willChange) {
          element.style.willChange = 'transform, opacity';
        }
      };
      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach((child) => applyWillChange(child));
      } else {
        applyWillChange(el);
      }
    },
    removeWillChange(el) {
      const clearWillChange = (element) => {
        element.style.willChange = '';
      };
      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach((child) => clearWillChange(child));
      } else {
        clearWillChange(el);
      }
    },
    // --- End Helper functions ---

    applyDisabledToAll() {
      this.elements.forEach((el) => {
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach((child) => this.applyDisabledState(child));
          el.dataset.swaAnimated = 'true';
        } else {
          this.applyDisabledState(el);
        }
      });
    },

    getElementOptions(el) {
      return {
        animation: el.dataset.swa,
        offset: this.parseNumber(el.dataset.swaOffset, this.config.offset),
        delay: this.parseNumber(el.dataset.swaDelay, 0),
        duration: this.parseNumber(el.dataset.swaDuration, this.config.duration),
        easing: el.dataset.swaEasing || this.config.easing,
        mirror: this.parseBool(el.dataset.swaMirror, this.config.mirror),
        once: this.parseBool(el.dataset.swaOnce, this.config.once),
        anchorPlacement: el.dataset.swaAnchorPlacement || this.config.anchorPlacement,
      };
    },
    getGroupOptions(groupEl) {
      return {
        animation: groupEl.dataset.swaGroup,
        offset: this.parseNumber(groupEl.dataset.swaGroupOffset, this.config.offset),
        delay: this.parseNumber(groupEl.dataset.swaGroupDelay, 0),
        duration: this.parseNumber(groupEl.dataset.swaGroupDuration, this.config.duration),
        easing: groupEl.dataset.swaGroupEasing || this.config.easing,
        mirror: this.parseBool(groupEl.dataset.swaGroupMirror, this.config.mirror),
        once: this.parseBool(groupEl.dataset.swaGroupOnce, this.config.once),
        anchorPlacement: groupEl.dataset.swaGroupAnchorPlacement || this.config.anchorPlacement,
      };
    },

    resolveSelector(selector) {
      if (selector === undefined || selector === null) return [];
      if (typeof selector === 'string') {
        if (selector.startsWith('#')) {
          const el = document.getElementById(selector.substring(1));
          return el ? [el] : [];
        }
        return Array.from(document.querySelectorAll(selector));
      }
      if (selector instanceof NodeList || Array.isArray(selector)) {
        return Array.from(selector).filter(Boolean);
      }
      if (typeof selector.length === 'number') {
        return Array.from(selector).filter(Boolean); // HTMLCollection etc.
      }
      return [selector];
    },

    play(selector) {
      this.resolveSelector(selector).forEach((el) => {
        if (el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group')) {
          this.addWillChange(el);
          const raf = requestAnimationFrame(() => {
            delete el._swaRaf;
            const originalDisabled = this.config.disabled;
            this.config.disabled = false;
            this.animateElement(el);
            this.config.disabled = originalDisabled;
          });
          el._swaRaf = raf;
        }
      });
    },

    stop(selector) {
      this.resolveSelector(selector).forEach((el) => {
        if (el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group')) {
          this.resetElement(el);
        }
      });
    },

    // Immediately show elements in their final state (no animation)
    reset(selector) {
      this.resolveSelector(selector).forEach((el) => {
        if (!(el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group'))) return;
        this.resetElement(el);
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach((child) => this.revealElement(child));
        } else {
          this.revealElement(el);
        }
      });
    },
  };

  // Always expose the global, plus CommonJS/AMD exports when available
  /* eslint-disable no-undef */
  global.SWA = SWA;
  if (typeof module === 'object' && module.exports) {
    module.exports = SWA;
  } else if (typeof define === 'function' && define.amd) {
    define(function () { return SWA; });
  }
  /* eslint-enable no-undef */
})(typeof window !== 'undefined' ? window : this);
