const INITIAL_BOOT_REVEAL_MARKER_KEY = "t3code:initial-reveal-pending-v1";
const BOOT_REVEAL_FAILSAFE_MS = 100;

function consumeInitialBootRevealMarker(): boolean {
  try {
    if (window.sessionStorage.getItem(INITIAL_BOOT_REVEAL_MARKER_KEY) !== "1") {
      return false;
    }
    window.sessionStorage.removeItem(INITIAL_BOOT_REVEAL_MARKER_KEY);
    return true;
  } catch {
    return false;
  }
}

export function scheduleInitialBootReveal(): void {
  if (typeof window.desktopBridge?.revealWindow !== "function") return;
  if (!consumeInitialBootRevealMarker()) return;
  let revealed = false;
  let frameA: number | null = null;
  let frameB: number | null = null;
  let failsafeTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
  const revealOnce = () => {
    if (revealed) return;
    revealed = true;
    if (frameA !== null && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(frameA);
      frameA = null;
    }
    if (frameB !== null && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(frameB);
      frameB = null;
    }
    if (failsafeTimer !== null) {
      globalThis.clearTimeout(failsafeTimer);
      failsafeTimer = null;
    }
    void window.desktopBridge?.revealWindow().catch(() => undefined);
  };
  // Race 2x rAF with a 100ms timer so hidden Wayland compositors that pause rAF still reveal.
  failsafeTimer = globalThis.setTimeout(revealOnce, BOOT_REVEAL_FAILSAFE_MS);
  if (typeof window.requestAnimationFrame === "function") {
    frameA = window.requestAnimationFrame(() => {
      frameA = null;
      frameB = window.requestAnimationFrame(() => {
        frameB = null;
        revealOnce();
      });
    });
  } else {
    revealOnce();
  }
}
