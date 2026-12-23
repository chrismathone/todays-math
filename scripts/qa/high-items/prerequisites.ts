/**
 * 유형이 적은 선수 개념 번호가 중등 개념 은행이나 고등 조회처의 어떤 이름인지 보인다. 번호가 없으면 실패한다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/prerequisites.ts [번호 머리…]
 */
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { HIGH_LESSON_SPECS } from "@/lib/examStudy/families/high";
import { HIGH_CONCEPTS } from "@/lib/examStudy/families/reasoning/high/curriculum";

const names = new Map<string, string>(
  (["중1", "중2", "중3"] as const).flatMap((g) =>
    getConceptBlankCoreGradeBank(g).concepts.map(
      (c) => [c.id, `${c.section.split("::").at(-1)} · ${c.term}`] as const,
    ),
  ),
);
for (const c of HIGH_CONCEPTS)
  names.set(c.id, `${c.section.split("::").at(-1)} · ${c.term}`);
const heads = process.argv.slice(2);
if (heads.length) {
  for (const [id, name] of names)
    if (heads.some((h) => id.startsWith(h))) console.log(id, name);
} else {
  const used = new Map<string, string[]>();
  for (const { lesson, specs } of HIGH_LESSON_SPECS)
    for (const s of specs)
      for (const id of s.pre)
        used.set(id, [...(used.get(id) ?? []), `${lesson} ${s.key}`]);
  let bad = 0;
  for (const [id, where] of [...used].sort()) {
    if (!names.has(id)) bad++;
    console.log(id, names.get(id) ?? "없는 번호", `(${where.length})`);
  }
  process.exitCode = bad ? 1 : 0;
}
