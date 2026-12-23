// @vitest-environment node
/**
 * 지문 과제 — «AI 판정 제안»을 화면에서 켜고 끄기(원장님 2026-12-24 «ai 판정은 on/off 할 수 있게»).
 *
 * 서버 변수(키 · 단가)가 갖춰져 있어도 이 스위치가 켜져 있을 때만 모델을 부른다. 아무도 안 켰으면 꺼짐이다.
 * 실제 서비스와 라우터를 PGlite 위에서 돈다. 🔴 전송은 언제나 대역이다.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import type { SuggestionSettings } from "@/lib/english/reading/suggestions/settings";
import type { SuggestionSend } from "@/lib/english/reading/suggestions/transport.server";

import { readingSourceSet } from "../helpers/englishReadingFixture";
import {
  KIM,
  readingTeacherWorld,
  TEACHER,
} from "../helpers/readingTeacherWorld";

const ESSAY: EnglishQuestion = {
  type: "서술형",
  prompt: "사람들이 바라는 것을 영어 한 문장으로 쓰시오.",
  options: [],
  answer: "They want to protect its home.",
  explanation: "해설",
  evidence: "Many people want to protect its home.",
};
const SET = readingSourceSet(1, [ESSAY]);
const ON: SuggestionSettings = {
  model: "claude-sonnet-5-5",
  effort: "low",
  maxOutputTokens: 4_000,
  tokenNanoUsd: { input: 2_000, output: 10_000 },
  capNanoUsd: 30_000_000_000,
  maxConcurrent: 4,
};
let settings: SuggestionSettings | null;
const send = vi.fn<SuggestionSend>();
beforeEach(() => {
  settings = ON;
  send.mockReset().mockImplementation(async () => ({
    text: JSON.stringify({
      note: "표현만 다르고 뜻이 같습니다.",
      category: "sameMeaning",
      verdict: "correct",
      confidence: "high",
    }),
    tokens: { input: 900, output: 120 },
  }));
});

const world = async (
  options: Parameters<typeof readingTeacherWorld>[0] = {},
) => {
  const w = await readingTeacherWorld({
    sets: [SET],
    suggestion: { settings: () => settings, send },
    suggestionOn: null,
    superAdmin: true,
    ...options,
  });
  const http = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(
      `https://app.test/api/english/reading/${path}`,
      {
        method,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
    );
    return { status: response.status, body: await response.json() };
  };
  const solved = async () => {
    const { id } = await w.give();
    await w.solve(id, KIM, { 1: "They hope to save its home." });
    return id;
  };
  const stored = async () =>
    (
      await w.pg.query<{ value: unknown; by: string; at: string }>(
        `SELECT value, updated_by_id::text AS by, updated_at::text AS at FROM app_setting`,
      )
    ).rows;
  return { ...w, http, solved, stored };
};

describe("AI 판정 제안 스위치", () => {
  it("아무도 안 켰으면 꺼짐 — 서버 변수가 갖춰져 있어도 부르지 않고, 기록에 제안 칸이 없다", async () => {
    const w = await world();
    expect((await w.http("GET", "suggestion-switch")).body).toEqual({
      data: { on: false, monthlyUsd: 30, canChange: true },
    });
    const task = await w.solved();
    expect(
      await w.service.studentRecord(w.access, task, KIM),
    ).not.toHaveProperty("suggestions");
    await expect(w.service.suggest(w.access, task, KIM)).rejects.toMatchObject({
      status: 409,
      code: "SUGGESTION_OFF",
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("켜면 부르고, 끄면 다시 부르지 않는다 — 누가 언제 바꿨는지 남는다", async () => {
    const w = await world();
    const task = await w.solved();
    expect(await w.http("POST", "suggestion-switch", { on: true })).toEqual({
      status: 200,
      body: { data: { on: true, monthlyUsd: 30, canChange: true } },
    });
    expect(await w.stored()).toEqual([
      { value: { on: true }, by: TEACHER, at: "2026-12-23 01:00:00" },
    ]);
    expect(await w.service.studentRecord(w.access, task, KIM)).toHaveProperty(
      "suggestions",
      {},
    );
    expect(await w.service.suggest(w.access, task, KIM)).toMatchObject({
      added: 1,
    });
    expect(send).toHaveBeenCalledTimes(1);

    expect(
      (await w.http("POST", "suggestion-switch", { on: false })).body.data.on,
    ).toBe(false);
    expect(await w.stored()).toHaveLength(1);
    await expect(w.service.suggest(w.access, task, KIM)).rejects.toMatchObject({
      code: "SUGGESTION_OFF",
    });
    expect(
      await w.service.studentRecord(w.access, task, KIM),
    ).not.toHaveProperty("suggestions");
    expect(send).toHaveBeenCalledTimes(1);
    expect(w.switched.mock.calls).toEqual([
      [TEACHER, true],
      [TEACHER, false],
    ]);
  });

  it("최고관리자만 바꾼다 — 다른 교사는 403 이고 값이 그대로다", async () => {
    const w = await world({ superAdmin: false });
    expect((await w.http("GET", "suggestion-switch")).body.data).toEqual({
      on: false,
      monthlyUsd: 30,
      canChange: false,
    });
    expect(
      await w.http("POST", "suggestion-switch", { on: true }),
    ).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN" } } });
    expect(await w.stored()).toEqual([]);
    expect(w.switched).not.toHaveBeenCalled();
  });

  it("서버 변수가 없으면 켤 수 없다 — 끄는 것은 언제나 된다", async () => {
    const w = await world({ suggestionOn: true });
    settings = null;
    expect((await w.http("GET", "suggestion-switch")).body.data).toEqual({
      on: false,
      monthlyUsd: null,
      canChange: true,
    });
    expect(
      await w.http("POST", "suggestion-switch", { on: true }),
    ).toMatchObject({
      status: 409,
      body: { error: { code: "SUGGESTION_UNAVAILABLE" } },
    });
    expect(
      (await w.http("POST", "suggestion-switch", { on: false })).status,
    ).toBe(200);
    settings = ON;
    expect((await w.http("GET", "suggestion-switch")).body.data.on).toBe(false);
  });

  it("모르는 값은 꺼짐이고, 꼴이 다른 요청은 400 이다", async () => {
    const w = await world();
    for (const value of ['"on"', '{"on":"true"}', '{"on":1}', "true", "null"]) {
      await w.pg.query(
        `INSERT INTO app_setting(key, value, updated_at) VALUES ('english.reading-suggestion', $1::jsonb, now())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [value],
      );
      expect(
        (await w.http("GET", "suggestion-switch")).body.data.on,
        value,
      ).toBe(false);
    }
    for (const body of [{}, { on: "true" }, { on: true, cap: 100 }])
      expect((await w.http("POST", "suggestion-switch", body)).status).toBe(
        400,
      );
  });
});
