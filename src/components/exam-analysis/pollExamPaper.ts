import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import { readExamPaper } from "./examAnalysisClient";
import { readFailure } from "../readFailure";
import { pollRead } from "../pollRead";

/** 조회가 끝난 뒤에만 다음 차례를 잡는다. 화면을 떠나거나 분석이 끝나면 늦은 응답은 버린다. */
export function pollExamPaper(
  id: string,
  api: string,
  receive: (paper: ExamPaperDetail) => void,
  denied: (message: string) => void,
  fastForMs = 0,
) {
  const began = Date.now();
  let live = true;
  const stop = pollRead(
    async () => {
      const fresh = await readExamPaper(id, api);
      if (!live) return false;
      receive(fresh);
      return true;
    },
    () => (Date.now() - began < fastForMs ? 1000 : 4000),
    (error) => {
      if (readFailure(error) === "login") denied("로그인 확인이 필요합니다.");
      else if (error instanceof Error && readFailure(error) === "refused")
        denied(error.message);
    },
  );
  return () => {
    live = false;
    stop();
  };
}
