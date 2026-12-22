/**
 * 변조 시험. 발문의 수와 부호를 하나씩 바꾸고, 검산이 저작한 답과 중간값을 거절하는지 본다.
 * 거절되지 않은 변조는 «그 조건이 답과 해설에 닿지 않는다»는 뜻이므로 모두 알린다.
 */
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import {
  answerKey,
  matches,
  pieceOf,
} from "@/lib/examStudy/families/high/check";
import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
import { template } from "@/lib/examStudy/families/high/spec";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { circledValueRaw } from "@/lib/math/circledNumber";

export function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
/** idle: 답에 닿지 않는 수라고 저작이 밝힌 자리에서, 바꾸어도 답과 중간값이 같은 것 */
export const tally = { tried: 0, rejected: 0, idle: 0 };
export const idleBy = new Map<string, number>();
export function mutations(
  f: HighItemFamily,
  items: readonly ExamStudyDraft[],
): string[] {
  const s = f.high.spec;
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    template,
  );
  const out: string[] = [];
  for (const item of items) {
    const { form, slots } = item.parameters as {
      form: number;
      slots: string[];
    };
    const choices = parseProblemContent(item.content).choices.map((c) =>
      c.trim(),
    );
    const answer =
      s.format === "객관식"
        ? choices[circledValueRaw(item.answer) - 1]
        : item.answer;
    slots.forEach((slot, i) => {
      for (const next of changed(slot)) {
        const swapped = slots.map((v, j) => (i === j ? next : v));
        // 틀을 다시 지나 인쇄되는 발문과 같은 글자를 읽게 한다.
        let read: string[] | undefined;
        try {
          read = forms[form].read(forms[form].print(swapped));
        } catch {
          continue;
        }
        if (!read) continue;
        tally.tried++;
        let kept = false;
        try {
          const r = s.check(read, form, choices);
          kept =
            matches(answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(item.solution, x));
        } catch {
          kept = false;
        }
        if (!kept) tally.rejected++;
        else if (s.idle?.slots.includes(i)) {
          tally.idle++;
          idleBy.set(f.id, (idleBy.get(f.id) ?? 0) + 1);
        } else out.push(`변조를 통과시킴: ${slot} → ${next} | ${item.content}`);
      }
    });
    if (s.format !== "서술형") {
      const wrong = { ...item, answer: item.answer + "$0$" };
      if (f.verify(wrong).valid) out.push("바꾼 답을 통과시킴");
    }
    if (choices.length && new Set(choices.map(answerKey)).size !== 5)
      out.push("값이 같은 보기");
  }
  return out;
}
