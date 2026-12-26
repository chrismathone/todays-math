/**
 * 심화하 · 단답형 — 이차함수 f(x)=x²+px+q 에 대하여 방정식 f(f(x))=f(x)+k 의 서로 다른 모든 실근의 곱(설계 유형 13).
 * 결정적인 판단: ① f(x)=t 로 놓으면 f(t)=t+k 이므로 t 는 이 이차방정식의 두 근 t₁, t₂ 이다. ② 근마다 f(x)=tᵢ, 곧
 * x²+px+(q−tᵢ)=0 의 판별식으로 실근을 가린다 — 실근이 없는 식이 섞이거나(갈래 1) 중근인 식이 섞인다(갈래 2 — 한 번만 센다).
 * 설계는 f(f(x))=f(x) 였으나 그 꼴은 x=tᵢ 가 늘 f(x)=tᵢ 의 근이라 판별식이 음수가 되지 않는다(D(t₁)=(t₂−t₁−1)²) — 판단이
 * 서지 않아 오른쪽에 상수 k(≠0)를 더했다.
 * 묶음 «f(f(x)) 의 실근»에 더하는 판단: 바깥 식이 0 이 아니라 f(x)+k 라 f(t)=t+k 를 먼저 푼다(유형 12 는 f(t)=0).
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): f(f(x))=f(x)+k 를 f(x)=x+k 로 줄임(t₁t₂) · 실근이 없는 식의 근까지
 * 근과 계수의 관계로 곱함 · 중근을 두 번 곱함 · k 를 빼고 f(t)=t 로 나눔.
 * 설계는 «합»이지만 실근이 없는 갈래의 합(−p)은 k 를 바꾸어도 같아 변조 시험을 못 지난다 — 곱을 묻는다.
 * 검산은 f(f(x))−f(x)−k 를 사차식으로 펼쳐 네 근을 함께 다가가는 셈(뒤랑-케르너)으로 구하고, 실근만 겹침 없이 곱한다.
 */
import {
  coef,
  E,
  int,
  n as num,
  need,
  put,
  plus,
  times,
  res,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, steady, wrap } from "./kit";

const DISCRIMINANT = "h1-02-08-c1";
/** f(t)=t+k 의 두 근 t₁ < t₂ 와 k — p=1−(t₁+t₂), q=t₁t₂+k 로 f 가 정해진다 */
type A = [t1: number, t2: number, k: number];

/** f(x)=t 의 서로 다른 실근의 곱: 두 실근이면 q−t, 중근이면 −p/2, 없으면 1(곱에 닿지 않음) */
const part = (p: number, q: number, t: number, D: number) =>
  D > 0 ? q - t : D === 0 ? -p / 2 : 1;
/** t²+(p−1−s)t+(q−k')=0 꼴의 두 근(정수일 때) */
function roots2(b: number, c: number): number[] | undefined {
  const d = b * b - 4 * c;
  if (d < 0) return undefined;
  const r = Math.sqrt(d);
  if (!Number.isInteger(r)) return undefined;
  return [(-b - r) / 2, (-b + r) / 2];
}
export function partsFS(...[t1, t2, k]: A) {
  const p = 1 - (t1 + t2);
  const q = t1 * t2 + k;
  const D = (t: number) => p * p - 4 * (q - t);
  const per = [t1, t2].map((t) => ({ t, D: D(t) }));
  const value = per.reduce((s, x) => s * part(p, q, x.t, x.D), 1);
  // k 를 빼고 f(t)=t 로 나눈 값(두 근이 정수일 때)
  const noK = roots2(p - 1, q);
  return {
    p,
    q,
    per,
    value,
    errors: {
      xOnly: t1 * t2,
      allVieta: (q - t1) * (q - t2),
      // 중근이 있을 때만 서는 오해
      doubleTwice: per.some((x) => x.D === 0)
        ? per.reduce((s, x) => s * (x.D >= 0 ? q - x.t : 1), 1)
        : NaN,
      noK: noK ? noK.reduce((s, t) => s * part(p, q, t, D(t)), 1) : NaN,
    },
  };
}
const fOf = (p: number, q: number) => C([1, p, q]);
const kText = (k: number) => (k > 0 ? `+${k}` : `${k}`);

