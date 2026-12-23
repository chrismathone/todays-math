/**
 * 듣기평가 연습 — 운영 원천. 학생 API `/api/english/learn/listening/practice/…`(`feature.md` §1.1 · §8)를 부른다.
 * 거절은 `{ error: { code, message }, exam?, remainingMs? }` — 409 `MOVED_ON` · `FINISHED` 는 새 실전 상태(`exam`)를,
 * `NOT_YET` 은 새 상태와 안 고른 «다음»을 받기까지 남은 ms 를 같이 싣는다(연습 서버 5차 §0-22).
 *
 * `GET sets/{setId}`(회차의 문항 차례 · 실전 걸음) · `GET me`(연습 학년) · `GET records`(회차 기록)는 5차에 섰다 —
 * 404 면 null(엉뚱한 회차 · 서버 스위치 꺼짐): 화면은 «이 회차의 문항을 읽지 못했습니다» · 학년은 마지막에 고른 학년 →
 * 첫 회차의 학년 · 기록은 «–».
 *
 * «이어 할 번호»(`resumeNumber`)는 연습 서버가 `GET records` 의 회차 줄과 `GET sets/{setId}` 에 싣는 칸이다(검토 F7 —
 * 계약에 서기 전이라 넓힌 꼴로 읽는다). 없으면 null — 그때는 1번부터.
 */
import type {
  PracticeMe,
  PracticeSetOutline,
  PracticeStudentAnalysis,
  PracticeStudentRecords,
} from "@/contracts/listeningPracticeHttp.contract";
import { practiceMediaPaths } from "./practiceMedia";
import { browserSignalTransport } from "./usePracticeSignals";
import { PracticeSourceError, type PracticeSource } from "./source";
import type {
  PracticeExamView,
  PracticeRoundRecord,
  PracticeSetSummary,
} from "./types";

/** 이어 할 번호 — 서버가 싣기 전에는 없는 칸(검토 F7) */

/** 거절의 본문 `{ error: { code, message }, exam?, remainingMs? }` */
function rejection(status: number, data: unknown): PracticeSourceError {
  const body = (data ?? {}) as {
    error?: { code?: string; message?: string };
    exam?: PracticeExamView;
    remainingMs?: number;
  };
  return new PracticeSourceError(
    status,
    body.error?.code ?? "UNAVAILABLE",
    body.error?.message ?? "요청을 처리하지 못했습니다.",
    body.exam,
    typeof body.remainingMs === "number" ? body.remainingMs : undefined,
  );
}

const BASE = "/api/english/learn/listening/practice";

async function call<T>(
  path: string,
  init?: { method?: "POST"; body?: unknown },
): Promise<T> {
  const response = await fetch(`${BASE}/${path}`, {
    method: init?.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return data as T;
  throw rejection(response.status, data);
}

/** 없는 길(404)은 null — 서버가 아직 그 길을 안 냈을 때 */
async function optional<T>(path: string): Promise<T | null> {
  try {
    return await call<T>(path);
  } catch (reason) {
    if (reason instanceof PracticeSourceError && reason.status === 404)
      return null;
    throw reason;
  }
}

/** 학생의 영역별 분석(`GET analysis`) — «내 학습» 화면(원장님 2026-12-23) */
export function fetchStudentAnalysis(): Promise<PracticeStudentAnalysis> {
  return call<PracticeStudentAnalysis>("analysis");
}

export function createHttpPracticeSource(): PracticeSource {
  return {
    async sets() {
      const [sets, records] = await Promise.all([
        call<Omit<PracticeSetSummary, "progress">[]>("sets"),
        optional<PracticeStudentRecords>("records").catch(() => null),
      ]);
      const bySet = new Map(
        (records?.rounds ?? []).map((round) => [round.setId, round]),
      );
      return sets.map((set) => {
        const round = bySet.get(set.setId);
        return {
          ...set,
          progress: round
            ? {
                firstTry: round.firstTryCorrect,
                done: round.done,
                dictationAverage: round.dictationAverage,
                resumeNumber: round.resumeNumber,
              }
            : null,
        };
      });
    },
    async setItems(setId) {
      const set = await optional<PracticeSetOutline>(
        `sets/${encodeURIComponent(setId)}`,
      );
      return set ? { items: set.items, resumeNumber: set.resumeNumber } : null;
    },
    async roundRecord(setId) {
      const records = await optional<PracticeStudentRecords>(
        `records?setId=${encodeURIComponent(setId)}`,
      ).catch(() => null);
      const round = records?.rounds.find((r) => r.setId === setId);
      if (!round) return null;
      const record: PracticeRoundRecord = {
        setId: round.setId,
        total: round.total,
        done: round.done,
        firstTryCorrect: round.firstTryCorrect,
        dictationAverage: round.dictationAverage,
        sentencePlays: round.sentencePlays,
        byType: round.byType,
        items: round.items,
      };
      return record;
    },
    today: () => call("today"),
    calendar: (month) => call(`calendar?month=${encodeURIComponent(month)}`),
    async studentGrade() {
      const me = await optional<Partial<PracticeMe>>("me").catch(() => null);
      return me?.grade ?? null;
    },
    // 학생 판의 흐름(수정안)은 서버가 정한다(원장님 2026-12-22) — 화면의 칸은 보내지 않는다(요청 계약에 없는 칸이라 400)
    startRun: ({ revised, ...input }) => {
      void revised;
      return call("runs", { method: "POST", body: input });
    },
    getRun: (runId) => call(`runs/${encodeURIComponent(runId)}`),
    runEvent: (runId, revision, event) =>
      call(`runs/${encodeURIComponent(runId)}/events`, {
        method: "POST",
        body: { revision, event },
      }),
    startExam: (setId) => call("exams", { method: "POST", body: { setId } }),
    startHomeworkExam: (input) =>
      call("exams", { method: "POST", body: input }),
    getExam: (examId) => call(`exams/${encodeURIComponent(examId)}`),
    examEvent: (examId, revision, event) =>
      call(`exams/${encodeURIComponent(examId)}/events`, {
        method: "POST",
        body: { revision, event },
      }),
    setAudioUrl: (setId, assetId) =>
      practiceMediaPaths.setAudio(setId, assetId),
    // 그림은 판 · 실전 응답의 판(`setVersion`)을 싣는다
    imageUrl: (setId, setVersion, key) =>
      practiceMediaPaths.image(setId, setVersion, key),
    // 운영 실전 음원은 그 걸음만 든 파일(묶음은 두 물음이 같이 쓰는 한 구간) — `played` 를 보낸 뒤에 열리고, 처음부터 끝까지 튼다
    examClip(exam) {
      if (exam.finished || !exam.step) return null;
      return {
        url: practiceMediaPaths.examAudio(exam.examId, exam.current),
        startMs: 0,
        endMs: exam.step.audio.endMs - exam.step.audio.startMs,
      };
    },
    // 음원 요소는 상태 코드를 안 알려 준다 — 첫 바이트만 다시 받아 까닭을 읽는다(실전 음원의 창은 시각으로 닫혀 이 요청이 창을 쓰지 않는다)
    async mediaProblem(url) {
      const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Range: "bytes=0-0" },
      });
      if (response.ok) {
        void response.body?.cancel().catch(() => {});
        return null;
      }
      return rejection(
        response.status,
        await response.json().catch(() => null),
      );
    },
    // 학생 신호(보고서 signals.md §5) — 판 · 실전 id 가 서버의 것이라 운영 원천만 단다
    signals: browserSignalTransport,
  };
}
