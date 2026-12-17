/**
 * 교재 그림 크기 · 자리 — **실제 조판기**로 표본을 그린다(2026-12-17 · fig-size).
 *
 *   node --conditions=react-server --import tsx scripts/qa/textbook-figure-size/samples.ts <figure-problems.jsonl> [--out DIR] [--calib N]
 *
 * ① 표본 지면 PNG — 3번(J20505-A74-001 · 기준) · 4번(J20506-A10-031) · 층마다 엔진 그림 문항 10개
 *    · 라벨 없는 갈래(`unitBranch.ts`)마다 단원이 다른 셋(쌓기나무는 E60903-A09-016 을 넣는다)
 *    · 수직선 · 그래프 둘씩(라벨 없는 그림에는 0장이라 라벨 있는 초등 그림으로).
 *    «전»은 폭 표 없는 자원(오늘 · 단 폭 86mm), «후»는 제품 자원(라벨 기준 폭 · 자리 차례 · 칸 글 폭 81mm).
 *    🔴 «전»도 이 판의 렌더러로 그린다 — «[그림]» 가림은 전에도 들어가 있다(그림 크기 · 자리만 견준다).
 * ② 보기 줄 실측 — 객관식 보기 줄을 본문 글꼴로 한 줄씩 재어 `textbookChoiceLineWidthMm` 의 어림과 견준다(보정).
 * ③ 지면 검사 — «후»의 문항마다: 그림 폭이 라벨 기준 폭 그대로인가(줄이지 않음) · 보기 · 글 칸이 그림과 겹치지 않는가 · 문항 높이.
 * 운영 데이터 — 결과에는 수와 문항 코드만. 원본 JSONL 은 저장소 밖(artifacts)에 있다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

import { launchExportBrowser } from "../../../src/lib/export/pdfServer";
import { sha256 } from "../../../src/lib/textbook/hash.server";
import {
  dataUrl,
  loadTextbookLocalBundle,
} from "../../../src/lib/textbook/render/bundle.server";
import type { RenderResources } from "../../../src/lib/textbook/render/blocks/shared";
import {
  textbookFigureWidthResolver,
  textbookSvgFigureWidthMm,
} from "../../../src/lib/textbook/render/figureWidth";
import {
  TEXTBOOK_SLOT_TEXT_MM,
  splitTextbookChoiceLines,
  textbookChoiceLineWidthMm,
} from "../../../src/lib/textbook/render/figurePlacement";
import {
  measurementHtml,
  textbookHtmlDocument,
} from "../../../src/lib/textbook/render/html";
import { renderTextbookMarkdown } from "../../../src/lib/textbook/render/markdown";
import { createTextbookRenderModel } from "../../../src/lib/textbook/render/model";
import { textbookFixture } from "../../../src/__tests__/helpers/textbookFixture";
import { svgLabelSize } from "../../../src/lib/figure/figureLabelSize";
import { svgRepeatedUnit } from "../../../src/lib/figure/figureUnitSize";
import { BRANCHES, branchOf } from "./unitBranch";
import {
  FIGURE_LABEL_EM_MM,
  FIGURE_SVG_DEFAULT_LABEL_UNITS,
  figureSvgLabelWidthMm,
} from "../../../src/lib/figurePrintSize";
import { figureSvgViewBox } from "../../../src/lib/figure/figureSvgFrame";

const LAYERS = ["초등", "중1", "중2", "중3", "고등"] as const;
const SPECIAL = ["J20505-A74-001", "J20506-A10-031"];
/** 리드가 «너무 작다»고 짚은 쌓기나무(2026-12-17) — 갈래 견본에 늘 넣는다 */
const MUST = ["E60903-A09-016"];
const PER_BRANCH = 3;
const PER_LABELED = 2;
/** 문항 코드 → 견본 묶음(시트 이름). 한 문항이 두 시트에 설 수 있다(층 표본이 갈래 견본이기도 할 때) — 그림은 한 번만 그린다 */
const groupsOf = new Map<string, string[]>();
const BEFORE_COLUMN_MM = 86;

type Row = {
  problemCode: string;
  layer: string;
  questionType: string;
  content: string;
  figureSvg?: string;
  figureUrls?: string[];
  figureDims?: number[];
  figureSourceMm?: number[];
};

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

