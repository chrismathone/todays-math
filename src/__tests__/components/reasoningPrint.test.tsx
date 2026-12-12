import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import type { NativeCriterionR2 } from "@/contracts/nativeDescriptive.contract";
import { REASONING_REQUIREMENT_ID } from "@/lib/examStudy/families/reasoning/types";
import { DescriptiveRubricPage } from "@/components/print/DescriptiveRubricPage";
import { PastPaperPrint } from "@/components/print/PastPaperPrint";
import { TestPrint } from "@/components/print/TestPrint";
import type { TestPrintDocument } from "@/components/print/types";
import {
  paginateRubrics,
  type ReasoningMetrics,
} from "@/components/print/reasoningLayout";
import { descriptivePageOverflows } from "@/components/print/useDescriptivePageReadiness";
import { measureReasoning } from "@/components/print/measureReasoning";

const paragraphs = [
  "모든 경우를 찾기 위해 묶음의 크기를 비교한다.",
  "한 묶음을 남기면 같은 크기로 나눌 수 있다.",
  "남은 개수를 묶음의 크기로 나눈다.",
  "다른 크기로는 조건을 만족하지 않는다.",
  "다시 곱하고 남은 개수를 더하면 처음 수와 같다.",
];
const criteria = ["묶음", "나눗셈", "결론"].map<NativeCriterionR2>(
  (name, i) => ({
    criterionId: name,
    factKey: name,
    requirementId: REASONING_REQUIREMENT_ID,
    role: i === 2 ? "answer" : "method",
    evidence: "근거 " + name,
    expected: i === 2 ? "교사용 정답" : "만점 " + name,
    points: i === 2 ? 1 : 2,
    alternatives: ["교사용 대안 " + name, "다른 풀이 " + name],
    errors: ["교사용 오류 " + name],
    scoring: {
      full: "만점 " + name,
      partial: i === 2 ? [] : [{ points: 1, condition: "부분 " + name }],
      zero: "영점 " + name,
    },
    carryForward: {
      rule: "preserve-method-points",
      fromFactKeys: i === 1 ? ["묶음"] : [],
      condition: "방법이 맞으면",
    },
  }),
);
const data = {
  modelAnswer: paragraphs.join("\r\n"),
  rubric: { revision: 2 as const, totalPoints: 5, criteria },
  requirements: [
    {
      requirementId: REASONING_REQUIREMENT_ID,
      text: "이유를 설명하시오.",
      criterionIds: criteria.map((c) => c.criterionId),
    },
  ],
};
const ordinary = {
  id: "일반",
  orderIndex: 0,
  content: "더하시오.",
  answer: "하나",
  solution: "더한다.",
};
const test: TestPrintDocument = {
  testId: null,
  testType: "daily",
  className: "교실",
  section: "심화",
  testDate: "",
  todayGoal: "",
  conceptNote: "",
  problems: [
    ordinary,
    {
      ...ordinary,
      id: "심화",
      orderIndex: 1,
      content: "이유를 설명하시오.",
      questionType: "서술형",
      answer: "교사용 정답",
      solution: "직렬화본",
      nativeDescriptive: data,
    },
  ],
};
const metrics: ReasoningMetrics = {
  heading: 10,
  answer: 10,
  paragraphs: [25, 25, 25, 25, 25],
  tableHead: 10,
  rows: [20, 20, 20],
  ending: 10,
};
const meta = { title: "심화", subtitle: "", academyName: "오늘 수학" };
afterEach(() => vi.restoreAllMocks());

