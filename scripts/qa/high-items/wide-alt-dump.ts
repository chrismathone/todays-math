/**
 * 늘린 판 x1(HC10230 · HC10229 · HC10217)의 서술형 채점 줄을 운영 길(`x1Families`)로 뽑아 시험 자료로 적는다.
 * 고르는 데 15분 남짓 걸려 정규 시험에서 고르지 않고, 이 파일을 읽는 `highWideAlternatives.test.ts` 가 빨리 돈다.
 * 늘린 판이나 공개한 유형의 글을 바꾸면 다시 돌린다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/wide-alt-dump.ts
 */
import { writeFileSync } from "node:fs";
import { x1Families } from "@/lib/examStudy/families/high/expansion";

const OUT = "src/__tests__/fixtures/highWideAlternatives.json";
const LESSONS = new Set(["HC10230", "HC10229", "HC10217"]);
type Crit = { expected: string; alternatives?: string[] };

const items: unknown[] = [];
for (const f of x1Families())
  if (
    LESSONS.has(f.high.lesson) &&
    f.id.includes("~2") &&
    f.high.spec.format === "서술형"
  ) {
    const n = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    for (let v = 0; v < n; v += 1) {
      const d = f.generate(0, v);
      const criteria = (
        ((d.rubric as { criteria?: Crit[] } | undefined)?.criteria ??
          []) as Crit[]
      ).map((c) => ({
        expected: c.expected,
        alternatives: c.alternatives ?? [],
      }));
      items.push({
        lesson: f.high.lesson,
        id: f.id,
        v,
        content: d.content,
        solution: d.solution,
        criteria,
      });
    }
  }
writeFileSync(OUT, `${JSON.stringify(items, null, 1)}\n`);
console.log(`${items.length}문항 → ${OUT}`);
