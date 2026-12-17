/**
 * **교재 그림 라벨 글자 크기 전수** — 기준(3번 J20505-A74-001 · 대문자 2.46mm) 대비 비율을 규칙마다 잰다.
 *
 *   npx tsx scripts/qa/textbook-figure-size/measure.ts <figure-problems.jsonl> [--raster] [--out output/textbook-figure-size]
 *
 * ① 무엇을 하나: 교재 문항 풀의 그림 문항 한 줄마다
 *    - 엔진 SVG: 라벨 글꼴 단위(`svgLabelSize` — 제품 함수)와 viewBox 로, 세 규칙에서의 종이 위 대문자 높이를 잰다.
 *        now  = 지금 교재 렌더러(폭 없는 `<img>` → 칸 폭 86mm 로 늘어남 · 높이 120mm 상한 · Chromium 실측 확인)
 *        exam = 학습지 지면 등급표(`FIGURE_SVG_PRINT_MM` · 각 연습 표식)
 *        new  = 라벨 기준 폭(`figureSvgLabelWidthMm` — 제품 함수 · 라벨 없으면 반복 단위 하한) · 칸 폭 86mm · 높이 120mm 상한
 *    - 래스터(`--raster` 일 때 · 참고): 연결 성분으로 대문자 높이를 어림하고(`rasterLabel.ts`) 지금 교재 폭
 *        min(원본 mm, 86) 에서의 높이를 잰다. 보기 그림(짝 > 0)은 뺀다.
 * ② 왜 이렇게 하나: 기준 ±15% 밖이 몇인지를 «원천 × 층 × 문항 유형»으로 보려고. 판정의 «참»은 제품 상수가
 *    아니라 3번 그림의 실측(2.46mm)이고, 엔진 쪽 셈은 제품 함수를 그대로 부른다(QA 점검표 §2-2 · §2-3).
 * ③ 무엇을 안 바꾸나: 아무것도. 운영 자료는 저장소 밖 파일만 읽고, 결과에는 문항 코드와 수만 적는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { measureRasterLabel } from "./rasterLabel";
import {
  MATHJAX_CAP_HEIGHT_EM,
  svgLabelSize,
} from "../../../src/lib/figure/figureLabelSize";
import {
  FIGURE_SVG_PRINT_MM,
  figureSvgAngleDrillWidthMm,
  figureSvgSize,
  figureSvgViewBox,
} from "../../../src/lib/figure/figureSvgFrame";
import {
  FIGURE_LABEL_CAP_MM,
  figureSvgLabelWidthMm,
} from "../../../src/lib/figurePrintSize";

/** 교재 한 단 폭(빠른 만들기 여백 18 + 13 · 단 사이 7 → (210 − 31 − 7) ÷ 2) */
export const COLUMN_MM = 86;
/** `.tb-problem-figure img{max-height:120mm}` */
export const MAX_HEIGHT_MM = 120;
const TOLERANCE = 0.15;

interface Row {
  problemCode: string;
  layer: string;
  questionType: string;
  source: "engine" | "raster";
  kind: string;
  /** 잴 수 없으면 까닭 */
  reason: string | null;
  emUnits?: number;
  viewBox?: [number, number];
  capPx?: number;
  ratio: { now?: number; exam?: number; new?: number };
  widthMm: { now?: number; exam?: number; new?: number };
  /** 새 규칙의 폭을 정한 것 — 라벨 · 반복 단위 하한 · 기본 글꼴 단위(`figureSvgLabelWidthMm`) */
  basis?: "label" | "unit" | "default";
  /** 새 규칙에서 칸 폭 · 높이 상한에 걸렸나 */
  capped?: "width" | "height" | null;
  hasFigureMark: boolean;
  choiceFigure: boolean;
}

