import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collectHwpxLayout } from "@/lib/export/hwpxLayout";
import { renderKatexSafe } from "@/components/math/editor/katexRender";

describe("HWPX body layout", () => {
  beforeEach(() => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.matches("[data-unified-paper]"))
          return new DOMRect(0, 0, 794, 1123);
        if (this.matches("[data-template-root]"))
          return new DOMRect(0, 0, 793.7, 1122.5);
        if (this.matches("[data-question-column]"))
          return new DOMRect(50, 100, 408, 900);
        if (this.matches("[data-solving-area]"))
          return new DOMRect(478, 100, 272, 900);
        return new DOMRect(50, 100, 700, 900);
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  async function collect(body: string) {
    const source = document.createElement("div");
    source.innerHTML = `<section data-unified-paper>${body}</section>`;
    document.body.append(source);
    return (await collectHwpxLayout(source)).pages[0];
  }

  it("keeps an unequal right solving area outside the single text column", async () => {
    const page = await collect(
      '<div class="measure-body" data-solving-layout style="display:grid;grid-template-columns:408px 272px;gap:20px"><div data-question-column></div><div data-solving-area style="background:rgb(37,76,64)"></div></div>',
    );
    expect(page.body).toEqual({
      x: 50,
      y: 100,
      w: 408,
      h: 900,
      columns: 1,
      gap: 0,
    });
    expect(page.objects).toContainEqual({
      type: "rect",
      x: 478,
      y: 100,
      w: 272,
      h: 900,
      color: "#254c40",
    });
  });

  /**
   * 우리 쪽 틀(`[data-unified-paper]`)은 템플릿 뿌리를 **감싼다** — mathg-gen 은 뿌리가 곧 쪽이라 뿌리 배경을
   * `el !== page` 로 뺀다. 뿌리의 종이색(793.7×1122.5, y=0)이 도형으로 실리면 writer 가 구역 위 여백을
   * `min(모든 도형 y)` = 0 → 8px 로 잡아, 넘친 쪽이 종이 맨 위 2mm 에서 시작한다
   * (docs/planning/tracks/reports/hwpx-writer-port.md §6 — 그 도형 하나만 빼면 45.3px).
   */
  it("쪽 전체를 덮는 종이 배경은 도형으로 싣지 않는다 — 쪽 안의 칸 배경은 그대로", async () => {
    const page = await collect(
      '<div data-template-root style="background:#FCFCF8"><div class="measure-body" style="display:flex"></div><div data-solving-area style="background:rgb(37,76,64)"></div></div>',
    );
    expect(
      page.objects.filter((object) => object.type === "rect" && object.y < 1),
    ).toEqual([]);
    expect(page.objects).toContainEqual({
      type: "rect",
      x: 478,
      y: 100,
      w: 272,
      h: 900,
      color: "#254c40",
    });
  });

  it.each([
    ["display:flex", 1, 0],
    ["display:grid;grid-template-columns:337px 337px;gap:26px", 2, 26],
  ])(
    "preserves ordinary one- and two-column page geometry (%s)",
    async (style, columns, gap) => {
      const page = await collect(
        `<div class="measure-body" style="${style}"></div>`,
      );
      expect(page.body).toEqual({
        x: 50,
        y: 100,
        w: 700,
        h: 900,
        columns,
        gap,
      });
    },
  );
});