/** 그림 크기의 근거 — 시트 머리 줄 · `after-geometry.json` 에 적는다 */
function sizeInfo(row: Row) {
  if (!row.figureSvg) return null;
  const box = figureSvgViewBox(row.figureSvg);
  const w = figureSvgLabelWidthMm(row.figureSvg);
  if (!box || !w) return null;
  return {
    basis: w.basis,
    unitKind: w.unit?.kind ?? null,
    unit: w.unit?.unit ?? null,
    viewBoxWidth: box.width,
    /** 1차(라벨 없으면 기본 글꼴 단위 13) 폭 */
    firstMm:
      w.basis === "label"
        ? w.widthMm
        : (box.width * FIGURE_LABEL_EM_MM) / FIGURE_SVG_DEFAULT_LABEL_UNITS,
    widthMm: w.widthMm,
  };
}

function sizeLine(row: Row) {
  const info = sizeInfo(row);
  if (!info) return "";
  const basis = { label: "라벨", unit: "반복 단위 하한", default: "기본 폭" }[
    info.basis
  ];
  const unit = info.unit
    ? ` · 단위 ${((info.widthMm * info.unit) / info.viewBoxWidth).toFixed(1)}mm`
    : "";
  const first =
    info.basis === "label" ? "" : ` (1차 ${info.firstMm.toFixed(1)})`;
  const out =
    info.widthMm > TEXTBOOK_SLOT_TEXT_MM
      ? ` · 교재에서 빠짐(폭 초과 > ${TEXTBOOK_SLOT_TEXT_MM})`
      : "";
  return ` · 폭 ${info.widthMm.toFixed(1)}mm${first} · ${basis}${unit}${out}`;
}

