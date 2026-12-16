// @vitest-environment node
import { NextRequest } from "next/server";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { reasoningAdoptionResponseSchema } from "@/contracts/reasoningAdoption.contract";
import config from "../../../next.config";

const fixture = vi.hoisted(() => ({
  session: null as unknown,
  store: vi.fn(),
  render: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: (handler?: (request: NextRequest) => unknown) =>
    handler
      ? (request: NextRequest) =>
          handler(Object.assign(request, { auth: fixture.session }))
      : Promise.resolve(fixture.session),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));
vi.mock("@/lib/learn/studentLearningMenusStore", () => ({
  getStudentLearningMenus: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw new Error("Unexpected database access");
      },
    },
  ),
}));
vi.mock("@/lib/examStudy/adoptReasoningStore", () => ({
  ReasoningAdoptionConflict: class extends Error {},
  storeReasoningAdoption: fixture.store,
}));
vi.mock("@/lib/figure/renderFigureSpec", () => ({
  renderFigureSpec: fixture.render,
}));
vi.mock("@/lib/examStudyRoutes", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/examStudyRoutes")>();
  return { ...real, generate: vi.fn(real.generate) };
});

import { POST } from "@/app/api/problems/reasoning/adopt/route";
import { generate } from "@/lib/examStudyRoutes";
import { examStudyFamilies, generateExamStudy } from "@/lib/examStudy";
import { proxy } from "@/proxy";

const teacher = {
  id: "00000000-0000-4000-8000-000000000001",
  role: "director",
  approvalStatus: "approved",
  menus: ["bank"],
};
const path = "/api/problems/reasoning/adopt";
const url = `http://localhost${path}`;
const recipe = {
  course: "초3",
  familyIds: ["reasoning-g3-spare-beads", "reasoning-g3-crossed-remainders"],
  count: 2,
  seed: 19,
  maxPerFamily: 1,
  format: "서술형",
};
let preview: ExamStudyGeneration;
const body = () => ({
  recipe: preview.recipe,
  expectedDigest: preview.digest,
  itemIds: [preview.questions[1].id],
});
function request(input: unknown = body(), suffix = "") {
  return new Request(url + suffix, {
    method: "POST",
    headers: {
      origin: "http://localhost",
      "content-type": "application/json; charset=utf-8",
    },
    body: typeof input === "string" ? input : JSON.stringify(input),
  });
}
async function runProxy(method = "POST") {
  return (proxy as unknown as (req: NextRequest) => Promise<Response>)(
    new NextRequest(url, { method }),
  );
}

