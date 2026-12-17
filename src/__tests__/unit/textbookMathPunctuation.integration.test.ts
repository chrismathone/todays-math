// @vitest-environment node
/**
 * 수식 뒤 부호 — **실제 Chromium · 제품 글꼴 · 교재 CSS** 로 줄 머리 부호와 칸 넘침을 잰다(조판기 v6 · 리드 2026-12-17).
 *
 *   TEXTBOOK_PDF_TEST=1 npx vitest run src/__tests__/unit/textbookMathPunctuation.integration.test.ts
 *
 * 글 넷을 폭 10 ~ 86mm(0.5mm 걸음)에 그린다 — 묶기 전(`renderTextbookMarkdown`) · 묶은 뒤(`bindMathPunctuation`) ·
 * 대조(칸 판 작업본 꼴 — 수식 전체 + 부호를 nowrap 상자로).
 * - 묶기 전에는 줄 머리 부호가 생기는 폭이 있다(자가 눈멀지 않았다).
 * - 묶은 뒤 줄 머리 부호는 **수식의 마지막 조각 + 부호가 칸보다 넓을 때만** 남는다 — 그때 Chrome 은 칸 밖으로 넘치는 대신
 *   부호를 다음 줄로 보낸다.
 * - 묶은 뒤 칸 넘침은 묶기 전보다 늘지 않는다 · 긴 식은 그대로 여러 줄로 갈린다(수식이 칸보다 넓을 때).
 *   대조(수식 전체 nowrap)는 긴 식이 칸 밖으로 나간다 — 넘침 자도 눈멀지 않았다.
 * - 제품 경로(`renderBlockHtml` 문항)도 실제 교재 칸 폭 범위에서 줄 머리 부호가 0 이다.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { Browser, Page } from "puppeteer-core";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import {
  renderBlockHtml,
  textbookHtmlDocument,
} from "@/lib/textbook/render/html";
import {
  bindMathPunctuation,
  renderTextbookMarkdown,
} from "@/lib/textbook/render/markdown";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { textbookFixture } from "../helpers/textbookFixture";

const run = process.env.TEXTBOOK_PDF_TEST === "1";
const TEXTS = [
  "삼각형 $\\triangle ABC$ 에서 변의 길이가 $AB = 10\\text{cm}$, $BD = 8\\text{cm}$, $CD = 6\\text{cm}$ 일 때 넓이를 구하시오.",
  "다음 식 $(2x+3)(x-4)+5(x+1)-3(2x-1)+4x^2-7x+12$, 을 간단히 하고, $x = 2$ 일 때 값을 구하시오.",
  "점 $A$, $B$, $C$, $D$ 가 한 직선 위에 있고 $\\overline{AB} = \\overline{CD}$ 이다. 또 $a$; $b$: $c$! $d$? 끝.",
  "값 $1234567890 + 9876543210 = 11111111100$, 와 $x^2+2x+1 = (x+1)^2$, 이다.",
];
/** 교재 칸 판의 가장 좁은 글 칸보다 좁게까지 — 보기 오른쪽 그림 옆 보기 칸이 20mm 대까지 좁아진다 */
const WIDTHS = Array.from({ length: 153 }, (_, i) => 10 + i * 0.5);
const PRODUCT_WIDTHS = WIDTHS.filter((w) => w >= 22);

/** 칸 판 작업본(slot-wire) 꼴 그대로 — 수식 전체와 부호를 한 nowrap 상자로. 넘침 자의 대조군 */
function wholeWrap(html: string): string {
  const open = "<span data-textbook-math>";
  let out = "";
  let at = 0;
  for (;;) {
    const start = html.indexOf(open, at);
    if (start < 0) return out + html.slice(at);
    let depth = 0;
    let end = -1;
    const tags = /<span\b[^>]*>|<\/span>/g;
    tags.lastIndex = start;
    for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
      depth += tag[0] === "</span>" ? -1 : 1;
      if (depth === 0) {
        end = tag.index + tag[0].length;
        break;
      }
    }
    if (end < 0) return out + html.slice(at);
    const mark = /^[,.;:!?)\]]/.exec(html.slice(end));
    out += html.slice(at, start);
    if (mark) {
      out += `<span style="white-space:nowrap">${html.slice(start, end)}${mark[0]}</span>`;
      at = end + 1;
    } else {
      out += html.slice(start, end);
      at = end;
    }
  }
}

