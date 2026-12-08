// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ③ 해설 — `POST /api/english/extract/solution`(2026-12-08).
 * 문지기 · 꼴은 읽기 라우트와 같다(`englishExtractHandler` — authorizeStudio · 메뉴 studio · 열기 전 최고관리자만 · 415 · 413 · 400 ·
 * 감사 `ai.execute`). 🔴 관문(`accountRouteAllowed`)도 이 길을 같은 규칙으로 연다(20번 교훈 2026-10-20 — 라우트 시험이 관문을 건너뛰었다).
 * 모델은 수학 해설과 같은 길(Sonnet 5.5 · solution · 생각 강도 medium). 그림은 도표 문항만. 모델(`runModelApi`)은 모킹한다.
 */
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/studio-ai/api", async (original) => ({
  ...(await original<typeof import("@/lib/studio-ai/api")>()),
  runModelApi: vi.fn(),
}));

import { POST } from "@/app/api/english/extract/solution/route";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { englishExtractSolutionResponseSchema } from "@/contracts/englishExtract.contract";
import { recordAudit } from "@/lib/audit";
import {
  accountRouteAllowed,
  englishRouteAllowed,
} from "@/lib/accountRouteAccess";
import { auth } from "@/lib/auth";
import { getSessionUser } from "@/lib/session";
import { runModelApi } from "@/lib/studio-ai/api";
import {
  STUDIO_AI_PLATFORM_BODY_LIMIT,
  STUDIO_AI_TOO_LARGE,
} from "@/lib/studio-ai/limits";

