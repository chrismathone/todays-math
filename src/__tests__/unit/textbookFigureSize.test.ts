// @vitest-environment node
/**
 * 🔴 RED → 🟢 교재 지면의 엔진 그림 — **라벨 글자 크기로 폭을 정한다** · 객관식은 그림을 오른쪽에 · «[그림]» 글자 숨김
 * (원장님 2026-12-17, 칸 배치 시안 042쪽).
 *
 * 1. 엔진 SVG(스냅숏 `sourceWidthMm` 이 null)는 지금까지 폭 없는 `<img>` 라 **칸 폭(86mm)으로 늘었다**.
 *    이제 렌더 자원의 `figureWidthMm`(그림 바이트를 아는 쪽이 준다)로 폭을 박는다. 스캔 그림의 원본 mm 는 그대로.
 * 2. 객관식 + 발문 그림 하나 → 글과 그림을 한 줄에(그림 오른쪽 · 글 폭이 문턱보다 좁아지면 CSS 가 아래로 접는다).
 *    주관식 · 보기 그림 · 자리 그림 `[그림:n]` 은 오늘 그대로.
 * 3. 발문의 «[그림]» 은 그림이 있을 때만 가린다 — 학습지(`hideFigureMarker`)와 같은 규칙 · 보기 줄은 안 건드린다.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { sha256 } from "@/lib/textbook/hash.server";
import { renderBlockHtml } from "@/lib/textbook/render/html";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import type { RenderResources } from "@/lib/textbook/render/blocks/shared";
import {
  textbookFigureWidthTable,
  textbookSvgFigureWidthMm,
} from "@/lib/textbook/render/figureWidth";
import { textbookFixture } from "../helpers/textbookFixture";

/** 4번(J20506-A10-031) 꼴 — viewBox 235.531 · MathJax 라벨 16.8 */
const ENGINE_SVG = `<svg viewBox="0 0 235.531 140.638" xmlns="http://www.w3.org/2000/svg"><rect width="235.531" height="140.638" fill="#ffffff" />${[
  "A",
  "B",
  "C",
  "D",
]
  .map(
    (l, i) =>
      `<g data-label="${l}" data-fs="16.800" transform="translate(${20 + i * 50} 24) scale(0.016800)"><g transform="scale(1,-1)"><path data-c="41" d="M0 0H600V683H0Z"></path></g></g>`,
  )
  .join("")}</svg>`;

function block(
  content: string,
  questionType: string,
  figures: {
    assetId: string;
    choiceIndex: number | null;
    sourceWidthMm: number | null;
  }[],
) {
  const exchange = textbookFixture(1, 1);
  const snapshot = exchange.snapshots[0]!;
  const bytes = new TextEncoder().encode(ENGINE_SVG);
  exchange.assets = figures.map((f) => ({
    assetId: f.assetId,
    sha256: sha256(bytes),
    mimeType: f.assetId.startsWith("scan")
      ? ("image/png" as const)
      : ("image/svg+xml" as const),
    packagePath: `assets/${f.assetId}`,
    widthPx: f.assetId.startsWith("scan") ? 494 : null,
    heightPx: f.assetId.startsWith("scan") ? 248 : null,
  }));
  snapshot.payload.content = content;
  snapshot.payload.questionType = questionType;
  snapshot.payload.figures = figures.map((f) => ({
    ...f,
    sha256: sha256(bytes),
    altText: null,
  }));
  const model = createTextbookRenderModel(exchange, "student");
  return model.sections[0]!.blocks.find((b) => b.kind === "problem")!;
}

const widths = textbookFigureWidthTable([["engine", ENGINE_SVG]]);
const resources: RenderResources = {
  assetUrl: (id) => `/assets/${id}`,
  qrDataUrl: () => "/qr.svg",
  figureWidthMm: (id) => widths.get(id) ?? null,
};
const engine = { assetId: "engine", choiceIndex: 0, sourceWidthMm: null };
const scan = { assetId: "scan-1", choiceIndex: 0, sourceWidthMm: 41.91 };
const OBJECTIVE =
  "사각형 $ABCD$에서 $x$의 값은?\n① $6$\n② $7$\n③ $8$\n④ $9$\n⑤ $10$";
const SHORT = "사각형 $ABCD$의 둘레의 길이를 구하시오.";

