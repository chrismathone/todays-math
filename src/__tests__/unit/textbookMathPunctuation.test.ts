// @vitest-environment node
/**
 * 🔴 RED → 🟢 교재 문항 · 해설의 **수식 뒤 부호를 수식에 붙인다**(조판기 v6 · 리드 2026-12-17 — 쉼표 고침과 같은 배포).
 *
 * 좁은 칸에서 «$BD = 8\text{cm}$, …» 의 쉼표가 줄 머리로 떨어졌다. KaTeX 의 조각(`.katex-base`)은 원자 인라인이라
 * Chrome 이 그 뒤에서 줄을 끊는다. 칸 판 작업본(slot-wire)은 수식 전체와 부호를 `nowrap` 상자로 묶었는데, 그러면
 * **수식 안 줄바꿈 자리**(`+` · `=` 뒤)도 같이 막혀 칸보다 넓은 수식이 칸 밖으로 나간다(Chromium · 제품 글꼴 실측 —
 * 긴 계산식 한 줄이 22 ~ 86mm 거의 모든 폭에서 넘침 · 통합 시험의 대조군). 학습지(`rehypeMathNowrap.ts` `pinLastPiece`, D-164 ⑴)와 같은 방식으로 묶는다:
 * 조각이 여럿이면 **마지막 조각 하나만** nowrap 상자에 넣고, 하나뿐이면 `.katex` 에 nowrap 을 단다(구조를 안 바꾼다).
 * 실제 줄 머리 · 칸 넘침은 `textbookMathPunctuation.integration.test.ts`(Chromium · 제품 글꼴)가 잰다.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  blockWidthMm,
  paginateTextbookSections,
} from "@/lib/textbook/layout/paginate";
import { renderBlockHtml } from "@/lib/textbook/render/html";
import {
  bindMathPunctuation,
  renderTextbookMarkdown,
} from "@/lib/textbook/render/markdown";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { createSolutionsBook } from "@/lib/textbook/render/solutions";
import type { RenderResources } from "@/lib/textbook/render/blocks/shared";
import { TEXTBOOK_RENDERER_VERSION } from "@/lib/textbook/render/versions";
import { textbookFixture } from "../helpers/textbookFixture";

const NOWRAP = "white-space:nowrap";
/** 묶은 HTML 에서 묶으려고 더한 것만 걷는다 — 나머지 바이트는 묶기 전과 같아야 한다 */
function unbind(html: string): string {
  const open = '<span style="white-space:nowrap"><span class="katex-base">';
  let out = html.replace(
    /<span class="katex" style="white-space:nowrap">/g,
    '<span class="katex">',
  );
  for (let at = out.indexOf(open); at >= 0; at = out.indexOf(open)) {
    const base = at + '<span style="white-space:nowrap">'.length;
    let depth = 0;
    const tags = /<span\b[^>]*>|<\/span>/g;
    tags.lastIndex = base;
    let end = -1;
    for (let t = tags.exec(out); t; t = tags.exec(out)) {
      depth += t[0] === "</span>" ? -1 : 1;
      if (depth === 0) {
        end = t.index + t[0].length;
        break;
      }
    }
    if (!out.startsWith("</span>", end))
      throw new Error("감싼 조각의 닫는 꼬리표가 없다");
    out =
      out.slice(0, at) +
      out.slice(base, end) +
      out.slice(end + "</span>".length);
  }
  return out;
}
const spanBalance = (html: string) =>
  (html.match(/<span\b/g) ?? []).length -
  (html.match(/<\/span>/g) ?? []).length;
const pieces = (html: string) =>
  (html.match(/<span class="katex-base">/g) ?? []).length;

