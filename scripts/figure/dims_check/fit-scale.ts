/**
 * `_scale:"fit"` 이 닿을 배율을 치수 · 지시 화살표 없이 미리 구한다(조사용).
 * 치수가 거절되는 요청문은 `fit` 이 배율을 못 맞춰, 거절 사유를 재는 배율과 실제로 그릴 배율이
 * 갈린다. 여기서 구한 숫자를 확인용 요청문의 `_scale` 로 박는다.
 *
 *   npx tsx scripts/figure/dims_check/fit-scale.ts <check 폴더> <코드/f<n>>…
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";
import { FIGURE_LABEL_CAP_MM } from "../../../src/lib/figurePrintSize";
import { figureMetaOf } from "../../qa/scan-redraw/batchFormat";

const FIT_RATIO = FIGURE_LABEL_CAP_MM / 2.12; // render.ts 와 같은 값

function scaled(spec: Record<string, unknown>, k: number) {
  const out: Record<string, unknown> = { ...spec };
  delete out._scale;
  delete out.dimensions;
  delete out.leaders;
  const r = (v: number) => Math.round(v * k * 1e6) / 1e6;
  const pts: Record<string, unknown> = {};
  for (const [n, p] of Object.entries((spec.points ?? {}) as Record<string, unknown>)) {
    if (Array.isArray(p)) pts[n] = [r(p[0]), r(p[1])];
    else if (p && typeof p === "object" && "x" in p && "y" in p)
      pts[n] = { ...p, x: r((p as { x: number }).x), y: r((p as { y: number }).y) };
    else pts[n] = p;
  }
  out.points = pts;
  const circles = (spec.circles ?? {}) as Record<string, { radius?: number }>;
  out.circles = Object.fromEntries(
    Object.entries(circles).map(([n, c]) => [
      n,
      typeof c.radius === "number" ? { ...c, radius: r(c.radius) } : c,
    ]),
  );
  return out;
}

async function main() {
  const [root, ...keys] = process.argv.slice(2);
  const batch = JSON.parse(readFileSync(path.join(root!, "batch.json"), "utf8")).items as {
    problemCode: string;
    figureSourceMm: number[];
  }[];
  const result: Record<string, number> = {};
  for (const key of keys) {
    const [code, fig] = key.split("/");
    const n = Number(fig!.slice(1));
    const spec = JSON.parse(
      readFileSync(path.join(root!, "items", code!, `${fig}.before.json`), "utf8"),
    );
    const item = batch.find((i) => i.problemCode === code)!;
    const target = (item.figureSourceMm[n] ?? item.figureSourceMm[0] ?? 40) * FIT_RATIO;
    let k = 1;
    for (let round = 0; round < 4; round += 1) {
      const res = await renderFigureSpec(scaled(spec, k), { strict: true });
      if (!res.ok) break;
      const mm = figureMetaOf(res.svg)?.newMm ?? 0;
      if (!mm || Math.abs(mm - target) / target < 0.04) break;
      k *= target / mm;
    }
    result[key] = Math.round(k * 1e6) / 1e6;
  }
  const out = path.join(root!, "fit-scales.json");
  let prev: Record<string, number> = {};
  try {
    prev = JSON.parse(readFileSync(out, "utf8"));
  } catch {
    /* 처음 */
  }
  writeFileSync(out, JSON.stringify({ ...prev, ...result }, null, 1));
  console.log(result);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
