/**
 * HC20202 H3 — |x² − px + c| < k (또는 ≤ k) 를 만족시키는 정수 x 의 집합의 원소의 개수(심화하 서술형).
 *
 * −k < x² − px + c < k 의 두 부등식으로 나눈다: (1) x² − px + c − k < 0 → α < x < β, (2) x² − px + c + k > 0 → x < γ 또는
 * x > δ (α < γ ≤ δ < β, 근은 모두 정수). 두 범위를 함께 만족시키는 정수를 센다. 줄마다의 흔한 오류:
 * (1) 만 풀고 셈 · (2) 의 부등호 방향을 반대로(γ < x < δ) · 끝 값의 포함을 거꾸로 — 모두 정답과 다른 개수다(`audit`).
 * 평행이동(x 를 x + t 로)하면 같은 문항이므로 근 사이의 간격이 열쇠다.
 *
 * 재검토 HC20202a(결정 18 · 20 · 붙임 2 의 막는 흠 2 · 4 · 10 · 13): 열 문항 모두 작은 근이 1 이라 원소가 자연수뿐이었다 —
 * 196 · 197 · 198 · 199 · 201 을 평행이동해 0 과 음수가 들게 한다(200 과 201 의 식이 같던 것도 이것으로 갈린다). «(1) 만 풀었다»는
 * 둘째 부등식을 안 본 실수라 기준 2 로 옮기고, 기준 1 에는 첫 부등식의 끝 값 실수, 기준 3 에는 한쪽 구간만 센 실수를 둔다.
 * ≥ 꼴의 그래프 풀이는 «x 축과 만나거나 위에 있는 범위»다. 정수를 차례로 넣는 풀이는 모든 기준에서 받는다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ, QUAD_INEQ } from "./pre";

/** [꼴(0 <, 1 ≤), p, α, γ] — β = p − α, δ = p − γ */
type A = [number, number, number, number];
const signed = (c: number, t: string) =>
  c === 0
    ? ""
    : c > 0
      ? `+${c === 1 && t ? "" : c}${t}`
      : `-${c === -1 && t ? "" : -c}${t}`;
const lin = (r: number) => (r === 0 ? "x" : `(x${signed(-r, "")})`);
export function partsH3(form: number, p: number, al: number, ga: number) {
  const be = p - al;
  const de = p - ga;
  const k = (ga * de - al * be) / 2;
  const c = al * be + k;
  const strict = form === 0;
  const xs: number[] = [];
  for (let x = al - 3; x <= be + 3; x += 1) xs.push(x);
  const q1 = (x: number) => (x - al) * (x - be);
  const q2 = (x: number) => (x - ga) * (x - de);
  const c1 = (x: number, s = strict) => (s ? q1(x) < 0 : q1(x) <= 0);
  const c2 = (x: number, s = strict) => (s ? q2(x) > 0 : q2(x) >= 0);
  const sol = xs.filter((x) => c1(x) && c2(x));
  return {
    be,
    de,
    k,
    c,
    sol,
    answer: sol.length,
    errors: {
      // 기준 1: 첫 부등식의 끝 값 α, β 의 포함을 거꾸로
      ends1: xs.filter((x) => c1(x, !strict) && c2(x)).length,
      // 기준 2: (1) 만 풀었다
      only1: xs.filter((x) => c1(x)).length,
      // 기준 2: (2) 의 부등호를 반대로 — γ, δ 사이
      flip2: xs.filter((x) => c1(x) && (strict ? q2(x) < 0 : q2(x) <= 0))
        .length,
      // 기준 3: 겹치는 두 구간 가운데 x < γ 쪽만 셈
      half: sol.filter((x) => x < ga).length,
    },
  };
}
const inner = (p: number, c: number) => `x^2${signed(-p, "x")}${signed(c, "")}`;