/** 사차식의 네 근(복소수)을 뒤랑-케르너로 */
export function quarticRoots(cs: readonly number[]) {
  const m = cs.map((c) => c / cs[0]!);
  type Z = [number, number];
  const mul = (x: Z, y: Z): Z => [
    x[0] * y[0] - x[1] * y[1],
    x[0] * y[1] + x[1] * y[0],
  ];
  const sub = (x: Z, y: Z): Z => [x[0] - y[0], x[1] - y[1]];
  const div = (x: Z, y: Z): Z => {
    const d = y[0] * y[0] + y[1] * y[1];
    return [(x[0] * y[0] + x[1] * y[1]) / d, (x[1] * y[0] - x[0] * y[1]) / d];
  };
  const ev = (z: Z): Z =>
    m.reduce<Z>(
      (acc, c) => {
        const r = mul(acc, z);
        return [r[0] + c, r[1]];
      },
      [0, 0],
    );
  let zs: Z[] = [0, 1, 2, 3].map((j) => {
    const r = 0.4 + 0.9 * j;
    return [r * Math.cos(1 + j), r * Math.sin(1 + j)] as Z;
  });
  for (let it = 0; it < 600; it++) {
    const next = zs.map((z, i) => {
      let den: Z = [1, 0];
      zs.forEach((w, j) => {
        if (j !== i) den = mul(den, sub(z, w));
      });
      return sub(z, div(ev(z), den));
    });
    // 다 모였으면 멈춘다(차시 시험의 시간) — 실근을 가르는 문턱 1e-4 보다 한참 작다
    const moved = Math.max(
      ...next.map((z, i) => Math.hypot(z[0] - zs[i]![0], z[1] - zs[i]![1])),
    );
    zs = next;
    if (moved < 1e-13) break;
  }
  return zs;
}
/** 인쇄된 f, k 로 f(f(x))−f(x)−k 를 펼쳐 실근을 겹침 없이 더한다 */
function solveSlots(slots: readonly string[]) {
  const f = E(slots[0]);
  need(int(coef(f, "x", 2)) === 1, "이차항");
  const k = int(coef(E(slots[1]), "x", 0));
  const g = plus(plus(put(f, "x", f), times(f, num(-1))), num(-k));
  const cs = [4, 3, 2, 1, 0].map((d) => int(coef(g, "x", d)));
  const zs = quarticRoots(cs);
  const real = zs.filter((z) => Math.abs(z[1]) < 1e-4).map((z) => z[0]);
  const distinct: number[] = [];
  for (const x of real)
    if (!distinct.some((y) => Math.abs(y - x) < 1e-3)) distinct.push(x);
  const s = distinct.reduce((a, b) => a * b, 1);
  const r = Math.round(s);
  need(Math.abs(s - r) < 1e-3, "곱이 정수가 아님");
  return { v: r, n: distinct.length };
}

