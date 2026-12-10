/**
 * 듣기평가 연습 — 운영 원천. 학생 API `/api/english/learn/listening/practice/…`(`feature.md` §1.1 · §8)를 부른다.
 * 거절은 `{ error: { code, message }, exam?, remainingMs? }` — 409 `MOVED_ON` · `FINISHED` 는 새 실전 상태(`exam`)를,
 * `NOT_YET` 은 새 상태와 안 고른 «다음»을 받기까지 남은 ms 를 같이 싣는다(연습 서버 5차 §0-22).
 *
 * `GET sets/{setId}`(회차의 문항 차례 · 실전 걸음) · `GET me`(연습 학년) · `GET records`(회차 기록)는 5차에 섰다 —
 * 404 면 null(엉뚱한 회차 · 서버 스위치 꺼짐): 화면은 «이 회차의 문항을 읽지 못했습니다» · 학년은 마지막에 고른 학년 →
 * 첫 회차의 학년 · 기록은 «–».
 */
import type {
  PracticeMe,
  PracticeSetOutline,
  PracticeStudentRecords,
} from "@/contracts/listeningPracticeHttp.contract";
import { practiceMediaPaths } from "./practiceMedia";
import { PracticeSourceError, type PracticeSource } from "./source";
import type { PracticeExamView, PracticeSetSummary } from "./types";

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
  const body = (data ?? {}) as {
    error?: { code?: string; message?: string };
    exam?: PracticeExamView;
    remainingMs?: number;
  };
  throw new PracticeSourceError(
    response.status,
    body.error?.code ?? "UNAVAILABLE",
    body.error?.message ?? "요청을 처리하지 못했습니다.",
    body.exam,
    typeof body.remainingMs === "number" ? body.remainingMs : undefined,
  );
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
                resumeNumber: null,
              }
            : null,
        };
      });
    },
    async setItems(setId) {
      const set = await optional<Partial<PracticeSetOutline>>(
        `sets/${encodeURIComponent(setId)}`,
      );
      return Array.isArray(set?.items) ? set.items : null;
    },
    today: () => call("today"),
    async studentGrade() {
      const me = await optional<Partial<PracticeMe>>("me").catch(() => null);
      return me?.grade ?? null;
    },
    startRun: (input) => call("runs", { method: "POST", body: input }),
    getRun: (runId) => call(`runs/${encodeURIComponent(runId)}`),
    runEvent: (runId, revision, event) =>
      call(`runs/${encodeURIComponent(runId)}/events`, {
        method: "POST",
        body: { revision, event },
      }),
    startExam: (setId) => call("exams", { method: "POST", body: { setId } }),
    getExam: (examId) => call(`exams/${encodeURIComponent(examId)}`),
    examEvent: (examId, revision, event) =>
      call(`exams/${encodeURIComponent(examId)}/events`, {
        method: "POST",
        body: { revision, event },
      }),
    setAudioUrl: (setId, assetId) =>
      practiceMediaPaths.setAudio(setId, assetId),
    imageUrl: (setId, key) => practiceMediaPaths.image(setId, key),
    // 운영 실전 음원은 그 걸음만 든 파일(묶음은 두 물음이 같이 쓰는 한 구간) — `played` 를 보낸 뒤에 열리고, 처음부터 끝까지 튼다
    examClip(exam) {
      if (exam.finished || !exam.step) return null;
      return {
        url: practiceMediaPaths.examAudio(exam.examId, exam.current),
        startMs: 0,
        endMs: exam.step.audio.endMs - exam.step.audio.startMs,
      };
    },
  };
}
