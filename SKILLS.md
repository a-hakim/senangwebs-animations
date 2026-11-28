---
name: senangwebs-animations
description: Smooth, customizable viewport-entry animations for HTML elements via Intersection Observer with data attributes or JS API.
version: 1.2.1
package: senangwebs-animations
---

# SenangWebs Animations (SWA)

## Quick Reference

- **Purpose**: Scroll-triggered CSS animations as elements enter the viewport
- **Entry**: `src/js/swa.js` → `dist/swa.js` (main/module), `dist/swa.min.js` (CDN), `dist/swa.css`, `dist/swa.min.css`
- **Global**: `SWA`
- **Dependencies**: none
- **Scripts**: `npm run build`, `npm run dev`, `npm test`

## Workflow

Work from the repository root. Read `README.md`, `package.json`, and the source files you will touch before editing. Match existing vanilla JS patterns, the `swa-` CSS prefix, and the dist output conventions.

## HTML Data Attributes

### Element-level
| Attribute | Values | Default |
|---|---|---|
| `data-swa` | `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `fade-up-left`, `fade-up-right`, `fade-down-left`, `fade-down-right`, `flip-up`, `flip-down`, `flip-left`, `flip-right`, `zoom-in`, `zoom-out`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `slide-up-left`, `slide-up-right`, `slide-down-left`, `slide-down-right`, `bounce-in`, `bounce-out` | — |
| `data-swa-offset` | pixels (number) | 120 |
| `data-swa-delay` | ms (number) | 0 |
| `data-swa-duration` | ms (number) | 600 |
| `data-swa-easing` | CSS easing string | `ease-out` |
| `data-swa-mirror` | `"true"` / `"false"` | `false` |
| `data-swa-once` | `"true"` / `"false"` | `true` |
| `data-swa-anchor-placement` | e.g. `"top-center"`, `"center-bottom"` | `"top-bottom"` |

### Group-level
| Attribute | Values |
|---|---|
| `data-swa-group` | animation type for children |
| `data-swa-group-type` | `"simultaneous"` (default) or `"sequence"` |
| `data-swa-group-interval-duration` | ms between items |
| `data-swa-group-offset`, `-delay`, `-duration`, `-easing`, `-mirror`, `-once`, `-anchor-placement` | same as element-level |

## JavaScript API

```js
SWA.init({ offset, duration, easing, once, mirror, anchorPlacement, disabled, respectReducedMotion })
SWA.play(selector | element | NodeList)     // trigger animation (works while disabled)
SWA.stop(selector | element | NodeList)     // reset to initial hidden state, cancels pending rAF/timers
SWA.reset(selector | element | NodeList)    // show final state immediately, no animation
SWA.refresh()                               // re-scan DOM for new [data-swa] elements
SWA.destroy()                               // disconnect observers, clear timers/styles
```

### Behavior Notes

- Elements are hidden via `html.swa-init [data-swa]` only after JS init; content stays visible if the script fails
- `prefers-reduced-motion: reduce` auto-disables animations (CSS `!important` fallback + JS `disabled`)
- `mirror: true` or `once: false` makes elements repeatable (reset on viewport exit, replay on re-entry)
- `once: true` elements are `unobserve`d after triggering (observer no longer tracks them)
- `anchorPlacement` maps to IO `rootMargin`: viewport anchor `bottom` uses offset, `center`/`top` scale by viewport height; element anchor `center`/`bottom` subtract element height
- Same animationName re-assignment forces a reflow restart, so replays actually restart

## Focus Areas

- IntersectionObserver lifecycle, viewport thresholds, batch observation
- Animation CSS class toggling, `will-change` hints, reflow avoidance
- Group sequence timing, interval accumulation, child-level overrides
- `disabled` mode: elements render in final state instantly
- `play()` works even when globally disabled
- Overflow counter (`data-swa-caused-overflow` bookkeeping) must never drift negative

## Implementation Guidance

- Preserve backward compatibility for all documented attributes, export names, CSS classes, and dist filenames
- Keep examples concise and copy-pasteable
- Update README when public API or behavior changes
- Test scroll behavior in desktop and mobile viewports
- When changing trigger/replay/overflow logic, add a test mirroring the observer `trigger`/`flushRAF`/`advanceTime` pattern in `tests/swa.test.js`

## Validation

```bash
npm run build   # required after changes (outputs swa.js dev + swa.min.js prod, both with sourcemaps)
npm test        # node --test tests/ (node:test + jsdom, fake IntersectionObserver in tests/helpers/env.js)
npm run dev     # manual browser verification
```

Ask the user before running any unit tests, including scripts that run them, unless they have already allowed it in this session.
