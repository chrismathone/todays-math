// @vitest-environment node
/**
 * 🔴 RED → 🟢 — **다시 그리기: 칸 안 글자 · 찍힌 점** (원장님 2026-12-13).
 *
 * ⑴ 6번 «그림의 5개 영역 A, B, C, D, E 를 … 칠하려고 한다» — 원본은 가로 다섯 칸 띠, **칸마다 안에** A~E.
 *    다시 그린 그림은 칸은 맞는데 글자를 칸 위 바깥에 띄웠다. `fracBars` 의 `labels` 는 계약상 칸 «밖»
 *    (above 가 기본)이다. 칸 안 글자의 길은 엔진에 이미 있다 — `table` headers:null. 지시문이 그 길을 안 알렸다.
 * ⑵ 10번 «반원 위에 10개의 점이 있다» — 다시 그린 그림은 반원 테두리뿐, 점이 빠졌다. v2 점 레코드의
 *    `dot:true` 는 엔진에 있는데(2026-12-09) 계약(`v2_fields`)에 안 실렸고, 지시문은 오히려 «점은 안 보인다»고
 *    했다. 그리고 본문이 «10개»라 말하면 찍힌 점의 수가 그와 맞는지 코드가 센다.
 *
 * 유료 AI 는 부르지 않는다(모킹). 렌더는 실제 엔진(파이썬)으로 한다.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import catalog from "../../../scripts/figure/engine-catalog.json";
import { runSubscriptionCli } from "@/lib/dev-ai/cli";
import type { DevAiFigureSpec, DevAiRequest } from "@/lib/dev-ai/contracts";
import { redrawDevAiFigure } from "@/lib/dev-ai/figure-engine";
import {
  buildFigureReviewPrompt,
  buildFigureSpecPrompt,
} from "@/lib/dev-ai/figure-prompt";
import { pointCountMismatch } from "@/lib/dev-ai/figure-spec";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dev-ai/cli", () => ({ runSubscriptionCli: vi.fn() }));
vi.mock("@/lib/dev-ai/figure-comparison", () => ({
  buildFigureComparisonImage: vi.fn(
    async () => "data:image/png;base64,Y29tcGFyaXNvbg==",
  ),
}));
const run = vi.mocked(runSubscriptionCli);
beforeEach(() => vi.clearAllMocks());

const count = (text: string, piece: string) => text.split(piece).length - 1;
const prose = (prompt: string) =>
  prompt.slice(0, prompt.indexOf("ENGINE CONTRACT:"));

const SEMI_TEXT =
  "그림과 같이 반원 위에 10개의 점이 있다. 이 점들을 이어서 만들 수 있는 서로 다른 직선의 개수를 a, 서로 다른 삼각형의 개수를 b 라 할 때";
const request = (content: string): DevAiRequest => ({
  action: "figure-redraw",
  provider: "claude",
  grade: "고1",
  imageDataUrl: "data:image/png;base64,YWJj",
  content,
});

/** 반원 — 호 위 5점 + 지름 위 5점(양 끝 포함) = 10. `dots` 개만 dot:true. */
function semicircle(dots: number): DevAiFigureSpec {
  const points: Record<string, unknown> = { O: [160, 150] };
  const names: string[] = [];
  const add = (name: string, value: Record<string, unknown>) => {
    points[name] = value;
    names.push(name);
  };
  add("A", { x: 40, y: 150 });
  add("B", { x: 280, y: 150 });
  [30, 60, 90, 120, 150].forEach((angle, i) =>
    add(`P${i}`, { type: "on_circle", circle: "c", angle }),
  );
  [100, 160, 220].forEach((x, i) => add(`Q${i}`, { x, y: 150 }));
  names.slice(0, dots).forEach((name) => {
    (points[name] as Record<string, unknown>).dot = true;
  });
  return {
    version: 2,
    points,
    circles: { c: { center: "O", radius: 120, draw: false } },
    arcs: { half: { circle: "c", from: "B", to: "A", dir: "ccw" } },
    segments: { AB: ["A", "B"] },
  } as DevAiFigureSpec;
}

