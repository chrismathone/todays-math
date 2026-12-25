/** The catalog example is a typical item, not the domain's first one: index 0
 * is often a degenerate corner such as (−9)+(−9)+(−9) (owner, 2026-10-16).
 * A stable hash of the id keeps the example fixed across runs and machines.
 */
export function arithmeticExampleIndex(id: string, domainSize: number): number {
  let hash = 0x811c9dc5;
  for (const char of id) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return domainSize > 0 ? hash % domainSize : 0;
}
