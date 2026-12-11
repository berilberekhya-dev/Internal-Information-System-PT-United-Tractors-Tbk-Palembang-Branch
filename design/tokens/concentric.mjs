// Concentric corners (DEC-075). A rounded child inside a rounded, padded parent follows the parent's corner, so the gap between
// the two edges looks the same at the corner as along the sides.
//   gap      = border + padding            (everything between the parent's outer edge and the child's edge)
//   floor    = outer / 2                   (never rounder-to-square than half the parent's radius)
//   radius   = max(floor, outer - gap)     (the subtraction: outer minus border minus padding)
// As the gap grows past the floor the two corners stop reading as a pair, so the radius eases (smoothstep) back to the child's own
// radius and is fully there at a gap of twice the parent's radius. The CSS helper `.ut-konsentris` in resources/css/portal.css
// computes the same thing with calc(); tests/browser/design-system.spec.ts compares both.
/** @param {{outer: number, border?: number, padding?: number, own?: number}} input all in the same unit (px) */
export function concentricRadius({outer, border = 0, padding = 0, own = outer / 2}) {
  const gap = border + padding;
  const floor = outer / 2;
  const t = outer === 0 ? (gap > 0 ? 1 : 0) : Math.min(1, Math.max(0, (gap - floor) / (1.5 * outer)));
  return Math.max(floor, outer - gap) + (own - floor) * t * t * (3 - 2 * t);
}
