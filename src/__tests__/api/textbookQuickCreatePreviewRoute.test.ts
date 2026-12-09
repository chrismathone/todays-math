// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_name: string, handler: unknown) => handler,
}));
const gate = vi.hoisted(() => ({ allowed: true, preview: vi.fn() }));
vi.mock("@/lib/textbook/server/authorize", () => ({
  textbookHeaders: {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  },
  authorizeTextbook: async () =>
    gate.allowed
      ? {
          actor: {
            id: "11111111-1111-4111-8111-111111111111",
            name: "교사",
            branchId: null,
          },
          response: null,
        }
      : {
          actor: null,
          response: Response.json(
            { error: { code: "FORBIDDEN", message: "권한이 없습니다." } },
            { status: 403 },
          ),
        },
}));
vi.mock("@/lib/textbook/server/prismaSql", () => ({ textbookDb: {} }));
vi.mock("@/lib/textbook/server/figureBytes", () => ({
  createFigureLoader: () => async () => null,
}));
vi.mock("@/lib/textbook/server/quickCreate/preview", () => ({
  previewQuickCreateLessonReadOnly: gate.preview,
}));
import { POST } from "@/app/api/textbook/quick-create/preview/route";
import { invalid } from "@/lib/textbook/server/errors";

const input = () => ({
  requestId: randomUUID(),
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  startUnitId: randomUUID(),
  endUnitId: randomUUID(),
  difficulty: "standard",
  problemCountPerUnit: 8,
  includeConcepts: true,
});
const post = (body: unknown) =>
  new Request("https://today.test/api/textbook/quick-create/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
beforeEach(() => {
  gate.allowed = true;
  vi.clearAllMocks();
});

describe("quick-create preview route", () => {
  it("authorizes before assembling anything", async () => {
    gate.allowed = false;
    expect((await POST(post(input()))).status).toBe(403);
    expect(gate.preview).not.toHaveBeenCalled();
  });

  it("validates the same body as creation, order and colours included", async () => {
    const response = await POST(
      post({
        ...input(),
        theme: {
          accent: "#ffffff",
          student1: "#fff0b8",
          student2: "#dcedf8",
          teacher: "#ffffff",
          board: "#2e4a3b",
          conceptBox: "#edf5f0",
        },
      }),
    );
    expect(response.status).toBe(400);
    expect(gate.preview).not.toHaveBeenCalled();
  });

  it("assembles without the visuals writer and without the writer switch", async () => {
    vi.stubEnv("TEXTBOOK_RECOVERY_WRITER_ENABLED", undefined);
    gate.preview.mockRejectedValueOnce(
      invalid("선택한 소단원의 개념 대화를 찾을 수 없습니다."),
    );
    const response = await POST(post(input()));
    expect(response.status).toBe(400);
    const [, actor, body, deps] = gate.preview.mock.calls[0]!;
    expect(actor.id).toBe("11111111-1111-4111-8111-111111111111");
    expect(body.grade).toBe(2);
    expect(Object.keys(deps)).toEqual(["loadFigure"]);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    vi.unstubAllEnvs();
  });
});
