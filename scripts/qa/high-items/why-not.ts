/**
 * 확장 판의 유형 하나에서 조건이 왜 걸러지는지 앞의 몇 개를 보여 준다. 저작할 때 «조건이 모자랍니다»가 나면 쓴다.
 * DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/why-not.ts <과목> <차시> <유형 키> [몇 개]
 */
import { verifyDraft } from "@/lib/examStudy/evidence";
import { courseLessonSpecs } from "@/lib/examStudy/families/high/course";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { machine } from "@/lib/examStudy/families/high/more";
import type { HighCourse } from "@/lib/examStudy/families/reasoning/high/curriculum";

const [course, lesson, key, many = "5"] = process.argv.slice(2);
const s = courseLessonSpecs(course as HighCourse)
  .find((l) => l.lesson === lesson)
  ?.specs.find((x) => x.key === key);
if (!s?.more) throw Error("그런 유형이 없다");
let shown = 0;
const tally = new Map<string, number>();
for (const args of s.more.each()) {
  const why = (s.more.test as ((...a: unknown[]) => unknown) | undefined)?.(
    ...(args as unknown[]),
  );
  if (why) {
    tally.set(String(why), (tally.get(String(why)) ?? 0) + 1);
    continue;
  }
  let reason = "";
  try {
    const f = createHighItemFamily(lesson!, { ...s, args: [args] });
    const d = f.generate(0, 0);
    const v = verifyDraft(f, d);
    const m = [
      ...machine([d.content, d.answer].join("\n")),
      ...machine(d.solution, true),
    ];
    reason = !v.valid
      ? `검증: ${JSON.stringify(v).slice(0, 400)}`
      : m.length
        ? `기계 표기: ${m.join(" / ")}`
        : "";
  } catch (e) {
    reason = `던짐: ${(e as Error).message}`;
  }
  tally.set(reason || "통과", (tally.get(reason || "통과") ?? 0) + 1);
  if (reason && shown < Number(many)) {
    shown++;
    console.log(JSON.stringify(args), reason);
  }
}
console.log([...tally].sort((a, b) => b[1] - a[1]).slice(0, 12));
