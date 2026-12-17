// @vitest-environment node
/**
 * 객관식 그림 «보기 오른쪽(①)» 자리 — **짓눌림 0 쓸기**(재검수 2026-12-17 · 검수 탐침 `side.probe.test.ts` 꼴).
 *
 *   TEXTBOOK_PDF_TEST=1 npx vitest run src/__tests__/unit/textbookFigurePlacement.integration.test.ts
 *
 * 판정이 블록 안의 틀(대표예제 여백 · 강의 뒤 번호 열)을 빼지 않아 보기 칸이 0.7 ~ 4mm 로 짓눌리고 «⑤ 10» 이 두 줄로 깨졌다.
 * 실제 조판기 · 제품 글꼴 · 교재 CSS 로 틀 다섯(일반 · 대표예제 · 묶음 대표예제 · 강의 뒤 · 강의 뒤 대표예제) × QR 있음/없음
 * × 그림 폭 20 ~ 70mm × 보기 세 벌을 그린다. ① 로 간 문항은 보기 줄 하나가 한 줄 그대로여야 한다.
 * 대조: 틀을 안 빼던 옛 판정(같은 판정을 `figureTextWidthMm` 로 되살린다)은 같은 쓸기에서 짓눌림이 있다 — 자가 눈멀지 않았다.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { Browser } from "puppeteer-core";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import {
  renderBlockHtml,
  textbookHtmlDocument,
} from "@/lib/textbook/render/html";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import type { RenderResources } from "@/lib/textbook/render/blocks/shared";
import {
  TEXTBOOK_AFTER_LECTURE_GAP_MM,
  TEXTBOOK_AFTER_LECTURE_NUMBER_MM,
  TEXTBOOK_EXAMPLE_PAIR_PADDING_X_MM,
  TEXTBOOK_QR_COLUMN_MM,
  TEXTBOOK_WORKED_PADDING_X_MM,
} from "@/lib/textbook/render/figurePlacement";
import { textbookFixture } from "../helpers/textbookFixture";

const run = process.env.TEXTBOOK_PDF_TEST === "1";
const PNG = "data:image/png;base64,iVBORw0KGgo=";
const CHOICES = [
  "① $6$\n② $7$\n③ $8$\n④ $9$\n⑤ $10$",
  "① $x=-2$\n② $x=-1$\n③ $x=0$\n④ $x=1$\n⑤ $x=12$",
  "① 정삼각형\n② 직각삼각형\n③ 이등변삼각형\n④ 정사각형\n⑤ 마름모",
];
const FIGURES = Array.from({ length: 21 }, (_, i) => 20 + i * 2.5);
const FRAMES = [
  "plain",
  "worked",
  "pair",
  "afterLecture",
  "afterLectureWorked",
] as const;
type Frame = (typeof FRAMES)[number];
const frameMm = (frame: Frame) =>
  (frame === "worked" || frame === "afterLectureWorked"
    ? 2 * TEXTBOOK_WORKED_PADDING_X_MM
    : 0) +
  (frame === "pair" ? 2 * TEXTBOOK_EXAMPLE_PAIR_PADDING_X_MM : 0) +
  (frame.startsWith("afterLecture")
    ? TEXTBOOK_AFTER_LECTURE_NUMBER_MM + TEXTBOOK_AFTER_LECTURE_GAP_MM
    : 0);

function problem(choices: string, frame: Frame, qr: boolean, number = "001") {
  const exchange = textbookFixture(1, 1);
  const snapshot = exchange.snapshots[0]!;
  snapshot.payload.content = `다음 그림에서 알맞은 것은?\n${choices}`;
  snapshot.payload.questionType = "객관식";
  snapshot.payload.figures = [
    {
      assetId: "fig",
      choiceIndex: 0,
      sourceWidthMm: null,
      sha256: "0".repeat(64),
      altText: null,
    },
  ];
  exchange.assets = [
    {
      assetId: "fig",
      sha256: "0".repeat(64),
      mimeType: "image/png",
      packagePath: "assets/fig",
      widthPx: 10,
      heightPx: 10,
    },
  ];
  const model = createTextbookRenderModel(exchange, "student");
  const b = model.sections[0]!.blocks.find((x) => x.kind === "problem")!;
  return {
    ...b,
    displayNumber: number,
    qr: qr ? b.qr : null,
    layout: { ...b.layout, preferredWorkLines: 0 },
    ...(frame === "worked" || frame === "afterLectureWorked"
      ? { learningStage: "worked-example" }
      : {}),
    ...(frame.startsWith("afterLecture") ? { afterLecture: true } : {}),
    ...(frame === "pair"
      ? {
          semantic: {
            activity: "workedExamples",
            node: {
              kind: "exampleGroup",
              groupId: "g1",
              title: "대표예제",
              strategy: "같은 유형",
              exampleItemId: b.itemId,
              confirmItemIds: [],
            },
          },
        }
      : {}),
  } as typeof b;
}

interface Probe {
  key: string;
  control: boolean;
  frame: Frame;
  place: string;
  choices: number;
  lines: number;
  choiceColumnMm: number;
  overflowPx: number;
  headMm: number;
}

describe.skipIf(!run)(
  "[교재 그림 자리] 보기 오른쪽 — 짓눌림 0 쓸기 (Chromium · 제품 글꼴)",
  () => {
    let browser: Browser;
    let probes: Probe[];

    beforeAll(async () => {
      const bundle = await loadTextbookLocalBundle();
      const rows: string[] = [];
      const COLUMN = 86;
      for (const control of [false, true])
        for (const frame of FRAMES)
          for (const qr of [true, false])
            for (const fig of FIGURES)
              CHOICES.forEach((choices, c) => {
                const resources: RenderResources = {
                  assetUrl: () => PNG,
                  qrDataUrl: () => PNG,
                  figureWidthMm: () => fig,
                  // 대조 — 틀을 안 빼던 옛 판정(단 폭 − QR)을 되살린다: 판정 = 이 값 − 틀
                  ...(control
                    ? {
                        figureTextWidthMm:
                          COLUMN -
                          (qr ? TEXTBOOK_QR_COLUMN_MM : 0) +
                          frameMm(frame),
                      }
                    : {}),
                };
                const key = `${control ? "대조" : "새"}|${frame}|${qr ? "QR" : "-"}|${fig}|${c}`;
                rows.push(
                  `<div class="tb-block" data-probe="${key}" data-frame="${frame}" data-control="${control}" data-choices="5" style="width:${COLUMN}mm;position:relative;margin:2mm 0"><div class="tb-block-inner">${renderBlockHtml(problem(choices, frame, qr), resources, COLUMN)}</div></div>`,
                );
              });
      // 번호 열 실측 — 두 자리 · 세 자리 · 대표예제 표지
      for (const number of ["99", "001", "123"])
        for (const frame of ["afterLecture", "afterLectureWorked"] as const)
          rows.push(
            `<div class="tb-block" data-probe="번호|${frame}|${number}" data-frame="${frame}" data-control="false" data-choices="5" style="width:86mm;position:relative"><div class="tb-block-inner">${renderBlockHtml(problem(CHOICES[0]!, frame, true, number), { assetUrl: () => PNG, qrDataUrl: () => PNG, figureWidthMm: () => 30 }, 86)}</div></div>`,
          );
      browser = await launchExportBrowser();
      const page = await browser.newPage();
      await page.setContent(
        textbookHtmlDocument(
          "figure placement sweep",
          `<div class="tb-paper" style="height:auto">${rows.join("")}</div>`,
          inlineBundleCss(bundle.fontCss, bundle.resources),
          inlineBundleCss(bundle.katexCss, bundle.resources),
        ),
        { waitUntil: "load" },
      );
      await page.evaluate(() => document.fonts.ready);
      probes = await page.evaluate(() => {
        const mm = (px: number) => (px * 25.4) / 96;
        return [...document.querySelectorAll<HTMLElement>("[data-probe]")].map(
          (box) => {
            const b = box.getBoundingClientRect();
            const q = box.querySelector<HTMLElement>("[data-figure-place]");
            const prose = box.querySelector<HTMLElement>(
              "[data-figure-choices] > .tb-prose",
            );
            const p = prose?.querySelector("p");
            const lineHeight = p
              ? parseFloat(getComputedStyle(p).lineHeight)
              : 0;
            let overflowPx = 0;
            for (const el of box.querySelectorAll("*"))
              overflowPx = Math.max(
                overflowPx,
                el.getBoundingClientRect().right - b.right,
              );
            const head = box.querySelector<HTMLElement>(".tb-problem-head")!;
            return {
              key: box.dataset.probe!,
              control: box.dataset.control === "true",
              frame: box.dataset.frame as Frame,
              place: q?.dataset.figurePlace ?? "below",
              choices: Number(box.dataset.choices),
              lines:
                p && lineHeight
                  ? Math.round(p.getBoundingClientRect().height / lineHeight)
                  : 0,
              choiceColumnMm: prose
                ? mm(prose.getBoundingClientRect().width)
                : 0,
              overflowPx,
              headMm: mm(head.getBoundingClientRect().width),
            };
          },
        );
      });
    }, 300_000);
    afterAll(async () => {
      await browser?.close();
    });

    const right = (control: boolean, frame?: Frame) =>
      probes.filter(
        (p) =>
          p.control === control &&
          p.place === "choices-right" &&
          !p.key.startsWith("번호") &&
          (!frame || p.frame === frame),
      );

    it("틀마다 보기 오른쪽으로 간 문항이 있다 — 쓸기가 헛돌지 않는다", () => {
      for (const frame of FRAMES)
        expect(right(false, frame).length, frame).toBeGreaterThan(0);
    });

    it("보기 오른쪽으로 간 문항의 보기 줄은 모두 한 줄 그대로다 — 짓눌림 0", () => {
      const squeezed = right(false).filter((p) => p.lines !== p.choices);
      expect(
        squeezed.map(
          (p) =>
            `${p.key} · 줄 ${p.lines} · 보기 칸 ${p.choiceColumnMm.toFixed(1)}mm`,
        ),
      ).toEqual([]);
    });

    it("칸 밖으로 나가는 것이 없다", () => {
      expect(
        probes.filter((p) => !p.control && p.overflowPx > 1).map((p) => p.key),
      ).toEqual([]);
    });

    it("대조 — 틀을 안 빼던 옛 판정은 대표예제 · 강의 뒤에서 보기가 짓눌린다(자가 눈멀지 않았다)", () => {
      const squeezed = right(true).filter((p) => p.lines !== p.choices);
      for (const frame of ["worked", "afterLecture"] as const)
        expect(
          squeezed.filter((p) => p.frame === frame).length,
          frame,
        ).toBeGreaterThan(0);
    });

    it("강의 뒤 번호 열은 상수(12mm) 안이다 — 두 자리 · 세 자리 번호 · 대표예제 표지", () => {
      const heads = probes.filter((p) => p.key.startsWith("번호"));
      expect(heads.length).toBe(6);
      for (const h of heads)
        expect(h.headMm, h.key).toBeLessThanOrEqual(
          TEXTBOOK_AFTER_LECTURE_NUMBER_MM,
        );
    });
  },
);
