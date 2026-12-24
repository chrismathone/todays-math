/**
 * HC20201 H4 — 세 원소로 이루어진 집합 {p, a, a²+c} 에 k 가 속할 때 a 의 값(심화하 서술형 · 묶음 L).
 * 경우 둘(a=k · a²+c=k), 둘째 경우는 ±r 두 값, 그리고 값마다 되넣어 세 원소가 서로 다른지 본다(겹치면 세 원소가
 * 아니므로 버린다). 버리는 값은 ±r 가운데 p 와 같은 하나다 — 양의 근을 버리는 갈래와 음의 근을 버리는 갈래.
 * (a=k 를 버리면 ±r 이 둘 다 남아 합이 늘 0 이라 이 유형에 두지 않는다.)
 * 줄마다의 흔한 오류는 끝까지 이어 가면 합이 다르다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { sum } from "../sets/core";
import { sumTex } from "../sets/fmt";
import { QUAD_FORMULA } from "./pre";

/** [p, c, k]: A={p, a, a²+c}, k∈A */
type A = [number, number, number];
const ok3 = (p: number, a: number, c: number) =>
  new Set([p, a, a * a + c]).size === 3;
export function casesH4(c: number, k: number) {
  const r = Math.round(Math.sqrt(Math.max(k - c, 0)));
  const roots = r === 0 ? [0] : [r, -r];
  return { r, first: [k], second: roots, all: [k, ...roots] };
}
export const validH4 = (p: number, c: number, k: number) =>
  [...new Set(casesH4(c, k).all)].filter((a) => ok3(p, a, c));
export function errorsH4(p: number, c: number, k: number) {
  const { r } = casesH4(c, k);
  const keep = (xs: number[]) => [...new Set(xs)].filter((a) => ok3(p, a, c));
  const valid = validH4(p, c, k);
  const total = sum(valid);
  // 양의 근이 p 와 같으면 «음의 근을 빠뜨림»이 정답과 다르고, 음의 근이 p 와 같으면 «이항할 때 부호를 틀림»(근이 없다고 봄)
  const plusOut = p === r;
  return {
    onlyFirst: sum(keep([k])),
    /** a=k 를 세 원소가 되지 않는다고 잘못 버림 */
    first: total - k,
    roots3: plusOut ? sum(keep([k, r])) : k,
    /** 되넣지 않고 세 값을 다 더함 */
    noCheck: k,
    plusOut,
    last: valid.some((v) => v < 0) ? sum(valid.map(Math.abs)) : total + 1,
  };
}
const sq = (c: number) => `a^2${c < 0 ? c : `+${c}`}`;

