function behavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/** Scrolls `element` to the top of the screen (minus its scroll-margin-top, e.g. a sticky header). */
export function scrollToElement(element: HTMLElement | null) {
  element?.scrollIntoView({ behavior: behavior(), block: "start" });
}

/**
 * After a page change (docs/00-kuesioner-pagination.md B5): back to the start of the list, but
 * only when that start went off screen (or under a sticky header), so a short list does not jump.
 */
export function scrollToElementIfPassed(element: HTMLElement | null) {
  if (!element) return;
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
  if (element.getBoundingClientRect().top < margin) scrollToElement(element);
}