describe("HWPX 격자 칸 표시 — writer 가 격자 한 행을 한 문단으로 묶게", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  /** 칸마다 data-top/left 로 자리를 준다 — jsdom 은 배치를 안 한다. */
  function mount(html: string) {
    const root = document.createElement("section");
    root.innerHTML = html;
    document.body.append(root);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const el = this as HTMLElement;
        const top = Number(el.dataset.top ?? 0);
        const left = Number(el.dataset.left ?? 0);
        return new DOMRect(left, top, 100, 20);
      },
    );
    return root;
  }

  it("같은 위쪽 끝의 칸은 한 행, 행 안 차례는 문서 차례 — 분수로 기준선이 달라도", async () => {
    const { gridCellMarks } = await import("@/lib/export/hwpxLayout");
    const root = mount(`
      <div data-hwpx-grid>
        <div data-top="100" data-left="0"><span id="ga">(가)</span></div>
        <div data-top="100" data-left="160"><span id="na">(나)</span></div>
        <div data-top="140" data-left="0"><span id="da">(다)</span></div>
        <div data-top="140.6" data-left="160"><span id="ra">(라)</span></div>
      </div>
      <p id="outside">격자 밖</p>`);
    const mark = gridCellMarks(root);
    const at = (id: string) => mark(root.querySelector(`#${id}`)!);
    expect(at("ga")).toEqual({ gridId: 1, gridRow: 0, gridCol: 0 });
    expect(at("na")).toEqual({ gridId: 1, gridRow: 0, gridCol: 1 });
    expect(at("da")).toEqual({ gridId: 1, gridRow: 1, gridCol: 0 });
    expect(at("ra")).toEqual({ gridId: 1, gridRow: 1, gridCol: 1 });
    expect(at("outside")).toBeUndefined();
  });

  it("기준선 맞춤으로 칸의 위쪽 끝이 갈려도 한 행 — 행은 칸이 왼쪽으로 돌아올 때 바뀐다", async () => {
    // 트랙 51: 글 칸이 기준선 맞춤이라, 분수 칸 옆의 글 칸은 위쪽 끝이 몇 px 내려온다.
    const { gridCellMarks } = await import("@/lib/export/hwpxLayout");
    const root = mount(`
      <div data-hwpx-grid>
        <div data-top="100" data-left="0"><span id="ga">(가)</span></div>
        <div data-top="106.5" data-left="110"><span id="na">(나)</span></div>
        <div data-top="100" data-left="220"><span id="da">(다)</span></div>
        <div data-top="140" data-left="0"><span id="ra">(라)</span></div>
        <div data-top="146" data-left="110"><span id="ma">(마)</span></div>
      </div>
      <div data-hwpx-grid>
        <div data-top="200" data-left="0"><span id="one">ㄱ</span></div>
        <div data-top="230" data-left="0"><span id="two">ㄴ</span></div>
      </div>`);
    const mark = gridCellMarks(root);
    const at = (id: string) => mark(root.querySelector(`#${id}`)!);
    expect(["ga", "na", "da", "ra", "ma"].map(at)).toEqual([
      { gridId: 1, gridRow: 0, gridCol: 0 },
      { gridId: 1, gridRow: 0, gridCol: 1 },
      { gridId: 1, gridRow: 0, gridCol: 2 },
      { gridId: 1, gridRow: 1, gridCol: 0 },
      { gridId: 1, gridRow: 1, gridCol: 1 },
    ]);
    // 1열로 그린 격자는 칸마다 한 행.
    expect(["one", "two"].map(at)).toEqual([
      { gridId: 2, gridRow: 0, gridCol: 0 },
      { gridId: 2, gridRow: 1, gridCol: 0 },
    ]);
  });

  it("표시 없는 격자(쪽 본문 2단 등)는 칸으로 보지 않는다", async () => {
    const { gridCellMarks } = await import("@/lib/export/hwpxLayout");
    const root = mount(`
      <div class="measure-body" style="display:grid">
        <div data-top="0"><span id="a">1.</span></div>
        <div data-top="0" data-left="400"><span id="b">2.</span></div>
      </div>`);
    expect(gridCellMarks(root)(root.querySelector("#a")!)).toBeUndefined();
  });

  it("격자마다 번호가 따로다 — 둘째 격자는 gridId 2", async () => {
    const { gridCellMarks } = await import("@/lib/export/hwpxLayout");
    const root = mount(`
      <div data-hwpx-grid><div data-top="0"><i id="a">ㄱ</i></div></div>
      <div data-hwpx-grid><div data-top="50"><i id="b">①</i></div></div>`);
    const mark = gridCellMarks(root);
    expect(mark(root.querySelector("#a")!)?.gridId).toBe(1);
    expect(mark(root.querySelector("#b")!)?.gridId).toBe(2);
  });
});

