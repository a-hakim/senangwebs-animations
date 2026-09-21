/*! senangwebs-animations v1.2.1 | MIT License | https://github.com/a-hakim/senangwebs-animations */
(function webpackUniversalModuleDefinition(root, factory) {
	if(typeof exports === 'object' && typeof module === 'object')
		module.exports = factory();
	else if(typeof define === 'function' && define.amd)
		define([], factory);
	else if(typeof exports === 'object')
		exports["SWA"] = factory();
	else
		root["SWA"] = factory();
})(this, () => {
return /******/ (() => { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ "./src/js/swa.js"
/*!***********************!*\
  !*** ./src/js/swa.js ***!
  \***********************/
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != _typeof(t) || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
// SenangWebs Animations (swa.js)

(function (global) {
  var SWA = {
    config: {
      offset: 120,
      duration: 600,
      easing: 'ease-out',
      once: true,
      mirror: false,
      anchorPlacement: 'top-bottom',
      disabled: false,
      respectReducedMotion: true
    },
    activeOverflowAnimations: 0,
    // Counter for overflow-causing animations
    overflowBodyClass: 'swa-body-overflow-hidden',
    // CSS class to add to body
    initClass: 'swa-init',
    // Class added to <html> to gate initial hiding
    init: function init() {
      var _this = this;
      var options = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {};
      // Re-initialization: tear down previous observers/timers first
      if (this._initialized) this.destroy();
      this.config = _objectSpread(_objectSpread({}, this.config), options);

      // Respect prefers-reduced-motion unless explicitly overridden
      if (this.config.respectReducedMotion && options.disabled === undefined && typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
        this.elements.forEach(function (el) {
          return _this.observeElement(el);
        });
      }
      this._initialized = true;
      return this;
    },
    // --- Parsing helpers (0 is a valid value; booleans honor explicit "false") ---
    parseNumber: function parseNumber(value, fallback) {
      var n = parseFloat(value);
      return Number.isFinite(n) ? n : fallback;
    },
    parseBool: function parseBool(value, fallback) {
      if (value === '') return true; // bare attribute counts as true
      if (value === undefined || value === null) return fallback;
      return value === 'true' || value === true;
    },
    // Helper function to check if animation might cause overflow
    isOverflowAnimation: function isOverflowAnimation(animationName) {
      return animationName && (animationName.includes('left') || animationName.includes('right') || animationName.includes('zoom-out'));
    },
    // Whether the element should reset/replay (mirror or once:false)
    isRepeatable: function isRepeatable(el) {
      var opts = el.hasAttribute('data-swa-group') ? this.getGroupOptions(el) : this.getElementOptions(el);
      return opts.mirror || !opts.once;
    },
    // Inject CSS rule into the head
    injectOverflowStyle: function injectOverflowStyle() {
      if (document.getElementById(this._styleId)) return; // Avoid duplicate injection

      var css = "body.".concat(this.overflowBodyClass, " { overflow-x: hidden !important; }");
      var head = document.head || document.getElementsByTagName('head')[0];
      var style = document.createElement('style');
      style.id = this._styleId;
      style.appendChild(document.createTextNode(css));
      head.appendChild(style);
    },
    // --- Observer lifecycle ---
    // Map anchorPlacement + offset to an IntersectionObserver rootMargin.
    // Semantics: trigger when the element anchor has scrolled `offset` px
    // past the viewport anchor line. Distance is clamped to the viewport.
    getTriggerDistance: function getTriggerDistance(el, offset, anchorPlacement) {
      var vh = global.innerHeight || document.documentElement.clientHeight || 0;
      var parts = String(anchorPlacement || 'top-bottom').split('-');
      var elAnchor = parts[0] || 'top';
      var viewAnchor = parts[1] || 'bottom';
      var d;
      if (viewAnchor === 'top') d = vh - offset;else if (viewAnchor === 'center') d = vh / 2 + offset;else d = offset;
      if (elAnchor === 'center' || elAnchor === 'bottom') {
        var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : {
          height: 0
        };
        d -= elAnchor === 'center' ? rect.height / 2 : rect.height;
      }
      return Math.min(Math.max(d, 0), vh);
    },
    computeRootMargin: function computeRootMargin(el) {
      var opts = el.hasAttribute('data-swa-group') ? this.getGroupOptions(el) : this.getElementOptions(el);
      var d = this.getTriggerDistance(el, opts.offset, opts.anchorPlacement);
      return "0px 0px -".concat(d, "px 0px");
    },
    createObserver: function createObserver(rootMargin) {
      var _this2 = this;
      return new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var el = entry.target;
          if (_this2.config.disabled) return;
          if (entry.isIntersecting) {
            _this2.addWillChange(el);
            var raf = requestAnimationFrame(function () {
              delete el._swaRaf;
              _this2.animateElement(el);
            });
            el._swaRaf = raf;
            var repeat = _this2.isRepeatable(el);
            if (!repeat) {
              var obs = _this2._elementObservers.get(el);
              if (obs) obs.unobserve(el);
              _this2._elementObservers["delete"](el);
            }
          } else if (_this2.isRepeatable(el) && el.dataset.swaAnimated === 'true') {
            _this2.resetElement(el);
          }
        });
      }, {
        threshold: 0,
        rootMargin: rootMargin
      });
    },
    observeElement: function observeElement(el) {
      var rootMargin = this.computeRootMargin(el);
      var observer = this._observers.get(rootMargin);
      if (!observer) {
        observer = this.createObserver(rootMargin);
        this._observers.set(rootMargin, observer);
      }
      observer.observe(el);
      this._elementObservers.set(el, observer);
    },
    // Re-scan the DOM for new [data-swa] / [data-swa-group] elements
    refresh: function refresh() {
      var _this3 = this;
      this.elements = Array.from(document.querySelectorAll('[data-swa], [data-swa-group]'));
      if (this.config.disabled) {
        this.applyDisabledToAll();
      } else {
        this.elements.forEach(function (el) {
          if (!_this3._elementObservers.has(el)) _this3.observeElement(el);
        });
      }
      return this;
    },
    // Tear down observers, timers, and injected styles; restore elements
    destroy: function destroy() {
      var _this4 = this;
      if (this._observers) {
        this._observers.forEach(function (observer) {
          return observer.disconnect();
        });
        this._observers = new Map();
      }
      (this.elements || []).forEach(function (el) {
        _this4.clearPending(el);
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach(function (child) {
            _this4.clearPending(child);
            _this4.clearInlineStyles(child);
          });
        }
        _this4.clearInlineStyles(el);
      });
      document.body.classList.remove(this.overflowBodyClass);
      this.activeOverflowAnimations = 0;
      var style = document.getElementById(this._styleId);
      if (style && style.parentNode) style.parentNode.removeChild(style);
      document.documentElement.classList.remove(this.initClass);
      this._elementObservers = new WeakMap();
      this.elements = [];
      this._initialized = false;
    },
    clearInlineStyles: function clearInlineStyles(el) {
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
    clearPending: function clearPending(el) {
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
    settleOverflow: function settleOverflow(el) {
      if (el.dataset.swaCausedOverflow === 'true') {
        delete el.dataset.swaCausedOverflow;
        this.activeOverflowAnimations = Math.max(0, this.activeOverflowAnimations - 1);
        if (this.activeOverflowAnimations === 0) {
          document.body.classList.remove(this.overflowBodyClass);
        }
      }
    },
    animateElement: function animateElement(el) {
      if (el.hasAttribute('data-swa-group')) {
        this.animateGroup(el);
      } else {
        this.applySingleAnimation(el);
      }
    },
    animateGroup: function animateGroup(groupEl) {
      var _this5 = this;
      var groupOptions = this.getGroupOptions(groupEl);
      var groupType = groupEl.getAttribute('data-swa-group-type') || 'simultaneous';
      var groupAnimation = groupEl.getAttribute('data-swa-group');
      var intervalDuration = this.parseNumber(groupEl.getAttribute('data-swa-group-interval-duration'), 0);
      var children = Array.from(groupEl.children);
      children.forEach(function (child, index) {
        var childDelay = groupType === 'sequence' ? index * intervalDuration : 0;
        var childAnimation = child.getAttribute('data-swa') || groupAnimation;
        if (_this5.config.disabled) {
          _this5.applyDisabledState(child);
        } else {
          _this5.applySingleAnimation(child, _objectSpread(_objectSpread({}, groupOptions), {}, {
            animation: childAnimation,
            delay: groupOptions.delay + childDelay,
            _originalAnimationName: childAnimation
          }));
        }
      });
      groupEl.dataset.swaAnimated = 'true';
    },
    applyDisabledState: function applyDisabledState(el) {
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
    revealElement: function revealElement(el) {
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
    applySingleAnimation: function applySingleAnimation(el) {
      var _this6 = this;
      var options = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};
      if (this.config.disabled) {
        this.applyDisabledState(el);
        return;
      }

      // Settle any pending run (timer/rAF/overflow) before starting a new one
      this.clearPending(el);
      var elOptions = this.getElementOptions(el);
      var finalOptions = _objectSpread(_objectSpread({}, elOptions), options);
      var animationName = finalOptions.animation || el.dataset.swa;
      var originalAnimationName = finalOptions._originalAnimationName || animationName;

      // No animation defined: reveal immediately so the element is never stuck hidden
      if (!animationName) {
        this.revealElement(el);
        return;
      }

      // mirror:true implies repeatable, regardless of once
      var playsOnce = finalOptions.once && !finalOptions.mirror;
      if (playsOnce && el.dataset.swaAnimated === 'true') {
        this.removeWillChange(el);
        return;
      }

      // Restart the CSS animation if it already ran (same animationName
      // assignment would otherwise be a no-op)
      if (el.dataset.swaAnimated === 'true' || el.style.animationName && el.style.animationName !== 'none') {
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
      el.style.animationDelay = "".concat(finalOptions.delay, "ms");
      el.style.animationDuration = "".concat(finalOptions.duration, "ms");
      el.style.animationTimingFunction = finalOptions.easing;
      el.style.animationFillMode = 'both';
      el.style.animationName = animationName;
      el.dataset.swaAnimated = 'true';
      var totalDuration = finalOptions.duration + finalOptions.delay;
      el._swaTimer = setTimeout(function () {
        delete el._swaTimer;
        if (el.dataset.swaAnimated === 'true') {
          _this6.removeWillChange(el);
          _this6.settleOverflow(el);
        }
      }, totalDuration);
    },
    resetElement: function resetElement(el) {
      var _this7 = this;
      var resetTarget = function resetTarget(element) {
        _this7.clearPending(element);
        element.style.animationName = 'none';
        element.style.animationDelay = '';
        element.style.animationDuration = '';
        element.style.animationTimingFunction = '';
        element.style.animationFillMode = '';
        _this7.removeWillChange(element);
        element.dataset.swaAnimated = 'false';
        element.offsetHeight; // Trigger reflow
      };
      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach(function (child) {
          return resetTarget(child);
        });
        el.dataset.swaAnimated = 'false';
      } else {
        resetTarget(el);
      }
    },
    // --- Helper functions for will-change ---
    addWillChange: function addWillChange(el) {
      var applyWillChange = function applyWillChange(element) {
        if (!element.style.willChange) {
          element.style.willChange = 'transform, opacity';
        }
      };
      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach(function (child) {
          return applyWillChange(child);
        });
      } else {
        applyWillChange(el);
      }
    },
    removeWillChange: function removeWillChange(el) {
      var clearWillChange = function clearWillChange(element) {
        element.style.willChange = '';
      };
      if (el.hasAttribute('data-swa-group')) {
        Array.from(el.children).forEach(function (child) {
          return clearWillChange(child);
        });
      } else {
        clearWillChange(el);
      }
    },
    // --- End Helper functions ---
    applyDisabledToAll: function applyDisabledToAll() {
      var _this8 = this;
      this.elements.forEach(function (el) {
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach(function (child) {
            return _this8.applyDisabledState(child);
          });
          el.dataset.swaAnimated = 'true';
        } else {
          _this8.applyDisabledState(el);
        }
      });
    },
    getElementOptions: function getElementOptions(el) {
      return {
        animation: el.dataset.swa,
        offset: this.parseNumber(el.dataset.swaOffset, this.config.offset),
        delay: this.parseNumber(el.dataset.swaDelay, 0),
        duration: this.parseNumber(el.dataset.swaDuration, this.config.duration),
        easing: el.dataset.swaEasing || this.config.easing,
        mirror: this.parseBool(el.dataset.swaMirror, this.config.mirror),
        once: this.parseBool(el.dataset.swaOnce, this.config.once),
        anchorPlacement: el.dataset.swaAnchorPlacement || this.config.anchorPlacement
      };
    },
    getGroupOptions: function getGroupOptions(groupEl) {
      return {
        animation: groupEl.dataset.swaGroup,
        offset: this.parseNumber(groupEl.dataset.swaGroupOffset, this.config.offset),
        delay: this.parseNumber(groupEl.dataset.swaGroupDelay, 0),
        duration: this.parseNumber(groupEl.dataset.swaGroupDuration, this.config.duration),
        easing: groupEl.dataset.swaGroupEasing || this.config.easing,
        mirror: this.parseBool(groupEl.dataset.swaGroupMirror, this.config.mirror),
        once: this.parseBool(groupEl.dataset.swaGroupOnce, this.config.once),
        anchorPlacement: groupEl.dataset.swaGroupAnchorPlacement || this.config.anchorPlacement
      };
    },
    resolveSelector: function resolveSelector(selector) {
      if (selector === undefined || selector === null) return [];
      if (typeof selector === 'string') {
        if (selector.startsWith('#')) {
          var el = document.getElementById(selector.substring(1));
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
    play: function play(selector) {
      var _this9 = this;
      this.resolveSelector(selector).forEach(function (el) {
        if (el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group')) {
          _this9.addWillChange(el);
          var raf = requestAnimationFrame(function () {
            delete el._swaRaf;
            var originalDisabled = _this9.config.disabled;
            _this9.config.disabled = false;
            _this9.animateElement(el);
            _this9.config.disabled = originalDisabled;
          });
          el._swaRaf = raf;
        }
      });
    },
    stop: function stop(selector) {
      var _this0 = this;
      this.resolveSelector(selector).forEach(function (el) {
        if (el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group')) {
          _this0.resetElement(el);
        }
      });
    },
    // Immediately show elements in their final state (no animation)
    reset: function reset(selector) {
      var _this1 = this;
      this.resolveSelector(selector).forEach(function (el) {
        if (!(el.hasAttribute('data-swa') || el.hasAttribute('data-swa-group'))) return;
        _this1.resetElement(el);
        if (el.hasAttribute('data-swa-group')) {
          Array.from(el.children).forEach(function (child) {
            return _this1.revealElement(child);
          });
        } else {
          _this1.revealElement(el);
        }
      });
    }
  };

  // Always expose the global, plus CommonJS/AMD exports when available
  /* eslint-disable no-undef */
  global.SWA = SWA;
  if (( false ? 0 : _typeof(module)) === 'object' && module.exports) {
    module.exports = SWA;
  } else if (true) {
    !(__WEBPACK_AMD_DEFINE_RESULT__ = (function () {
      return SWA;
    }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
  }
  /* eslint-enable no-undef */
})(typeof window !== 'undefined' ? window : this);

/***/ },

/***/ "./src/css/swa.css"
/*!*************************!*\
  !*** ./src/css/swa.css ***!
  \*************************/
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

"use strict";
__webpack_require__.r(__webpack_exports__);
// extracted by mini-css-extract-plugin


/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			id: moduleId,
/******/ 			loaded: false,
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			var e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Flag the module as loaded
/******/ 		module.loaded = true;
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/node module decorator */
/******/ 	(() => {
/******/ 		__webpack_require__.nmd = (module) => {
/******/ 			module.paths = [];
/******/ 			if (!module.children) module.children = [];
/******/ 			return module;
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	__webpack_require__("./src/css/swa.css");
/******/ 	// This entry module is referenced by other modules so it can't be inlined
/******/ 	var __webpack_exports__ = __webpack_require__("./src/js/swa.js");
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
});
//# sourceMappingURL=swa.js.map