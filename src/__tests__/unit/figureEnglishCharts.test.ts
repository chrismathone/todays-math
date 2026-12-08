// @vitest-environment node
/**
 * 영어 시험 도표 — 묶음 막대(`groupedBarChart`) · 여러 계열 꺾은선(`multiLineChart`) (2026-12-08).
 *
 * 원장님 «수학의 도형 엔진을 빌려오면 충분히 도표같은건 그려낼수 있을텐데 왜 그러지않았지?»
 * → «필요한건 당겨써야지. 따로 만들필요 전혀 없지». 그래서 **새 엔진이 아니라 elem-1 의 kind 둘**이다.
 *
 * 실제 엔진(`render_spec.py` → `sanitize_svg`)과 실제 조판(MathJax)을 태운다 — 지면에 나가는 것은
 * **조판본**이고, 겹침은 조판된 글자의 실제 폭(`data-w`)으로 잰다. 파이썬의 글자 자는 상한이라
 * 그쪽으로 재면 «겹치지 않는다»가 자기 자로 자기를 재는 셈이 된다.
 *
 * 유료 AI 는 부르지 않는다 — 재작도 경로는 모델 응답을 손으로 쓴 사양으로 갈음한다.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import catalog from "../../../scripts/figure/engine-catalog.json";
import { runSubscriptionCli } from "@/lib/dev-ai/cli";
import type { DevAiRequest } from "@/lib/dev-ai/contracts";
import { redrawDevAiFigure } from "@/lib/dev-ai/figure-engine";
import { buildFigureSpecPrompt } from "@/lib/dev-ai/figure-prompt";
import { chartGapWarnings } from "@/lib/dev-ai/figure-spec";
import { typesetLabel } from "@/lib/figure/mathjaxLabel";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { svgLabels, type SvgLabel } from "@/lib/figure/svgLabels";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dev-ai/cli", () => ({ runSubscriptionCli: vi.fn() }));
vi.mock("@/lib/dev-ai/figure-comparison", () => ({
  buildFigureComparisonImage: vi.fn(
    async () => "data:image/png;base64,Y29tcGFyaXNvbg==",
  ),
}));

const hasEngine =
  existsSync(path.join(process.cwd(), "vendor", "figure-engine")) ||
  existsSync(process.env.FIGURE_ENGINE_PATH ?? "F:\\시험지변환기");

/** 지면 폭 — **실측 리터럴**. 제품 상수를 읽으면 상수를 바꿀 때 기대값이 따라간다. */
const PINNED_W = 360;

const LONG_CATEGORIES = [
  "Online Video Streaming Services",
  "Social Networking Sites",
  "Music",
  "Online Games",
];

function groupedBar(over: Record<string, unknown> = {}) {
  return {
    version: "elem-1",
    kind: "groupedBarChart",
    title: "Teens’ Favorite Online Activities",
    categories: ["2018", "2019", "2020", "2021"],
    series: [
      { name: "Boys", values: [30, 45.5, 20, 50], fill: "white" },
      { name: "Girls", values: [25, 40, 35, 10.5], fill: "hatch" },
    ],
    yLabel: "Percentage (%)",
    valueLabels: true,
    decimals: 1,
    ...over,
  };
}

function multiLine(over: Record<string, unknown> = {}) {
  return {
    version: "elem-1",
    kind: "multiLineChart",
    title: "Shopping Channels",
    categories: ["2016", "2017", "2018", "2019", "2020"],
    series: [
      { name: "Online", values: [20, 30, 45, 50, 70] },
      { name: "Offline", values: [60, 55, 40, 35, 20] },
    ],
    yLabel: "(%)",
    valueLabels: true,
    ...over,
  };
}

type Box = { x0: number; y0: number; x1: number; y1: number; text: string };

