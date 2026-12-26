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
  let checkingLogin = false;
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
      checkingLogin = false;
    } catch (error) {
      if (stopped) return;
      const kind = readFailure(error);
      if (kind === "login") {
        // 한 번은 다음 주기에 다시 묻는다. 거듭 401이면 복귀 신호만 기다린다.
        unsubscribe = onWindowReturn(() => void tick());
        if (checkingLogin) {
          failed(error);
          return;
        }
        checkingLogin = true;
      } else {
        failed(error);
        if (kind === "refused") return;
        checkingLogin = false;
      }
    }
    timer = setTimeout(tick, delay());
  }
  return () => {
    stopped = true;
    stopWaiting();
  };
}