export const fofSelf = spec<A>({
  key: "fof-equals-f-plus-k-real-roots",
  format: "단답형",
  difficulty: "심화하",
  title: "f(f(x))=f(x)+k 의 실근",
  ability: "reasoning",
  plan: "f(x)=t 로 놓아 f(t)=t+k 의 두 근을 구하고, 근마다 f(x)=t 의 판별식으로 실근을 가려 서로 다른 실근만 더한다.",
  why: "f(f(x))=f(x)+k 는 «f(x) 가 f(t)=t+k 의 근»이라는 뜻이다 — 근마다 f(x)=tᵢ 에 실근이 있는지 · 중근인지 따로 보아야 한다.",
  concepts: [4],
  pre: [DISCRIMINANT],
  bundle: "f(f(x)) 의 실근",
  prompt:
    "이차함수 $f(x)=@$에 대하여 방정식 $f(f(x))=f(x)@$의 서로 다른 모든 실근의 곱을 구하시오.",
  args: [],
  more: {
    domain:
      "f(t)=t+k 의 두 근 t₁ < t₂ 는 −6 ~ 6 의 정수, k 는 ±1 ~ ±9, f(x)=x²+px+q 의 p=1−(t₁+t₂), q=t₁t₂+k",
    when: "f(x)=t₁, f(x)=t₂ 가운데 하나는 서로 다른 두 실근이고 다른 하나는 실근이 없거나 중근이다. f(x)=x+k 로 줄인 값 · 근과 계수의 관계로 모두 센 값 · 중근을 두 번 센 값 · k 를 뺀 값이 정답과 다르다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "실근이 없는 식이 섞임 / 중근인 식이 섞임",
    load: "p 의 절댓값 6 이하 · q 의 절댓값 20 이하 · 답의 절댓값 200 이하",
    each: () => {
      const out: A[] = [];
      for (const [t1, t2, k] of grid(
        [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
        [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
        [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      ))
        if (t1 < t2) out.push([t1, t2, k]);
      return spread(out, "h2-0305-fof-self");
    },
    test: (...a) => {
      const t = partsFS(...a);
      if (Math.abs(t.p) > 6 || Math.abs(t.q) > 20) return "수가 큼";
      const kinds = t.per.map((x) => Math.sign(x.D)).sort();
      if (!(kinds[1] === 1 && kinds[0] !== 1)) return "갈래 밖";
      if (Math.abs(t.value) > 200) return "답이 큼";
      if (!Number.isInteger(t.value) || t.value === 0)
        return "답이 정수가 아니거나 0";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = [fOf(t.p, t.q).tex, kText(a[2])];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (x) => String(solveSlots(x).v)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // f 와 k 는 (t₁, t₂, k) 로 정해진다 — 판별식의 차례가 같으면 판단이 같다.
    same: (...a) => {
      const t = partsFS(...a);
      return [
        `h2f5:fself:${a.join("|")}`,
        `h2f5:fselfD:${t.per.map((x) => x.D).join(",")}`,
      ];
    },
    count: 8,
    // 묶음에 더하는 판단: f(t)=t+k 의 근마다 f(x)=tᵢ 를 푼다. 빼면 f(x)=x+k 로 줄인다.
    drop: (...a) => `$${partsFS(...a).errors.xOnly}$`,
  },
  make(t1, t2, k) {
    const t = partsFS(t1, t2, k);
    const { p, q } = t;
    const f = fOf(p, q);
    const line = (x: { t: number; D: number }) => {
      const eqTex = C([1, p, q - x.t]).tex;
      const head = `$f(x)=${x.t}$, 곧 $${eqTex}=0$의 판별식은 $${wrap(p)}^2-4\\times${wrap(q - x.t)}=${x.D}$`;
      return x.D > 0
        ? `${head}이고, 양수이므로 서로 다른 두 실근을 가지며 두 근의 곱은 $${q - x.t}$이다.`
        : x.D === 0
          ? `${head}이므로 중근 $x=${-p / 2}$를 가진다.`
          : `${head}이고, 음수이므로 실근이 없다.`;
    };
    const parts = t.per
      .filter((x) => x.D >= 0)
      .map((x) => (x.D > 0 ? q - x.t : -p / 2));
    const tEq = C([1, p - 1, q - k], "t").tex;
    return {
      branch: t.per.some((x) => x.D === 0)
        ? "중근인 식이 섞임"
        : "실근이 없는 식이 섞임",
      slots: [f.tex, kText(k)],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=t$로 놓으면 $f(t)=t${kText(k)}$이다. 곧 $${tEq}=0$에서 $t=${t1}$ 또는 $t=${t2}$이다.`,
        line(t.per[0]!),
        line(t.per[1]!),
        `따라서 서로 다른 모든 실근의 곱은 $${parts.length > 1 ? `${parts.map(wrap).join("\\times")}=` : ""}${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 f, k 로 f(f(x))−f(x)−k 를 사차식으로 펼쳐 네 근을 구하고, 실근만 겹침 없이 곱한다.
    return res(num(solveSlots(slots.map(String)).v));
  },
});
