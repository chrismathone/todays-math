/**
 * HC20204 M5 — A={x | x²+@x+@≤0 또는 <0}, B={x | ax≥c 또는 ax>c} 가 서로소가 되도록 하는 정수 a 의 개수(심화중 객관식 · 묶음 I).
 *
 * A 는 두 근 s<0<t 사이의 구간이다. 판단 셋: ① a 의 부호로 경우를 나눈다 — a>0 이면 B 는 x≥c/a 쪽, a<0 이면 양변을 a 로
 * 나누며 부등호가 바뀌어 x≤c/a 쪽이다. ② a=0 이면 0·x≥c 를 만족시키는 x 가 없어 B=∅ 이고, 그래서 서로소이다.
 * ③ 맞닿는 끝점이 두 집합에 함께 드는지를 A 와 B 의 등호로 가린다.
 * (설계의 «A∩B≠∅» 로 물으면 그런 정수 a 가 끝없이 많아 개수를 물을 수 없다 — 서로소가 되는 a 의 개수로 묻는다.)
 *
 * 오답은 실제 잘못의 개수만: 끝점의 판단을 거꾸로 함 · a<0 에서 부등호를 바꾸지 않음 · a=0 을 빠뜨림 · a>0 만 셈 ·
 * 범위의 양 끝의 차를 개수로 봄.
 *
 * 재검토 HC20204a(결정 12 · 붙임 2 의 6 · 12): 184 는 182 와 부호만 다른 수였다 — 붙임의 수(x²−x−6≤0, ax>6)는 ax>7 로 바꾸어도 답과
 * 중간값이 같아(쓸모없는 조건) x²−x−2≤0, ax>6 으로 바꾼다.
 * 끝이 맞닿아도 되는 문항은 오답이 모두 정답보다 작아 정답이 늘 ⑤ 였다 — 양수 쪽을 0≤a 로 잡고 a=0 을 한 번 더 센
 * 잘못(정답 + 1)을 더해 두 문항은 ④ 에 둔다. 열 문항과 정답 자리(정답보다 작은 오답의 수)를 적는다.
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { loose, signed, span } from "./sets";

const KEY = "nonempty-integer";
/** [꼴, s, t, c] — 꼴의 1 자리는 A 가 열림(<0), 2 자리는 B 가 등호 없음(>). s<0<t 는 A 의 두 근, c>0 */
type Args = [form: number, s: number, t: number, c: number, at?: number];
const openA = (form: number) => (form & 1) === 1;
const strictB = (form: number) => (form & 2) === 2;
/** 끝점이 맞닿으면 겹치는가 — A 가 닫혀 있고 B 가 등호를 가질 때만 */
const touchMeets = (form: number) => !openA(form) && !strictB(form);
const ends = (s: number, t: number, c: number) => ({ L: c / s, R: c / t });
/** 서로소가 되는 정수 a — 음수 쪽 N 개 · 0 · 양수 쪽 P 개 */
const parts = (...x: Args) => {
  const [form, s, t, c] = x;
  const { L, R } = ends(s, t, c);
  const meets = touchMeets(form);
  const P = meets ? R - 1 : R;
  const N = meets ? -L - 1 : -L;
  return { L, R, P, N, total: P + N + 1 };
};
function slips(...x: Args) {
  const [form] = x;
  const { L, R, P, N, total } = parts(...x);
  const meets = touchMeets(form);
  return [
    meets
      ? {
          v: total + 2,
          why: `$a=${L}$, $a=${R}$일 때 $A$와 $B$의 끝이 맞닿아 함께 드는 원소가 있는데 서로소로 보아 넣었다.`,
        }
      : {
          v: total - 2,
          why: `$a=${L}$, $a=${R}$일 때 끝이 맞닿아도 함께 드는 원소가 없는데 겹친다고 보아 뺐다.`,
        },
    {
      v: P + 1,
      why: "$a<0$일 때 양변을 $a$로 나누면서 부등호의 방향을 바꾸지 않아, 음수인 $a$를 하나도 세지 않았다.",
    },
    {
      v: P + N,
      why: "$a=0$이면 $B$가 공집합이므로 서로소인데 이 경우를 빠뜨렸다.",
    },
    { v: P, why: "$a>0$인 경우만 세었다." },
    {
      v: R - L,
      why: `$a$의 범위의 양 끝 $${L}$, $${R}$의 차를 정수의 개수로 보았다.`,
    },
    ...(meets
      ? []
      : [
          {
            v: total + 1,
            why: `양수 쪽 범위를 $0\\le a\\le ${R}$로 잡고 $a=0$을 따로 한 번 더 세었다.`,
          },
        ]),
  ];
}
const distinct = (...x: Args) => {
  const seen = new Set([parts(...x).total]);
  return slips(...x).filter((w) => w.v > 0 && !seen.has(w.v) && seen.add(w.v));
};

