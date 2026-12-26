/**
 * HC20202 A4 — 범위가 막혀 있어도 무한집합일 수 있다: <보기>의 집합 셋 가운데 유한집합(무한집합)인 것(응용 객관식).
 *
 * 꼴 일곱: {v/n ∣ n 자연수} · 0<x<v 인 유리수 · v<x<v+1 인 실수(무한) / 0<x<1 이고 분모가 v 인 분수 k/v · n 이 v 이하인
 * 1/n · 0<x<v 인 정수(유한) · x²<v 인 유리수(무한). 무한인 꼴은 모두 범위가 막혀 있다 — «범위가 있으면 유한»이라는
 * 오해가 보기마다 든다. 오답은 저마다 잘못 판단한 집합을 모두 적고, 그 집합의 판단만 뒤집으면 그 보기가 된다(`audit`).
 *
 * 재검토 HC20202a(막는 흠 5 · 겹침 2 · 결정 2 · 4 · 12): 오답의 실수는 범위와 상관없는 것으로 적고(«x 를 정수로 봄» ·
 * «유리수를 정수로 읽음» …), 적힌 실수 하나를 보기의 모든 줄에 끝까지 적용하면 그 보기가 나오는 것만 쓴다 — 실수마다
 * 이름(`slip`)을 두고, 같은 이름의 실수를 하는 줄이 모두 뒤집힌 보기만 고른다. 보기가 똑같고 «유한»과 «무한»만 뒤집은
 * 짝(51=54 · 52=53 · 56=57 · 58=59)에서 하나씩 뺐고, 남은 여섯의 ㄱ 을 서로 다르게 했다.
 */
import { need, res } from "../../check";
import { spec, type Wrong, lastSound } from "../../spec";
import { chooseFour, joinReasons, L, PICKS, pickText, type Cand } from "./pick";

/** «…이라는 / …라는»: 수식의 끝 읽기를 따른다(재검토 HC20206c-2) */
const ira = (tex: string) => (lastSound(tex) ? "이라는" : "라는");

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** v/n 을 약분해 쓴다(3/3 은 1) */
function frac(v: number, n: number) {
  const g = gcd(v, n);
  return n / g === 1 ? `${v / g}` : `\\dfrac{${v / g}}{${n / g}}`;
}
type Fam = {
  cond: (v: number) => string;
  infinite: boolean;
  reason: (v: number) => string;
  /** 이 집합을 거꾸로 판단하는 생각(«…보았다»로 끝난다) */
  mis: (v: number, l: string) => string;
  /** 그 생각의 이름 — 같은 이름의 생각은 보기의 모든 줄에 함께 적용된다 */
  slip: string;
};
const divisors = (v: number) =>
  Array.from({ length: v }, (_, k) => k + 1).filter((d) => v % d === 0);
