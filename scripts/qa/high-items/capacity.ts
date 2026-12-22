/**
 * 지금 유형이 조건값을 얼마나 더 받아들이는지 재는 도구. 문항을 만들어 저장하지 않는다.
 * 저자가 적은 조건값의 범위(칸마다 최솟값과 최댓값에서 한 칸씩 넓힘)에서 새 조합을 뽑아, 등록된 문항과
 * 똑같은 문(발문 되읽기, 독립 검산, 해설 중간값, 보기 중복, 인쇄 검사)을 지나는 비율을 센다.
 *
 * 통과율은 «쓸 수 있는 문항»의 비율이 아니라 위쪽 한계다. 난도, 조건의 의미, 겹침은 사람이 따로 본다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/capacity.ts <결과.json> [유형마다 뽑을 수] [차시코드…]
 */
import { writeFileSync } from "node:fs";
import { HIGH_LESSON_SPECS } from "@/lib/examStudy/families/high";
import {
  createHighItemFamily,
  highFamilyId,
} from "@/lib/examStudy/families/high/family";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { verifyDraft } from "@/lib/examStudy/evidence";

const [out, size = "40", ...lessons] = process.argv.slice(2);
const N = Number(size);
/** 되풀이해도 같은 결과가 나오는 난수 */
function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h =
      Math.imul(h ^ (h >>> 15), 2246822507) ^
      Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const biggest = (text: string) =>
  Math.max(0, ...(text.match(/\d+/g) ?? []).map(Number));

const rows: {
  id: string;
  lesson: string;
  difficulty: HighSpec["difficulty"];
  format: HighSpec["format"];
  columns: number;
  tried: number;
  accepted: number;
  tooBig: number;
  answers: number;
  branches: number;
}[] = [];
for (const { lesson, specs } of HIGH_LESSON_SPECS) {
  if (lessons.length && !lessons.includes(lesson)) continue;
  for (const s of specs) {
    const id = highFamilyId(lesson, s);
    const next = random(id);
    const original = createHighItemFamily(lesson, s);
    const items = s.args.map((_, v) => original.generate(0, v));
    // 저자의 문항보다 수가 훨씬 커지면 계산만 번거로운 문항이다.
    const limit =
      2 *
      Math.max(...items.map((i) => biggest(i.content + i.answer + i.solution)));
    const columns = s.args[0].map((_, c) => s.args.map((row) => row[c]));
    const known = new Set(s.args.map((a) => JSON.stringify(a)));
    const tried = new Set<string>();
    const answers = new Set<string>();
    const branches = new Set<string>();
    let [accepted, tooBig] = [0, 0];
    for (let guard = 0; tried.size < N && guard < N * 6; guard++) {
      const args = columns.map((column) => {
        if (!column.every((v) => Number.isInteger(v)))
          return column[Math.floor(next() * column.length)];
        const [lo, hi] = [
          Math.min(...(column as number[])) - 1,
          Math.max(...(column as number[])) + 1,
        ];
        return lo + Math.floor(next() * (hi - lo + 1));
      });
      const key = JSON.stringify(args);
      if (known.has(key) || tried.has(key)) continue;
      tried.add(key);
      try {
        const f = createHighItemFamily(lesson, {
          ...s,
          args: [s.args[0], args],
        } as HighSpec);
        const item = f.generate(0, 1);
        if (!verifyDraft(f, item).valid) continue;
        if (biggest(item.content + item.answer + item.solution) > limit) {
          tooBig++;
          continue;
        }
        accepted++;
        answers.add(
          item.questionType === "객관식"
            ? item.content.split("①")[1]
            : item.answer,
        );
        for (const n of f.high.notes.values()) branches.add(n.branch);
      } catch {
        // 조건이 맞지 않는 조합
      }
    }
    rows.push({
      id,
      lesson,
      difficulty: s.difficulty,
      format: s.format,
      columns: columns.length,
      tried: tried.size,
      accepted,
      tooBig,
      answers: answers.size,
      branches: branches.size,
    });
  }
}
writeFileSync(out, JSON.stringify(rows, null, 1));
const rate = (r: (typeof rows)[number]) => (r.tried ? r.accepted / r.tried : 0);
const bands = { "50% 이상": 0, "20~50%": 0, "1~20%": 0, "0": 0 };
for (const r of rows)
  bands[
    rate(r) >= 0.5
      ? "50% 이상"
      : rate(r) >= 0.2
        ? "20~50%"
        : rate(r) > 0
          ? "1~20%"
          : "0"
  ]++;
console.log(
  JSON.stringify({
    families: rows.length,
    tried: rows.reduce((a, r) => a + r.tried, 0),
    accepted: rows.reduce((a, r) => a + r.accepted, 0),
    bands,
    atLeast8: rows.filter((r) => r.accepted >= 8).length,
  }),
);
