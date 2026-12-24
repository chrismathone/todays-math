/**
 * HC20205 A3 — A={k₁, k₂, a²}, B={k₂, a+d, m} 에서 A−B={k₁} 일 때 모든 정수 a 의 값의 합(응용 객관식 · 묶음 LD).
 * A−B={k₁} 이면 k₂, a² 는 B 에 속한다 → a²=a+d 또는 a²=m(k₂ 는 제곱수가 아니다). 구한 a 를 되넣으면 a+d=k₁ 인 값에서
 * k₁ 이 B 에 들어 A−B=∅ 가 되므로 버린다.
 *
 * d=t²−t(근 t, 1−t), m=r²(근 ±r). k₁, k₂ 는 제곱수가 아니다. 같은 문항: t · r · 버리는 값이 같은 것.
 * 오답: 되넣지 않음 · 한 경우를 빠뜨림 · 제곱근이나 근 하나만 — 모두 그 설명대로 계산한 값이다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { minus, norm, pickAt, rosterTex, signed, sum } from "./sets";

/** [k₁, k₂, t, r] */
type A = [number, number, number, number];
const SQUARE = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64]);
export function partsA3(k1: number, k2: number, t: number, r: number) {
  const [d, m] = [t * t - t, r * r];
  const c1 = norm([t, 1 - t]);
  const c2 = norm([r, -r]);
  const all = norm([...c1, ...c2]);
  const A = (a: number) => norm([k1, k2, a * a]);
  const B = (a: number) => norm([k2, a + d, m]);
  const ok = (a: number) => {
    const diff = minus(A(a), B(a));
    return diff.length === 1 && diff[0] === k1;
  };
  const valid = all.filter(ok);
  return { d, m, c1, c2, all, valid, A, B, value: sum(valid) };
}
/** 발문의 여섯 수 [A 의 둘, B 의 상수 · 더하는 수 · 상수, A−B 의 원소]에서 정수 a 를 하나씩 넣어 A−B 를 정의대로 구한 합 */
export function solveA3([k1, k2, k2b, d, m, k1b]: readonly number[]) {
  let total = 0;
  for (let a = -40; a <= 40; a += 1) {
    const A = norm([k1, k2, a * a]);
    const B = norm([k2b, a + d, m]);
    const diff = A.filter((x) => !B.includes(x));
    if (diff.length === 1 && diff[0] === k1b) total += a;
  }
  return total;
}
export function wrongsA3(
  k1: number,
  k2: number,
  t: number,
  r: number,
): [number, string][] {
  const p = partsA3(k1, k2, t, r);
  const v1 = p.valid.filter((a) => p.c1.includes(a));
  const v2 = p.valid.filter((a) => p.c2.includes(a));
  return [
    [sum(p.all), "구한 값을 되넣어 $A-B$를 확인하지 않았다."],
    [sum(v1), `$a^2=${p.m}$인 경우를 빠뜨렸다.`],
    [sum(v2), `$a^2=a+${p.d}$인 경우를 빠뜨렸다.`],
    [
      sum(p.valid.filter((a) => a !== -r)),
      `$a^2=${p.m}$에서 $a=${r}$만 보았다.`,
    ],
    [
      sum(p.valid.filter((a) => a !== 1 - t)),
      `$a^2=a+${p.d}$에서 $a=${t}$만 보았다.`,
    ],
    [
      sum([...p.c1, r]),
      `$a^2=${p.m}$에서 $a=${r}$만 보고, 되넣어 확인하지 않았다.`,
    ],
    [
      sum(p.valid.filter((a) => a !== t)),
      `$a^2=a+${p.d}$에서 $a=${1 - t}$만 보았다.`,
    ],
    [p.valid.length, "$a$의 값의 합 대신 $a$의 값의 개수를 구했다."],
    [sum(p.all) - sum(p.valid), "되넣어 조건에 맞지 않는 값만 남겼다."],
    [
      sum(
        norm([-t, t - 1, ...p.c2]).filter(
          (a) => minus(p.A(a), p.B(a)).join() === `${k1}`,
        ),
      ),
      `$a^2=a+${p.d}$의 두 근을 $${-t}$, $${t - 1}$로 잘못 구했다.`,
    ],
  ];
}

