/**
 * HC20201 T1 — A={x ∣ (x²+px+a)(x−a)=0, x 는 실수} 의 원소의 합이 S 가 되는 모든 실수 a(심화상 객관식 · 묶음 Q ·
 * 공통수학1 판별식 HC10208 통합).
 * x=a 는 늘 원소다. x²+px+a=0 의 판별식 D=p²−4a 로 나눈다: D<0 이면 A={a}, D=0 이면 중근 −p/2 하나(a 와 같으면 원소
 * 하나), D>0 이면 두 근(합 −p)인데 a 가 그 근이면(a(a+p+1)=0) 원소가 둘이다.
 * 검토 4: S 를 바꾸어 후보(a=S · p²/4 · S+p · 0 · −p−1)가 살고 죽는 꼴이 다른 것만 둔다 — 공통인 근이 답에 들거나
 * 버려지거나, 범위 밖이라 버리는 값이 있어야 한다. 판별식의 범위를 안 본 답 · 늘 원소가 셋이라 본 답은 정답과 다르다.
 * 오답은 저마다 흔한 잘못(중근을 두 원소로 · D<0 에서 x=a 까지 뺌 · 판별식을 안 봄 · 공통근을 따로 셈 · 중근의 경우를
 * 빠뜨림 · 범위를 안 봄)을 끝까지 따라간 합이다(`audit`).
 */