describe("[수식 뒤 부호] bindMathPunctuation", () => {
  it("수식 뒤에 부호가 없으면 바이트가 같다 — 수식이 없는 글도", () => {
    const html = renderTextbookMarkdown(
      "길이 $a$ 와 $b + c$ 의 합 $x = 1$ 이다",
    );
    expect(bindMathPunctuation(html)).toBe(html);
    const plain = "<p>그냥 <span>글</span>, 끝.</p>";
    expect(bindMathPunctuation(plain)).toBe(plain);
  });

  it("조각 하나뿐인 수식 + 부호 — `.katex` 에 nowrap 을 단다(조각 구조는 그대로)", () => {
    const html = renderTextbookMarkdown("점 $A$, $B$ 와 $C$. 끝");
    const bound = bindMathPunctuation(html);
    expect(
      bound.match(/<span class="katex" style="white-space:nowrap">/g),
    ).toHaveLength(2);
    // 부호는 수식 밖 그대로(본문 글꼴) · 조각 상자는 안 감쌌다
    expect(bound).toContain("</span></span></span>, ");
    expect(bound).toContain("</span></span></span>. 끝");
    expect(bound).not.toContain(
      '<span style="white-space:nowrap"><span class="katex-base">',
    );
    expect(unbind(bound)).toBe(html);
  });

  it("조각 여럿인 수식 + 부호 — 마지막 조각 하나만 nowrap 상자에 넣는다(앞 조각 사이 줄바꿈 자리는 그대로)", () => {
    const html = renderTextbookMarkdown(
      "길이가 $AB = 10\\text{cm}$, $BD = 8\\text{cm}$ 일 때",
    );
    const bound = bindMathPunctuation(html);
    expect(pieces(html)).toBe(4);
    // 첫 수식(조각 둘)만 부호가 붙었다 — 둘째 조각만 감쌌다
    expect(
      bound.match(
        /<span style="white-space:nowrap"><span class="katex-base">/g,
      ),
    ).toHaveLength(1);
    expect(bound).not.toMatch(/<span class="katex" style/);
    const first = bound.slice(0, bound.indexOf(", "));
    expect(first.indexOf('<span class="katex-base">')).toBeLessThan(
      first.indexOf(NOWRAP),
    );
    expect(first.endsWith("</span></span></span></span>")).toBe(true);
    expect(spanBalance(bound)).toBe(0);
    expect(unbind(bound)).toBe(html);
  });

  it("겹친 span(분수 · 글자 · 윗줄) — 짝이 맞는 닫는 꼬리표를 찾고, 이웃한 수식도 저마다 묶는다", () => {
    const html = renderTextbookMarkdown(
      "$\\frac{1}{2}$, $\\overline{AB} = \\sqrt{x^{2}+1}$; $\\text{cm}$) 와 $\\left(\\frac{a}{b}\\right)$!",
    );
    const bound = bindMathPunctuation(html);
    expect(spanBalance(bound)).toBe(0);
    // 조각 하나(분수 · cm · 괄호 분수) 셋은 .katex 에 · 조각 둘(윗줄 = 근호)은 마지막 조각에
    expect(
      bound.match(/<span class="katex" style="white-space:nowrap">/g),
    ).toHaveLength(3);
    expect(
      bound.match(
        /<span style="white-space:nowrap"><span class="katex-base">/g,
      ),
    ).toHaveLength(1);
    // 부호는 하나씩만 — 둘째 글자는 묶지 않는다
    expect(bound.replace(/<[^>]+>/g, "")).toBe(html.replace(/<[^>]+>/g, ""));
    expect(unbind(bound)).toBe(html);
  });

  it("수식이 칸보다 넓을 때 — 수식 전체를 nowrap 으로 묶지 않는다(긴 식의 줄바꿈 자리를 지킨다)", () => {
    const html = renderTextbookMarkdown(
      "식 $(2x+3)(x-4)+5(x+1)-3(2x-1)+4x^2-7x+12$, 을 간단히 하시오.",
    );
    const bound = bindMathPunctuation(html);
    const n = pieces(html);
    expect(n).toBeGreaterThan(8);
    // nowrap 은 마지막 조각 하나에만 — 수식(또는 수식 + 부호)을 감싼 nowrap 상자는 없다
    expect(bound.match(/white-space:nowrap/g)).toHaveLength(1);
    expect(bound).not.toMatch(
      /<span style="white-space:nowrap"><span data-textbook-math>/,
    );
    expect(bound).not.toMatch(
      /<span class="katex" style="white-space:nowrap">/,
    );
    const tail = bound.indexOf('<span style="white-space:nowrap">');
    expect(pieces(bound.slice(0, tail))).toBe(n - 1);
  });

  it("블록 수식(katex-display)은 건드리지 않는다 — 문단이 따로다", () => {
    const html = renderTextbookMarkdown("$$x + 1 = 2$$\n\n, 이다");
    expect(bindMathPunctuation(html)).toBe(html);
  });

  it("두 번 묶어도 같다", () => {
    const html = renderTextbookMarkdown("$AB = 10$, $C$. 끝");
    const once = bindMathPunctuation(html);
    expect(bindMathPunctuation(once)).toBe(once);
  });
});