interface Box {
  variant: string;
  text: number;
  widthMm: number;
  /** 칸 왼쪽 끝에서 시작하는 부호 — 마지막 조각 + 부호가 칸보다 넓었나 */
  heads: { tooWide: boolean }[];
  overflowPx: number;
  /** 두 줄 넘게 갈린 수식 수 */
  splitMath: number;
}

async function measure(page: Page): Promise<Box[]> {
  return page.evaluate(() => {
    const out: Box[] = [];
    for (const box of document.querySelectorAll<HTMLElement>("[data-probe]")) {
      const b = box.getBoundingClientRect();
      const heads: { tooWide: boolean }[] = [];
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        // 수식 바로 뒤의 부호만 — 한글 낱말 뒤 부호의 비상 줄바꿈은 이 일의 대상이 아니다
        const math = n.previousSibling;
        if (!(math instanceof Element) || !math.matches("[data-textbook-math]"))
          continue;
        if (!",.;:!?)]".includes((n.textContent ?? "")[0] ?? "")) continue;
        range.setStart(n, 0);
        range.setEnd(n, 1);
        const r = range.getBoundingClientRect();
        if (!r.width || Math.abs(r.left - b.left) >= 1.5) continue;
        const last = [...math.querySelectorAll(".katex-base")]
          .at(-1)
          ?.getBoundingClientRect();
        heads.push({ tooWide: !!last && last.width + r.width > b.width - 0.5 });
      }
      let overflowPx = 0;
      for (const el of box.querySelectorAll("*"))
        overflowPx = Math.max(
          overflowPx,
          el.getBoundingClientRect().right - b.right,
        );
      let splitMath = 0;
      for (const m of box.querySelectorAll(".katex-html")) {
        const tops = new Set(
          [...m.querySelectorAll(".katex-base")].map((x) =>
            Math.round(x.getBoundingClientRect().top / 6),
          ),
        );
        if (tops.size > 1) splitMath++;
      }
      out.push({
        variant: box.dataset.variant!,
        text: Number(box.dataset.text),
        widthMm: Number(box.dataset.width),
        heads,
        overflowPx,
        splitMath,
      });
    }
    return out;
  });
}