beforeAll(async () => {
  preview = await generateExamStudy(recipe);
  expect(preview.status).toBe("complete");
});
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_URL", "http://localhost");
  fixture.session = { user: teacher };
  fixture.store.mockResolvedValue({ created: 1, existing: 0 });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("교사가 선택한 서술형 보관", () => {
  it("이전 문항을 제외해 만든 묶음을 같은 레시피로 재현한 경우에만 담는다", async () => {
    const excludeContentDigests = preview.questions.map((q) => q.contentDigest);
    const current = await generateExamStudy({
      ...recipe,
      excludeContentDigests,
    });
    expect(current.status).toBe("complete");
    const item = current.questions[0];
    expect(excludeContentDigests).not.toContain(item.contentDigest);
    const input = {
      recipe: current.recipe,
      expectedDigest: current.digest,
      itemIds: [item.id],
    };
    expect(
      (await POST(request({ ...input, recipe: preview.recipe }))).status,
    ).toBe(409);
    expect(fixture.store).not.toHaveBeenCalled();
    expect((await POST(request(input))).status).toBe(200);
    expect(fixture.store).toHaveBeenCalledWith(teacher.id, [
      expect.objectContaining({ content: item.content }),
    ]);
  });

  it.each([
    ["기본", "rows"],
    ["응용", "legend"],
    ["심화하", "digits"],
  ])(
    "%s · 실제 유형의 난도와 맞는 요청만 재생성해 보관한다",
    async (difficulty, suffix) => {
      const current = await generateExamStudy({
        ...recipe,
        difficulty,
        familyIds: ["reasoning-g3-foundation-" + suffix],
        count: 1,
      });
      const item = current.questions[0];
      const input = {
        recipe: current.recipe,
        expectedDigest: current.digest,
        itemIds: [item.id],
      };
      for (const wrong of ["심화상", "연산"]) {
        const result = await POST(
          request({ ...input, recipe: { ...input.recipe, difficulty: wrong } }),
        );
        expect(result.status).toBe(400);
      }
      expect(fixture.store).not.toHaveBeenCalled();
      expect((await POST(request(input))).status).toBe(200);
      expect(fixture.store).toHaveBeenCalledWith(teacher.id, [
        expect.objectContaining({
          difficulty,
          content: item.content,
          solution: serializeNativeSolution(item.solution, item.rubric!),
        }),
      ]);
    },
  );

  it("packages the core concept files needed to verify exact lessons", () => {
    expect(config.outputFileTracingIncludes?.[path]).toContain(
      "./data/concept-blank/*.json",
    );
  });

  it.each([
    { user: { ...teacher, role: "reviewer" } },
    { user: { ...teacher, role: "reviewer", isAdmin: true } },
    { user: { ...teacher, role: undefined } },
    { user: { ...teacher, approvalStatus: "pending" } },
    {
      user: {
        ...teacher,
        menus: ["textbook", "studio", "arithmetic", "english-bank"],
      },
    },
    { user: { ...teacher, menus: [], isAdmin: true, isSuperAdmin: true } },
    { student: { id: "student", mustChangePassword: false } },
  ])("rejects %j at both proxy and route", async (session) => {
    fixture.session = session;
    expect((await runProxy()).status).toBe(403);
    const response = await POST(request());
    expect(response.status).toBe("student" in session ? 401 : 403);
    expect(await response.json()).toMatchObject({
      error: { code: expect.any(String), message: expect.any(String) },
    });
    expect(generate).not.toHaveBeenCalled();
    expect(fixture.store).not.toHaveBeenCalled();
  });

  it("requires an account, same origin and POST", async () => {
    expect((await runProxy("GET")).status).toBe(403);
    for (const mode of ["no-origin", "foreign", "cross-site"]) {
      const req = request();
      if (mode === "no-origin") req.headers.delete("origin");
      if (mode === "foreign")
        req.headers.set("origin", "https://other.invalid");
      if (mode === "cross-site")
        req.headers.set("sec-fetch-site", "cross-site");
      expect((await POST(req)).status).toBe(403);
    }
    fixture.session = null;
    expect((await POST(request())).status).toBe(401);
    expect(generate).not.toHaveBeenCalled();
    expect(fixture.store).not.toHaveBeenCalled();
  });

  it("rejects invalid, duplicate, unbounded and client-authored data before generation", async () => {
    const base = body();
    const repeated = base.itemIds[0];
    const wrongMedia = request();
    wrongMedia.headers.set("content-type", "text/plain");
    const ordinary = examStudyFamilies().find(
      (f) => f.course === recipe.course && !f.practiceGroup,
    )!;
    const badRecipes = [
      { familyIds: undefined },
      { familyIds: [recipe.familyIds[0], recipe.familyIds[0]] },
      { familyIds: [recipe.familyIds[0], "reasoning-g3-unknown"] },
      { familyIds: [recipe.familyIds[0], "reasoning-g5-book-means"] },
      { familyIds: [recipe.familyIds[0], ordinary.id] },
      { course: "중3" },
      { course: "공통수학1" },
      { course: "영어" },
      { schoolName: "학교" },
      { profileId: "school" },
      { requirementIds: ["algebra.linear-model"] },
      { format: "혼합" },
      { format: "객관식" },
      { format: "단답형" },
      { maxPerFamily: 2 },
      { maxPerFamily: undefined },
      { count: 31 },
      { count: 3 },
      { difficulty: "연산" },
      { content: "바꾼 발문" },
      { seed: -1 },
    ];
    for (const req of [
      wrongMedia,
      request(base, "?reviewStatus=approved"),
      request(`{"itemIds":[],${JSON.stringify(base).slice(1)}`),
      request(" ".repeat(16_385) + JSON.stringify(base)),
      request({ ...base, expectedDigest: "bad" }),
      request({ ...base, itemIds: [] }),
      request({ ...base, itemIds: [repeated, repeated] }),
      request({
        ...base,
        itemIds: Array.from(
          { length: 31 },
          (_, i) => `exam-study:${String(i).padStart(32, "0")}`,
        ),
      }),
      ...[
        "reviewStatus",
        "pool",
        "source",
        "unitId",
        "directUseAllowed",
        "answer",
        "solution",
        "figureSvg",
        "content",
        "items",
      ].map((field) => request({ ...base, [field]: "injected" })),
      ...badRecipes.map((patch) =>
        request({ ...base, recipe: { ...recipe, ...patch } }),
      ),
    ]) {
      expect((await POST(req)).status).toBe(400);
    }
    expect(generate).not.toHaveBeenCalled();
    expect(fixture.store).not.toHaveBeenCalled();
  });

  it("regenerates from the recipe and forwards only the selected verified question", async () => {
    expect((await runProxy()).status).toBe(200);
    const req = request();
    const response = await POST(req);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(
      reasoningAdoptionResponseSchema.parse(await response.json()),
    ).toEqual({
      data: { created: 1, existing: 0 },
    });
    expect(generate).toHaveBeenCalledWith(req, preview.recipe);
    const chosen = preview.questions[1];
    expect(fixture.store).toHaveBeenCalledWith(teacher.id, [
      expect.objectContaining({
        familyKey: `reasoning:${chosen.familyId}`,
        content: chosen.content,
        answer: chosen.answer,
        solution: serializeNativeSolution(chosen.solution, chosen.rubric!),
        actualFormat: "descriptive",
      }),
    ]);
  });

  it("rejects stale digests, stale selections and damaged regenerated material as one batch", async () => {
    const base = body();
    for (const patch of [
      { expectedDigest: "f".repeat(64) },
      { itemIds: [...base.itemIds, `exam-study:${"0".repeat(32)}`] },
      { recipe: { ...recipe, seed: recipe.seed + 1 } },
    ])
      expect((await POST(request({ ...base, ...patch }))).status).toBe(409);
    const missing = structuredClone(preview);
    missing.questions[1].solution = "";
    vi.mocked(generate).mockResolvedValueOnce(missing);
    expect((await POST(request())).status).toBe(409);
    expect(fixture.store).not.toHaveBeenCalled();
  });

  it("never substitutes a figureless item after a strict redraw drops a dimension", async () => {
    const withFigure = {
      ...recipe,
      course: "중3",
      count: 1,
      familyIds: ["reasoning-m3-secant-areas"],
    };
    fixture.render.mockResolvedValue({
      ok: true,
      svg: "<svg><circle/></svg>",
      droppedDimensions: ["length"],
    });
    expect(
      (await POST(request({ ...body(), recipe: withFigure }))).status,
    ).toBe(409);
    expect(fixture.render).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ strict: true }),
    );
    expect(fixture.store).not.toHaveBeenCalled();
  });

  it("does not disclose a failed transaction's error text", async () => {
    fixture.store.mockRejectedValueOnce(new Error("sensitive storage detail"));
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("sensitive storage detail");
  });

  it("fails closed when account lookup fails", async () => {
    fixture.session = Promise.reject(new Error("sensitive session detail"));
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: {
        code: "UNAVAILABLE",
        message: expect.not.stringContaining("sensitive"),
      },
    });
    expect(generate).not.toHaveBeenCalled();
    expect(fixture.store).not.toHaveBeenCalled();
  });
});
