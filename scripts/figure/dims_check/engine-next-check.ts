/**
 * 엔진 다음 일(engine-next) 견줌 — 스캔 다시 그리기 묶음의 요청문을 **읽기만** 해서 고친 칸으로 다시 그리고
 * 원본과 나란히 PNG 를 낸다. 묶음 폴더에는 쓰지 않는다.
 *
 *   npx tsx scripts/figure/dims_check/engine-next-check.ts <cases.json> <출력 폴더>
 *
 * cases.json: [{ "batch": "b0016", "code": "J20502-A38-001", "n": 0, "item": 1,
 *               "edit": { "dimensions": { "dAE": { "label_at": "on", "bow": null } } }, "note": "…" }]
 * edit 는 요청문에 깊게 덧씌운다(null 은 그 칸을 지운다).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";

const SCAN = "/Users/bagsoseon/orca/workspaces/todays-math/scan-redraw";

type Case = { batch: string; code: string; n: number; item: number; edit?: unknown; note?: string };

function merge(base: unknown, edit: unknown): unknown {
  if (edit === undefined) return base;
  if (edit === null || typeof edit !== "object" || Array.isArray(edit)) return edit;
  const out: Record<string, unknown> =
    base && typeof base === "object" && !Array.isArray(base) ? { ...(base as Record<string, unknown>) } : {};
  for (const [key, value] of Object.entries(edit as Record<string, unknown>)) {
    if (value === null) delete out[key];
    else out[key] = merge(out[key], value);
  }
  return out;
}

async function main() {
  const [casesFile, outDir] = process.argv.slice(2);
  if (!casesFile || !outDir) throw new Error("쓰임: engine-next-check.ts <cases.json> <출력 폴더>");
  const { pair } = await import(`${SCAN}/scripts/qa/scan-redraw/render`);
  const { figureMetaOf, readBatch } = await import(`${SCAN}/scripts/qa/scan-redraw/batchFormat`);
  mkdirSync(outDir, { recursive: true });
  const cases = JSON.parse(readFileSync(casesFile, "utf8")) as Case[];
  const rows: string[] = [];
  for (const c of cases) {
    const dir = path.join(SCAN, "output/scan-redraw/batches", c.batch);
    const base = path.join(dir, "items", c.code);
    const spec = merge(JSON.parse(readFileSync(path.join(base, `f${c.n}.final.json`), "utf8")), c.edit);
    const item = readBatch(dir).items.find((i: { problemCode: string }) => i.problemCode === c.code);
    const stem = `${c.item}-${c.batch}-${c.code}-f${c.n}`;
    writeFileSync(path.join(outDir, `${stem}.json`), JSON.stringify(spec, null, 1));
    const result = await renderFigureSpec(spec, { strict: true });
    if (!result.ok) {
      rows.push(`${stem}\t거절\t${result.error}`);
      console.log(`${stem} 거절: ${result.error}`);
      continue;
    }
    writeFileSync(path.join(outDir, `${stem}.svg`), result.svg);
    const meta = figureMetaOf(result.svg)!;
    const original = path.join(SCAN, "public", item.figureUrls[c.n]);
    const mm = item.figureSourceMm[c.n] ?? item.figureSourceMm[0] ?? 40;
    if (existsSync(original))
      writeFileSync(
        path.join(outDir, `pair-${stem}.png`),
        await pair(original, mm, result.svg, meta.newMm, `${c.code} f${c.n}  original ${mm.toFixed(1)}mm | engine-next ${meta.newMm.toFixed(1)}mm`),
      );
    rows.push(`${stem}\t그림\t${c.note ?? ""}`);
    console.log(`${stem} 그림`);
  }
  writeFileSync(path.join(outDir, "rows.tsv"), rows.join("\n") + "\n");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
