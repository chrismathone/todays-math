/**
 * HC20205 M6 — 실수 전체의 집합 U 의 두 부분집합 A={x | x²+bx+c ≥ 0 (또는 > 0)}, B={x | |x−a|<r} 에서 Aᶜ⊂B 인 정수 a 의
 * 개수(심화중 서술형 · 묶음 IC).
 *
 * 판단 둘 이상(심화중): ① A 의 여집합은 부등호를 뒤집은 해 — ≥ 이면 Aᶜ 는 열린 구간 (α, β), > 이면 닫힌 구간 [α, β] ②
 * 열린 구간 B 에 들려면 끝을 견주는데, Aᶜ 의 끝이 Aᶜ 에 드는지에 따라 등호가 갈린다(열림 ⊂ 열림 은 등호 허용 · 닫힘 ⊂ 열림
 * 은 등호 없음) ③ 두 끝의 조건을 모아 정수 a 를 센다.
 * 같은 문항: r · β−α · 부등호가 같은 것(옮긴 것). 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ, QUAD_INEQ } from "./pre";
import { signed } from "./sets";

/** [부등호(0: ≥ · 1: >), α, β, r] */
type A = [number, number, number, number];
const REL = ["\\ge", ">"];
/** 발문의 수 [b, c, r] 와 부등호로 Aᶜ⊂B 인 정수 a 를 센다 — 근을 구해 끝을 견준다 */
export function countM6(form: number, b: number, c: number, r: number) {
  const D = b * b - 4 * c;
  need(D > 0 && r >= 1 && r <= 50);
  const [al, be] = [(-b - Math.sqrt(D)) / 2, (-b + Math.sqrt(D)) / 2];
  let n = 0;
  for (let a = Math.floor(al) - r - 60; a <= Math.ceil(be) + r + 60; a += 1) {
    // Aᶜ 가 열린 구간(≥)이면 끝이 같아도 되고, 닫힌 구간(>)이면 끝이 B 안에 있어야 한다
    const ok =
      form === 0 ? a - r <= al && be <= a + r : a - r < al && be < a + r;
    if (ok) n += 1;
  }
  return n;
}
export function partsM6(s: number, al: number, be: number, r: number) {
  const [b, c] = [-(al + be), al * be];
  const [lo, hi] = [be - r, al + r];
  return { b, c, lo, hi, value: countM6(s, b, c, r) };
}
export function errorsM6(s: number, al: number, be: number, r: number) {
  const t = partsM6(s, al, be, r);
  return {
    // 기준 1: Aᶜ 의 끝의 등호를 거꾸로(열림 ↔ 닫힘)
    flip: countM6(1 - s, t.b, t.c, r),
    // 기준 2: a−r≤α 를 a≤α−r 로 풂 — 두 끝이 엇갈려 없음
    solve: 0,
    // 기준 3: ≥ 이면 끝을 빼고, > 이면 끝을 넣고 셈
    ends: s ? t.value + 2 : t.value - 2,
    // 기준 4: 끝끼리의 차를 개수로
    gap: t.value - 1,
  };
}