describe("[교재 그림 크기] 엔진 SVG 는 라벨 기준 폭을 박는다", () => {
  it("SVG 글에서 폭을 셈한다 — 4번 꼴은 50.50mm(칸 폭 86mm 가 아니라)", () => {
    expect(textbookSvgFigureWidthMm(ENGINE_SVG)).toBe(50.5);
    expect(widths.get("engine")).toBe(50.5);
  });

  it("제 크기를 가진 SVG(루트 width — 파일 경로 그림)는 그 크기를 따른다 — null", () => {
    expect(
      textbookSvgFigureWidthMm(
        '<svg width="70.000mm" viewBox="0 0 238.7 100" xmlns="http://www.w3.org/2000/svg"></svg>',
      ),
    ).toBeNull();
  });

  it("엔진 그림의 <img> 에 width:50.5mm 가 붙는다", () => {
    const html = renderBlockHtml(block(SHORT, "단답형", [engine]), resources);
    expect(html).toContain(
      'src="/assets/engine" alt="문제 그림" style="width:50.5mm;max-width:100%"',
    );
  });

  it("스캔 그림은 원본 mm 그대로다 — 자원의 표를 안 본다", () => {
    const html = renderBlockHtml(block(SHORT, "단답형", [scan]), {
      ...resources,
      figureWidthMm: () => 99,
    });
    expect(html).toContain('style="width:41.91mm;max-width:100%"');
    expect(html).not.toContain("99mm");
  });

  it("폭 표를 안 준 자원은 오늘 그대로(폭 없음) — 바이트를 아는 쪽만 박는다", () => {
    const bare: RenderResources = { ...resources, figureWidthMm: undefined };
    const html = renderBlockHtml(block(SHORT, "단답형", [engine]), bare);
    expect(html).toContain('src="/assets/engine" alt="문제 그림">');
  });

  it("같은 문항은 몇 번을 그려도 같은 크기다", () => {
    const a = renderBlockHtml(block(SHORT, "단답형", [engine]), resources);
    const b = renderBlockHtml(block(SHORT, "단답형", [engine]), {
      ...resources,
      figureWidthMm: (id) =>
        textbookFigureWidthTable([[id, ENGINE_SVG]]).get(id) ?? null,
    });
    expect(a).toBe(b);
  });
});

// 좁은 그림(32.16mm) — 같은 라벨 크기에 viewBox 만 작다
const NARROW_SVG = ENGINE_SVG.replace(
  'viewBox="0 0 235.531 140.638"',
  'viewBox="0 0 150 100"',
).replace('width="235.531" height="140.638"', 'width="150" height="100"');
const narrowWidths = textbookFigureWidthTable([
  ["engine", ENGINE_SVG],
  ["narrow", NARROW_SVG],
]);
// 칸 판(.slot.v1)은 QR 이 열을 차지하지 않아 글 폭 81mm 를 준다
const placeResources: RenderResources = {
  ...resources,
  figureWidthMm: (id) => narrowWidths.get(id) ?? null,
  figureTextWidthMm: 81,
};
// 옛 쪽 흐름 판 — 판이 글 폭을 안 준다(단 폭 · 문항 QR 로 판정)
const oldPlaceResources: RenderResources = {
  ...placeResources,
  figureTextWidthMm: undefined,
};
const narrow = { assetId: "narrow", choiceIndex: 0, sourceWidthMm: null };
const LONG_CHOICES =
  "다음 중 옳은 것은?\n① 평행사변형의 두 대각선은 서로 다른 것을 이등분한다\n② 두 쌍의 대변의 길이가 각각 같은 사각형이다\n③ 두 쌍의 대각의 크기가 각각 같다\n④ 한 쌍의 대변이 평행하다\n⑤ 이웃하는 두 각의 크기의 합은 180도이다";

