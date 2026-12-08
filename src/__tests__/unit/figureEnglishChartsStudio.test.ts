/**
 * 영어 도표의 ③ «다시 그리기» · ④ 지면 — **작업실의 조판**도 «%» 를 지킨다 (2026-12-08 원장님 신고).
 *
 * «세로막대그래프인데 가로막대그래프를 만들어버렷네? 그리고 아래쪽에 ( 괄호는 왜 생겼을까».
 * 가로축 아래 가운데의 «(» 는 값 축 제목 «(%)» 였다 — TeX 에서 `%` 는 주석이라 뒤가 사라진다.
 * 같은 날 `src/lib/figure/mathjaxLabel.ts` 의 `toTex` 에서 `%` 를 이스케이프했는데, 작업실의 재작도
 * (`useStudioFigureAi` → `figureTypeset` → **도형 편집기의 `mathjaxLabel.ts`**)는 그 `toTex` 의
 * **다른 한 벌**을 쓰고 있었다. 서버 조판본만 재던 시험(`figureEnglishCharts.test.ts`)은 초록이었다.
 *
 * 그래서 여기서는 ⑴ 두 조판기가 **같은 TeX** 를 내는지(한 함수인지)와 ⑵ 재작도가 실제로 밟는 길
 * (엔진 `typeset: false` → `prepareFigureSvg` → `typesetFigureSvg` → `fitFigureViewport`)을 잰다.
 * 유료 AI 는 부르지 않는다 — 모델 응답 대신 손으로 쓴 사양을 엔진에 넣는다.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  cleanFigureForSave,
  fitFigureViewport,
  prepareFigureSvg,
} from "@/components/unified/figure-editor/figureSvgEditing";
import { typesetFigureSvg } from "@/components/unified/figure-editor/figureTypeset";
import { typesetLabel as studioTypeset } from "@/components/unified/figure-editor/mathjaxLabel";
import { typesetLabel as serverTypeset } from "@/lib/figure/mathjaxLabel";
import { withLabelMetrics } from "@/lib/figure/mathjaxSubstitute";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const hasEngine =
  existsSync(path.join(process.cwd(), "vendor", "figure-engine")) ||
  existsSync(process.env.FIGURE_ENGINE_PATH ?? "F:\\시험지변환기");

/** 신고된 도표와 같은 꼴(이름 · 값은 합성) — 세로 묶음 막대 · 긴 나라 이름 둘 · 세로축 위 «(%)». */
const COUNTRIES_CHART = {
  version: "elem-1",
  kind: "groupedBarChart",
  title: "Share of Households Using Service X in Five Countries, 2018 and 2019",
  categories: ["United Kingdom", "Netherlands", "Germany", "Spain", "Italy"],
  series: [
    { name: "2018", values: [17.8, 9.1, 15.1, 4.8, 3.4], fill: "white" },
    { name: "2019", values: [19.2, 15.3, 14.2, 7.8, 5.9], fill: "hatch" },
  ],
  yLabel: "(%)",
  yMax: 20,
  yStep: 5,
  valueLabels: true,
  decimals: 1,
};

describe("작업실 조판(도형 편집기)도 서버 조판과 같은 TeX 를 낸다", () => {
  it("«%» 가 사라지지 않는다 — «(%)» 가 «(» 로 나가지 않는다", () => {
    const unit = studioTypeset("(%)");
    const bare = studioTypeset("()");
    expect(unit).toBeTruthy();
    expect(unit!.widthEm).toBeGreaterThan(bare!.widthEm + 0.5);
    expect(studioTypeset("23.4%")!.widthEm).toBeGreaterThan(
      studioTypeset("23.4")!.widthEm + 0.5,
    );
  });

  // 두 벌이 다시 갈라지면 여기서 운다 — 영어 글월 부호 · 수학 라벨 · 이미 TeX 인 라벨을 섞었다.
  it.each([
    "(%)",
    "23.4%",
    "$50\\%$",
    "Percentage (%)",
    "Children\u2019s",
    "8\u201010",
    "U.S. Teens",
    "Teens\u2019 Favorite Online Activities",
    "5 cm",
    "125°",
    "A",
    "x",
    "a-b",
    "3.5",
    "$3x^\\circ+5^\\circ$",
  ])("«%s» — 두 조판기의 글리프와 폭이 같다", (label) => {
    for (const bold of [false, true]) {
      const studio = studioTypeset(label, bold);
      const server = serverTypeset(label, bold);
      expect(studio, `작업실이 «${label}» 를 조판하지 못했다`).toBeTruthy();
      expect(studio!.widthEm).toBeCloseTo(server!.widthEm, 6);
      expect(studio!.inner).toBe(server!.inner);
    }
  });
});

describe.skipIf(!hasEngine)(
  "③ 다시 그리기가 밟는 길 그대로 — 엔진 → 작업실 조판",
  () => {
    it("세로 묶음 막대의 «(%)» 가 온전히 조판되어 세로축 위에 선다", async () => {
      // 재작도 서버(`redrawDevAiFigure`)와 같은 부름 — 조판은 작업실이 한다.
      const out = await renderFigureSpec(withLabelMetrics(COUNTRIES_CHART), {
        typeset: false,
        strict: true,
      });
      if (!out.ok) throw new Error(out.error);
      // `useStudioFigureAi` 와 같은 차례.
      const svg = cleanFigureForSave(prepareFigureSvg(out.svg));
      const rendered = fitFigureViewport(await typesetFigureSvg(svg));

      const doc = new DOMParser().parseFromString(rendered, "image/svg+xml");
      const labels = [...doc.querySelectorAll("g[data-label]")];
      const byText = (t: string) =>
        labels.filter((g) => g.getAttribute("data-label") === t);
      const num = (g: Element, k: string) => Number(g.getAttribute(k));

      const [unit] = byText("(%)");
      expect(unit, "«(%)» 가 조판되지 않았다").toBeTruthy();
      // 엔진 글자는 굵다(font-weight 700) — 굵은 조판끼리 견준다.
      const em = num(unit!, "data-w") / num(unit!, "data-fs");
      expect(em).toBeCloseTo(serverTypeset("(%)", true)!.widthEm, 3);
      expect(em).toBeGreaterThan(serverTypeset("()", true)!.widthEm + 0.5);

      // 세로축 위 — 맨 위 눈금 «20» 보다 위, 값 축 열(왼쪽)에. 가로축 아래 가운데가 아니다.
      const [top] = byText("20");
      const [zero] = byText("0");
      expect(num(unit!, "data-y")).toBeLessThan(num(top!, "data-y"));
      expect(num(unit!, "data-x")).toBeLessThan(num(zero!, "data-x") + 30);

      // 긴 이름은 띄어쓰기에서 접혔다 — 방향을 바꾸지 않았다.
      expect(byText("United Kingdom")).toHaveLength(0);
      expect(byText("United")).toHaveLength(1);
      expect(byText("Kingdom")).toHaveLength(1);
      expect(byText("Netherlands")).toHaveLength(1);
    });
  },
);
