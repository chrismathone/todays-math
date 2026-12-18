/**
 * 요청문에 제품 경로와 같은 `label_metrics`(MathJax 가 잰 글자 상자)를 얹어 쓴다 — python 탐침
 * (`sweep.py` · `trace.py`)이 제품과 같은 글자 폭으로 재도록(조사용).
 *
 *   npx tsx scripts/figure/dims_check/with-metrics.ts <final.json> <출력.json>
 */
import { readFileSync, writeFileSync } from "node:fs";

import { withLabelMetrics } from "../../../src/lib/figure/mathjaxSubstitute";

const [input, output] = process.argv.slice(2);
const spec = JSON.parse(readFileSync(input!, "utf8"));
// 탐침이 덧칸으로 바꿀 수 있는 치수 값 글자는 그대로라 상자 표가 맞는다.
writeFileSync(output!, JSON.stringify(withLabelMetrics(spec, true)));
