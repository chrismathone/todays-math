/**
 * HC10304 조 나누기 — 확장 판의 채우기 묶음. 공개한 30유형 · 새 구조(`x304extra.ts`)와 풀이의 결정적인 판단이
 * 다른 유형만 둔다.
 *
 * - 리그전의 경기 수로 조의 팀 수를 정한 뒤 나누기: 조마다 치르는 경기 수가 그 조에서 두 팀을 고르는 조합의 수임을
 *   거꾸로 써서 팀 수를 나누는 방법을 빠짐없이 찾고(같은 경기 수가 되는 방법이 둘일 수 있다), 방법마다 인원이 같은
 *   조끼리의 차례를 지워 센다.
 *
 * 검산(`check`)은 발문의 수만 읽어 팀을 조로 나눈 것을 하나씩 늘어놓아 센다(공식을 쓰지 않는다). 사람과 팀은
 * A, B, D, E로 부르고 C는 쓰지 않는다.
 */
import { res } from "../check";
import { more, spec, type HighSpec } from "../spec";
import { fresh, int, need } from "./counting/check";
import { sumT } from "./counting/kit";
import { groupT, groupWays, sizePatterns, sizeT } from "./counting/k04kit";
import { COMBINATION, SUM_RULE } from "./counting/names";
import { span, spread } from "./grid";

/* ── 리그전 ────────────────────────────────────────────────────────────── */

/** 팀 수가 sizes인 조마다 리그전을 치를 때의 경기 수 */
const games = (sizes: readonly number[]) =>
  sizes.reduce((s, x) => s + (x * (x - 1)) / 2, 0);
/**
 * [꼴, 팀 수, 조 수, 경기 수]. 꼴 0: 팀이 두 개 이상인 조만으로 같은 경기 수가 되는 방법이 둘 이상이고 팀이 하나인 조가
 * 든 방법은 그 경기 수가 되지 않는다(«조마다 두 팀 이상»을 쓰지 않는다). 꼴 1: 팀이 하나인 조가 든 방법도 같은 경기 수가
 * 되어 «조마다 두 팀 이상»이 그 방법을 뺀다.
 */
function leagues() {
  const out: [number, number, number, number][] = [];
  for (const n of span(7, 12))
    for (const k of [3, 4]) {
      const all = sizePatterns(n, k, 1);
      for (const g of [...new Set(all.map(games))]) {
        const hit = all.filter((p) => games(p) === g);
        const ok = hit.filter((p) => p.every((x) => x >= 2));
        if (!ok.length) continue;
        if (ok.length < hit.length) out.push([1, n, k, g]);
        else if (ok.length >= 2) out.push([0, n, k, g]);
      }
    }
  return out;
}
/** 조 k개의 크기 목록 `(a, b, c)`의 글 */
const letters = (k: number) => ["a", "b", "c", "d"].slice(0, k);

