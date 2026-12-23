// @vitest-environment node
/** AI 듣기 라우트 둘 — 관문의 차례 · 동시 수 · 오류 갈래. 모델도 목소리도 부르지 않는다(전부 모킹). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  script: vi.fn(),
  speech: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.session }));
vi.mock("@/lib/english/listening/media/storageApi", () => ({
  readListeningStorageConfig: () => null,
  createListeningStorageApi: vi.fn(),
}));
vi.mock("@/lib/english/listening/generate/script", () => ({
  generateListeningScript: mocks.script,
}));
vi.mock("@/lib/english/listening/generate/speechService", () => ({
  createGroupSpeech: mocks.speech,
}));

import { POST as generate } from "@/app/api/english/listening/generate/route";
import { POST as speech } from "@/app/api/english/listening/generate/speech/route";
import { listeningGenerateResponseSchema } from "@/contracts/englishListeningGenerate.contract";
import { AI_BUSY_MESSAGE, resetAiAdmission } from "@/lib/aiAdmission";
import {
  AiCapacityError,
  AiConfigError,
  AiGenerationError,
} from "@/lib/ai/errors";
import { EnglishDraftRejectedError } from "@/lib/english/generate";
import { LISTENING_VOICE_ENV } from "@/lib/english/listening/generate/voices";
import { ListeningVoiceError } from "@/lib/english/listening/generate/voices/types";
import { ListeningMediaError } from "@/lib/english/listening/media/errors";
import { conflict, denied } from "@/lib/english/listening/runtime/database";

const ID = "00000000-0000-4000-8000-000000000001";
const LINE = "00000000-0000-4000-8000-000000000002";
const draft = {
  title: "소풍 준비",
  items: [
    {
      type: "detail",
      prompt: "여자가 가져올 물건을 고르시오.",
      lines: [
        {
          id: LINE,
          speaker: "M",
          text: "Bring some juice.",
          translation: "해석",
        },
      ],
      choices: ["담요", "주스", "빵", "모자", "공"],
      answer: 2,
      explanation: "주스를 부탁했습니다.",
      evidenceLineIds: [LINE],
    },
  ],
};
const routes = [
  {
    name: "대본",
    path: "/api/english/listening/generate",
    call: generate,
    work: mocks.script,
    body: { grade: "고1", difficulty: "mid", count: 1, types: ["detail"] },
    done: draft,
  },
  {
    name: "음성",
    path: "/api/english/listening/generate/speech",
    call: speech,
    work: mocks.speech,
    body: {
      setId: ID,
      groupId: ID,
      expectedRevision: 3,
      grade: "고1",
      difficulty: "mid",
    },
    done: {
      setId: ID,
      revision: 4,
      group: {
        id: ID,
        audio: { assetId: ID, sha256: "a".repeat(64), durationMs: 1000 },
        transcript: {
          revision: 1,
          text: "",
          spokenText: "",
          translation: null,
        },
        questions: [],
        reviews: { content: null, audio: null, alignment: null },
      },
      boughtLines: 1,
      reusedLines: 0,
      boughtChars: 17,
      voice: { vendor: "elevenlabs", model: "가짜" },
    },
  },
];
type Route = (typeof routes)[number];
const post = (
  route: Route,
  body: unknown = route.body,
  origin = "http://localhost",
) =>
  // withErrorLog 가 감싼 손잡이 — 이 두 라우트는 둘째 인자가 없다
  (route.call as (request: Request) => Promise<Response>)(
    new Request(`http://localhost${route.path}`, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
const codeOf = async (response: Response) =>
  ((await response.json()) as { error: { code: string } }).error.code;

beforeEach(() => {
  vi.clearAllMocks();
  resetAiAdmission();
  vi.stubEnv("AUTH_URL", "");
  vi.stubEnv("NEXTAUTH_URL", "");
  vi.stubEnv("ENGLISH_LISTENING_ENABLED", "");
  vi.stubEnv(LISTENING_VOICE_ENV, "elevenlabs");
  vi.stubEnv("ELEVENLABS_API_KEY", "가짜-열쇠");
  mocks.session.mockResolvedValue({
    id: ID,
    menus: ["english-maker", "english-listening"],
  });
  for (const { work, done } of routes) work.mockResolvedValue(done);
});
afterEach(() => vi.unstubAllEnvs());

describe.each(routes)("$name 만들기 라우트", (route) => {
  it("다 맞으면 200 이고 계약의 꼴이다", async () => {
    const response = await post(route);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ data: route.done });
  });
  it("로그인 401 · 다른 사이트 403 · 메뉴 하나만 403 — 일을 시작하지 않는다", async () => {
    mocks.session.mockResolvedValueOnce(null);
    expect((await post(route)).status).toBe(401);
    expect(
      (await post(route, route.body, "https://elsewhere.test")).status,
    ).toBe(403);
    for (const menus of [["english-maker"], ["english-listening"], []]) {
      mocks.session.mockResolvedValueOnce({ id: ID, menus });
      expect((await post(route)).status).toBe(403);
    }
    vi.stubEnv("ENGLISH_LISTENING_ENABLED", "false");
    expect((await post(route)).status).toBe(403);
    expect(route.work).not.toHaveBeenCalled();
  });
  it("모르는 칸 · 빈 본문은 400", async () => {
    for (const body of [{ ...route.body, extra: 1 }, {}, null])
      expect((await post(route, body)).status).toBe(400);
    expect(route.work).not.toHaveBeenCalled();
  });
  it("한 사람이 동시에 둘까지고, 끝나면 자리를 돌려준다", async () => {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    route.work.mockImplementation(async () => {
      await gate;
      return route.done;
    });
    const running = [post(route), post(route)];
    await vi.waitFor(() => expect(route.work).toHaveBeenCalledTimes(2));
    const third = await post(route);
    expect(third.status).toBe(429);
    expect(await third.json()).toMatchObject({
      error: { message: AI_BUSY_MESSAGE },
    });
    finish();
    await Promise.all(running);
    route.work.mockRejectedValueOnce(new AiGenerationError("실패"));
    await post(route).catch(() => {});
    expect((await post(route)).status).toBe(200);
  });
});

describe("대본 만들기의 오류", () => {
  const [route] = routes;
  it.each([
    [new AiCapacityError("길이"), 502, "AI_GENERATION_FAILED"],
    [new AiConfigError("열쇠"), 503, "AI_GENERATION_FAILED"],
    [new AiGenerationError("실패"), 502, "AI_GENERATION_FAILED"],
    [
      new EnglishDraftRejectedError([{ question: 0, message: "근거 없음" }]),
      502,
      "ENGLISH_DRAFT_REJECTED",
    ],
  ])("%s", async (cause, status, code) => {
    mocks.script.mockRejectedValue(cause);
    const response = await post(route);
    expect(response.status).toBe(status);
    expect(await codeOf(response)).toBe(code);
  });
  it("프롬프트 판이 응답에 실린다", async () => {
    const body = listeningGenerateResponseSchema.parse(
      await (await post(route)).json(),
    );
    expect(body.model.promptVersion).toBe("l2");
  });
});

describe("음성 만들기의 오류", () => {
  const route = routes[1];
  it("목소리를 고르기 전에는 503 이고 아무것도 사지 않는다", async () => {
    vi.stubEnv(LISTENING_VOICE_ENV, "");
    const response = await post(route);
    expect(response.status).toBe(503);
    expect(mocks.speech).not.toHaveBeenCalled();
  });
  it.each([
    [new ListeningVoiceError("거절", 400), 502],
    [new DOMException("늦음", "TimeoutError"), 504],
    [conflict(), 409],
    [denied(), 404],
    [new ListeningMediaError("quota_exceeded"), 413],
  ])("%s", async (cause, status) => {
    mocks.speech.mockRejectedValue(cause);
    const response = await post(route);
    expect(response.status).toBe(status);
    expect(JSON.stringify(await response.json())).not.toContain("거절");
  });
});

describe("개발 서버 — 지문 만들기와 같은 스위치", () => {
  const [script, voice] = routes;
  beforeEach(() => vi.stubEnv("NODE_ENV", "development"));
  it("켜지 않으면 대본은 구독 CLI 로만, 음성은 만들지 않는다", async () => {
    vi.stubEnv("ENGLISH_DEV_AI", "");
    vi.stubEnv("DEV_AI_MODE", "");
    // 구독 CLI 가 설정되지 않은 개발 서버 — 유료 API 로 내려가지 않고 503
    expect((await post(script)).status).toBe(503);
    expect((await post(voice)).status).toBe(503);
    expect(mocks.script).not.toHaveBeenCalled();
    expect(mocks.speech).not.toHaveBeenCalled();
  });
  it("cli 로 켜면 음성은 만들고, 대본은 여전히 유료 API 로 내려가지 않는다", async () => {
    vi.stubEnv("ENGLISH_DEV_AI", "cli");
    vi.stubEnv("DEV_AI_MODE", "");
    expect((await post(script)).status).toBe(503);
    expect(mocks.script).not.toHaveBeenCalled();
    expect((await post(voice)).status).toBe(200);
  });
  it("api 로 켜면 운영과 같은 길로 간다", async () => {
    vi.stubEnv("ENGLISH_DEV_AI", "api");
    expect((await post(script)).status).toBe(200);
    // 구독 CLI 전송을 넣지 않는다 — 기본 전송(Claude API)이 쓰인다
    expect(mocks.script.mock.calls[0][1]).toEqual({ transport: undefined });
    expect((await post(voice)).status).toBe(200);
  });
});
