/**
 * **라벨 없는 엔진 그림 — 갈래별 반복 단위 · 교재 크기 · 빠짐 전수**(2026-12-17 · fig-size 2차).
 *
 *   npx tsx scripts/qa/textbook-figure-size/measure-unit.ts <figure-problems.jsonl> [--out DIR]
 *
 * ① 무엇을 하나: 라벨이 없는 엔진 SVG 마다
 *    - 갈래(보고용 — 단원 코드 + 찾은 단위 꼴): 쌓기나무 · 입체 · 전개도 · 모눈 · 띠 · 무늬 · 원 · 원뿔 · 구 · 한 도형 · 선.
 *      수직선 · 그래프는 라벨 없는 그림에 0장이다(눈금 수가 라벨이라 라벨 규칙을 탄다).
 *    - 반복 단위(`svgRepeatedUnit` — 제품 함수)의 종이 위 mm 를 세 규칙에서: 기본 글꼴 단위 13(1차) · 학습지 등급표 · 새 규칙.
 *    - 새 규칙의 폭(`textbookSvgFigureWidthMm` — 제품 함수)과 칸 판 빠짐(글 폭 81 · 54 — `slotEstimate.ts`).
 * ② 왜: 리드 «라벨 없는 그림은 그림 안 반복 단위로 잰다 · 갈래별 크기 분포 · 빠짐 수를 보고서에».
 * ③ 아무것도 안 바꾼다. 운영 자료는 저장소 밖 파일만 읽고, 결과에는 문항 코드와 수만 적는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { svgLabelSize } from "../../../src/lib/figure/figureLabelSize";
import {
  FIGURE_SVG_PRINT_MM,
  figureSvgAngleDrillWidthMm,
  figureSvgSize,
  figureSvgViewBox,
} from "../../../src/lib/figure/figureSvgFrame";
import {
  FIGURE_LABEL_EM_MM,
  FIGURE_SVG_DEFAULT_LABEL_UNITS,
  figureSvgLabelWidthMm,
} from "../../../src/lib/figurePrintSize";
import { textbookSvgFigureWidthMm } from "../../../src/lib/textbook/render/figureWidth";
import { estimateSlot, type CensusRow } from "./slotEstimate";
import { BRANCHES, branchOf, type Branch } from "./unitBranch";

type Item = {
  code: string;
  layer: string;
  branch: Branch;
  unitKind: string;
  unitOld?: number;
  unitExam?: number;
  unitNew?: number;
  widthOld: number;
  widthNew: number;
  basis: string;
  ex81: string | null;
  ex54: string | null;
};

const q = (v: number[], f: number) => {
  if (!v.length) return "-";
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(f * s.length))]!.toFixed(1);
};

function main() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith("--"))!;
  const outAt = args.indexOf("--out");
  const outDir =
    outAt >= 0 ? args[outAt + 1]! : "output/textbook-figure-size/unit-census";
  mkdirSync(outDir, { recursive: true });
  const items: Item[] = [];
  let engine = 0;
  for (const line of readFileSync(input, "utf8").split("\n")) {
    if (!line.startsWith("{")) continue;
    const row = JSON.parse(line) as CensusRow;
    const svg = row.figureSvg;
    if (!svg) continue;
    engine++;
    if (svgLabelSize(svg)) continue;
    const box = figureSvgViewBox(svg);
    const width = textbookSvgFigureWidthMm(svg);
    const label = figureSvgLabelWidthMm(svg);
    if (!box || width === null || !label) continue;
    const unit = label.unit;
    const widthOld =
      (box.width * FIGURE_LABEL_EM_MM) / FIGURE_SVG_DEFAULT_LABEL_UNITS;
    const exam =
      figureSvgAngleDrillWidthMm(svg) ??
      FIGURE_SVG_PRINT_MM[figureSvgSize(svg)];
    const mm = (w: number) => (unit ? (w * unit.unit) / box.width : undefined);
    const height = (width * box.height) / box.width;
    items.push({
      code: row.problemCode,
      layer: row.layer,
      branch: branchOf(row.problemCode, svg, unit),
      unitKind: unit?.kind ?? "없음",
      unitOld: mm(widthOld),
      unitExam: mm(exam),
      unitNew: mm(width),
      widthOld,
      widthNew: width,
      basis: label.basis,
      ex81: estimateSlot(row, width, height, 81).exclusion,
      ex54: estimateSlot(row, width, height, 54).exclusion,
    });
  }

  const out: string[] = [
    "# 라벨 없는 엔진 그림 — 갈래별 반복 단위 · 교재 크기 · 빠짐 (fig-size 2026-12-17 2차)",
    "",
    `엔진 그림 ${engine} · 라벨 없음 ${items.length}. 폭 = max(기본 글꼴 단위 13 의 폭, 반복 단위가 하한이 되는 폭) — 단위를 못 찾으면 기본 폭.`,
    "단위 mm 는 «찾은 단위가 종이에서 몇 mm 인가»(p10 / 중앙 / p90). 빠짐은 칸 판 판정(`textbookFigureExclusion` · 높이는 어림).",
    "",
    "## 갈래별",
    "",
    "| 갈래 | 그림 | 단위 찾음(꼴) | 단위 mm — 1차(기본 13) | 학습지 등급표 | 새 규칙 | 하한이 키움 | 새 폭 mm p10 / 중앙 / p90 / 최대 | 1차 폭 중앙 | 빠짐 81(폭 · 두 칸) | 빠짐 54 |",
    "|---|---:|---|---|---|---|---:|---|---:|---|---|",
  ];
  const tri = (v: (number | undefined)[]) => {
    const n = v.filter((x): x is number => x !== undefined);
    return n.length ? `${q(n, 0.1)} / ${q(n, 0.5)} / ${q(n, 0.9)}` : "-";
  };
  for (const b of [...BRANCHES, "전체"] as const) {
    const list = b === "전체" ? items : items.filter((i) => i.branch === b);
    if (!list.length) continue;
    const kinds = new Map<string, number>();
    for (const i of list)
      kinds.set(i.unitKind, (kinds.get(i.unitKind) ?? 0) + 1);
    const w = list.map((i) => i.widthNew);
    const cnt = (k: "ex81" | "ex54", v: string) =>
      list.filter((i) => i[k] === v).length;
    out.push(
      `| ${b} | ${list.length} | ${[...kinds].map(([k, n]) => `${k} ${n}`).join(" · ")} | ${tri(list.map((i) => i.unitOld))} | ${tri(list.map((i) => i.unitExam))} | ${tri(list.map((i) => i.unitNew))} | ${list.filter((i) => i.basis === "unit").length} | ${q(w, 0.1)} / ${q(w, 0.5)} / ${q(w, 0.9)} / ${Math.max(...w).toFixed(1)} | ${q(
        list.map((i) => i.widthOld),
        0.5,
      )} | ${cnt("ex81", "폭 초과")} · ${cnt("ex81", "두 칸 초과")} | ${cnt("ex54", "폭 초과")} · ${cnt("ex54", "두 칸 초과")} |`,
    );
  }
  out.push("", "## 단원별(갈래 · 단위 꼴 · 새 단위 mm 중앙 · 새 폭 중앙)", "");
  const units = new Map<string, Item[]>();
  for (const i of items)
    units.set(i.code.slice(0, 6), [
      ...(units.get(i.code.slice(0, 6)) ?? []),
      i,
    ]);
  out.push(
    "| 단원 | 갈래 | 그림 | 단위 찾음 | 단위 mm 1차 → 새 | 하한이 키움 | 새 폭 중앙(1차) |",
    "|---|---|---:|---:|---|---:|---|",
  );
  for (const [u, list] of [...units].sort((a, b) => a[0].localeCompare(b[0]))) {
    const found = list.filter((i) => i.unitKind !== "없음");
    out.push(
      `| ${u} | ${[...new Set(list.map((i) => i.branch))].join(" · ")} | ${list.length} | ${found.length} | ${
        found.length
          ? `${q(
              found.map((i) => i.unitOld!),
              0.5,
            )} → ${q(
              found.map((i) => i.unitNew!),
              0.5,
            )}`
          : "-"
      } | ${list.filter((i) => i.basis === "unit").length} | ${q(
        list.map((i) => i.widthNew),
        0.5,
      )} (${q(
        list.map((i) => i.widthOld),
        0.5,
      )}) |`,
    );
  }
  const ex = items.filter((i) => i.ex81);
  out.push(
    "",
    `빠짐(글 폭 81) ${ex.length}: ${
      ex
        .slice(0, 20)
        .map((i) => `${i.code}(${i.ex81})`)
        .join(" ") || "없음"
    }`,
  );
  writeFileSync(path.join(outDir, "unit-census.md"), out.join("\n") + "\n");
  writeFileSync(path.join(outDir, "unit-census.json"), JSON.stringify(items));
  console.log(out.join("\n"));
}

main();
