/**
 * Compares two course versions of the form major.minor.patch (validated by the schema).
 * Returns a negative number if `a` is older, 0 if equal, a positive number if `a` is newer.
 */
export function compareVersions(a: string, b: string): number {
  const partsA = a.split('.').map(Number);
  const partsB = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const difference = (partsA[i] ?? 0) - (partsB[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