describe.skipIf(!run)("[수식 뒤 부호] Chromium · 제품 글꼴", () => {
  let browser: Browser;
  let boxes: Box[];
  let product: Box[];
  let fonts: string[];
  let fractionMargins: { bound: string[]; plain: string[] };

  beforeAll(async () => {
    const bundle = await loadTextbookLocalBundle();
    const doc = (body: string) =>
      textbookHtmlDocument(
        "math punctuation",
        `<div class="tb-paper" style="padding:2mm">${body}</div>`,
        inlineBundleCss(bundle.fontCss, bundle.resources),
        inlineBundleCss(bundle.katexCss, bundle.resources),
      );
    const variants: Record<string, (html: string) => string> = {
      plain: (h) => h,
      bound: bindMathPunctuation,
      whole: wholeWrap,
    };
    const rows: string[] = [];
    TEXTS.forEach((text, t) => {
      const html = renderTextbookMarkdown(text);
      for (const w of WIDTHS)
        for (const [name, f] of Object.entries(variants))
          rows.push(
            `<div class="tb-prose" data-probe data-variant="${name}" data-text="${t}" data-width="${w}" style="width:${w}mm;margin:1mm 0">${f(html)}</div>`,
          );
    });
    // 제품 경로 — 문항 블록 그대로(학생용)
    const exchange = textbookFixture(1, 1);
    const problems = TEXTS.map((text) => {
      exchange.snapshots[0]!.payload.content = text;
      const model = createTextbookRenderModel(exchange, "student");
      const problem = model.sections[0]!.blocks.find(
        (b) => b.kind === "problem",
      )!;
      // 문항 QR 열(27mm)을 빼고 글 칸 = 상자 폭으로 잰다
      return renderBlockHtml({ ...problem, qr: null } as typeof problem, {
        assetUrl: (id) => `/a/${id}`,
        qrDataUrl: () => "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
      });
    });
    const productRows = problems.flatMap((html, t) =>
      PRODUCT_WIDTHS.map(
        (w) =>
          `<div data-probe data-variant="product" data-text="${t}" data-width="${w}" style="width:${w}mm;margin:1mm 0">${html}</div>`,
      ),
    );
    browser = await launchExportBrowser();
    const page = await browser.newPage();
    await page.setContent(doc(rows.join("")), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    fonts = await page.evaluate(() =>
      [...document.fonts]
        .filter((f) => f.status === "loaded")
        .map((f) => f.family),
    );
    boxes = await measure(page);
    await page.setContent(doc(productRows.join("")), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    product = await measure(page);
    // 해설의 분수 간격 — 감싼 마지막 조각이 분수여도 같은 간격(`html.ts` 의 `.katex-html>…>.katex-base:has(.mfrac)`)
    const fraction = renderTextbookMarkdown(
      "값은 $x = 3 + \\frac{1}{2}$, 이다",
    );
    await page.setContent(
      doc(
        `<div class="tb-solutions"><div data-v="plain">${fraction}</div><div data-v="bound">${bindMathPunctuation(fraction)}</div></div>`,
      ),
      { waitUntil: "load" },
    );
    fractionMargins = await page.evaluate(() => {
      const of = (v: string) =>
        [...document.querySelectorAll(`[data-v="${v}"] .katex-base`)].map(
          (x) => getComputedStyle(x).marginTop,
        );
      return { plain: of("plain"), bound: of("bound") };
    });
  }, 180_000);
  afterAll(async () => {
    await browser?.close();
  });

  const of = (variant: string, text?: number) =>
    boxes.filter(
      (b) => b.variant === variant && (text === undefined || b.text === text),
    );

  it("제품 글꼴이 실렸다 — 대체 글꼴로 재지 않는다", () => {
    expect(fonts).toEqual(expect.arrayContaining(["KaTeX_Main"]));
    expect(fonts.some((f) => f.startsWith("Textbook"))).toBe(true);
  });

  it("묶기 전에는 줄 머리 부호가 생기는 폭이 있다 — 글 넷 모두", () => {
    for (let t = 0; t < TEXTS.length; t++)
      expect(
        of("plain", t).filter((b) => b.heads.length > 0).length,
      ).toBeGreaterThan(0);
    // 칸 판 글 폭 범위(22mm 이상)에서도
    expect(
      of("plain").filter((b) => b.widthMm >= 22 && b.heads.length > 0).length,
    ).toBeGreaterThan(0);
  });

  it("묶은 뒤 줄 머리 부호는 마지막 조각 + 부호가 칸보다 넓을 때만 남는다", () => {
    const heads = of("bound").flatMap((b) =>
      b.heads.map((h) => ({ ...h, widthMm: b.widthMm, text: b.text })),
    );
    expect(heads.filter((h) => !h.tooWide)).toEqual([]);
    expect(
      of("bound").filter(
        (b) => b.widthMm >= 22 && b.text < 3 && b.heads.length > 0,
      ),
    ).toEqual([]);
  });

  it("수식이 칸보다 넓을 때 — 묶은 뒤 넘침이 늘지 않고 긴 식은 그대로 여러 줄로 갈린다", () => {
    for (const b of of("bound")) {
      const plain = boxes.find(
        (p) =>
          p.variant === "plain" && p.text === b.text && p.widthMm === b.widthMm,
      )!;
      expect(b.overflowPx, `글 ${b.text} · ${b.widthMm}mm`).toBeLessThanOrEqual(
        plain.overflowPx + 0.5,
      );
    }
    const long = of("bound", 1).filter((b) => b.widthMm <= 40);
    expect(long.every((b) => b.splitMath > 0)).toBe(true);
    // 대조: 수식 전체를 nowrap 으로 묶으면 긴 식이 칸 밖으로 나간다(넘침 자가 눈멀지 않았다)
    expect(
      of("whole", 1).filter((b) => b.widthMm >= 22 && b.overflowPx > 1).length,
    ).toBeGreaterThan(10);
  });

  it("해설의 분수 간격 — 분수가 든 마지막 조각을 감싸도 묶기 전과 같다", () => {
    expect(fractionMargins.plain.at(-1)).not.toBe("0px");
    expect(fractionMargins.bound).toEqual(fractionMargins.plain);
  });

  it("제품 경로(문항 블록)도 22 ~ 86mm 에서 줄 머리 부호가 0 이다(글 0 ~ 2)", () => {
    expect(
      product
        .filter((b) => b.text < 3 && b.heads.length > 0)
        .map((b) => `${b.text}@${b.widthMm}`),
    ).toEqual([]);
  });
});
