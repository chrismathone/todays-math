/**
 * HC20201 M2 — A={a, b, c}(a<b<c 인 자연수) 로 만든 B={x+y ∣ x∈A, y∈A} 의 가장 작은 원소 · 가장 큰 원소와 원소 하나 t 로
 * b 를 되찾는다(심화하 객관식).
 * 가장 작은 원소는 2a, 가장 큰 원소는 2c 다(합의 차례). 가운데 원소 a+b, a+c, 2b, b+c 의 차례는 b 에 따라 바뀌므로
 * t 가 그 가운데 어느 것인지 경우를 나누고, 경우마다 a<b<c 를 확인한다.
 * 오답은 저마다 흔한 잘못(차례를 하나로 정함 · 조건을 안 봄 · B 의 원소를 A 의 원소로 봄 · 가장 작은 원소를 a 로 봄)대로
 * 끝까지 계산한 값이다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { gcd, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";

/** [a, c, t] */
type A = [number, number, number];
const NAMES = ["a+b", "2b", "b+c"] as const;
/** t 가 a+b · 2b · b+c 일 때의 b(정수가 아니면 NaN) */
export function casesM2(a: number, c: number, t: number) {
  return [t - a, t % 2 ? NaN : t / 2, t - c].map((b, i) => ({
    name: NAMES[i]!,
    b,
    ok: Number.isInteger(b) && a < b && b < c,
  }));
}
export const rightM2 = (a: number, c: number, t: number) =>
  sum(
    casesM2(a, c, t)
      .filter((x) => x.ok)
      .map((x) => x.b),
  );
/** 흔한 잘못: [값, 설명] */
export function slipsM2(a: number, c: number, t: number): [number, string][] {
  const cs = casesM2(a, c, t);
  const ok = cs.filter((x) => x.ok);
  const out: [number, string][] = [];
  for (const x of ok)
    out.push([x.b, `$${t}$를 $${x.name}$로만 보아 차례를 하나로 정했다.`]);
  const ints = cs.filter((x) => Number.isInteger(x.b) && x.b > 0);
  if (ints.length > ok.length)
    out.push([
      sum(ints.map((x) => x.b)),
      `경우마다 $a<b<c$인지 확인하지 않고 구한 값을 모두 더했다.`,
    ]);
  if (a < t && t < c)
    out.push([t, `$${t}\\in B$를 $${t}\\in A$로 보아 $b=${t}$라 하였다.`]);
  // 가장 작은 원소를 a, 가장 큰 원소를 c 로 본 잘못 — 그대로 경우를 나누어 끝까지 간다
  const [a2, c2] = [2 * a, 2 * c];
  const wrongA = casesM2(a2, c2, t).filter((x) => x.ok);
  if (wrongA.length)
    out.push([
      sum(wrongA.map((x) => x.b)),
      `가장 작은 원소 $${2 * a}$를 $a$, 가장 큰 원소 $${2 * c}$를 $c$로 보았다.`,
    ]);
  const right = rightM2(a, c, t);
  const seen = new Set([right]);
  return out.filter(([v]) => v > 0 && !seen.has(v) && !!seen.add(v));
}
/** 정답이 크기 차례로 놓일 자리가 조건마다 고르게 — 잘못 넷을 골라 자리를 정한다 */
function pickFour(a: number, c: number, t: number): [number, string][] {
  const right = rightM2(a, c, t);
  const ws = slipsM2(a, c, t);
  const target = (a * 7 + c * 3 + t) % 5;
  let best: [number, string][] = [];
  const go = (from: number, got: [number, string][]) => {
    if (got.length === 4) {
      const r = (s: [number, string][]) => s.filter(([w]) => w < right).length;
      if (
        !best.length ||
        Math.abs(r(got) - target) < Math.abs(r(best) - target)
      )
        best = got;
      return;
    }
    for (let i = from; i < ws.length; i += 1) go(i + 1, [...got, ws[i]!]);
  };
  go(0, []);
  return best;
}

