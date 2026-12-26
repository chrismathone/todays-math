/**
 * 늘린 판 x1(HC10230 · HC10229 · HC10217, `common1/xwide.ts`)의 서술형 채점 «다른 풀이»를 그 풀이대로 다시 해 본다
 * (총괄 msg_7fe050ace1b0). 읽는 법은 `helpers/altCheck.ts`.
 *
 * 고르는 데 15분이 걸려(총괄 msg_83993d11a2cc) 뽑아 둔 자료를 읽는다 — `scripts/qa/high-items/wide-alt-dump.ts`.
 * 늘린 판이나 공개한 유형의 글을 바꾸면 그 스크립트를 다시 돌린다.
 *
 * 🔴 다 읽지는 못한다: 수가 없는 방법 문장(«두 직선에 대한 조건을 따로 구한 뒤 공통부분을 잡아도 된다»)과
 *    문자(a · k · α)가 남은 채로 적은 다른 풀이가 남는다. 그 수는 아래 `UNREAD` 에 묶어 두어 늘면 운다.
 */
import { describe, expect, it } from "vitest";

import WIDE from "../fixtures/highWideAlternatives.json";
import { ANY_ALT, tryAlt } from "../helpers/altCheck";

type Item = {
  lesson: string;
  id: string;
  v: number;
  content: string;
  solution: string;
  criteria: { expected: string; alternatives: string[] }[];
};
const items = WIDE as Item[];

/**
 * 해 보지 못한 다른 풀이의 수(2026-12-26) — 줄이면 고친다, 늘면 안 된다. 독립 검토로 문항을 뺀 판(서술형 85 → 58)에서
 * 91 → 71 이다(다른 풀이 176 가운데 105 를 해 보고 173 번 견줌).
 */
const UNREAD = 71;

const ctx = (it: Item) =>
  [it.content, it.solution, ...it.criteria.map((c) => c.expected)].join("\n");

function run(list: Item[]) {
  const bad: string[] = [];
  const unread: string[] = [];
  let did = 0;
  for (const it of list)
    for (const c of it.criteria)
      for (const alt of c.alternatives) {
        if (alt === ANY_ALT) continue;
        const r = tryAlt(alt, c.expected, ctx(it));
        did += r.did;
        for (const b of r.bad) bad.push(`${it.id} ${it.v + 1}: ${b}`);
        if (!r.did) unread.push(`${it.id} ${it.v + 1}: ${alt}`);
      }
  return { bad, unread, did };
}

describe("늘린 판 x1 서술형의 다른 풀이를 그 풀이대로 해 본다", () => {
  it("세 차시의 늘린 서술형이 모두 있다", () => {
    expect(new Set(items.map((i) => i.lesson))).toEqual(
      new Set(["HC10230", "HC10229", "HC10217"]),
    );
  });
  it("해 본 다른 풀이는 모두 맞고, 해 보지 못한 것은 늘지 않는다", () => {
    const { bad, unread, did } = run(items);
    expect(bad).toEqual([]);
    expect(did).toBeGreaterThan(160);
    expect(unread.length).toBeLessThanOrEqual(UNREAD);
  });
  it("다른 풀이의 수 하나를 바꾸면 대부분 «틀림»으로 잡힌다(읽는 법이 도장이 아니다)", () => {
    // 전수로는 74/102(2026-12-26 독립 검토 뒤의 판 · 그 앞은 109/155). 시간 때문에 세 문항에 하나만 본다(24/32).
    let tried = 0;
    let caught = 0;
    for (const it of items.filter((_, i) => i % 3 === 0))
      for (const c of it.criteria)
        for (const alt of c.alternatives) {
          if (alt === ANY_ALT) continue;
          if (!tryAlt(alt, c.expected, ctx(it)).did) continue;
          // 마지막 수식 안의 마지막 수에 7 을 더한다
          const at = alt.lastIndexOf("$", alt.lastIndexOf("$") - 1);
          const head = alt.slice(0, at);
          const tail = alt
            .slice(at)
            .replace(/(\d+)(?!.*\d)/, (d) => String(Number(d) + 7));
          if (tail === alt.slice(at)) continue;
          tried += 1;
          if (tryAlt(head + tail, c.expected, ctx(it)).bad.length) caught += 1;
        }
    expect(tried).toBeGreaterThan(30);
    expect(caught / tried).toBeGreaterThan(0.6);
  });
});
