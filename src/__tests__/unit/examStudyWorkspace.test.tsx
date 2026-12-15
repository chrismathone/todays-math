// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import type WorksheetEditor from "@/components/unified/WorksheetEditor";
import { ExamPracticeWorkspace } from "@/components/exam-practice/ExamPracticeWorkspace";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { studyCatalog, studyGeneration } from "./examStudyFixtures";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "direct-practice-teacher",
      role: "director",
      approvalStatus: "approved",
      menus: ["bank"],
      branchRole: "teacher",
      branchId: "local-test",
    },
  }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw Error("Direct practice must not access a database");
      },
    },
  ),
}));
const editor = vi.hoisted(() => ({
  props: null as ComponentProps<typeof WorksheetEditor> | null,
}));
vi.mock("next/dynamic", () => ({
  default: () => (props: ComponentProps<typeof WorksheetEditor>) => {
    editor.props = props;
    return (
      <div>
        <p>공통 시험지 양식</p>
        <button
          type="button"
          onClick={props.stepNavigation?.items[0]?.onSelect}
        >
          문항 검토로 돌아가기
        </button>
      </div>
    );
  },
}));
vi.mock("@/components/unified/UnifiedProblem", () => ({
  default: ({ problem }: { problem: { content: string } }) => (
    <p>{problem.content}</p>
  ),
}));
vi.mock("@/components/math/MathText", () => ({
  MathText: ({ text }: { text: string }) => <div>{text}</div>,
  SolutionText: ({ text }: { text: string }) => <div>{text}</div>,
}));

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
let fetcher: ReturnType<typeof vi.fn>;
beforeEach(() => {
  editor.props = null;
  fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes("/resolve")) {
      const body = JSON.parse(String(init?.body));
      return json({ data: { digest: body.expectedDigest, deliveredCount: 1 } });
    }
    if (init?.method === "POST")
      return json({ data: studyGeneration(JSON.parse(String(init.body))) });
    return json({ data: studyCatalog });
  });
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function open() {
  render(<ExamPracticeWorkspace allowedMenus={["bank"]} />);
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "연습 문제 만들기" }),
    ).toBeEnabled(),
  );
  return userEvent.setup();
}

