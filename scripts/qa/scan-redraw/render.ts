/**
 * 스캔 그림 재작도 시범 — 요청문(엔진 스펙) → 조판된 SVG → **원본과 같은 축척의 나란히 PNG**.
 *
 *   npx tsx scripts/qa/scan-redraw/render.ts <작업 폴더 | 묶음 폴더> [문항 코드…]
 *   npx tsx scripts/qa/scan-redraw/render.ts <작업 폴더 | 묶음 폴더> --meta-only [문항 코드…]
 *
 * 작업 폴더(`output/scan-redraw-pilot` — `sample.json`) 또는 묶음 폴더(`batch.json` — `batchFormat.ts`)의
 * `items/<문항 코드>/f<n>.json` 을 하나씩 그린다:
 * - `f<n>.svg` — 제품 경로 그대로(`renderFigureSpec` · MathJax 조판). `strict` 라 치수를 몰래 빼지 않는다.
 * - `f<n>.meta.json` — 그 SVG 의 sha256(전체) · viewBox · 인쇄 mm — 판정 · 싣는 도구(`apply.ts`)가 읽는다.
 * - `f<n>.png` — 새 그림을 **기준 글자 크기**로 인쇄했을 때의 크기로 래스터(1mm = PX_PER_MM 화소).
 * - `pair-f<n>.png` — 왼쪽 원본(조사본의 `figureSourceMm` 폭) | 오른쪽 새 그림(기준 글자 크기 폭), 같은 축척.
 * - 실패는 `f<n>.error.txt`.
 * `--meta-only` 는 이미 그린 SVG 에서 meta 만 새로 쓴다. SVG 바이트와 검수 해시는 유지한다.
 *
 * ## 기준 글자 크기 (원장님 2026-12-17 «J20505-A74-001(3번) 정도가 딱 맞음»)
 *
 * 그 그림(래스터 494 px · 원본 41.91 mm)의 대문자 높이가 27 px 다(그림크기 작업자의
 * `rasterLabel.ts` 로 잰 값과 같은 자). 27/494 × 41.91 = 2.29 mm, MathJax 대문자 높이 0.683 em 으로
 * 나누면 **라벨 글꼴 3.35 mm**. 새 그림의 인쇄 폭 = viewBox 폭 × (3.35 mm ÷ 그 그림의 라벨 글꼴 단위).
 * 2026-12-17 그림크기 작업이 기준을 **대문자 2.46 mm**(`FIGURE_LABEL_CAP_MM` — 작업 폴더 fig-size 의
 * `src/lib/figurePrintSize.ts`)로 확정했다 — 이 도구도 그 값을 쓴다(처음 잰 2.29 mm 는 기록으로만 남긴다).
 * 기준이 바뀌어도 `_scale:"fit"` 의 SVG 모양은 같고 인쇄 mm 만 같은 비로 바뀐다(목표 폭도 같은 기준으로 잡으므로).
 * 인쇄 mm 는 **기록**이다 — 다시 그린 스캔 문항은 교재에 안 들어가고(교재는 엔진 문항만) 문제은행 학습지에만 쓰여
 * 인쇄 때 70 mm 상한(`figurePrintWidthMm`)을 탄다. 1단계의 «칸 글 폭 81 mm 초과는 교재에서 빠짐»은 2단계에서 걷었다.
 *
 * ⚠️ 읽기만 한다 — DB · 공용 버킷 · `public/` 에 쓰지 않는다. 출력은 `output/`(git 밖)에만.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";
import { FIGURE_LABEL_CAP_MM } from "../../../src/lib/figurePrintSize";

import { figureMetaOf } from "./batchFormat";

/** 처음 잰 값 — (27 / 494) × 41.91 = 2.29 mm. 지금은 그림크기 작업의 확정값(`FIGURE_LABEL_CAP_MM`)을 쓴다. */
export const MEASURED_CAP_MM = (27 / 494) * 41.91;
/** 1단계의 칸 글 폭(기록) — 2단계에서 판정에서 걷었다. */
export const COLUMN_MM = 81;
const PX_PER_MM = 12;
/**
 * `_scale:"fit"` 의 목표 폭 = 원본 인쇄 폭 × 이 비. 표본 130장의 원본 대문자 높이 중앙값이 2.12 mm,
 * 기준이 `FIGURE_LABEL_CAP_MM` 라 «글자를 기준으로 키운 만큼 그림도 키운다».
 * 🔴 인쇄 폭 자체는 여기서 셈하지 않는다 — `figureMetaOf`(지면 함수 `figureSvgLabelWidthMm`) 하나.
 */
