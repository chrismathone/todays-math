/**
 * 엔진을 고친 뒤 «기존 요청문의 출력이 한 바이트도 안 바뀌었나»를 잰다(engine-dims, 2026-12-18).
 *
 *   FIGURE_ENGINE_PATH=<엔진 뿌리> npx tsx scripts/figure/dims_check/bytes.ts <요청문 폴더> <결과.json>
 *
 * 제품 경로 그대로(`renderFigureSpec` · strict · MathJax 조판) 그려 요청문마다 sha256 을 적는다.
 * 옛 엔진(git 의 사본)과 새 엔진으로 한 번씩 돌린 두 결과를 `bytes-diff` 로 견준다.
 * 실패도 사유 글자 그대로 견준다(거절이 바뀌어도 차이다).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";

async function main() {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) throw new Error("사용: bytes.ts <요청문 폴더> <결과.json>");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const result: Record<string, string> = {};
  const queue = [...files];
  async function worker() {
    for (;;) {
      const file = queue.shift();
      if (!file) return;
      const spec = JSON.parse(readFileSync(path.join(dir!, file), "utf8"));
      const r = await renderFigureSpec(spec, { strict: true });
      result[file] = r.ok
        ? "svg:" + createHash("sha256").update(r.svg).digest("hex")
        : "error:" + r.error;
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  const sorted = Object.fromEntries(Object.entries(result).sort());
  writeFileSync(out!, JSON.stringify(sorted, null, 1));
  const ok = Object.values(result).filter((v) => v.startsWith("svg:")).length;
  console.log(`${files.length}건 · 그림 ${ok} · 거절 ${files.length - ok}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