const strip: DevAiFigureSpec = {
  version: "elem-1",
  kind: "table",
  headers: null,
  rows: [["A", "B", "C", "D", "E"]],
  equalDataColumns: true,
  headerFill: false,
} as DevAiFigureSpec;

describe("지시문 — 칸 안 글자는 table headers:null", () => {
  const prompt = buildFigureSpecPrompt(request("5개 영역 A, B, C, D, E"));
  const RULE = "printed INSIDE each cell";

  it("규칙이 한 번 있고 table headers:null 을 가리킨다", () => {
    expect(count(prompt, RULE)).toBe(1);
    const line = prose(prompt)
      .split("\n")
      .find((l) => l.includes(RULE))!;
    expect(line).toMatch(/kind:"table"/);
    expect(line).toMatch(/headers:null/);
    // fracBars 의 labels 는 칸 밖이다 — 그 길을 막는다고 적는다.
    expect(line).toMatch(/fracBars/);
    expect(line).toMatch(/OUTSIDE/);
  });

  it("엔진 계약의 fracBars 설명도 칸 안 글자는 table 로 보낸다", () => {
    const help = (
      catalog as unknown as {
        elementary: Record<string, { help: string }>;
      }
    ).elementary.fracBars.help;
    expect(help).toMatch(/inside the cells/i);
    expect(help).toMatch(/table/);
  });

  it("대조 검수가 칸 안 글자가 칸 밖으로 나갔는지 본다", () => {
    const review = buildFigureReviewPrompt(request(""), strip, "<svg/>");
    expect(review).toMatch(/inside a cell/);
  });
});

describe("지시문·계약 — 찍힌 점은 dot:true", () => {
  const prompt = buildFigureSpecPrompt(request(SEMI_TEXT));

  it("계약의 v2 점 세 갈래가 dot 을 싣는다", () => {
    const fields = (
      catalog as unknown as { v2_fields: Record<string, string[]> }
    ).v2_fields;
    for (const kind of [
      "points:raw",
      "points:on_circle",
      "points:intersection",
    ])
      expect(fields[kind]).toContain("dot");
  });

  it("지시문이 dot:true 와 본문 개수 맞추기를 말한다", () => {
    const text = prose(prompt);
    expect(text).toMatch(/"dot":true/);
    expect(text).toMatch(/stated number of points/);
    // 예전 문장 «점은 안 보인다»가 조건 없이 남아 있으면 모델이 점을 안 찍는다.
    expect(text).not.toContain("Anchor points have no visible dot;");
  });

  it("대조 검수가 점의 수를 센다", () => {
    const review = buildFigureReviewPrompt(
      request(SEMI_TEXT),
      semicircle(10),
      "<svg/>",
    );
    expect(review).toMatch(/count the printed dots/i);
  });
});

describe("pointCountMismatch — 본문의 점 개수와 찍힌 점", () => {
  it("본문 10개인데 둘만 찍으면 사유를 낸다", () => {
    const reason = pointCountMismatch(semicircle(2), SEMI_TEXT)?.reason;
    expect(reason).toMatch(/10/);
    expect(reason).toMatch(/2/);
    expect(reason).toMatch(/"dot":true/);
  });
  it("열을 다 찍으면 null", () => {
    expect(pointCountMismatch(semicircle(10), SEMI_TEXT)).toBeNull();
  });
  it("«점 10개» 꼴도 센다", () => {
    expect(
      pointCountMismatch(semicircle(3), "원 위에 점 10개가 있다")?.reason,
    ).toMatch(/10/);
  });
  it("개수를 말하지 않거나 «꼭짓점»이면 세지 않는다", () => {
    expect(pointCountMismatch(semicircle(2), "반원 위의 점들")).toBeNull();
    expect(
      pointCountMismatch(semicircle(2), "꼭짓점 10개인 다각형"),
    ).toBeNull();
  });
  it("graph-1 은 points 목록을 센다", () => {
    const graph = {
      version: "graph-1",
      xRange: [0, 4],
      yRange: [0, 4],
      points: [{ at: [1, 1] }, { at: [2, 2] }],
    } as DevAiFigureSpec;
    expect(pointCountMismatch(graph, "4개의 점")?.reason).toMatch(/4/);
    expect(pointCountMismatch(graph, "2개의 점")).toBeNull();
  });
  it("elem-1 표는 세지 않는다", () => {
    expect(pointCountMismatch(strip, "10개의 점")).toBeNull();
  });
});