describe("HWPX 친 띄어쓰기 — 고정 공백 자리에서 글 조각을 끊는다", () => {
  const original = Object.getOwnPropertyDescriptor(
    Range.prototype,
    "getBoundingClientRect",
  );
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
    if (original)
      Object.defineProperty(Range.prototype, "getBoundingClientRect", original);
    else Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  });

  /**
   * 편집기는 친 여러 칸을 «고정 공백(U+00A0) × (n−1) + 보통 공백»으로 싣는다(트랙 42). 수집기가 글 조각을
   * `\s+` → 한 칸으로 접으면(JS `\s` 는 U+00A0 포함) 지면의 네 칸이 한글에서 한 칸이 됐다.
   * 고정 공백에서 조각을 끊으면 writer 가 그 간격을 미리보기 x 의 탭 멈춤으로 옮긴다.
   */
  it("«갑    을»(친 네 칸)은 «갑»·«을» 두 조각 — 사이는 미리보기 간격 그대로", async () => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.matches("[data-unified-paper]"))
          return new DOMRect(0, 0, 794, 1123);
        return new DOMRect(0, 0, 700, 20);
      },
    );
    // 글자마다 8px — 조각의 자리를 셀 수 있게 한다(jsdom 은 배치를 안 한다).
    Object.defineProperty(Range.prototype, "getBoundingClientRect", {
      configurable: true,
      value: function (this: Range) {
        return new DOMRect(
          this.startOffset * 8,
          0,
          (this.endOffset - this.startOffset) * 8,
          16,
        );
      },
    });
    const source = document.createElement("div");
    source.innerHTML = `<section data-unified-paper><p>갑\u00A0\u00A0\u00A0 을</p></section>`;
    document.body.append(source);
    const page = (await collectHwpxLayout(source)).pages[0]!;
    const texts = page.objects.filter((object) => object.type === "text");
    expect(texts.map((object) => [object.text, object.x])).toEqual([
      ["갑", 0],
      ["을", 40],
    ]);
  });

  it("보통 공백 한 칸은 예전 그대로 한 조각", async () => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.matches("[data-unified-paper]"))
          return new DOMRect(0, 0, 794, 1123);
        return new DOMRect(0, 0, 700, 20);
      },
    );
    Object.defineProperty(Range.prototype, "getBoundingClientRect", {
      configurable: true,
      value: function (this: Range) {
        return new DOMRect(
          this.startOffset * 8,
          0,
          (this.endOffset - this.startOffset) * 8,
          16,
        );
      },
    });
    const source = document.createElement("div");
    source.innerHTML = `<section data-unified-paper><p>갑 을</p></section>`;
    document.body.append(source);
    const page = (await collectHwpxLayout(source)).pages[0]!;
    expect(
      page.objects
        .filter((object) => object.type === "text")
        .map((object) => object.text),
    ).toEqual(["갑 을"]);
  });
});

describe("HWPX 줄바꿈된 인라인 수식 — 자리는 첫 줄 조각", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  /**
   * 좁은 칸(3열 〈보기〉)에서 KaTeX 는 «y =» 뒤에서 접힌다. 외곽 상자(getBoundingClientRect)의 x 는
   * **둘째 줄의 왼쪽 끝**이라 writer 가 수식을 «(가)» 보다 앞에 세웠다(하네스 box9cols3 실측).
   * 기준선은 이미 첫 줄(첫 strut)에서 잰다 — 자리도 첫 줄 조각으로 맞춘다.
   */
  it("둘로 접힌 수식은 첫 조각의 x·y·폭 — 앞말 «(가)» 뒤에 선다", async () => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.matches("[data-unified-paper]"))
          return new DOMRect(0, 0, 794, 1123);
        if (this.matches(".katex")) return new DOMRect(17, 105, 59, 40);
        if (this.matches(".katex-strut")) return new DOMRect(44, 105, 0, 16);
        return new DOMRect(0, 0, 700, 20);
      },
    );
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(
      function (this: HTMLElement) {
        const rects = this.matches(".katex-html")
          ? [new DOMRect(44, 105, 30, 20), new DOMRect(17, 125, 29, 20)]
          : [new DOMRect(0, 0, 700, 20)];
        return Object.assign(rects, {
          item: (i: number) => rects[i] ?? null,
        }) as unknown as DOMRectList;
      },
    );
    const source = document.createElement("div");
    source.innerHTML = `<section data-unified-paper><p>${renderKatexSafe("y=3x^2", false)}</p></section>`;
    document.body.append(source);
    const page = (await collectHwpxLayout(source)).pages[0]!;
    const equation = page.objects.find((object) => object.type === "equation");
    // The actual KaTeX strut supplies the first line's baseline; the enclosing
    // formula bottom (125) would silently move the exported equation down.
    expect(equation).toMatchObject({ x: 44, y: 105, w: 30, h: 20 });
    expect(equation?.baseline).toBeCloseTo(120.8056, 4);
  });
});

