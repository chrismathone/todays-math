/**
 * 오늘 영어 «문제 추출» ④ 지면의 도표(2026-12-08 — 수학 도형 경로를 영어 «문제 추출»에). 글 모드 문항은 ③ 에서 다시 그린
 * SVG(못 그렸으면 잘라 둔 원본 — 수학 규칙)를 수학 지면 그림과 같은 꼴로 싣는다.
 * 🔴 차례는 리드 결정(2026-12-08): «발문 → 주어진 문장 → 도표 → 지문 → 각주 → 보기» — 요약문 상자는 지금처럼 지문 뒤.
 *    수능 25번 꼴(도표 문항) · 안내문 문항 모두 그림이 지문 위다.
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EnglishExtractQuestion } from "@/components/english/print/EnglishExtractQuestion";
import { figureWidthStyle, parseFigureDimensions } from "@/lib/figurePrintSize";
import type { StudioEnglishExtract } from "@/components/unified/types";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

afterEach(cleanup);

/** 엔진 SVG 는 제 폭(mm)을 들고 온다 — 수학 지면과 같은 자(`figureSvgUrlPrintMm`)로 폭을 박는다 */
const ENGINE_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><rect width="200" height="100"/></svg>',
)}`;
const CUT = "data:image/png;base64,Y3V0";

const content = (
  patch: Partial<NonNullable<StudioEnglishExtract["question"]>>,
  figures: string[] = [ENGINE_SVG, CUT],
): StudioEnglishExtract => ({
  mode: "text",
  label: "25",
  heads: [],
  figures,
  question: {
    prompt: "다음 도표의 내용과 일치하지 않는 것은?",
    points: null,
    given: "",
    passage: "The above graph shows weekly reading time.",
    notes: ["*weekly 매주의"],
    options: ["one", "two", "three", "four", "five"],
    optionHeader: null,
    figure: "Weekly Reading Time",
    warnings: [],
    ...patch,
  },
});

/** 문항 속 칸의 차례 — 지면 표식(data-*)으로 */
const order = (root: HTMLElement) =>
  Array.from(
    root.querySelectorAll(
      "[data-english-extract-prompt], [data-english-extract-given], [data-english-extract-figures], [aria-label='지문'], [data-english-extract-notes], [data-english-extract-options]",
    ),
  )
    // jsdom 은 선택자 목록의 결과를 문서 차례로 주지 않는다 — 자리로 다시 줄 세운다
    .sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    // 주어진 문장 상자 안의 문단(«주어진 글»)은 상자 하나로 센다
    .filter(
      (element) =>
        element.matches("[data-english-extract-given]") ||
        !element.parentElement?.closest("[data-english-extract-given]"),
    )
    .map((element) =>
      element.matches("[data-english-extract-prompt]")
        ? "발문"
        : element.matches("[data-english-extract-given]")
          ? "주어진 문장"
          : element.matches("[data-english-extract-figures]")
            ? "도표"
            : element.matches("[data-english-extract-notes]")
              ? "각주"
              : element.matches("[data-english-extract-options]")
                ? "보기"
                : "지문",
    );

describe("④ 글 모드 문항의 도표", () => {
  it("🔴 차례는 발문 → 주어진 문장 → 도표 → 지문 → 각주 → 보기", () => {
    const { container } = render(
      <EnglishExtractQuestion
        content={content({ given: "Reading time rose every year." })}
      />,
    );
    expect(order(container)).toEqual([
      "발문",
      "주어진 문장",
      "도표",
      "지문",
      "각주",
      "보기",
    ]);
  });

  it("🔴 요약문 상자는 지금처럼 지문 뒤 — 도표는 그래도 지문 위", () => {
    const { container } = render(
      <EnglishExtractQuestion
        content={content({
          prompt: "다음 글의 내용을 한 문장으로 요약하고자 한다.",
          given: "Reading time (A) _____ over the years.",
        })}
      />,
    );
    expect(order(container)).toEqual([
      "발문",
      "도표",
      "지문",
      "각주",
      "주어진 문장",
      "보기",
    ]);
  });

  it("수학 지면 그림과 같은 꼴 — 도형 차례대로 · 엔진 SVG 는 제 폭(mm) · 원본은 폭을 박지 않는다(CSS 상한)", () => {
    const { container } = render(
      <EnglishExtractQuestion content={content({})} />,
    );
    const images = Array.from(
      container.querySelectorAll<HTMLImageElement>(
        "[data-english-extract-figures] img",
      ),
    );
    expect(images.map((image) => image.getAttribute("src"))).toEqual([
      ENGINE_SVG,
      CUT,
    ]);
    expect(images.map((image) => image.alt)).toEqual([
      "문항 그림",
      "문항 그림",
    ]);
    for (const image of images)
      expect(image.className).toBe(
        "mx-auto my-2 block h-auto max-w-full mix-blend-multiply",
      );
    // 수학 지면(`NativeProblem`)과 같은 자 — 엔진 SVG 는 등급표 폭, 폭을 모르는 원본은 style 없음
    const [engine, cut] = parseFigureDimensions(2, null, null, [
      ENGINE_SVG,
      CUT,
    ]);
    expect(cut).toBeNull();
    // jsdom 은 «64.00mm» 를 «64mm» 로 적는다 — 값으로 견준다
    expect(images[0].style.width).toMatch(/mm$/);
    expect(parseFloat(images[0].style.width)).toBeCloseTo(
      parseFloat(figureWidthStyle(engine!.sourceMm, engine!.maxWidthMm)!.width),
      2,
    );
    expect(images[1].style.width).toBe("");
  });

  it("도형이 없는 문항은 도표 자리를 두지 않는다 — 지금 견본 그대로", () => {
    for (const problem of englishExtractSample()) {
      if (!problem.englishExtract?.question || problem.englishExtract.figures)
        continue;
      const { container, unmount } = render(
        <EnglishExtractQuestion content={problem.englishExtract} />,
      );
      expect(
        container.querySelector("[data-english-extract-figures]"),
      ).toBeNull();
      unmount();
    }
  });
});
