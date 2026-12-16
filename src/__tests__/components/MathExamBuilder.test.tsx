import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MathExamBuilder from "@/components/exam-builder/MathExamBuilder";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import type { ExamCondition } from "@/contracts/examCondition.contract";

const unit = {
  id: "10000000-0000-4000-8000-000000000001",
  grade: "중1",
  chapter: "수와 연산",
  section: "정수",
  orderIndex: 1,
};
const engineSource = {
  group: "engine",
  books: [],
  kinds: [],
  materials: [],
  label: "엔진",
};
const legacy: ExamCondition = {
  id: "textbook-set",
  revision: 1,
  condition: {
    v: 1,
    name: "정수 확인",
    source: {
      group: "school_textbook",
      books: ["book-1"],
      kinds: ["형성 평가"],
      materials: ["material-1"],
      label: "교과서 · 형성 평가",
    },
    rows: [{ unitId: unit.id, label: unit.section, count: 4, fixed: true }],
    total: 4,
    ladder: Object.fromEntries(
      DIFFICULTY_LADDER.map((level) => [level, level === "기본" ? 4 : null]),
    ) as ExamCondition["condition"]["ladder"],
    recent: false,
    familyRule: false,
    lastUsedAt: "2026-12-15T00:00:00.000Z",
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it("uses engine availability and saves an applied textbook condition with its other settings intact", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const save = vi.fn();
  const countQueries = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const url = new URL(String(input), "http://localhost");
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (url.pathname.endsWith("/exam-conditions")) {
        if (init?.method === "POST") {
          save(body.condition);
          return Response.json({
            data: {
              id: "engine-set",
              revision: 1,
              condition: {
                ...body.condition,
                lastUsedAt: legacy.condition.lastUsedAt,
              },
            },
          });
        }
        return Response.json({ data: [legacy], meta: { limit: 50 } });
      }
      if (url.pathname.endsWith(`/exam-conditions/${legacy.id}`))
        return Response.json({ data: { ...legacy, revision: 2 } });
      if (body?.view === "scope-counts") {
        countQueries(body);
        return Response.json({
          view: "scope-counts",
          version: 2,
          countUnit: "question",
          queryKey: "engine-only-ui",
          unitCounts: { [unit.id]: 10 },
          unitFamilies: { [unit.id]: 2 },
        });
      }
      if (url.searchParams.get("view") === "curriculum")
        return Response.json({
          view: "curriculum",
          grades: [unit.grade],
          chapters: [],
          units: [],
          gradeCounts: { [unit.grade]: 10 },
        });
      throw new Error(
        `Unexpected fixture request: ${url.pathname}${url.search}`,
      );
    }),
  );

  render(
    <MathExamBuilder
      initialData={{
        problems: [],
        total: 0,
        page: 1,
        pageSize: 12,
        grades: [],
        chapters: [],
        units: [unit],
      }}
      editor={{
        selected: [],
        title: "새 시험지",
        columns: 2,
        answers: false,
        savedAt: "",
        setTitle: vi.fn(),
        setColumns: vi.fn(),
        setAnswers: vi.fn(),
        save: vi.fn(),
        navigate: vi.fn(),
        toggle: vi.fn(),
        move: vi.fn(),
        reorder: vi.fn(),
      }}
      onQuestionsChange={vi.fn()}
      canOutput
    />,
  );

  const scope = within(screen.getByRole("region", { name: "범위 고르기" }));
  const conditions = within(screen.getByRole("region", { name: "구성 조건" }));
  expect(conditions.getByText("출처")).toBeVisible();
  expect(conditions.getByText("엔진")).toBeVisible();
  expect(scope.queryByText("엔진")).toBeNull();
  expect(
    conditions.queryByRole("button", { name: /출처 변경|교과서/ }),
  ).toBeNull();
  const familyRule = conditions.getByRole("checkbox", {
    name: "같은 문항류는 1문항만",
  });
  expect(familyRule).toBeChecked();
  expect(conditions.queryByRole("button", { name: /자료/ })).toBeNull();
  const allConditions = conditions.getByRole("button", { name: "전체 조건" });
  fireEvent.click(allConditions);
  const composeDialog = screen.getByRole("dialog", { name: "구성 조건" });
  fireEvent.click(within(composeDialog).getByRole("button", { name: "취소" }));
  expect(allConditions).toHaveFocus();

  fireEvent.click(
    await screen.findByRole("button", { name: "저장한 조건 · 1" }),
  );
  const saved = within(screen.getByRole("dialog", { name: "저장한 조건" }));
  expect(saved.getByText(/엔진 · 범위 1/)).toBeVisible();
  fireEvent.click(saved.getByRole("button", { name: "적용" }));
  expect(
    await screen.findByText(/«정수 확인»의 조건을 가져왔습니다/),
  ).toBeVisible();
  expect(familyRule).not.toBeChecked();
  expect(screen.getByRole("spinbutton", { name: "정수 구성 수" })).toHaveValue(
    4,
  );
  expect(countQueries).toHaveBeenCalledWith(
    expect.objectContaining({
      sourceGroup: "engine",
      engineOnly: "1",
      unitIds: unit.id,
    }),
  );

  const saveCondition = conditions.getByRole("button", { name: "조건 저장" });
  expect(saveCondition.closest("footer")).toBe(
    conditions.getByRole("button", { name: "문항 검토로" }).closest("footer"),
  );
  fireEvent.click(saveCondition);
  fireEvent.click(screen.getByRole("button", { name: /^저장$/ }));
  expect(save).toHaveBeenCalledWith({
    v: 1,
    name: "새 시험지",
    source: engineSource,
    rows: legacy.condition.rows,
    total: legacy.condition.total,
    ladder: legacy.condition.ladder,
    recent: legacy.condition.recent,
    familyRule: legacy.condition.familyRule,
  });
});