const FIT_RATIO = FIGURE_LABEL_CAP_MM / 2.12;

/**
 * `_scale` — v2 요청문의 날 좌표(점 · 원의 반지름)에 곱할 배율. 원본 그림(나란히 시트의 1mm = 12px)에서
 * 읽은 좌표를 그대로 적고, 배율로 «원본의 도형 ÷ 글자 비»를 지킨다. `"auto"` 면 원본의 대문자 높이
 * (시트 화소)로 정한다: 엔진 대문자 11.47 단위(16.8 × 0.683) ÷ 원본 대문자 높이.
 * 그려지는 요청문은 `f<n>.final.json` 으로 남긴다(이것이 엔진에 들어간 요청문이다).
 */
function scaleSpec(
  spec: Record<string, unknown>,
  sheetCap: number | null,
  factor: number | "auto" | null,
) {
  if (factor === null) return spec;
  const k = factor === "auto" ? (sheetCap ? 11.47 / sheetCap : 0.5) : factor;
  const out: Record<string, unknown> = { ...spec };
  delete out._scale;
  const round = (v: number) => Math.round(v * k * 1e6) / 1e6;
  const points = out.points as Record<string, unknown> | undefined;
  if (points) {
    const next: Record<string, unknown> = {};
    for (const [name, p] of Object.entries(points)) {
      if (Array.isArray(p)) next[name] = [round(p[0]), round(p[1])];
      else if (p && typeof p === "object" && "x" in p && "y" in p)
        next[name] = {
          ...p,
          x: round((p as { x: number }).x),
          y: round((p as { y: number }).y),
        };
      else next[name] = p;
    }
    out.points = next;
  }
  const circles = out.circles as
    Record<string, { radius?: number }> | undefined;
  if (circles) {
    const next: Record<string, unknown> = {};
    for (const [name, c] of Object.entries(circles))
      next[name] =
        typeof c.radius === "number" ? { ...c, radius: round(c.radius) } : c;
    out.circles = next;
  }
  return out;
}

