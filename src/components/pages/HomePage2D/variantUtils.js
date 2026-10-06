/**
 * Reads the `variant` query param from the current URL and returns the
 * active 2D homepage variant.
 *
 * - ?variant=actual  → "actual"   (astronaut scroll-path)
 * - ?variant=library → "library"  (library background)
 * - no param / invalid value:
 *     DEV build  → "actual"
 *     prod build → "library"
 *
 * Call this once at render-time (not at module load) so that it picks up
 * the URL that Vite's router has already navigated to.
 */
export function get2dVariant() {
  const params = new URLSearchParams(window.location.search);
  const variant = params.get('variant');
  if (variant === 'actual' || variant === 'library') {
    return variant;
  }
  return import.meta.env.DEV ? 'actual' : 'library';
}