describe("[교재 그림 자리] 객관식은 ① 보기 오른쪽 → ③ 아래 · 계산으로 정한다(② 오른쪽 40mm 열은 걷었다)", () => {
  it("① 짧은 보기 + 50.5mm 그림 → 발문은 칸 전체 폭, 그림은 보기 목록 오른쪽", () => {
    const html = renderBlockHtml(
      block(OBJECTIVE, "객관식", [engine]),
      placeResources,
    );
    expect(html).toContain('data-figure-place="choices-right"');
    const prompt = html.indexOf('<div class="tb-prose">');
    const row = html.indexOf("data-figure-choices");
    expect(prompt).toBeGreaterThan(-1);
    expect(prompt).toBeLessThan(row);
    // 발문 칸에는 보기가 없고, 보기는 줄 안에서 그림보다 앞(왼쪽)
    expect(html.slice(prompt, row)).not.toContain("①");
    expect(html.indexOf("①", row)).toBeLessThan(
      html.indexOf('class="tb-problem-figure"', row),
    );
    expect(html).toContain(
      'src="/assets/engine" alt="문제 그림" style="width:50.5mm;max-width:100%"',
    );
  });

  it("③ 보기가 길면 그림 폭과 상관없이 아래 — 오늘의 바이트 그대로(자리 표시 없음) · 발문 폭을 안 바꾼다", () => {
    for (const fig of [engine, narrow]) {
      const html = renderBlockHtml(
        block(LONG_CHOICES, "객관식", [fig]),
        placeResources,
      );
      expect(html).not.toContain("data-figure-place");
      expect(html).not.toContain("40mm");
      expect(html).toContain(
        '<div class="tb-problem-question"><div class="tb-prose">',
      );
    }
  });

  it("검수 탐침 — 운영 판 반 단 86mm · 문항 QR · 좁은 그림(32.16mm) · 긴 보기 → 아래(글 칸이 16mm 로 짓눌리지 않는다)", () => {
    const b = block(LONG_CHOICES, "객관식", [narrow]);
    expect(b.qr).not.toBeNull();
    const old = oldPlaceResources;
    const html = renderBlockHtml(b, old, 86);
    expect(html).not.toContain("data-figure-place");
    expect(html).not.toContain("40mm");
    expect(html).toContain("width:32.16mm");
  });

  it("① 판정은 그 판의 실제 글 폭 — 반 단 86 은 QR 이 있으면 59 · 전체 폭 179 는 152 · 정답 옆 배치는 학생 단 폭", () => {
    // 가장 긴 보기(«⑤ $10$» 어림 11.35) + 3 + 그림 50.5 = 64.85
    const old = oldPlaceResources;
    const b = block(OBJECTIVE, "객관식", [engine]);
    const noQr = { ...b, qr: null };
    const place = (x: typeof b, width: number) =>
      /data-figure-place="([^"]+)"/.exec(renderBlockHtml(x, old, width))?.[1] ??
      "below";
    expect(place(b, 86)).toBe("below"); // 59 < 62.6
    expect(place(noQr, 86)).toBe("choices-right");
    expect(place(b, 179)).toBe("choices-right");
    // 정답 옆 배치(블록은 전체 폭 179 · 문항은 학생 단 (179 − 7) ÷ 2 = 86)
    const beside = {
      ...b,
      answer: "정답",
      answerPlacement: "beside",
    } as typeof b;
    expect(place(beside, 179)).toBe("below");
    expect(place({ ...beside, qr: null }, 179)).toBe("choices-right");
  });

  it("어느 자리에서도 그림 폭을 줄이지 않는다 — 폭은 라벨 기준 그대로", () => {
    for (const [content, fig, width] of [
      [OBJECTIVE, engine, "50.5"],
      [LONG_CHOICES, narrow, "32.16"],
      [LONG_CHOICES, engine, "50.5"],
    ] as const) {
      const html = renderBlockHtml(
        block(content, "객관식", [fig]),
        placeResources,
      );
      expect(html).toContain(`style="width:${width}mm;max-width:100%"`);
    }
  });

  it("CSS 줄 넘김에 맡기지 않는다 — flex-wrap 없음 · 같은 문항은 늘 같은 자리", () => {
    for (const [content, fig] of [
      [OBJECTIVE, engine],
      [LONG_CHOICES, narrow],
    ] as const) {
      const a = renderBlockHtml(
        block(content, "객관식", [fig]),
        placeResources,
      );
      expect(a).not.toContain("flex-wrap");
      expect(
        renderBlockHtml(block(content, "객관식", [fig]), placeResources),
      ).toBe(a);
    }
  });

  it("옛 판(글 폭을 안 줌 · 문항 QR 열 있음)은 54mm 로 판단 — 같은 문항이 ① 이 아니라 아래", () => {
    const b = block(OBJECTIVE, "객관식", [engine]);
    expect(b.qr).not.toBeNull();
    const old = oldPlaceResources;
    // 단 폭을 안 주면 칸 글 폭 81 − QR 27 = 54 · 11.35 + 3 + 50.5 = 64.85 > 54 → 아래
    expect(renderBlockHtml(b, old)).not.toContain("data-figure-place");
    expect(renderBlockHtml(b, placeResources)).toContain(
      'data-figure-place="choices-right"',
    );
  });

  it("대표예제 · 강의 뒤 문항은 틀을 뺀 폭으로 판정 — 좁은 보기 칸이면 아래(재검수 12-17 · «⑤ 10» 이 두 줄로 깨지던 자리)", () => {
    // 보기 11.35 + 3 + 그림 42 = 56.35 — 일반 문항 판정 59 에는 들고, 대표예제 51 · 강의 뒤 45 에는 안 든다
    const fig42: RenderResources = {
      ...oldPlaceResources,
      figureWidthMm: () => 42,
    };
    const b = block(OBJECTIVE, "객관식", [engine]);
    const place = (x: typeof b, width = 86) =>
      /data-figure-place="([^"]+)"/.exec(
        renderBlockHtml(x, fig42, width),
      )?.[1] ?? "below";
    expect(place(b)).toBe("choices-right");
    expect(place({ ...b, learningStage: "worked-example" } as typeof b)).toBe(
      "below",
    );
    expect(place({ ...b, afterLecture: true } as typeof b)).toBe("below");
    // QR 이 없으면 대표예제 78 · 강의 뒤 72 — 다시 든다
    expect(
      place({ ...b, qr: null, learningStage: "worked-example" } as typeof b),
    ).toBe("choices-right");
    expect(place({ ...b, qr: null, afterLecture: true } as typeof b)).toBe(
      "choices-right",
    );
  });

  it("넓은 대표예제(두 단 · 발문이 1fr 1.15fr 의 왼쪽 칸)는 늘 아래", () => {
    const b = block(OBJECTIVE, "객관식", [engine]);
    const wideWorked = {
      ...b,
      learningStage: "worked-example",
      layout: { ...b.layout, columnSpan: 2 },
    } as typeof b;
    expect(renderBlockHtml(wideWorked, oldPlaceResources, 179)).not.toContain(
      "data-figure-place",
    );
    // 넓은 일반 문항은 그대로 판정한다
    expect(
      renderBlockHtml(
        { ...b, layout: { ...b.layout, columnSpan: 2 } } as typeof b,
        oldPlaceResources,
        179,
      ),
    ).toContain('data-figure-place="choices-right"');
  });

  it("주관식(단답형)은 오늘 그대로 — 그림이 글 아래", () => {
    const html = renderBlockHtml(
      block(SHORT, "단답형", [narrow]),
      placeResources,
    );
    expect(html).not.toContain("data-figure-place");
    expect(html).toContain(
      '<div class="tb-problem-question"><div class="tb-prose">',
    );
  });

  it("보기 그림이 있는 객관식 · 발문 그림 둘 · 폭 표 없는 자원은 오늘 그대로", () => {
    const choiceFigs = renderBlockHtml(
      block("곡선으로 알맞은 것은?\n① [그림]\n② [그림]", "객관식", [
        { assetId: "scan-a", choiceIndex: 1, sourceWidthMm: 20 },
        { assetId: "scan-b", choiceIndex: 2, sourceWidthMm: 20 },
      ]),
      placeResources,
    );
    expect(choiceFigs).not.toContain("data-figure-place");
    expect(
      renderBlockHtml(
        block(OBJECTIVE, "객관식", [engine, scan]),
        placeResources,
      ),
    ).not.toContain("data-figure-place");
    const bare: RenderResources = {
      ...placeResources,
      figureWidthMm: undefined,
    };
    expect(
      renderBlockHtml(block(OBJECTIVE, "객관식", [engine]), bare),
    ).not.toContain("data-figure-place");
  });
});