/** 조판된 라벨의 실제 잉크 상자. 조판 안 된(한글 등) 라벨은 폭을 모르므로 이 시험은 영어만 쓴다. */
function inkBox(l: SvgLabel): Box | null {
  if (!l.typeset || l.width === null || l.ascent === null || l.descent === null)
    return null;
  const x0 =
    l.anchor === "start"
      ? l.x
      : l.anchor === "end"
        ? l.x - l.width
        : l.x - l.width / 2;
  return {
    x0,
    x1: x0 + l.width,
    y0: l.baseline - l.ascent,
    y1: l.baseline + l.descent,
    text: l.text,
  };
}

function viewBox(svg: string) {
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!m) throw new Error("viewBox 없음");
  return { w: Number(m[1]), h: Number(m[2]) };
}

async function typeset(spec: unknown) {
  const out = await renderFigureSpec(spec, { strict: true });
  if (!out.ok) throw new Error(out.error);
  return out.svg;
}

/** 조판본에서 라벨 상자끼리 · 프레임 밖을 잰다. 다 맞으면 빈 배열. */
function collisions(svg: string): string[] {
  const { w, h } = viewBox(svg);
  const labels = svgLabels(svg);
  const untypeset = labels.filter((l) => !l.typeset).map((l) => l.text);
  const boxes = labels.map(inkBox).filter((b): b is Box => b !== null);
  const out: string[] = untypeset.map((t) => `조판되지 않음: «${t}»`);
  for (const b of boxes)
    if (b.x0 < -0.01 || b.y0 < -0.01 || b.x1 > w + 0.01 || b.y1 > h + 0.01)
      out.push(`프레임 밖: «${b.text}»`);
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1)
        out.push(`겹침: «${a.text}» × «${b.text}»`);
    }
  return out;
}