export async function pair(
  original: string,
  originalMm: number,
  svg: string,
  newMm: number,
  title: string,
): Promise<Buffer> {
  const ow = Math.max(1, Math.round(originalMm * PX_PER_MM));
  const left = await sharp(original)
    .flatten({ background: "#ffffff" })
    .resize({ width: ow })
    .png()
    .toBuffer();
  const lm = await sharp(left).metadata();
  const nw = Math.max(1, Math.round(newMm * PX_PER_MM));
  const right = await sharp(Buffer.from(svg), { density: 600 })
    .resize({ width: nw })
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer();
  const rm = await sharp(right).metadata();
  const gap = 40;
  const head = 34;
  const w = lm.width! + gap + rm.width! + 24;
  const h = head + Math.max(lm.height!, rm.height!) + 16;
  const overlay = Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">` +
      `<text x="12" y="22" font-size="16" font-family="sans-serif" fill="#333">${title}</text>` +
      `<line x1="${12 + lm.width! + gap / 2}" y1="${head}" x2="${12 + lm.width! + gap / 2}" y2="${h - 8}" stroke="#bbb" stroke-width="1"/>` +
      `</svg>`,
  );
  return sharp({
    create: { width: w, height: h, channels: 3, background: "#ffffff" },
  })
    .composite([
      { input: left, left: 12, top: head },
      { input: right, left: 12 + lm.width! + gap, top: head },
      { input: overlay, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
}

function writeFigureMeta(dir: string, name: string, svg: string) {
  const meta = figureMetaOf(svg);
  if (!meta)
    throw new Error(`인쇄 폭을 잴 수 없다: ${path.join(dir, `${name}.svg`)}`);
  writeFileSync(
    path.join(dir, `${name}.meta.json`),
    JSON.stringify(meta) + "\n",
  );
  return meta;
}

async function main() {
  const args = process.argv.slice(2);
  const metaOnly = args.includes("--meta-only");
  const [root, ...only] = args.filter((arg) => arg !== "--meta-only");
  if (!root)
    throw new Error("사용: render.ts <작업 폴더> [--meta-only] [문항 코드…]");
  const batchFile = path.join(root, "batch.json");
  const sample = (
    existsSync(batchFile)
      ? JSON.parse(readFileSync(batchFile, "utf8")).items
      : JSON.parse(readFileSync(path.join(root, "sample.json"), "utf8"))
  ) as {
    problemCode: string;
    figureUrls: string[];
    figureSourceMm: number[];
  }[];
  const byCode = new Map(sample.map((s) => [s.problemCode, s]));
  const capsFile = path.join(root, "orig-caps.json");
  const caps: Record<string, { sheetCap: number | null }> = existsSync(capsFile)
    ? JSON.parse(readFileSync(capsFile, "utf8"))
    : {};
  const codes = only.length > 0 ? only : [...byCode.keys()];
  const summary: Record<string, unknown>[] = [];
  for (const code of codes) {
    const item = byCode.get(code);
    const dir = path.join(root, "items", code);
    if (!item || !existsSync(dir)) continue;
    if (metaOnly) {
      for (const file of readdirSync(dir).filter((f) =>
        /^f\d+\.svg$/.test(f),
      )) {
        const name = path.basename(file, ".svg");
        const svg = readFileSync(path.join(dir, file), "utf8");
        const meta = writeFigureMeta(dir, name, svg);
        console.log(`${code} ${name}: ${meta.newMm.toFixed(2)} mm`);
      }
      continue;
    }
    const specs = readdirSync(dir)
      .filter((f) => /^f\d+\.json$/.test(f))
      .sort();
    for (const file of specs) {
      const n = Number(/^f(\d+)\.json$/.exec(file)![1]);
      const raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
      const originalMm = item.figureSourceMm[n] ?? item.figureSourceMm[0] ?? 40;
      const started = Date.now();
      // `_scale:"fit"` — 원본 인쇄 폭 × FIT_RATIO 에 닿도록 날 좌표 배율을 두세 번 고쳐 그린다.
      let k: number | "auto" | null =
        raw._scale === "fit"
          ? 1
          : raw._scale === undefined
            ? null
            : raw._scale === "auto"
              ? "auto"
              : Number(raw._scale);
      let spec = scaleSpec(raw, caps[`${code}#${n}`]?.sheetCap ?? null, k);
      let result = await renderFigureSpec(spec, { strict: true });
      if (raw._scale === "fit") {
        for (let round = 0; round < 3 && result.ok; round += 1) {
          const mm0 = figureMetaOf(result.svg)?.newMm ?? 0;
          const target = originalMm * FIT_RATIO;
          if (!mm0 || Math.abs(mm0 - target) / target < 0.04) break;
          k = (k as number) * (target / mm0);
          spec = scaleSpec(raw, null, k);
          result = await renderFigureSpec(spec, { strict: true });
        }
      }
      writeFileSync(path.join(dir, `f${n}.final.json`), JSON.stringify(spec));
      const ms = Date.now() - started;
      const errFile = path.join(dir, `f${n}.error.txt`);
      if (!result.ok) {
        writeFileSync(errFile, result.error + "\n");
        summary.push({ code, n, ok: false, error: result.error });
        console.log(`✗ ${code} f${n}: ${result.error}`);
        continue;
      }
      if (existsSync(errFile)) writeFileSync(errFile, "");
      writeFileSync(path.join(dir, `f${n}.svg`), result.svg);
      const {
        labelUnits: units,
        newMm,
        viewBox,
      } = writeFigureMeta(dir, `f${n}`, result.svg);
      const original = path.join("public", item.figureUrls[n]!);
      const png = await pair(
        original,
        originalMm,
        result.svg,
        newMm,
        `${code} f${n}  original ${originalMm.toFixed(1)}mm | engine ${newMm.toFixed(1)}mm (label ${units}u)`,
      );
      writeFileSync(path.join(dir, `pair-f${n}.png`), png);
      summary.push({
        code,
        n,
        ok: true,
        ms,
        labelUnits: units,
        viewBox,
        newMm: Math.round(newMm * 10) / 10,
        originalMm,
      });
      console.log(
        `✓ ${code} f${n}: ${ms}ms · 라벨 ${units}u · 새 ${newMm.toFixed(1)}mm / 원본 ${originalMm}mm`,
      );
    }
  }
  if (metaOnly) return;
  const out = path.join(root, `render-log-${Date.now()}.json`);
  writeFileSync(out, JSON.stringify(summary, null, 1));
}

if (process.argv[1] && /render\.ts$/.test(process.argv[1])) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