function drawnScale(widthMm: number, w: number, h: number) {
  // 폭 widthMm 칸에 넣되 높이 120mm 를 넘으면 object-fit:contain 으로 줄인다
  const width = Math.min(widthMm, COLUMN_MM);
  const scale = Math.min(width / w, MAX_HEIGHT_MM / h);
  return {
    scale,
    capped:
      widthMm > COLUMN_MM
        ? "width"
        : width / w > MAX_HEIGHT_MM / h
          ? "height"
          : null,
  } as const;
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith("--"))!;
  const raster = args.includes("--raster");
  const outAt = args.indexOf("--out");
  const outDir = outAt >= 0 ? args[outAt + 1]! : "output/textbook-figure-size";
  const limitAt = args.indexOf("--limit");
  const limit = limitAt >= 0 ? Number(args[limitAt + 1]) : Infinity;
  mkdirSync(outDir, { recursive: true });

  const rows: Row[] = [];
  let read = 0;
  let bad = 0;
  for (const line of readFileSync(input, "utf8").split("\n")) {
    if (!line.startsWith("{")) continue;
    if (read >= limit) break;
    let r: Record<string, unknown>;
    try {
      r = JSON.parse(line);
    } catch {
      bad++;
      continue;
    }
    read++;
    const content = String(r.content ?? "");
    const base = {
      problemCode: String(r.problemCode),
      layer: String(r.layer),
      questionType: String(r.questionType ?? "없음"),
      hasFigureMark: content.includes("[그림]"),
    };
    const svg =
      typeof r.figureSvg === "string" && r.figureSvg !== ""
        ? r.figureSvg
        : null;
    if (svg) {
      const box = figureSvgViewBox(svg);
      const label = svgLabelSize(svg);
      const row: Row = {
        ...base,
        source: "engine",
        kind: label?.kind ?? "라벨 없음",
        reason: null,
        ratio: {},
        widthMm: {},
        choiceFigure: false,
      };
      if (!box) {
        row.reason = "viewBox 못 읽음";
        rows.push(row);
        continue;
      }
      row.viewBox = [box.width, box.height];
      const examMm =
        figureSvgAngleDrillWidthMm(svg) ??
        FIGURE_SVG_PRINT_MM[figureSvgSize(svg)];
      const now = drawnScale(COLUMN_MM, box.width, box.height);
      const exam = drawnScale(examMm, box.width, box.height);
      const target = figureSvgLabelWidthMm(svg)!;
      const next = drawnScale(target.widthMm, box.width, box.height);
      row.widthMm = {
        now: now.scale * box.width,
        exam: exam.scale * box.width,
        new: next.scale * box.width,
      };
      row.capped = next.capped;
      row.basis = target.basis;
      if (!label) row.reason = "라벨 없음";
      else {
        row.emUnits = label.emUnits;
        const cap = (scale: number) =>
          (label.emUnits * scale * MATHJAX_CAP_HEIGHT_EM) / FIGURE_LABEL_CAP_MM;
        row.ratio = {
          now: cap(now.scale),
          exam: cap(exam.scale),
          new: cap(next.scale),
        };
      }
      rows.push(row);
      continue;
    }
    const urls = (r.figureUrls as string[]) ?? [];
    const dims = (r.figureDims as number[]) ?? [];
    const mm = (r.figureSourceMm as number[]) ?? [];
    const choice = (r.figureChoiceIndex ?? r.choiceFigureIndex) as
      number[] | undefined;
    const row: Row = {
      ...base,
      source: "raster",
      kind: "래스터",
      reason: null,
      ratio: {},
      widthMm: {},
      choiceFigure: (choice ?? []).some((c) => c > 0),
    };
    if (!raster) {
      row.reason = "래스터 안 잼";
      rows.push(row);
      continue;
    }
    // 발문 그림(짝 0) 가운데 첫 장
    const at = urls.findIndex((_, i) => (choice?.[i] ?? 0) === 0);
    if (at < 0) {
      row.reason = "보기 그림만";
      rows.push(row);
      continue;
    }
    const sourceMm = mm[at];
    const w = dims[at * 2];
    const h = dims[at * 2 + 1];
    if (!sourceMm || !w || !h) {
      row.reason = "원본 mm · 치수 없음";
      rows.push(row);
      continue;
    }
    const measured = await measureRasterLabel(
      path.join("public", urls[at]!),
      sourceMm,
    );
    const widthNow = Math.min(sourceMm, COLUMN_MM);
    const scaleMmPerPx = Math.min(
      widthNow / measured.widthPx,
      (MAX_HEIGHT_MM / ((measured.heightPx * sourceMm) / measured.widthPx)) *
        (sourceMm / measured.widthPx),
    );
    row.widthMm = { now: scaleMmPerPx * measured.widthPx };
    if (measured.capPx === null) row.reason = measured.reason ?? "못 잼";
    else {
      row.capPx = measured.capPx;
      row.ratio = {
        now: (measured.capPx * scaleMmPerPx) / FIGURE_LABEL_CAP_MM,
      };
    }
    rows.push(row);
  }

  writeFileSync(
    path.join(outDir, "census.json"),
    JSON.stringify({ read, bad, rows }),
  );
  writeFileSync(path.join(outDir, "census.md"), summarize(rows, read, bad));
  console.log(summarize(rows, read, bad));
}

function quantile(sorted: number[], q: number) {
  if (sorted.length === 0) return NaN;
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at);
  const hi = Math.ceil(at);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (at - lo);
}

function line(
  label: string,
  values: number[],
  total: number,
  unmeasured: number,
) {
  const sorted = [...values].sort((a, b) => a - b);
  const out = sorted.filter((v) => Math.abs(v - 1) > TOLERANCE).length;
  const f = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : "-");
  return `| ${label} | ${total} | ${sorted.length} | ${unmeasured} | ${f(quantile(sorted, 0.1))} | ${f(quantile(sorted, 0.5))} | ${f(quantile(sorted, 0.9))} | ${out} (${sorted.length ? ((100 * out) / sorted.length).toFixed(1) : "-"}%) |`;
}