export const distinctLetterElements = spec<A>({
  key: "distinct-letter-elements",
  format: "서술형",
  difficulty: "심화하",
  title: "원소의 조건으로 문자의 값을 구하고 되넣어 확인하기",
  ability: "reasoning",
  plan: "k 가 어느 원소와 같은지로 경우를 나누어 a 를 구하고, 구한 값마다 되넣어 세 원소가 서로 다른지 확인한다.",
  why: "경우를 둘로 나누고 이차방정식의 두 근을 모두 구한 뒤, 되넣어 같은 원소가 생기는 값을 버려야 한다.",
  concepts: [2, 3],
  pre: [QUAD_FORMULA],
  bundle: "L",
  signed: true,
  prompt:
    "세 원소로 이루어진 집합 $A=\\{@, a, a^2+@\\}$에 대하여 $@\\in A$일 때, 가능한 모든 실수 $a$의 값의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "p 는 1 ~ 8, k 는 −4 ~ 9(0 · p 아님), c 는 0 아님 (k−c 는 0 보다 큰 제곱수)",
    when: "양의 근 r 이 p 와 같아 버리고, a=k 와 음의 근이 남는다. 줄마다의 흔한 오류(첫 경우만 · a=k 를 잘못 버림 · 음의 근을 빠뜨림 · 되넣지 않음)를 끝까지 이어 간 합이 정답과 다르다.",
    branch: "속하는 수가 양수 / 음수",
    load: "후보 셋",
    each: () => {
      const out: A[] = [];
      // k 의 부호와 크기가 고루 나오게 섞은 차례
      for (const k of [3, -2, 5, 1, -4, 6, 2, -3, 4, -1, 9, 7, 8])
        // 고정 원소는 양수다 — 음수면 버릴 근이 늘 음수라 «음수인 근을 빠뜨림»이 정답을 낸다(심화 첫 검토 3)
        for (let p = 1; p <= 8; p += 1)
          for (let r = 1; r <= 5; r += 1) {
            const c = k - r * r;
            if (k !== 0 && p !== 0 && p !== k && c !== 0) out.push([p, c, k]);
          }
      return out;
    },
    test: (p, c, k) => {
      const { all, r } = casesH4(c, k);
      const valid = validH4(p, c, k);
      return (
        (valid.length < 2 && "남는 값이 둘보다 적음") ||
        (valid.length === new Set(all).size && "버리는 값이 없음") ||
        (r === Math.abs(k) && "근이 k 와 겹침") ||
        (sum(valid) === 0 && "합이 0") ||
        (Math.abs(k * k + c) > 30 && "a=k 일 때 값이 큼") ||
        // 음의 근을 버리는 갈래의 셋째 줄 오류(이항의 부호)는 근이 없다고 보는 경우만 쓴다
        (p === -r && k + c >= 0 && "이항의 부호를 틀려도 근이 있음")
      );
    },
    count: 10,
    // 묶음 L 에 더하는 판단은 «되넣어 세 원소가 서로 다른지 보기» — 빼면 후보 셋을 다 더한다
    drop: (_p, _c, k) => `$${k}$`,
    // p 와 −p 는 버리는 근의 부호만 다른 같은 문항이다(부호 맞바꿈)
    twin: (p, c, k) => `${Math.abs(p)},${c},${k}`,
    same: (p, c, k) => [`letter3:${p}|${c}|${k}`],
    audit: (p, c, k) => {
      const total = sum(validH4(p, c, k));
      const { plusOut: _o, ...rest } = errorsH4(p, c, k);
      void _o;
      for (const [name, v] of Object.entries(rest))
        if (v === total) return `오류 «${name}»의 합이 정답과 같다`;
      return false;
    },
  },
  make(p, c, k) {
    const { r, second } = casesH4(c, k);
    const valid = validH4(p, c, k);
    const total = sum(valid);
    const why = (a: number) => {
      const v = a * a + c;
      if (a === p)
        return `$a=${a}$이면 $${p}$와 $a$가 같아 세 원소가 되지 않으므로 버린다`;
      if (v === p)
        return `$a=${a}$이면 $${sq(c)}=${p}$가 되어 세 원소가 되지 않으므로 버린다`;
      if (v === a)
        return `$a=${a}$이면 $${sq(c)}=${a}$가 되어 세 원소가 되지 않으므로 버린다`;
      return `$a=${a}$이면 세 원소는 $${p}$, $${a}$, $${v}$이고 서로 다르다`;
    };
    const [pl, mi] = [second[0], second[1]];
    const e = errorsH4(p, c, k);
    const kv = k * k + c;
    return {
      branch: k > 0 ? "속하는 수가 양수" : "속하는 수가 음수",
      slots: [p, c, k],
      answer: `$${total}$`,
      steps: [
        [
          `$${k}\\in A$이고 $${k}\\ne ${p}$이므로 $a=${k}$ 또는 $${sq(c)}=${k}$이다.`,
          `두 경우를 세웠으나 $${k}\\ne ${p}$라 $${p}$와 같은 경우가 없음을 밝히지 않았다.`,
          `$A$의 원소 $${p}$, $a$, $${sq(c)}$ 가운데 $${k}$와 같을 수 있는 것을 하나씩 따져도 된다.`,
          e.onlyFirst === 0
            ? `$a=${k}$인 경우만 생각하여 가능한 값이 없다고 보았다.`
            : `$a=${k}$인 경우만 생각하였다(답 $${e.onlyFirst}$).`,
        ],
        [
          `$a=${k}$이면 $${sq(c)}=${kv}$이므로 세 원소는 $${p}$, $${k}$, $${kv}$이고 서로 다르다.`,
          `$a=${k}$일 때 $${sq(c)}$의 값을 구했으나 세 원소가 서로 다른지의 판단이 없거나 틀렸다.`,
          `세 원소를 모두 적어 같은 것이 있는지 보아도 된다.`,
          `$a=${k}$를 세 원소가 되지 않는다고 잘못 버렸다(답 $${e.first}$).`,
        ],
        [
          `$${sq(c)}=${k}$이면 $a^2=${r * r}$이므로 $a=${pl}$ 또는 $a=${mi}$이다.`,
          `$a^2=${r * r}$으로 정리했으나 근을 구하는 계산이 틀렸다.`,
          `$a^2-${r * r}=0$을 인수분해하여 $(a-${r})(a+${r})=0$으로 풀어도 된다.`,
          e.plusOut
            ? `$a=${pl}$만 구하고 음수인 근을 빠뜨렸다(답 $${e.roots3}$).`
            : `$${sq(c)}=${k}$를 $a^2=${k + c}$로 잘못 옮겨 실수인 $a$가 없다고 보았다(답 $${e.roots3}$).`,
        ],
        [
          `${second.map((a) => why(a)).join(". ")}.`,
          "두 값을 되넣었으나 그 가운데 하나의 판단이 없거나 틀렸다.",
          `값마다 세 원소를 모두 적어 같은 것이 있는지 보아도 된다.`,
          `되넣어 확인하지 않아 버릴 값까지 더했다(답 $${e.noCheck}$).`,
        ],
        [
          `따라서 가능한 $a$는 $${valid.join("$, $")}$이고, 그 합은 $${sumTex(valid)}=${total}$이다.`,
          "남은 값을 모두 더하는 식은 맞으나 계산이 틀렸다.",
          `두 경우에서 남은 값을 따로 더한 뒤 합쳐도 된다.`,
          valid.some((v) => v < 0)
            ? `음수인 값의 부호를 빼고 더했다(답 $${e.last}$).`
            : `남은 값의 합에 $1$을 더 더했다(답 $${e.last}$).`,
        ],
      ],
    };
  },
  check([P, C, K]) {
    const [p, c, k] = [int(P), int(C), int(K)];
    need(k !== p && c !== 0 && p !== 0);
    const r = Math.round(Math.sqrt(Math.max(k - c, 0)));
    need(k - c > 0 && r * r === k - c, "근이 정수가 아니다");
    const cand = [...new Set([k, r, -r])];
    const good = (a: number) => new Set([p, a, a * a + c]).size === 3;
    const valid = cand.filter(good);
    need(valid.length >= 2 && valid.length < cand.length);
    const total = valid.reduce((x, y) => x + y, 0);
    // 줄마다의 중간값: 경우 · a=k 의 값 · 두 근 · 남는 근 · 합
    const kept = [r, -r].filter(good).slice(0, 1);
    return res(total, [k], [k * k + c], [r, -r], kept, [total]);
  },
});
