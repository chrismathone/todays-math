/**
 * 공통수학1 여섯 단원 보강(2026-12-26) — 적재기가 모을 문항(씨앗 20261226, 서로 다른 변형)을 글로 쏟아 직접 읽는다.
 *   npx tsx scripts/qa/high-six/dump.ts H1-115 [H1-116 …]
 */
import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import { GAP2_SIX } from "@/lib/high/gap2/six";

const ids = process.argv.slice(2);
for (const e of GAP2_SIX) {
  if (ids.length && !ids.includes(e.rpmType)) continue;
  console.log(`\n==================== ${e.rpmType} ${e.rpmTitle}`);
  const items = collectDistinctVariants(
    (v) => generateHighGapProblem(e.key, 20261226, v),
    12,
    { allowShort: true },
  );
  items.forEach((p, i) => {
    console.log(`\n--- [${i + 1}] ${p.difficulty}`);
    console.log(p.content);
    console.log(`답: ${p.answer}   보기: ${(p.distractors ?? []).join(" · ")}`);
    console.log(p.solution);
  });
}