describe("[교재 «[그림]»] 발문의 자국은 그림이 있을 때만 가린다 — 학습지와 같은 규칙", () => {
  const MARKED = "다음 그림과 같을 때 $a+b$의 값은?\n[그림]\n① $-12$\n② $-11$";

  it("홀로 선 «[그림]» 줄이 지면에 안 찍힌다", () => {
    const html = renderBlockHtml(block(MARKED, "객관식", [engine]), resources);
    expect(html).not.toContain("[그림]");
    expect(html).toContain("① ");
  });

  it("줄 가운데 «[그림] 오른쪽 평행사변형» 도 글자만 빠진다", () => {
    const html = renderBlockHtml(
      block(
        "[그림] 오른쪽 평행사변형 $ABCD$에서 $x$의 값은?\n① $6$",
        "객관식",
        [scan],
      ),
      resources,
    );
    expect(html).not.toContain("[그림]");
    expect(html).toContain("오른쪽 평행사변형");
  });

  it("그림이 없으면 남긴다 — 못 푸는 문항의 유일한 신호", () => {
    const html = renderBlockHtml(block(MARKED, "객관식", []), resources);
    expect(html).toContain("[그림]");
  });

  it("보기 줄의 «[그림]» 은 남긴다 — 어느 그림이 ①인지 모른다는 표시", () => {
    const html = renderBlockHtml(
      block("알맞은 것은?\n① [그림]\n② [그림]", "객관식", [engine]),
      resources,
    );
    expect(html.match(/\[그림\]/g)?.length).toBe(2);
  });
});

