// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» API 둘 — ② 쪽 잘라내기 `POST /api/english/extract/page` · ③ 읽기 `POST /api/english/extract/read`.
 * 문지기 · 꼴은 수학 «문제 추출»(`/api/studio/ai`)과 같다: `authorizeStudio` · 415 · 413 · 400 · 한 사람 동시 2 · 감사 `ai.execute`.
 * 메뉴는 `studio`(«문제 추출») — 관문(`accountRouteAllowed`)과 라우트가 같이 본다. 모델(`runModelApi`)은 모킹한다.
 */
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/errorLog/scope", async (original) => {
  const actual = await original<typeof import("@/lib/errorLog/scope")>();
  return { ...actual, noteErrorLog: vi.fn(actual.noteErrorLog) };
});
vi.mock("@/lib/studio-ai/api", async (original) => ({
  ...(await original<typeof import("@/lib/studio-ai/api")>()),
  runModelApi: vi.fn(),
}));

import { POST as pagePost } from "@/app/api/english/extract/page/route";
import { POST as readPost } from "@/app/api/english/extract/read/route";
import {
  ENGLISH_EXTRACT_OPEN,
  englishExtractOpenFor,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import {
  englishExtractPageResponseSchema,
  englishExtractReadResponseSchema,
} from "@/contracts/englishExtract.contract";
import { recordAudit } from "@/lib/audit";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { auth } from "@/lib/auth";
import { englishReadSchema } from "@/lib/english/extract/readSchema";
import { noteErrorLog } from "@/lib/errorLog/scope";
import { getSessionUser } from "@/lib/session";
import { runModelApi, StudioApiError } from "@/lib/studio-ai/api";
import {
  STUDIO_AI_PLATFORM_BODY_LIMIT,
  STUDIO_AI_TOO_LARGE,
} from "@/lib/studio-ai/limits";

import { pagePng, twoColumnPage } from "../helpers/englishExtractPage";

const origin = "https://math.example";
const PAGE = "/api/english/extract/page";
const READ = "/api/english/extract/read";
const post = (
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
) =>
  new Request(`${origin}${path}`, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { origin, "content-type": "application/json", ...headers },
    signal,
  });

let pageUrl = "";
const W = 800,
  H = 1100;
const readBody = {
  imageDataUrl: "",
  kind: "question" as const,
  label: "5",
};
const pageAnswer = JSON.stringify({
  detectionOnly: true,
  content: "",
  answer: "",
  solution: "",
  warnings: [],
  detectedGrade: { grade: "고1", confidence: "high", evidence: "고1 영어" },
  groups: [
    {
      from: "3",
      to: "4",
      continues: false,
      lines: ["R1", "R1"],
      bbox: { left: 520, top: 85, width: 380, height: 30 },
    },
  ],
  problems: [
    {
      label: "1",
      number: 1,
      continues: false,
      lines: ["L1", "L8"],
      bbox: { left: 150, top: 85, width: 330, height: 260 },
    },
    {
      label: "3",
      number: 3,
      continues: false,
      lines: ["R2", "R20"],
      bbox: { left: 520, top: 120, width: 380, height: 630 },
    },
  ],
});
const readAnswer =
  "```json\n" +
  JSON.stringify({
    prompt: "다음 글의 주제로 가장 적절한 것은?",
    points: "2.7",
    given: "",
    passage: "Many people — think so...\n\nThe end.",
    notes: ["* foothold 발판"],
    options: ["a", "b", "c", "d", "e"],
    optionHeader: null,
    figure: null,
    warnings: [],
  }) +
  "\n```";

// 열기 전(`ENGLISH_EXTRACT_OPEN = false`)에는 최고관리자만 — 아래 «열기 전» 시험이 일반 계정을 본다
const director = {
  id: "teacher",
  name: "teacher",
  email: "teacher@example.test",
  // 검수 계정 판정(`authorizeStudio`)은 isAdmin 을 본다 — 그 시험이 살도록 isAdmin 은 끈 채 열기 판정만 켠다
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
    "STUDIO_AI_OCR_VENDOR",
    "STUDIO_AI_ANTHROPIC_MODEL",
    "STUDIO_AI_GEMINI_MODEL",
  ])
    vi.stubEnv(name, "");
  vi.mocked(getSessionUser).mockResolvedValue(director as never);
  vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
    user: { id: "teacher", role: "director" },
  });
  if (!pageUrl)
    pageUrl = `data:image/png;base64,${(await pagePng(twoColumnPage())).toString("base64")}`;
  readBody.imageDataUrl = pageUrl;
  vi.mocked(runModelApi).mockImplementation(async (input) =>
    input.action === "page-ocr" ? pageAnswer : readAnswer,
  );
});
afterEach(() => vi.unstubAllEnvs());

