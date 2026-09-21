# SenangWebs Animations (SWA)

SenangWebs Animations (SWA) is a lightweight JavaScript library that enables smooth, customizable animations for HTML elements as they enter the viewport during scrolling. With minimal setup, you can add engaging animations to your web pages, enhancing the user experience.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE.md)

## Features

- Easy to integrate with existing projects
- Supports various animation types: fade, flip, zoom, slide, and bounce
- Customizable animation parameters via data attributes
- Group animations with simultaneous or sequential timing
- Efficient performance using Intersection Observer API
- Global configuration options
- Content stays visible if the script fails to load (no-JS failsafe)
- Respects `prefers-reduced-motion`
- Responsive and works on all modern browsers

## Examples
[https://unpkg.com/senangwebs-animations@latest/examples/index.html](https://unpkg.com/senangwebs-animations@latest/examples/index.html)

## Installation

### Using npm

```bash
npm install senangwebs-animations
```

The package entry points to `dist/swa.js`, and the stylesheet is available at `dist/swa.css`.

```javascript
const SWA = require('senangwebs-animations');
```

### Using a CDN

You can include SenangWebs Animations directly in your HTML file using unpkg:

```html
<link rel="stylesheet" href="https://unpkg.com/senangwebs-animations@latest/dist/swa.css">
<script src="https://unpkg.com/senangwebs-animations@latest/dist/swa.js"></script>
```

## Usage

1. Include the SWA CSS and JavaScript files in your HTML:

```html
<!-- If installed via npm -->
<link rel="stylesheet" href="node_modules/senangwebs-animations/dist/swa.css">
<script src="node_modules/senangwebs-animations/dist/swa.js"></script>

<!-- Or if using unpkg -->
<link rel="stylesheet" href="https://unpkg.com/senangwebs-animations@latest/dist/swa.css">
<script src="https://unpkg.com/senangwebs-animations@latest/dist/swa.js"></script>
```

2. Initialize the library in your JavaScript code:

```javascript
document.addEventListener('DOMContentLoaded', function() {
  SWA.init({
    // Optional global configuration
    offset: 120,
    duration: 600,
    easing: 'ease-out',
    once: true,
    mirror: false,
    disabled: false, // Set to true to disable animations
    respectReducedMotion: true, // Auto-disable when the user prefers reduced motion
  });
});
```

3. Add data attributes to the HTML elements you want to animate:

```html
<div
  data-swa="fade-up"
  data-swa-offset="200"
  data-swa-delay="50"
  data-swa-duration="1000"
  data-swa-easing="ease-in-out"
  data-swa-mirror="true"
  data-swa-once="false"
  data-swa-anchor-placement="top-center"
>
  This element will animate when scrolled into view.
</div>
```

4. For group animations, use the `data-swa-group` attribute:

```html
<div 
  data-swa-group="fade-up"
  data-swa-group-type="sequence"
  data-swa-group-interval-duration="500"
  data-swa-group-offset="200"
  data-swa-group-delay="100"
  data-swa-group-duration="1000"
  data-swa-group-easing="ease-in-out"
  data-swa-group-mirror="true"
  data-swa-group-once="false"
>
  <div>Child 1</div>
  <div>Child 2</div>
  <div>Child 3</div>
</div>
```

## Configuration Options

### Global Configuration Options

You can configure animations globally using the following options when calling `SWA.init()`:

- `offset`: Distance (in pixels) the element must scroll into view before triggering (default: 120)
- `duration`: Duration of the animation (in milliseconds) (default: 600)
- `easing`: Easing function for the animation (default: "ease-out")
- `once`: If true, the animation only occurs once (default: true)
- `mirror`: When set to true, the animation repeats when scrolling back up (default: false). Note: `mirror: true` makes the element repeatable even when `once` is true.
- `anchorPlacement`: Controls when the animation triggers, as `[element-anchor]-[viewport-anchor]`. The viewport anchor (`bottom`, `center`, `top`) sets the trigger line; the element anchor (`top`, `center`, `bottom`) subtracts the element height from the trigger distance (default: "top-bottom")
- `disabled`: When set to true, animations are disabled and elements appear in their final state immediately (default: false)
- `respectReducedMotion`: When true (default) and the user has `prefers-reduced-motion: reduce` set, animations are disabled automatically (equivalent to `disabled: true`)

### Individual Element Options

You can configure animations for individual elements using the following attributes:

- `data-swa`: Animation type (e.g., "fade-up", "flip-left", "zoom-in", "slide-right", "bounce-in")
- `data-swa-offset`: Distance (in pixels) the element must scroll into view before triggering
- `data-swa-delay`: Delay before starting the animation (in milliseconds)
- `data-swa-duration`: Duration of the animation (in milliseconds)
- `data-swa-easing`: Easing function for the animation (e.g., "ease-in-out", "linear")
- `data-swa-mirror`: When set to "true", the animation repeats when scrolling back up; `"false"` overrides a global `mirror: true`
- `data-swa-once`: `"false"` makes the element replay every time it enters the viewport; `"true"` plays only once (overrides global config)
- `data-swa-anchor-placement`: The anchor point of the element for animation start (e.g., "top-center", "center-bottom")

### Group Animation Options

Group animations use similar options, but with a `group` prefix:

- `data-swa-group`: Animation type for all children (overridden by individual `data-swa` on children)
- `data-swa-group-type`: "simultaneous" (default) or "sequence"
- `data-swa-group-interval-duration`: Time interval between animations for "sequence" type (in milliseconds)
- `data-swa-group-offset`: Offset for the entire group
- `data-swa-group-delay`: Delay before starting the group animation
- `data-swa-group-duration`: Duration for each animation in the group
- `data-swa-group-easing`: Easing function for the group animations
- `data-swa-group-mirror`: Mirror setting for the group
- `data-swa-group-once`: Once setting for the group
- `data-swa-group-anchor-placement`: Anchor placement for the group

## Exposed Methods

### `play(selector)`

Manually trigger animations on specific elements. This method works even when animations are globally disabled.

```javascript
// Play animation by ID
SWA.play('#myElementId');

// Play animations by class
SWA.play('.my-class');

// Play all elements with data-swa attribute
SWA.play('[data-swa]');

// Play a specific element
const element = document.getElementById('myElement');
SWA.play(element);
```

### `stop(selector)`

Stop/reset animations on specific elements to their initial (pre-animation) state. Also cancels any pending animation scheduled by `play()` or a scroll trigger.

```javascript
// Stop animation by ID
SWA.stop('#myElementId');

// Stop animations by class
SWA.stop('.my-class');

// Stop all elements with data-swa attribute
SWA.stop('[data-swa]');

// Stop a specific element
const element = document.getElementById('myElement');
SWA.stop(element);
```

### `reset(selector)`

Immediately show elements in their final (post-animation) state without playing the animation.

```javascript
// Reset element by ID
SWA.reset('#myElementId');

// Reset elements by class
SWA.reset('.my-class');

// Reset all elements with data-swa attribute
SWA.reset('[data-swa]');

// Reset a specific element
const element = document.getElementById('myElement');
SWA.reset(element);
```

### `refresh()`

Re-scan the DOM for new `[data-swa]` / `[data-swa-group]` elements and start observing them. Useful after dynamically injecting content.

```javascript
SWA.refresh();
```

### `destroy()`

Tear down the library: disconnect observers, clear pending timers/animations, remove injected styles, and restore elements to their natural state.

```javascript
SWA.destroy();
```

## Behavior Notes

- Elements are hidden with CSS only after SWA initializes (`html.swa-init` class). If the script fails to load or `IntersectionObserver` is unsupported, all content stays visible.
- With the default `once: true`, elements are unobserved after animating (zero observer overhead afterwards).
- With `once: false` or `mirror: true`, elements reset when they leave the viewport and replay on re-entry.
- Users with `prefers-reduced-motion: reduce` get no animations (content is shown immediately).

## Supported Animations

- Fade: fade, fade-up, fade-down, fade-left, fade-right, fade-up-left, fade-up-right, fade-down-left, fade-down-right
- Flip: flip-up, flip-down, flip-left, flip-right
- Zoom: zoom-in, zoom-out
- Slide: slide-up, slide-down, slide-left, slide-right, slide-up-left, slide-up-right, slide-down-left, slide-down-right
- Bounce: bounce-in, bounce-out

## Browser Support

SenangWebs Animations works on all modern browsers that support the Intersection Observer API, including:

- Chrome 51+
- Firefox 55+
- Safari 12.1+
- Edge 15+
- Opera 38+

For older browsers, consider using a polyfill for the Intersection Observer API.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

## Acknowledgments

- Inspired by various scroll animation libraries in the web development community
- Thanks to all contributors who have helped to improve this library

## Support

If you encounter any issues or have questions, please file an issue on the GitHub repository.