const origin = "https://math.example";
const PATH = "/api/english/extract/solution";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${origin}${PATH}`, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { origin, "content-type": "application/json", ...headers },
  });

const question = {
  prompt: "다음 글의 목적으로 가장 적절한 것은?",
  points: 2.5,
  given: "",
  passage:
    "Dear Residents,\n\nOur town library will close for repairs from May 3 to May 10.",
  notes: [],
  options: ["휴관 안내", "개관 홍보", "기한 연장", "시청 이전", "봉사자 모집"],
  optionHeader: null,
  figure: null,
  warnings: [],
};
const body = {
  kind: "question" as const,
  label: "18",
  grade: "고1",
  sourceName: "합성 시험지.pdf",
  question,
  heads: [],
};
const modelAnswer = JSON.stringify({
  answer: "①",
  kind: "글의 목적 파악",
  translation:
    "주민 여러분께,\n\n우리 마을 도서관은 5월 3일부터 5월 10일까지 수리를 위해 문을 닫습니다.",
  explanation: "도서관 휴관을 알리는 글이다. 따라서 가장 적절한 것은 ①이다.",
  evidence: ["Our town library will close for repairs from May 3 to May 10."],
  distractors: [{ mark: "②", reason: "개관은 언급되지 않았다." }],
  vocabulary: [{ term: "repair", meaning: "수리" }],
  warnings: [],
});
let chartUrl = "";

const director = {
  id: "teacher",
  name: "teacher",
  email: "teacher@example.test",
  isAdmin: false,
  isSuperAdmin: true,
  menus: ["studio"],
};

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("AUTH_URL", origin);
  for (const name of ["GEMINI", "DEEPSEEK", "ANTHROPIC", "OPENAI"])
    vi.stubEnv(`${name}_API_KEY`, "unit-test-key");
  for (const name of [
    "STUDIO_AI_SOLUTION_VENDOR",
    "STUDIO_AI_ANTHROPIC_MODEL",
    "STUDIO_AI_DEEPSEEK_MODEL",
  ])
    vi.stubEnv(name, "");
  vi.mocked(getSessionUser).mockResolvedValue(director as never);
  vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
    user: { id: "teacher", role: "director" },
  });
  if (!chartUrl)
    chartUrl = `data:image/png;base64,${(
      await sharp({
        create: { width: 40, height: 30, channels: 3, background: "#fff" },
      })
        .png()
        .toBuffer()
    ).toString("base64")}`;
  vi.mocked(runModelApi).mockResolvedValue(modelAnswer);
});
afterEach(() => vi.unstubAllEnvs());

describe("문지기 — 읽기 라우트와 같은 authorizeStudio · 메뉴 studio", () => {
  it("로그인이 없으면 401 · 모델을 부르지 않는다", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    expect((await POST(post(body))).status).toBe(401);
    expect(runModelApi).not.toHaveBeenCalled();
  });

  it("메뉴 «문제 추출»이 없으면 403 · 다른 출처 403 · 검수 계정 403", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      ...director,
      menus: ["bank", "english-school", "english-maker", "english-library"],
    } as never);
    expect((await POST(post(body))).status).toBe(403);
    vi.mocked(getSessionUser).mockResolvedValue(director as never);
    expect(
      (await POST(post(body, { origin: "https://foreign.test" }))).status,
    ).toBe(403);
    vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
      user: { id: "teacher", role: "reviewer" },
    });
    expect((await POST(post(body))).status).toBe(403);
    expect(runModelApi).not.toHaveBeenCalled();
  });

  it("열기 전에는 studio 메뉴가 있어도 최고관리자가 아니면 403", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      ...director,
      isSuperAdmin: false,
    } as never);
    expect((await POST(post(body))).status).toBe(403);
    expect(runModelApi).not.toHaveBeenCalled();
  });

  it("관문(accountRouteAllowed)도 이 길을 studio 메뉴로 연다 — POST 만 · 열기 전에는 최고관리자만", () => {
    const account = {
      isAdmin: true,
      isSuperAdmin: true,
      branchId: null,
      branchRole: null,
      approvalStatus: "approved",
      menus: ["studio"],
    } as AccountAccess;
    expect(accountRouteAllowed(account, "POST", PATH)).toBe(true);
    expect(accountRouteAllowed(account, "GET", PATH)).toBe(false);
    expect(
      accountRouteAllowed(
        { ...account, menus: ["english-school", "english-library", "bank"] },
        "POST",
        PATH,
      ),
    ).toBe(false);
    expect(
      accountRouteAllowed({ ...account, isSuperAdmin: false }, "POST", PATH),
    ).toBe(false);
    expect(englishRouteAllowed(["studio"], "POST", PATH)).toBe(true);
    // 비슷한 이름의 다른 길은 열지 않는다
    expect(englishRouteAllowed(["studio"], "POST", `${PATH}/extra`)).toBe(
      false,
    );
  });
});

describe("요청 검사 — 모델을 부르기 전에", () => {
  it("JSON 아님 415 · 본문 상한 413 · 계약 위반 400", async () => {
    expect(
      (await POST(post(body, { "content-type": "text/plain" }))).status,
    ).toBe(415);
    const large = await POST(
      post(body, {
        "content-length": String(STUDIO_AI_PLATFORM_BODY_LIMIT + 1),
      }),
    );
    expect(large.status).toBe(413);
    expect(await large.json()).toEqual({ error: STUDIO_AI_TOO_LARGE });
    expect((await POST(post({ ...body, kind: "page" }))).status).toBe(400);
    expect(
      (await POST(post({ ...body, imageDataUrl: "data:text/html;base64,AA" })))
        .status,
    ).toBe(400);
    expect(runModelApi).not.toHaveBeenCalled();
  });
});

describe("해설 — 수학 해설과 같은 모델 길", () => {
  it("solution 길(Sonnet 5.5 · 생각 강도는 배관의 기본 medium)로 부르고 그림은 보내지 않는다 · 감사 ai.execute", async () => {
    const response = await POST(post(body));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(englishExtractSolutionResponseSchema.safeParse(result).success).toBe(
      true,
    );
    expect(result).toMatchObject({
      kind: "question",
      solution: { answer: "①", warnings: [] },
    });
    const call = vi.mocked(runModelApi).mock.calls[0][0];
    expect(call).toMatchObject({
      vendor: "anthropic",
      model: "claude-sonnet-5-5",
      action: "solution",
    });
    expect(call.effort).toBeUndefined();
    expect(call.imageDataUrl).toBeUndefined();
    expect(call.prompt).toContain("Our town library will close");
    expect(call.prompt).not.toContain("손글씨");
    expect(recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ai.execute",
        outcome: "success",
        details: expect.objectContaining({ task: "english-extract-solution" }),
      }),
    );
  });

  it("도표 문항은 그림을 같이 보내고 «손글씨는 근거가 아니다»를 넣는다", async () => {
    const response = await POST(
      post({
        ...body,
        question: { ...question, figure: "연도별 독서량 막대그래프" },
        imageDataUrl: chartUrl,
      }),
    );
    expect(response.status).toBe(200);
    const call = vi.mocked(runModelApi).mock.calls[0][0];
    expect(call.imageDataUrl).toBe(chartUrl);
    expect(call.prompt).toContain("손글씨 표시");
  });

  it("도표 문항인데 그림이 없거나, 해설 모델이 그림을 못 받으면(DeepSeek) 부르지 않고 422", async () => {
    const chart = { ...body, question: { ...question, figure: "막대그래프" } };
    const missing = await POST(post(chart));
    expect(missing.status).toBe(422);
    expect((await missing.json()).error).toMatch(/^그림이 필요한 문항입니다\./);
    vi.stubEnv("STUDIO_AI_SOLUTION_VENDOR", "deepseek");
    expect(
      (await POST(post({ ...chart, imageDataUrl: chartUrl }))).status,
    ).toBe(422);
    expect(runModelApi).not.toHaveBeenCalled();
    // 그림이 필요 없는 문항은 DeepSeek 로도 푼다 — 그림 없이
    expect((await POST(post(body))).status).toBe(200);
    expect(vi.mocked(runModelApi).mock.calls[0][0]).toMatchObject({
      vendor: "deepseek",
      action: "solution",
    });
    expect(
      vi.mocked(runModelApi).mock.calls[0][0].imageDataUrl,
    ).toBeUndefined();
  });

  it("머리(group)는 공통 지문 해석 · 어휘만", async () => {
    vi.mocked(runModelApi).mockResolvedValue(
      JSON.stringify({
        translation: "많은 새들이 해마다 먼 거리를 이동한다.",
        vocabulary: [{ term: "distance", meaning: "거리" }],
        warnings: [],
      }),
    );
    const response = await POST(
      post({
        kind: "group",
        label: "[3~4]",
        grade: "고1",
        sourceName: null,
        head: {
          instruction: "[3~4] 다음 글을 읽고 물음에 답하시오.",
          passage: "Many birds travel long distances every year.",
          notes: [],
          warnings: [],
        },
        questions: [{ label: "3", fields: { ...question, passage: "" } }],
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      kind: "group",
      solution: {
        translation: "많은 새들이 해마다 먼 거리를 이동한다.",
        vocabulary: [{ term: "distance", meaning: "거리" }],
        warnings: [],
      },
    });
  });
});

describe("못 읽은 답은 한 번 더 묻는다", () => {
  it("두 번째에 읽히면 200", async () => {
    vi.mocked(runModelApi)
      .mockResolvedValueOnce("죄송합니다.")
      .mockResolvedValueOnce(modelAnswer);
    expect((await POST(post(body))).status).toBe(200);
    expect(runModelApi).toHaveBeenCalledTimes(2);
  });

  it("두 번 다 못 읽으면 502 — 세 번 묻지 않는다", async () => {
    vi.mocked(runModelApi).mockResolvedValue("죄송합니다.");
    const response = await POST(post(body));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: "해설을 만들지 못했습니다. 다시 시도해 주세요.",
    });
    expect(runModelApi).toHaveBeenCalledTimes(2);
  });

  it("모델 연결이 없으면 503 · 부르지 않는다", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await POST(post(body))).status).toBe(503);
    expect(runModelApi).not.toHaveBeenCalled();
  });
});