export const sumsetRecover = spec<A>({
  key: "sumset-recover",
  format: "객관식",
  // 앞 단원의 판단이 없어 심화하(심화 검토 — 문항은 통과)
  difficulty: "심화하",
  title: "두 원소의 합으로 만든 집합에서 원소 되찾기",
  ability: "reasoning",
  plan: "가장 작은 원소와 가장 큰 원소로 a, c 를 구하고, 주어진 원소가 가운데 원소 가운데 어느 것인지 경우를 나누어 b 를 구한다.",
  why: "합의 차례로 가장 작은 원소와 가장 큰 원소를 정하고, 가운데 원소의 차례는 정해지지 않으므로 경우를 나누어 조건 a<b<c 로 확인해야 한다.",
  concepts: [6, 3],
  pre: [],
  prompt:
    "세 자연수 $a$, $b$, $c$ $(a<b<c)$와 두 집합 $A=\\{a, b, c\\}$, $B=\\{x+y\\mid x\\in A,\\ y\\in A\\}$에 대하여 집합 $B$의 가장 작은 원소가 $@$, 가장 큰 원소가 $@$이고 $@\\in B$일 때, 가능한 모든 $b$의 값의 합은?",
  args: [],
  more: {
    domain: "a 는 1 ~ 5, c 는 a+3 ~ 14, t 는 2a 와 2c 사이(a+c 아님)",
    when: "a<b<c 를 만족시키는 경우가 둘이고, 버리는 경우(자연수가 아님 · 조건에 맞지 않음)가 하나 있다. 흔한 잘못이 넷 이상 서로 다르고 정답과 다르다.",
    branch: "a+b 의 경우를 버림 / 2b 의 경우를 버림 / b+c 의 경우를 버림",
    load: "경우 셋",
    each: () => {
      const out: A[] = [];
      for (let a = 1; a <= 5; a += 1)
        for (let c = a + 3; c <= 14; c += 1)
          for (let t = 2 * a + 1; t < 2 * c; t += 1)
            if (t !== a + c) out.push([a, c, t]);
      return out;
    },
    test: (a, c, t) => {
      const cs = casesM2(a, c, t);
      const ok = cs.filter((x) => x.ok);
      return (
        (ok.length < 2 && "남는 경우가 둘보다 적음") ||
        (ok.length === cs.length && "버리는 경우가 없음") ||
        (slipsM2(a, c, t).length < 4 && "잘못이 넷보다 적음") ||
        ([2 * a, 2 * c, t].includes(rightM2(a, c, t)) && "답이 발문의 수")
      );
    },
    audit: (a, c, t) => {
      const right = rightM2(a, c, t);
      const four = pickFour(a, c, t);
      return (
        (four.length !== 4 && "잘못이 넷이 아님") ||
        (four.some(([w]) => w === right) && "잘못이 정답과 같음") ||
        false
      );
    },
    count: 10,
    // a, b, c 를 모두 d 만큼 옮기면 B 가 2d 옮겨진 같은 문항, 모두 g 배 한 것도 같다. 차례를 뒤집는 x → a+c−x 도 같다.
    twin: (a, c, t) => {
      const [w, u] = [c - a, Math.min(t - 2 * a, 2 * c - t)];
      const g = gcd(w, u);
      return `${w / g},${u / g}`;
    },
    same: (a, c, t) => [`sumset:${2 * a},${2 * c},${t}`],
  },
  make(a, c, t) {
    const cs = casesM2(a, c, t);
    const ok = cs.filter((x) => x.ok).map((x) => x.b);
    const right = sum(ok);
    const line = (x: (typeof cs)[number]) => {
      const eqn = `${x.name}=${t}`;
      if (!Number.isInteger(x.b)) return `$${eqn}$이면 $b$가 자연수가 아니다`;
      return `$${eqn}$이면 $b=${x.b}$이고, ${x.ok ? `$${a}<${x.b}<${c}$이므로 알맞다` : `$${a}<b<${c}$를 만족시키지 않으므로 버린다`}`;
    };
    return {
      branch: `${cs.find((x) => !x.ok)!.name} 의 경우를 버림`,
      slots: [2 * a, 2 * c, t],
      answer: `$${right}$`,
      steps: [
        `$a<b<c$이므로 $B$의 가장 작은 원소는 $2a$, 가장 큰 원소는 $2c$이다. 따라서 $2a=${2 * a}$, $2c=${2 * c}$에서 $a=${a}$, $c=${c}$이다.`,
        `$B$의 나머지 원소는 $a+b$, $a+c=${a + c}$, $2b$, $b+c$이고, 이 가운데 $a+c$를 뺀 셋의 차례는 $b$에 따라 바뀐다. $${t}\\ne ${a + c}$이므로 $${t}$는 $a+b$, $2b$, $b+c$ 가운데 하나이다.`,
        `${cs.map(line).join(". ")}.`,
        `따라서 가능한 $b$는 $${ok.join("$, $")}$이고, 그 합은 $${sumTex(ok)}=${right}$이다.`,
      ],
      wrong: pickFour(a, c, t).map(([w, why]): Wrong => [`$${w}$`, why]),
    };
  },
  check(slots, _form, choices) {
    const [m, M, t] = slots.map(int);
    need(m % 2 === 0 && M % 2 === 0 && m < t && t < M);
    const [a, c] = [m / 2, M / 2];
    need(t !== a + c, "주어진 원소가 a+c 이면 b 를 정할 수 없다");
    // b 를 자연수마다 넣어 B 를 만들어 본다(경우를 나누지 않는다)
    const ok = Array.from({ length: c - a - 1 }, (_, i) => a + 1 + i).filter(
      (b) => [a, b, c].some((x) => [a, b, c].some((y) => x + y === t)),
    );
    need(ok.length >= 2);
    const total = ok.reduce((x, y) => x + y, 0);
    const hit = choices.filter((ch) => ch.trim() === `$${total}$`);
    need(hit.length === 1, "정답인 보기가 하나가 아니다");
    return res(hit[0]!, [a, c], ok);
  },
});