describe("흐름 — 점이 모자라면 그리기 전에 되묻는다", () => {
  it("둘만 찍은 사양은 대조 전에 되돌리고, 열 개 사양을 그린다", async () => {
    run
      .mockResolvedValueOnce(JSON.stringify({ spec: semicircle(2) }))
      .mockResolvedValueOnce(JSON.stringify({ spec: semicircle(10) }))
      .mockResolvedValueOnce(JSON.stringify({ passed: true, issues: [] }));
    const result = await redrawDevAiFigure(request(SEMI_TEXT));
    expect(run).toHaveBeenCalledTimes(3);
    expect(run.mock.calls[1][0].prompt).toMatch(/^Reconstruct ONLY/);
    expect(run.mock.calls[1][0].prompt).toMatch(
      /<engine-error-data>[^<]*10[^<]*<\/engine-error-data>/,
    );
    expect(count(result.svg!, "<circle")).toBe(10);
  });

  it("마지막 시도까지 모자라면 그린 그림을 주고 경고로 알린다", async () => {
    run
      .mockResolvedValueOnce(JSON.stringify({ spec: semicircle(2) }))
      .mockResolvedValueOnce(JSON.stringify({ spec: semicircle(2) }))
      .mockResolvedValueOnce(JSON.stringify({ spec: semicircle(2) }))
      .mockResolvedValueOnce(JSON.stringify({ passed: true, issues: [] }));
    const result = await redrawDevAiFigure(request(SEMI_TEXT));
    expect(result.svg).toBeTruthy();
    expect(result.warnings.join(" ")).toMatch(/10/);
  });
});

describe("엔진 — 칸 안 글자는 칸 가운데에 선다", () => {
  it("다섯 칸 띠의 글자가 각 칸 안, 가운데 높이에 있다", async () => {
    const { renderFigureSpec } = await import("@/lib/figure/renderFigureSpec");
    const out = await renderFigureSpec(strip, { typeset: false });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const texts = [
      ...out.svg.matchAll(
        /<text x="([\d.]+)" y="([\d.]+)"[^>]*data-mj="([A-E])"/g,
      ),
    ];
    expect(texts.map((t) => t[3])).toEqual(["A", "B", "C", "D", "E"]);
    const frame =
      /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/
        .exec(out.svg)!
        .slice(1, 5)
        .map(Number);
    const [left, top, width, height] = frame;
    const dividers = [
      ...out.svg.matchAll(/<line x1="([\d.]+)" y1="[\d.]+" x2="\1"/g),
    ].map((m) => Number(m[1]));
    const edges = [left, ...dividers, left + width];
    expect(edges).toHaveLength(6);
    texts.forEach((t, i) => {
      // 글자는 제 칸의 두 경계 한가운데, 표의 위아래 사이 가운데 높이에 선다 — 칸 «밖»(위)에 뜨지 않는다.
      expect(Number(t[1])).toBeCloseTo((edges[i] + edges[i + 1]) / 2, 1);
      expect(Number(t[2])).toBeCloseTo(top + height / 2, 1);
    });
  });
});
