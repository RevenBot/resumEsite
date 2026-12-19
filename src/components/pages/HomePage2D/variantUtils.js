/**
 * Reads the `variant` query param from a search string and returns the
 * active 2D homepage variant.
 *
 * - ?variant=actual  → "actual"   (astronaut scroll-path)
 * - ?variant=library → "library"  (library background)
 * - no param / invalid value:
 *     DEV build  → "actual"
 *     prod build → "library"
 *
 */
export function get2dVariant(search) {
  const params = new URLSearchParams(search);
  const variant = params.get('variant');
  if (variant === 'actual' || variant === 'library') {
    return variant;
  }
  return import.meta.env.DEV ? 'actual' : 'library';
}
