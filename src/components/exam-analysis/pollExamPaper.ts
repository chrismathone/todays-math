import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import { ExamRequestError, readExamPaper } from "./examAnalysisClient";

/** 조회가 끝난 뒤에만 다음 차례를 잡는다. 화면을 떠나거나 분석이 끝나면 늦은 응답은 버린다. */
export function pollExamPaper(
  id: string,
  api: string,
  receive: (paper: ExamPaperDetail) => void,
  denied: (message: string) => void,
  fastForMs = 0,
) {
  const began = Date.now();
  let timer: ReturnType<typeof setTimeout>;
  let live = true;
  async function poll() {
    try {
      const fresh = await readExamPaper(id, api);
      if (!live) return;
      receive(fresh);
    } catch (error) {
      if (
        error instanceof ExamRequestError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408 &&
        error.status !== 429
      ) {
        if (live) denied(error.message);
        return;
      }
    }
    if (live) next();
  }
  function next() {
    timer = setTimeout(poll, Date.now() - began < fastForMs ? 1000 : 4000);
  }
  next();
  return () => {
    live = false;
    clearTimeout(timer);
  };
}