/** 두 구간이 만나는가 — 끝이 ±∞ 이면 열린 끝으로 본다 */
function meet(
  lo1: number,
  hi1: number,
  c1: [boolean, boolean],
  lo2: number,
  hi2: number,
  c2: [boolean, boolean],
) {
  const lo = Math.max(lo1, lo2);
  const hi = Math.min(hi1, hi2);
  if (lo < hi) return true;
  if (lo > hi) return false;
  const loClosed = lo1 === lo2 ? c1[0] && c2[0] : lo1 > lo2 ? c1[0] : c2[0];
  const hiClosed = hi1 === hi2 ? c1[1] && c2[1] : hi1 < hi2 ? c1[1] : c2[1];
  return loClosed && hiClosed;
}

function check(slots: readonly string[], form: number) {
  const [b, d, c] = slots.map(int) as [number, number, number];
  need(c > 0);
  const D = b * b - 4 * d;
  need(D > 0);
  const r = Math.sqrt(D);
  const [s, t] = [(-b - r) / 2, (-b + r) / 2];
  need(Number.isInteger(s) && Number.isInteger(t));
  // 다른 길: 정수 a 마다 B 를 구간으로 만들어 A 와 만나는지 끝점까지 따진다.
  const cA: [boolean, boolean] = [!openA(form), !openA(form)];
  const ok: number[] = [];
  for (let a = -60; a <= 60; a++) {
    let hit: boolean;
    if (a === 0) hit = strictB(form) ? 0 > c : 0 >= c;
    else if (a > 0)
      hit = meet(s, t, cA, c / a, Infinity, [!strictB(form), false]);
    else hit = meet(s, t, cA, -Infinity, c / a, [false, !strictB(form)]);
    if (!hit) ok.push(a);
  }
  need(ok.length > 0 && ok.length < 60);
  return res(ok.length, ok[0]!, ok[ok.length - 1]!, ok.length);
}

