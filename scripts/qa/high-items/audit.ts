/**
 * 고등 원작의 전수 점검. 유형마다 따로 만들어 보고, 실패한 유형을 한꺼번에 알린다.
 * DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/audit.ts [차시코드…] [--show]
 */
import { HIGH_LESSON_SPECS } from "@/lib/examStudy/families/high";
import {
  createHighItemFamily,
  highFamilyId,
} from "@/lib/examStudy/families/high/family";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { figures, idleBy, mutations, tally } from "./mutations";

const show = process.argv.includes("--show");
const only = process.argv.slice(2).filter((a) => /^HC/.test(a));
let bad = 0;
const fail = (id: string, why: string) => {
  bad++;
  console.log(`✗ ${id}\n   ${why}`);
};
const cells = new Map<string, number>();
const places = new Map<string, number>();
for (const { lesson, specs } of HIGH_LESSON_SPECS) {
  if (only.length && !only.includes(lesson)) continue;
  for (const s of specs) {
    const id = highFamilyId(lesson, s);
    try {
      const f = createHighItemFamily(lesson, s);
      const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
      const items = Array.from({ length: size }, (_, v) => f.generate(0, v));
      for (const item of items) {
        const r = verifyDraft(f, item);
        if (!r.valid) fail(id, `${r.errors.join(" / ")}\n   ${item.content}`);
        if (item.questionType === "객관식")
          places.set(item.answer, (places.get(item.answer) ?? 0) + 1);
        if (show)
          console.log(
            `\n[${id}] ${s.difficulty} ${s.format}\n${item.content}\n→ ${item.answer}\n${item.solution}`,
          );
      }
      const branches = new Set([...f.high.notes.values()].map((x) => x.branch));
      if (branches.size < 2) fail(id, `풀이 갈래가 ${branches.size}개`);
      for (const m of mutations(f, items)) fail(id, m);
      const cell = `${lesson} ${s.difficulty} ${s.format}`;
      cells.set(cell, (cells.get(cell) ?? 0) + size);
    } catch (e) {
      fail(id, e instanceof Error ? e.message : String(e));
    }
  }
}
for (const [k, v] of cells) if (v < 10) console.log(`부족 ${k} ${v}`);
console.log("변조", JSON.stringify(tally), Object.fromEntries(idleBy));
if (figures.items) console.log("그림 변조", JSON.stringify(figures));
console.log("정답 번호", Object.fromEntries([...places].sort()));
console.log(
  `조합 ${cells.size}, 문항 ${[...cells.values()].reduce((a, b) => a + b, 0)}, 걸린 것 ${bad}`,
);
process.exitCode = bad ? 1 : 0;