export const absQuadraticCount = spec<A>({
  key: "abs-quadratic-count",
  format: "서술형",
  difficulty: "심화하",
  title: "절댓값이 든 이차부등식을 만족시키는 정수의 집합의 원소의 개수",
  ability: "reasoning",
  plan: "절댓값 부등식을 두 이차부등식으로 나누어 각각 풀고, 두 범위를 함께 만족시키는 정수를 센다.",
  why: "−k < f(x) < k 를 두 부등식으로 나누어 하나는 사이, 하나는 바깥의 범위로 풀고, 끝 값의 포함과 두 범위의 공통 부분을 판단해야 한다.",
  concepts: [3],
  pre: [ABS_INEQ, QUAD_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid |@|<@,\\ x\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하고, 그 과정을 서술하시오.",
    "집합 $A=\\{x\\mid |@|\\le @,\\ x\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "p 는 1 ~ 16, 근 1 ≤ α < γ ≤ δ < β 는 정수(α + β = γ + δ = p), k ≤ 30, |c| ≤ 40",
    when: "흔한 오류 셋의 개수가 정답과 다르다. ≤ 꼴은 γ < δ(둘째 부등식이 늘 참이 아니다).",
    branch: "부등호가 < / ≤",
    load: "정수 열넷 이하",
    // 열 문항을 적어 둔다. 196 · 197 · 198 · 199 · 201 은 평행이동해 근에 음수가 든 것(α < 0 — 재검토 HC20202a 결정 18).
    // 근이 0 을 가운데로 대칭이면(p = 0) x 를 −x 로 바꾼 변조가 해설에서 안 갈려 쓰지 않는다.
    each: () => [
      [1, 11, 1, 4],
      [0, 4, -2, 2],
      [1, 6, -2, 2],
      [0, -3, -4, -2],
      [1, 5, -1, 0],
      [0, 8, 1, 3],
      [1, 4, -1, 1],
      [0, 9, 1, 4],
      [1, 9, 1, 3],
      [0, 10, 1, 3],
    ],
    test: (form, p, al, ga) => {
      const t = partsH3(form, p, al, ga);
      const errs = Object.values(t.errors);
      return (
        (!Number.isInteger(t.k) && "k 가 정수가 아님") ||
        (t.k <= 0 && "k 가 양수가 아님") ||
        (t.k > 30 && "k 가 큼") ||
        (Math.abs(t.c) > 40 && "상수가 큼") ||
        ([al, t.be].includes(t.k) && "근이 k 와 같음") ||
        (t.answer < 2 && "원소가 적음") ||
        (t.answer > 14 && "원소가 많음") ||
        (p === 0 && "근이 0 을 가운데로 대칭") ||
        (form === 1 && ga === t.de && "둘째 부등식이 늘 참") ||
        (errs.includes(t.answer) && "오류의 답이 정답과 같음") ||
        ([p, Math.abs(t.c), t.k].includes(t.answer) && "답이 발문에 있음")
      );
    },
    count: 10,
    // 평행이동한 것은 같은 문항 — 근 사이의 간격과 부등호가 열쇠
    twin: (form, p, al, ga) => `${form},${ga - al},${p - 2 * ga}`,
    audit: (form, p, al, ga) => {
      const t = partsH3(form, p, al, ga);
      // 이 감사는 |f(x)| 를 정수마다 직접 계산해 센다
      let n = 0;
      for (let x = -60; x <= 60; x += 1) {
        const v = Math.abs(x * x - p * x + t.c);
        if (form === 0 ? v < t.k : v <= t.k) n += 1;
      }
      if (n !== t.answer) return "직접 센 개수와 다르다";
      return (
        Object.values(t.errors).includes(t.answer) && "오류의 답이 정답과 같다"
      );
    },
  },
  make(form, p, al, ga) {
    const t = partsH3(form, p, al, ga);
    const f = inner(p, t.c);
    const [lt, gt, le] =
      form === 0 ? ["<", ">", "<"] : ["\\le", "\\ge", "\\le"];
    const range1 = `${al}${le} x${le} ${t.be}`;
    const range2 =
      ga === t.de
        ? form === 0
          ? `x\\ne ${ga}`
          : "모든 실수 x"
        : `x${lt} ${ga}$ 또는 $x${gt} ${t.de}`;
    const flipRange =
      ga === t.de
        ? `${lin(ga)}^2<0`
        : form === 0
          ? `${ga}<x<${t.de}`
          : `${ga}\\le x\\le ${t.de}`;
    const flipTail = ga === t.de ? "으로 풀어 해가 없다고 보았다" : "로 풀었다";
    const byOne =
      "정수를 차례로 넣어 조건을 만족시키는 것과 아닌 것을 가려 세어도 된다.";
    const endsA = `${al}, ${t.be}`;
    return {
      branch: form === 0 ? "부등호가 <" : "부등호가 ≤",
      form,
      slots: [f, t.k],
      answer: `$${t.answer}$`,
      steps: [
        `$|${f}|${lt} ${t.k}$이면 $-${t.k}${lt} ${f}${lt} ${t.k}$이므로 두 부등식으로 나누어 푼다.`,
        [
          `$${f}${lt} ${t.k}$에서 $${inner(p, t.c - t.k)}${lt} 0$, 곧 $${lin(al)}${lin(t.be)}${lt} 0$이므로 $${range1}$이다.`,
          "인수분해는 맞으나 해의 범위를 잘못 정했다.",
          `정수 $x$를 차례로 넣어 $|${f}|$의 값을 구해 조건을 만족시키는 것을 세어도 된다.`,
          form === 0
            ? `끝 값 $${endsA}$까지 해에 넣었다(답 $${t.errors.ends1}$).`
            : `끝 값 $${endsA}$을 해에서 뺐다(답 $${t.errors.ends1}$).`,
        ],
        [
          `$${f}${gt} -${t.k}$에서 $${inner(p, t.c + t.k)}${gt} 0$, 곧 $${ga === t.de ? `${lin(ga)}^2` : `${lin(ga)}${lin(t.de)}`}${gt} 0$이므로 $${range2}$이다.`,
          "인수분해는 맞으나 해의 범위를 잘못 정했다.",
          `$y=${inner(p, t.c + t.k)}$의 그래프가 $x$축${form === 0 ? "보다 위에 있는 범위" : "과 만나거나 $x$축보다 위에 있는 범위"}로 구해도 된다. ${byOne}`,
          `둘째 부등식을 풀지 않고 $${range1}$인 정수를 모두 세었거나(답 $${t.errors.only1}$), 부등호의 방향을 거꾸로 보아 $${flipRange}$${flipTail}(답 $${t.errors.flip2}$).`,
        ],
        [
          `두 범위를 함께 만족시키는 정수는 $${t.sol.join(", ")}$의 $${t.answer}$개이다.`,
          "두 범위는 맞으나 공통인 정수를 세는 것이 틀렸다.",
          `수직선 위에 두 범위를 나타내어 겹치는 부분의 정수를 세어도 된다. ${byOne}`,
          `겹치는 두 부분 가운데 $x${lt} ${ga}$ 쪽의 정수만 세었다(답 $${t.errors.half}$).`,
        ],
        `따라서 $n(A)=${t.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    need(slots.length === 2);
    const m = /^x\^2([+-]\d*)x([+-]\d+)?$/.exec(String(slots[0]));
    need(m !== null);
    const b = m![1] === "+" ? 1 : m![1] === "-" ? -1 : Number(m![1]);
    const c = m![2] ? Number(m![2]) : 0;
    const k = int(slots[1]!);
    need(k > 0);
    // 두 이차식의 근이 정수여야 해설의 인수분해가 선다
    const rootsOf = (cc: number) => {
      const D = b * b - 4 * cc;
      need(D >= 0);
      const r = Math.round(Math.sqrt(D));
      need(r * r === D);
      return [(-b - r) / 2, (-b + r) / 2];
    };
    const [al, be] = rootsOf(c - k);
    const [ga, de] = rootsOf(c + k);
    const sol: number[] = [];
    for (let x = -80; x <= 80; x += 1) {
      const v = Math.abs(x * x + b * x + c);
      if (form === 0 ? v < k : v <= k) sol.push(x);
    }
    return res(sol.length, [al!, be!], ga === de ? [ga!] : [ga!, de!], [
      sol.length,
    ]);
  },
});
