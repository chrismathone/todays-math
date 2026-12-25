/**
 * 심화상 · 서술형 — 이차함수 f(x)=x²+bx+k 에 대하여 방정식 f(f(x))=0 의 서로 다른 실근의 개수가 정해지는 상수 k(설계 유형 16).
 * p=−b/2 (0 이하의 정수), 최솟값 m=k−p², s=√(p²−k) 이면 f(t)=0 의 두 근은 t₁=p−s, t₂=p+s 이다.
 * 결정적인 판단: ① f(f(x))=0 ⇔ f(x)=t₁ 또는 f(x)=t₂ ② f(x)=t 의 실근은 t 와 최솟값 m 의 대소로 2 · 1 · 0 개 —
 * t₁−m=s²−s+p, t₂−m=s²+s+p 의 부호로 가른다 ③ 개수에 맞는 부등식 · 방정식을 풀어 k 를 구한다.
 * 꼴 넷: 0 실근이 3개인 k(t₁=m) · 1 실근이 1개인 k(t₂=m) · 2 실근이 2개인 정수 k 의 개수(t₁<m<t₂) · 3 실근이 4개인 정수 k 의
 * 최댓값(t₁>m).
 * 흔한 오류(끝까지 이어 정답과 다른 수 — test): 두 근 가운데 다른 근을 최솟값과 같게 둠 · f(t)=0 이 중근이면 된다고 봄(k=p²) ·
 * 끝을 넣어 셈 · t₂ 의 조건을 빠뜨림 · 부등호의 끝을 넣음.
 * 검산은 t 로 나누지 않는다 — 정수 k 마다 f(f(x)) 를 사차식으로 펼쳐 네 근을 뒤랑-케르너로 구하고 서로 다른 실근을 센다.
 */
