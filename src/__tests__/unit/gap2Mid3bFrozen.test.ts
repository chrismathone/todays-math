/**
 * 중등 보강 2차 중3-1 — 검토 MID3b(d23ef0c9b 의 r3 · r4 행) 가운데 fix-mid3b 가 고치라 하지 않은 번호는
 * 글자 그대로 남아야 한다(«위에 적지 않은 번호의 글은 바꾸지 않는다»).
 *
 * 고정 자료는 검토본 rows.json 에서 바뀌는 번호를 빼고 뽑았다(`fixtures/gap2-mid3b-frozen.json`).
 * 지금의 적재기 행(`buildTargetRows`)에 발문 · 답 · 해설 · 문항 꼴이 같은 행이 꼭 하나 있어야 한다.
 */
import { describe, expect, it } from "vitest";

import plan3 from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r3.json";
import plan4 from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225-r4.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import frozen from "../fixtures/gap2-mid3b-frozen.json";

const rows = [plan3, plan4].flatMap((pl) =>
  pl.targets.flatMap((t) => buildTargetRows(t as Target, pl.seedBase)),
);
const sig = (r: {
  content: string;
  answer: string;
  solution: string;
  questionType: string;
}) => JSON.stringify([r.questionType, r.content, r.answer, r.solution]);

describe("fix-mid3b — 고치지 않은 번호는 글자 그대로", () => {
  it("고정 자료는 83묶음 107행 · 바뀌는 번호는 25묶음", () => {
    expect(new Set(frozen.rows.map((r) => r.no)).size).toBe(83);
    expect(frozen.rows).toHaveLength(107);
    expect(frozen.changed).toHaveLength(25);
  });
  it("고정된 행마다 지금의 적재기 행에 같은 글이 꼭 하나 있다", () => {
    const now = rows.map(sig);
    for (const f of frozen.rows)
      expect(
        now.filter((s) => s === sig(f)).length,
        `${f.no} ${f.type} ${f.questionType}\n${f.content}`,
      ).toBe(1);
  });
});