import { need, q, rat, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** [p, S] */
type A = [number, number];
/** 분수 — 분자 · 분모(분모 4 이하라 수치로 다룬다) */
const fr = (v: number) => {
  for (const d of [1, 2, 4])
    if (Number.isInteger(Math.round(v * d * 1e9) / 1e9))
      return [Math.round(v * d), d] as const;
  throw Error("분모가 4 보다 크다");
};
const tex = (v: number) => {
  const [n, d] = fr(v);
  return d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`;
};
/** 규칙(바른 규칙 · 잘못)마다 a 에 대한 원소의 합. undefined 는 원소가 없음 */
type Rule =
  | "right"
  | "doubleTwo"
  | "emptyBelow"
  | "noDisc"
  | "commonApart"
  | "noDouble"
  | "vietaSign"
  | "discFlip"
  | "rootProduct";
function sumFor(rule: Rule, p: number, a: number): number | undefined {
  // discFlip: 판별식의 부호를 거꾸로 읽어 D<0 과 D>0 의 범위를 맞바꿈
  const d = (rule === "discFlip" ? -1 : 1) * (p * p - 4 * a);
  if (rule === "noDisc") return a - p;
  if (Math.abs(d) < 1e-12) {
    if (rule === "noDouble") return undefined;
    const r = -p / 2;
    if (rule === "doubleTwo") return a + 2 * r;
    return Math.abs(r - a) < 1e-12 ? a : a + r;
  }
  if (d < 0) return rule === "emptyBelow" ? undefined : a;
  const common = Math.abs(a * (a + p + 1)) < 1e-12;
  // 두 근의 합 −p 를 p 로 잘못 쓴 잘못 · rootProduct: 두 근의 합을 두 근의 곱 a 로 보았다 — 잘못은 공통인 근의
  // 경우에도 그대로 이어진다(마감 검토 3: a 가 근이면 원소는 두 근뿐이라 합도 잘못 본 «두 근의 합»이다)
  const two = rule === "vietaSign" ? p : rule === "rootProduct" ? a : -p;
  if (common && rule !== "commonApart") return two;
  return a + two;
}
/** 바른 규칙(또는 잘못)으로 합이 S 가 되는 a — 합은 a 에 대해 구간마다 일차라 후보는 몇 개뿐이다 */
export function solveT1(rule: Rule, p: number, s: number): number[] {
  const cand = [s, (p * p) / 4, s + p, 0, -p - 1, s - p, s / 2];
  const ok = [...new Set(cand)].filter((a) => {
    const v = sumFor(rule, p, a);
    return v !== undefined && Math.abs(v - s) < 1e-12;
  });
  return ok.sort((x, y) => x - y);
}
/** 오답 설명 — 발문에 없는 문자 p 를 쓰지 않고 실제 수로 적는다 */
const whyT1 = (p: number): Record<Exclude<Rule, "right">, string> => ({
  doubleTwo: "$D=0$일 때 중근을 서로 다른 두 원소로 세었다.",
  emptyBelow: "$D<0$일 때 $x=a$까지 빼서 $A$의 원소가 하나도 없다고 보았다.",
  noDisc: `판별식을 보지 않고 늘 원소가 셋이라 보아 원소의 합을 $a+${-p}$로 놓았다.`,
  commonApart: `$a$가 $x^2${p}x+a=0$의 근일 때도 원소를 셋으로 세었다.`,
  noDouble: "$D=0$인 경우를 빠뜨렸다.",
  vietaSign: `$D>0$일 때 두 근의 합을 $${-p}$가 아니라 $${p}$로 놓았다.`,
  discFlip:
    "판별식의 부호를 거꾸로 보아 $D<0$의 범위와 $D>0$의 범위를 맞바꾸었다.",
  rootProduct: "$D>0$일 때 두 근의 합을 두 근의 곱 $a$로 보았다.",
});
const sumOf = (xs: readonly number[]) => xs.reduce((u, v) => u + v, 0);
const near = (x: number, y: number) => Math.abs(x - y) < 1e-12;
/**
 * 후보마다 살고 죽는 까닭 — D<0 의 a=S · D=0 의 a=p²/4 · D>0 의 a=S+p · 공통인 근 a=0, −p−1.
 * 이 꼴이 같으면 수만 바꾼 같은 문항이다(검토 4 — 같은 (p, S) 의 갈래에서 p 만 바꾼 것).
 */
export function fateT1(p: number, s: number) {
  const pp = (p * p) / 4;
  const r = -p / 2;
  const dblSum = near(r, pp) ? pp : pp + r;
  const g = s + p;
  return {
    below: s > pp ? "live" : "range",
    dbl: near(dblSum, s) ? "live" : "dead",
    gen:
      near(g, 0) && near(s, -p)
        ? "merged"
        : g >= pp
          ? "range"
          : near(g, 0) || near(g, -p - 1)
            ? "common"
            : "live",
    com: near(s, -p) ? "live" : "dead",
  };
}
export const branchT1 = (p: number, s: number) => {
  const f = fateT1(p, s);
  return f.com === "live"
    ? "공통인 근이 답"
    : f.gen === "common"
      ? "공통인 근이라 버림"
      : f.below === "range" || f.gen === "range"
        ? "범위 밖이라 버림"
        : f.dbl === "live"
          ? "중근이 답"
          : "중근이 맞지 않음";
};
export function valuesT1(p: number, s: number) {
  const right = solveT1("right", p, s);
  const why = whyT1(p);
  // 잘못대로 하면 맞는 a 가 없는 것은 오답이 되지 않는다(마감 검토 3 — 값이 없는 것을 0 으로 내지 않는다)
  const wrongs = (Object.keys(why) as Exclude<Rule, "right">[])
    .filter((r) => solveT1(r, p, s).length > 0)
    .map(
      (r) => [sumOf(solveT1(r, p, s)), why[r], r] as [number, string, string],
    );
  const total = sumOf(right);
  const f = fateT1(p, s);
  // 판별식의 범위를 보지 않은 답 — 경우마다 구한 a 를 범위와 견주지 않고 모두 넣는다
  const pp = (p * p) / 4;
  const loose = new Set<number>([s]);
  if (f.gen !== "common") loose.add(s + p);
  if (f.dbl === "live") loose.add(pp);
  if (f.com === "live") [0, -p - 1].forEach((a) => loose.add(a));
  const over: [number, string, string][] = [
    [
      sumOf([...loose]),
      `경우마다 구한 $a$가 그 경우의 판별식의 범위에 드는지 보지 않고 모두 답에 넣었다.`,
      "loose",
    ],
  ];
  const q4 = tex(pp);
  if (f.below === "range")
    over.push([
      total + s,
      `$D<0$일 때 $a=${tex(s)}$가 $a>${q4}$의 범위에 드는지 보지 않았다.`,
      "belowRange",
    ]);
  if (f.gen === "range")
    over.push([
      total + s + p,
      `$D>0$일 때 $a=${tex(s + p)}$가 $a<${q4}$의 범위에 드는지 보지 않았다.`,
      "genRange",
    ]);
  if (f.gen === "common")
    over.push([
      total + s + p,
      `$a=${tex(s + p)}$일 때 $a$가 이차방정식의 근이라 원소가 둘인 것을 보지 않았다.`,
      "genCommon",
    ]);
  if (f.com !== "live")
    over.push([
      total - p - 1,
      `$a$가 $x^2${p}x+a=0$의 근이 되는 $a=0$, $a=${-p - 1}$도 원소의 합을 따지지 않고 답에 넣었다.`,
      "comAdd",
    ]);
  const seen = new Set([total]);
  const fresh = (xs: [number, string, string][]) =>
    xs.filter(([v]) => !seen.has(v) && !!seen.add(v));
  const all = [...fresh(over), ...fresh(wrongs)];
  // 정답보다 큰 오답을 몇 개 넣을지를 (p, S) 로 돌려 정답의 자리를 고루 둔다
  const up = all.filter(([v]) => v > total);
  const down = all.filter(([v]) => v < total);
  const k = Math.min(up.length, (((s - p) % 5) + 5) % 5);
  return {
    right,
    total,
    wrongs: [...up.slice(0, k), ...down, ...up.slice(k)].slice(0, 4),
    all,
    loose: sumOf([...loose]),
    apart: sumOf(solveT1("commonApart", p, s)),
    noDisc: sumOf(solveT1("noDisc", p, s)),
  };
}

export const elementSumTwoQuadratics = spec<A>({
  key: "element-sum-two-quadratics",
  format: "객관식",
  difficulty: "심화상",
  title: "두 방정식의 근을 모은 집합의 원소의 합 — 판별식 · 중근 · 공통근",
  ability: "reasoning",
  plan: "x=a 는 늘 원소이고, 이차방정식의 판별식으로 경우를 나누되 중근은 한 원소, a 와 같은 근은 겹친 원소로 본다.",
  why: "판별식의 부호로 세 경우를 나누고, 중근과 공통근에서 원소가 줄어드는 것을 판단해 경우마다 a 를 구해야 한다.",
  concepts: [3, 2],
  pre: [DISCRIMINANT],
  bundle: "Q",
  signed: true,
  prompt:
    "실수 $a$에 대하여 집합 $A=\\{x\\mid (x^2@+a)(x-a)=0,\\ x\\text{는 실수}\\}$의 모든 원소의 합이 $@$가 되도록 하는 모든 $a$의 값의 합은?",
  args: [],
  more: {
    domain: "p 는 −10 ~ −3, S 는 −10 ~ 40 의 정수",
    when: "판별식의 범위를 보지 않은 답 · 늘 원소가 셋이라 본 답 · 공통인 근을 따로 센 답 가운데 적어도 하나가 정답과 다르고, 중근이 답이면 중근을 두 원소로 센 답도 다르다. 잘못 넷이 서로 다르고 정답과 다르다.",
    branch:
      "공통인 근이 답 / 공통인 근이라 버림 / 범위 밖이라 버림 / 중근이 답 / 중근이 맞지 않음",
    load: "경우 셋 · 후보 다섯",
    // 양의 S 를 먼저 — 같은 꼴이면 앞의 것이 남는다
    each: () => {
      const out: A[] = [];
      for (let p = -3; p >= -10; p -= 1)
        for (const s of [
          ...Array.from({ length: 40 }, (_, i) => i + 1),
          ...Array.from({ length: 11 }, (_, i) => -i),
        ])
          out.push([p, s]);
      return out;
    },
    test: (p, s) => {
      const r = solveT1("right", p, s);
      const v = valuesT1(p, s);
      const b = branchT1(p, s);
      return (
        (!r.length && "답이 없음") ||
        // 마감 검토 2: 판별식의 범위 · 공통인 근의 두 확인 가운데 적어도 하나를 빠뜨리면 답이 달라진다
        (v.loose === v.total &&
          v.apart === v.total &&
          "판별식의 범위와 공통인 근을 안 보아도 정답") ||
        (b === "중근이 답" &&
          sumOf(solveT1("doubleTwo", p, s)) === v.total &&
          "중근을 두 원소로 세어도 정답") ||
        // 답이 주어진 합 S 와 같은 것은 둔다 — 공통인 근을 버리는 갈래(마감 검토 2 의 (4, 7))는 늘 그렇다
        ([0, -p, p].includes(v.total) && "답이 0 이거나 발문의 수") ||
        // 주어진 합을 하나 바꾸어도 답이 같으면 발문의 수가 답을 가르지 않는다(변조 시험)
        ([s - 1, s + 1].some(
          (t) => sumOf(solveT1("right", p, t)) === v.total,
        ) &&
          "주어진 합을 바꾸어도 같은 답") ||
        (v.wrongs.length < 4 && "잘못이 넷보다 적음") ||
        (r.some((a) => !Number.isInteger(a * 4)) && "분모가 큼")
      );
    },
    audit: (p, s) => {
      const { total, wrongs } = valuesT1(p, s);
      return (
        (wrongs.length < 4 && "잘못이 넷보다 적음") ||
        (wrongs.some(([v]) => v === total) && "잘못이 정답과 같음")
      );
    },
    count: 8,
    // 후보마다 살고 죽는 꼴이 같으면 p 만 바꾼 같은 문항이다
    twin: (p, s) => JSON.stringify(fateT1(p, s)),
    same: (p, s) => [`twoquad:${p}|${s}`],
    // 묶음 Q 에 더하는 판단은 «판별식의 범위와 공통인 근을 따짐» — 빼면 범위 밖의 값까지 넣거나(범위),
    // 공통인 근을 원소 셋으로 세거나, 늘 원소가 셋이라 본다. 정답과 다른 첫째 것
    drop: (p, s) => {
      const v = valuesT1(p, s);
      const d = [v.loose, v.apart, v.noDisc].find((x) => x !== v.total)!;
      return `$${tex(d)}$`;
    },
  },
  make(p, s) {
    const { right, total, wrongs } = valuesT1(p, s);
    const f = fateT1(p, s);
    const px = p < 0 ? `${p}x` : `+${p}x`;
    const pp = p * p;
    const q4 = tex(pp / 4);
    const r = -p / 2;
    const dblSum = Math.abs(r - pp / 4) < 1e-12 ? pp / 4 : pp / 4 + r;
    const c2 = -p - 1;
    const g = s + p;
    const genText =
      f.gen === "merged"
        ? `$a+${-p}=${tex(s)}$에서 $a=0$이고, 이 값은 앞에서 구한 공통인 근의 경우이다.`
        : f.gen === "range"
          ? `$a+${-p}=${tex(s)}$에서 $a=${tex(g)}$인데, 이 값은 $${q4}$보다 작지 않아 $D>0$의 범위에 없으므로 알맞지 않다.`
          : f.gen === "common"
            ? `$a+${-p}=${tex(s)}$에서 $a=${tex(g)}$인데, 이때 $a$는 이 방정식의 근이라 원소가 둘이고 합이 $${-p}$이므로 알맞지 않다.`
            : `$a+${-p}=${tex(s)}$에서 $a=${tex(g)}$이고, 이 값은 $${q4}$보다 작고 $0$, $${c2}$가 아니므로 알맞다.`;
    return {
      branch: branchT1(p, s),
      slots: [px, tex(s)],
      answer: `$${tex(total)}$`,
      steps: [
        `$x=a$는 늘 $A$의 원소이다. $x^2${px}+a=0$의 판별식을 $D$라 하면 $D=${pp}-4a$이다.`,
        `$D<0$, 곧 $a>${q4}$이면 $A=\\{a\\}$이므로 원소의 합은 $a$이다. ${
          f.below === "live"
            ? `$a=${tex(s)}$는 이 범위에 있어 알맞다.`
            : `$a=${tex(s)}$는 $${q4}$보다 크지 않아 이 범위에 없으므로 알맞지 않다.`
        }`,
        `$D=0$, 곧 $a=${q4}$이면 중근 $x=${tex(r)}$ 하나만 원소가 되므로 원소의 합은 $${q4}+${r < 0 ? `(${tex(r)})` : tex(r)}=${tex(dblSum)}$이다.${
          f.dbl === "live"
            ? ` 이 값이 $${tex(s)}$이므로 $a=${q4}$도 알맞다.`
            : ` 이 값은 $${tex(s)}$가 아니다.`
        }`,
        `$D>0$, 곧 $a<${q4}$이면 두 근의 합은 $${-p}$이다. $a$가 이 방정식의 근이면 $a^2${p < 0 ? p : `+${p}`}a+a=0$, 곧 $a(a${p + 1 < 0 ? p + 1 : `+${p + 1}`})=0$에서 $a=0$ 또는 $a=${c2}$이고, 이때 원소는 둘이라 합은 $${-p}$이다.${
          f.com === "live"
            ? ` 이 값이 $${tex(s)}$이므로 $a=0$, $a=${c2}$는 알맞다.`
            : ` 이 값은 $${tex(s)}$가 아니다.`
        } 그 밖에는 원소가 셋이라 합은 $a+${-p}$이다. ${genText}`,
        right.length > 1
          ? `따라서 가능한 $a$는 $${right.map(tex).join("$, $")}$이고, 그 합은 $${tex(total)}$이다.`
          : `따라서 가능한 $a$는 $${tex(total)}$ 하나이므로 구하는 값은 $${tex(total)}$이다.`,
      ],
      wrong: wrongs.slice(0, 4).map(([v, why]): Wrong => [`$${tex(v)}$`, why]),
    };
  },
  check(slots, _form, choices) {
    const m = String(slots[0])
      .replace(/\s/g, "")
      .match(/^([+-]\d+)x$/);
    need(!!m, "일차항을 읽지 못했다");
    const p = Number(m![1]);
    const t = String(slots[1]).replace(/\s/g, "");
    const f = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
    const s = f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(t);
    need(Number.isFinite(s), "합을 읽지 못했다");
    // a 의 후보마다 집합 A 를 직접 만든다: 이차방정식의 실근과 a 를 모아 같은 값은 한 번
    const setOf = (a: number) => {
      const d = p * p - 4 * a;
      const roots =
        d < 0 ? [] : [(-p - Math.sqrt(d)) / 2, (-p + Math.sqrt(d)) / 2];
      return [...new Set([...roots, a].map((v) => Math.round(v * 1e9) / 1e9))];
    };
    const cands = [s, (p * p) / 4, s + p, 0, -p - 1];
    const ok = [...new Set(cands)].filter(
      (a) => Math.abs(setOf(a).reduce((u, v) => u + v, 0) - s) < 1e-9,
    );
    need(ok.length >= 1);
    const total = ok.reduce((u, v) => u + v, 0);
    const want = (() => {
      for (const d of [1, 2, 4]) {
        const n = Math.round(total * d);
        if (Math.abs(n - total * d) < 1e-9)
          return d === 1
            ? `$${n}$`
            : `$${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}$`;
      }
      return "";
    })();
    const hit = choices.filter(
      (c) => c.replace(/\s/g, "") === want.replace(/\s/g, ""),
    );
    need(hit.length === 1, "정답인 보기가 하나가 아니다");
    const asQ = (v: number) => rat(q(Math.round(v * 4), 4));
    return res(hit[0]!, [asQ((p * p) / 4)], ok.map(asQ));
  },
});