export const nonemptyInteger = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "계수의 부호로 경우를 나누어 서로소가 되는 정수의 개수",
  ability: "reasoning",
  plan: "a 의 부호로 경우를 나누어 B 를 풀고(a<0 이면 부등호가 바뀐다, a=0 이면 B=∅), 경우마다 A 와 겹치지 않을 조건을 끝점의 등호까지 따진다.",
  why: "일차부등식 ax≥c 를 a 의 부호에 따라 다르게 풀어야 하고, a=0 일 때 B 가 공집합이 되는 경우와 끝점의 포함을 함께 가려야 한다.",
  concepts: [3, 7],
  pre: ["h1-02-26-c1"],
  bundle: "I",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid ax\\ge @\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid x^2+@x+@<0\\}$, $B=\\{x\\mid ax\\ge @\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid ax>@\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid x^2+@x+@<0\\}$, $B=\\{x\\mid ax>@\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
  ],
  args: [],
  more: {
    domain:
      "A 의 두 근 s<0<t 는 −6 ~ 6(|s+t|≥2), c 는 1 ~ 24 로 c/s, c/t 가 정수, 등호 꼴 넷",
    when: "음수인 a 와 양수인 a 가 모두 둘 이상 있다. 흔한 잘못 넷이 낸 개수가 모두 양수이고 서로 다르며 정답과 다르다.",
    branch: "끝점이 맞닿으면 겹친다 / 맞닿아도 된다",
    load: "경우 셋(a 의 부호), 등호 둘",
    each: (): Args[] => [
      [0, -4, 2, 16, 2],
      [1, -1, 4, 8, 3],
      [0, -1, 3, 9, 3],
      [2, -1, 5, 10, 3],
      [0, -6, 2, 24, 2],
      [1, -3, 1, 9, 4],
      [0, -6, 3, 18, 3],
      [2, -1, 2, 6, 4],
      [0, -6, 4, 24, 2],
      [2, -1, 6, 12, 4],
    ],
    test: (...x) => {
      const { P, N, total } = parts(...x);
      if (P < 2 || N < 2) return "음수 · 양수인 a 가 둘씩 안 된다";
      if (total > 15) return "개수가 많다";
      if (distinct(...x).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return loose(build(...x), (s, f) => check(s, f));
    },
    count: 10,
    twin: (...x) => x.slice(0, 4).join("|"),
    // x 를 −x 로 바꾸면 A 의 두 근이 −t, −s 로, a 가 −a 로 바뀐다 — 같은 문항이다.
    same: (form, s, t, c) => {
      const key = (u: number, v: number) => `${u},${v}`;
      return [`Isign:${form}|${[key(s, t), key(-t, -s)].sort()[0]}|${c}`];
    },
    // 묶음 I 에 더하는 판단 «a 의 부호로 경우를 나눔» — 빼면 a>0 인 경우만 센 개수
    drop: (...x) => `$${parts(...x).P}$`,
    audit: (...x) => {
      const [form, s, t, c] = x;
      if (
        check([-(s + t), s * t, c].map(String), form).answer !==
        parts(...x).total
      )
        return "정수 a 마다 따져 센 개수가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...x: Args): HighCase {
  const [form, s, t, c] = x;
  const { L, R, total } = parts(...x);
  const meets = touchMeets(form);
  const fac = (r: number) => `(x${signed(-r)})`;
  const leA = openA(form) ? "<" : "\\le ";
  const geB = strictB(form) ? ">" : "\\ge ";
  const leB = strictB(form) ? "<" : "\\le ";
  const wrong: Wrong[] = distinct(...x).map((w) => [w.v, w.why]);
  const lo = meets ? L + 1 : L;
  const hi = meets ? R - 1 : R;
  const ints = span(lo, hi);
  return aim(
    {
      branch: meets ? "끝점이 맞닿으면 겹친다" : "끝점이 맞닿아도 된다",
      form,
      slots: [-(s + t), s * t, c],
      answer: `$${total}$`,
      steps: [
        `$x^2${signed(-(s + t))}x${signed(s * t)}=${fac(s)}${fac(t)}$이므로 $A$의 원소는 $${s}${leA}x${leA}${t}$인 실수이다.`,
        `$a>0$이면 $B$의 원소는 $x${geB}\\frac{${c}}{a}$인 실수이다. ${
          meets
            ? `$A$는 $${t}$를, $B$는 $\\frac{${c}}{a}$를 원소로 가지므로 서로소이려면 $\\frac{${c}}{a}>${t}$, 곧 $a<${R}$이다.`
            : `끝이 맞닿아도 함께 드는 원소가 없으므로 서로소이려면 $\\frac{${c}}{a}\\ge ${t}$, 곧 $a\\le ${R}$이다.`
        }`,
        `$a<0$이면 양변을 $a$로 나누어 부등호의 방향이 바뀌므로 $B$의 원소는 $x${leB}\\frac{${c}}{a}$인 실수이다. ${
          meets
            ? `서로소이려면 $\\frac{${c}}{a}<${s}$, 곧 $${c}>${s}a$이므로 $a>${L}$이다.`
            : `서로소이려면 $\\frac{${c}}{a}\\le ${s}$, 곧 $${c}\\ge ${s}a$이므로 $a\\ge ${L}$이다.`
        }`,
        `$a=0$이면 $0\\times x${geB}${c}$를 만족시키는 $x$가 없어 $B=\\varnothing$이므로 서로소이다.`,
        `따라서 정수 $a$는 $${ints.join(", ")}$의 $${total}$개이다.`,
      ],
      wrong,
    },
    x[4] ?? seat(x.slice(0, 4)),
  );
}