/**
 * «이어 싣기»로 단 · 쪽을 넘은 문항은 조각마다 **통째로** 그려 창(`[data-flow-piece]` 바로 아래)으로 덮는다. 화면 · PDF 는 창이 가려 주지만
 * 수집기는 자리만 보므로, 창 밖의 글까지 실으면 같은 글이 조각 수만큼 되풀이되고 쪽 밖으로 나간다(2026-12-26).
 */
describe("HWPX 이어 싣기 — 창 밖의 글 · 줄 · 그림은 싣지 않는다", () => {
  const rectOf = (el: Element | null) => {
    const {
      top = "0",
      left = "0",
      w = "100",
      h = "20",
    } = (el as HTMLElement | null)?.dataset ?? {};
    return new DOMRect(Number(left), Number(top), Number(w), Number(h));
  };

  beforeEach(() => {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        return rectOf(this);
      },
    );
    Object.defineProperty(Range.prototype, "getBoundingClientRect", {
      configurable: true,
      value(this: Range) {
        return rectOf(this.startContainer.parentElement);
      },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  /** 다섯 줄 문항(높이 100)을 앞 조각 [0, 40) · 뒷 조각 [40, 100) 으로 나눈 한 쪽 — 상자 테두리가 문항을 두른다. */
  const piece = (left: number, from: number, to: number) => {
    const at = (y: number) => 100 - from + y;
    return `<div data-flow-piece data-top="100" data-left="${left}" data-h="${to - from}">
      <div data-top="100" data-left="${left}" data-h="${to - from}">
        <section data-top="${at(0)}" data-left="${left}" data-h="100" style="border:1px solid rgb(10,20,30);background:rgb(200,210,220)">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) =>
                `<p data-top="${at((n - 1) * 20)}" data-left="${left}">줄${n}</p>`,
            )
            .join("")}
        </section>
      </div>
    </div>`;
  };

  async function collect(body: string) {
    const source = document.createElement("div");
    source.innerHTML = `<section data-unified-paper data-w="794" data-h="1123">${body}</section>`;
    document.body.append(source);
    return (await collectHwpxLayout(source)).pages[0]!.objects;
  }

  it("같은 줄이 두 조각에 되풀이되지 않는다", async () => {
    const objects = await collect(piece(0, 0, 40) + piece(400, 40, 100));
    expect(
      objects
        .filter(({ type }) => type === "text")
        .map(({ text, x, y }) => [text, x, y]),
    ).toEqual([
      ["줄1", 0, 100],
      ["줄2", 0, 120],
      ["줄3", 400, 100],
      ["줄4", 400, 120],
      ["줄5", 400, 140],
    ]);
  });

  it("상자의 바탕과 옆줄은 창까지만, 위아래 줄은 그 조각에 보이는 것만 싣는다", async () => {
    const objects = await collect(piece(0, 0, 40) + piece(400, 40, 100));
    const rects = objects.filter(({ type }) => type === "rect");
    for (const { y, h } of rects) {
      expect(y).toBeGreaterThanOrEqual(100);
      expect(y + h).toBeLessThanOrEqual(160);
    }
    const lines = (left: number) =>
      rects
        .filter(({ x, color, w }) => x === left && color === "#0a141e" && w > 1)
        .map(({ y, h }) => [y, h]);
    // 앞 조각에는 윗줄만, 뒷 조각에는 아랫줄만 보인다.
    expect(lines(0)).toEqual([[100, 1]]);
    expect(lines(400)).toEqual([[159, 1]]);
    expect(
      rects
        .filter(({ color }) => color === "#c8d2dc")
        .map(({ x, y, h }) => [x, y, h]),
    ).toEqual([
      [0, 100, 40],
      [400, 100, 60],
    ]);
  });

  it("창 밖의 수식도 싣지 않는다", async () => {
    const math = (top: number, tex: string) =>
      `<span class="katex" data-export-tex="${tex}" data-top="${top}" data-w="30"></span>`;
    const objects = await collect(
      `<div data-flow-piece data-top="100" data-h="40"><div data-top="100" data-h="40"><div data-top="60" data-h="120">${math(60, "a")}${math(110, "b")}${math(150, "c")}</div></div></div>`,
    );
    expect(
      objects
        .filter(({ type }) => type === "equation")
        .map(({ latex }) => latex),
    ).toEqual(["b"]);
  });

  it("조각이 아닌 문항은 그대로 싣는다", async () => {
    const objects = await collect(
      '<p data-top="1500" data-left="0">조각 아닌 글</p>',
    );
    expect(objects.filter(({ type }) => type === "text")).toHaveLength(1);
  });
});
