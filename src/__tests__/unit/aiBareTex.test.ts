// @vitest-environment node
/**
 * AI 생성 · 변형의 수식 밖 TeX 명령(«$l$\parallel $m$») — 후보정에서 합치고, 그래도 남으면 «해석 실패»로 한 번 다시 부른다.
 * 저장 앞에서 막아 DB CHECK `problem_no_bare_tex` 의 500 이 나지 않게 한다. 실제 AI 는 부르지 않는다(fetch 모킹).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("openai", () => ({
  default: vi.fn().mockImplementation(function OpenAIMock() {
    return { chat: { completions: { create: vi.fn() } } };
  }),
}));

import { claudeText, stubClaudeFetch } from "../helpers/claudeMessagesMock";

import { AiGenerationError } from "@/lib/ai/errors";
import { generateProblems } from "@/lib/ai/generator";
import { normalizeAiAnswer, normalizeAiText } from "@/lib/ai/jsonRepair";
import { transformProblem } from "@/lib/ai/transformer";
import { hasBareTex } from "@/lib/problem/bareTex";
import { MOCK_EMPTY_PROBLEM_UNIT, MOCK_PROBLEMS } from "@/mocks/data";

const reply = (items: unknown[]) => claudeText(JSON.stringify(items));
const INPUT = {
  unitId: MOCK_EMPTY_PROBLEM_UNIT.id,
  unitLabel: "평행선",
  difficulty: "기본" as const,
  count: 1,
};

beforeEach(() => {
  mockCreate.mockReset();
  vi.unstubAllEnvs();
  vi.stubEnv("ANTHROPIC_API_KEY", "test-api-key");
  vi.stubEnv("PROBLEM_AI_VENDOR", "");
  stubClaudeFetch(mockCreate);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("후보정 — normalizeAiText · normalizeAiAnswer 가 합친다", () => {
  it("수식 둘 사이에 낀 관계 기호를 한 수식으로", () => {
    expect(normalizeAiText("두 직선 $l$\\parallel $m$ 에서")).toBe(
      "두 직선 $l \\parallel m$ 에서",
    );
    expect(normalizeAiAnswer("$l$\\perp $m$")).toBe("$l \\perp m$");
  });
});

describe("생성 — 합칠 수 있으면 합쳐 저장 · 그래도 남으면 다시 부른다", () => {
  it("합쳐지는 꼴은 한 번에 통과한다", async () => {
    mockCreate.mockResolvedValueOnce(
      reply([
        {
          problemType: "개념",
          content: "두 직선 $l$\\parallel $m$ 일 때 각 $x$ 의 크기는?",
          answer: "$40^{\\circ}$",
          solution: "$l$\\parallel $m$ 이므로 엇각이 같다.",
        },
      ]),
    );
    const [draft] = await generateProblems(INPUT);
    expect(draft!.content).toContain("$l \\parallel m$");
    expect(hasBareTex(draft!.content)).toBe(false);
    expect(hasBareTex(draft!.solution)).toBe(false);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("후보정이 수식 밖 명령을 감싼다 — 합칠 수 없는 꼴도 한 번에 통과", async () => {
    mockCreate.mockResolvedValueOnce(
      reply([
        {
          problemType: "개념",
          content: "답은 \\frac 12 이다",
          answer: "1",
          solution: null,
        },
      ]),
    );
    const [draft] = await generateProblems(INPUT);
    expect(hasBareTex(draft!.content)).toBe(false);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("후보정 뒤에도 남으면 다시 부르고, 두 번째가 깨끗하면 그것을 쓴다", async () => {
    mockCreate
      .mockResolvedValueOnce(
        reply([
          {
            problemType: "개념",
            content: "\\noindent 답은 $\\frac{1}{2}$ 이다",
            answer: "1",
            solution: null,
          },
        ]),
      )
      .mockResolvedValueOnce(
        reply([
          {
            problemType: "개념",
            content: "답은 $\\frac{1}{2}$ 이다",
            answer: "1",
            solution: null,
          },
        ]),
      );
    const [draft] = await generateProblems(INPUT);
    expect(draft!.content).toBe("답은 $\\frac{1}{2}$ 이다");
    expect(mockCreate).toHaveBeenCalledTimes(2);
  });

  it("두 번 다 남으면 AiGenerationError(저장 전 · DB 에 닿지 않는다)", async () => {
    const bad = reply([
      {
        problemType: "개념",
        content: "평행선",
        answer: "$\\frac{1}{2}$\\newline",
        solution: null,
      },
    ]);
    mockCreate.mockResolvedValueOnce(bad).mockResolvedValueOnce(bad);
    await expect(generateProblems(INPUT)).rejects.toBeInstanceOf(
      AiGenerationError,
    );
    expect(mockCreate).toHaveBeenCalledTimes(2);
  });
});

describe("변형 — 같은 규칙", () => {
  it("두 번 다 남으면 AiGenerationError", async () => {
    const bad = reply([
      {
        content: "\\hspace{1em} 변형 문제",
        answer: "0.3",
        solution: null,
        originalAnswerRecomputed: "0.28",
      },
    ]);
    mockCreate.mockResolvedValueOnce(bad).mockResolvedValueOnce(bad);
    await expect(
      transformProblem({ origin: MOCK_PROBLEMS[0]!, count: 1 }),
    ).rejects.toBeInstanceOf(AiGenerationError);
    expect(mockCreate).toHaveBeenCalledTimes(2);
  });
});