export const x304Fill: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "league-games-fix-group-sizes",
    format: "단답형",
    difficulty: "심화상",
    title: "리그전의 경기 수로 조의 팀 수를 정한 뒤 조로 나누기",
    ability: "problem_solving",
    plan: "팀이 m개인 조의 리그전은 m개에서 두 개를 고르는 조합의 수만큼 경기를 치르므로, 조의 팀 수를 나누는 방법마다 경기 수를 구해 주어진 경기 수가 되는 방법을 빠짐없이 찾는다. 방법마다 팀 수가 같은 조끼리의 차례를 지워 센 뒤 더한다.",
    why: "경기 수에서 조의 팀 수를 거꾸로 찾아야 하고, 같은 경기 수가 되는 방법이 둘이거나 조건이 한 방법을 빼는지를 판단한 뒤, 방법마다 지울 차례가 다르다는 것까지 따져야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: [
      `서로 다른 팀 $@$개를 $@$개의 조로 나누어 조마다 리그전을 치르려고 한다. 리그전은 같은 조의 모든 두 팀이 한 번씩 경기하는 방식이다. 치르는 경기가 모두 $@$경기가 되도록 팀을 조로 나누는 경우의 수를 구하시오.`,
      `서로 다른 팀 $@$개를 $@$개의 조로 나누어 조마다 리그전을 치르려고 한다. 리그전은 같은 조의 모든 두 팀이 한 번씩 경기하는 방식이고, 조마다 팀은 두 개 이상이다. 치르는 경기가 모두 $@$경기가 되도록 팀을 조로 나누는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, number, number, number]>({
      domain: "팀 7~12개, 조 3~4개",
      when: "같은 경기 수가 되는 팀 수의 나눔이 둘 이상이거나(꼴 0), 팀이 하나인 조가 든 나눔이 같은 경기 수가 되어 «조마다 두 팀 이상»이 그것을 뺀다(꼴 1). 나눔이 하나뿐이고 뺄 것도 없으면 빠짐없이 찾지 않아도 답이 같아 쓰지 않는다.",
      branch:
        "같은 경기 수의 나눔 둘 / 팀이 하나인 조를 뺌 · 세 조 / 팀이 하나인 조를 뺌 · 네 조",
      load: "팀 12개 이하",
      each: () => spread(leagues(), "league-games-fix-group-sizes"),
      twin: (form, n, k, g) => `${form}:${n},${k},${g}`,
      same: (_form, n, k, g) => [`league:${n},${k},${g}`],
      count: 6,
    }),
    make(form: number, n: number, k: number, g: number) {
      const all = sizePatterns(n, k, form === 1 ? 2 : 1);
      const hit = all.filter((p) => games(p) === g);
      const gone = sizePatterns(n, k, 1).filter(
        (p) => games(p) === g && p.some((x) => x < 2),
      );
      need(
        hit.length >= 1 &&
          (form === 0 ? hit.length >= 2 && !gone.length : gone.length >= 1),
        "조건이 알맞지 않습니다.",
      );
      const parts = hit.map(groupWays);
      const v = parts.reduce((s, x) => s + x, 0);
      const L = letters(k);
      const list = all
        .map((p) => `${sizeT(p)}이면 $${games(p)}$경기`)
        .join(", ");
      return {
        branch:
          form === 0
            ? "같은 경기 수의 나눔 둘"
            : k === 3
              ? "팀이 하나인 조를 뺌 · 세 조"
              : "팀이 하나인 조를 뺌 · 네 조",
        form,
        slots: [n, k, g],
        answer: `$${v}$`,
        steps: [
          `리그전의 경기 하나는 같은 조에서 맞붙는 두 팀으로 정해지고 두 팀의 차례와는 상관이 없으므로, 팀이 $m$개인 조에서 치르는 경기는 $m$개에서 두 개를 고르는 조합의 수 ${"$"}{}_{m}\\mathrm{C}_{2}${"$"}이다. 팀이 하나뿐인 조는 경기를 치르지 않는다.`,
          `조의 팀 수를 큰 것부터 $(${L.join(", ")})$로 쓰면 $${L.join("+")}=${n}$이고, 경기는 모두 $${L.map((x) => `{}_{${x}}\\mathrm{C}_{2}`).join("+")}$경기이다.${form === 1 ? " 조마다 팀은 두 개 이상이므로" : ""} 팀 수를 나누는 방법은 ${list}이다.`,
          `따라서 경기가 $${g}$경기가 되는 것은 ${hit.map(sizeT).join("와 ")}${hit.length > 1 ? "의 두 가지" : "뿐"}이다.${form === 1 ? ` ${gone.map(sizeT).join(", ")}도 $${g}$경기이지만 팀이 하나뿐인 조가 있어 뺀다.` : ""}`,
          `${hit.map((p) => `${sizeT(p)}으로 나누는 경우는 $${groupT(p)}$가지`).join("이고, ")}이다. 팀 수가 같은 조끼리는 서로 구별되지 않으므로 그 차례로 나누었다.`,
          hit.length > 1
            ? `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`
            : `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([s, t, u], form) {
      fresh();
      const [n, k, g] = [s, t, u].map(int);
      need(n >= 2 && n <= 12 && k >= 2 && k <= 4, "조건이 알맞지 않습니다.");
      const lo = form === 1 ? 2 : 1;
      // 팀을 차례대로 앞의 조 가운데 하나에 넣거나 새 조를 연다(조의 차례가 없는 나눔을 한 번씩 만든다).
      const size: number[] = [];
      const by = new Map<string, number>();
      let total = 0;
      const go = (i: number) => {
        if (i === n) {
          if (size.length !== k || size.some((x) => x < lo)) return;
          let played = 0;
          for (const x of size) played += (x * (x - 1)) / 2;
          if (played !== g) return;
          total++;
          const key = [...size].sort((a, b) => b - a).join(",");
          by.set(key, (by.get(key) ?? 0) + 1);
          return;
        }
        for (let b = 0; b < size.length; b++) {
          size[b]++;
          go(i + 1);
          size[b]--;
        }
        if (size.length < k) {
          size.push(1);
          go(i + 1);
          size.pop();
        }
      };
      go(0);
      need(total > 0, "그런 나눔이 없습니다.");
      return res(total, ...by.values());
    },
  }),
];
