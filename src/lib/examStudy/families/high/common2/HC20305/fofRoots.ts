/**
 * 심화하 · 단답형(fix305a 3 — 응용에서 올림) — 이차함수 f(x)=a(x−r₁)(x−r₂)(펼친 꼴로 준다)에 대하여 방정식 f(f(x))=0 의 서로 다른 실근의 합 · 곱.
 * 결정적인 판단: f(f(x))=0 은 «f(x) 가 f(t)=0 의 근»이므로 f(x)=r₁ 또는 f(x)=r₂ 로 나누어 각각 푼다 — 두 식 가운데
 * 실근이 없는 식이나 중근인 식이 섞여, 판별식으로 식마다 실근을 가려야 한다.
 * 묶음 «f(f(x)) 의 실근»의 첫 유형이다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): f(x)=0 의 근으로 답함 · 실근이 없는 식의 근까지 근과 계수의 관계로
 * 셈 · 중근을 두 번 셈 · 어느 식이 실근이 없는지를 거꾸로 봄.
 * 설계는 «개수 · 합»이지만 개수는 계수 하나를 바꾸어도 같은 일이 많아 변조 시험을 못 지난다 — 합과 곱을 묻는다.
 * (x, y) 를 (−x, −y) 로 옮긴 f(−f(−x)) 꼴은 같은 문항이다(`same`).
 */
import { int, coef, E, eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, shift, steady, wrap } from "./kit";

const DISCRIMINANT = "h1-02-08-c1";
const ASK = ["합", "곱"];
/** 묻는 것(0 합 · 1 곱), 이차항의 계수 a, f 의 두 근 r₁ < r₂ */
type A = [form: number, a: number, r1: number, r2: number];

/** f(x)=r 의 판별식의 1/4 이 아닌 그대로의 판별식을 a² 로 나눈 값: (r₁−r₂)² + 4r/a 의 부호만 쓴다 */
const discSign = (a: number, r1: number, r2: number, r: number) =>
  Math.sign(a * (r1 - r2) ** 2 + 4 * r) * Math.sign(a);
/** f(x)=r 의 실근(서로 다른 것) — 합 · 곱 · 개수 */
function piece(a: number, r1: number, r2: number, r: number) {
  const s = discSign(a, r1, r2, r);
  const S = r1 + r2;
  // a(x−r₁)(x−r₂)=r ⇔ x²−Sx+(r₁r₂−r/a)=0
  const P = r1 * r2 - r / a;
  if (s < 0) return { k: 0, sum: 0, prod: 1, S, P };
  if (s === 0) return { k: 1, sum: S / 2, prod: S / 2, S, P };
  return { k: 2, sum: S, prod: P, S, P };
}
export function partsFof(form: number, a: number, r1: number, r2: number) {
  const p1 = piece(a, r1, r2, r1);
  const p2 = piece(a, r1, r2, r2);
  const value = form === 0 ? p1.sum + p2.sum : p1.prod * p2.prod;
  // 실근이 없는 식 · 중근인 식도 근과 계수의 관계로 두 근이 있다고 본 값
  const vieta = form === 0 ? p1.S + p2.S : p1.P * p2.P;
  // 어느 식이 실근이 없는지를 거꾸로(실근이 없는 식의 근과 계수의 관계를 대신 씀)
  const flip = [p1, p2].some((x) => x.k === 0)
    ? (() => {
        const none = p1.k === 0 ? p1 : p2;
        return form === 0 ? none.S : none.P;
      })()
    : NaN;
  return {
    p1,
    p2,
    value,
    branch:
      p1.k === 0 || p2.k === 0
        ? "실근이 없는 식이 섞임"
        : p1.k === 1 || p2.k === 1
          ? "중근인 식이 섞임"
          : "두 식 모두 서로 다른 두 실근",
    errors: {
      fZero: form === 0 ? r1 + r2 : r1 * r2,
      vieta,
      flip,
      // 중근을 두 번 셈 — 중근인 식이 있을 때만
      twice: ![p1, p2].some((x) => x.k === 1)
        ? NaN
        : form === 0
          ? p1.S * (p1.k ? 1 : 0) + p2.S * (p2.k ? 1 : 0)
          : (p1.k ? p1.P : 1) * (p2.k ? p2.P : 1),
    },
  };
}
const fOf = (a: number, r1: number, r2: number) =>
  C([a, -a * (r1 + r2), a * r1 * r2]);