export const differenceGivenLetter = spec<A>({
  key: "difference-given-letter",
  format: "객관식",
  difficulty: "응용",
  title: "차집합이 주어질 때 문자의 값",
  ability: "reasoning",
  plan: "A−B 에 들지 않는 A 의 원소는 B 에 속함을 써서 a 의 후보를 구하고, 되넣어 A−B 가 주어진 집합과 같은지 확인한다.",
  why: "A−B 가 주어지면 A 의 나머지 원소는 B 에 속해야 하고, 구한 값을 되넣으면 B 가 바뀌어 A−B 가 달라질 수 있다.",
  concepts: [3, 8],
  pre: [],
  bundle: "LD",
  prompt:
    "두 집합 $A=\\{@, @, a^2\\}$, $B=\\{@, a+@, @\\}$에 대하여 $A-B=\\{@\\}$일 때, 모든 정수 $a$의 값의 합은?",
  args: [],
  more: {
    domain: "k₁, k₂ 는 2 ~ 15 의 제곱수가 아닌 수, t 2 ~ 5, r 1 ~ 6",
    when: "버리는 값이 있고 남는 값이 둘 이상 · 오답이 넷 이상이고 모두 정답과 다르다.",
    branch: "버리는 값이 양수 / 음수",
    load: "후보 넷",
    each: () => {
      const out: A[] = [];
      for (let k1 = 2; k1 <= 15; k1 += 1)
        for (let k2 = 2; k2 <= 15; k2 += 1)
          for (let t = 2; t <= 5; t += 1)
            for (let r = 1; r <= 6; r += 1) out.push([k1, k2, t, r]);
      // 버리는 값의 자리가 한쪽으로 몰리지 않게 섞는다(결정적)
      const key = ([k1, k2, t, r]: A) =>
        (k1 * 7 + k2 * 11 + t * 5 + r * 3) % 19;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (k1, k2, t, r) => {
      if (SQUARE.has(k1) || SQUARE.has(k2) || k1 === k2) return "제곱수";
      const p = partsA3(k1, k2, t, r);
      if (p.all.length !== 4) return "후보가 겹침";
      if (p.valid.length === p.all.length) return "버리는 값이 없음";
      if (p.valid.length < 2 || p.value === 0) return "남는 값";
      if (k2 === p.m) return "원소가 겹침";
      // 발문의 수 하나를 1 키워도 합이 같으면 그 수가 답을 가르지 않는다(변조 시험과 같은 바꿈)
      const six = [k1, k2, k2, p.d, p.m, k1];
      if (
        six.some(
          (_, i) =>
            solveA3(six.map((x, j) => (i === j ? x + 1 : x))) === p.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      const w = wrongsA3(k1, k2, t, r).filter(([x]) => x !== p.value);
      if (new Set(w.map(([x]) => x)).size < 4) return "오답이 모자람";
      // fix205a 22: 이 유형의 핵심 실수(되넣어 확인하지 않음)의 값은 늘 보기에 든다.
      const shown = pickAt(
        wrongsA3(k1, k2, t, r),
        p.value,
        k1 + k2 + t * 2 + r * 3,
      );
      return (
        !shown.some(([x]) => x === sum(p.all)) && "되넣지 않은 값이 보기에 없음"
      );
    },
    count: 10,
    // fix205a 8: 두 이차식(a²=a+d · a²=m)이 같으면 버리는 값만 달라도 같은 문항으로 본다.
    twin: (_k1, _k2, t, r) => `${t}:${r}`,
    same: (k1, _k2, t, r) => [`A3:${t}:${r}:${k1 - (t * t - t)}`],
    // 묶음 LD 의 바탕(후보 구하기)만 하고 되넣어 버리지 않은 답
    drop: (k1, k2, t, r) => sum(partsA3(k1, k2, t, r).all),
    audit: (k1, k2, t, r) => {
      const p = partsA3(k1, k2, t, r);
      return (
        wrongsA3(k1, k2, t, r)[0][0] === p.value &&
        "되넣지 않은 오답이 정답과 같다"
      );
    },
  },
  make(k1, k2, t, r) {
    const p = partsA3(k1, k2, t, r);
    // k₁ 이 제곱수가 아니므로 버리는 값은 늘 a²=m 의 근(a+d=k₁ 이 t 나 1−t 이면 k₁ 이 제곱수) — 그 부호로 가른다
    const branch = p.valid.includes(r)
      ? "버리는 값이 음수"
      : "버리는 값이 양수";
    const check = p.all
      .map((a) => {
        const B = p.B(a);
        const diff = minus(p.A(a), B);
        return p.valid.includes(a)
          ? `$a=${a}$이면 $A=${rosterTex(p.A(a))}$, $B=${rosterTex(B)}$이므로 $A-B=${rosterTex(diff)}$이다.`
          : `$a=${a}$이면 $a+${p.d}=${a + p.d}$이므로 $B=${rosterTex(B)}$이고 $A-B=${rosterTex(diff)}$이므로 조건에 맞지 않는다.`;
      })
      .join(" ");
    return {
      branch,
      slots: [k1, k2, k2, p.d, p.m, k1],
      answer: `$${p.value}$`,
      wrong: pickAt(wrongsA3(k1, k2, t, r), p.value, k1 + k2 + t * 2 + r * 3),
      steps: [
        `$A-B=\\{${k1}\\}$이므로 $${k1}\\notin B$이고, $A$의 나머지 원소 $${k2}$, $a^2$은 $B$에 속한다.`,
        `$a$는 정수이고 $${k2}$는 제곱수가 아니므로 $a^2\\ne ${k2}$이다. 따라서 $a^2=a+${p.d}$ 또는 $a^2=${p.m}$이다.`,
        `$a^2=a+${p.d}$에서 $(a${signed(-t)})(a${signed(t - 1)})=0$이므로 $a=${t}$ 또는 $a=${1 - t}$이고, $a^2=${p.m}$에서 $a=${r}$ 또는 $a=${-r}$이다.`,
        check,
        `따라서 $a$의 값은 ${p.valid.map((a) => `$${a}$`).join(", ")}이고, 그 합은 $${p.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 6);
    return res(solveA3(v));
  },
});