describe("문지기 — 수학 «문제 추출»과 같은 authorizeStudio · 메뉴 studio", () => {
  it.each([PAGE, READ])(
    "%s 로그인이 없으면 401 · 모델을 부르지 않는다",
    async (path) => {
      vi.mocked(getSessionUser).mockResolvedValue(null);
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      const send = path === PAGE ? pagePost : readPost;
      expect((await send(post(path, body))).status).toBe(401);
      expect(runModelApi).not.toHaveBeenCalled();
    },
  );

  it.each([PAGE, READ])(
    "%s 메뉴 «문제 추출»이 없으면 403 · 검수 계정 403 · 다른 출처 403",
    async (path) => {
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      const send = path === PAGE ? pagePost : readPost;
      vi.mocked(getSessionUser).mockResolvedValue({
        ...director,
        menus: ["bank", "english-school", "english-maker", "english-library"],
      } as never);
      expect((await send(post(path, body))).status).toBe(403);
      vi.mocked(getSessionUser).mockResolvedValue(director as never);
      expect(
        (await send(post(path, body, { origin: "https://foreign.test" })))
          .status,
      ).toBe(403);
      vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
        user: { id: "teacher", role: "reviewer" },
      });
      expect((await send(post(path, body))).status).toBe(403);
      expect(runModelApi).not.toHaveBeenCalled();
    },
  );

  it.each([PAGE, READ])(
    "%s 열기 전(ENGLISH_EXTRACT_OPEN = false)에는 studio 메뉴가 있어도 최고관리자가 아니면 403 · 모델을 부르지 않는다",
    async (path) => {
      expect(ENGLISH_EXTRACT_OPEN).toBe(false);
      vi.mocked(getSessionUser).mockResolvedValue({
        ...director,
        isAdmin: false,
        isSuperAdmin: false,
      } as never);
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      const send = path === PAGE ? pagePost : readPost;
      expect((await send(post(path, body))).status).toBe(403);
      expect(runModelApi).not.toHaveBeenCalled();
    },
  );

  it("열기 판정 — 연 뒤로는 메뉴대로, 열기 전에는 최고관리자만", () => {
    expect(englishExtractOpenFor({ isSuperAdmin: true })).toBe(true);
    expect(englishExtractOpenFor({ isSuperAdmin: false })).toBe(false);
    expect(englishExtractOpenFor({})).toBe(false);
    expect(englishExtractOpenFor({ isSuperAdmin: false }, true)).toBe(true);
  });

  it("관문(accountRouteAllowed)도 studio 메뉴로 연다 — POST 만 · 열기 전에는 최고관리자만", () => {
    expect(
      accountRouteAllowed(
        {
          isAdmin: false,
          isSuperAdmin: false,
          branchId: null,
          branchRole: null,
          approvalStatus: "approved",
          menus: ["studio"],
        } as AccountAccess,
        "POST",
        PAGE,
      ),
    ).toBe(false);
    const account: AccountAccess = {
      isAdmin: true,
      isSuperAdmin: true,
      branchId: null,
      branchRole: null,
      approvalStatus: "approved",
      menus: ["studio"],
    } as AccountAccess;
    for (const path of [PAGE, READ]) {
      expect(accountRouteAllowed(account, "POST", path)).toBe(true);
      expect(accountRouteAllowed(account, "GET", path)).toBe(false);
      expect(
        accountRouteAllowed(
          {
            ...account,
            menus: [
              "english-school",
              "english-maker",
              "english-library",
              "bank",
            ],
          },
          "POST",
          path,
        ),
      ).toBe(false);
      expect(
        accountRouteAllowed(
          { ...account, approvalStatus: "pending" },
          "POST",
          path,
        ),
      ).toBe(false);
    }
    expect(
      accountRouteAllowed(account, "POST", "/api/english/extract/other"),
    ).toBe(false);
  });
});

