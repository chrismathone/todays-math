/**
 * HC20204 H5 — A={x | |x−a|≤p 또는 <p}, B={x | x²+@x+@≥0 또는 >0} 가 서로소가 되도록 하는 정수 a 의 개수(심화하 객관식 · 묶음 I).
 *
 * B 는 두 근 s<t 의 바깥(x≤s 또는 x≥t)이다. 판단 둘: ① 서로소이려면 A 의 모든 원소가 두 근 사이에 들어야 하므로
 * A 의 두 끝을 모두 견준다(한쪽만 견주면 안 된다). ② 끝점이 맞닿을 때 그 점이 두 집합에 함께 드는지를 A 와 B 의 등호로
 * 가른다 — A 가 닫혀 있고 B 가 등호를 가질 때만 맞닿으면 겹친다.
 *
 * 오답은 실제 잘못의 개수만: 끝점의 판단을 거꾸로 함 · A 를 수 a 하나로 봄 · 한쪽 끝만 견줌 · 끝 값의 차를 개수로 셈 ·
 * A 의 길이 2p 를 양쪽에서 각각 뺌.
 *
 * 재검토 HC20204a(결정 5 · 붙임 1 의 1 · 9): «A 를 수 a 하나로 봄»은 a∉B 의 범위라 B 의 등호가 정하고(A 의 등호가 아니다),
 * «한쪽 끝만 견줌»은 한 끝의 부등식과 a∉B 를 함께 쓴 개수다 — A 가 열리고 B 가 등호를 가진 꼴(틀 1)에서 둘이 틀려 있었다.
 * 120 은 붙임의 수(|x−a|<2, x²+10x+9≥0)로 바꾸고, «A 를 수 a 하나로 봄»의 개수가 정답과 같은 조건은 거른다. 해설은 실수의
 * 범위(예: −2<a<7)를 먼저 적고 정수를 센다.
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { loose, signed, span } from "./sets";

const KEY = "disjoint-abs";
/** [꼴, s, t, p] — 꼴의 1 자리는 A 가 열림(<), 2 자리는 B 가 등호 없음(>0). s<t 는 B 의 두 근 */
type Args = [form: number, s: number, t: number, p: number, at?: number];
const openA = (form: number) => (form & 1) === 1;
const strictB = (form: number) => (form & 2) === 2;
/** 끝점이 맞닿으면 겹치는가 — A 가 닫혀 있고 B 가 등호를 가질 때만 */
const touchMeets = (form: number) => !openA(form) && !strictB(form);
/** 가능한 정수 a 의 범위 [lo, hi] */
const range = (form: number, s: number, t: number, p: number) =>
  touchMeets(form) ? [s + p + 1, t - p - 1] : [s + p, t - p];
const countOf = (...x: Args) => {
  const [lo, hi] = range(x[0], x[1], x[2], x[3]);
  return Math.max(0, hi - lo + 1);
};
function slips(...x: Args) {
  const [form, s, t, p] = x;
  const right = countOf(...x);
  const meets = touchMeets(form);
  return [
    meets
      ? {
          v: right + 2,
          why: `$a=${s + p}$, $a=${t - p}$일 때 $A$의 끝이 $B$에 속하는데도 서로소로 보아 끝 값을 넣었다.`,
        }
      : {
          v: right - 2,
          why: `$a=${s + p}$, $a=${t - p}$일 때 끝이 맞닿아도 두 집합에 함께 드는 원소가 없는데 겹친다고 보아 뺐다.`,
        },
    {
      v: strictB(form) ? t - s + 1 : t - s - 1,
      why: "$A$를 수 $a$ 하나로 보아 $a$가 $B$에 속하지 않는 정수만 세었다.",
    },
    // 한쪽 끝: 아래 끝의 부등식(맞닿으면 겹칠 때 등호 없음)과 a∉B(B 의 등호)를 함께 쓴 개수
    {
      v: (strictB(form) ? t : t - 1) - (meets ? s + p + 1 : s + p) + 1,
      why: "$A$의 한쪽 끝만 $B$의 근과 견주었다.",
    },
    {
      v: t - s - 2 * p,
      why: `$a$의 범위의 양 끝 $${s + p}$, $${t - p}$의 차를 정수의 개수로 보았다.`,
    },
    {
      v: meets ? t - s - 4 * p - 1 : t - s - 4 * p + 1,
      why: `$A$의 양 끝이 $a$에서 $${p}$씩 떨어져 있는데, $A$의 길이 $${2 * p}$를 두 근 쪽에서 각각 뺐다.`,
    },
  ];
}
const distinct = (...x: Args) => {
  const seen = new Set([countOf(...x)]);
  return slips(...x).filter((w) => w.v > 0 && !seen.has(w.v) && seen.add(w.v));
};

