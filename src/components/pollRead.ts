import { onWindowReturn } from "./onWindowReturn";
import { readFailure } from "./readFailure";

/** 진행 중인 작업의 상태만 읽는다. 다음 조회가 필요하면 true를 돌려준다. */
export function pollRead(
  read: () => Promise<boolean>,
  delay: () => number,
  failed: (error: unknown) => void,
  firstDelay = delay(),
) {
  let stopped = false;
  let loginError: unknown;
  let unsubscribe: (() => void) | undefined;
  let timer = setTimeout(tick, firstDelay);

  function stopWaiting() {
    unsubscribe?.();
    unsubscribe = undefined;
    clearTimeout(timer);
  }
  async function tick() {
    stopWaiting();
    if (stopped) return;
    try {
      if (!(await read()) || stopped) return;
      loginError = undefined;
    } catch (error) {
      if (stopped) return;
      const kind = readFailure(error);
      if (kind === "login") {
        // 한 번은 다음 주기에 다시 묻는다. 거듭 401이면 복귀 신호만 기다린다.
        unsubscribe = onWindowReturn(() => void tick());
        if (loginError) {
          failed(error);
          return;
        }
        loginError = error;
      } else {
        // 재확인 도중 다른 4xx로 끝나더라도 앞선 로그인 거절을 덮지 않는다.
        failed(kind === "refused" && loginError ? loginError : error);
        if (kind === "refused") return;
      }
    }
    timer = setTimeout(tick, delay());
  }
  return () => {
    stopped = true;
    stopWaiting();
  };
}
