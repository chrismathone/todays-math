/**
 * 중등 보강 1차(2026-12-25 · 총괄이 닫음 — 104묶음 206문항 · 서술형 20문항)의 출력을 문항마다 한 줄로.
 * 2차부터 공용 함수(gapCatalog · 조사 · 다듬기 · 그림 엔진 …)를 고칠 때 1차의 출력이 글자까지 같은지
 * 견주는 데 쓴다(`gapRound1Pin.test.ts`). 지문은 발문 · 답 · 보기 · 해설 · 난이도 · 그림 · 서술형의 단계와 기준 전부.
 */
import { createHash } from "node:crypto";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  m2Gap4Families,
  m3Gap4Families,
} from "@/lib/examStudy/families/reasoning/gap4";
import { generateHighGapProblem } from "@/lib/high/gap";
import { generateMiddleProblem } from "@/lib/middle/generate";
import high from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261225.json";
import mid from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225.json";

const sha = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 24);

export function gapRound1Prints(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [plan, gen] of [
    [mid, generateMiddleProblem],
    [high, generateHighGapProblem],
  ] as const)
    for (const t of plan.targets)
      for (const key of t.typeKeys) {
        const id = key.split("|")[2]!;
        collectDistinctVariants(
          (v) => gen(key, plan.seedBase, v),
          t.variants,
        ).forEach((p, i) => {
          out[`${id}#${i + 1}`] = sha(p);
        });
      }
  for (const f of [...m2Gap4Families, ...m3Gap4Families])
    f.cases.forEach((c, i) => {
      out[`${f.id}#${i + 1}`] = sha(c);
    });
  return out;
}