function pick(rows: Row[]): Row[] {
  const rand = seeded(20261217);
  const out: Row[] = [];
  const take = (r: Row, group: string) => {
    const groups = groupsOf.get(r.problemCode);
    if (groups) {
      if (groups.includes(group)) return false;
      groups.push(group);
      return true;
    }
    groupsOf.set(r.problemCode, [group]);
    out.push(r);
    return true;
  };
  for (const code of SPECIAL) {
    const r = rows.find((x) => x.problemCode === code);
    if (r) take(r, "기준");
  }
  const shuffled = (list: Row[]) =>
    list
      .map((r) => [rand(), r] as const)
      .sort((a, b) => a[0] - b[0])
      .map(([, r]) => r);
  for (const layer of LAYERS) {
    const pool = shuffled(
      rows.filter(
        (r) =>
          r.layer === layer && r.figureSvg && !SPECIAL.includes(r.problemCode),
      ),
    );
    const mc = pool.filter((r) => r.questionType === "객관식").slice(0, 5);
    const other = pool
      .filter((r) => r.questionType !== "객관식")
      .slice(0, 10 - mc.length);
    for (const r of [...mc, ...other]) take(r, layer);
  }
  // 라벨 없는 갈래 — 갈래마다 단원이 다른 셋(객관식을 먼저 하나 넣어 자리도 보인다)
  const unlabeled = rows.filter(
    (r) => r.figureSvg && !svgLabelSize(r.figureSvg),
  );
  for (const branch of BRANCHES) {
    const group = `갈래-${branch.replace(/ · /g, "·")}`;
    const pool = shuffled(
      unlabeled.filter(
        (r) =>
          branchOf(
            r.problemCode,
            r.figureSvg!,
            svgRepeatedUnit(r.figureSvg!),
          ) === branch,
      ),
    );
    const must = pool.filter((r) => MUST.includes(r.problemCode));
    const ordered = [
      ...must,
      ...pool.filter((r) => r.questionType === "객관식").slice(0, 1),
      ...pool,
    ];
    const units = new Set<string>();
    let n = 0;
    for (const r of ordered) {
      if (n >= PER_BRANCH) break;
      const unit = r.problemCode.slice(0, 6);
      if (units.has(unit)) continue;
      if (take(r, group)) {
        units.add(unit);
        n++;
      }
    }
  }
  // 수직선 · 그래프 — 라벨 있는 초등 그림(라벨 없는 그림에는 0장)
  for (const [name, word] of [
    ["수직선", /수직선/],
    ["그래프", /그래프/],
  ] as const) {
    // 교재에 실리는 것(폭 ≤ 칸 글 폭)을 먼저 — 없으면 빠지는 것을 그린다(초등 수직선은 70장 모두 87.8mm 라 빠진다)
    const fits = (r: Row) =>
      (textbookSvgFigureWidthMm(r.figureSvg!) ?? Infinity) <=
      TEXTBOOK_SLOT_TEXT_MM;
    const all = shuffled(
      rows.filter(
        (r) =>
          r.layer === "초등" &&
          r.figureSvg &&
          svgLabelSize(r.figureSvg) &&
          word.test(r.content),
      ),
    );
    const pool = [...all.filter(fits), ...all.filter((r) => !fits(r))];
    const units = new Set<string>();
    let n = 0;
    for (const r of pool) {
      if (n >= PER_LABELED) break;
      if (units.has(r.problemCode.slice(0, 6))) continue;
      if (take(r, `갈래-${name}(라벨 있음)`)) {
        units.add(r.problemCode.slice(0, 6));
        n++;
      }
    }
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith("--"))!;
  const outAt = args.indexOf("--out");
  const outDir =
    outAt >= 0 ? args[outAt + 1]! : "output/textbook-figure-size/samples";
  const calibAt = args.indexOf("--calib");
  const calibCount = calibAt >= 0 ? Number(args[calibAt + 1]) : 400;
  mkdirSync(path.join(outDir, "before"), { recursive: true });
  mkdirSync(path.join(outDir, "after"), { recursive: true });

  const rows: Row[] = [];
  for (const line of readFileSync(input, "utf8").split("\n"))
    if (line.startsWith("{")) rows.push(JSON.parse(line) as Row);
  const samples = pick(rows);

  // 표본 문항을 교재 문항 묶음에 싣는다(합성 묶음의 문항 칸만 바꾼다 — 렌더 모델은 해시를 안 본다)
  const exchange = textbookFixture(1, samples.length);
  const assets = new Map<
    string,
    {
      bytes: Uint8Array;
      mimeType: string;
      widthPx: number | null;
      heightPx: number | null;
    }
  >();
  samples.forEach((row, i) => {
    const snapshot = exchange.snapshots[i]!;
    let bytes: Uint8Array;
    let mimeType: string;
    let sourceWidthMm: number | null = null;
    let dims: [number | null, number | null] = [null, null];
    if (row.figureSvg) {
      bytes = new TextEncoder().encode(row.figureSvg);
      mimeType = "image/svg+xml";
    } else {
      bytes = new Uint8Array(
        readFileSync(path.join("public", row.figureUrls![0]!)),
      );
      mimeType = "image/png";
      sourceWidthMm = row.figureSourceMm?.[0] ?? null;
      dims = [row.figureDims?.[0] ?? null, row.figureDims?.[1] ?? null];
    }
    const id = sha256(bytes);
    assets.set(id, { bytes, mimeType, widthPx: dims[0], heightPx: dims[1] });
    snapshot.payload.content = row.content;
    snapshot.payload.questionType = row.questionType;
    snapshot.payload.figures = [
      { assetId: id, sha256: id, choiceIndex: 0, sourceWidthMm, altText: null },
    ];
    if (snapshot.source.system === "todays-math")
      snapshot.source.problemCode = row.problemCode;
  });
  exchange.assets = [...assets].map(([id, a]) => ({
    assetId: id,
    sha256: id,
    mimeType: a.mimeType as "image/svg+xml",
    packagePath: `assets/${id}`,
    widthPx: a.widthPx,
    heightPx: a.heightPx,
  }));
  const model = createTextbookRenderModel(exchange, "student");
  const templateKey = model.sections[0]!.templateKey;
  const read = (id: string) => assets.get(id);
  const urlOf = (id: string) => dataUrl(read(id)! as never);
  const before: RenderResources = {
    assetUrl: urlOf,
    qrDataUrl: () => "data:image/svg+xml;base64,PHN2Zy8+",
  };
  // «후»는 칸 판 꼴 — QR 이 열을 차지하지 않는다(리드 2026-12-17 (가)) · 자리 판단 글 폭 81
  const after: RenderResources = {
    ...before,
    figureWidthMm: textbookFigureWidthResolver(read as never),
    figureTextWidthMm: TEXTBOOK_SLOT_TEXT_MM,
  };
  const slotModel = {
    ...model,
    sections: model.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((b) =>
        b.kind === "problem" ? { ...b, qr: null } : b,
      ),
    })),
  } as typeof model;

  // 보기 줄 보정용 — 표본 밖 객관식 엔진 문항의 보기 줄
  const rand = seeded(7);
  const calibRows = rows
    .filter((r) => r.figureSvg && r.questionType === "객관식")
    .map((r) => [rand(), r] as const)
    .sort((a, b) => a[0] - b[0])
    .slice(0, calibCount)
    .map(([, r]) => r);
  const probes: { code: string; line: string; estimateMm: number }[] = [];
  for (const r of calibRows) {
    const split = splitTextbookChoiceLines(r.content);
    if (!split) continue;
    for (const line of split.choices)
      probes.push({
        code: r.problemCode,
        line,
        estimateMm: textbookChoiceLineWidthMm(line),
      });
  }

  const bundle = await loadTextbookLocalBundle();
  const inline = (css: string) =>
    css.replace(
      /url\((https:\/\/textbook\.invalid\/[^)]+)\)/g,
      (m, url: string) => {
        const res = bundle.resources.get(url);
        return res ? `url(${dataUrl(res)})` : m;
      },
    );
  const widen = (html: string, mm: number) =>
    html.replace(
      /(<div class="tb-measure-block"[^>]*style="width:)[\d.]+mm/g,
      `$1${mm}mm`,
    );
  const probeHtml = probes
    .map(
      (p, i) =>
        `<div class="tb-measure-block" data-template-key="${templateKey}" style="width:400mm"><div class="tb-prose"><div data-choice-probe="${i}" style="display:inline-block;white-space:nowrap">${renderTextbookMarkdown(p.line)}</div></div></div>`,
    )
    .join("");
  const doc = (body: string) =>
    textbookHtmlDocument(
      "fig-size samples",
      `<div style="background:white;padding:4mm">${body}</div>`,
      inline(bundle.fontCss),
      inline(bundle.katexCss),
    );

  const browser = await launchExportBrowser();
  const report: Record<string, unknown>[] = [];
  try {
    const page = await browser.newPage();
    for (const [name, res, width, drawn] of [
      ["before", before, BEFORE_COLUMN_MM, model],
      ["after", after, TEXTBOOK_SLOT_TEXT_MM, slotModel],
    ] as const) {
      const body = widen(measurementHtml(drawn, res), width);
      await page.setContent(doc(body), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // 문항 블록만(묶음에는 머리 · 소개 블록도 있다) — 차례는 표본 차례다
      const blocks = await page.$$(
        ".tb-measure-block[data-measure-id]:has(.tb-problem)",
      );
      if (blocks.length !== samples.length)
        throw new Error(`문항 블록 ${blocks.length} ≠ 표본 ${samples.length}`);
      for (let i = 0; i < samples.length; i++) {
        const row = samples[i]!;
        const el = blocks[i]!;
        const file = path.join(
          outDir,
          name,
          `${row.layer}-${row.problemCode}.png`,
        );
        await el.screenshot({ path: file });
        if (name !== "after") continue;
        const geo = await el.evaluate((node) => {
          const px = 96 / 25.4;
          const box = node.getBoundingClientRect();
          const q = node.querySelector(".tb-problem-question");
          const img = node.querySelector(
            ".tb-problem-figure img",
          ) as HTMLImageElement | null;
          const fig = img?.getBoundingClientRect();
          // 그림과 같은 줄(행)에 선 글 칸의 잉크가 그림 왼쪽을 넘는가 — 줄마다 Range 로
          const row = q?.querySelector("[data-figure-choices]") ?? q;
          const besideText =
            fig && q?.hasAttribute("data-figure-place")
              ? [...(row?.children ?? [])].filter((c) =>
                  c.classList.contains("tb-prose"),
                )
              : [];
          let overlapMm = 0;
          for (const t of besideText) {
            const range = document.createRange();
            range.selectNodeContents(t);
            for (const r of range.getClientRects()) {
              const vertical = r.bottom > fig!.top && r.top < fig!.bottom;
              if (vertical)
                overlapMm = Math.max(overlapMm, (r.right - fig!.left) / px);
            }
          }
          return {
            place: q?.getAttribute("data-figure-place") ?? "below",
            heightMm: box.height / px,
            figureWidthMm: fig ? fig.width / px : null,
            figureHeightMm: fig ? fig.height / px : null,
            styleWidth: img?.style.width ?? null,
            figureLeftMm: fig ? (fig.left - box.left) / px : null,
            figureRightMm: fig ? (fig.right - box.left) / px : null,
            blockWidthMm: box.width / px,
            overlapMm,
          };
        });
        const info = sizeInfo(row);
        report.push({
          problemCode: row.problemCode,
          layer: row.layer,
          groups: groupsOf.get(row.problemCode),
          questionType: row.questionType,
          ...geo,
          basis: info?.basis ?? null,
          unitKind: info?.unitKind ?? null,
          // 반복 단위가 지면에서 실제로 몇 mm 로 그려졌나(Chromium 이 그린 그림 폭으로)
          unitDrawnMm:
            info?.unit && geo.figureWidthMm
              ? (geo.figureWidthMm * info.unit) / info.viewBoxWidth
              : null,
        });
      }
      if (name === "after") {
        // 보기 실측 줄은 따로 그린다 — 측정 블록은 한 자리에 쌓여 표본 사진에 겹친다
        await page.setContent(doc(probeHtml), { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        const measured = await page.$$eval("[data-choice-probe]", (nodes) =>
          nodes.map((n) => n.getBoundingClientRect().width / (96 / 25.4)),
        );
        const pairs = probes.map((p, i) => ({ ...p, actualMm: measured[i]! }));
        const ratio = pairs
          .map((p) => p.actualMm / p.estimateMm)
          .sort((a, b) => a - b);
        const q = (f: number) =>
          ratio[Math.min(ratio.length - 1, Math.floor(f * ratio.length))]!;
        const under = pairs.filter((p) => p.actualMm > p.estimateMm + 2).length;
        writeFileSync(
          path.join(outDir, "choice-calibration.json"),
          JSON.stringify(
            {
              lines: pairs.length,
              problems: new Set(pairs.map((p) => p.code)).size,
              ratio: {
                p10: q(0.1),
                median: q(0.5),
                p90: q(0.9),
                p99: q(0.99),
                max: ratio.at(-1),
              },
              underEstimatedOver2mm: under,
              worst: [...pairs]
                .sort(
                  (a, b) =>
                    b.actualMm - b.estimateMm - (a.actualMm - a.estimateMm),
                )
                .slice(0, 10)
                .map((p) => ({
                  code: p.code,
                  estimateMm: +p.estimateMm.toFixed(1),
                  actualMm: +p.actualMm.toFixed(1),
                })),
            },
            null,
            2,
          ),
        );
      }
    }
  } finally {
    await browser.close();
  }
  writeFileSync(
    path.join(outDir, "after-geometry.json"),
    JSON.stringify(report, null, 2),
  );

  // 층마다 «전 | 후» 한 장 — 리드가 한 번에 연다
  for (const group of [
    ...new Set(samples.flatMap((r) => groupsOf.get(r.problemCode)!)),
  ]) {
    const list = samples.filter((r) =>
      groupsOf.get(r.problemCode)!.includes(group),
    );
    if (list.length === 0) continue;
    const tiles: { input: Buffer; top: number; left: number }[] = [];
    let top = 0;
    let width = 0;
    for (const row of list) {
      const a = await sharp(
        path.join(outDir, "before", `${row.layer}-${row.problemCode}.png`),
      ).toBuffer({ resolveWithObject: true });
      const b = await sharp(
        path.join(outDir, "after", `${row.layer}-${row.problemCode}.png`),
      ).toBuffer({ resolveWithObject: true });
      const label = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="40"><text x="8" y="28" font-size="24" font-family="sans-serif">${row.problemCode} · ${row.questionType} — 왼쪽 전(오늘 · 86mm 단) · 오른쪽 후(81mm 칸 · QR 열 없음)${sizeLine(row)}</text></svg>`,
      );
      tiles.push({ input: label, top, left: 0 });
      top += 44;
      tiles.push({ input: a.data, top, left: 0 });
      tiles.push({ input: b.data, top, left: a.info.width + 40 });
      width = Math.max(width, a.info.width + 40 + b.info.width, 1400);
      top += Math.max(a.info.height, b.info.height) + 30;
    }
    await sharp({
      create: { width, height: top, channels: 3, background: "#ffffff" },
    })
      .composite(tiles)
      .png()
      .toFile(path.join(outDir, `sheet-${group}.png`));
  }
  console.log(`표본 ${samples.length} · 보기 줄 ${probes.length} → ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