export const complementIntervalSubset = spec<A>({
  key: "complement-interval-subset",
  format: "서술형",
  difficulty: "심화중",
  title: "이차부등식의 해집합의 여집합이 구간에 포함될 조건",
  ability: "reasoning",
  plan: "A 의 여집합을 부등호를 뒤집은 해로 구하고, Aᶜ 의 끝이 Aᶜ 에 드는지에 따라 등호를 가려 B 의 끝과 견준 뒤 정수 a 를 센다.",
  why: "여집합은 부등호를 뒤집은 해라 끝의 등호도 뒤집힌다 — 열린 구간 B 에 넣을 때 그 등호가 a 의 범위의 끝을 정한다.",
  concepts: [2, 7],
  pre: [QUAD_INEQ, ABS_INEQ],
  bundle: "IC",
  signed: true,
  prompt: REL.map(
    (rel) =>
      `실수 전체의 집합을 전체집합 $U$라 하고, $U$의 두 부분집합 $A=\\{x\\mid x^2+@x+@${rel} 0\\}$, $B=\\{x\\mid |x-a|<@\\}$에 대하여 $A^{C}\\subset B$가 되도록 하는 정수 $a$의 개수를 구하는 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "두 근 α < β 는 −6 ~ 8 의 정수, b · c 는 0 이 아님, r 은 2 ~ 8 이고 β−α < 2r",
    when: "흔한 오류가 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "≥ / >",
    load: "끝 둘",
    each: () => {
      const out: A[] = [];
      for (let s = 0; s < 2; s += 1)
        for (let al = -6; al <= 8; al += 1)
          for (let be = al + 1; be <= 8; be += 1)
            for (let r = 2; r <= 8; r += 1) out.push([s, al, be, r]);
      const key = ([s, al, be, r]: A) =>
        (s * 5 + al * 7 + be * 11 + r * 3 + 200) % 17;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (s, al, be, r) => {
      const t = partsM6(s, al, be, r);
      if (t.b === 0 || t.c === 0) return "계수가 0";
      if (be - al >= 2 * r - (s ? 1 : 0)) return "a 가 모자람";
      const e = errorsM6(s, al, be, r);
      if ([e.flip, e.solve, e.ends, e.gap].includes(t.value) || t.value < 2)
        return "오류가 정답과 같음";
      const up = (x: number) => (x < 0 ? x - 1 : x + 1);
      const v3 = [t.b, t.c, r];
      for (let i = 0; i < 3; i += 1) {
        const w = v3.map((x, j) => (i === j ? up(x) : x));
        if (
          w[0] * w[0] - 4 * w[1] > 0 &&
          countM6(s, w[0], w[1], w[2]) === t.value
        )
          return "수 하나를 바꾸어도 같음";
      }
      return false;
    },
    count: 10,
    twin: (s, al, be, r) => `${s}:${be - al}:${r}`,
    same: (s, al, be, r) => [`M6:${s}:${be - al}:${r}`],
    // 묶음 IC 의 바탕(여집합 · 구간)만 하고 끝의 등호를 뒤집지 않은 답
    drop: (s, al, be, r) => errorsM6(s, al, be, r).flip,
    audit: (s, al, be, r) => {
      const e = errorsM6(s, al, be, r);
      return (
        e.flip === partsM6(s, al, be, r).value &&
        "등호를 뒤집지 않은 오류가 정답과 같다"
      );
    },
  },
  make(s, al, be, r) {
    const t = partsM6(s, al, be, r);
    const e = errorsM6(s, al, be, r);
    const rel = REL[s];
    const [inA, inC] = s ? ["<", "\\le"] : ["\\le", "<"];
    const le = s ? "<" : "\\le";
    const ge = s ? ">" : "\\ge";
    const [lo, hi] = s ? [t.lo + 1, t.hi - 1] : [t.lo, t.hi];
    return {
      branch: s ? ">" : "≥",
      form: s,
      slots: [t.b, t.c, r],
      answer: `$${t.value}$`,
      steps: [
        `$x^2${signed(t.b)}x${signed(t.c)}${rel} 0$에서 $(x${signed(-al)})(x${signed(-be)})${rel} 0$이므로 $A$는 $x${inA} ${al}$ 또는 $x${s ? ">" : "\\ge"} ${be}$인 실수의 집합이다.`,
        [
          `$A^{C}$는 $${al}${inC} x${inC} ${be}$인 실수 $x$의 집합이다.`,
          "끝은 맞으나 등호 하나가 틀렸다(두 끝의 등호를 모두 바꾸었으면 $0$점이다).",
          "부등호를 뒤집은 이차부등식을 풀어도 된다.",
          `$A^{C}$의 끝의 등호를 거꾸로 두었다(답 $${e.flip}$).`,
          undefined,
          { points: 2, evidence: `$${al}${inC} x${inC} ${be}$` },
        ],
        `$B$는 $a-${r}<x<a+${r}$인 실수의 집합이다.`,
        [
          // 재검토(HC20205b) 8: 이 유형의 핵심인 등호의 까닭을 만점 문장과 볼 증거에 둔다
          s
            ? `$A^{C}$의 끝 $${al}$, $${be}$도 $B$에 속해야 하므로 등호 없이 $a-${r}${le} ${al}$이고 $a+${r}${ge} ${be}$이다.`
            : `$A^{C}$의 끝은 $A^{C}$에 속하지 않아 $B$의 끝과 같아도 되므로 $a-${r}${le} ${al}$이고 $a+${r}${ge} ${be}$이다.`,
          "두 조건 가운데 하나의 등호가 틀렸다.",
          "수직선에 두 구간을 그려 끝을 견주어도 된다.",
          `$a\\le ${al}-${r}$, $a\\ge ${be}+${r}$로 풀어 범위가 없다고 했다(맞는 값이 없다).`,
          undefined,
          {
            points: 2,
            evidence: `${s ? `끝 $${al}$, $${be}$가 $B$에 속함(등호 없음)` : `끝이 $A^{C}$에 속하지 않음(등호 허용)`} · $a-${r}${le} ${al}$ · $a+${r}${ge} ${be}$`,
          },
        ],
        [
          `$${t.lo}${le} a${le} ${t.hi}$`,
          "한쪽 끝만 맞게 구했다.",
          "두 범위를 수직선에서 겹쳐도 된다.",
          s
            ? `양 끝을 넣어 셌다(답 $${e.ends}$).`
            : `양 끝을 빼고 셌다(답 $${e.ends}$).`,
          undefined,
          { points: 2, evidence: `$${t.lo}${le} a${le} ${t.hi}$` },
        ],
        [
          `정수 $a$는 $${lo}$부터 $${hi}$까지 $${t.value}$개이다.`,
          "",
          "정수를 하나씩 적어 세어도 된다.",
          `끝끼리의 차를 개수로 썼다(답 $${e.gap}$).`,
          undefined,
          {
            points: 1,
            evidence: `범위 안의 정수를 센 과정 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `따라서 정수 $a$의 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [b, c, r] = slots.map(int);
    const D = b * b - 4 * c;
    const q = Math.round(Math.sqrt(D));
    need(q * q === D && (q - b) % 2 === 0);
    const [al, be] = [(-b - q) / 2, (-b + q) / 2];
    const v = countM6(form, b, c, r);
    // 채점 줄마다: Aᶜ 의 끝 / B 와 견준 끝 / a 의 범위 / 개수
    return res(v, [al, be], [al, be], [be - r, al + r], [v]);
  },
});