describe("exam study generation, review and common output", () => {
  it("기본부터 심화상까지 등록된 유형만 미리 보고 심화중·상 묶음도 유지한다", async () => {
    const levels = ["기본", "응용", "심화하", "심화중", "심화상"];
    const families = levels.map((level, i) => ({
      ...studyCatalog.families[0],
      id: "level-" + i,
      practiceGroup: "reasoning",
      title: level + " 전략",
      concepts: [
        {
          id: "term-" + i,
          term: "개념 " + i,
          section: "정수와 유리수",
          chapter: "수와 연산",
        },
      ],
      unitSections: ["정수와 유리수"],
      difficulties: [level],
      formats: ["서술형"],
      fulfills: [],
    }));
    fetcher.mockImplementationOnce(async () =>
      json({
        data: { ...studyCatalog, families, coreConceptCounts: { 중1: 362 } },
      }),
    );
    const user = await open();
    await user.click(screen.getByRole("button", { name: "서술형 추론" }));
    const level = screen.getByLabelText("난이도");
    const create = screen.getByRole("button", { name: "연습 문제 만들기" });
    expect(screen.queryByRole("option", { name: "연산" })).toBeNull();
    expect(screen.getByText(/362개 중 5개/)).toBeVisible();
    for (const [i, difficulty] of levels.entries()) {
      await user.selectOptions(level, difficulty);
      expect(screen.getByText(/362개 중 1개/)).toBeVisible();
      await user.click(create);
      expect(JSON.parse(fetcher.mock.calls.at(-1)![1].body)).toMatchObject({
        course: "중1",
        difficulty,
        familyIds: ["level-" + i],
        format: "서술형",
        count: 1,
      });
    }
    await user.selectOptions(level, "심화중 · 심화상");
    expect(screen.getByText(/362개 중 2개/)).toBeVisible();
    await user.click(create);
    const recipe = JSON.parse(fetcher.mock.calls.at(-1)![1].body);
    expect(recipe).toMatchObject({
      familyIds: ["level-3", "level-4"],
      count: 2,
    });
    expect(recipe).not.toHaveProperty("difficulty");
    expect(recipe).not.toHaveProperty("preferDistinctFamilies");
    expect(fetcher.mock.calls.some(([url]) => url.includes("/adopt"))).toBe(
      false,
    );
  });

  it("시험지에서 고른 차시만 열고 다른 차시와 비어 있는 범위는 침범하지 않는다", async () => {
    const families = ["가", "나", "다", "가"].map((section, i) => ({
      ...studyCatalog.families[0],
      id: "scope-" + i,
      title: "전략 " + i,
      practiceGroup: "reasoning",
      concepts: [
        {
          id: "concept-" + i,
          term: "개념 " + i,
          section,
          chapter: i === 3 ? "다른 단원" : "첫 단원",
        },
      ],
      unitSections: [section],
      difficulties: [i === 1 ? "심화중" : "심화상"],
      formats: ["서술형"],
      fulfills: [],
    }));
    fetcher.mockImplementationOnce(async () =>
      json({ data: { ...studyCatalog, families } }),
    );
    render(
      <ExamPracticeWorkspace
        allowedMenus={["bank"]}
        initialScope={{
          course: "중1",
          lessons: ["첫 단원::가", "첫 단원::나", "첫 단원::라"],
        }}
      />,
    );
    const user = userEvent.setup();
    await screen.findByText("2유형 선택 · 서술형 2문항");
    expect(screen.getByText("라 · 해당 유형 없음")).toBeVisible();
    expect(screen.queryByRole("checkbox", { name: /전략 [23]/ })).toBeNull();
    expect(fetcher.mock.calls.some((c) => c[1]?.method === "POST")).toBe(false);
    const create = screen.getByRole("button", { name: "연습 문제 만들기" });
    await user.click(create);
    const body = JSON.parse(
      String(fetcher.mock.calls.find((c) => c[1]?.method === "POST")![1].body),
    );
    expect(body.familyIds).toEqual(["scope-0", "scope-1"]);
    expect(body.count).toBe(2);
    await user.selectOptions(screen.getByLabelText("교재 차시"), "첫 단원::나");
    await user.selectOptions(screen.getByLabelText("난이도"), "심화상");
    expect(create).toBeDisabled();
    expect(
      screen.getByText(/선택한 차시와 난도에 등록된 유형이 없습니다/),
    ).toBeVisible();
    await user.selectOptions(
      screen.getByLabelText("교재 차시"),
      "chapter:첫 단원",
    );
    expect(screen.getByText("2유형 선택 · 서술형 2문항")).toBeVisible();
    await user.selectOptions(screen.getByLabelText("교재 차시"), "");
    expect(screen.getByText("3유형 선택 · 서술형 3문항")).toBeVisible();
  });
  it("만들어진 유형만 표시하고 미완료 유형을 다음 묶음에 남긴다", async () => {
    const families = Array.from({ length: 51 }, (_, i) => ({
      ...studyCatalog.families[0],
      id: "batch-" + i,
      practiceGroup: "reasoning",
      title: "검증 유형 " + i,
      unitSections: ["차시 " + (i % 3)],
      difficulties: [i % 2 ? "심화중" : "심화상"],
      formats: ["서술형"],
      fulfills: [],
    }));
    const requested: string[][] = [];
    fetcher.mockImplementation(async (_url: string, init?: RequestInit) => {
      if (init?.method !== "POST")
        return json({ data: { ...studyCatalog, families } });
      const recipe = JSON.parse(String(init.body));
      const r = studyGeneration(recipe);
      const ids: string[] = recipe.familyIds;
      requested.push(ids);
      const delivered = requested.length === 1 ? ids.slice(1) : ids;
      return json({
        data: {
          ...r,
          deliveredCount: delivered.length,
          questions: delivered.map((id) => ({
            ...r.questions[0],
            id,
            familyId: id,
            logicalKey: id,
          })),
        },
      });
    });
    const user = await open();
    await user.click(screen.getByRole("button", { name: "서술형 추론" }));
    await user.click(screen.getByRole("button", { name: "30문항 골고루" }));
    expect(screen.queryByText(/이 화면에서 만든 유형/)).toBeNull();
    const make = () =>
      user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await make();
    expect(
      await screen.findByText(/이 화면에서 만든 유형 29\/51개/),
    ).toBeVisible();
    expect(requested[0]).toHaveLength(30);
    await user.selectOptions(screen.getByLabelText("난이도"), "심화상");
    const highCount = requested[0]
      .slice(1)
      .filter((id) => Number(id.split("-")[1]) % 2 === 0).length;
    expect(
      screen.getByText(new RegExp(`이 화면에서 만든 유형 ${highCount}/26개`)),
    ).toBeVisible();
    await user.selectOptions(screen.getByLabelText("난이도"), "");
    await user.click(
      screen.getByRole("button", { name: "새 유형 22개만 선택" }),
    );
    expect(requested).toHaveLength(1);
    expect(screen.getByText("22유형 선택 · 서술형 22문항")).toBeVisible();
    await make();
    expect(
      await screen.findByText(/이 범위의 유형을 모두 사용했습니다/),
    ).toBeVisible();
    expect(requested[1]).toHaveLength(22);
    expect(requested[1]).toContain(requested[0][0]);
    expect(new Set([...requested[0].slice(1), ...requested[1]]).size).toBe(51);
    expect(
      screen.queryByRole("button", { name: /새 유형 .*개만 선택/ }),
    ).toBeNull();
  }, 15000);
  it("31유형부터는 10유형으로 시작하고 수동으로 고른 구성을 지킨다", async () => {
    const rows = Array.from({ length: 35 }, (_, i) => ({
      ...studyCatalog.families[0],
      id: "wide-" + i,
      practiceGroup: "reasoning",
      title: "풀이 전략 " + i,
      unitSections: ["차시 " + (i % 12)],
      difficulties: [i % 2 ? "심화중" : "심화상"],
      formats: ["서술형"],
      fulfills: [],
    }));
    fetcher.mockImplementationOnce(async () =>
      json({
        data: {
          ...studyCatalog,
          families: [...studyCatalog.families, ...rows],
        },
      }),
    );
    const user = await open();
    await user.click(screen.getByRole("button", { name: "서술형 추론" }));
    const checked = () =>
      screen.queryAllByRole("checkbox", { name: /풀이 전략/, checked: true });
    const unchecked = () =>
      screen.queryAllByRole("checkbox", { name: /풀이 전략/, checked: false });
    expect(checked()).toHaveLength(10);
    const create = screen.getByRole("button", { name: "연습 문제 만들기" });
    expect(create).toBeEnabled();
    const extra = unchecked()[0];
    await user.click(extra);
    expect(checked()).toHaveLength(11);
    expect(extra).toBeChecked();
    await user.click(screen.getByRole("button", { name: "30문항 골고루" }));
    expect(checked()).toHaveLength(30);
    const next = unchecked()[0];
    expect(next).toBeDisabled();
    await user.click(checked()[1]);
    expect(next).toBeEnabled();
    await user.click(next);
    expect(checked()).toHaveLength(30);
    await user.click(screen.getByRole("button", { name: "선택 해제" }));
    expect(create).toBeDisabled();
    expect(checked()).toHaveLength(0);
    await user.selectOptions(screen.getByLabelText("난이도"), "심화중");
    expect(checked()).toHaveLength(17);
    await user.selectOptions(screen.getByLabelText("난이도"), "");
    expect(checked()).toHaveLength(10);
    expect(create).toBeEnabled();
  });
  it("keeps written reasoning scoped to visible families, one per strategy, without changing ordinary selection", async () => {
    const reasoning = (["심화중", "심화상"] as const).map((level, i) => ({
      ...studyCatalog.families[0],
      id: `written-${i}`,
      practiceGroup: "reasoning",
      concepts: [
        {
          id: "term-" + i,
          term: i === 0 ? "공약수" : "공배수",
          section: "약수와 배수",
          chapter: "자연수",
        },
      ],
      caseCount: 12,
      title: `추론 유형 ${i + 1}`,
      difficulties: [level],
      formats: ["서술형"],
      fulfills: [],
    }));
    fetcher.mockImplementationOnce(async () =>
      json({
        data: {
          ...studyCatalog,
          families: [...studyCatalog.families, ...reasoning],
        },
      }),
    );
    const user = await open();
    await user.click(screen.getByRole("button", { name: "유형 직접 선택" }));
    await user.click(
      screen.getByRole("checkbox", { name: /조건에서 식 세우기/ }),
    );
    await user.type(
      screen.getByRole("textbox", { name: /학교 이름/ }),
      "기존 선택",
    );
    await user.click(screen.getByRole("button", { name: "서술형 추론" }));
    expect(
      screen.queryByRole("checkbox", { name: /조건에서 식 세우기/ }),
    ).toBeNull();
    expect(screen.queryByLabelText("응답 형식")).toBeNull();
    expect(screen.getByText("2유형 선택 · 서술형 2문항")).toBeVisible();
    const create = screen.getByRole("button", { name: "연습 문제 만들기" });
    await user.click(create);
    const lastRecipe = () =>
      JSON.parse(
        String(
          fetcher.mock.calls.filter((c) => c[1]?.method === "POST").at(-1)?.[1]
            .body,
        ),
      );
    expect(lastRecipe()).toEqual({
      course: "중1",
      format: "서술형",
      count: 2,
      maxPerFamily: 1,
      seed: expect.any(Number),
      familyIds: ["written-0", "written-1"],
    });
    const firstTurn = lastRecipe().seed;
    await user.selectOptions(screen.getByLabelText("교재 개념"), "term-0");
    expect(screen.getByText("1유형 선택 · 서술형 1문항")).toBeVisible();
    expect(screen.queryByRole("checkbox", { name: /추론 유형 2/ })).toBeNull();
    await user.selectOptions(screen.getByLabelText("난이도"), "심화상");
    expect(
      screen.getByText(/선택한 개념에 이 난도의 풀이 유형이 아직 없습니다/),
    ).toBeVisible();
    expect(create).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("교재 개념"), "term-1");
    await user.selectOptions(screen.getByLabelText("난이도"), "심화상");
    await user.click(screen.getByRole("checkbox", { name: /추론 유형 2/ }));
    expect(create).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /추론 유형 2/ }));
    await user.click(create);
    expect(lastRecipe()).toEqual({
      course: "중1",
      format: "서술형",
      count: 1,
      maxPerFamily: 1,
      seed: (firstTurn + 1) % 2_147_483_648,
      familyIds: ["written-1"],
      difficulty: "심화상",
    });
    await user.click(screen.getByRole("button", { name: "유형 직접 선택" }));
    expect(
      screen.getByRole("checkbox", { name: /조건에서 식 세우기/ }),
    ).toBeChecked();
    expect(screen.getByRole("textbox", { name: /학교 이름/ })).toHaveValue(
      "기존 선택",
    );
  });

  it.each(["bank", "arithmetic", "studio", "library", "conceptBlank"] as const)(
    "enables generation for the authorized output menu %s",
    async (menu) => {
      render(<ExamPracticeWorkspace allowedMenus={[menu]} />);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "연습 문제 만들기" }),
        ).toBeEnabled(),
      );
    },
  );

  it.each(["export", "textbook"] as const)(
    "keeps generation closed without a practice output menu: %s",
    async (menu) => {
      render(<ExamPracticeWorkspace allowedMenus={[menu]} />);
      await screen.findByRole("combobox", { name: "학교·검토 자료" });
      expect(
        screen.getByRole("button", { name: "연습 문제 만들기" }),
      ).toBeDisabled();
      expect(
        fetcher.mock.calls.some((call) => call[1]?.method === "POST"),
      ).toBe(false);
    },
  );

  it("sends the reviewed school requirements, shows partial scope, and hides answers initially", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    expect(
      await screen.findByRole("heading", { name: "만든 연습 1문항" }),
    ).toBeVisible();
    const post = fetcher.mock.calls.find((call) => call[1]?.method === "POST")!;
    const body = JSON.parse(String(post[1].body));
    expect(body).toMatchObject({
      profileId: "fixture-profile",
      requirementIds: ["algebra.linear-model"],
      format: "혼합",
    });
    expect(body).not.toHaveProperty("preferDistinctFamilies");
    expect(screen.getByText(/현재 제공할 수 있는 범위/)).toBeVisible();
    expect(screen.getByText("$5$")).not.toBeVisible();
    await user.click(screen.getByText("정답·풀이 보기"));
    expect(screen.getByText("$5$")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "이어서 새 문항 만들기" }),
    );
    await waitFor(() =>
      expect(
        fetcher.mock.calls.filter((call) => call[1]?.method === "POST"),
      ).toHaveLength(2),
    );
    expect(screen.getByText("$5$")).not.toBeVisible();
  });

  it("requires explicit generic types and preserves generic mode for an unreviewed school", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "유형 직접 선택" }));
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    expect(screen.getByRole("alert")).toHaveTextContent("하나 이상");
    await user.click(
      screen.getByRole("checkbox", { name: /조건에서 식 세우기/ }),
    );
    await user.type(
      screen.getByRole("textbox", { name: /학교 이름/ }),
      "미검토학교",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "응답 형식" }),
      "단답형",
    );
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await screen.findByRole("heading", { name: "만든 연습 1문항" });
    const body = JSON.parse(
      String(
        fetcher.mock.calls.find((call) => call[1]?.method === "POST")![1].body,
      ),
    );
    expect(body).toMatchObject({
      familyIds: ["fixture-model"],
      schoolName: "미검토학교",
      format: "단답형",
      preferDistinctFamilies: true,
    });
    expect(body.profileId).toBeUndefined();
  });

  it("연속 출제에서 앞선 문항들을 제외하고 소진되면 마지막 묶음과 출력용 레시피를 유지한다", async () => {
    const first = "a".repeat(64);
    const second = "b".repeat(64);
    fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json({ data: studyCatalog });
      const body = JSON.parse(String(init.body));
      if (url.endsWith("/resolve"))
        return json({
          data: { digest: body.expectedDigest, deliveredCount: 1 },
        });
      const generated = studyGeneration(body);
      if (body.excludeContentDigests?.length === 2)
        return json({
          data: {
            ...generated,
            questions: [],
            deliveredCount: 0,
            status: "unavailable",
          },
        });
      const [item] = generated.questions;
      return json({
        data: {
          ...generated,
          questions: [
            {
              ...item,
              contentDigest: body.excludeContentDigests ? second : first,
            },
          ],
        },
      });
    });
    const user = await open();
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await screen.findByRole("heading", { name: "만든 연습 1문항" });
    const next = () =>
      user.click(screen.getByRole("button", { name: "이어서 새 문항 만들기" }));
    await next();
    await next();
    await screen.findByRole("alert");
    const requests = fetcher.mock.calls
      .filter(
        ([url, init]) =>
          url === "/api/exam/practice" && init?.method === "POST",
      )
      .map(([, init]) => JSON.parse(String(init.body)).excludeContentDigests);
    expect(requests).toEqual([
      undefined,
      [first],
      [first, second],
      [first, second],
      [first, second],
    ]);
    expect(
      screen.getByRole("heading", { name: "만든 연습 1문항" }),
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "양식 구성·출력으로" }),
    );
    await screen.findByText("공통 시험지 양식");
    await act(() => editor.props!.beforeOutput!("pdf"));
    await waitFor(() => {
      const resolve = fetcher.mock.calls.find(([url]) =>
        url.endsWith("/resolve"),
      );
      expect(
        resolve &&
          JSON.parse(String(resolve[1].body)).recipe.excludeContentDigests,
      ).toEqual([first]);
    });
  });

  it("does not present a repeated logical set as different conditions and bounds its retry", async () => {
    fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method !== "POST") return json({ data: studyCatalog });
      const generated = studyGeneration(JSON.parse(String(init.body)));
      return json({
        data: {
          ...generated,
          questions: generated.questions.map((item) => ({
            ...item,
            logicalKey: "same-mathematical-conditions",
          })),
        },
      });
    });
    const user = await open();
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await screen.findByRole("heading", { name: "만든 연습 1문항" });
    await user.click(
      screen.getByRole("button", { name: "이어서 새 문항 만들기" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "다른 문항 조합을 찾지 못했습니다",
    );
    expect(
      fetcher.mock.calls.filter((call) => call[1]?.method === "POST"),
    ).toHaveLength(4);
    expect(
      screen.getByRole("heading", { name: "만든 연습 1문항" }),
    ).toBeVisible();
  });

  it("uses the existing common editor without fake storage and rechecks the pinned recipe before output", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await user.click(
      await screen.findByRole("button", { name: "양식 구성·출력으로" }),
    );
    expect(screen.getByText("공통 시험지 양식")).toBeVisible();
    expect(editor.props).toMatchObject({
      draftActions: false,
      fixedComposition: true,
      answers: false,
      printOptions: { template: "workbook", showAnswers: false },
      printMeta: { grade: "중1", academyName: "기출 대비 자작 연습" },
    });
    expect(editor.props!.selected[0]!.questionId).toBeUndefined();
    await act(() => editor.props!.beforeOutput!("pdf"));
    const call = fetcher.mock.calls.find((row) => row[0].includes("/resolve"))!;
    expect(JSON.parse(String(call[1].body))).toMatchObject({
      expectedDigest: "b".repeat(64),
      recipe: { profileId: "fixture-profile" },
    });
    fetcher.mockImplementationOnce(async () =>
      json({ error: { message: "문항이 바뀌었습니다." } }, 409),
    );
    await expect(editor.props!.beforeOutput!("print")).rejects.toThrow(
      "문항이 바뀌었습니다.",
    );
  });

  it.each([
    [
      "중1",
      "심화중",
      "legacy:mid:1-1|소인수분해|41U",
      "mcq:중1:prime-first-power-in-one-square-in-other",
    ],
    [
      "중1",
      "심화상",
      "mcq:중1:power-of-two-window",
      "mcq:중1:square-factor-with-cube-quotient",
    ],
    [
      "중2",
      "심화중",
      "mcq:중2:difference-first-elimination",
      "mcq:중2:repair-proportional-system-with-fixed-total",
    ],
    [
      "중2",
      "심화상",
      "legacy:mid:2-1|연립일차방정식|115X",
      "mcq:중2:recover-shared-total-from-integer-solution-gap",
    ],
  ] as const)(
    "uses the workroom type picker and the real print check for %s %s",
    async (course, difficulty, oldId, newId) => {
      vi.stubEnv("AUTH_URL", "http://localhost");
      vi.stubEnv("NEXTAUTH_URL", "");
      const [{ GET, POST }, { POST: resolve }, { loadStudyCatalog }] =
        await Promise.all([
          import("@/app/api/exam/practice/route"),
          import("@/app/api/exam/practice/resolve/route"),
          import("@/lib/examStudy/runtime"),
        ]);
      const catalog = await loadStudyCatalog(course);
      const selectedIds = [oldId, newId];
      let generation: ExamStudyGeneration | undefined;
      fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
        const request = new Request(new URL(url, "http://localhost"), {
          method: init?.method,
          headers: {
            "content-type": "application/json",
            origin: "http://localhost",
          },
          body: init?.body,
        });
        if (init?.method !== "POST") return GET(request);
        if (url.endsWith("/resolve")) return resolve(request);
        const response = await POST(request);
        expect(response.status).toBe(200);
        generation = (await response.clone().json()).data;
        return response;
      });

      const user = await open();
      if (course !== "중1")
        await user.selectOptions(screen.getByLabelText("학년·과목"), course);
      await user.click(screen.getByRole("button", { name: "유형 직접 선택" }));
      const search = await screen.findByRole("searchbox", {
        name: "유형 찾기",
      });
      for (const id of selectedIds) {
        const title = catalog.families.find(
          (family) => family.id === id,
        )!.title;
        await user.clear(search);
        await user.type(search, title);
        await user.click(
          await screen.findByRole("checkbox", {
            name: (name) => name.startsWith(title),
          }),
        );
      }
      await user.selectOptions(screen.getByLabelText("응답 형식"), "객관식");
      await user.selectOptions(screen.getByLabelText("난이도"), difficulty);
      const cap = screen.getByLabelText("유형마다 최대 문항 수");
      await user.clear(cap);
      await user.type(cap, "10");
      await user.click(
        screen.getByRole("button", { name: "연습 문제 만들기" }),
      );
      expect(
        await screen.findByRole(
          "heading",
          { name: "만든 연습 10문항" },
          { timeout: 10_000 },
        ),
      ).toBeVisible();
      expect(generation?.recipe).toMatchObject({
        course,
        difficulty,
        format: "객관식",
        count: 10,
        maxPerFamily: 10,
        familyIds: expect.arrayContaining(selectedIds),
        preferDistinctFamilies: true,
      });
      const ids = generation!.questions.map(({ familyId }) => familyId);
      expect(new Set(ids.slice(0, 2))).toEqual(new Set(selectedIds));
      expect(ids.filter((id) => id === oldId)).toHaveLength(5);
      expect(ids.filter((id) => id === newId)).toHaveLength(5);
      await user.click(
        screen.getByRole("button", { name: "양식 구성·출력으로" }),
      );
      expect(editor.props!.selected).toHaveLength(10);
      await act(() => editor.props!.beforeOutput!("print"));
      const resolveCall = fetcher.mock.calls.find(([path]) =>
        path.endsWith("/resolve"),
      );
      expect(JSON.parse(String(resolveCall![1].body))).toEqual({
        recipe: generation!.recipe,
        expectedDigest: generation!.digest,
      });
    },
    30_000,
  );

  it("shows an API denial without generating local substitutes and permits retrying the catalog", async () => {
    fetcher.mockImplementationOnce(async () =>
      json({ error: { message: "권한이 없습니다." } }, 403),
    );
    render(<ExamPracticeWorkspace allowedMenus={["bank"]} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "권한이 없습니다.",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "다시 불러오기" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "연습 문제 만들기" }),
      ).toBeEnabled(),
    );
  });

  it("discards a generation response after its conditions have changed", async () => {
    const user = await open();
    let resolve!: (value: Response) => void;
    fetcher.mockImplementationOnce(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    );
    await user.click(screen.getByRole("button", { name: "연습 문제 만들기" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "응답 형식" }),
      "서술형",
    );
    await act(async () => {
      resolve(
        json({
          data: studyGeneration({
            course: "중1",
            count: 10,
            seed: 1,
            format: "혼합",
            maxPerFamily: 1,
          }),
        }),
      );
    });
    expect(
      screen.queryByRole("heading", { name: "만든 연습 1문항" }),
    ).not.toBeInTheDocument();
  });
});