const FAMS: readonly Fam[] = [
  {
    cond: (v) => `x=\\dfrac{${v}}{n},\\ n\\text{은 자연수}`,
    infinite: true,
    reason: (v) =>
      `$n=1, 2, 3, 4, \\cdots$일 때 $x=${[1, 2, 3, 4].map((n) => frac(v, n)).join(", ")}, \\cdots$로 모두 다르고 끝없이 많다. 원소는 모두 $0<x\\le ${v}$를 만족시키지만 무한집합이다.`,
    mis: (v, l) =>
      `$\\dfrac{${v}}{n}$이 자연수가 되는 $n=${divisors(v).join(", ")}$만 세어 ${l}을 유한집합으로 보았다`,
    slip: "x 를 정수로 봄",
  },
  {
    cond: (v) => `0<x<${v},\\ x\\text{는 유리수}`,
    infinite: true,
    reason: (v) =>
      `$0$과 $${v}$ 사이의 유리수는 $\\dfrac{1}{2}, \\dfrac{1}{3}, \\dfrac{1}{4}, \\cdots$처럼 끝없이 많다. 범위가 막혀 있어도 무한집합이다.`,
    mis: (v, l) =>
      `«유리수»를 정수로 잘못 읽어 $${Array.from({ length: v - 1 }, (_, k) => k + 1).join(", ")}$만 세어 ${l}을 유한집합으로 보았다`,
    slip: "유리수를 정수로 읽음",
  },
  {
    cond: (v) => `${v}<x<${v + 1},\\ x\\text{는 실수}`,
    infinite: true,
    reason: (v) =>
      `$${v}$과 $${v + 1}$ 사이의 실수는 $${v}+\\dfrac{1}{2}, ${v}+\\dfrac{1}{3}, ${v}+\\dfrac{1}{4}, \\cdots$처럼 끝없이 많다. 따라서 무한집합이다.`,
    mis: (v, l) =>
      `이웃한 두 정수 $${v}$, $${v + 1}$ 사이에는 원소가 없다고 보아 ${l}을 유한집합으로 보았다`,
    slip: "실수를 정수로 읽음",
  },
  {
    cond: (v) => `x\\text{는 }x^2<${v}\\text{인 유리수}`,
    infinite: true,
    reason: (v) =>
      `$x^2<${v}$인 유리수에는 $0, \\dfrac{1}{2}, \\dfrac{1}{3}, \\cdots$처럼 끝없이 많은 수가 있다. 따라서 무한집합이다.`,
    mis: (v, l) =>
      `«유리수»를 정수로 잘못 읽어 $x^2<${v}$인 정수만 세어 ${l}을 유한집합으로 보았다`,
    slip: "유리수를 정수로 읽음",
  },
  {
    cond: (v) => `x=\\dfrac{k}{${v}},\\ k\\text{는 자연수},\\ 0<x<1`,
    infinite: false,
    reason: (v) =>
      `$0<\\dfrac{k}{${v}}<1$에서 $0<k<${v}$이므로 $k=1, 2, \\cdots, ${v - 1}$이고 원소는 $${v - 1}$개이다. 따라서 유한집합이다.`,
    mis: (v, l) =>
      `$0$과 $1$ 사이의 분수는 끝없이 많다고 보아 분모가 $${v}$${ira(String(v))} 조건을 보지 않고 ${l}을 무한집합으로 보았다`,
    slip: "분모를 보지 않음",
  },
  {
    cond: (v) => `x=\\dfrac{1}{n},\\ n\\text{은 }${v}\\text{ 이하의 자연수}`,
    infinite: false,
    reason: (v) =>
      `$n=1, 2, \\cdots, ${v}$이므로 $x=1, \\dfrac{1}{2}, \\cdots, \\dfrac{1}{${v}}$의 $${v}$개이다. 따라서 유한집합이다.`,
    mis: (v, l) =>
      `$\\dfrac{1}{n}$ 꼴의 수는 끝없이 많다고 보아 $n$이 $${v}$ 이하라는 조건을 보지 않고 ${l}을 무한집합으로 보았다`,
    slip: "n 의 범위를 보지 않음",
  },
  {
    cond: (v) => `0<x<${v},\\ x\\text{는 정수}`,
    infinite: false,
    reason: (v) =>
      `$0<x<${v}$인 정수는 $1, 2, \\cdots, ${v - 1}$의 $${v - 1}$개이다. 따라서 유한집합이다.`,
    mis: (v, l) =>
      `«정수» 조건을 보지 않고 $0$과 $${v}$ 사이의 실수로 보아 ${l}을 무한집합으로 보았다`,
    slip: "정수 조건을 보지 않음",
  },
  // 7 · 8: ㄱ 을 3/n 하나로 되풀이하지 않게 더한 꼴(재검토 HC20202a 겹침 2)
  {
    cond: () => `x=1-\\dfrac{1}{n},\\ n\\text{은 자연수}`,
    infinite: true,
    reason: () =>
      `$n=1, 2, 3, 4, \\cdots$일 때 $x=0, \\dfrac{1}{2}, \\dfrac{2}{3}, \\dfrac{3}{4}, \\cdots$로 모두 다르고 끝없이 많다. 원소는 모두 $0\\le x<1$을 만족시키지만 무한집합이다.`,
    mis: (_v, l) =>
      `$1-\\dfrac{1}{n}$이 정수가 되는 $n=1$일 때의 $0$ 하나만 세어 ${l}을 유한집합으로 보았다`,
    slip: "x 를 정수로 봄",
  },
  {
    cond: () => `x=\\dfrac{n}{n+1},\\ n\\text{은 자연수}`,
    infinite: true,
    reason: () =>
      `$n=1, 2, 3, 4, \\cdots$일 때 $x=\\dfrac{1}{2}, \\dfrac{2}{3}, \\dfrac{3}{4}, \\dfrac{4}{5}, \\cdots$로 모두 다르고 끝없이 많다. 원소는 모두 $0<x<1$을 만족시키지만 무한집합이다.`,
    mis: (_v, l) =>
      `$\\dfrac{n}{n+1}$이 정수가 되는 $n$만 세어 원소가 없다고 보고 ${l}을 유한집합으로 보았다`,
    slip: "x 를 정수로 봄",
  },
];
/** 꼴마다 넣는 수(둘째 수부터는 같은 꼴을 다른 수로) */
const VALUES: readonly (readonly number[])[] = [
  [3, 5, 2, 7],
  [2, 5, 3, 4],
  [2, 5, 3, 6],
  [5, 3, 7, 2],
  [7, 9, 5, 11],
  [6, 8, 5, 9],
  [9, 6, 8, 7],
  [1],
  [1],
];
/** [묻는 것(0 유한 · 1 무한), 꼴 셋, 수의 차례, ㄱ 의 수(0 이면 수의 차례대로)] */
type A = [number, number, number, number, number, number];
type Row = { fam: Fam; v: number; id: number };
function rows(a: number, b: number, c: number, i: number, v0 = 0): Row[] {
  return [a, b, c].map((f, j) => {
    const vs = VALUES[f]!;
    return {
      fam: FAMS[f]!,
      v: j === 0 && v0 ? v0 : vs[(i + j) % vs.length]!,
      id: f,
    };
  });
}
/** 보기 p 가 «적힌 실수를 모든 줄에 끝까지 적용한 결과»인가 — 뒤집힌 줄의 실수를 하는 줄은 모두 뒤집혀 있어야 한다 */
const whole = (
  r: readonly Row[],
  want: readonly number[],
  p: readonly number[],
) => {
  const bad = [0, 1, 2].filter((i) => p.includes(i) !== want.includes(i));
  const slips = new Set(bad.map((i) => r[i]!.fam.slip));
  return [0, 1, 2].every((i) => bad.includes(i) === slips.has(r[i]!.fam.slip));
};
const inAsk = (ask: number, r: Row) =>
  ask === 0 ? !r.fam.infinite : r.fam.infinite;
