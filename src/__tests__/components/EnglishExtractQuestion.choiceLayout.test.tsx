/**
 * 오늘 영어 «문제 추출» ④ — 수학에서 가져온 지면 설정 둘(2026-12-08 원장님 «수학의 기능 중 가져오지 않은 기능 … 전부 가져와서»).
 *  ⑴ 보기 번호 배치(5행 · 3열 2행 · 2열 3행 · 자동) — 수학과 같은 함수(`choiceColumnCount` · «자동»은 `fitsTwoColumns`)로
 *     영어 보기 ①~⑤ 의 열 수를 정한다. 머리줄이 있는 표 보기((A)(B))는 표 그대로. 여러 열은 행마다 한 덩이(이어 싣기 단위).
 *  ⑵ 배점 — 원장님 2026-12-08 «문제 추출 ④ 에 배점을 수학처럼». 수학과 같은 함수(`repositionScore`)로 발문 끝에 « [N점]».
 *     «배점 숨기기»를 켜면 숨는다. 배점이 없으면 안 찍는다. (D-148 «배점 없음»은 외부지문 스튜디오 세트 지면의 결정이다.)
 */
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { EnglishExtractQuestion } from "@/components/english/print/EnglishExtractQuestion";
import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import { TEMPLATE_COMPONENTS } from "@/components/unified/print/templateComponents";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintOptions,
} from "@/components/unified/print/types";
import type { StudioEnglishExtract } from "@/components/unified/types";
import type { PrintChoiceLayout } from "@/lib/math/choiceLayout";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

afterEach(cleanup);

const LONG = [
  "The lights were moving at night along the fence.",
  "Each light cost about fifteen dollars at the store.",
  "The cows stayed safe after the boy set up the lights.",
  "The neighbors were not interested in the lights at all.",
  "The lions came back to the farm the next summer.",
];
const SHORT = ["grow", "<u>grew</u>", "grown", "growing", "to grow"];

const content = (
  patch: Partial<NonNullable<StudioEnglishExtract["question"]>>,
): StudioEnglishExtract => ({
  mode: "text",
  label: "3",
  heads: [],
  question: {
    prompt: "다음 빈칸에 들어갈 말로 가장 적절한 것은?",
    points: 2.7,
    given: "",
    passage: "The farmer _____ tall in the field.",
    notes: [],
    options: SHORT,
    optionHeader: null,
    figure: null,
    warnings: [],
    ...patch,
  },
});

function draw(
  patch: Partial<NonNullable<StudioEnglishExtract["question"]>>,
  props: { choiceLayout?: PrintChoiceLayout; hideScores?: boolean } = {},
) {
  return render(<EnglishExtractQuestion content={content(patch)} {...props} />)
    .container;
}
/** 행마다 보기 번호 — 한 열이면 줄마다 하나 */
const rowsOf = (dom: HTMLElement) => {
  const grid = dom.querySelector('[data-english-extract-options="grid"]');
  if (grid)
    return [...grid.querySelectorAll("[data-english-extract-option-row]")].map(
      (row) => [...row.querySelectorAll("li")].map((li) => li.textContent),
    );
  return [
    ...dom.querySelectorAll('[data-english-extract-options="lines"] > li'),
  ].map((li) => [li.textContent]);
};

