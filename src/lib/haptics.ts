/**
 * Triggers a subtle haptic buzz on mobile devices that support Vibration API.
 */
export function triggerHaptic(pattern: number | number[] = 18): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}
