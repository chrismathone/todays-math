/**
 * 고등 원작의 그림을 차시마다 SVG 파일로 그려 눈으로 보게 한다. 저장 직전의 그림 검사(`svgFaults`)도 같이 돌린다.
 * DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/figures.ts <출력 폴더> <차시코드…>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { svgFaults } from "@/lib/examStudy/families/high/graph";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

async function main() {
  const [out, ...lessons] = process.argv.slice(2);
  if (!out || !lessons.length) throw new Error("출력 폴더와 차시코드를 적는다");
  mkdirSync(out, { recursive: true });
  let bad = 0;
  let count = 0;
  for (const f of highItemFamilies()) {
    if (!lessons.includes(f.high.lesson) || f.representation === "text")
      continue;
    const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    for (let v = 0; v < size; v++) {
      const item = f.generate(0, v);
      const made = await renderFigureSpec(item.figureSpec as never, {
        strict: true,
      });
      const name = `${f.high.lesson}-${f.high.spec.key}-${v}`;
      if (!made.ok) {
        bad++;
        console.log(`✗ ${name} ${made.error}`);
        continue;
      }
      count++;
      const faults = svgFaults(item.figureSpec, made.svg);
      if (faults.length) {
        bad++;
        console.log(`✗ ${name} ${faults.join(" / ")}`);
      }
      writeFileSync(path.join(out, `${name}.svg`), made.svg);
    }
  }
  console.log(`그림 ${count}, 걸린 것 ${bad}`);
  process.exitCode = bad ? 1 : 0;
}
void main();