function choose(ask: number, r: readonly Row[], target: number) {
  const want = [0, 1, 2].filter((i) => inAsk(ask, r[i]!));
  const answer = pickText(want);
  const answerAt = PICKS.findIndex((p) => pickText(p) === answer);
  const cands: Cand[] = [];
  PICKS.forEach((p, at) => {
    if (at === answerAt) return;
    if (!whole(r, want, p)) return;
    const bad = [0, 1, 2].filter((i) => p.includes(i) !== want.includes(i));
    cands.push({
      at,
      bad: bad.length,
      text: joinReasons(bad.map((i) => r[i]!.fam.mis(r[i]!.v, L[i]!))),
    });
  });
  return {
    answer,
    want,
    wrong: chooseFour(answerAt, cands, target).map((x): Wrong => [
      pickText(PICKS[x.at]!),
      x.text,
    ]),
  };
}
const ASK = ["유한집합", "무한집합"] as const;

export const boundedButInfinite = spec<A>({
  key: "bounded-but-infinite",
  format: "객관식",
  difficulty: "응용",
  title: "범위가 막혀 있는 집합의 유한 · 무한 판단",
  ability: "understanding",
  plan: "범위가 막혀 있는지가 아니라, 원소가 없거나 원소가 유한개인지로 판단한다.",
  why: "집합 셋마다 범위와 원소의 종류(정수 · 유리수 · 실수 · 분모가 정해진 분수)를 함께 보고, 범위가 막혀 있어도 원소가 끝없이 많을 수 있음을 판단한다.",
  idle: {
    slots: [0, 1, 2],
    why: "집합에 든 수는 유한집합인지 무한집합인지를 바꾸지 않는다 — 원소의 종류(정수 · 유리수 · 실수 · 분모가 정해진 분수)와 조건의 꼴이 가른다. 이 점을 알아보는 것이 문항의 목표이다.",
  },
  concepts: [1],
  pre: [],
  prompt: ASK.map(
    (t) =>
      `다음 <보기>에서 ${t}인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $\\{x\\mid @\\}$\nㄴ. $\\{x\\mid @\\}$\nㄷ. $\\{x\\mid @\\}$`,
  ),
  args: [],
  more: {
    domain: "꼴 아홉 가운데 셋(무한인 꼴 여섯 · 유한인 꼴 셋) × 수 넷",
    when: "묻는 것에 드는 집합과 들지 않는 집합이 하나 이상씩 있고, 범위가 막혀 있는 무한집합이 하나 이상 있다.",
    branch: "유한집합을 묻는다 / 무한집합을 묻는다",
    load: "집합 셋",
    // 재검토 HC20202a 결정 4: 옛 50 · 51 · 52 · 55 · 56 · 58 을 남기고 ㄱ 을 서로 다르게(1−1/n · 5/n · n/(n+1) · 2/n ·
    // 7/n · 3/n) 바꾸었다. 58 = 59 의 짝에서는 59(무한집합을 묻는다)를 남겨 묻는 것을 셋씩 맞추었다(갈래 상한).
    each: (): A[] => [
      [0, 7, 1, 4, 0, 0],
      [1, 0, 1, 6, 0, 5],
      [0, 8, 1, 5, 0, 0],
      [1, 0, 2, 5, 0, 2],
      [0, 0, 4, 5, 0, 7],
      [1, 0, 4, 6, 0, 3],
    ],
    test: (ask, a, b, c, i, v0) => {
      const r = rows(a, b, c, i, v0);
      const inside = r.filter((x) => inAsk(ask, x)).length;
      return (inside === 0 || inside === 3) && "모두 들거나 모두 안 듦";
    },
    count: 6,
    // 수와 놓인 차례는 판단을 바꾸지 않는다 — 묻는 것과 꼴의 묶음이 열쇠
    twin: (ask, a, b, c) => `${ask}|${[a, b, c].sort().join(",")}`,
    audit: (ask, a, b, c, i, v0) => {
      const r = rows(a, b, c, i, v0);
      const { wrong, want } = choose(ask, r, (ask + a + b + c + i) % 5);
      if (wrong.length !== 4) return "오답이 넷이 아니다";
      for (const [w, why] of wrong) {
        // 적힌 실수를 모든 줄에 끝까지 적용한다: 설명에 적힌 줄의 실수를 하는 줄은 모두 뒤집힌다
        const shown = L.map((l) =>
          new RegExp(`${l}을 (유한|무한)`).test(String(why)),
        );
        const slips = new Set(
          r.filter((_, k) => shown[k]).map((x) => x.fam.slip),
        );
        const all = pickText(
          [0, 1, 2].filter(
            (k) => want.includes(k) !== slips.has(r[k]!.fam.slip),
          ),
        );
        if (all !== w)
          return `오답 ${w}의 실수를 모든 줄에 적용하면 ${all}이다`;
        const named = L.map((l) =>
          new RegExp(`${l}을 (유한|무한)`).test(String(why)),
        );
        const got = pickText(
          [0, 1, 2].filter((k) => want.includes(k) !== named[k]),
        );
        if (got !== w) return `오답 ${w}의 설명대로 고치면 ${got}이다`;
      }
      return false;
    },
  },
  make(ask, a, b, c, i, v0) {
    const r = rows(a, b, c, i, v0);
    const { answer, wrong } = choose(ask, r, (ask + a + b + c + i) % 5);
    return {
      branch: `${ASK[ask]}을 묻는다`,
      form: ask,
      slots: r.map((x) => x.fam.cond(x.v)),
      answer,
      steps: [
        "원소가 없거나 원소가 유한개인 집합이 유한집합이다. 범위가 막혀 있는지가 아니라 원소가 유한개인지로 판단한다.",
        ...r.map((x, j) => `${L[j]}. ${x.fam.reason(x.v)}`),
        `따라서 ${ASK[ask]}인 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check(slots, form) {
    need(slots.length === 3);
    // 조건의 글로 꼴을 정하고, 유한인 꼴은 원소를 직접 센다(분모가 정해진 분수 · n 이 정해진 1/n · 정수)
    const read = (s: string): [boolean, number] => {
      const num = [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
      if (/n\\text\{은 자연수\}/.test(s)) return [true, num[0]!];
      if (/유리수/.test(s) && /x\^2/.test(s)) return [true, num[1]!];
      if (/유리수/.test(s)) return [true, num[1]!];
      if (/실수/.test(s)) {
        need(num[1] === num[0]! + 1);
        return [true, num[0]!];
      }
      if (/k\\text\{는 자연수\}/.test(s)) {
        const v = num[0]!;
        const count = Array.from({ length: 3 * v }, (_, k) => k + 1).filter(
          (k) => k / v < 1,
        ).length;
        need(count >= 1);
        return [false, v];
      }
      if (/이하의 자연수/.test(s)) return [false, num[1]!];
      if (/정수/.test(s)) {
        const v = num[1]!;
        need(
          Array.from({ length: v + 2 }, (_, k) => k).filter(
            (x) => 0 < x && x < v,
          ).length >= 1,
        );
        return [false, v];
      }
      throw Error("조건을 읽을 수 없습니다.");
    };
    const got = slots.map((s) => read(String(s)));
    const answer = pickText(
      [0, 1, 2].filter((k) => (form === 0 ? !got[k]![0] : got[k]![0])),
    );
    need(answer.length > 0 && answer !== "ㄱ, ㄴ, ㄷ");
    return res(answer, ...got.map(([, v]) => v));
  },
});