describe.skipIf(!hasEngine)(
  "영어 도표 — 엔진이 그리고 조판본이 겹치지 않는다",
  () => {
    it("«%» 가 조판에서 사라지지 않는다 — TeX 에서는 주석 기호다", () => {
      const unit = typesetLabel("(%)");
      const bare = typesetLabel("()");
      expect(unit).toBeTruthy();
      expect(unit!.widthEm).toBeGreaterThan(bare!.widthEm + 0.5);
      expect(typesetLabel("23.4%")!.widthEm).toBeGreaterThan(
        typesetLabel("23.4")!.widthEm + 0.5,
      );
      // 이미 이스케이프한 것은 두 번 이스케이프하지 않는다.
      expect(typesetLabel("$50\\%$")!.widthEm).toBeCloseTo(
        typesetLabel("50%")!.widthEm,
        3,
      );
    });

    it("영어 글월 부호는 글 모드로 — 프라임 · 빼기 · 문장 부호 여백이 아니다", () => {
      const w = (s: string) => typesetLabel(s, true)!;
      // «Children’s» 의 `s` 가 이탤릭 변수가 아니고, `’` 가 프라임이 아니다 — TeX 글꼴로 그려진다(<text> 대체 없음).
      expect(w("Children\u2019s").inner).not.toContain("<text");
      expect(w("Children\u2019s").inner).not.toContain("2032"); // 프라임 ′ (U+2032)
      // 하이픈은 앞뒤 여백 없는 하이픈 — 빼기(«8 − 10»)보다 한참 좁다.
      expect(w("8\u201010").widthEm).toBeLessThan(w("8-10").widthEm - 0.5);
      // 약어의 마침표에는 문장 부호 여백이 없다 — 소수점(여백 없는 점) 둘만큼만 넓다.
      const dot = w("1.5").widthEm - w("15").widthEm;
      expect(w("U.S. Teens").widthEm).toBeCloseTo(
        w("US Teens").widthEm + 2 * dot,
        2,
      );
      // 수학 라벨은 그대로 — ASCII `-` 는 빼기, 소수점은 숫자 사이.
      expect(w("a-b").widthEm).toBeGreaterThan(w("ab").widthEm + 0.8);
      expect(w("3.5").widthEm).toBeCloseTo(w("35").widthEm + w(".").widthEm, 2);
    });

    it.each([
      ["묶음 막대 2계열", groupedBar()],
      [
        "묶음 막대 3계열 · 긴 영어 항목",
        groupedBar({
          categories: LONG_CATEGORIES,
          series: [
            { name: "Boys", values: [62, 48, 35, 51] },
            { name: "Girls", values: [58, 66, 41, 22] },
            { name: "All Teens", values: [60, 57, 38, 37] },
          ],
          xLabel: "Online Activity",
          decimals: 0,
          valueSuffix: "%",
        }),
      ],
      [
        "묶음 막대 4계열 · 가로",
        groupedBar({
          orient: "horizontal",
          categories: LONG_CATEGORIES,
          series: [
            { name: "2015", values: [12, 30, 22, 15], fill: "white" },
            { name: "2017", values: [18, 34, 25, 19], fill: "hatch" },
            { name: "2019", values: [25, 38, 28, 21], fill: "black" },
            { name: "2021", values: [33, 41, 30, 26], fill: "dots" },
          ],
          yMax: 50,
          yStep: 10,
        }),
      ],
      ["꺾은선 2계열", multiLine()],
      [
        "꺾은선 3계열 · 아래가 0 이 아닌 축",
        multiLine({
          series: [
            { name: "Online", values: [42, 48, 55, 61, 70] },
            { name: "Offline", values: [68, 62, 58, 51, 44] },
            { name: "Mobile Apps", values: [45, 50, 52, 60, 66] },
          ],
          yMin: 40,
          yMax: 70,
          yStep: 5,
        }),
      ],
    ])("%s", async (_name, spec) => {
      const svg = await typeset(spec);
      expect(viewBox(svg).w).toBe(PINNED_W);
      expect(collisions(svg)).toEqual([]);
      const words = svgLabels(svg)
        .map((l) => l.text)
        .join(" ");
      for (const s of spec.series as { name: string }[])
        expect(words).toContain(s.name);
    });

    it("막대 높이의 비가 값의 비와 같다 — 생성기와 다른 식으로 잰다", async () => {
      const svg = await typeset(groupedBar({ valueLabels: false, title: "" }));
      const heights = [...svg.matchAll(/<rect [^>]*height="([\d.]+)"/g)]
        .map((m) => Number(m[1]))
        .filter((h) => h > 9.5)
        .sort((a, b) => a - b);
      const values = [30, 45.5, 20, 50, 25, 40, 35, 10.5].sort((a, b) => a - b);
      expect(heights).toHaveLength(values.length);
      heights.forEach((h, i) =>
        expect(h / heights.at(-1)!).toBeCloseTo(values[i]! / values.at(-1)!, 2),
      );
    });

    it("값 표시는 원본 숫자 그대로 — 소수 자리와 단위", async () => {
      const svg = await typeset(groupedBar({ valueSuffix: "%" }));
      const texts = svgLabels(svg).map((l) => l.text);
      for (const v of ["30.0%", "45.5%", "10.5%"]) expect(texts).toContain(v);
    });

    it("못 읽은 값은 막대 없이 «?» 로 남는다 — 지어내지 않는다", async () => {
      const spec = groupedBar();
      (spec.series[0] as { values: (number | null)[] }).values[1] = null;
      const svg = await typeset(spec);
      expect(svgLabels(svg).map((l) => l.text)).toContain("?");
      expect(collisions(svg)).toEqual([]);
    });
  },
);

