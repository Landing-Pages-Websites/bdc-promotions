/** Signed scroll distance that exposes a focused control and its outline. */
export function focusScrollDelta(
  top: number,
  bottom: number,
  viewportTop: number,
  viewportBottom: number,
  margin: number,
): number {
  if (top < viewportTop + margin) return top - viewportTop - margin;
  if (bottom > viewportBottom - margin) {
    // Oversized controls cannot fit: retain their start and as much as fits.
    return Math.min(bottom - viewportBottom + margin, top - viewportTop - margin);
  }
  return 0;
}

/**
 * Brief 923608 browser.keyboard: reserve the measured fixed panel's space and
 * expose natural focus without changing focus, tab order, or consent state.
 */
export function maintainConsentFocusClearance(
  banner: HTMLElement,
  spacer: HTMLElement,
): () => void {
  const root = document.documentElement;
  const previousPadding = root.style.scrollPaddingBottom;
  let frame = 0;

  function exposeFocus(): void {
    frame = 0;
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || active === document.body || banner.contains(active)) return;
    const rect = active.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const style = getComputedStyle(active);
    const outline = (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0);
    const margin = Math.max(8, outline + 2);
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const bottom = Math.min(banner.getBoundingClientRect().top, top + (viewport?.height ?? window.innerHeight));
    const delta = focusScrollDelta(rect.top, rect.bottom, top, bottom, margin);
    if (delta) window.scrollBy({ top: delta, behavior: "instant" });
  }

  function schedule(): void {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(exposeFocus);
  }

  function measure(): void {
    const clearance = Math.ceil(banner.getBoundingClientRect().height) + 8;
    spacer.style.height = `${clearance}px`;
    root.style.scrollPaddingBottom = `${clearance}px`;
    schedule();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(banner);
  document.addEventListener("focusin", schedule);
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  measure();

  return () => {
    observer.disconnect();
    document.removeEventListener("focusin", schedule);
    window.removeEventListener("resize", measure);
    window.visualViewport?.removeEventListener("resize", measure);
    cancelAnimationFrame(frame);
    root.style.scrollPaddingBottom = previousPadding;
    spacer.style.height = "";
  };
}
