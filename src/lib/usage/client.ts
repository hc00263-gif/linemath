/** Sends one anonymous count. No cookie, ID or page contents go with it. */
export function recordUse(event: string): void {
  try {
    if (navigator.webdriver) return;
    const key = `linemath:used:${event}`;
    // Once per tab session, so counts mean "visits that used this", not keystrokes.
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    navigator.sendBeacon("/api/usage", JSON.stringify({ event }));
  } catch {
    // Counting is optional; storage or beacons may be blocked.
  }
}
