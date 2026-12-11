/**
 * 듣기평가 연습 — 운영 원천(학생 API `/api/english/learn/listening/practice/…`). fetch 를 갈아 끼워
 * 주소 · 본문 · 거절의 꼴(409 MOVED_ON 의 새 실전 상태)을 본다. 음원 · 그림 주소는 세트 저장소 갈래의 이름과 같다.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { createHttpPracticeSource } from "@/components/learn/english-listening/practice/httpPracticeSource";
import { PracticeSourceError } from "@/components/learn/english-listening/practice/source";
import {
  PRACTICE_MEDIA_BASE as SCREEN_MEDIA_BASE,
  practiceMediaPaths as screenMediaPaths,
} from "@/components/learn/english-listening/practice/practiceMedia";
import {
  PRACTICE_MEDIA_BASE as STORE_MEDIA_BASE,
  practiceMediaPaths as storeMediaPaths,
} from "@/lib/english/listening/practice/mediaPaths";

const SET = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e01";
const EXAM = "9b0e3f7a-1c2d-4e5f-8a9b-000000000001";

type Call = { url: string; method: string; body: unknown };

function stub(
  reply: (call: Call) => { status?: number; body: unknown },
): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const call: Call = {
        url: input,
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      };
      calls.push(call);
      const out = reply(call);
      return new Response(JSON.stringify(out.body), {
        status: out.status ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const BASE = "/api/english/learn/listening/practice";

describe("운영 원천", () => {
  it("회차 목록 — GET sets 에 학생 기록(GET records)을 얹는다 · 기록 길이 없으면(404) 기록 없이", async () => {
    const calls = stub((call) =>
      call.url === `${BASE}/sets`
        ? {
            body: [
              {
                setId: SET,
                grade: "middle2",
                year: 2026,
                round: 1,
                kind: "original",
                items: 20,
              },
            ],
          }
        : call.url === `${BASE}/records`
          ? {
              body: {
                rounds: [
                  {
                    setId: SET,
                    grade: "middle2",
                    year: 2026,
                    round: 1,
                    kind: "original",
                    total: 20,
                    done: 7,
                    firstTryCorrect: 5,
                    dictationAverage: 82,
                    sentencePlays: 9,
                    byType: {},
                    items: [],
                    // 이어 할 번호(검토 F7 · 연습 서버 §0 47) — «이어 하기 · 7번까지»
                    resumeNumber: 8,
                  },
                ],
              },
            }
          : {
              status: 404,
              body: { error: { code: "NOT_FOUND", message: "" } },
            },
    );
    const source = createHttpPracticeSource();
    const sets = await source.sets();
    expect(sets[0]).toMatchObject({
      setId: SET,
      items: 20,
      progress: {
        firstTry: 5,
        done: 7,
        dictationAverage: 82,
        resumeNumber: 8,
      },
    });
    expect(calls.map((c) => c.url)).toEqual([
      `${BASE}/sets`,
      `${BASE}/records`,
    ]);

    stub((call) =>
      call.url === `${BASE}/sets`
        ? { body: [] }
        : { status: 404, body: { error: { code: "NOT_FOUND", message: "" } } },
    );
    expect(await createHttpPracticeSource().sets()).toEqual([]);
  });

  it("회차의 문항 차례 — GET sets/{id} 의 items · 이어 할 번호(검토 F7 · 연습 서버 §0 47) · 길이 없으면(404) null", async () => {
    const OTHER = "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e03";
    stub((call) =>
      call.url === `${BASE}/sets/${SET}`
        ? {
            body: {
              setId: SET,
              items: [{ itemId: "a", number: 1, type: "detail" }],
              steps: [{ itemIds: ["a"] }],
              // 한 회독을 다 했다
              resumeNumber: null,
            },
          }
        : call.url === `${BASE}/sets/${OTHER}`
          ? {
              body: {
                setId: OTHER,
                items: [{ itemId: "b", number: 1, type: "detail" }],
                steps: [{ itemIds: ["b"] }],
                resumeNumber: 6,
              },
            }
          : {
              status: 404,
              body: { error: { code: "NOT_FOUND", message: "" } },
            },
    );
    const source = createHttpPracticeSource();
    expect(await source.setItems(SET)).toEqual({
      items: [{ itemId: "a", number: 1, type: "detail" }],
      resumeNumber: null,
    });
    expect((await source.setItems(OTHER))?.resumeNumber).toBe(6);
    expect(
      await source.setItems("7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e02"),
    ).toBeNull();
  });

  it("회차 기록 하나 — GET records?setId= 의 회차 줄 · 문항 칸 그대로 · 없으면(404 · 줄 없음) null(검토 F8)", async () => {
    const items = [
      {
        itemId: "a",
        number: 1,
        type: "detail",
        done: true,
        firstTryCorrect: false,
        dictationFirstScore: 64,
        dictationFirstPassed: false,
        sentencePlays: 3,
        elapsedMs: 95_000,
      },
    ];
    const calls = stub((call) =>
      call.url === `${BASE}/records?setId=${SET}`
        ? {
            body: {
              rounds: [
                {
                  setId: SET,
                  grade: "middle2",
                  year: 2026,
                  round: 1,
                  kind: "original",
                  total: 20,
                  done: 20,
                  firstTryCorrect: 14,
                  dictationAverage: 81,
                  sentencePlays: 9,
                  resumeNumber: null,
                  items,
                  byType: {
                    detail: { total: 5, done: 5, firstTryCorrect: 4 },
                  },
                },
              ],
            },
          }
        : { status: 404, body: { error: { code: "NOT_FOUND", message: "" } } },
    );
    const source = createHttpPracticeSource();
    expect(await source.roundRecord(SET)).toEqual({
      setId: SET,
      total: 20,
      done: 20,
      firstTryCorrect: 14,
      dictationAverage: 81,
      sentencePlays: 9,
      byType: { detail: { total: 5, done: 5, firstTryCorrect: 4 } },
      items,
    });
    expect(calls[0]!.url).toBe(`${BASE}/records?setId=${SET}`);
    expect(
      await source.roundRecord("7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e02"),
    ).toBeNull();
  });

  it("음원 까닭 — 첫 바이트만 다시 받아 거절을 읽는다 · 받을 수 있으면 null(검토 B2)", async () => {
    const seen: (string | null)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string, init?: RequestInit) => {
        seen.push(new Headers(init?.headers).get("range"));
        return input.endsWith("/ok")
          ? new Response("x", { status: 206 })
          : new Response(
              JSON.stringify({
                error: { code: "ALREADY_PLAYED", message: "이미 들었다" },
              }),
              { status: 409, headers: { "Content-Type": "application/json" } },
            );
      }),
    );
    const source = createHttpPracticeSource();
    expect(await source.mediaProblem("/media/ok")).toBeNull();
    const problem = await source.mediaProblem("/media/exam");
    expect(problem).toBeInstanceOf(PracticeSourceError);
    expect(problem).toMatchObject({ status: 409, code: "ALREADY_PLAYED" });
    expect(seen).toEqual(["bytes=0-0", "bytes=0-0"]);
  });

  it("사건 — POST runs/{id}/events · 본문은 { revision, event }", async () => {
    const calls = stub(() => ({ body: { runId: "r", revision: 3 } }));
    const source = createHttpPracticeSource();
    await source.runEvent("r", 2, { type: "answer", choice: 3 });
    expect(calls[0]).toEqual({
      url: `${BASE}/runs/r/events`,
      method: "POST",
      body: { revision: 2, event: { type: "answer", choice: 3 } },
    });
  });

  it("409 MOVED_ON — 까닭 코드와 본문의 새 실전 상태를 거절에 싣는다", async () => {
    const moved = { examId: EXAM, revision: 5, current: 1 };
    stub(() => ({
      status: 409,
      body: {
        exam: moved,
        error: { code: "MOVED_ON", message: "다음 문항으로 넘어갔습니다." },
      },
    }));
    const source = createHttpPracticeSource();
    const error = await source
      .examEvent(EXAM, 4, {
        type: "answer",
        index: 0,
        itemId: "7a1d0f3c-2b4e-4c5d-8e6f-0a1b2c3d4e11",
        choice: 2,
      })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PracticeSourceError);
    expect(error).toMatchObject({ status: 409, code: "MOVED_ON", exam: moved });
  });

  it("409 NOT_YET — 새 상태와 안 고른 «다음»을 받기까지 남은 ms 를 싣는다(연습 서버 5차 §0-22)", async () => {
    const view = { examId: EXAM, revision: 6, current: 2 };
    stub(() => ({
      status: 409,
      body: {
        exam: view,
        remainingMs: 1_250,
        error: { code: "NOT_YET", message: "아직입니다." },
      },
    }));
    const error = await createHttpPracticeSource()
      .examEvent(EXAM, 6, { type: "next", index: 2 })
      .catch((e: unknown) => e);
    expect(error).toMatchObject({
      status: 409,
      code: "NOT_YET",
      exam: view,
      remainingMs: 1_250,
    });
  });

  it("음원 · 그림 주소는 세트 저장소 갈래의 practiceMediaPaths 와 같다 · 실전 소리는 걸음만 든 음원(0 ~ 길이) · 번호는 걸음 번호", () => {
    const source = createHttpPracticeSource();
    // 세트 저장소의 길(mediaPaths.ts) 그대로 — 두 벌은 아래 «짝» 시험이 묶는다
    expect(source.setAudioUrl(SET, "asset-1")).toBe(
      `${BASE}/media/sets/${SET}/audio/asset-1`,
    );
    // 그림은 판을 싣는다(응답의 setVersion · store.md §14.1)
    expect(source.imageUrl(SET, 3, "q 1/stem.png")).toBe(
      `${BASE}/media/sets/${SET}/images/q%201/stem.png?v=3`,
    );
    expect(
      source.examClip({
        examId: EXAM,
        current: 3,
        finished: false,
        step: { audio: { assetId: "x", startMs: 20_000, endMs: 26_500 } },
      } as never),
    ).toEqual({
      url: `${BASE}/media/exams/${EXAM}/items/3/audio`,
      startMs: 0,
      endMs: 6_500,
    });
    expect(
      source.examClip({
        examId: EXAM,
        current: 3,
        finished: true,
        step: null,
      } as never),
    ).toBeNull();
  });

  it("주소 함수 두 벌 짝 — 화면(practiceMedia.ts · 영어 울타리라 서버 파일을 못 부른다)과 세트 저장소(mediaPaths.ts)가 글자까지 같다", () => {
    expect(SCREEN_MEDIA_BASE).toBe(STORE_MEDIA_BASE);
    expect(Object.keys(screenMediaPaths).sort()).toEqual(
      Object.keys(storeMediaPaths).sort(),
    );
    for (const asset of ["asset-1", EXAM])
      expect(screenMediaPaths.setAudio(SET, asset)).toBe(
        storeMediaPaths.setAudio(SET, asset),
      );
    for (const step of [1, 19, 20])
      expect(screenMediaPaths.examAudio(EXAM, step)).toBe(
        storeMediaPaths.examAudio(EXAM, step),
      );
    for (const [version, key] of [
      [1, "a.png"],
      [3, "q 1/stem.png"],
      [12, "listening-original/middle2/2026-2/q01 #?%.png"],
      [2, "그림/보기 ①.png"],
    ] as const)
      expect(screenMediaPaths.image(SET, version, key)).toBe(
        storeMediaPaths.image(SET, version, key),
      );
  });
});