describe("심화 서술형 별책 쪽 나눔", () => {
  it("첫 머리와 정답, 이어지는 머리, 행과 합계까지 잰 뒤 문단 사이를 택한다", () => {
    expect(paginateRubrics([metrics], 225, 10)).toEqual([
      [{ index: 0, slice: { start: 0, end: 8 } }],
    ]);
    expect(paginateRubrics([metrics], 125, 10)).toEqual([
      [{ index: 0, slice: { start: 0, end: 4 } }],
      [{ index: 0, slice: { start: 4, end: 8 } }],
    ]);
  });
  it("남는 공간을 함께 쓰되 보통 서술형 전후의 쪽 경계와 번호를 유지한다", () => {
    const small = { ...metrics, paragraphs: [10], rows: [10] };
    expect(paginateRubrics([small, small, null, small], 130, 10)).toEqual([
      [
        { index: 0, slice: { start: 0, end: 2 } },
        { index: 1, slice: { start: 0, end: 2 } },
      ],
      [{ index: 2 }],
      [{ index: 3, slice: { start: 0, end: 2 } }],
    ]);
    expect(paginateRubrics([small, small], 129, 10)).toHaveLength(2);
  });
  it("한 쪽보다 큰 단일 문단·행이나 합계가 붙은 마지막 행은 축소하지 않고 거절한다", () => {
    for (const sizes of [
      { paragraphs: [106] },
      { rows: [106, 10] },
      { rows: [30, 96] },
    ])
      expect(paginateRubrics([{ ...metrics, ...sizes }], 125, 10)).toBeNull();
    expect(paginateRubrics([], 125, 10)).toEqual([]);
  });
  it("표가 여러 쪽이면 각 머리행을 붙이고 실제 문단·점수·대안·오류·합계를 한 번만 싣는다", () => {
    const plan = paginateRubrics(
      [{ ...metrics, rows: [53, 67, 80] }],
      125,
      10,
    )!;
    expect(plan).toHaveLength(4);
    const { container } = render(
      <>
        {plan.map((page, i) => (
          <DescriptiveRubricPage
            key={i}
            title={meta.title}
            page={10 + i}
            items={page.map(({ slice }) => ({ number: 7, data, slice }))}
          />
        ))}
      </>,
    );
    const sheets = Array.from(container.querySelectorAll("[data-print-page]"));
    expect(sheets.map((s) => s.querySelector("h3")?.textContent)).toEqual([
      "문 7 · 서술형[5점]",
      "문 7 · 풀이 계속",
      "문 7 · 채점표 계속",
      "문 7 · 채점표 계속",
    ]);
    expect(sheets.map((s) => s.getAttribute("data-page-number"))).toEqual([
      "10",
      "11",
      "12",
      "13",
    ]);
    expect(container.querySelector("ol, li, p div")).toBeNull();
    expect(
      Array.from(
        container.querySelectorAll("[data-reasoning-paragraph]"),
        (p) => p.textContent,
      ),
    ).toEqual(paragraphs);
    expect(container.querySelectorAll("[data-reasoning-answer]")).toHaveLength(
      1,
    );
    expect(container.querySelectorAll("table")).toHaveLength(3);
    for (const sheet of sheets.slice(1)) {
      expect(sheet.querySelectorAll("thead th")).toHaveLength(4);
      expect(sheet.querySelectorAll("tbody tr")).toHaveLength(1);
    }
    const rows = Array.from(container.querySelectorAll("[data-criterion]"));
    expect(rows.map((r) => r.getAttribute("data-criterion"))).toEqual(
      criteria.map((c) => c.criterionId),
    );
    for (const [i, c] of criteria.entries()) {
      const row = rows[i];
      expect(row.querySelector("th")?.textContent).toBe(
        i === 2 ? "결론" : "과정",
      );
      expect(
        Array.from(
          row.querySelectorAll("td:first-of-type > div"),
          (d) => d.textContent,
        ),
      ).toEqual([
        c.points + "점 " + c.scoring.full,
        ...c.scoring.partial.map((p) => p.points + "점 " + p.condition),
        "0점 " + c.scoring.zero,
      ]);
      expect(row).toHaveTextContent("인정 " + c.alternatives.join(" / "));
      expect(row).toHaveTextContent("주의 " + c.errors[0]);
      expect(row.textContent?.match(/□/g)).toHaveLength(i === 2 ? 2 : 3);
    }
    expect(container.querySelectorAll("[data-reasoning-carry]")).toHaveLength(
      1,
    );
    expect(container.querySelectorAll("[data-reasoning-total]")).toHaveLength(
      1,
    );
    expect(sheets.at(-1)).toHaveTextContent("문 7 서술형 합계 ______ / 5점");
  });
});

function mockPaper(tooTall = false) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      if (this.matches("[data-print-page]")) return new DOMRect(0, 0, 794, 300);
      if (this.matches("footer")) return new DOMRect(0, 228, 794, 10);
      if (this.matches("[data-descriptive-rubrics]"))
        return new DOMRect(0, 100, 794, 128);
      let height = 10;
      if (this.matches("[data-reasoning-paragraph]"))
        height = tooTall ? 250 : 25;
      if (this.matches("[data-criterion]")) height = 20;
      if (this.matches("[data-reasoning-table],tbody"))
        height =
          20 * this.querySelectorAll("[data-criterion]").length +
          (this.matches("tbody") ? 0 : 10);
      return new DOMRect(0, 100, 794, height);
    },
  );
}