describe("재작도 지시가 도표를 이 사양으로 고르게 한다", () => {
  it("계약(카탈로그)에 두 kind 와 칸이 실린다", () => {
    const elem = (
      catalog as unknown as {
        elementary: Record<
          string,
          { required: string[]; optional: string[]; help: string }
        >;
      }
    ).elementary;
    expect(elem.groupedBarChart?.required).toEqual(["categories", "series"]);
    expect(elem.groupedBarChart?.optional).toEqual(
      expect.arrayContaining([
        "orient",
        "valueLabels",
        "decimals",
        "valueSuffix",
        "legend",
        "yStep",
      ]),
    );
    expect(elem.multiLineChart?.optional).toContain("yMin");
    // 칸의 뜻은 help 가 말한다 — 빈 help 는 «그런 기능이 없다»로 읽힌다(2026-09-14).
    expect(elem.groupedBarChart?.help).toMatch(/hatch/);
    expect(elem.groupedBarChart?.help).toMatch(/null/);
    expect(elem.multiLineChart?.help).toMatch(/marker/);
  });

  it("프롬프트가 도표를 elem-1 로 보내고, 숫자를 지어내지 말라고 한다", () => {
    const prompt = buildFigureSpecPrompt({} as DevAiRequest);
    expect(prompt).toContain("groupedBarChart");
    expect(prompt).toContain("multiLineChart");
    expect(prompt).toMatch(/never translate/i);
    expect(prompt).toMatch(/null/);
    expect(prompt).toMatch(/Never invent a value/i);
  });

  // 원장님 신고 2026-12-08 «세로막대그래프인데 가로막대그래프를 만들어버렷네?» — 엔진의 거절 문구가
  // «orient 를 horizontal 로 쓰십시오» 였고, 고침 고리가 그 말을 모델에 넘겼다.
  it("방향은 원본을 따른다 — 이름이 길다고 · 검증을 넘기려고 orient 를 바꾸지 않는다", () => {
    const prompt = buildFigureSpecPrompt({} as DevAiRequest);
    expect(prompt).toMatch(/original bar direction/i);
    expect(prompt).toMatch(/never switch orient/i);
    const repair = buildFigureSpecPrompt({} as DevAiRequest, {
      spec: groupedBar() as never,
      error: "Figure spec rejected: 항목 이름이 칸에 안 들어갑니다",
    });
    expect(repair).toMatch(/keep the original bar direction/i);
    const help = (
      catalog as unknown as { elementary: Record<string, { help: string }> }
    ).elementary.groupedBarChart!.help;
    expect(help).toMatch(/ORIGINAL bar direction/);
    expect(help).toMatch(/never change it/i);
  });

  it("못 읽은 값이 있으면 엔진 쪽에서도 경고를 붙인다", () => {
    const spec = groupedBar();
    (spec.series[1] as { values: (number | null)[] }).values[3] = null;
    expect(chartGapWarnings(spec as never)).toEqual([
      expect.stringContaining("Girls · 2021"),
    ]);
    expect(chartGapWarnings(groupedBar() as never)).toEqual([]);
    expect(
      chartGapWarnings({ version: "elem-1", kind: "barChart" } as never),
    ).toEqual([]);
  });
});

describe.skipIf(!hasEngine)("재작도 경로 — 모델 응답은 손으로 쓴 사양", () => {
  const run = vi.mocked(runSubscriptionCli);
  beforeEach(() => vi.clearAllMocks());
  const input: DevAiRequest = {
    action: "figure-redraw",
    provider: "claude",
    grade: "고1",
    imageDataUrl: "data:image/png;base64,YWJj",
    content: "",
  };

  it("묶음 막대 사양을 그대로 그려 돌려주고, 못 읽은 값은 경고로 알린다", async () => {
    const spec = groupedBar();
    (spec.series[0] as { values: (number | null)[] }).values[2] = null;
    run
      .mockResolvedValueOnce(
        JSON.stringify({
          spec,
          note: "",
          warnings: ["2020 Boys 값이 흐립니다"],
        }),
      )
      .mockResolvedValueOnce(JSON.stringify({ passed: true, issues: [] }));
    const result = await redrawDevAiFigure(input);
    expect(result.spec).toEqual(spec);
    expect(viewBox(result.svg!).w).toBe(PINNED_W);
    expect(result.warnings).toEqual([
      "2020 Boys 값이 흐립니다",
      expect.stringContaining("Boys · 2020"),
    ]);
  });
});
