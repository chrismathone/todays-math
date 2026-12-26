/** 한 번 돌아올 때 잇따르는 visibilitychange와 focus를 한 번으로 센다. */
export function onWindowReturn(refresh: () => void, waitMs = 0) {
  let last = -Infinity;
  let timer: number | undefined;
  const seen = () => {
    if (document.visibilityState === "hidden") return;
    if (waitMs) {
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, waitMs);
      return;
    }
    if (performance.now() - last < 1000) return;
    last = performance.now();
    refresh();
  };
  window.addEventListener("focus", seen);
  document.addEventListener("visibilitychange", seen);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", seen);
    document.removeEventListener("visibilitychange", seen);
  };
}
