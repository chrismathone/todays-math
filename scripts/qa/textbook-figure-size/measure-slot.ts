/**
 * 교재 칸 판 — «교재에서 빠질 엔진 문항» 전수 · 객관식 그림 자리 분포(2026-12-17 · fig-size).
 *
 *   npx tsx scripts/qa/textbook-figure-size/measure-slot.ts <figure-problems.jsonl> [--out DIR]
 *
 * 제품 함수를 그대로 쓴다 — 폭 `textbookSvgFigureWidthMm`(기준 `FIGURE_LABEL_CAP_MM`) · 자리 `textbookFigurePlace` ·
 * 뺄 문항 `textbookFigureExclusion`. 그림은 줄이지 않는다(원장님 «너무 큰 그림은 억지로 넣지 마»). 높이 어림은 `slotEstimate.ts`.
 * - 기준 둘: 2.46mm(대문자끼리 · 확정) · 2.21mm(slot-wire 의 덩어리 중앙값 — 견줌용). 라벨 · 기본 폭은 기준에 비례하고
 *   라벨 없는 그림의 반복 단위 하한(`FIGURE_UNIT_FLOOR_MM`)은 글자와 무관해 그대로다(`figureWidthAtCap`).
 * - 글 폭 둘: 81mm(칸 글 폭) · 59mm(운영 판 반 단 86mm 에서 문항 QR 24 + 사이 3 을 뺀 글 폭 — 옛 쪽 흐름 판 참고).
 * - 자리는 ① 보기 오른쪽 · ③ 아래 둘뿐이다(② 오른쪽 40mm 열은 독립 검수 12-17 로 걷었다 — 표에 ② 칸이 없다).
 * - «두 칸 초과»는 **어림**이다 — 문항 높이 = 머리 줄 + 발문 줄 + 보기 줄 + 그림(① 이면 보기와 나란히 · ③ 이면 쌓는다).
 *   줄 수는 표시 폭 × 한 칸 폭(보기 어림과 같은 2.27mm) ÷ 글 폭, 줄 높이는 아래 상수. 칸 판은 브라우저로 잰 높이로 다시 판다.
 * 운영 데이터 — 결과에는 수와 문항 코드만.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { FIGURE_LABEL_CAP_MM } from "../../../src/lib/figurePrintSize";
import { figureSvgViewBox } from "../../../src/lib/figure/figureSvgFrame";
import {
  HEAD_MM,
  LINE_MM,
  estimateSlot as estimate,
  figureWidthAtCap,
  type CensusRow as Row,
} from "./slotEstimate";

const BASES = [
  { key: "2.46", cap: FIGURE_LABEL_CAP_MM },
  { key: "2.21", cap: 2.21 },
] as const;
const TEXTS = [81, 59] as const;

function main() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith("--"))!;
  const outAt = args.indexOf("--out");
  const outDir =
    outAt >= 0 ? args[outAt + 1]! : "output/textbook-figure-size/slot-census";
  mkdirSync(outDir, { recursive: true });

  type Tally = {
    rows: number;
    width: number;
    height: number;
    places: Record<string, number>;
    widthCodes: string[];
    heightCodes: string[];
  };
  const tally = new Map<string, Tally>();
  const get = (key: string) => {
    let t = tally.get(key);
    if (!t)
      tally.set(
        key,
        (t = {
          rows: 0,
          width: 0,
          height: 0,
          places: {},
          widthCodes: [],
          heightCodes: [],
        }),
      );
    return t;
  };
  let engine = 0;
  let unknown = 0;
  const tall: number[] = [];
  for (const line of readFileSync(input, "utf8").split("\n")) {
    if (!line.startsWith("{")) continue;
    const row = JSON.parse(line) as Row;
    if (!row.figureSvg) continue;
    engine++;
    const base = figureWidthAtCap(row.figureSvg, FIGURE_LABEL_CAP_MM);
    const box = figureSvgViewBox(row.figureSvg);
    if (base === null || !box) {
      unknown++;
      continue;
    }
    tall.push((base * box.height) / box.width);
    for (const b of BASES)
      for (const textMm of TEXTS) {
        const width = figureWidthAtCap(row.figureSvg, b.cap)!;
        const height = (width * box.height) / box.width;
        const r = estimate(row, width, height, textMm);
        for (const key of [
          `${b.key}|${textMm}|전체`,
          `${b.key}|${textMm}|${row.layer}`,
          `${b.key}|${textMm}|${row.layer} · ${row.questionType}`,
        ]) {
          const t = get(key);
          t.rows++;
          if (r.exclusion === "폭 초과") {
            t.width++;
            if (key.endsWith("전체") && t.widthCodes.length < 20)
              t.widthCodes.push(row.problemCode);
          } else if (r.exclusion === "두 칸 초과") {
            t.height++;
            if (key.endsWith("전체") && t.heightCodes.length < 20)
              t.heightCodes.push(row.problemCode);
          } else if (row.questionType === "객관식")
            t.places[r.place] = (t.places[r.place] ?? 0) + 1;
        }
      }
  }

  const groups = [
    ...new Set([...tally.keys()].map((k) => k.split("|")[2]!)),
  ].sort((a, b) =>
    a === "전체" ? -1 : b === "전체" ? 1 : a.localeCompare(b, "ko"),
  );
  const pct = (n: number, d: number) =>
    d ? `${n} (${((100 * n) / d).toFixed(1)}%)` : "0";
  const out: string[] = [
    "# 교재 칸 판 — 빠질 엔진 문항 · 객관식 그림 자리 (fig-size 2026-12-17)",
    "",
    `엔진 그림 문항 ${engine} · 폭을 못 셈 ${unknown}(루트 width 가 있거나 viewBox 없음). 그림은 줄이지 않는다.`,
    `«두 칸 초과»는 어림(머리 ${HEAD_MM}mm + 줄 ${LINE_MM}mm × 줄 수 + 그림) — 칸 판은 브라우저 실측으로 다시 판다.`,
    "",
  ];
  for (const b of BASES)
    for (const textMm of TEXTS) {
      out.push(
        `## 기준 ${b.key}mm · 글 폭 ${textMm}mm`,
        "",
        "| 갈래 | 문항 | 폭 초과 | 두 칸 초과(어림) | 빠짐 합 | 객관식 ① 보기 오른쪽 | ③ 아래 |",
        "|---|---:|---:|---:|---:|---:|---:|",
      );
      for (const g of groups) {
        const t = tally.get(`${b.key}|${textMm}|${g}`);
        if (!t) continue;
        out.push(
          `| ${g} | ${t.rows} | ${t.width} | ${t.height} | ${pct(t.width + t.height, t.rows)} | ${t.places["choices-right"] ?? 0} | ${t.places.below ?? 0} |`,
        );
      }
      const all = tally.get(`${b.key}|${textMm}|전체`)!;
      out.push(
        "",
        `- 폭 초과 예(앞 20): ${all.widthCodes.join(" ")}`,
        `- 두 칸 초과 예(앞 20): ${all.heightCodes.join(" ") || "없음"}`,
        "",
      );
    }
  tall.sort((a, b) => a - b);
  out.push(
    `그림 높이(기준 2.46): 중앙 ${tall[Math.floor(tall.length / 2)]!.toFixed(1)}mm · p99 ${tall[Math.floor(tall.length * 0.99)]!.toFixed(1)}mm · 최대 ${tall.at(-1)!.toFixed(1)}mm · 120mm 넘는 그림 ${tall.filter((h) => h > 120).length}`,
  );
  writeFileSync(path.join(outDir, "slot-census.md"), out.join("\n") + "\n");
  writeFileSync(
    path.join(outDir, "slot-census.json"),
    JSON.stringify(
      { engine, unknown, tally: Object.fromEntries(tally) },
      null,
      1,
    ),
  );
  console.log(out.join("\n"));
}

main();