describe("요청 검사 — 모델을 부르기 전에", () => {
  it.each([PAGE, READ])(
    "%s JSON 이 아니면 415 · 너무 크면 413 · 계약 위반 400",
    async (path) => {
      const send = path === PAGE ? pagePost : readPost;
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      expect(
        (await send(post(path, body, { "content-type": "text/plain" }))).status,
      ).toBe(415);
      const large = await send(
        post(path, body, {
          "content-length": String(STUDIO_AI_PLATFORM_BODY_LIMIT + 1),
        }),
      );
      expect(large.status).toBe(413);
      expect(await large.json()).toEqual({ error: STUDIO_AI_TOO_LARGE });
      // 실제 본문이 상한을 넘어도(머리에 길이가 없어도) 413
      const huge = await send(
        post(path, {
          ...body,
          imageDataUrl: `data:image/png;base64,${"A".repeat(STUDIO_AI_PLATFORM_BODY_LIMIT)}`,
        }),
      );
      expect(huge.status).toBe(413);
      for (const bad of [
        "{",
        { ...body, extra: 1 },
        { ...body, imageDataUrl: "https://example.test/a.png" },
        path === PAGE
          ? { imageDataUrl: pageUrl }
          : { ...body, kind: "passage" },
      ]) {
        const response = await send(post(path, bad));
        expect(response.status).toBe(400);
        expect((await response.json()).error).toEqual(expect.any(String));
      }
      expect(runModelApi).not.toHaveBeenCalled();
    },
  );

  it.each([PAGE, READ])("%s 그림이 아닌 바이트는 400", async (path) => {
    const send = path === PAGE ? pagePost : readPost;
    const body =
      path === PAGE
        ? {
            imageDataUrl: "data:image/png;base64,bm90IGFuIGltYWdl",
            sourceName: null,
          }
        : {
            ...readBody,
            imageDataUrl: "data:image/png;base64,bm90IGFuIGltYWdl",
          };
    const response = await send(post(path, body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "그림을 읽지 못했습니다." });
    expect(runModelApi).not.toHaveBeenCalled();
  });
});