describe("[수식 뒤 부호] 모든 교재 문항 · 해설 렌더에 — 조판기 v6", () => {
  const CONTENT =
    "삼각형에서 $AB = 10\\text{cm}$, $BD = 8\\text{cm}$, $CD$ 일 때 넓이를 구하시오.";
  const exchange = textbookFixture(1, 1);
  const snapshot = exchange.snapshots[0]!;
  snapshot.payload.content = CONTENT;
  snapshot.payload.answer = "$24\\text{cm}^2$.";
  snapshot.payload.solution =
    "넓이는 $\\frac{1}{2} \\times 8 \\times 6$, 곧 $24$ 이다.";
  const resources: RenderResources = {
    assetUrl: (id) => `/a/${id}`,
    qrDataUrl: () => "/qr.svg",
  };

  it("조판기 판은 v7 — 묶기는 v6 이, 보기 분수 크기 맞추기는 v7 이 바꾼 바이트다", () => {
    expect(TEXTBOOK_RENDERER_VERSION).toBe("injaewon.textbook.renderer.v7");
  });

  it("학생용 · 교사용 문항 블록이 묶는다", () => {
    for (const variant of ["student", "teacher"] as const) {
      const model = createTextbookRenderModel(exchange, variant);
      const problem = model.sections[0]!.blocks.find(
        (b) => b.kind === "problem",
      )!;
      const html = renderBlockHtml(problem, resources);
      expect(
        html.match(
          /<span style="white-space:nowrap"><span class="katex-base">/g,
        )?.length,
      ).toBe(2);
      expect(spanBalance(html)).toBe(0);
    }
  });

  it("강의 확인 상자(«강의와 함께 풀기»)도 묶는다 — 문항 블록의 앞쪽 갈래", () => {
    const model = createTextbookRenderModel(exchange, "student");
    const problem = model.sections[0]!.blocks.find(
      (b) => b.kind === "problem",
    )!;
    const lecture = {
      ...problem,
      lectureCheck: {
        lectureId: "lecture",
        ordinal: 1,
        title: "삼각형의 넓이",
        seconds: 30,
        displayNumber: "1",
        choices: [],
        materials: [],
        choicePresentation: "inline",
        solutionLayout: "full-width",
      },
    } as typeof problem;
    const html = renderBlockHtml(lecture, resources);
    expect(html).toContain("tb-lecture-box");
    expect(
      html.match(/<span style="white-space:nowrap"><span class="katex-base">/g)
        ?.length,
    ).toBe(2);
    expect(spanBalance(html)).toBe(0);
  });

  it("해설 별책(정답 · 풀이 · 빠른 정답표)이 묶는다", () => {
    // 합성 교재는 «짝수 쪽 시작» 구획이다 — 첫 쪽을 왼쪽(2쪽)에 세운다
    exchange.config.print.firstPhysicalPageIndex = 2;
    const model = createTextbookRenderModel(exchange, "student");
    const sizes = model.sections.flatMap((s) =>
      s.blocks.map((b) => ({
        blockId: b.id,
        widthMm: blockWidthMm(model.config, b),
        heightMm: 30,
        continuedHeightMm: 100,
      })),
    );
    const { pages } = paginateTextbookSections(
      model.sections,
      sizes,
      model.config,
    );
    const book = createSolutionsBook(
      exchange,
      [{ sectionIndices: model.sections.map((_, i) => i), pages }],
      resources,
    );
    const row = book.lessons
      .flatMap((l) => l.rows)
      .find((r) => r.html.includes("tb-solutions-problem"))!;
    // 정답 «$24cm^2$.» · 풀이 «$\frac12 \times 8 \times 6$,» 둘 다
    expect(row.html).toContain(
      '<span class="katex" style="white-space:nowrap">',
    );
    expect(row.html).toContain(
      '<span style="white-space:nowrap"><span class="katex-base">',
    );
    const table = book.tables.map((t) => t.html).join("");
    expect(table).toContain('<span class="katex" style="white-space:nowrap">');
  });
});