function check(slots: readonly string[], form: number) {
  const [p, b, c] = slots.map(int) as [number, number, number];
  need(p > 0);
  // 다른 길: 정수 a 마다 A 의 두 끝(열려 있으면 끝 바로 안쪽)을 B 의 부등식에 넣어 본다.
  // A 는 이어진 구간이고 B 는 두 반직선이라, A 가 B 와 만나면 A 의 한쪽 끝이 B 에 든다.
  const f = (x: number) => x * x + b * x + c;
  const inB = (x: number) => (strictB(form) ? f(x) > 0 : f(x) >= 0);
  const eps = 1e-7;
  const ok: number[] = [];
  for (let a = -40; a <= 40; a++) {
    const ends = openA(form) ? [a - p + eps, a + p - eps] : [a - p, a + p];
    if (!ends.some(inB)) ok.push(a);
  }
  need(ok.length > 0 && ok.length < 30);
  return res(ok.length, ok[0]!, ok[ok.length - 1]!, ok.length);
}

export const disjointAbs = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "절댓값 부등식과 이차부등식의 해의 집합이 서로소",
  ability: "reasoning",
  plan: "B 를 두 근의 바깥으로 풀고, A 의 두 끝이 모두 두 근 사이에 들도록 부등식을 세운 뒤, 끝점이 맞닿을 때 겹치는지를 등호로 가린다.",
  why: "서로소를 «A 의 모든 원소가 B 에 속하지 않는다»로 읽어 A 의 두 끝을 모두 견주고, 맞닿는 끝점이 두 집합에 함께 드는지를 가려야 한다.",
  concepts: [3, 7],
  pre: ["h1-02-26-c1", "h1-02-25-c2"],
  bundle: "I",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid |x-a|\\le @\\}$, $B=\\{x\\mid x^2+@x+@\\ge 0\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid |x-a|<@\\}$, $B=\\{x\\mid x^2+@x+@\\ge 0\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid |x-a|\\le @\\}$, $B=\\{x\\mid x^2+@x+@>0\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
    "두 집합 $A=\\{x\\mid |x-a|<@\\}$, $B=\\{x\\mid x^2+@x+@>0\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 정수 $a$의 개수는?",
  ],
  args: [],
  more: {
    domain:
      "B 의 두 근 s<t 는 −7 ~ 9 의 0 이 아닌 정수(s+t 는 0 · ±1 이 아님), p 는 1 ~ 3, 등호 꼴 넷",
    when: "가능한 정수 a 가 둘 이상이다. 흔한 잘못 넷이 낸 개수가 모두 양수이고 서로 다르며 정답과 다르다.",
    branch: "끝점이 맞닿으면 겹친다 / 맞닿아도 된다",
    load: "등호 둘, 두 끝",
    // 재검토 HC20204a(결정 8): 열 문항과 정답 자리(정답보다 작은 오답의 수 — 적지 않으면 조건의 해시)를 적는다. 118 은
    // (2, 1, 9, 2)로 바꿔 ④ 에, 120 은 붙임의 수로 ④ 에, 125 는 ② 에 둔다 — ① 둘 · ② 셋 · ③ 셋 · ④ 둘. ⑤ 에 설 조건은 없다.
    each: (): Args[] => [
      [0, -4, 9, 2],
      [2, 1, 9, 2, 3],
      [0, -3, 6, 3],
      [1, -9, -1, 2, 3],
      [0, -5, 8, 3],
      [3, 1, 8, 2],
      [0, -7, 3, 2],
      [2, -6, -2, 1],
      [0, -6, 8, 3, 1],
      [2, 3, 9, 2],
    ],
    test: (...x) => {
      if (countOf(...x) < 2) return "가능한 a 가 둘보다 적다";
      if (slips(...x)[1]!.v === countOf(...x))
        return "A 를 수 a 하나로 보아도 정답이 나온다";
      if (distinct(...x).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return loose(build(...x), (s, f) => check(s, f));
    },
    count: 10,
    twin: (...x) => x.slice(0, 4).join("|"),
    same: (form, s, t, p) => [`Idisjabs:${form}|${t - s}|${p}`],
    // 묶음 I 에 더하는 판단 «A 의 두 끝을 모두 두 근 사이에» — 빼면 한쪽 끝만 견준 개수
    drop: (...x) => `$${slips(...x)[2]!.v}$`,
    audit: (...x) => {
      const [form, s, t, p] = x;
      if (
        check([p, -(s + t), s * t].map(String), form).answer !== countOf(...x)
      )
        return "정수 a 마다 따져 센 개수가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...x: Args): HighCase {
  const [form, s, t, p] = x;
  const [lo, hi] = range(x[0], x[1], x[2], x[3]);
  const n = countOf(...x);
  const leA = openA(form) ? "<" : "\\le ";
  const leB = strictB(form) ? "\\le " : "<";
  const meets = touchMeets(form);
  const fac = (r: number) => `(x${signed(-r)})`;
  const wrong: Wrong[] = distinct(...x).map((w) => [w.v, w.why]);
  const ints = span(lo, hi);
  return aim(
    {
      branch: meets ? "끝점이 맞닿으면 겹친다" : "끝점이 맞닿아도 된다",
      form,
      slots: [p, -(s + t), s * t],
      answer: `$${n}$`,
      steps: [
        `$x^2${signed(-(s + t))}x${signed(s * t)}=${fac(s)}${fac(t)}$이므로 $B$의 원소는 $x${strictB(form) ? "<" : "\\le "}${s}$ 또는 $x${strictB(form) ? ">" : "\\ge "}${t}$인 실수이다.`,
        `$A$의 원소는 $a-${p}${leA}x${leA}a+${p}$인 실수이다.`,
        `두 집합이 서로소이려면 $A$의 모든 원소가 $${s}${leB}x${leB}${t}$를 만족시켜야 한다. ${
          meets
            ? `$A$는 끝 $a-${p}$, $a+${p}$를 원소로 가지고 $B$는 $${s}$, $${t}$를 원소로 가지므로 끝이 맞닿으면 안 된다. 곧 $${s}<a-${p}$, $a+${p}<${t}$이다.`
            : `${openA(form) ? `$A$는 끝 $a-${p}$, $a+${p}$를 원소로 가지지 않으므로` : `$B$는 $${s}$, $${t}$를 원소로 가지지 않으므로`} 끝이 맞닿아도 된다. 곧 $${s}\\le a-${p}$, $a+${p}\\le ${t}$이다.`
        }`,
        `따라서 $${meets ? `${s + p}<a<${t - p}` : `${s + p}\\le a\\le ${t - p}`}$이고, 정수 $a$는 $${ints.join(", ")}$의 $${n}$개이다.`,
      ],
      wrong,
    },
    x[4] ?? seat(x.slice(0, 4)),
  );
}
