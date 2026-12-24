/**
 * HC20201 H2 — a+s∈A, a²+c∈A 를 모두 만족시키는 정수 a(심화하 단답형 · 묶음 L «문자를 되넣기»).
 * 한 조건으로 a 의 후보를 모두 찾고(경우 나누기), 후보마다 다른 조건에 되넣어 버릴 것을 버린다. 한 조건만 본 합은
 * 어느 쪽이든 정답과 다르다(`test`).
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { divisors, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";
import { DIVISORS } from "./pre";

/** [N, s, c]: A 는 N 의 양의 약수, 조건 a+s∈A · a²+c∈A */
type A = [number, number, number];
export const firstH2 = (n: number, s: number) => divisors(n).map((d) => d - s);
export const validH2 = (n: number, s: number, c: number) =>
  firstH2(n, s).filter((a) => divisors(n).includes(a * a + c));
/** 둘째 조건만 본 정수 a: a²+c=d */
export const secondOnlyH2 = (n: number, c: number) =>
  divisors(n).flatMap((d) => {
    const r = Math.round(Math.sqrt(d - c));
    return d - c >= 0 && r * r === d - c ? (r ? [r, -r] : [0]) : [];
  });
const term = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/**
 * 흔한 빠뜨림마다의 합(심화 첫 검토 4 · 5 — 모두 정답과 달라야 한다). 이름이 그대로 `test` 의 거름 까닭이 된다.
 */
export function slipsH2(n: number, s: number, c: number) {
  const ok = validH2(n, s, c);
  const both = [...divisors(n), ...divisors(n).map((d) => -d)];
  return {
    "첫 조건만 보아도 같음": sum(firstH2(n, s)),
    "둘째 조건만 보아도 같음": sum([...new Set(secondOnlyH2(n, c))]),
    "음수인 a 를 빠뜨려도 같음": sum(ok.filter((a) => a > 0)),
    "음의 약수까지 넣어도 같음": sum(
      both.map((d) => d - s).filter((a) => both.includes(a * a + c)),
    ),
  };
}

export const twoMembershipLetter = spec<A>({
  key: "two-membership-letter",
  format: "단답형",
  difficulty: "심화하",
  title: "두 원소 조건을 모두 만족시키는 문자의 값",
  ability: "reasoning",
  plan: "한 조건에서 a 의 후보를 모두 구하고, 후보마다 다른 조건에 되넣어 맞지 않는 값을 버린다.",
  why: "한 조건으로 경우를 나누어 후보를 빠짐없이 찾고, 그 후보를 다른 조건에 되넣어 확인해야 한다.",
  concepts: [2, 4],
  pre: [DIVISORS],
  bundle: "L",
  signed: true,
  prompt:
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $a+@\\in A$, $a^2+@\\in A$를 모두 만족시키는 모든 정수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "N 은 12 ~ 50 의 약수가 여덟 개 이하인 수, s 는 3 ~ 6(음수인 답이 살아남게 — 심화 첫 검토 4), c 는 −4 ~ 4",
    when: "답이 되는 a 가 둘 이상이고 음수가 들어 있다. 흔한 빠뜨림(첫 조건만 · 둘째 조건만 · 음수인 a 를 빠뜨림 · 음의 약수까지 넣음)마다 합이 정답과 다르다. s · c 는 0 이 아니다.",
    branch: "음수인 답이 하나 / 둘 이상",
    load: "후보 여덟 개 이하",
    each: () => {
      const out: A[] = [];
      for (const n of [24, 18, 20, 12, 16, 28, 30, 40, 42, 44, 45, 50])
        for (const s of [4, 3, 5, 6])
          for (const c of [-1, 2, 1, -2, 3, -3, 4, -4]) out.push([n, s, c]);
      return out;
    },
    test: (n, s, c) => {
      const ok = validH2(n, s, c);
      const total = sum(ok);
      return (
        (ok.length < 2 && "답이 하나 이하") ||
        // 0 이 답의 하나이면 0 을 빠뜨려도 합이 같다(검토 5).
        (ok.includes(0) && "0 이 답에 있음") ||
        (firstH2(n, s).length > 8 && "후보가 많음") ||
        (total === 0 && "합이 0") ||
        (!ok.some((a) => a < 0) && "음수인 답이 없음") ||
        Object.entries(slipsH2(n, s, c)).find(([, v]) => v === total)?.[0] ||
        false
      );
    },
    count: 10,
    // s · c 가 같으면 N 의 약수가 다른 쪽의 약수에 들어 있을 때 한 문항의 풀이가 다른 문항 풀이의 일부다
    // (12 와 24) — 들어 있음까지 잡으려고 s · c 를 열쇠로 한다(같은 s · c 는 한 번만).
    twin: (_n, s, c) => `${s},${c}`,
    same: (n, s, c) => [`letter2:${n}|${validH2(n, s, c).join(",")}`],
  },
  make(n, s, c) {
    const ds = divisors(n);
    const cand = firstH2(n, s);
    const ok = validH2(n, s, c);
    const lin = `a${s < 0 ? s : `+${s}`}`;
    const sq = `a^2${c < 0 ? c : `+${c}`}`;
    const judge = cand
      .map((a) => {
        const v = a * a + c;
        const at =
          a === 0
            ? `${sq}=${v}`
            : `${sq}=${term(a)}^2${c < 0 ? c : `+${c}`}=${v}`;
        return `$a=${a}$이면 $${at}$${ds.includes(v) ? "로 $A$의 원소이다" : "로 $A$의 원소가 아니다"}`;
      })
      .join(". ");
    return {
      branch:
        ok.filter((a) => a < 0).length === 1
          ? "음수인 답이 하나"
          : "음수인 답이 둘 이상",
      slots: [n, s, c],
      answer: `$${sum(ok)}$`,
      steps: [
        `$A=\\{${ds.join(", ")}\\}$이다.`,
        `$${lin}\\in A$이므로 $${lin}$는 $${ds.join("$, $")}$ 가운데 하나이고, $a$의 후보는 $${cand.join("$, $")}$이다.`,
        `이 후보를 $${sq}$에 차례로 넣어 본다. ${judge}.`,
        `따라서 두 조건을 모두 만족시키는 $a$는 $${ok.join("$, $")}$이고, 그 합은 $${sumTex(ok)}=${sum(ok)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, s, c] = slots.map(int);
    need(n > 1 && s !== 0 && c !== 0);
    const ds = Array.from({ length: n }, (_, i) => i + 1).filter(
      (d) => n % d === 0,
    );
    const cand = ds.map((d) => d - s);
    const ok = cand.filter((a) => ds.includes(a * a + c));
    need(ok.length >= 2);
    const total = ok.reduce((x, y) => x + y, 0);
    // 후보마다 되넣은 값은 «a²+c 의 식=값»으로 찾는다.
    const cc = c < 0 ? `${c}` : `+${c}`;
    const back = cand.map((a) =>
      eq(a === 0 ? `a^2${cc}` : `${a < 0 ? `(${a})` : a}^2${cc}`, a * a + c),
    );
    return res(total, [...back, total]);
  },
});