/** 인쇄된 f 의 계수로: f(t)=0 의 정수근을 찾아 f(x)=t 마다 판별식으로 실근을 가린다(저작 식과 따로) */
function solveSlots(slots: readonly string[], form: number) {
  const f = E(slots[0]);
  const [a, b, c] = [2, 1, 0].map((d) => int(coef(f, "x", d)));
  need(a !== 0, "이차항");
  const roots: number[] = [];
  for (let t = -60; t <= 60; t += 1)
    if (a * t * t + b * t + c === 0) roots.push(t);
  need(roots.length === 2, "f 의 두 근이 정수가 아니다");
  let sum = 0;
  let prod = 1;
  let count = 0;
  for (const t of roots) {
    // ax²+bx+(c−t)=0
    const D = b * b - 4 * a * (c - t);
    if (D < 0) continue;
    count += D === 0 ? 1 : 2;
    if (D === 0) {
      sum += -b / (2 * a);
      prod *= -b / (2 * a);
    } else {
      sum += -b / a;
      prod *= (c - t) / a;
    }
  }
  const v = form === 0 ? sum : prod;
  need(Number.isInteger(v), "답이 정수가 아니다");
  return { roots, v, count };
}

export const fofRoots = spec<A>({
  key: "fof-zero-real-roots",
  format: "단답형",
  difficulty: "심화하",
  title: "f(f(x))=0 의 실근",
  ability: "reasoning",
  plan: "f(f(x))=0 을 f(x)=r₁ 또는 f(x)=r₂(r₁, r₂ 는 f 의 근)로 나누고, 식마다 판별식으로 실근이 있는지 가린 뒤 실근만 모은다.",
  why: "f(x) 가 f 의 근이 되어야 하므로 두 식으로 나뉜다 — 두 식 가운데 실근이 없거나 중근인 식이 섞일 수 있어 판별식으로 가려야 한다.",
  concepts: [4],
  pre: [DISCRIMINANT],
  bundle: "f(f(x)) 의 실근",
  // 실근이 하나뿐이면 합 · 곱을 묻지 않고 그 실근을 묻는다(fix305a 7 — 44 · 45)
  prompt: [
    ...ASK.map(
      (q) =>
        `이차함수 $f(x)=@$에 대하여 방정식 $f(f(x))=0$의 서로 다른 모든 실근의 ${q}을 구하시오.`,
    ),
    "이차함수 $f(x)=@$에 대하여 방정식 $f(f(x))=0$의 실근을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "a 는 ±1 · ±2 · 3, f 의 두 근 r₁ < r₂ 는 −8 ~ 8 의 정수, 묻는 것은 합 · 곱",
    when: "f(x)=0 의 근으로 답한 값 · 실근이 없는 식까지 근과 계수의 관계로 센 값 · 중근을 두 번 센 값 · 어느 식이 실근이 없는지 거꾸로 본 값이 정답과 다르다. 답이 발문에 보이지 않는다. 계수를 하나 바꾸면 답이 바뀐다.",
    branch: "실근이 없는 식이 섞임 / 중근인 식이 섞임",
    load: "f 의 계수의 절댓값 100 이하",
    each: () => {
      const out: A[] = [];
      for (const [form, a, r1, r2] of grid(
        [0, 1],
        [1, -1, 2, -2, 3],
        [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8],
        [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8],
      ))
        if (r1 < r2) out.push([form, a, r1, r2]);
      return spread(out, "h2-0305-fof-roots");
    },
    test: (form, a, r1, r2) => {
      const t = partsFof(form, a, r1, r2);
      const f = fOf(a, r1, r2);
      const slots = [f.tex];
      const cs = [a, -a * (r1 + r2), a * r1 * r2];
      if (cs.some((v) => Math.abs(v) > 100)) return "계수가 큼";
      if (!Number.isInteger(t.value)) return "답이 정수가 아님";
      if (t.value === 0) return "답이 0";
      if (Math.abs(t.value) > 400) return "답이 큼";
      if (r1 === 0 || r2 === 0) return "f 의 근이 0";
      if (t.p1.k === 2 && t.p2.k === 2) return "두 식 모두 두 실근";
      if (t.p1.k + t.p2.k === 0) return "실근이 없음";
      if ([t.p1, t.p2].some((x) => x.k === 1 && (r1 + r2) % 2 !== 0))
        return "중근이 정수가 아님";
      if (
        form === 1 &&
        [t.p1, t.p2].some((x) => x.k === 2 && !Number.isInteger(x.P))
      )
        return "곱이 정수가 아님";
      if (Object.values(t.errors).some((v) => v === t.value))
        return "오해의 답이 정답과 같음";
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots, form).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (
        steady(slots, (s) => {
          const v = solveSlots(s, form).v;
          return String(v);
        })
      )
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (form, a, r1, r2) => `${form}|${a}|${r1}|${r2}`,
    // f 가 같으면 묻는 것만 바꾼 같은 문항이다. (x, y)→(−x, −y) 로 옮기면 a → −a, 근 → −근.
    same: (_form, a, r1, r2) => {
      const k = [`${a}|${r1}|${r2}`, `${-a}|${-r2}|${-r1}`].sort()[0];
      return [`h2f5:fof:${k}`];
    },
    count: 10,
  },
  make(form, a, r1, r2) {
    const t = partsFof(form, a, r1, r2);
    const f = fOf(a, r1, r2);
    const fx = f.tex;
    const line = (r: number, x: ReturnType<typeof piece>) => {
      const g = C([a, -a * (r1 + r2), a * r1 * r2 - r]);
      const D = (a * (r1 + r2)) ** 2 - 4 * a * (a * r1 * r2 - r);
      const head = `$f(x)=${r}$, 곧 $${g.tex}=0$의 판별식은 $D=${D}`;
      if (x.k === 0) return `${head}<0$이므로 실근이 없다.`;
      if (x.k === 1) return `${head}$이므로 중근 $x=${x.S / 2}$을 가진다.`;
      return form === 0
        ? `${head}>0$이므로 서로 다른 두 실근을 가지고, 그 합은 $${x.S}$이다.`
        : `${head}>0$이므로 서로 다른 두 실근을 가지고, 그 곱은 $${x.P}$이다.`;
    };
    const parts = [t.p1, t.p2]
      .filter((x) => x.k > 0)
      .map((x) => (form === 0 ? x.sum : x.prod));
    const join =
      form === 0 ? parts.map(wrap).join("+") : parts.map(wrap).join("\\times ");
    const one = t.p1.k + t.p2.k === 1;
    return {
      branch: t.branch,
      form: one ? 2 : form,
      slots: [fx],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=${a === 1 ? "" : a === -1 ? "-" : a}(${shift(r1)})(${shift(r2)})$이므로 $f(t)=0$의 근은 $t=${r1}$, $t=${r2}$이다. 따라서 $f(f(x))=0$이면 $f(x)=${r1}$ 또는 $f(x)=${r2}$이다.`,
        line(r1, t.p1),
        line(r2, t.p2),
        one
          ? `따라서 실근은 $x=${t.value}$이다.`
          : t.p1.k === 0 || t.p2.k === 0
            ? `따라서 구하는 값은 $${t.value}$이다.`
            : `두 식의 실근은 서로 겹치지 않으므로 구하는 값은 $${join}=${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f 로 f 의 정수근을 다시 찾고, 식마다 판별식으로 실근을 가린다.
    const s = solveSlots(slots.map(String), form === 2 ? 0 : form);
    need(
      (form === 2) === (s.count === 1),
      "실근이 하나인지와 묻는 것이 맞지 않는다",
    );
    return res(num(s.v), [
      eq("t", num(s.roots[0]!)),
      eq("t", num(s.roots[1]!)),
    ]);
  },
});