describe("[교재 그림 크기] 폭 표를 주는 쪽이 빠지지 않는다 — 한쪽만 배선하면 미리보기와 PDF 가 갈린다", () => {
  it("브라우저 미리보기 보강은 엔진 SVG(폭 없음)만 받아 와 서버와 같은 함수로 셈한다", async () => {
    const { withBrowserFigureWidths } =
      await import("@/components/textbook/browserFigureWidths");
    const exchange = textbookFixture(1, 1);
    const bytes = new TextEncoder().encode(ENGINE_SVG);
    exchange.assets = [
      {
        assetId: "engine",
        sha256: sha256(bytes),
        mimeType: "image/svg+xml",
        packagePath: "assets/engine.svg",
        widthPx: null,
        heightPx: null,
      },
      {
        assetId: "scan-1",
        sha256: sha256(bytes),
        mimeType: "image/png",
        packagePath: "assets/scan.png",
        widthPx: 494,
        heightPx: 248,
      },
    ];
    exchange.snapshots[0]!.payload.figures = [
      { ...engine, sha256: sha256(bytes), altText: null },
      { ...scan, sha256: sha256(bytes), altText: null },
    ];
    const model = createTextbookRenderModel(exchange, "student");
    const asked: string[] = [];
    const prepared = await withBrowserFigureWidths(
      model,
      { assetUrl: (id) => `/api/assets/${id}`, qrDataUrl: () => "/qr" },
      async (url) => {
        asked.push(url);
        return ENGINE_SVG;
      },
    );
    expect(asked).toEqual(["/api/assets/engine"]);
    expect(prepared.figureWidthMm?.("engine")).toBe(50.5);
    expect(prepared.figureWidthMm?.("scan-1")).toBeNull();
  });

  it("서버 조판의 렌더 자원 선언마다 폭 함수가 있고, 두 미리보기는 같은 준비 함수를 부른다", async () => {
    const { readFileSync } = await import("node:fs");
    const server = readFileSync("src/lib/textbook/render/server.ts", "utf8");
    const declarations = [
      ...server.matchAll(
        /const (\w+): RenderResources = \{([\s\S]*?)\n  {0,4}\};/g,
      ),
    ];
    expect(declarations.length).toBe(4);
    for (const [, name, body] of declarations)
      expect(
        body.includes("figureWidthMm:") || /\.\.\.resolver,/.test(body),
        `${name} 에 figureWidthMm 이 없다`,
      ).toBe(true);
    const quick = readFileSync(
      "src/lib/textbook/quickCreatePreviewHtml.ts",
      "utf8",
    );
    expect(quick).toContain("figureWidthMm:");
    for (const file of [
      "src/components/textbook/measuredPreview.tsx",
      "src/components/textbook/bookPreview.tsx",
    ]) {
      const text = readFileSync(file, "utf8");
      expect(text).toContain("prepareBrowserTextbookResources(");
      expect(text).not.toContain("withBrowserQrImages(");
    }
  });
});
