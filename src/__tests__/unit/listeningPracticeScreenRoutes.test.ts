// @vitest-environment node
/**
 * 학생 화면이 **실제로 부르는 주소**가 학생 관문에도, 연습 학생 길(경로 표 `PRACTICE_STUDENT_ROUTES`)에도 있는가(학생 화면 검토 B1).
 * 손 목록이 아니다 — 화면의 원천(`createHttpPracticeSource`)의 메서드를 **전부** 불러 `fetch` 에 실린 주소를 모으고, 소리 · 그림
 * 주소는 화면의 주소 함수(`setAudioUrl` · `imageUrl` · `examClip` = `practiceMediaPaths`)로 짓는다. 메서드가 늘었는데 여기서
 * 안 부르면 운다. 경로 표는 연습 서버 갈래의 폴더 전수 시험(`listeningPracticeRouteAccess.test.ts`)이 `route.ts` 파일과 묶는
 * 그 표다 — 같은 모집단.
 *
 * 소리 · 그림 길(`media/**`)은 세트 저장소 갈래(`listen-store`)의 라우트 파일이 받는다 — 그 갈래를 합치고(2026-12-11 · `2d2d787e9`)
 * 학생 경로 표에 `file` 줄을 넣은 뒤 `it.fails` 에서 `it` 으로 켰다(학생 화면 보고서 §10.3 · §11).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { createHttpPracticeSource } from "@/components/learn/english-listening/practice/httpPracticeSource";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import { signalUrl } from "@/components/learn/english-listening/practice/usePracticeSignals";
import { PRACTICE_STUDENT_ROUTES } from "@/lib/english/listening/practice/http";
import { studentGateFor } from "@/lib/studentRouteAccess";

const ROOT = "/api/english/learn/listening/practice";
const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const ASSET = "4c1d2e3f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

/** 화면이 부른 요청 — 방법 · 주소(질의 빼고) */
type Call = { method: string; path: string };

/** 응답 몸 — 원천이 다음 줄에서 죽지 않을 만큼만(주소만 모은다) */
function bodyFor(path: string): unknown {
  if (path.endsWith("/sets")) return [];
  if (path.endsWith("/records")) return { rounds: [] };
  if (path.includes("/sets/"))
    return { setId: ID, items: [], steps: [], resumeNumber: null };
  return {};
}

function recordCalls(): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input, "http://localhost");
      calls.push({ method: init?.method ?? "GET", path: url.pathname });
      return new Response(JSON.stringify(bodyFor(url.pathname)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

/** 메서드마다 한 번 — 주소를 짓는 함수(소리 · 그림)는 따로 */
const CALLS: Record<string, (s: PracticeSource) => Promise<unknown>> = {
  sets: (s) => s.sets(),
  setItems: (s) => s.setItems(ID),
  roundRecord: (s) => s.roundRecord(ID),
  today: (s) => s.today(),
  calendar: (s) => s.calendar("2026-12"),
  studentGrade: (s) => s.studentGrade(),
  startRun: (s) =>
    s.startRun({ setId: ID, itemId: ID, dictationForm: "basic" }),
  getRun: (s) => s.getRun(ID),
  runEvent: (s) => s.runEvent(ID, 1, { type: "listened" }),
  startExam: (s) => s.startExam(ID),
  startHomeworkExam: (s) =>
    s.startHomeworkExam({ homeworkId: ID, homeworkDate: "2026-12-14" }),
  getExam: (s) => s.getExam(ID),
  examEvent: (s) => s.examEvent(ID, 1, { type: "next", index: 0 }),
  mediaProblem: (s) => s.mediaProblem(s.setAudioUrl(ID, ASSET)),
};
const URL_BUILDERS = ["setAudioUrl", "imageUrl", "examClip"];
/** 학생 신호를 보내는 길(보고서 signals.md §5) — 판 · 실전의 신호 주소(`signalUrl`)로 보낸다 */
const TRANSPORTS = ["signals"];

/** 화면의 소리 · 그림 주소 — 화면의 주소 함수로 */
function mediaUrls(source: PracticeSource): string[] {
  const clip = source.examClip({
    examId: ID,
    current: 3,
    finished: false,
    step: { audio: { assetId: ASSET, startMs: 0, endMs: 1000 } },
  } as never);
  return [
    source.setAudioUrl(ID, ASSET),
    source.imageUrl(ID, 2, "q1/stem.png"),
    clip!.url,
  ].map((u) => new URL(u, "http://localhost").pathname);
}

/** 경로 표의 줄 → 정규식(`{id}` · `{date}` 같은 자리는 한 조각 · 끝의 `**` 는 남은 전부) */
const pattern = (path: string) =>
  new RegExp(
    `^${ROOT}/${path
      .split("/")
      .map((seg) =>
        seg === "**"
          ? ".+"
          : /^\{[^}]+\}$/.test(seg)
            ? "[^/]+"
            : seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      )
      .join("/")}$`,
  );
const inTable = (call: Call) =>
  PRACTICE_STUDENT_ROUTES.some(
    (r) =>
      (r.method === call.method ||
        (r.method === "GET" && call.method === "HEAD")) &&
      pattern(r.path).test(call.path),
  );
const gateOpen = (call: Call) =>
  studentGateFor(false, call.method, call.path).kind === "allow";

describe("학생 화면이 부르는 주소 — 관문 · 학생 길(검토 B1)", () => {
  it("원천의 메서드를 전부 부른다(늘면 여기서 운다)", () => {
    const source = createHttpPracticeSource();
    expect(Object.keys(source).sort()).toEqual(
      [...Object.keys(CALLS), ...URL_BUILDERS, ...TRANSPORTS].sort(),
    );
  });

  it("학생 신호 — 판 · 실전의 신호 주소가 학생 관문 · 학생 길 표에 있다", async () => {
    const calls = recordCalls();
    const source = createHttpPracticeSource();
    for (const kind of ["run", "exam"] as const)
      await source.signals!.post(signalUrl({ kind, id: ID }), "{}");
    expect(calls).toHaveLength(2);
    expect(calls.every((c) => c.method === "POST")).toBe(true);
    expect(calls.filter((c) => !gateOpen(c))).toEqual([]);
    expect(calls.filter((c) => !inTable(c))).toEqual([]);
  });

  it("API — 화면이 부른 주소마다 학생 관문이 열고, 학생 길 표에 받는 줄이 있다", async () => {
    const calls = recordCalls();
    const source = createHttpPracticeSource();
    for (const call of Object.entries(CALLS))
      if (call[0] !== "mediaProblem") await call[1](source).catch(() => {});
    expect(calls.length).toBeGreaterThanOrEqual(Object.keys(CALLS).length - 1);
    const api = calls.filter((c) => !c.path.startsWith(`${ROOT}/media/`));
    expect(api.filter((c) => !gateOpen(c))).toEqual([]);
    expect(api.filter((c) => !inTable(c))).toEqual([]);
  });

  it("소리 · 그림 · 실전 소리 — 화면의 주소 함수로 지은 주소 · 음원 까닭 탐침(Range)이 관문 · 학생 길에 있다", async () => {
    const calls = recordCalls();
    const source = createHttpPracticeSource();
    await CALLS.mediaProblem!(source);
    const media: Call[] = [
      ...mediaUrls(source).map((path) => ({ method: "GET", path })),
      ...calls,
    ];
    expect(media.length).toBe(4);
    expect(media.filter((c) => !gateOpen(c))).toEqual([]);
    expect(media.filter((c) => !inTable(c))).toEqual([]);
  });
});