export function summarize(rows: Row[], read: number, bad: number): string {
  const out: string[] = [];
  out.push(`# 교재 그림 라벨 글자 크기 전수 — 기준 대비 비율`);
  out.push("");
  out.push(
    `읽은 줄 ${read} · 못 읽은 줄 ${bad} · 기준 대문자 높이 ${FIGURE_LABEL_CAP_MM}mm · ±${TOLERANCE * 100}% 밖 = |비율 − 1| > ${TOLERANCE}`,
  );
  out.push("");
  const header =
    "| 묶음 | 행 | 잰 행 | 못 잰 행 | 10% | 중앙 | 90% | ±15% 밖 |\n|---|---:|---:|---:|---:|---:|---:|---:|";
  for (const rule of ["now", "exam", "new"] as const) {
    const engine = rows.filter((r) => r.source === "engine");
    out.push(
      `## 엔진 SVG — 규칙 ${rule === "now" ? "지금 교재(칸 폭 86mm 로 늘어남)" : rule === "exam" ? "학습지 등급표(37 · 64 · 70 · 97mm)" : "새 규칙(라벨 기준 폭 · 칸 86mm · 높이 120mm 상한)"}`,
    );
    out.push("");
    out.push(header);
    const group = (label: string, list: Row[]) =>
      out.push(
        line(
          label,
          list.flatMap((r) =>
            r.ratio[rule] === undefined ? [] : [r.ratio[rule]!],
          ),
          list.length,
          list.filter((r) => r.ratio[rule] === undefined).length,
        ),
      );
    group("엔진 전체", engine);
    for (const layer of ["초등", "중1", "중2", "중3", "고등"]) {
      const inLayer = engine.filter((r) => r.layer === layer);
      if (inLayer.length === 0) continue;
      group(`${layer}`, inLayer);
      for (const q of ["객관식", "단답형", "서술형"]) {
        const list = inLayer.filter((r) => r.questionType === q);
        if (list.length) group(`${layer} · ${q}`, list);
      }
    }
    for (const kind of ["mathjax", "text", "mixed"])
      group(
        `라벨 ${kind}`,
        engine.filter((r) => r.kind === kind),
      );
    out.push("");
  }
  const raster = rows.filter((r) => r.source === "raster");
  if (raster.some((r) => r.ratio.now !== undefined)) {
    out.push("## 래스터(참고 · 지금 교재 폭 min(원본 mm, 86))");
    out.push("");
    out.push(header);
    const group = (label: string, list: Row[]) =>
      out.push(
        line(
          label,
          list.flatMap((r) => (r.ratio.now === undefined ? [] : [r.ratio.now])),
          list.length,
          list.filter((r) => r.ratio.now === undefined).length,
        ),
      );
    group("래스터 전체", raster);
    for (const layer of ["중1", "중2", "고등"]) {
      const inLayer = raster.filter((r) => r.layer === layer);
      if (inLayer.length === 0) continue;
      group(layer, inLayer);
      for (const q of ["객관식", "단답형", "서술형"]) {
        const list = inLayer.filter((r) => r.questionType === q);
        if (list.length) group(`${layer} · ${q}`, list);
      }
    }
    out.push("");
  }
  out.push("## 못 잰 행 — 까닭별");
  out.push("");
  const reasons = new Map<string, number>();
  for (const r of rows)
    if (r.reason)
      reasons.set(
        `${r.source} · ${r.reason}`,
        (reasons.get(`${r.source} · ${r.reason}`) ?? 0) + 1,
      );
  for (const [k, v] of [...reasons].sort((a, b) => b[1] - a[1]))
    out.push(`- ${k}: ${v}`);
  out.push("");
  const engine = rows.filter(
    (r) => r.source === "engine" && r.widthMm.new !== undefined,
  );
  const widths = engine.map((r) => r.widthMm.new!).sort((a, b) => a - b);
  out.push("## 새 규칙의 폭");
  out.push("");
  out.push(
    `- 폭(mm) 10% ${quantile(widths, 0.1).toFixed(1)} · 중앙 ${quantile(widths, 0.5).toFixed(1)} · 90% ${quantile(widths, 0.9).toFixed(1)} · 최소 ${widths[0]?.toFixed(1)} · 최대 ${widths.at(-1)?.toFixed(1)}`,
  );
  out.push(
    `- 칸 폭 86mm 상한에 걸림 ${engine.filter((r) => r.capped === "width").length} · 높이 120mm 상한에 걸림 ${engine.filter((r) => r.capped === "height").length}`,
  );
  out.push(
    `- 20mm 미만 ${widths.filter((w) => w < 20).length} · 40mm 이하 ${widths.filter((w) => w <= 40).length}`,
  );
  out.push(
    `- 라벨 없음 ${engine.filter((r) => r.reason === "라벨 없음").length} — 반복 단위 하한이 폭을 정함 ${engine.filter((r) => r.basis === "unit").length} · 기본 글꼴 단위 ${engine.filter((r) => r.basis === "default").length} (갈래별은 \`measure-unit.ts\`)`,
  );
  out.push("");
  out.push("## 발문의 «[그림]» 글자");
  out.push("");
  for (const source of ["engine", "raster"] as const)
    out.push(
      `- ${source}: ${rows.filter((r) => r.source === source && r.hasFigureMark).length} / ${rows.filter((r) => r.source === source).length}`,
    );
  return out.join("\n");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