describe("실측본과 학생지", () => {
  it("겹쳐 실린 행, 사라진 문단 또는 높이가 없는 부분은 출력 가능으로 처리하지 않는다", () => {
    mockPaper();
    const items = [{ number: 7, data }];
    const { container } = render(
      <DescriptiveRubricPage items={items} title={meta.title} />,
    );
    expect(measureReasoning(container, items)).toHaveLength(2);
    const row = container.querySelector("[data-criterion]")!;
    const copy = row.cloneNode(true) as Element;
    row.after(copy);
    expect(measureReasoning(container, items)).toBeNull();
    copy.remove();
    const paragraph = container.querySelector("[data-reasoning-paragraph]")!;
    vi.spyOn(paragraph, "getBoundingClientRect").mockReturnValue(new DOMRect());
    expect(measureReasoning(container, items)).toBeNull();
    paragraph.remove();
    expect(measureReasoning(container, items)).toBeNull();
  });

  it.each(["daily", "past"])(
    "%s 별책도 실측한 뒤 출력하고, 일반 문항과 이어지는 쪽 수가 맞는다",
    async (kind) => {
      mockPaper();
      const { container } = render(
        kind === "daily" ? (
          <TestPrint data={test} initialMode="answers" />
        ) : (
          <PastPaperPrint
            audience="teacher"
            problems={test.problems}
            meta={meta}
          />
        ),
      );
      expect(
        container.querySelector("[data-answer-layout-ready]"),
      ).toHaveAttribute("data-answer-layout-ready", "false");
      await waitFor(() =>
        expect(
          container.querySelector("[data-answer-layout-ready]"),
        ).toHaveAttribute("data-answer-layout-ready", "true"),
      );
      expect(container.querySelectorAll("[data-print-page]")).toHaveLength(3);
      expect(container).toHaveTextContent("정답 및 해설 · 1 / 3");
      expect(container).toHaveTextContent("문 2 · 풀이 계속");
      expect(container).not.toHaveTextContent("직렬화본");
      expect(container.querySelectorAll("[data-criterion]")).toHaveLength(3);
      if (kind === "daily") {
        expect(
          within(container).getByRole("button", { name: "인쇄하기" }),
        ).toBeEnabled();
        fireEvent.click(
          within(container).getByRole("button", { name: "문제지" }),
        );
        expect(container).not.toHaveTextContent("교사용");
        expect(container).not.toHaveTextContent(paragraphs[0]);
      }
    },
  );
  it("실제로 나눌 수 없는 문단은 출력 단추를 열지 않는다", async () => {
    mockPaper(true);
    const { container } = render(
      <TestPrint data={test} initialMode="answers" />,
    );
    await waitFor(() =>
      expect(within(container).getByRole("alert")).toHaveTextContent("서술형"),
    );
    expect(
      within(container).getByRole("button", { name: "인쇄하기" }),
    ).toBeDisabled();
  });
  it("학생용 별도 답안지에는 고정 답란만 보이고 교사용 텍스트와 풀이가 없다", () => {
    const { container } = render(
      <PastPaperPrint problems={test.problems} meta={meta} />,
    );
    expect(container.querySelector("[data-writing-area]")).toHaveAttribute(
      "data-height-mm",
      "48",
    );
    expect(
      container.querySelector("[data-criterion],[data-reasoning-rubric]"),
    ).toBeNull();
    expect(container).not.toHaveTextContent("교사용");
    expect(container).not.toHaveTextContent(paragraphs[0]);
    expect(container).not.toHaveTextContent("직렬화본");
  });
});

describe("실제 인쇄 면적 검사", () => {
  it.each(["hide-tail", "halfarrow-left", "halfarrow-right"])(
    "%s의 가려진 경로와 실제 수식·뷰포트·바닥글 침범을 구별한다",
    (className) => {
      const { container } = render(
        <section>
          <div className="katex">
            <span className={className} style={{ overflowX: "hidden" }}>
              <svg width="400em">
                <path />
              </svg>
            </span>
          </div>
          <footer />
        </section>,
      );
      const page = container.querySelector("section")!;
      const clip = container.querySelector("span")!;
      const path = container.querySelector("path")!;
      const viewport = container.querySelector("svg")!;
      vi.spyOn(page, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 794, 1123),
      );
      vi.spyOn(
        container.querySelector("footer")!,
        "getBoundingClientRect",
      ).mockReturnValue(new DOMRect(0, 1080, 794, 10));
      vi.spyOn(clip, "getBoundingClientRect").mockReturnValue(
        new DOMRect(45, 80, 25, 10),
      );
      const svgBounds = vi
        .spyOn(viewport, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(45, 80, 25, 10));
      const pathBounds = vi
        .spyOn(path, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(-4000, 80, 9000, 8));
      expect(descriptivePageOverflows(page)).toBe(false);
      clip.style.overflowX = "visible";
      expect(descriptivePageOverflows(page)).toBe(true);
      clip.style.overflowX = "hidden";
      viewport.setAttribute("width", "100%");
      expect(descriptivePageOverflows(page)).toBe(true);
      viewport.setAttribute("width", "400em");
      svgBounds.mockReturnValue(new DOMRect(780, 80, 25, 10));
      expect(descriptivePageOverflows(page)).toBe(true);
      svgBounds.mockReturnValue(new DOMRect(45, 80, 25, 10));
      pathBounds.mockReturnValue(new DOMRect(-4000, 1075, 9000, 10));
      expect(descriptivePageOverflows(page)).toBe(true);
    },
  );
});
