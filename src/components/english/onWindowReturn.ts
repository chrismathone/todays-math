/** 탭 복귀 때 visibilitychange와 focus가 잇따라 온다. 같은 화면에서 한 번만 새로 읽는다. */
export function onWindowReturn(refresh: () => void) {
  let timer: number | undefined;
  const schedule = () => {
    window.clearTimeout(timer);
    if (document.visibilityState !== "hidden")
      timer = window.setTimeout(refresh, 80);
  };
  window.addEventListener("focus", schedule);
  document.addEventListener("visibilitychange", schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", schedule);
    document.removeEventListener("visibilitychange", schedule);
  };
}