describe("② 쪽 잘라내기", () => {
  it("번호표를 붙인 그림(폭 = 원래 + 180)을 page-ocr 길로 보내고 계약을 지나는 영역을 낸다", async () => {
    const response = await pagePost(
      post(PAGE, {
        imageDataUrl: pageUrl,
        sourceName: "영진고 <1학년> 영어.pdf",
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const body = await response.json();
    expect(englishExtractPageResponseSchema.safeParse(body).success).toBe(true);
    expect(body.columns).toBe(2);
    expect(body.detectedGrade).toEqual({
      grade: "고1",
      confidence: "high",
      evidence: "고1 영어",
    });
    expect(
      body.regions.map(
        (r: {
          kind: string;
          label: string;
          from: string | null;
          lines: unknown;
        }) => [r.kind, r.label || r.from, r.lines],
      ),
    ).toEqual([
      ["question", "1", ["L1", "L8"]],
      ["group", "3", ["R1", "R1"]],
      ["question", "3", ["R2", "R20"]],
    ]);

    expect(runModelApi).toHaveBeenCalledTimes(1);
    const call = vi.mocked(runModelApi).mock.calls[0][0];
    expect(call).toMatchObject({
      vendor: "anthropic",
      model: "claude-sonnet-5-5",
      action: "page-ocr",
      signal: expect.any(AbortSignal),
    });
    expect(call.effort).toBeUndefined();
    expect(call.prompt).toContain("글줄 번호표");
    expect(call.prompt).toContain(
      '<source-name-data>"영진고 \\u003c1학년\\u003e 영어.pdf"</source-name-data>',
    );
    const sent = Buffer.from(call.imageDataUrl!.split(",")[1], "base64");
    const meta = await sharp(sent).metadata();
    expect([meta.width, meta.height]).toEqual([W + 180, H]);
    // 번호표는 빨간 글자 — 왼쪽 여백(90px)에 빨간 픽셀이 있다
    const { data, info } = await sharp(sent)
      .extract({ left: 0, top: 0, width: 90, height: H })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let red = 0;
    for (let i = 0; i < data.length; i += info.channels)
      if (data[i] > 180 && data[i + 1] < 80 && data[i + 2] < 80) red++;
    expect(red).toBeGreaterThan(200);

    expect(recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "teacher",
        action: "ai.execute",
        outcome: "success",
        details: expect.objectContaining({ httpStatus: 200 }),
      }),
    );
    // 뒤집히지 않은 쪽 — 방향 칸을 싣지 않는다(옛 화면의 엄격한 계약도 그대로 읽는다)
    expect(body).not.toHaveProperty("upsideDown");
  });

  it("쪽 지시문이 방향을 묻고, 모델이 뒤집혔다고 하면 upsideDown: true 를 싣는다(2026-12-08 — 수학 자동 회전을 영어에도)", async () => {
    vi.mocked(runModelApi).mockImplementation(async (input) =>
      input.action === "page-ocr"
        ? JSON.stringify({ ...JSON.parse(pageAnswer), upsideDown: true })
        : readAnswer,
    );
    const response = await pagePost(
      post(PAGE, { imageDataUrl: pageUrl, sourceName: null }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(englishExtractPageResponseSchema.safeParse(body).success).toBe(true);
    expect(body.upsideDown).toBe(true);
    // 영역은 평소처럼 — 화면이 쪽을 돌려 한 번 더 보낸다
    expect(body.regions).toHaveLength(3);
    const call = vi.mocked(runModelApi).mock.calls[0][0];
    expect(call.prompt).toContain("쪽 방향:");
    expect(call.prompt).toContain('"upsideDown":false');
  });
});

describe("③ 읽기", () => {
  it("ocr 길 · 생각 강도 medium 으로 부르고 표기를 맞춘 칸을 낸다", async () => {
    const response = await readPost(post(READ, readBody));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(englishExtractReadResponseSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({
      kind: "question",
      fields: {
        prompt: "다음 글의 주제로 가장 적절한 것은?",
        points: 2.7,
        passage: "Many people—think so…\n\nThe end.",
        notes: ["*foothold 발판"],
      },
    });
    const call = vi.mocked(runModelApi).mock.calls[0][0];
    expect(call).toMatchObject({
      vendor: "anthropic",
      model: "claude-sonnet-5-5",
      action: "ocr",
      effort: "medium",
      imageDataUrl: pageUrl,
    });
    expect(call.prompt).toContain("문항 «5» 의 본문");
  });

  it("머리(group)는 머리 지시문으로", async () => {
    vi.mocked(runModelApi).mockResolvedValue(
      '{"instruction":"[3~4] 다음 글","passage":"","notes":[],"warnings":[]}',
    );
    const response = await readPost(
      post(READ, { ...readBody, kind: "group", label: null }),
    );
    expect(await response.json()).toEqual({
      kind: "group",
      fields: {
        instruction: "[3~4] 다음 글",
        passage: "",
        notes: [],
        warnings: [],
      },
    });
    expect(vi.mocked(runModelApi).mock.calls[0][0].prompt).toContain(
      "여러 문항이 같이 쓰는 머리",
    );
  });

  it("답의 꼴(JSON Schema)을 모델에 건다 — 머리 · 문항마다 그 꼴(경명여고 [16~17] 502 · 2026-12-08)", async () => {
    await readPost(post(READ, readBody));
    vi.mocked(runModelApi).mockResolvedValue(
      '{"instruction":"[3~4] 다음 글","passage":"","notes":[],"warnings":[]}',
    );
    await readPost(post(READ, { ...readBody, kind: "group", label: null }));
    const calls = vi.mocked(runModelApi).mock.calls.map((call) => call[0]);
    expect(calls[0].jsonSchema).toEqual(englishReadSchema("question"));
    expect(calls[1].jsonSchema).toEqual(englishReadSchema("group"));
  });

  it("〈보기〉·〈조건〉 상자와 답 줄을 칸으로 낸다", async () => {
    vi.mocked(runModelApi).mockResolvedValue(
      JSON.stringify({
        prompt:
          "다음 글을 읽고, 주어진 조건에 따라 빈칸에 알맞은 문장을 쓰시오.",
        points: 6,
        given: "",
        passage: "Before we started …",
        notes: [],
        boxes: [
          {
            label: "<조건>",
            text: "1. 'recommend that 주어+동사'\n2. 영작할 것",
          },
        ],
        options: [],
        optionHeader: null,
        answerLines: ["➡ In response, the staff _____", "_____. [6점]"],
        figure: null,
        warnings: [],
      }),
    );
    const body = await (await readPost(post(READ, readBody))).json();
    expect(englishExtractReadResponseSchema.safeParse(body).success).toBe(true);
    expect(body.fields.boxes).toEqual([
      { label: "조건", text: "1. 'recommend that 주어+동사'\n2. 영작할 것" },
    ]);
    expect(body.fields.answerLines).toEqual([
      "➡ In response, the staff _____",
      "_____.",
    ]);
  });
});

describe("실패는 까닭을 갈라 알린다 — 서버 안에서 다시 묻지 않는다", () => {
  it.each([PAGE, READ])(
    "%s 모델 연결 없음 503 — 모델을 부르지 않는다",
    async (path) => {
      vi.stubEnv("ANTHROPIC_API_KEY", "");
      const send = path === PAGE ? pagePost : readPost;
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      const response = await send(post(path, body));
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        error: "AI 연결이 설정되지 않았습니다.",
      });
      expect(runModelApi).not.toHaveBeenCalled();
      expect(recordAudit).toHaveBeenCalledWith(
        expect.objectContaining({ action: "ai.execute", outcome: "failed" }),
      );
    },
  );

  it.each([PAGE, READ])(
    "%s 못 읽는 답은 502 · 한 번만 부른다",
    async (path) => {
      vi.mocked(runModelApi).mockResolvedValue("죄송합니다. 읽을 수 없습니다.");
      const send = path === PAGE ? pagePost : readPost;
      const body =
        path === PAGE ? { imageDataUrl: pageUrl, sourceName: null } : readBody;
      const response = await send(post(path, body));
      expect(response.status).toBe(502);
      expect((await response.json()).error).toMatch(
        /못했습니다\. 다시 시도해 주세요\.$/,
      );
      expect(runModelApi).toHaveBeenCalledTimes(1);
      // 읽기는 못 읽은 답의 앞부분을 오류 기록에 남긴다 — 무엇을 냈는지 알아야 고친다
      if (path === READ)
        expect(noteErrorLog).toHaveBeenCalledWith({
          detail: expect.stringContaining("죄송합니다. 읽을 수 없습니다."),
        });
    },
  );

  it("상류의 사용량 한도는 429 + Retry-After · 키 거절은 503 · 상류 5xx 는 바쁨 503", async () => {
    vi.mocked(runModelApi).mockRejectedValueOnce(
      new StudioApiError("x", 429, true, 7000),
    );
    const limited = await readPost(post(READ, readBody));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("7");
    expect(await limited.json()).toEqual({
      error: "AI 사용량 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
    });
    vi.mocked(runModelApi).mockRejectedValueOnce(new StudioApiError("x", 401));
    const denied = await readPost(post(READ, readBody));
    expect(denied.status).toBe(503);
    expect(await denied.json()).toEqual({
      error: "AI 연결이 설정되지 않았습니다.",
    });
    vi.mocked(runModelApi).mockRejectedValueOnce(
      new StudioApiError("x", 529, true),
    );
    const busy = await readPost(post(READ, readBody));
    expect(busy.status).toBe(503);
    expect(await busy.json()).toEqual({
      error: "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
    });
    const timeout = new DOMException("timed out", "TimeoutError");
    vi.mocked(runModelApi).mockRejectedValueOnce(timeout);
    const late = await readPost(post(READ, readBody));
    expect(late.status).toBe(504);
    expect(await late.json()).toEqual({
      error: "AI 작업 시간이 초과되었습니다. 다시 시도해 주세요.",
    });
  });

  it("화면이 요청을 끊으면 499", async () => {
    const controller = new AbortController();
    vi.mocked(runModelApi).mockImplementation(async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    });
    const response = await readPost(
      post(READ, readBody, {}, controller.signal),
    );
    expect(response.status).toBe(499);
  });

  it("한 사람 동시 둘까지 — 셋째는 429, 끝나면 다시 받는다(쪽 · 읽기를 같이 센다)", async () => {
    const pending: Array<() => void> = [];
    vi.mocked(runModelApi).mockImplementation(
      (input) =>
        new Promise((resolve) =>
          pending.push(() =>
            resolve(input.action === "page-ocr" ? pageAnswer : readAnswer),
          ),
        ),
    );
    const first = readPost(post(READ, readBody));
    const second = pagePost(
      post(PAGE, { imageDataUrl: pageUrl, sourceName: null }),
    );
    await vi.waitFor(() => expect(pending).toHaveLength(2));
    const third = await readPost(post(READ, readBody));
    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({
      error: "진행 중인 AI 작업이 끝나면 다시 시도해 주세요.",
    });
    // 다른 사람은 받는다
    vi.mocked(getSessionUser).mockResolvedValue({
      ...director,
      id: "other",
    } as never);
    vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
      user: { id: "other", role: "director" },
    });
    const other = readPost(post(READ, readBody));
    await vi.waitFor(() => expect(pending).toHaveLength(3));
    pending.forEach((resolve) => resolve());
    expect((await first).status).toBe(200);
    expect((await second).status).toBe(200);
    expect((await other).status).toBe(200);
    vi.mocked(getSessionUser).mockResolvedValue(director as never);
    vi.mocked(auth as () => Promise<unknown>).mockResolvedValue({
      user: { id: "teacher", role: "director" },
    });
    vi.mocked(runModelApi).mockResolvedValue(readAnswer);
    expect((await readPost(post(READ, readBody))).status).toBe(200);
  });
});
