import { useEffect } from 'react';

/** Fallback height of one dropdown option/row (px) if not measurable. */
const DEFAULT_ITEM_HEIGHT = 36;
/** Exact number of options to scroll per wheel notch / step (3x slower). */
const OPTIONS_PER_SCROLL = 1;
/** Minimum ms between scroll steps so trackpads/fast wheels stay very slow. */
const STEP_COOLDOWN_MS = 160;
/** Cover all dropdown heights (including max-h-96 / 26rem / 500px), not full-page wrappers. */
const MAX_DROPDOWN_HEIGHT = 540;

const scrollState = new WeakMap();

function getOptionHeight(el) {
  const children = el.children;
  for (let i = 0; i < Math.min(children.length, 6); i++) {
    const rect = children[i].getBoundingClientRect();
    if (rect.height >= 20 && rect.height <= 72) {
      return rect.height;
    }
  }
  return DEFAULT_ITEM_HEIGHT;
}

function applySlowWheel(el, e) {
  const rawDelta = e.deltaY || e.deltaX;
  const direction = Math.sign(rawDelta);
  if (!direction) return false;

  // Always block native fast scroll on matching dropdowns
  e.preventDefault();
  e.stopPropagation();

  const now = performance.now();
  let state = scrollState.get(el);
  if (!state) {
    state = { lastStepTime: 0 };
    scrollState.set(el, state);
  }

  // Throttle rapid / inertial wheel events so one scroll only moves next 3 options
  if (now - state.lastStepTime < STEP_COOLDOWN_MS) {
    return true;
  }

  state.lastStepTime = now;
  const stepPx = getOptionHeight(el) * OPTIONS_PER_SCROLL;
  el.scrollTop += direction * stepPx;
  return true;
}

function isSlowScrollTarget(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el === document.documentElement || el === document.body) return false;
  if (el.dataset.slowScroll === 'off') return false;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return false;

  // Explicit opt-in
  if (el.hasAttribute('data-slow-scroll')) {
    return el.scrollHeight > el.clientHeight + 1;
  }

  // Native listbox <select size="N">
  if (el.tagName === 'SELECT' && Number(el.size) > 1) {
    return el.scrollHeight > el.clientHeight + 1;
  }

  const style = window.getComputedStyle(el);
  const overflowY = style.overflowY;
  const canScroll =
    (overflowY === 'auto' || overflowY === 'scroll') &&
    el.scrollHeight > el.clientHeight + 1;

  // Short/medium scrollable panels ≈ dropdown option lists
  return canScroll && el.clientHeight > 0 && el.clientHeight <= MAX_DROPDOWN_HEIGHT;
}

/**
 * Global uniform slow mouse-wheel for all dropdown lists:
 * Scrolls exactly the next 3 options per scroll step at the same speed
 * across all dropdowns, regardless of mouse wheel speed or trackpad bursts.
 */
export function useGlobalSlowScroll() {
  useEffect(() => {
    const onWheel = (e) => {
      let el = e.target;
      while (el && el !== document.body) {
        if (isSlowScrollTarget(el)) {
          applySlowWheel(el, e);
          return;
        }
        el = el.parentElement;
      }
    };

    document.addEventListener('wheel', onWheel, { passive: false, capture: true });
    return () => document.removeEventListener('wheel', onWheel, { capture: true });
  }, []);
}