describe("보기 번호 배치 — 수학과 같은 함수", () => {
  it("«자동» — 긴 영어 문장 보기는 5행(한 줄에 하나)", () => {
    const dom = draw({ options: LONG }, { choiceLayout: "auto" });
    expect(
      dom.querySelector('[data-english-extract-options="lines"]'),
    ).not.toBeNull();
    expect(rowsOf(dom)).toHaveLength(5);
  });

  it("«자동» — 짧은 보기는 수학처럼 2열(①② / ③④ / ⑤) · 밑줄 꺾쇠는 폭에 안 센다", () => {
    const dom = draw({}, { choiceLayout: "auto" });
    expect(rowsOf(dom)).toEqual([
      ["①grow", "②grew"],
      ["③grown", "④growing"],
      ["⑤to grow"],
    ]);
    // 행마다 같은 칸 틀 — 열이 행끼리 맞는다
    for (const row of dom.querySelectorAll<HTMLElement>(
      "[data-english-extract-option-row]",
    ))
      expect(row.style.gridTemplateColumns).toBe("repeat(2, minmax(0, 1fr))");
    // 밑줄은 그대로 글자 밑줄
    expect(dom.querySelector("u")?.textContent).toBe("grew");
  });

  it("«5행»은 짧은 보기도 한 줄에 하나", () => {
    const dom = draw({}, { choiceLayout: "5x1" });
    expect(rowsOf(dom)).toHaveLength(5);
    expect(
      dom.querySelector('[data-english-extract-options="grid"]'),
    ).toBeNull();
  });

  it("«3열 2행» — ①②③ / ④⑤, 긴 보기는 수학처럼 그 문항만 열을 줄인다", () => {
    expect(rowsOf(draw({}, { choiceLayout: "2x3" }))).toEqual([
      ["①grow", "②grew", "③grown"],
      ["④growing", "⑤to grow"],
    ]);
    cleanup();
    expect(rowsOf(draw({ options: LONG }, { choiceLayout: "2x3" }))).toHaveLength(
      5,
    );
  });

  it("«2열 3행» — 고른 열 수를 지킨다(긴 보기도 2열)", () => {
    expect(rowsOf(draw({ options: LONG }, { choiceLayout: "3x2" }))).toEqual([
      [`①${LONG[0]}`, `②${LONG[1]}`],
      [`③${LONG[2]}`, `④${LONG[3]}`],
      [`⑤${LONG[4]}`],
    ]);
  });

  it("머리줄이 있는 표 보기((A)(B))는 어느 배치에서도 표 그대로", () => {
    for (const choiceLayout of ["auto", "2x3", "3x2"] as const) {
      const dom = draw(
        {
          options: ["rise … calm", "leave … safe", "stay … safe"],
          optionHeader: ["(A)", "(B)"],
        },
        { choiceLayout },
      );
      expect(
        dom.querySelector('[data-english-extract-options="table"]'),
        choiceLayout,
      ).not.toBeNull();
      expect(
        dom.querySelector('[data-english-extract-options="grid"]'),
      ).toBeNull();
      cleanup();
    }
  });

  it("번호뿐인 보기(글 속 ( ① ) 자리)는 어느 배치에서도 보기 줄을 찍지 않는다", () => {
    const dom = draw(
      {
        prompt: "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?",
        passage: "A ( ① ) B ( ② ) C ( ③ ) D ( ④ ) E ( ⑤ )",
        options: ["①", "②", "③", "④", "⑤"],
      },
      { choiceLayout: "2x3" },
    );
    expect(dom.querySelector("[data-english-extract-options]")).toBeNull();
  });
});

describe("배점 — 수학처럼 발문 끝에(2026-12-08 원장님)", () => {
  it("배점 숨기기를 끄면 발문 끝에 « [2.7점]»", () => {
    const dom = draw({}, { hideScores: false });
    expect(
      dom.querySelector("[data-english-extract-prompt]")?.textContent,
    ).toBe("다음 빈칸에 들어갈 말로 가장 적절한 것은? [2.7점]");
  });

  it("배점 숨기기를 켜면 숨는다 · 배점이 없으면 안 찍는다", () => {
    expect(
      draw({}, { hideScores: true }).querySelector(
        "[data-english-extract-prompt]",
      )?.textContent,
    ).toBe("다음 빈칸에 들어갈 말로 가장 적절한 것은?");
    cleanup();
    expect(
      draw({ points: null }, { hideScores: false }).textContent,
    ).not.toMatch(/점\]/);
  });

  it("발문 속 <u> 밑줄은 그대로 — 배점은 밑줄 밖 끝에", () => {
    const dom = draw(
      { prompt: "어법상 <u>틀린</u> 것은?" },
      { hideScores: false },
    );
    const prompt = dom.querySelector("[data-english-extract-prompt]")!;
    expect(prompt.textContent).toBe("어법상 틀린 것은? [2.7점]");
    expect(prompt.querySelector("u")?.textContent).toBe("틀린");
  });
});

/** 지면 템플릿(PB)을 거쳐도 시험지 설정이 영어 문항에 닿는다 */
function sheet(options: Partial<PrintOptions>) {
  const Template = TEMPLATE_COMPONENTS.jeongtong;
  return renderToStaticMarkup(
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      <Template
        page={1}
        totalPages={1}
        startingNumber={1}
        columns={1}
        meta={{ ...DEFAULT_PRINT_META, subject: "영어", title: "English" }}
        options={{ ...DEFAULT_PRINT_OPTIONS, ...options }}
        problems={englishExtractSheetProblems(englishExtractSample()).map(
          (problem) => ({
            id: problem.id,
            variant: { ...problem, topic: "" },
          }),
        )}
      />
    </EnglishPrintRendererProvider>,
  );
}

describe("시험지 설정이 템플릿을 거쳐 영어 문항에 닿는다", () => {
  it("보기 번호 배치 — «5행»이면 짧은 보기((A) - (B))도 한 줄에 하나, «자동»이면 2열", () => {
    expect(sheet({ choiceLayout: "5x1" })).not.toContain(
      'data-english-extract-options="grid"',
    );
    expect(sheet({ choiceLayout: "auto" })).toContain(
      'data-english-extract-options="grid"',
    );
  });

  it("배점 숨기기 — 끄면 글 문항마다 « [N점]», 켜면 0", () => {
    const shown = sheet({ hideScores: false });
    expect(shown).toContain("[2.7점]");
    expect(shown).toContain("[3.2점]");
    expect(shown).toContain("[2.3점]");
    expect(sheet({ hideScores: true })).not.toMatch(/\d점\]/);
  });
});