import { coef, E, int, minus, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { C, sgn, steady } from "./kit";
import { quarticRoots } from "./fofSelf";

/** [꼴, p] */
type A = [form: number, p: number];
const N_OF = [3, 1, 2, 4] as const;

function isq(D: number) {
  const r = Math.round(Math.sqrt(D));
  return r * r === D ? r : undefined;
}
export function partsFC(form: number, p: number) {
  const D = 1 - 4 * p;
  const r = isq(D);
  const N = 2 * p * p + 2 * p - 1;
  // 실근이 2개인 k 의 범위 (L, U) — L 은 t₁=m, U 는 t₂=m 인 k
  const L = (N - Math.sqrt(D)) / 2;
  const U = (N + Math.sqrt(D)) / 2;
  const between = (lo: number, hi: number, closed = false) => {
    const out: number[] = [];
    for (let k = Math.ceil(lo - 1e-9); k <= Math.floor(hi + 1e-9); k++)
      if (closed || (k > lo + 1e-9 && k < hi - 1e-9)) out.push(k);
    return out;
  };
  const maxBelow = (v: number) => Math.ceil(v - 1e-9) - 1;
  const value =
    form === 0
      ? L
      : form === 1
        ? U
        : form === 2
          ? between(L, U).length
          : maxBelow(L);
  const errors: Record<string, number> =
    form === 0
      ? { other: U, double: p * p }
      : form === 1
        ? { other: L, double: p * p }
        : form === 2
          ? {
              closed: r === undefined ? NaN : between(L, U, true).length,
              noUpper: between(L, p * p).length,
              // s 의 범위를 제곱하지 않고 p²−k 의 범위로 봄: p²−s₀ < k < p²−s₁ (fix305b 5)
              noSquare:
                r === undefined
                  ? between(
                      p * p - (1 + Math.sqrt(D)) / 2,
                      p * p - (Math.sqrt(D) - 1) / 2,
                    ).length
                  : NaN,
              // f(t)=0 이 중근이면 된다고 보면 k=p² 하나 — 묻는 것이 개수이니 1 이다(fix305a 2)
              double: 1,
            }
          : {
              closed: r === undefined ? NaN : L,
              noSquare:
                r === undefined
                  ? maxBelow(p * p - (1 + Math.sqrt(D)) / 2)
                  : NaN,
              other: maxBelow(U),
              double: p * p,
            };
  return { D, r, N, L, U, value, errors, list: between(L, U) };
}

/** 인쇄된 x²+bx 로 정수 k 마다 f(f(x))=0 의 서로 다른 실근의 개수를 센다 */
function rootCount(b: number, k: number) {
  // f(f(x)) = f(x)² + b f(x) + k, f(x)=x²+bx+k
  const f = [1, b, k];
  const mul = (u: number[], v: number[]) => {
    const out = Array(u.length + v.length - 1).fill(0) as number[];
    u.forEach((a, i) => v.forEach((c, j) => (out[i + j]! += a * c)));
    return out;
  };
  const sq = mul(f, f);
  const cs = sq.map((c, i) => c + (i >= 2 ? b * f[i - 2]! : 0));
  cs[4] = cs[4]! + k;
  const zs = quarticRoots(cs);
  const real = zs.filter((z) => Math.abs(z[1]) < 1e-4).map((z) => z[0]);
  const distinct: number[] = [];
  for (const x of real)
    if (!distinct.some((y) => Math.abs(y - x) < 1e-3)) distinct.push(x);
  return distinct.length;
}
function solveSlots(slots: readonly string[], form: number) {
  const g = E(slots[0]);
  need(int(coef(g, "x", 2)) === 1 && int(coef(g, "x", 0)) === 0, "x²+bx 꼴");
  const b = int(coef(g, "x", 1));
  const top = Math.ceil((b * b) / 4);
  const ks: number[] = [];
  for (let k = top - 90; k <= top + 3; k++) ks.push(k);
  const want = N_OF[form]!;
  const hit = ks.filter((k) => rootCount(b, k) === want);
  if (form === 0 || form === 1) {
    need(hit.length === 1, "k 가 하나가 아니다");
    return hit[0]!;
  }
  if (form === 2) {
    need(hit.length > 0 && hit[0]! > ks[0]!, "범위가 열려 있다");
    return hit.length;
  }
  need(hit.length > 0 && hit[0] === ks[0], "아래가 넷이 아니다");
  return Math.max(...hit);
}

const ASK = [
  "서로 다른 실근의 개수가 $3$일 때, 상수 $k$의 값",
  "서로 다른 실근의 개수가 $1$일 때, 상수 $k$의 값",
  "서로 다른 실근의 개수가 $2$가 되도록 하는 정수 $k$의 개수",
  "서로 다른 실근의 개수가 $4$가 되도록 하는 정수 $k$의 최댓값",
];
// 묻는 말의 끝 글자에 받침이 없으면 «를»(fix305a 12 — «개수을»)
const PROMPT = ASK.map(
  (q) =>
    `이차함수 $f(x)=@+k$에 대하여 방정식 $f(f(x))=0$의 ${q}${q.endsWith("개수") ? "를" : "을"} 구하는 과정을 서술하시오.`,
);
/**
 * «f(t)=0 이 중근이면 된다»고 본 풀이가 얻는 k 는 p² 하나다. 그 집합을 꼴이 묻는 대로 잰 답: 값 · 개수 · 최댓값
 * (fix305a 2 — 기준 1 의 흔한 오류와 묶음의 drop 이 이것을 쓴다).
 */
function doubleOf(form: number, p: number): number {
  const ks = [p * p];
  return form === 2 ? ks.length : form === 3 ? Math.max(...ks) : ks[0]!;
}
const BRANCH = ["실근 3개", "실근 1개", "실근 2개인 정수", "실근 4개인 최대"];
const P_OF: Record<number, number[]> = {
  0: [0, -2, -6, -12, -20],
  1: [-2, -6, -12, -20],
  2: [-1, -2, -3, -4, -5, -6, -7, -8, -9, -10],
  3: [0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10],
};
const half = (n: number, sign: "-" | "+", D: number, r?: number) =>
  r === undefined
    ? `\\frac{${n}${sign}\\sqrt{${D}}}{2}`
    : `${(n + (sign === "+" ? r : -r)) / 2}`;

export const fofCount = spec<A>({
  key: "fof-zero-root-count-constant",
  format: "서술형",
  difficulty: "심화상",
  title: "f(f(x))=0 의 실근의 개수가 정해지는 상수",
  ability: "reasoning",
  plan: "f(t)=0 의 두 근 t₁<t₂ 로 f(f(x))=0 을 f(x)=t₁, f(x)=t₂ 로 나누고, 두 근을 f 의 최솟값과 견주어 개수에 맞는 조건을 세운 뒤 k 를 구한다.",
  why: "f(x)=t 의 실근의 개수는 t 와 f 의 최솟값의 대소로 정해진다 — 두 근 t₁, t₂ 가 최솟값보다 큰지 · 같은지 · 작은지를 따로 보아야 개수가 맞는다.",
  concepts: [4],
  pre: ["h1-02-08-c1"],
  bundle: "f(f(x)) 의 실근",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "b=−2p, p 는 0 이하의 정수(꼴마다 −20 ~ 0). 실근이 3 · 1 개인 꼴은 1−4p 가 제곱수인 p 만",
    when: "답이 정수다 · 흔한 오류의 수가 정답과 다르다 · 검산(정수 k 마다 사차식의 실근을 셈)과 같다 · b 를 바꾸면 답이 바뀐다.",
    branch: BRANCH.join(" / "),
    load: "p 는 −20 이상",
    each: () => {
      const out: A[] = [];
      for (const form of [0, 1, 2, 3])
        for (const p of P_OF[form]!) out.push([form, p]);
      // 꼴끼리 번갈아 낸다
      return out.sort(
        (u, v) =>
          P_OF[u[0]]!.indexOf(u[1]) - P_OF[v[0]]!.indexOf(v[1]) || u[0] - v[0],
      );
    },
    test: (form, p) => {
      const t = partsFC(form, p);
      if (!Number.isInteger(t.value)) return "답이 정수가 아님";
      if (form === 2 && t.value < 2) return "정수가 적음";
      if (Object.values(t.errors).includes(t.value))
        return "오류가 정답과 같음";
      // 기준 1 의 흔한 오류는 묻는 것과 같은 종류의 답이어야 한다(fix305a 2 — 개수를 묻는데 k 의 값을 적었다)
      if (t.errors.double !== doubleOf(form, p)) return "흔한 오류의 답의 종류";
      const slots = [C([1, -2 * p, 0]).tex];
      try {
        if (solveSlots(slots, form) !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (x) => String(solveSlots(x, form))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (form, p) => `${form}|${p}`,
    same: (form, p) => [`h2f5:fcount:${form}|${p}`, `h2f5:fcountp:${p}`],
    count: 6,
    // 묶음에 더하는 판단: 두 근을 최솟값과 견준다. 빼면 f(t)=0 이 중근이면 된다고 본다(k=p²).
    drop: (form, p) => `$${doubleOf(form, p)}$`,
    audit: (form, p) => {
      const t = partsFC(form, p);
      for (const [name, v] of Object.entries(t.errors))
        if (v === t.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(form, p) {
    const t = partsFC(form, p);
    const P2 = p * p;
    const m = P2 === 0 ? "k" : `k-${P2}`;
    const vx = p === 0 ? "x^2+k" : `(x${sgn(-p)})^2+k-${P2}`;
    const tt = (sign: "-" | "+") =>
      p === 0 ? `${sign === "-" ? "-" : ""}s` : `${p}${sign}s`;
    const q1 = `s^2-s${sgn(p)}`;
    const q2 = `s^2+s${sgn(p)}`;
    const s0 = half(1, "+", t.D, t.r);
    const s1 = half(-1, "+", t.D, t.r);
    const s0sq = half(1 - 2 * p, "+", t.D, t.r);
    const s1sq = half(1 - 2 * p, "-", t.D, t.r);
    const Ltex = half(t.N, "-", t.D, t.r);
    const Utex = half(t.N, "+", t.D, t.r);
    const near = (v: number, tex: string) =>
      t.r === undefined ? `$${Math.floor(v)}<${tex}<${Math.floor(v) + 1}$` : "";
    const E1 = t.errors;
    const step3: Record<number, [string, string, string]> = {
      0: [
        `$t_1<t_2$이므로 실근이 $3$개이려면 $f(x)=t_2$가 서로 다른 두 실근을, $f(x)=t_1$이 중근을 가져야 한다. 곧 $${q1}=0$이고 $s>0$이므로 $s=${s0}$이다. 이때 $${q2}=${2 * Number(s0)}>0$이다.`,
        `$${P2}-k=${s0sq}$에서 $k=${t.value}$이다.`,
        `$f(x)=t_2$가 중근을 가지는 것으로 보았다(답 $${E1.other}$).`,
      ],
      1: [
        `$t_1<t_2$이므로 실근이 $1$개이려면 $f(x)=t_2$가 중근을 가지고 $f(x)=t_1$은 실근이 없어야 한다. 곧 $${q2}=0$이고 $s>0$이므로 $s=${s1}$이다. 이때 $${q1}=${-2 * Number(s1)}<0$이다.`,
        `$${P2}-k=${s1sq}$에서 $k=${t.value}$이다.`,
        `$f(x)=t_1$이 중근을 가지는 것으로 보았다(답 $${E1.other}$).`,
      ],
      2: [
        `$t_1<t_2$이므로 두 방정식이 함께 중근을 가지거나 $f(x)=t_1$만 두 실근을 가질 수 없다. 따라서 실근이 $2$개이려면 $f(x)=t_2$가 서로 다른 두 실근을 가지고 $f(x)=t_1$은 실근을 가지지 않아야 하므로 $${q1}<0<${q2}$이다. 두 이차식의 판별식은 모두 $${t.D}$이므로 $s>0$에서 $${s1}<s<${s0}$이다.`,
        `$${s1sq}<${P2}-k<${s0sq}$, 곧 $${Ltex}<k<${Utex}$이다.`,
        `$f(x)=t_2$의 조건을 빠뜨리고 $k<${P2}$까지 세었다(답 $${E1.noUpper}$).`,
      ],
      3: [
        `실근이 $4$개이려면 $f(x)=t_1$, $f(x)=t_2$가 모두 서로 다른 두 실근을 가져야 한다. $t_1<t_2$이므로 $${q1}>0$이면 된다. 이차방정식 $${q1}=0$의 판별식은 $${t.D}$이므로 $s>0$에서 $s>${s0}$이다.`,
        `$${P2}-k>${s0sq}$, 곧 $k<${Ltex}$이다.`,
        `$f(x)=t_2$의 조건만 보아 $k<${Utex}$로 구했다(답 $${E1.other}$).`,
      ],
    };
    const [c3, c4, err3] = step3[form]!;
    return {
      branch: BRANCH[form]!,
      form,
      slots: [C([1, -2 * p, 0]).tex],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=${vx}$이므로 $f(x)$의 최솟값은 $${m}$이다.`,
        [
          `$f(x)=t$로 놓으면 $f(t)=0$이다. $k\\ge ${P2}$이면 $f(t)=0$의 근은 없거나 $t=${p}$뿐이고 $f(x)=${p}$의 실근은 ${p < 0 ? "없다" : "$x=0$뿐이다"}. 따라서 $k<${P2}$이고, $s=\\sqrt{${P2 === 0 ? "-k" : `${P2}-k`}}$ $(s>0)$라 하면 $t_1=${tt("-")}$, $t_2=${tt("+")}$이므로 $f(f(x))=0$은 $f(x)=t_1$ 또는 $f(x)=t_2$이다.`,
          "두 방정식 $f(x)=t_1$, $f(x)=t_2$로 나누었으나 $k\\ge " +
            P2 +
            "$인 경우를 따지지 않았다.",
          "$f(x)$를 완전제곱식으로 고치지 않고 $f(t)=0$의 판별식으로 $k$의 범위를 구해도 된다." +
            (form < 2
              ? ` 실근이 홀수 개이면 그래프의 대칭으로 축 $x=${p}$가 근임을 밝혀 $f(f(${p}))=0$에서 $k$의 후보를 구해도 된다.`
              : ""),
          `$f(t)=0$이 중근을 가지면 된다고 보았다(답 $${t.errors.double}$).`,
          undefined,
          { points: 2, evidence: `최솟값 $${m}$와 $f(x)=t_1$, $f(x)=t_2$` },
        ],
        [
          `$f(x)=t$의 서로 다른 실근은 $t$가 최솟값 $${m}=-s^2$보다 크면 $2$개, 같으면 $1$개, 작으면 없다. $t_1+s^2=${q1}$, $t_2+s^2=${q2}$이다. ${c3}`,
          "한 방정식의 조건만 쓰고, 다른 방정식의 실근의 개수를 $t_1<t_2$나 부등식으로 밝히지 않았다.",
          "포물선 $y=f(x)$와 직선 $y=t_1$, $y=t_2$의 교점으로 설명해도 된다." +
            (form < 2
              ? " $k$의 두 후보마다 실근의 개수를 세어 골라도 된다."
              : ""),
          err3,
          undefined,
          { points: 2, evidence: "두 근과 최솟값의 대소" },
        ],
        [
          c4,
          "",
          "$s$ 대신 $k$로 부등식 · 방정식을 세워 풀어도 된다.",
          form === 2 && t.r !== undefined
            ? `끝의 정수까지 세었다(답 $${E1.closed}$).`
            : form === 3 && t.r !== undefined
              ? `부등호의 끝을 넣었다(답 $${E1.closed}$).`
              : form < 2
                ? `$k=${P2}+${form === 0 ? s0sq : s1sq}$로 부호를 틀렸다(답 $${P2 + Number(form === 0 ? s0sq : s1sq)}$).`
                : `$s$의 범위를 제곱하지 않고 $${P2 === 0 ? "-k" : `${P2}-k`}$의 범위로 보았다(답 $${E1.noSquare}$).`,
          undefined,
          {
            points: 1,
            // 답의 값은 답 기준에서만 본다(fix305a 12)
            evidence:
              form < 2
                ? `$${P2}-k=${form === 0 ? s0sq : s1sq}$`
                : form === 2
                  ? `$${Ltex}<k<${Utex}$`
                  : `$k<${Ltex}$`,
          },
        ],
        // 정수를 고르는 문장은 해설에만 둔다 — 기준 3 의 만점 글은 k 의 범위까지(fix305b 5)
        form === 2
          ? `${[near(t.L, Ltex), near(t.U, Utex)].filter(Boolean).join(", ")}${t.r === undefined ? "이므로 " : "따라서 "}정수 $k$는 $${t.list.join(", ")}$의 $${t.value}$개이다.`
          : form === 3
            ? `${near(t.L, Ltex)}${t.r === undefined ? "이므로 " : "따라서 "}정수 $k$의 최댓값은 $${t.value}$이다.`
            : `따라서 구하는 값은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 정수 k 마다 f(f(x)) 를 사차식으로 펼쳐 서로 다른 실근을 세고, 꼴의 조건에 맞는 k 를 모은다.
    const v = solveSlots(slots.map(String), form);
    // 단계마다 발문에서 다시 구한 수: p², 두 근을 최솟값과 같게 하는 s(개수 · 최댓값 꼴은 s 의 이차방정식의 판별식), 답
    const b = int(coef(E(slots[0]), "x", 1));
    const D = 1 + 2 * b;
    const r = isq(D);
    need(form >= 2 || r !== undefined, "s 가 정수가 아니다");
    const s = form >= 2 ? D : form === 0 ? (1 + r!) / 2 : (r! - 1) / 2;
    // 기준 3: 하나뿐인 k 는 그 값 · 개수 · 최댓값 꼴은 k 의 범위를 세운 식의 p²−k(정수를 고르는 문장은 해설의 끝 줄 — fix305b 5)
    const third = form >= 2 ? minus(num((b * b) / 4), E("k")) : num(v);
    return res(num(v), [num((b * b) / 4)], [num(s)], [third]);
  },
});
