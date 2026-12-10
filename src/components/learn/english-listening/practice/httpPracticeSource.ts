/**
 * 듣기평가 연습 — 운영 원천. 학생 API `/api/english/learn/listening/practice/…`(`feature.md` §1.1 · §8)를 부른다.
 * 거절은 `{ error: { code, message }, exam? }` — 409 `MOVED_ON` · `FINISHED` 는 새 실전 상태(`exam`)를 같이 싣는다.
 *
 * 서버에 아직 없는 길(연습 서버 갈래에 전함 — 보고서 «남은 일»):
 *  - `GET sets/{setId}` → `{ items: [{ itemId, number, type }] }` — 없으면(404) null(화면은 «이 회차의 문항을 읽지 못했습니다»).
 *  - `GET me` → `{ grade }` — 없으면 null(화면은 마지막에 고른 학년 → 첫 회차의 학년).
 *  - `GET records` — 4차에서 선다. 없으면 회차 목록의 기록 없이(«–»).
 */
import type { ListeningPracticeGrade } from "@/contracts/listeningPractice.contract";
import { practiceMediaPaths } from "./practiceMedia";
import { PracticeSourceError, type PracticeSource } from "./source";
import type {
  PracticeExamView,
  PracticeSetItem,
  PracticeSetSummary,
  PracticeStudentRecords,
} from "./types";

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
  };
  throw new PracticeSourceError(
    response.status,
    body.error?.code ?? "UNAVAILABLE",
    body.error?.message ?? "요청을 처리하지 못했습니다.",
    body.exam,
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
      const set = await optional<{ items?: PracticeSetItem[] }>(
        `sets/${encodeURIComponent(setId)}`,
      );
      return Array.isArray(set?.items) ? set.items : null;
    },
    today: () => call("today"),
    async studentGrade() {
      const me = await optional<{ grade?: ListeningPracticeGrade | null }>(
        "me",
      ).catch(() => null);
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
    // 운영 실전 음원은 그 문항만 든 파일 — `played` 를 보낸 뒤에 열리고, 처음부터 끝까지 튼다
    examClip(exam) {
      if (exam.finished || !exam.item) return null;
      return {
        url: practiceMediaPaths.examAudio(exam.examId, exam.current),
        startMs: 0,
        endMs: exam.item.audio.endMs - exam.item.audio.startMs,
      };
    },
  };
}
