/** American -> decimal without throwing (callers validate the range first). */
export function americanToDecimalSafe(american: number): number {
  return american > 0 ? 1 + american / 100 : 1 + 100 / Math.abs(american);
}
