/**
 * 이차함수 차시(HC10212~)의 확장 판이 고르기 전에 쓰는 «발문 변조» 거름. 공용 시험의 변조 시험
 * (`scripts/qa/high-items/mutations.ts`)과 같은 일을 한 조건에 대해 한다: 발문의 수와 부호를 하나씩 바꾸어도
 * 검산의 답과 중간값이 저작한 해설에 그대로 있으면 «그 조건이 답에 닿지 않는다»는 뜻이므로 그 조건은 고르지 않는다.
 *
 * 범위의 끝을 하나 옮겨도 최댓값 · 최솟값의 자리가 그대로인 조건(옮긴 끝이 축에 가장 가까운 정수이거나
 * 꼭짓점과 같아지는 것)이 여기에 걸린다. 공용 틀(`more.ts`)의 `audit` 자리에 건다.
 */
import { circledValueRaw } from "@/lib/math/circledNumber";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { matches, pieceOf } from "../../check";
import { createHighItemFamily, inspectSpec } from "../../family";
import { widen } from "../../more";
import {
  template,
  type HighExpansion,
  type HighLessonSpecs,
  type HighSpec,
  type More,
} from "../../spec";

/** 늘린 유형과 새 구조의 `more`에 변조 거름을 더한다(이미 있는 `audit`은 먼저 본다). */
export function guarded(
  x: HighExpansion,
  published: HighLessonSpecs,
): HighExpansion {
  const add = (m: More<never>, spec: () => HighSpec): More<never> => {
    const own = m.audit as
      ((...a: unknown[]) => string | false | null | undefined) | undefined;
    return {
      ...m,
      audit: ((...a: unknown[]) =>
        own?.(...a) || fragile(x.lesson, spec(), a)) as never,
    };
  };
  const more: Record<string, More<never>> = {};
  for (const [key, m] of Object.entries(x.more)) {
    const base = published.specs.find((s) => s.key === key);
    if (!base) throw Error(`${x.lesson} ${key} 공개한 유형이 없습니다.`);
    let wide: HighSpec | undefined;
    const next: More<never> = add(m, () => (wide ??= widen(base, next)));
    more[key] = next;
  }
  const extra = x.extra.map((s) => {
    const out: HighSpec = { ...s };
    if (s.more)
      out.more = add(
        s.more as More<never>,
        () => out,
      ) as unknown as HighSpec["more"];
    return out;
  });
  return { ...x, more, extra };
}

/** 공용 변조 시험과 같은 변조: 수마다 1을 더한 것, 연산 부호를 바꾼 것 */
function changed(slot: string): string[] {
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

/** 변조를 통과시키는 조건이면 그 까닭(«변조 통과»), 아니면 false. 문항을 만들 수 없으면 다른 거름에 맡긴다. */
export function fragile(
  lesson: string,
  s: HighSpec,
  args: readonly unknown[],
  /** 디버그: 통과시킨 변조를 알린다 */
  tell?: (what: string) => void,
): string | false {
  let item;
  try {
    item = createHighItemFamily(lesson, { ...s, args: [args] }).generate(0, 0);
  } catch {
    return false;
  }
  const { form, slots } = item.parameters as { form: number; slots: string[] };
  // 틀 번호를 `signed` 로 넘기지 않는다(bfef15a46 의 `template` 은 인자가 하나였다 — 동작은 그대로).
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p),
  );
  const choices = parseProblemContent(item.content).choices.map((c) =>
    c.trim(),
  );
  const answer =
    s.format === "객관식"
      ? choices[circledValueRaw(item.answer) - 1]
      : item.answer;
  for (const [i, slot] of slots.entries()) {
    if (s.idle?.slots.includes(i)) continue;
    for (const next of changed(slot)) {
      const swapped = slots.map((v, j) => (i === j ? next : v));
      let read: string[] | undefined;
      try {
        read = forms[form].read(forms[form].print(swapped));
      } catch {
        continue;
      }
      if (!read) continue;
      try {
        const r = inspectSpec(s, read, form, choices, item.figureSpec);
        if (
          matches(answer, r.answer) &&
          r.facts.flat().every((x) => pieceOf(item.solution, x))
        ) {
          tell?.(`${slot} → ${next} (${i}번 자리) | ${slots.join(" ; ")}`);
          return "변조 통과";
        }
      } catch {
        /* 검산이 거절했다 */
      }
    }
  }
  return false;
}
