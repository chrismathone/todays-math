/**
 * HC10212 이차함수의 최대·최소(1) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 서른 유형과 «주어진 것 → 판단 → 묻는 것»이 다른 구조를 칸마다 둔다. `args`는 비우고 `more`로 조건을
 * 고른다. 범위에서 이차함수의 최댓값 · 최솟값을 구하는 구조는 차시 전체 열쇠 `core`(평행이동 · 좌우 대칭 ·
 * 함숫값의 배수와 더하는 상수를 지운 꼴)를 함께 써서 공개한 문항 · 늘린 문항과 같은 꼴을 다시 쓰지 않는다.
 * 이차부등식(HC10301~)과 활용(HC10213)은 쓰지 않는다.
 *
 * 검산(check)은 발문의 글만 읽어 다른 길로 값을 다시 구한다: 식을 전개하거나 대입한 식의 축과 함숫값을 견주고,
 * 정수인 정의역은 정수를 모두 넣어 본다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  power,
  put,
  rat,
  res,
  same,
  solve,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec, type Marked } from "../../spec";
/** 값이 수인 오답(`split`이 받는 꼴) */
type Wrong = readonly [value: number, because: string];
import { isReal, quadRoots } from "../equations/check";
import { pull, ratio, surd } from "../equations/kit";
import { grid, span } from "../grid";
import { cf } from "../linear";
import { axis, extremes, readings, size } from "./check";
import {
  at,
  branchOf,
  compare,
  ends,
  factorT,
  got,
  lineT,
  meeting,
  opens,
  peak,
  quadT,
  scored,
  split,
  squared,
  top,
  vertexT,
  type Tri,
} from "./kit";
import { axisInCriterion, core, eul, geo, pick, ranges, within } from "./xsame";

const VERTEX = "m3-04-01-c15";
const AXIS = "m3-04-01-c12";
const MINIMUM = "m3-04-03-c5";
const NONE = "m3-04-03-c4";
const SYSTEM = "m2-03-02-c3";
const ABSOLUTE = "m1-02-02-c3";

const UNDER = [0, 1, 2, 3, 4];
const off = (h: number, lo: number, hi: number) => h !== lo && h !== hi;
const inside = (h: number, lo: number, hi: number) => lo < h && h < hi;
const values = (f: Tri, lo: number, hi: number) => [
  at(f, lo),
  at(f, hi),
  top(f)[1],
];
/** 검산 쪽의 최댓값과 최솟값(유리수) */
const pairOf = (f: Sum, lo: number, hi: number, letter = "x") => {
  const e = extremes(f, lo, hi, letter);
  return [val(e.max.y), val(e.min.y)] as const;
};
const both = (max: number, min: number) =>
  `최댓값은 $${max}$, 최솟값은 $${min}$`;

/* ── 기본 ─────────────────────────────────────────────────────────────── */

const factoredForm = spec({
  key: "extremes-from-factored-form",
  format: "객관식",
  difficulty: "기본",
  title: "두 일차식의 곱으로 주어진 이차함수의 최댓값과 최솟값의 합",
  ability: "calculation",
  plan: "곱을 전개해 완전제곱식으로 고쳐 꼭짓점을 찾고, 꼭짓점과 양 끝의 함숫값을 견준다.",
  why: "식을 전개해 꼭짓점을 찾은 뒤 함숫값 세 개를 견주는 한 번의 과정이다.",
  concepts: [1],
  pre: [MINIMUM, VERTEX],
  prompt: `이차함수 $f(x)=@$에 대하여 $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값의 합은?`,
  args: [],
  more: {
    domain:
      "이차항의 계수 ±1, ±2, f(x)=0의 두 근 p<q(p는 -4~5, q-p는 2~10의 짝수), 범위의 길이 2~7",
    when: "축이 범위의 끝에 있지 않고, 두 근이 범위의 두 끝과 같지 않다.",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    // HC10212 검토로 범위에서 최댓값 · 최솟값만 구하는 유형끼리 `f:` 꼴을 차시 전체에서 함께 쓴다. 공개한 문항이
    // 쓴 꼴을 피하려면 축에서 먼 끝이 더 멀어야 해서 함숫값의 상한을 50으로 둔다.
    load: "함숫값의 절댓값 50 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-4, 5),
          [2, 4, 6, 8, 10],
          ranges(-4, 4, 7),
          UNDER,
        ).map(
          ([a, p, d, [lo, hi], u]) =>
            [a, p, p + d, lo, hi, u] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-from-factored-form",
        60000,
      ),
    test: (a, p, q, lo, hi) => {
      const f = meeting(a, p, q);
      return (
        (!off((p + q) / 2, lo, hi) && "축이 끝") ||
        (p === lo && q === hi && "근이 끝") ||
        (!within(50, ...values(f, lo, hi)) && "값이 큼")
      );
    },
    twin: (_a, p, q, lo, hi) => core((p + q) / 2, lo, hi),
    same: (_a, p, q, lo, hi) => [core((p + q) / 2, lo, hi)],
    count: 4,
  },
  make(a: number, p: number, q: number, lo: number, hi: number, under: number) {
    const f = meeting(a, p, q);
    const e = ends(f, lo, hi);
    const v = e.max + e.min;
    const wrong: Wrong[] = [
      [at(f, lo) + at(f, hi), "꼭짓점을 살피지 않고 양 끝의 함숫값만 더했다."],
      [e.k + at(f, lo), "왼쪽 끝과 꼭짓점의 함숫값만 더했다."],
      [e.k + at(f, hi), "오른쪽 끝과 꼭짓점의 함숫값만 더했다."],
      [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
      [e.max, "최댓값만 구하고 최솟값을 더하지 않았다."],
      [e.min, "최솟값만 구하고 최댓값을 더하지 않았다."],
    ];
    if (e.inside && f[2] !== e.k)
      wrong.push([
        v - e.k + f[2],
        `꼭짓점의 함숫값 대신 $y$절편 $${f[2]}$${eul(f[2])} ${a > 0 ? "최솟값" : "최댓값"}으로 썼다.`,
      ]);
    return {
      branch: branchOf(e),
      slots: [factorT(a, p, q), lo, hi],
      answer: `$${v}$`,
      steps: [
        p + q === 0
          ? `곱을 전개하면 $f(x)=${squared(f)}$이고, 일차항이 없으므로 그래프의 축은 $x=0$이다.`
          : `곱을 전개하여 완전제곱식으로 고치면 $f(x)=${squared(f)}$이다.`,
        ...compare(f, lo, hi),
        `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
      ],
      // 정답의 부호만 바꾼 보기는 «부호만 다른 짝»이 정답을 드러낸다(highExpansion 시험 · HC10104 재검토 5).
      wrong: split(
        v,
        wrong.filter(([x]) => x !== -v),
        under,
      ),
    };
  },
  check([f, lo, hi]) {
    const F = E(f);
    const [u, v] = [int(lo), int(hi)];
    const [M, m] = pairOf(F, u, v);
    return res(rat(M.add(m)), readings(F, u, v));
  },
});

/** f(u)=y의 식. `9+3a+b=7`, u=0이면 `b=y` */
const passes = (s: number, u: number, y: number) =>
  u === 0
    ? `b=${y}`
    : `${s * u * u}${u === 1 ? "+a" : u === -1 ? "-a" : `${sgn(u)}a`}+b=${y}`;

const throughTwoPoints = spec({
  key: "extremes-after-two-points",
  format: "단답형",
  difficulty: "기본",
  title: "두 점을 지나는 이차함수의 제한된 범위에서의 최댓값과 최솟값의 차",
  ability: "calculation",
  plan: "두 점의 좌표를 넣어 연립방정식으로 계수를 정한 뒤, 완전제곱식에서 축의 위치를 보고 함숫값을 견준다.",
  why: "연립방정식으로 식을 정한 뒤 범위에서 함숫값을 견주는 두 단계이다.",
  concepts: [1],
  pre: [SYSTEM, MINIMUM],
  prompt: [
    `이차함수 $f(x)=x^2+ax+b$의 그래프가 두 점 $(@, @)$, $(@, @)$를 지난다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값의 차를 구하시오. (단, $a$, $b$는 상수이다.)`,
    `이차함수 $f(x)=-x^2+ax+b$의 그래프가 두 점 $(@, @)$, $(@, @)$를 지난다. $@\\le x\\le @$에서 $f(x)$의 최댓값과 최솟값의 차를 구하시오. (단, $a$, $b$는 상수이다.)`,
  ],
  args: [],
  more: {
    domain:
      "이차항의 계수 ±1, 꼭짓점 (h, k)는 h가 -3~4, k가 -6~6, 지나는 두 점의 x좌표 -3~4, 범위의 길이 2~6",
    when: "축이 범위의 끝에 있지 않고, 두 점이 범위의 두 끝(그때 함숫값을 바로 읽게 된다)이 아니다.",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      pick(
        grid(
          [1, -1],
          span(-3, 4),
          span(-6, 6),
          span(-3, 3),
          span(1, 5),
          ranges(-4, 3, 6),
        ).map(
          ([s, h, k, u, d, [lo, hi]]) =>
            [s, h, k, u, u + d, lo, hi] as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-after-two-points",
      ),
    test: (s, h, k, u, v, lo, hi) => {
      const f = peak(s, h, k);
      return (
        (!off(h, lo, hi) && "축이 끝") ||
        (u === lo && v === hi && "두 점이 범위의 끝") ||
        (!within(30, ...values(f, lo, hi), at(f, u), at(f, v), f[1], f[2]) &&
          "값이 큼")
      );
    },
    twin: (_s, h, _k, _u, _v, lo, hi) => core(h, lo, hi),
    // 두 점으로 식을 먼저 정하는 판단이 더 있어 차시 전체 `f:` 꼴과 따로 센다(유형 안에서만 겹치지 않게).
    same: (_s, h, _k, _u, _v, lo, hi) => [`tp:${geo(h, lo, hi)}`],
    count: 4,
  },
  make(
    s: number,
    h: number,
    k: number,
    u: number,
    v: number,
    lo: number,
    hi: number,
  ) {
    const f = peak(s, h, k);
    const e = ends(f, lo, hi);
    const [y1, y2] = [at(f, u), at(f, v)];
    return {
      branch: branchOf(e),
      form: s > 0 ? 0 : 1,
      slots: [u, y1, v, y2, lo, hi],
      answer: `$${e.max - e.min}$`,
      steps: [
        `두 점 $(${u}, ${y1})$, $(${v}, ${y2})$를 지나므로 $${passes(s, u, y1)}$, $${passes(s, v, y2)}$이다.`,
        `두 식을 연립하여 풀면 $a=${f[1]}$, $b=${f[2]}$이므로 $f(x)=${squared(f)}$이다.`,
        ...compare(f, lo, hi),
        `따라서 최댓값과 최솟값의 차는 $${e.max}-${wrap(e.min)}=${e.max - e.min}$이다.`,
      ],
    };
  },
  check([u, y1, v, y2, lo, hi], form) {
    const s = form ? -1 : 1;
    const [p, q] = [int(u), int(v)];
    // f(v)-f(u)=s(v²-u²)+a(v-u)
    const a = (int(y2) - int(y1) - s * (q * q - p * p)) / (q - p);
    const b = int(y1) - s * p * p - a * p;
    need(Number.isInteger(a) && Number.isInteger(b), "계수가 정수가 아닙니다.");
    const F = E(`${s}x^2+(${a})x+(${b})`);
    const [L, H] = [int(lo), int(hi)];
    const [M, m] = pairOf(F, L, H);
    return res(rat(M.sub(m)), [eq("a", a), eq("b", b), ...readings(F, L, H)]);
  },
});

const halfOpen = spec({
  key: "extremes-on-half-open-range",
  format: "서술형",
  difficulty: "기본",
  title: "한쪽 끝이 빠진 범위에서 최댓값과 최솟값의 존재",
  ability: "reasoning",
  plan: "축의 위치로 함숫값이 커지고 작아지는 모양을 정하고, 범위에 속하지 않는 끝의 값이 최댓값이나 최솟값의 자리인지 따진다.",
  why: "함숫값의 계산은 간단하지만 빠진 끝의 값이 최댓값이나 최솟값의 자리인지 판단해야 한다.",
  concepts: [1, 2],
  pre: [NONE, AXIS],
  prompt: [
    `$@< x\\le @$에서 이차함수 $f(x)=@$의 최댓값과 최솟값이 있는지 조사하여 있으면 그 값을 구하고, 그 과정을 서술하시오.`,
    `$@\\le x< @$에서 이차함수 $f(x)=@$의 최댓값과 최솟값이 있는지 조사하여 있으면 그 값을 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "이차항의 계수 ±1, ±2, 축 -3~4, k는 -5~5, 범위의 길이 2~6, 빠진 끝은 왼쪽 또는 오른쪽",
    when: "축이 범위의 끝에 있지 않고 두 끝의 함숫값이 다르다(빠진 끝이 최댓값이나 최솟값의 자리인지 하나로 정해진다).",
    branch: "빠진 끝 때문에 한 값이 없음 / 두 값이 모두 있음",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-3, 4),
          span(-5, 5),
          ranges(-4, 3, 6),
          [0, 1],
        ).map(
          ([a, h, k, [lo, hi], o]) =>
            [a, h, k, lo, hi, o] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-on-half-open-range",
      ),
    test: (a, h, k, lo, hi) => {
      const f = peak(a, h, k);
      return (
        (!off(h, lo, hi) && "축이 끝") ||
        (at(f, lo) === at(f, hi) && "두 끝 값이 같음") ||
        (!within(30, ...values(f, lo, hi)) && "값이 큼")
      );
    },
    // 그림으로 준 공개 유형(open-endpoint-extremes)과 같은 열쇠를 쓴다: 빠진 끝이 한 값을 없애는지까지 같으면 같은 꼴이다.
    twin: (a, h, k, lo, hi, o) =>
      `o:${geo(h, lo, hi)}|${gone(a, h, k, lo, hi, o)}`,
    same: (a, h, k, lo, hi, o) => [
      `o:${geo(h, lo, hi)}|${gone(a, h, k, lo, hi, o)}`,
    ],
    count: 4,
  },
  make(a: number, h: number, k: number, lo: number, hi: number, o: number) {
    const f = peak(a, h, k);
    const e = ends(f, lo, hi);
    const up = a > 0;
    const [open, shut] = o ? [hi, lo] : [lo, hi];
    const maxNone = e.maxAt === open;
    const minNone = e.minAt === open;
    const [near, far] = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
    const answer = maxNone
      ? `최댓값은 없고, 최솟값은 $${e.min}$이다.`
      : minNone
        ? `최댓값은 $${e.max}$이고, 최솟값은 없다.`
        : `${both(e.max, e.min)}이다.`;
    const left = h < lo;
    const rise = up === left;
    const second: Marked = e.inside
      ? [
          `축 $x=${h}$가 범위에 속하므로 꼭짓점에서의 값 $f(${h})=${k}$가 ${near}의 후보이고, 양 끝에서의 함숫값은 $${got(f, lo)}$, $${got(f, hi)}$이다.`,
          "꼭짓점과 양 끝의 함숫값을 구했으나 축이 범위에 속하는지 밝히지 않았다.",
          "범위에서의 그래프를 그려 꼭짓점과 양 끝의 높이를 견주어도 된다.",
          `축이 범위에 속하는지 확인하지 않고 양 끝의 함숫값만 견주었다.`,
        ]
      : [
          `축 $x=${h}$가 범위보다 ${left ? "왼쪽" : "오른쪽"}에 있으므로 이 범위에서 $x$의 값이 커지면 $f(x)$의 값은 ${rise ? "커진다" : "작아진다"}. 양 끝에서의 함숫값은 $${got(f, lo)}$, $${got(f, hi)}$이다.`,
          "양 끝의 함숫값을 구했으나 축의 위치로 함숫값이 커지는지 작아지는지 밝히지 않았다.",
          "범위에서의 그래프를 그려 함숫값이 변하는 모양을 보여도 된다.",
          `축이 범위 밖에 있는데도 꼭짓점의 함숫값 $${k}$${eul(k)} ${near}으로 썼다.`,
        ];
    const V = at(f, open);
    const keepMax = maxNone ? undefined : [e.maxAt, e.max];
    const keepMin = minNone ? undefined : [e.minAt, e.min];
    const rest = (name: string, kept?: number[]) =>
      kept ? `${name}은 $x=${kept[0]}$에서의 값 $${kept[1]}$이다` : "";
    const third: Marked =
      maxNone || minNone
        ? [
            `$x=${open}$은 범위에 속하지 않으므로 $f(x)$는 $${got(f, open)}$에 한없이 가까워질 뿐 이 값을 가지지 않는다. 이 값보다 ${maxNone ? "큰" : "작은"} 함숫값도 없으므로 ${maxNone ? "최댓값" : "최솟값"}은 없다. ${maxNone ? rest("최솟값", keepMin) : rest("최댓값", keepMax)}.`,
            "빠진 끝의 함숫값을 구했으나 그 값을 가지지 않는다는 것을 밝히지 않았다.",
            "빠진 끝을 빈 점으로 하여 그래프를 그리고 가장 높은 점과 가장 낮은 점이 있는지 살펴도 된다.",
            `$x=${open}$에서의 함숫값 $${V}$${eul(V)} ${maxNone ? "최댓값" : "최솟값"}으로 썼다.`,
          ]
        : [
            // HC10212 재검토: 이 값은 범위 안의 다른 x에서 나올 수 있어 «가지지 않는다»고 쓰지 않는다.
            `$x=${open}$은 범위에 속하지 않으므로 견줄 값에서 그 끝의 값 $${got(f, open)}$${eul(V)} 뺀다. 이 값은 $${e.min}$보다 크고 $${e.max}$보다 작으므로 빼도 최댓값과 최솟값은 달라지지 않는다. 따라서 ${far}은 $x=${shut}$에서의 값 $${at(f, shut)}$이고 ${near}은 $${k}$이다.`,
            "빠진 끝의 함숫값을 구했으나, 그 값을 빼도 최댓값과 최솟값이 달라지지 않는 까닭을 밝히지 않았다.",
            "빠진 끝을 빈 점으로 하여 그래프를 그리고 가장 높은 점과 가장 낮은 점을 찾아도 된다.",
            `한쪽 끝이 빠졌으므로 ${far}이 없다고 판단했다.`,
          ];
    return {
      branch:
        maxNone || minNone
          ? "빠진 끝 때문에 한 값이 없음"
          : "두 값이 모두 있음",
      form: o,
      slots: [lo, hi, quadT(f)],
      answer,
      steps: [
        `범위의 ${o ? "오른쪽" : "왼쪽"} 끝 $x=${open}$은 범위에 속하지 않고, ${o ? "왼쪽" : "오른쪽"} 끝 $x=${shut}$은 범위에 속한다.`,
        [
          // HC10212 검토: 이미 완전제곱 꼴인 식(일차항이 없음)을 «고치면»이라 하지 않는다. 부분 점수는 발문의 식을
          // 옮겨 적기만 해서는 받지 못하게 한다.
          h === 0
            ? `일차항이 없으므로 그래프의 축은 $x=0$이고 ${opens(a)}하다.`
            : `완전제곱식으로 고치면 $f(x)=${squared(f)}$이므로 그래프의 축은 $x=${h}$이고 ${opens(a)}하다.`,
          "축과 볼록한 방향 가운데 하나만 밝혔다.",
          "축의 방정식을 $x=-\\dfrac{b}{2a}$로 구해도 된다.",
          `이차항의 계수의 부호를 보지 않고 그래프가 ${opens(-a)}하다고 보았다.`,
        ],
        second,
        third,
        `따라서 ${answer}`,
      ],
    };
  },
  check([lo, hi, f], form) {
    const F = E(f);
    const [L, H] = [int(lo), int(hi)];
    const open = form ? H : L;
    const e = extremes(F, L, H);
    const [maxNone, minNone] = [size(e.max.x) === open, size(e.min.x) === open];
    const [M, m] = [int(e.max.y), int(e.min.y)];
    const answer = maxNone
      ? `최댓값은 없고, 최솟값은 $${m}$이다.`
      : minNone
        ? `최댓값은 $${M}$이고, 최솟값은 없다.`
        : `${both(M, m)}이다.`;
    return res(answer, [eq("x", axis(F))], readings(F, L, H), [
      eq(`f(${open})`, put(F, "x", open)),
    ]);
  },
});
/** 빠진 끝이 최댓값이나 최솟값의 자리인지 */
function gone(
  a: number,
  h: number,
  k: number,
  lo: number,
  hi: number,
  o: number,
) {
  const e = ends(peak(a, h, k), lo, hi);
  const open = o ? hi : lo;
  return e.maxAt === open || e.minAt === open;
}

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** `\dfrac{3}{2}`, `-\dfrac{1}{2}` */
const half = (m: number) => ratio(m, 2);

const integerDomain = spec({
  key: "extremes-on-integers",
  format: "객관식",
  difficulty: "응용",
  title: "정수에서만 정의된 이차함수의 최댓값과 최솟값의 합",
  ability: "reasoning",
  plan: "꼭짓점의 x좌표가 정수가 아니면 그 값을 가지지 못하므로, 축에 가장 가까운 정수에서의 값을 견준다.",
  why: "꼭짓점이 범위에 있어도 x가 정수라는 조건 때문에 꼭짓점의 값을 쓰지 못하는 것을 판단해야 한다.",
  concepts: [1, 2],
  pre: [MINIMUM, AXIS],
  prompt: `$x$가 $@\\le x\\le @$인 정수일 때, 이차함수 $f(x)=@$의 최댓값과 최솟값의 합은?`,
  args: [],
  more: {
    // 이차항의 계수가 ±1이면 꼭짓점의 함숫값이 분수가 되고, 값이 작아 더 긴 범위(축에서 끝까지의 거리가 다른 꼴)를 쓸 수 있다.
    domain:
      "f(x)=a(x-m/2)²+(꼭짓점의 함숫값)(a는 ±4, ±1, m은 -7~7의 홀수, a=±4이면 꼭짓점의 함숫값 k는 -6~6, a=±1이면 상수항 k는 -6~6), 범위의 끝 -4~4(0이 아님), 길이 2~6",
    // 축이 범위 밖인 조건은 정수라는 조건이 답에 쓰이지 않고(양 끝만 본다), 함숫값 40 이하로는 꼴이 하나뿐이어서 뺐다.
    when: "축 x=m/2가 범위 안에 있다(정수가 아니므로 끝에 있지 않다).",
    branch: "축에서 먼 끝이 왼쪽 끝 / 오른쪽 끝",
    load: "함숫값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [4, -4, 1, -1],
          [-7, -5, -3, -1, 1, 3, 5, 7],
          span(-6, 6),
          ranges(-4, 4, 6),
          UNDER,
        ).map(
          ([s, m, k, [lo, hi], u]) =>
            [s, m, k, lo, hi, u] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-on-integers",
      ),
    test: (s, m, k, lo, hi) => {
      const f = zTri(s, m, k);
      return (
        (!(lo < m / 2 && m / 2 < hi) && "축이 범위 밖") ||
        (m / 2 - lo === hi - m / 2 && "두 끝이 축에서 같은 거리") ||
        // 축에서 끝까지의 거리를 «축-끝» 꼴로 적으므로 끝이 0이면 0을 빼거나 0에서 빼는 표기가 된다.
        ((lo === 0 || hi === 0) && "끝이 0") ||
        (!within(40, at(f, lo), at(f, hi), f[1], f[2]) && "값이 큼")
      );
    },
    twin: (_s, m, _k, lo, hi) => `zi:${geo(m / 2, lo, hi)}`,
    same: (_s, m, _k, lo, hi) => [`zi:${geo(m / 2, lo, hi)}`],
    count: 4,
  },
  make(s: number, m: number, k: number, lo: number, hi: number, under: number) {
    const f = zTri(s, m, k);
    const xs = span(lo, hi);
    const vs = xs.map((x) => at(f, x));
    const [M, mm] = [Math.max(...vs), Math.min(...vs)];
    const v = M + mm;
    const up = s > 0;
    const four = Math.abs(s) === 4;
    // 꼭짓점의 함숫값(a=±1이면 분수 (4k-am²)/4)
    const top4 = four ? 4 * k : 4 * k - s * m * m;
    const topT = ratio(top4, 4);
    const square = four
      ? `${cf(s / 4)}(2x${sgn(-m)})^2${sgn(k)}`
      : `${cf(s)}\\left(x${m < 0 ? "+" : "-"}${ratio(Math.abs(m), 2)}\\right)^2${top4 < 0 ? "" : "+"}${topT}`;
    const [near, far] = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
    const [l1, r1] = [(m - 1) / 2, (m + 1) / 2];
    const farV = up ? M : mm;
    const nearV = up ? mm : M;
    const ends2 = `$${got(f, lo)}$, $${got(f, hi)}$`;
    const leftFar = m / 2 - lo > hi - m / 2;
    const steps = [
      `$f(x)=${quadT(f)}=${square}$이므로 그래프의 축은 $x=${half(m)}$이고 ${opens(s)}하다.`,
      `$x$는 정수이므로 $x=${half(m)}$에서의 값 $${topT}$는 가질 수 없다. 축에 가장 가까운 정수는 $${l1}$, $${r1}$이고 $${got(f, l1)}$, $${got(f, r1)}$이므로 ${near}은 $${nearV}$이다.`,
      `${far}은 축에서 더 먼 끝에서 가진다. 축에서 두 끝까지의 거리는 $${gapL(m, lo)}=${half(m - 2 * lo)}$, $${gapR(m, hi)}=${half(2 * hi - m)}$이므로 더 먼 끝은 $x=${leftFar ? lo : hi}$이다.`,
      `양 끝에서의 함숫값은 ${ends2}이므로 ${far}은 $${farV}$이다.`,
      `따라서 최댓값과 최솟값의 합은 $${M}+${wrap(mm)}=${v}$이다.`,
    ];
    const wrong: Wrong[] = [
      [M - mm, "두 값의 합이 아니라 차를 구했다."],
      [M, "최댓값만 구하고 최솟값을 더하지 않았다."],
      [mm, "최솟값만 구하고 최댓값을 더하지 않았다."],
      // 꼭짓점의 함숫값이 분수이면 그 오답은 정수들 사이에서 풀지 않고 지울 수 있어 넣지 않는다.
      ...(four
        ? [
            [
              k + farV,
              `$x$가 정수인 것을 생각하지 않고 꼭짓점의 함숫값 $${k}$${eul(k)} ${near}으로 썼다.`,
            ] as Wrong,
          ]
        : []),
      [
        at(f, lo) + at(f, hi),
        "꼭짓점 쪽을 살피지 않고 양 끝의 함숫값만 더했다.",
      ],
      [
        at(f, leftFar ? hi : lo) + nearV,
        `${far}을 축에서 더 가까운 끝 $x=${leftFar ? hi : lo}$에서 구했다.`,
      ],
    ];
    return {
      branch: leftFar ? "축에서 먼 끝이 왼쪽 끝" : "축에서 먼 끝이 오른쪽 끝",
      slots: [lo, hi, quadT(f)],
      answer: `$${v}$`,
      steps,
      // 정답의 부호만 바꾼 값은 «부호만 다른 짝»이 정답을 드러내 뺀다.
      wrong: split(
        v,
        wrong.filter(([x]) => x !== -v),
        under,
      ),
    };
  },
  check([lo, hi, f]) {
    const F = E(f);
    const xs = span(int(lo), int(hi));
    const vs = xs.map((x) => int(put(F, "x", x)));
    const [M, m] = [Math.max(...vs), Math.min(...vs)];
    const facts = [
      xs[0],
      xs[xs.length - 1],
      xs[vs.indexOf(M)],
      xs[vs.indexOf(m)],
    ]
      .filter((x, i, l) => l.indexOf(x) === i)
      .map((x) => eq(`f(${x})`, put(F, "x", x)));
    // 축에 가까운 끝은 값에 닿지 않고 «어느 끝이 더 먼가»에만 닿는다. 그 거리를 해설에서 찾는다.
    const twice = 2 * size(axis(F));
    const [L, H] = [int(lo), int(hi)];
    return res(M + m, [
      ...facts,
      eq(gapL(twice, L), n(twice - 2 * L, 2)),
      eq(gapR(twice, H), n(2 * H - twice, 2)),
    ]);
  },
});
/** 축이 x=m/2인 이차함수. a=±4이면 a(x-m/2)²+k, a=±1이면 ax²-amx+k */
const zTri = (a: number, m: number, k: number): Tri =>
  Math.abs(a) === 4 ? [a, -a * m, (a * m * m) / 4 + k] : [a, -a * m, k];
/** 축 x=m/2에서 왼쪽 끝까지의 거리를 적는 식(`\dfrac{3}{2}-(-1)`) */
const gapL = (m: number, lo: number) => `${half(m)}-${wrap(lo)}`;
/** 오른쪽 끝에서 축 x=m/2까지의 거리를 적는 식(`2-\left(-\dfrac{1}{2}\right)`) */
const gapR = (m: number, hi: number) =>
  `${hi}-${m < 0 ? `\\left(${half(m)}\\right)` : half(m)}`;

const innerLinear = spec({
  key: "extremes-of-composed-linear",
  format: "단답형",
  difficulty: "응용",
  title: "일차식을 대입한 함수의 제한된 범위에서의 최댓값과 최솟값",
  ability: "understanding",
  plan: "넣은 일차식을 새 문자로 놓고 그 문자의 범위를 구한 뒤, 이차함수의 최댓값과 최솟값을 구한다.",
  why: "일차식의 계수가 음수이면 범위의 양 끝이 바뀌는 것까지 따져 새 범위를 정해야 한다.",
  concepts: [1, 3],
  pre: [MINIMUM, VERTEX],
  prompt: `이차함수 $f(x)=@$에 대하여 $@\\le x\\le @$에서 함수 $y=f(@)$의 최댓값과 최솟값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "f(x)=a(x-h)²+k(a는 ±1, ±2, h는 -3~4, k는 -5~5), 넣는 식 px+q(p는 2, 3, -1, -2, q는 -4~4), x의 범위의 길이 1~3",
    when: "새 문자의 범위가 -8~10 안이고, 새 문자의 축이 그 범위의 끝에 있지 않다.",
    branch: "꼭짓점이 새 문자의 범위 안에 있음 / 없음",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-3, 4),
          span(-5, 5),
          [2, 3, -1, -2],
          span(-4, 4),
          span(-3, 3),
          span(1, 3),
        ).map(
          ([a, h, k, p, q, lo, d]) =>
            [a, h, k, p, q, lo, lo + d] as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-of-composed-linear",
      ),
    test: (a, h, k, p, q, lo, hi) => {
      const [tl, th] = tRange(p, q, lo, hi);
      return (
        ((tl < -8 || th > 10) && "범위가 큼") ||
        (p === -1 && q === lo + hi && "범위가 그대로") ||
        (!off(h, tl, th) && "축이 끝") ||
        (!within(30, ...values(peak(a, h, k), tl, th)) && "값이 큼")
      );
    },
    twin: (_a, h, _k, p, q, lo, hi) => core(h, ...tRange(p, q, lo, hi)),
    same: (_a, h, _k, p, q, lo, hi) => [
      `cl:${geo(h, ...tRange(p, q, lo, hi))}`,
    ],
    count: 4,
  },
  make(
    a: number,
    h: number,
    k: number,
    p: number,
    q: number,
    lo: number,
    hi: number,
  ) {
    const f = peak(a, h, k);
    const [tl, th] = tRange(p, q, lo, hi);
    const e = ends(f, tl, th);
    const v = e.max + e.min;
    const flip =
      p < 0
        ? ` $x$의 계수가 음수이므로 $x=${lo}$일 때 $t=${p * lo + q}$로 가장 크고, $x=${hi}$일 때 $t=${p * hi + q}$로 가장 작다.`
        : "";
    return {
      branch: e.inside
        ? "꼭짓점이 새 문자의 범위 안에 있음"
        : "꼭짓점이 새 문자의 범위 안에 없음",
      slots: [quadT(f), lo, hi, lineT(p, q)],
      answer: `$${v}$`,
      steps: [
        `$t=${lineT(p, q)}$로 놓으면 $${lo}\\le x\\le ${hi}$에서 $${tl}\\le t\\le ${th}$이다.${flip}`,
        `구하는 값은 $${tl}\\le t\\le ${th}$에서 $f(t)=${squared(f, "t")}$의 최댓값과 최솟값의 합과 같다.`,
        ...compare(f, tl, th, "f", "t"),
        `따라서 최댓값과 최솟값의 합은 $${e.max}+${wrap(e.min)}=${v}$이다.`,
      ],
    };
  },
  check([f, lo, hi, inner]) {
    const [L, H] = [int(lo), int(hi)];
    // 일차식을 그대로 넣은 x의 이차식에서 최댓값과 최솟값을 구한다.
    const G = put(E(f), "x", E(inner));
    const [M, m] = pairOf(G, L, H);
    const ts = [L, H]
      .map((x) => int(put(E(inner), "x", x)))
      .sort((s, t) => s - t);
    return res(
      rat(M.add(m)),
      readings(put(E(f), "x", E("t")), ts[0], ts[1], "f", "t"),
    );
  },
});
/** 새 문자 t=px+q의 범위 */
function tRange(
  p: number,
  q: number,
  lo: number,
  hi: number,
): [number, number] {
  const [u, v] = [p * lo + q, p * hi + q];
  return [Math.min(u, v), Math.max(u, v)];
}

const differenceOfTwo = spec({
  key: "extremes-of-difference-of-two",
  format: "서술형",
  difficulty: "응용",
  title: "두 이차함수의 차의 제한된 범위에서의 최댓값과 최솟값",
  ability: "understanding",
  plan: "두 식의 차를 새 이차함수로 정리해 완전제곱식으로 고치고, 축의 위치에 따라 함숫값을 견준다.",
  why: "차를 정리할 때 부호를 바르게 바꾸고, 새 함수의 축이 범위에 드는지 판단해야 한다.",
  concepts: [1, 2],
  pre: [MINIMUM, AXIS],
  prompt: `$@\\le x\\le @$에서 두 이차함수 $f(x)=@$, $g(x)=@$에 대하여 $f(x)-g(x)$의 최댓값과 최솟값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "f(x)-g(x)=a(x-h)²+k(a는 ±1, ±2, h는 -3~4, k는 -5~5), f(x)의 이차항의 계수 2, 3, -1, 일차항 -4~4, 상수항 -5~5, 범위의 길이 2~6",
    when: "g(x)도 이차식이다(두 이차항의 계수가 다르다). 축이 범위의 끝에 있지 않다. 두 식을 더한 함수의 답이 정답과 다르다.",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    load: "계수와 함숫값의 절댓값 30 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-3, 4),
          span(-5, 5),
          [2, 3, -1],
          span(-4, 4),
          span(-5, 5),
          ranges(-4, 3, 6),
        ).map(
          ([a, h, k, a1, b1, c1, [lo, hi]]) =>
            [a, h, k, a1, b1, c1, lo, hi] as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-of-difference-of-two",
      ),
    test: (a, h, k, a1, b1, c1, lo, hi) => {
      const d = peak(a, h, k);
      const g: Tri = [a1 - a, b1 - d[1], c1 - d[2]];
      const sum: Tri = [a1 + g[0], b1 + g[1], c1 + g[2]];
      const e = ends(d, lo, hi);
      const s = sum[0] ? ends(sum, lo, hi) : undefined;
      return (
        (g[0] === 0 && "g가 이차식이 아님") ||
        (!off(h, lo, hi) && "축이 끝") ||
        (!within(30, ...values(d, lo, hi), ...g, b1, c1) && "값이 큼") ||
        (s && s.max === e.max && s.min === e.min && "합의 답이 같음") ||
        (at(d, lo) === at(d, hi) && "두 끝 값이 같음") ||
        (b1 === 0 && "f의 일차항이 없음") ||
        // HC10212 검토: 차에 일차항이 없으면(x²-1 꼴) 차를 구한 뒤가 기본 유형과 같다. 일차항이 남는 수만 쓴다.
        (h === 0 && "차에 일차항이 없음")
      );
    },
    twin: (_a, h, _k, _a1, _b1, _c1, lo, hi) => core(h, lo, hi),
    same: (_a, h, _k, _a1, _b1, _c1, lo, hi) => [`dt:${geo(h, lo, hi)}`],
    count: 4,
  },
  make(
    a: number,
    h: number,
    k: number,
    a1: number,
    b1: number,
    c1: number,
    lo: number,
    hi: number,
  ) {
    const d = peak(a, h, k);
    const f: Tri = [a1, b1, c1];
    const g: Tri = [a1 - a, b1 - d[1], c1 - d[2]];
    const e = ends(d, lo, hi);
    const [where, row] = scored(
      d,
      lo,
      hi,
      "축에서 두 끝까지의 거리를 견주어 함숫값의 크기를 정해도 된다.",
      "h",
    );
    // HC10212 검토: 축이 범위 안인지 밖인지 밝히는 판단을 채점 기준에 넣는다(`axisInCriterion`).
    return axisInCriterion({
      branch: branchOf(e),
      slots: [lo, hi, quadT(f), quadT(g)],
      answer: both(e.max, e.min),
      steps: [
        `$f(x)-g(x)$에서 같은 차수의 항끼리 빼면 이차항의 계수는 $${a1}-${wrap(g[0])}=${d[0]}$, 일차항의 계수는 $${b1}-${wrap(g[1])}=${d[1]}$, 상수항은 $${c1}-${wrap(g[2])}=${d[2]}$이다.`,
        [
          `$h(x)=f(x)-g(x)$라 하면 $h(x)=(${quadT(f)})-(${quadT(g)})=${squared(d)}$이므로 그래프의 축은 $x=${h}$이고 ${opens(a)}하다.`,
          "두 식의 차를 바르게 정리했으나 축과 볼록한 방향을 밝히지 않았다.",
          "차를 정리한 뒤 축의 방정식 $x=-\\dfrac{b}{2a}$로 축을 구해도 된다.",
          "$g(x)$의 각 항의 부호를 바꾸지 않고 두 식을 더했다.",
        ],
        where,
        row,
        `최댓값은 $x=${e.maxAt}$에서, 최솟값은 $x=${e.minAt}$에서 가진다.`,
        `따라서 ${both(e.max, e.min)}이다.`,
      ],
    });
  },
  check([lo, hi, f, g]) {
    const D = minus(E(f), E(g));
    const [L, H] = [int(lo), int(hi)];
    const [M, m] = pairOf(D, L, H);
    return res(
      both(int(rat(M)), int(rat(m))),
      [eq("x", axis(D))],
      readings(D, L, H, "h"),
    );
  },
});

/* ── 심화하 ───────────────────────────────────────────────────────────── */

/** |f(x)|의 최댓값과 최솟값. f의 값의 범위가 0을 품으면 최솟값은 0이다. */
function absolute(M0: number, m0: number): [max: number, min: number] {
  if (m0 < 0 && M0 > 0) return [Math.max(M0, -m0), 0];
  return m0 >= 0 ? [M0, m0] : [-m0, -M0];
}
const outerAbsolute = spec({
  key: "absolute-of-quadratic-on-range",
  format: "객관식",
  difficulty: "심화하",
  title: "이차함수에 절댓값을 씌운 함수의 제한된 범위에서의 최댓값과 최솟값",
  ability: "reasoning",
  plan: "먼저 이차함수의 값의 범위를 구하고, 그 범위가 0을 품는지에 따라 절댓값의 최댓값과 최솟값을 정한다.",
  why: "축의 위치와 함숫값의 부호가 바뀌는지를 차례로 판단해야 한다.",
  concepts: [1, 2],
  pre: [MINIMUM, ABSOLUTE],
  prompt: `$@\\le x\\le @$에서 함수 $y=|@|$의 최댓값과 최솟값의 합은?`,
  args: [],
  more: {
    domain: "a는 ±1, ±2, 축 -3~4, k는 -8~8, 범위의 길이 2~6",
    when: "축이 범위의 끝에 있지 않다.",
    branch: "범위에서 함숫값의 부호가 바뀜 / 바뀌지 않음",
    load: "함숫값의 절댓값 20 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-3, 4),
          span(-8, 8),
          ranges(-4, 3, 6),
          UNDER,
        ).map(
          ([a, h, k, [lo, hi], u]) =>
            [a, h, k, lo, hi, u] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "absolute-of-quadratic-on-range",
      ),
    test: (a, h, k, lo, hi) => {
      const f = peak(a, h, k);
      const e = ends(f, lo, hi);
      return (
        (!off(h, lo, hi) && "축이 끝") ||
        (!within(20, ...values(f, lo, hi)) && "값이 큼") ||
        ((e.max === 0 || e.min === 0) && "값의 끝이 0") ||
        (k === 0 && "꼭짓점이 x축 위")
      );
    },
    // |f|는 함숫값의 배수(|a|)와 평행이동만 지운다. 더하는 상수는 지울 수 없어 k/a를 남긴다.
    twin: (a, h, k, lo, hi) => absKey(a, h, k, lo, hi),
    same: (a, h, k, lo, hi) => [absKey(a, h, k, lo, hi)],
    count: 4,
  },
  make(a: number, h: number, k: number, lo: number, hi: number, under: number) {
    const f = peak(a, h, k);
    const e = ends(f, lo, hi);
    const [M, m] = absolute(e.max, e.min);
    const v = M + m;
    const cross = e.min < 0 && e.max > 0;
    const tail = cross
      ? `이 범위에 $0$이 속하므로 $|f(x)|$의 최솟값은 $0$이고, 최댓값은 $|${e.max}|$와 $|${e.min}|$ 가운데 큰 값인 $${M}$이다.`
      : e.min > 0
        ? `이 범위의 값이 모두 양수이므로 $|f(x)|=f(x)$이고, 최댓값은 $${M}$, 최솟값은 $${m}$이다.`
        : `이 범위의 값이 모두 음수이므로 $|f(x)|=-f(x)$이고, 최댓값은 $|${e.min}|=${M}$, 최솟값은 $|${e.max}|=${m}$이다.`;
    const wrong: Wrong[] = [
      [
        e.max + e.min,
        "절댓값을 생각하지 않고 $f(x)$의 최댓값과 최솟값을 더했다.",
      ],
      [
        Math.abs(e.max) + Math.abs(e.min),
        "$f(x)$의 최댓값과 최솟값에 각각 절댓값을 씌워 더했다.",
      ],
      [
        Math.abs(at(f, lo)) + Math.abs(at(f, hi)),
        "꼭짓점을 살피지 않고 양 끝의 함숫값의 절댓값만 더했다.",
      ],
      // 최솟값이 0이면 «차»와 «최댓값만»의 값이 정답과 같아 잘못이 되지 않는다.
      ...(cross
        ? []
        : ([
            [M - m, "두 값의 합이 아니라 차를 구했다."],
            [M, "최댓값만 구하고 최솟값을 더하지 않았다."],
            [m, "최솟값만 구하고 최댓값을 더하지 않았다."],
          ] as Wrong[])),
    ];
    if (cross)
      wrong.push([
        M + e.min,
        "$|f(x)|$의 최댓값은 바르게 구했으나 최솟값에 $f(x)$의 최솟값을 그대로 썼다.",
      ]);
    if (cross && -e.min > e.max)
      wrong.push([
        e.max,
        "함숫값이 음수인 쪽의 절댓값을 생각하지 않고 $f(x)$의 최댓값을 $|f(x)|$의 최댓값으로 썼다.",
      ]);
    if (cross && e.inside && Math.abs(k) === M)
      wrong.push([
        Math.max(Math.abs(at(f, lo)), Math.abs(at(f, hi))),
        "꼭짓점을 살피지 않고 양 끝의 함숫값의 절댓값 가운데 큰 것을 최댓값으로 썼다.",
      ]);
    if (cross && e.inside)
      wrong.push([
        M + Math.abs(k),
        "함숫값이 $0$이 되는 $x$를 생각하지 않고 꼭짓점의 함숫값의 절댓값을 최솟값으로 썼다.",
      ]);
    return {
      branch: cross
        ? "범위에서 함숫값의 부호가 바뀜"
        : "범위에서 함숫값의 부호가 바뀌지 않음",
      slots: [lo, hi, quadT(f)],
      answer: `$${v}$`,
      steps: [
        `절댓값 안의 식을 $f(x)$로 놓으면 $f(x)=${squared(f)}$이다.`,
        ...compare(f, lo, hi),
        `따라서 $${lo}\\le x\\le ${hi}$에서 $f(x)$의 값의 범위는 $${e.min}\\le f(x)\\le ${e.max}$이다. ${tail}`,
        m
          ? `따라서 최댓값과 최솟값의 합은 $${M}+${m}=${v}$이다.`
          : `따라서 최솟값이 $0$이므로 최댓값과 최솟값의 합은 최댓값과 같은 $${v}$이다.`,
      ],
      // HC10212 검토: 절댓값의 합은 음수일 수 없어 음수 보기는 풀지 않고 지울 수 있다.
      wrong: split(
        v,
        wrong.filter(([x]) => x >= 0),
        under,
      ),
    };
  },
  check([lo, hi, f]) {
    const F = E(f);
    const [L, H] = [int(lo), int(hi)];
    const [M0, m0] = pairOf(F, L, H).map((q) => int(rat(q)));
    // 값의 범위 [m0, M0]에서 절댓값이 가장 큰 끝과, 0을 품으면 0
    const top0 = Math.max(Math.abs(M0), Math.abs(m0));
    const low0 = m0 <= 0 && M0 >= 0 ? 0 : Math.min(Math.abs(M0), Math.abs(m0));
    return res(top0 + low0, readings(F, L, H));
  },
});
/**
 * 범위의 꼴과, 함숫값의 부호가 바뀌는지 · 바뀌면 |f|의 최댓값이 어느 쪽에서 나오는지. 더하는 상수 k는 이 판단만
 * 바꾸므로 판단이 같으면 k가 달라도 같은 문항으로 본다(«더하는 상수만 다른 문항»).
 */
function absKey(a: number, h: number, k: number, lo: number, hi: number) {
  const e = ends(peak(a, h, k), lo, hi);
  const cross = e.min < 0 && e.max > 0;
  const side = !cross ? "s" : e.max > -e.min ? "M" : "m";
  // a<0이면 -f를 보면 된다(|f|=|-f|). 그때 최댓값 · 최솟값의 쪽이 맞바뀐다.
  const turn = a < 0 && cross ? (side === "M" ? "m" : "M") : side;
  return `ao:${geo(h, lo, hi)}|${turn}`;
}

/** 상수 k를 둔 이차함수에서 최댓값이 최솟값의 t배가 되는 k */
/**
 * 최댓값 A+k와 최솟값 B+k의 절댓값의 비가 t일 때의 k. 두 값의 부호가 같으면 A+k=t(B+k), 다르면 A+k=-t(B+k)이다.
 * 두 경우 모두 최솟값이 0이 아니어서(차 A-B가 양수) 두 k가 모두 맞는다.
 */
function ratioK(a: number, h: number, lo: number, hi: number, t: number) {
  const g: Tri = [a, -2 * a * h || 0, 0];
  const e = ends(g, lo, hi);
  const [A, B] = [e.max, e.min];
  return { g, e, A, B, k1: (A - t * B) / (t - 1), k2: -(A + t * B) / (t + 1) };
}
/** `k-3`, 0이면 `k` */
const kPlus = (v: number) => `k${sgn(v)}`;
const extremeRatio = spec({
  key: "constant-from-ratio-of-extremes",
  format: "단답형",
  difficulty: "심화하",
  title: "최댓값과 최솟값의 절댓값의 비로 정하는 상수항",
  ability: "reasoning",
  plan: "축의 위치로 최댓값과 최솟값을 가지는 x를 정해 두 값을 k의 식으로 나타내고, 두 값의 부호가 같은 경우와 다른 경우로 나누어 방정식을 세운다.",
  // HC10212 검토: 최댓값이 최솟값의 몇 배인지만 주면 일차방정식 하나로 끝나 표시한 난도(심화하)보다 쉬웠다. 절댓값의
  // 비로 주어 두 값의 부호를 나누는 판단을 더했다.
  why: "축이 범위에 드는지로 두 값의 자리를 정하는 판단과, 절댓값의 관계를 두 값의 부호에 따라 두 식으로 옮기는 판단이 함께 필요하다.",
  concepts: [1, 2],
  pre: [MINIMUM, AXIS],
  prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=@+k$의 최댓값의 절댓값이 최솟값의 절댓값의 $@$배일 때, 모든 상수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "f(x)=a(x-h)²-ah²+k(a는 ±1, ±2, h는 -3~4), 범위의 길이 2~6, 배수 t는 2, 3, 4, 5",
    when: "축이 범위의 끝에 있지 않고 두 경우의 k가 서로 다른 정수이다.",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    load: "k와 두 값의 절댓값 40 이하",
    each: () =>
      pick(
        grid([1, -1, 2, -2], span(-3, 4), ranges(-4, 3, 6), [2, 3, 4, 5]).map(
          ([a, h, [lo, hi], t]) =>
            [a, h, lo, hi, t] as [number, number, number, number, number],
        ),
        "constant-from-ratio-of-extremes",
      ),
    test: (a, h, lo, hi, t) => {
      if (!off(h, lo, hi)) return "축이 끝";
      const { A, B, k1, k2 } = ratioK(a, h, lo, hi, t);
      // 축이 범위 안이고 한 끝이 축에서 1만큼 떨어져 있으면, 그 끝을 축으로 옮긴 발문도 같은 답과 같은 함숫값을 낸다(변조 시험).
      if (lo < h && h < hi && Math.min(h - lo, hi - h) === 1)
        return "가까운 끝이 축 옆";
      return (
        (!(Number.isInteger(k1) && Number.isInteger(k2)) &&
          "k가 정수가 아님") ||
        (k1 === k2 && "두 경우의 k가 같음") ||
        (!within(40, k1, k2, A + k1, B + k1, A + k2, B + k2, a * h * h) &&
          "값이 큼")
      );
    },
    twin: (_a, h, lo, hi) => core(h, lo, hi),
    same: (_a, h, lo, hi) => [`rt:${geo(h, lo, hi)}`],
    count: 4,
  },
  make(a: number, h: number, lo: number, hi: number, t: number) {
    const { g, e, A, B, k1, k2 } = ratioK(a, h, lo, hi, t);
    const up = a > 0;
    /** t(B+k) */
    const times = B ? `${t}(${kPlus(B)})` : `${t}k`;
    const [near, far] = up ? ["최솟값", "최댓값"] : ["최댓값", "최솟값"];
    const vh = -a * h * h;
    const form = h ? `${cf(a)}(x${sgn(-h)})^2+${kPlus(vh)}` : `${cf(a)}x^2+k`;
    const tip = (x: number) => `$f(${x})=${kPlus(at(g, x))}$`;
    const place = e.inside
      ? [
          `축 $x=${h}$가 범위에 속하고 그래프가 ${opens(a)}하므로 ${near}은 $f(${h})=${kPlus(vh)}$이다.`,
          `양 끝에서의 함숫값은 ${tip(lo)}, ${tip(hi)}이므로 ${far}은 $${kPlus(up ? A : B)}$이다.`,
        ]
      : [
          `축 $x=${h}$가 범위보다 ${h < lo ? "왼쪽" : "오른쪽"}에 있으므로 이 범위에서 $x$의 값이 커지면 $f(x)$의 값은 ${up === h < lo ? "커진다" : "작아진다"}.`,
          `양 끝에서의 함숫값은 ${tip(lo)}, ${tip(hi)}이므로 최댓값은 $${kPlus(A)}$, 최솟값은 $${kPlus(B)}$이다.`,
        ];
    return {
      branch: branchOf(e),
      slots: [lo, hi, quadT(g), t],
      answer: `$${k1 + k2}$`,
      // HC10212 검토: 해설 끝의 M, m은 정한 적이 없는 문자였다. 문자 없이 쓴다.
      steps: [
        `$f(x)=${form}$이므로 그래프의 축은 $x=${h}$이다.`,
        ...place,
        `(i) 최댓값과 최솟값의 부호가 같으면 $${kPlus(A)}=${times}$이고, 이것을 풀면 $k=${k1}$이다. 이때 최댓값은 $${A + k1}$, 최솟값은 $${B + k1}$이다.`,
        `(ii) 최댓값과 최솟값의 부호가 다르면 최댓값은 양수, 최솟값은 음수이므로 $${kPlus(A)}=-${times}$이고, 이것을 풀면 $k=${k2}$이다. 이때 최댓값은 $${A + k2}$, 최솟값은 $${B + k2}$이다.`,
        `따라서 모든 $k$의 값의 합은 $${k1}+${wrap(k2)}=${k1 + k2}$이다.`,
      ],
    };
  },
  check([lo, hi, g, t]) {
    const [L, H, T] = [int(lo), int(hi), int(t)];
    const [A, B] = pairOf(E(g), L, H).map((v) => int(rat(v)));
    // |A+k|=T|B+k|를 k의 범위로 나누지 않고, 정수 k를 훑어 직접 찾는다.
    const ks: number[] = [];
    for (let k = -200; k <= 200; k++)
      if (Math.abs(A + k) === T * Math.abs(B + k)) ks.push(k);
    need(ks.length === 2, "k가 둘이 아닙니다.");
    // 양 끝의 함숫값을 k의 식으로 적은 것까지 해설에서 찾는다(축이 범위 안이면 가까운 끝은 «어느 끝이 큰가»에만 닿는다).
    const tip = (x: number) => eq(`f(${x})`, plus(put(E(g), "x", x), E("k")));
    return res(ks[0] + ks[1], [eq("k", ks[0]), eq("k", ks[1]), tip(L), tip(H)]);
  },
});

/** 이차항의 계수 a의 식으로 쓴 f(x0). `3a+b`, `-a+b`, `b` */
const inA = (u: number) => (u ? `${P.coef([u, 0], "a").tex}+b` : "b");
const bothSigns = spec({
  key: "both-signs-from-two-extremes",
  format: "서술형",
  difficulty: "심화하",
  title: "이차항의 계수의 부호를 모를 때 최댓값과 최솟값으로 정하는 계수",
  ability: "reasoning",
  plan: "이차항의 계수가 양수일 때와 음수일 때로 나누어 최댓값과 최솟값을 가지는 x를 정하고, 각 경우에 연립방정식을 푼다.",
  why: "부호에 따라 최댓값과 최솟값의 자리가 바뀌므로 두 경우를 모두 세우고, 각 해가 그 경우의 조건에 맞는지 확인해야 한다.",
  concepts: [1, 2],
  pre: [MINIMUM, SYSTEM],
  prompt: `$@\\le x\\le @$에서 이차함수 $f(x)=ax^2@ax+b$의 최댓값이 $@$, 최솟값이 $@$이다. 두 상수 $a$, $b$의 값을 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "양수인 경우의 a는 1~3, 축 ±1~3, 꼭짓점의 함숫값 -6~6, 범위의 길이 2~6",
    when: "축이 범위 안(끝이 아님)에 있고 두 끝의 함숫값이 다르다(최댓값과 최솟값을 가지는 x가 하나씩이다). 축이 범위 밖인 조건은 공개한 symmetric-function-both-signs와 판단이 같아 뺐다.",
    branch: "축에서 먼 끝이 왼쪽 끝 / 오른쪽 끝",
    load: "최댓값, 최솟값, b의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [1, 2, 3],
          [-3, -2, -1, 1, 2, 3],
          span(-6, 6),
          ranges(-4, 3, 6),
        ).map(
          ([a, h, k, [lo, hi]]) =>
            [a, h, k, lo, hi] as [number, number, number, number, number],
        ),
        "both-signs-from-two-extremes",
      ),
    test: (a, h, k, lo, hi) => {
      const f = peak(a, h, k);
      const e = ends(f, lo, hi);
      // 축이 범위 밖인 조건은 공개한 symmetric-function-both-signs(양 끝 두 값으로 부호를 나눔)와 판단이 같아 뺐다.
      return (
        (!off(h, lo, hi) && "축이 끝") ||
        (!e.inside && "축이 범위 밖") ||
        // 축에서 두 끝까지의 거리를 «축-끝» 꼴로 적으므로 끝이 0이면 0을 빼는 표기가 된다.
        ((lo === 0 || hi === 0) && "끝이 0") ||
        (at(f, lo) === at(f, hi) && "두 끝 값이 같음") ||
        (!within(40, e.max, e.min, f[2], e.max + e.min - f[2]) && "값이 큼")
      );
    },
    twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
    // HC10212 검토: 답은 축에서 먼 끝까지의 거리와 최댓값 · 최솟값의 차(a×거리²)로 정해지고 가까운 끝은 답에 쓰이지
    // 않는다. 먼 끝까지의 거리가 같으면 평행이동 · 좌우 대칭 · 배수만 다른 같은 문항이다.
    same: (_a, h, _k, lo, hi) => [`bs:${Math.max(h - lo, hi - h)}`],
    count: 4,
  },
  make(a: number, h: number, k: number, lo: number, hi: number) {
    const f = peak(a, h, k);
    const e = ends(f, lo, hi);
    const farLeft = h - lo > hi - h;
    const [M, m] = [e.max, e.min];
    const b1 = f[2];
    const b2 = M + m - b1;
    const u = (x: number) => x * x - 2 * h * x;
    const left = h < lo;
    const answer = `$a=${a}$, $b=${b1}$ 또는 $a=${-a}$, $b=${b2}$`;
    /** 부호가 s인 경우의 문단. 최댓값과 최솟값을 가지는 x와, 구한 a, b */
    const row = (
      s: number,
      xM: number,
      xm: number,
      av: number,
      bv: number,
    ): Marked => {
      const where = e.inside
        ? `그래프가 ${opens(s)}하고 축이 범위에 속하므로 ${s > 0 ? `$x=${h}$에서 최솟값, 축에서 더 먼 끝 $x=${xM}$에서 최댓값` : `$x=${h}$에서 최댓값, 축에서 더 먼 끝 $x=${xm}$에서 최솟값`}을 가진다`
        : `그래프가 ${opens(s)}하고 축이 범위보다 ${left ? "왼쪽" : "오른쪽"}에 있으므로 $x$의 값이 커지면 $f(x)$의 값은 ${s > 0 === left ? "커진다" : "작아진다"}. 따라서 $x=${xM}$에서 최댓값, $x=${xm}$에서 최솟값을 가진다`;
      return [
        `(${s > 0 ? "i" : "ii"}) $a${s > 0 ? ">" : "<"}0$이면 ${where}. $f(${xM})=${inA(u(xM))}=${M}$, $f(${xm})=${inA(u(xm))}=${m}$을 연립하면 $a=${av}$, $b=${bv}$이고, 이 값은 $a${s > 0 ? ">" : "<"}0$을 만족한다.`,
        `$a${s > 0 ? ">" : "<"}0$인 경우의 두 식을 바르게 세웠으나 연립하여 $a$, $b$를 구하지 않았다.`,
        "두 식을 빼어 $b$를 없애고 $a$를 먼저 구한 뒤 $b$를 구해도 된다.",
        // HC10212 검토: 두 경우 모두 최댓값과 최솟값의 자리를 바꾸면 두 답이 서로 뒤바뀌어 최종 답은 맞는다. 그때
        // 구한 a의 부호가 그 경우의 조건과 어긋나므로, 확인하지 않은 것을 오류로 적는다.
        e.inside
          ? `$a${s > 0 ? ">" : "<"}0$인데 꼭짓점의 함숫값을 ${s > 0 ? "최댓값" : "최솟값"}으로 놓았거나, 구한 $a$의 부호가 그 경우의 조건과 어긋나는데 확인하지 않았다.`
          : `$a${s > 0 ? ">" : "<"}0$인데 $x=${xm}$에서 최댓값을 가진다고 놓았다.`,
      ];
    };
    return {
      branch: farLeft ? "축에서 먼 끝이 왼쪽 끝" : "축에서 먼 끝이 오른쪽 끝",
      slots: [lo, hi, sgn(-2 * h), M, m],
      answer,
      steps: [
        [
          // 가까운 끝은 답의 값에 닿지 않고 «어느 끝이 더 먼가»의 판단에만 닿는다. 그 판단을 해설에 적고 검산도 그 거리를 본다.
          `$f(x)=a(x^2${sgn(-2 * h)}x)+b=a(x${sgn(-h)})^2+b-${h * h === 1 ? "" : h * h}a$이므로 그래프의 축은 $x=${h}$이다. 축에서 두 끝까지의 거리는 $${h}-${wrap(lo)}=${h - lo}$, $${hi}-${wrap(h)}=${hi - h}$이므로 축에서 더 먼 끝은 $x=${farLeft ? lo : hi}$이다. $a$의 부호에 따라 그래프가 볼록한 방향이 달라지므로 $a>0$, $a<0$으로 나누어 살핀다.`,
          "축과 더 먼 끝을 구했으나 $a$의 부호에 따라 경우를 나누어야 함을 밝히지 않았다.",
          `$f(x)$를 $a$로 묶은 식 $a(x^2${sgn(-2 * h)}x)+b$에서 축을 구해도 된다.`,
          "$a$가 양수인 경우만 생각하여 한 경우만 풀었다.",
        ],
        row(1, e.maxAt, e.minAt, a, b1),
        row(-1, e.minAt, e.maxAt, -a, b2),
        "(i), (ii)에서 구한 $a$가 각 경우의 부호 조건을 만족하므로 두 쌍이 모두 조건에 맞는다.",
        `따라서 ${answer}이다.`,
      ],
    };
  },
  check([lo, hi, c, M, m]) {
    const [L, H, mx, mn] = [int(lo), int(hi), int(M), int(m)];
    const U = E(`x^2${c}x`);
    const found: [number, number][] = [];
    for (const s of [1, -1]) {
      // 이차항의 계수가 s의 부호일 때 단위식 s·U의 최댓값과 최솟값의 자리에서 f가 최댓값과 최솟값을 가진다.
      const e = extremes(s > 0 ? U : minus(E("0"), U), L, H);
      const [uM, um] = [int(put(U, "x", e.max.x)), int(put(U, "x", e.min.x))];
      const a = (mx - mn) / (uM - um);
      if (Math.sign(a) === s && Number.isInteger(a))
        found.push([a, mx - a * uM]);
    }
    need(found.length === 2, "두 경우가 모두 맞지 않습니다.");
    const [[a1, b1], [a2, b2]] = found;
    const h = size(axis(U));
    return res(
      `$a=${a1}$, $b=${b1}$ 또는 $a=${a2}$, $b=${b2}$`,
      [
        eq("x", axis(U)),
        eq(`${h}-${wrap(L)}`, h - L),
        eq(`${H}-${wrap(h)}`, H - h),
      ],
      [eq("a", a1), eq("b", b1)],
      [eq("a", a2), eq("b", b2)],
    );
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

const farSide = spec({
  key: "least-of-the-far-extreme",
  format: "객관식",
  difficulty: "심화중",
  title: "축이 움직일 때 축에서 먼 끝에서의 값의 최솟값",
  ability: "reasoning",
  plan: "축이 범위의 가운데보다 왼쪽인지 오른쪽인지로 g(t)를 가지는 끝을 정해 두 일차식으로 나타내고, 두 식이 만나는 t에서의 값을 구한다.",
  why: "꼭짓점이 아니라 축에서 먼 끝이 값의 자리라는 판단과, g(t)가 꺾이는 자리에서 최솟값이 나온다는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [AXIS, MINIMUM],
  prompt: [
    `실수 $t$에 대하여 $@\\le x\\le @$에서 이차함수 $f(x)=x^2-2tx@$의 최댓값을 $g(t)$라 할 때, $g(t)$의 최솟값은?`,
    `실수 $t$에 대하여 $@\\le x\\le @$에서 이차함수 $f(x)=-x^2+2tx@$의 최솟값을 $g(t)$라 할 때, $g(t)$의 최댓값은?`,
  ],
  args: [],
  more: {
    domain: "s는 ±1, 범위 [lo, hi]는 lo가 -5~-1, hi가 1~5, 상수항 c는 ±1~9",
    when: "범위가 0을 품는다(그래야 g(t)의 두 일차식의 기울기의 부호가 달라 값이 있다).",
    branch: "아래로 볼록한 함수의 최댓값 / 위로 볼록한 함수의 최솟값",
    load: "답과 오답의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [1, -1],
          span(-5, -1),
          span(1, 5),
          [...span(-9, -1), ...span(1, 9)],
          UNDER,
        ).map(
          ([s, lo, hi, c, u]) =>
            [s, lo, hi, c, u] as [number, number, number, number, number],
        ),
        "least-of-the-far-extreme",
      ),
    test: (s, lo, hi, c) =>
      !within(
        40,
        ...farWrongs(s, lo, hi, c).map(([v]) => v as number),
        c - s * lo * hi,
      ) && "값이 큼",
    // x를 -x로(t를 -t로) 바꾸면 범위가 [-hi, -lo]가 된다. 상수항과 볼록한 방향은 답의 판단을 바꾸지 않는다.
    twin: (_s, lo, hi) => `fm:${[`${lo},${hi}`, `${-hi},${-lo}`].sort()[0]}`,
    same: (_s, lo, hi) => [`fm:${[`${lo},${hi}`, `${-hi},${-lo}`].sort()[0]}`],
    count: 4,
  },
  make(s: number, lo: number, hi: number, c: number, under: number) {
    const v = c - s * lo * hi;
    const mid = (lo + hi) / 2;
    const midT = Number.isInteger(mid) ? `${mid}` : half(lo + hi);
    const [ext, best] = s > 0 ? ["최댓값", "최솟값"] : ["최솟값", "최댓값"];
    const tExpr = (x0: number) =>
      P.coef([-2 * s * x0, s * x0 * x0 + c], "t").tex;
    return {
      branch:
        s > 0 ? "아래로 볼록한 함수의 최댓값" : "위로 볼록한 함수의 최솟값",
      form: s > 0 ? 0 : 1,
      slots: [lo, hi, sgn(c)],
      answer: `$${v}$`,
      steps: [
        `$f(x)=${s > 0 ? "(x-t)^2-t^2" : "-(x-t)^2+t^2"}${sgn(c)}$이므로 그래프는 ${opens(s)}하고 축은 $x=t$이다.`,
        `그래프가 ${opens(s)}하므로 범위에서의 ${ext}은 꼭짓점이 아니라 축에서 더 먼 끝에서 가진다. 범위의 가운데는 $x=${midT}$이다.`,
        `$t\\le ${midT}$이면 축에서 더 먼 끝은 $x=${hi}$이므로 $g(t)=f(${hi})=${tExpr(hi)}$이고, $t\\ge ${midT}$이면 $g(t)=f(${lo})=${tExpr(lo)}$이다.`,
        `두 일차식에서 $t$의 계수는 $${-2 * s * hi}$, $${-2 * s * lo}$로 부호가 다르므로 $g(t)$는 $t\\le ${midT}$에서 ${s > 0 ? "작아지고" : "커지고"} $t\\ge ${midT}$에서 ${s > 0 ? "커진다" : "작아진다"}. 따라서 $t=${midT}$에서 ${best}을 가진다.`,
        `구하는 값은 $g(${midT})=${v}$이다.`,
      ],
      wrong: split(
        v,
        farWrongs(s, lo, hi, c).filter(([x]) => x !== -v),
        under,
      ),
    };
  },
  check([lo, hi, c], form) {
    const s = form ? -1 : 1;
    const [L, H] = [int(lo), int(hi)];
    need(L < 0 && H > 0, "범위가 0을 품지 않습니다.");
    const F = E(`${s}x^2${s > 0 ? "-" : "+"}2tx${c}`);
    // 두 끝의 함숫값이 같아지는 t에서 g(t)가 꺾인다. 그 t에서 범위의 값을 다시 구한다.
    const tq = solve([minus(put(F, "x", L), put(F, "x", H))], ["t"])[0];
    const e = extremes(put(F, "t", rat(tq)), L, H);
    return res(s > 0 ? e.max.y : e.min.y, []);
  },
});
/** 실제 잘못으로 센 오답 */
function farWrongs(s: number, lo: number, hi: number, c: number): Wrong[] {
  const mid = (lo + hi) / 2;
  const ext = s > 0 ? "최댓값" : "최솟값";
  const list: Wrong[] = [
    [
      s * (hi * hi - 2 * lo * hi) + c,
      `축이 범위의 왼쪽 끝 $x=${lo}$에 있을 때의 ${ext}을 답으로 보았다.`,
    ],
    [
      s * (lo * lo - 2 * lo * hi) + c,
      `축이 범위의 오른쪽 끝 $x=${hi}$에 있을 때의 ${ext}을 답으로 보았다.`,
    ],
    [
      2 * (c - s * lo * hi),
      "두 끝의 함숫값이 같아지는 $t$에서 두 함숫값을 더했다.",
    ],
    [
      c + s * Math.max(lo * lo, hi * hi),
      `$g(t)$가 가장 ${s > 0 ? "작아지는" : "커지는"} $t$를 찾지 않고 $t=0$일 때의 ${ext}을 답했다.`,
    ],
  ];
  if (Number.isInteger(mid)) {
    list.push([
      c - s * mid * mid,
      `${ext} 대신 꼭짓점의 함숫값 $${s > 0 ? "-" : ""}t^2${sgn(c)}$를 $g(t)$로 보고 $t=${mid}$를 넣었다.`,
    ]);
    list.push([mid, `$g(t)$의 값 대신 그 값을 가지는 $t$의 값을 답했다.`]);
  }
  return list;
}

const absLinear = spec({
  key: "extremes-with-absolute-linear-term",
  format: "단답형",
  difficulty: "심화중",
  title: "일차식의 절댓값이 든 함수의 제한된 범위에서의 최댓값과 최솟값",
  ability: "reasoning",
  plan: "절댓값 안의 일차식의 부호로 범위를 둘로 나누어 각 구간의 이차함수로 고치고, 각 구간에서 꼭짓점이 그 구간에 드는지 따져 함숫값을 견준다.",
  why: "구간을 나누는 판단과, 구간마다 축이 그 구간에 속하는지 판단하는 것이 함께 필요하다.",
  concepts: [1, 2],
  pre: [ABSOLUTE, MINIMUM],
  prompt: `$@\\le x\\le @$에서 함수 $y=x^2@|x@|@$의 최댓값과 최솟값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "y=x²+p|x-c|+d(p는 ±2, ±4, ±6, c는 -2~3에서 0이 아닌 수, d는 ±1~6), 범위는 c를 품고 길이 3~7",
    when: "꺾인 점 x=c가 범위 안에 있다(c가 0이면 공개한 absolute-value-on-range와 같은 대칭인 꼴이 된다).",
    branch: "꺾인 점에서 최솟값을 가짐 / 꺾인 점이 아닌 곳에서 최솟값을 가짐",
    load: "함숫값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [2, -2, 4, -4, 6, -6],
          [-2, -1, 1, 2, 3],
          [...span(-6, -1), ...span(1, 6)],
          span(-5, 3),
          span(3, 7),
        ).map(
          ([p, c, d, lo, L]) =>
            [p, c, d, lo, lo + L] as [number, number, number, number, number],
        ),
        "extremes-with-absolute-linear-term",
      ),
    test: (p, c, d, lo, hi) => {
      if (!(lo < c && c < hi) || hi > 6) return "꺾인 점이 범위 밖";
      const { spots } = kink(p, c, d, lo, hi);
      return !within(40, ...spots.map(([, y]) => y)) && "값이 큼";
    },
    twin: (p, c, _d, lo, hi) => kinkKey(p, c, lo, hi),
    same: (p, c, _d, lo, hi) => [kinkKey(p, c, lo, hi)],
    count: 4,
  },
  make(p: number, c: number, d: number, lo: number, hi: number) {
    const { R, L, spots, M, m, minAt } = kink(p, c, d, lo, hi);
    const v = M + m;
    const [hR, hL] = [-p / 2, p / 2];
    const piece = (h: number, a: number, b: number, name: string, f: Tri) =>
      a < h && h < b
        ? `${name}에서 축 $x=${h}$가 $${a}\\le x\\le ${b}$의 안에 있으므로 $x=${h}$에서의 값 $${at(f, h)}$를 견준다.`
        : h === a || h === b
          ? `${name}에서 축 $x=${h}$가 $${a}\\le x\\le ${b}$의 끝이므로 이 구간에서는 양 끝의 값만 견준다.`
          : `${name}에서 축 $x=${h}$가 $${a}\\le x\\le ${b}$에 속하지 않으므로 이 구간에서는 양 끝의 값만 견준다.`;
    const list = spots.map(([x, y]) => `$x=${x}$일 때 $${y}$`).join(", ");
    return {
      branch:
        minAt === c
          ? "꺾인 점에서 최솟값을 가짐"
          : "꺾인 점이 아닌 곳에서 최솟값을 가짐",
      slots: [lo, hi, sgn(p), sgn(-c), sgn(d)],
      answer: `$${v}$`,
      steps: [
        `$x\\ge ${c}$일 때 $|x${sgn(-c)}|=x${sgn(-c)}$이므로 $y=${squared(R)}$이다.`,
        `$x<${c}$일 때 $|x${sgn(-c)}|=-x${sgn(c)}$이므로 $y=${squared(L)}$이다.`,
        piece(hR, c, hi, "오른쪽 구간", R),
        piece(hL, lo, c, "왼쪽 구간", L),
        `견줄 함숫값은 ${list}이므로 최댓값은 $${M}$, 최솟값은 $${m}$이다.`,
        `따라서 최댓값과 최솟값의 합은 $${M}+${wrap(m)}=${v}$이다.`,
      ],
    };
  },
  check([lo, hi, p, c, d]) {
    // 꺾인 점과 두 구간의 축이 모두 정수이므로, 범위의 정수를 모두 넣어 본다.
    const [P0, C0, D0] = [int(p), -int(c), int(d)];
    const ys = span(int(lo), int(hi)).map(
      (x) => x * x + P0 * Math.abs(x - C0) + D0,
    );
    return res(Math.max(...ys) + Math.min(...ys), []);
  },
});
/** 두 구간의 식과 견줄 점 */
function kink(p: number, c: number, d: number, lo: number, hi: number) {
  const R: Tri = [1, p, d - p * c];
  const L: Tri = [1, -p, d + p * c];
  const y = (x: number) => x * x + p * Math.abs(x - c) + d;
  const xs = [lo, c, hi];
  if (c < -p / 2 && -p / 2 < hi) xs.push(-p / 2);
  if (lo < p / 2 && p / 2 < c) xs.push(p / 2);
  const spots = [...new Set(xs)]
    .sort((s, t) => s - t)
    .map((x) => [x, y(x)] as const);
  const ys = spots.map(([, v]) => v);
  const [M, m] = [Math.max(...ys), Math.min(...ys)];
  return { R, L, spots, M, m, minAt: spots[ys.indexOf(m)][0] };
}
function kinkKey(p: number, c: number, lo: number, hi: number) {
  // 꺾인 점을 원점으로 옮긴 범위와 c, p. x를 -x로 바꾸면 범위가 뒤집히고 c의 부호가 바뀐다.
  return `al:${p}|${[`${lo - c},${hi - c},${c}`, `${c - hi},${c - lo},${-c}`].sort()[0]}`;
}

const rightEndGap = spec({
  key: "right-end-from-gap-of-extremes",
  format: "서술형",
  difficulty: "심화중",
  title: "최댓값과 최솟값의 차가 주어질 때 범위의 오른쪽 끝",
  ability: "reasoning",
  plan: "오른쪽 끝 a가 축의 왼쪽, 축과 축에 대칭인 점 사이, 그 바깥에 있을 때로 나누어 최댓값과 최솟값의 차를 a의 식으로 나타내고 각 경우의 조건에 맞는 값만 남긴다.",
  why: "세 경우의 최댓값과 최솟값의 자리를 정하고, 각 경우에서 구한 값이 그 경우의 조건에 맞는지 확인해야 한다.",
  concepts: [2],
  pre: [AXIS, MINIMUM],
  prompt: `$@\\le x\\le a$에서 이차함수 $f(x)=@$의 최댓값과 최솟값의 차가 $@$일 때, 실수 $a$의 값을 구하고, 그 과정을 서술하시오. (단, $a>@$)`,
  args: [],
  idle: {
    slots: [3],
    why: "단서 a>@는 범위의 왼쪽 끝(0번 자리)을 다시 적어 범위가 비지 않음을 밝힌 것이다. 답은 0번 자리의 왼쪽 끝이 정한다.",
  },
  more: {
    domain:
      "f(x)=s(x-h)²+k(s는 ±1, ±2, k는 -5~5), 왼쪽 끝 lo, 축까지의 거리 L=h-lo는 2~5, 답 a=h-r(1≤r<L) 또는 a=h+r(r>L)",
    // L=1이면 왼쪽 끝을 1 옮긴 발문(왼쪽 끝이 꼭짓점)도 같은 답과 같은 함숫값을 내어, 왼쪽 끝이 답에 닿지 않는다(변조 시험).
    when: "축까지의 거리 L은 2 이상이고, r은 L과 다르다(r=L이면 차가 일정한 구간의 끝이어서 답이 하나로 정해지지 않는다). 답은 정수이고, 버리는 쪽의 값은 근호로 쓸 수 있다.",
    branch: "a가 축의 왼쪽에 있음 / a가 축에 대칭인 점보다 오른쪽에 있음",
    load: "함숫값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-3, 3),
          span(-5, 5),
          span(2, 5),
          span(1, 8),
        ).map(
          ([s, lo, k, L, r]) =>
            [s, lo + L, k, lo, r] as [number, number, number, number, number],
        ),
        "right-end-from-gap-of-extremes",
      ),
    test: (s, h, k, lo, r) => {
      const L = h - lo;
      const f = peak(s, h, k);
      if (r === L) return "차가 일정한 자리";
      if (r < L) return !within(40, at(f, lo), at(f, h + L)) && "값이 큼";
      return !within(40, at(f, lo), at(f, h + r)) && "값이 큼";
    },
    // 평행이동 · 함숫값의 배수(|s|)와 더하는 상수 · 볼록한 방향을 지우면 축까지의 거리와 답까지의 거리만 남는다.
    twin: (_s, h, _k, lo, r) => `re:${h - lo},${r}`,
    same: (_s, h, _k, lo, r) => [`re:${h - lo},${r}`],
    count: 4,
  },
  make(s: number, h: number, k: number, lo: number, r: number) {
    const f = peak(s, h, k);
    const L = h - lo;
    const S = Math.abs(s);
    const D0 = S * L * L;
    const left = r < L;
    const d = left ? S * (L * L - r * r) : S * r * r;
    const a = left ? h - r : h + r;
    const sym = 2 * h - lo;
    const up = s > 0;
    const A2 = h ? `(a${sgn(-h)})^2` : "a^2";
    const fa = `$f(a)=${s === 1 ? "" : s === -1 ? "-" : s}${A2}${sgn(k)}$`;
    const q1 = (D0 - d) / S; // (i)의 (a-h)²
    const q3 = d / S; // (iii)의 (a-h)²
    const r1 = Math.sqrt(Math.abs(q1));
    const r3 = Math.sqrt(q3);
    const whole3 = Number.isInteger(r3);
    // (iii)의 두 값. 제곱수가 아니면 근호로 쓴다(a=h-r인 경우에만 생기고, 두 값 모두 버린다).
    const H = h ? `${h}` : "";
    const pair3 = whole3
      ? `$a=${h - r3}$ 또는 $a=${h + r3}$`
      : `$a=${H}\\pm ${surd(pull(q3))}$`;
    const big3 = whole3
      ? `$a=${h + r3}$`
      : `$a=${H}${h ? "+" : ""}${surd(pull(q3))}$`;
    const first: Marked = left
      ? [
          `(i) $${lo}<a\\le ${h}$이면 범위에서 $x$의 값이 커질 때 $f(x)$의 값이 ${up ? "작아지므로" : "커지므로"} 두 값은 $${got(f, lo)}$와 ${fa}이고, 그 차는 $${D0}-${S === 1 ? "" : S}${A2}$이다. 이 값이 $${d}$이면 $${A2}=${q1}$이므로 $a=${h - r1}$ 또는 $a=${h + r1}$이고, 이 가운데 $${lo}<a\\le ${h}$를 만족하는 것은 $a=${a}$이다.`,
          "축의 왼쪽에 있는 경우의 최댓값과 최솟값의 차를 $a$의 식으로 나타냈으나 그 방정식을 풀지 않았다.",
          "$a$의 값에 따른 최댓값과 최솟값의 차를 그래프로 나타내어 살펴도 된다.",
          `$${A2}=${q1}$에서 구한 두 값을 모두 답으로 남겼다.`,
        ]
      : [
          `(i) $${lo}<a\\le ${h}$이면 범위에서 $x$의 값이 커질 때 $f(x)$의 값이 ${up ? "작아지므로" : "커지므로"} 두 값은 $${got(f, lo)}$와 ${fa}이고, 그 차는 $${D0}-${S === 1 ? "" : S}${A2}$이다. 이 값이 $${d}$이면 $${A2}=${q1}$인데, 제곱은 음수가 될 수 없으므로 이 경우에는 알맞은 $a$가 없다.`,
          "축의 왼쪽에 있는 경우의 식을 세웠으나 그 식을 만족하는 실수가 없음을 밝히지 않았다.",
          "$a$의 값에 따른 최댓값과 최솟값의 차를 그래프로 나타내어 살펴도 된다.",
          // HC10212 검토: 예전 오류 «근호 안의 부호를 바꾸어 a=h-√(…)를 넣었다»는 그 값이 단서 a>lo에서 바로 걸러져
          // 답에 남지 않았다. 실제로 답을 바꾸는 잘못(차가 d가 되는 a를 이 경우에서 찾았다고 쓴 것)으로 적는다.
          // HC10212 재검토 9: 부호를 무시해 (a-h)²=|q1|로 풀어도 그 값이 (i)의 범위 밖이면(√|q1|≥L) 걸러져 답에 남지
          // 않는다. 그때는 이 기준에서 실제로 나오는 잘못(함숫값이 변하는 방향을 거꾸로 보아 차를 뒤집은 것)을 적는다.
          r1 < L
            ? `$${A2}=${q1}$에서 제곱이 음수가 될 수 없음을 보지 않고 이 경우에서도 $a$의 값을 구해 답에 넣었다.`
            : // HC10212 마지막 고침 1: 거꾸로 놓은 식 (a-h)²=L²+r²의 근은 (i)의 범위에 들지 않아 답은 맞게 나온다.
              `$x$의 값이 커질 때 $f(x)$의 값이 ${up ? "커진다" : "작아진다"}고 보아 차를 $${S === 1 ? "" : S}${A2}-${D0}$로 거꾸로 놓았다(답이 맞아도 이 기준의 점수를 주지 않는다).`,
        ];
    const third: Marked = [
      `(iii) $a>${sym}$이면 축에서 더 먼 끝이 $x=a$이므로 두 값은 ${fa}와 $f(${h})=${k}$이고, 그 차는 $${S === 1 ? "" : S}${A2}$이다. 이 값이 $${d}$이면 $${A2}=${q3}$이므로 ${pair3}이고, ${left ? `$${q3}<${L * L}$이므로 두 값은 모두 $${sym}$보다 크지 않아 $a>${sym}$을 만족하지 않는다. 따라서 버린다` : `이 가운데 $a>${sym}$을 만족하는 것은 $a=${a}$이다`}.`,
      "축에서 먼 끝이 $x=a$인 경우의 최댓값과 최솟값의 차를 $a$의 식으로 나타냈으나 그 방정식을 풀지 않았다.",
      "$a$의 값이 커질수록 최댓값과 최솟값의 차가 커짐을 이용해도 된다.",
      left
        ? `조건 $a>${sym}$을 확인하지 않고 ${big3}을 답에 넣었다.`
        : `$a=${h - r3}$도 답으로 남겼다.`,
    ];
    return {
      branch: left
        ? "a가 축의 왼쪽에 있음"
        : "a가 축에 대칭인 점보다 오른쪽에 있음",
      slots: [lo, quadT(f), d, lo],
      answer: `$a=${a}$`,
      steps: [
        `$f(x)=${squared(f)}$이므로 그래프는 ${opens(s)}하고 축은 $x=${h}$이다. 축에 대하여 $x=${lo}$와 대칭인 점은 $x=${sym}$이다.`,
        first,
        // HC10212 검토: (ii)는 채점 기준이 없어 이 경우를 빠뜨려도 감점되지 않았다.
        [
          `(ii) $${h}<a\\le ${sym}$이면 축이 범위에 속하고 $x=${lo}$가 축에서 더 먼 끝이므로, 두 값은 $${got(f, lo)}$와 $f(${h})=${k}$이고 그 차는 $${D0}$로 일정하다. $${D0}\\ne ${d}$이므로 이 경우에는 알맞은 $a$가 없다.`,
          `이 경우를 살폈으나 차가 $${D0}$로 일정한 까닭(두 값을 가지는 $x$가 $a$에 따라 바뀌지 않음)을 밝히지 않았다.`,
          `$a$의 값에 따른 최댓값과 최솟값의 차를 그래프로 나타내어 이 구간에서 차가 일정함을 보여도 된다.`,
          `축이 범위에 속하는 경우를 살피지 않았다.`,
        ],
        third,
        `따라서 $a=${a}$이다.`,
      ],
    };
  },
  check([lo, f, d]) {
    const F = E(f);
    const [L, D] = [int(lo), int(d)];
    const h = size(axis(F));
    const S = Math.abs(int(coef(F, "x", 2)));
    const L0 = h - L;
    // 두 식에서 나올 수 있는 후보를 모두 만든 뒤, 실제 최댓값과 최솟값의 차가 d인 것만 남긴다.
    // 정수가 아닌 후보는 조건에 맞지 않는 쪽뿐이어서(답은 정수로 골랐다) 정수만 다시 잰다.
    const roots = [(S * L0 * L0 - D) / S, D / S]
      .filter((v) => v >= 0)
      .flatMap((v) => [h - Math.sqrt(v), h + Math.sqrt(v)])
      .filter((a) => Number.isInteger(a) && a > L);
    const good = [...new Set(roots)].filter((a) => {
      const [M, m] = pairOf(F, L, a);
      return int(rat(M.sub(m))) === D;
    });
    const a = good.length === 1 ? good[0] : NaN;
    need(Number.isInteger(a), "답이 하나가 아닙니다.");
    // (ii)의 채점 줄에도 꼭짓점의 함숫값과 x=L의 함숫값이 함께 나온다.
    return res(
      `$a=${a}$`,
      [eq(`f(${L})`, put(F, "x", L))],
      [eq(`f(${h})`, put(F, "x", h))],
      [eq(`f(${h})`, put(F, "x", h))],
    );
  },
});

/* ── 심화상 ───────────────────────────────────────────────────────────── */

const minimax = spec({
  key: "least-of-largest-absolute-value",
  format: "객관식",
  difficulty: "심화상",
  title: "상수를 더한 이차함수의 절댓값의 최댓값이 가장 작아질 때",
  ability: "reasoning",
  plan: "범위에서 이차함수의 값의 범위를 구한 뒤, 상수 k를 더한 값의 범위의 두 끝의 절댓값 가운데 큰 것이 가장 작아지는 k를 찾는다.",
  why: "최댓값과 최솟값을 구한 뒤 g(k)를 두 일차식의 절댓값 가운데 큰 것으로 보고, 그것이 가장 작아지는 자리를 판단해야 한다.",
  concepts: [1, 2],
  pre: [MINIMUM, ABSOLUTE],
  prompt: `실수 $k$에 대하여 $@\\le x\\le @$에서 함수 $y=|@+k|$의 최댓값을 $g(k)$라 할 때, $g(k)$의 최솟값은?`,
  args: [],
  more: {
    // 범위의 꼴(축에서 두 끝까지의 거리의 비)이 같은 문항은 차시 전체에서 하나뿐이어서(«같은 수» 열쇠 core),
    // 앞 유형들이 쓰지 않은 꼴이 남도록 범위를 길이 8까지 넓혔다.
    domain: "f(x)=a(x-h)²-ah²(a는 ±1, ±2, h는 -4~5), 범위의 길이 2~8",
    when: "축이 범위의 끝에 있지 않고, 최댓값과 최솟값의 차가 짝수이다(답이 정수).",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    load: "함숫값의 절댓값 40 이하",
    each: () =>
      pick(
        grid([1, -1, 2, -2], span(-4, 5), ranges(-5, 4, 8), UNDER).map(
          ([a, h, [lo, hi], u]) =>
            [a, h, lo, hi, u] as [number, number, number, number, number],
        ),
        "least-of-largest-absolute-value",
      ),
    test: (a, h, lo, hi) => {
      const g: Tri = [a, -2 * a * h || 0, 0];
      const e = ends(g, lo, hi);
      return (
        (!off(h, lo, hi) && "축이 끝") ||
        ((e.max - e.min) % 2 !== 0 && "답이 정수가 아님") ||
        (!within(40, ...values(g, lo, hi)) && "값이 큼")
      );
    },
    twin: (_a, h, lo, hi) => core(h, lo, hi),
    same: (_a, h, lo, hi) => [`la:${geo(h, lo, hi)}`],
    count: 4,
  },
  make(a: number, h: number, lo: number, hi: number, under: number) {
    const g: Tri = [a, -2 * a * h || 0, 0];
    const e = ends(g, lo, hi);
    const [A, B] = [e.max, e.min];
    const v = (A - B) / 2;
    const k0 = -(A + B) / 2;
    const wrong: Wrong[] = [
      [
        A - B,
        "$|f(x)+k|$의 최댓값 대신 $f(x)$의 최댓값과 최솟값의 차를 답했다.",
      ],
      [k0, "$g(k)$의 최솟값 대신 그 값을 가지는 $k$의 값을 답했다."],
      [Math.max(Math.abs(A), Math.abs(B)), "$k=0$일 때의 최댓값을 구했다."],
    ];
    const tips = [at(g, lo), at(g, hi)];
    const gapEnds = Math.abs(tips[0] - tips[1]);
    if (e.inside && gapEnds % 2 === 0 && gapEnds / 2 !== v)
      wrong.push([
        gapEnds / 2,
        "꼭짓점을 살피지 않고 양 끝의 함숫값만으로 값의 범위를 정했다.",
      ]);
    if (!e.inside) {
      const [, kv] = top(g);
      const far = a > 0 ? A : B;
      const w = Math.abs(far - kv);
      if (w % 2 === 0)
        wrong.push([
          w / 2,
          "축이 범위 밖에 있는데도 꼭짓점의 함숫값을 값의 범위의 한 끝으로 썼다.",
        ]);
    }
    return {
      branch: branchOf(e),
      slots: [lo, hi, quadT(g)],
      answer: `$${v}$`,
      steps: [
        `절댓값 안의 식에서 $k$를 뺀 부분을 $f(x)$로 놓으면 $f(x)=${squared(g)}$이다.`,
        ...compare(g, lo, hi),
        `따라서 $${lo}\\le x\\le ${hi}$에서 $f(x)+k$의 값의 범위는 $${kPlus(B)}\\le f(x)+k\\le ${kPlus(A)}$이고, $g(k)$는 $|${kPlus(A)}|$와 $|${kPlus(B)}|$ 가운데 작지 않은 값이다.`,
        `두 값이 같아지는 것은 $${kPlus(A)}=-(${kPlus(B)})$, 곧 $k=${k0}$일 때이고 이때 $g(k)=${v}$이다. $k$가 이보다 크면 $|${kPlus(A)}|$가, 작으면 $|${kPlus(B)}|$가 $${v}$보다 커진다.`,
        `따라서 $g(k)$의 최솟값은 $${v}$이다.`,
      ],
      // HC10212 검토: 절댓값의 최댓값은 음수일 수 없어 음수 보기(k의 값 등)는 풀지 않고 지울 수 있다.
      wrong: split(
        v,
        wrong.filter(([x]) => x >= 0),
        under,
      ),
    };
  },
  check([lo, hi, g]) {
    const F = E(g);
    const [L, H] = [int(lo), int(hi)];
    const [A, B] = pairOf(F, L, H).map((x) => int(rat(x)));
    // g(k)=max(|A+k|, |B+k|)를 k의 정수와 반정수에서 직접 재어 가장 작은 값을 찾는다.
    const ks = span(
      -4 * (Math.abs(A) + Math.abs(B)) - 2,
      4 * (Math.abs(A) + Math.abs(B)) + 2,
    ).map((t) => t / 2);
    const best = Math.min(
      ...ks.map((k) => Math.max(Math.abs(A + k), Math.abs(B + k))),
    );
    return res(best, readings(F, L, H));
  },
});

const movingWindow = spec({
  key: "extremes-of-moving-window-minimum",
  format: "단답형",
  difficulty: "심화상",
  title: "움직이는 범위에서의 최솟값을 함수로 볼 때 그 최댓값과 최솟값",
  ability: "reasoning",
  plan: "범위가 축의 왼쪽, 축을 품는 경우, 축의 오른쪽일 때로 나누어 g(a)를 세 식으로 나타낸 뒤, 주어진 a의 범위에서 g(a)의 값을 견준다.",
  why: "g(a)를 세 경우로 정하는 판단과, a의 범위가 g(a)가 일정한 부분과 겹치는지 판단하는 것이 함께 필요하다.",
  concepts: [2],
  pre: [AXIS, MINIMUM],
  prompt: [
    `실수 $a$에 대하여 $a\\le x\\le a+@$에서 이차함수 $f(x)=@$의 최솟값을 $g(a)$라 하자. $@\\le a\\le @$에서 $g(a)$의 최댓값과 최솟값의 합을 구하시오.`,
    `실수 $a$에 대하여 $a\\le x\\le a+@$에서 이차함수 $f(x)=@$의 최댓값을 $g(a)$라 하자. $@\\le a\\le @$에서 $g(a)$의 최댓값과 최솟값의 합을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "f(x)=c(x-h)²+k(c는 ±1, ±2, h는 -2~3, k는 -5~5), 범위의 폭 w는 1~4, a의 범위 [p, q]는 -5~5(길이 1~6)",
    // a의 범위가 g(a)가 일정한 부분과 겹치지 않으면 g(a)가 한 식뿐이어서 앞 유형들(한 범위의 최대 · 최소)과 판단이 같다. 뺐다.
    when: "아래로 볼록이면 최솟값을, 위로 볼록이면 최댓값을 g(a)로 둔다(꼭짓점 쪽 값). p, q가 g(a)의 꺾이는 자리와 같지 않고, a의 범위가 g(a)가 일정한 부분과 겹친다.",
    branch: "a의 범위가 g(a)가 일정한 부분을 모두 품음 / 일부만 겹침",
    load: "g(a)의 값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          [1, -1, 2, -2],
          span(-2, 3),
          span(-5, 5),
          span(1, 4),
          span(-5, 4),
          span(1, 6),
        ).map(
          ([c, h, k, w, p, L]) =>
            [c, h, k, w, p, p + L] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "extremes-of-moving-window-minimum",
      ),
    test: (c, h, k, w, p, q) => {
      if (q > 5) return "범위가 큼";
      if ([h - w, h].includes(p) || [h - w, h].includes(q))
        return "꺾이는 자리";
      if (!(p < h && q > h - w)) return "일정한 부분과 겹치지 않음";
      const g = windowG(c, h, k, w);
      return !within(40, g(p), g(q)) && "값이 큼";
    },
    twin: (_c, h, _k, w, p, q) => windowKey(h, w, p, q),
    same: (_c, h, _k, w, p, q) => [windowKey(h, w, p, q)],
    count: 4,
  },
  make(c: number, h: number, k: number, w: number, p: number, q: number) {
    const f = peak(c, h, k);
    const g = windowG(c, h, k, w);
    const meet = p < h && q > h - w;
    const vs = [g(p), g(q), ...(meet ? [k] : [])];
    const [M, m] = [Math.max(...vs), Math.min(...vs)];
    const up = c > 0;
    const name = up ? "최솟값" : "최댓값";
    const piece = (x: number) =>
      x <= h - w ? `f(${x}+${w})` : x >= h ? `f(${x})` : `f(${h})`;
    return {
      branch:
        p <= h - w && q >= h
          ? "a의 범위가 g(a)가 일정한 부분을 모두 품음"
          : "a의 범위가 g(a)가 일정한 부분과 일부만 겹침",
      form: up ? 0 : 1,
      slots: [w, quadT(f), p, q],
      answer: `$${M + m}$`,
      // HC10212 검토: 주어진 a의 범위에 없는 경우를 풀어 결론의 근거로 쓰지 않는다. a의 범위와 겹치는 경우만 적는다.
      steps: [
        `$f(x)=${squared(f)}$이므로 그래프는 ${opens(c)}하고 축은 $x=${h}$이다. 범위에서의 ${name}은 범위에서 축에 가장 가까운 $x$에서 가진다.`,
        ...(p <= h - w
          ? [
              `$${p}\\le a\\le ${h - w}$이면 $a+${w}\\le ${h}$이어서 범위가 축의 왼쪽에 있으므로 $g(a)=f(a+${w})=${vertexT(c, h - w, k, "a")}$이고, 이 부분에서 $g(a)$는 $a$가 커지면 ${up ? "작아진다" : "커진다"}.`,
            ]
          : []),
        `$${Math.max(p, h - w)}${p <= h - w ? "<" : "\\le"} a${q >= h ? "<" : "\\le"} ${Math.min(q, h)}$이면 범위에 축이 속하므로 $g(a)=f(${h})=${k}$이다.`,
        ...(q >= h
          ? [
              `$${h}\\le a\\le ${q}$이면 범위가 축의 오른쪽에 있으므로 $g(a)=f(a)=${vertexT(c, h, k, "a")}$이고, 이 부분에서 $g(a)$는 $a$가 커지면 ${up ? "커진다" : "작아진다"}.`,
            ]
          : []),
        // HC10212 재검토: 끝이 g(a)가 일정한 부분에 들면 그 끝의 값이 곧 꼭짓점의 값이므로 거듭 적지 않고, 따로 적는
        // 꼭짓점의 값은 어디의 값인지 밝힌다.
        `따라서 견줄 값은 $g(${p})=${piece(p)}=${g(p)}$, $g(${q})=${piece(q)}=${g(q)}$${
          [p, q].some((x) => x > h - w && x < h)
            ? ""
            : `, 축이 범위에 속할 때의 값 $${k}$`
        }이고, 최댓값은 $${M}$, 최솟값은 $${m}$이다.`,
        `구하는 합은 $${M}+${wrap(m)}=${M + m}$이다.`,
      ],
    };
  },
  check([w, f, p, q], form) {
    const F = E(f);
    const [W, P0, Q0] = [int(w), int(p), int(q)];
    const h = size(axis(F));
    // a에서의 g(a): 범위 [a, a+w]에서 f의 최솟값(아래로 볼록) 또는 최댓값(위로 볼록)을 직접 구한다.
    const g = (a: number) => {
      const e = extremes(F, a, a + W);
      return int(form ? e.max.y : e.min.y);
    };
    const spots = [P0, Q0, h - W, h].filter((a) => a >= P0 && a <= Q0);
    const vs = spots.map(g);
    return res(Math.max(...vs) + Math.min(...vs), [
      eq(`g(${P0})`, g(P0)),
      eq(`g(${Q0})`, g(Q0)),
    ]);
  },
});
/** 움직이는 범위 [a, a+w]에서 꼭짓점 쪽 값 */
function windowG(c: number, h: number, k: number, w: number) {
  const f = peak(c, h, k);
  return (a: number) => (a <= h - w ? at(f, a + w) : a >= h ? at(f, a) : k);
}
function windowKey(h: number, w: number, p: number, q: number) {
  // HC10212 검토: 답은 a의 범위의 각 끝이 g(a)가 일정한 부분에서 얼마나 떨어져 있는지로 정해진다(일정한 부분에 든
  // 끝은 답에 쓰이지 않는다). 폭 · 계수의 배수 · 평행이동 · 좌우 대칭을 지운다.
  // HC10212 재검토(104 · 106): 두 끝이 모두 일정한 부분 밖이면 답은 더 먼 끝 하나와 꼭짓점의 값으로 정해져, 가까운
  // 끝의 거리만 다른 문항은 판단이 같다. 그래서 더 먼 끝의 거리와 «한 끝이 일정한 부분에 드는가»만 남긴다.
  const ds = [p <= h - w ? h - w - p : null, q >= h ? q - h : null];
  const far = Math.max(...ds.map((d) => d ?? 0));
  return `mw:${far}|${ds.includes(null) ? "c" : "2"}`;
}

/** 두 범위의 최솟값으로 정하는 축: 다섯 경우의 후보 */
type Twin = {
  l1: number;
  h1: number;
  l2: number;
  h2: number;
  m1: number;
  m2: number;
};
function twoRanges(t: Twin) {
  const { l1, h1, l2, h2, m1, m2 } = t;
  const lin = (x: number, y: number) => {
    // f(x)=m1, f(y)=m2: (y²-x²)-2a(y-x)=m2-m1
    const num = y * y - x * x - (m2 - m1);
    const den = 2 * (y - x);
    return { a: num / den, text: ratio(num, den) };
  };
  const sq = (c: number, D: number) =>
    D < 0 ? [] : D === 0 ? [c] : [c - Math.sqrt(D), c + Math.sqrt(D)];
  const I = lin(l1, l2);
  const III = lin(h1, l2);
  const V = lin(h1, h2);
  const II = sq(l2, m2 - m1);
  const IV = sq(h1, m1 - m2);
  return {
    I: { ...I, ok: I.a <= l1 },
    II: { list: II, ok: II.filter((a) => l1 < a && a < h1), D: m2 - m1 },
    III: { ...III, ok: h1 <= III.a && III.a <= l2 },
    IV: { list: IV, ok: IV.filter((a) => l2 < a && a < h2), D: m1 - m2 },
    V: { ...V, ok: V.a >= h2 },
  };
}
const fAt = (x: number) => (x ? `${P.coef([-2 * x, x * x], "a").tex}+b` : "b");
const twoRangeConditions = spec({
  key: "axis-from-two-range-minimums",
  format: "서술형",
  difficulty: "심화상",
  title: "두 범위에서의 최솟값으로 정하는 이차함수",
  ability: "reasoning",
  plan: "축이 두 범위에 대하여 어디에 있는지 다섯 경우로 나누어 두 최솟값을 각각 식으로 세우고, 연립한 해가 그 경우의 조건에 맞는지 확인한다.",
  why: "두 조건마다 축의 위치에 따른 경우를 나누고, 경우를 겹쳐 생기는 다섯 경우의 해를 모두 따져야 한다.",
  concepts: [2],
  pre: [AXIS, MINIMUM, SYSTEM],
  prompt: `이차함수 $f(x)=x^2-2ax+b$가 다음 두 조건을 만족시킬 때, 두 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.\n\n(가) $@\\le x\\le @$에서 $f(x)$의 최솟값은 $@$이다.\n(나) $@\\le x\\le @$에서 $f(x)$의 최솟값은 $@$이다.`,
  args: [],
  more: {
    domain:
      "축 a₀는 -3~5, b₀는 -6~10, (가)의 범위는 -4~2에서 길이 2~4, 두 범위 사이의 간격 1~3, (나)의 길이 2~4",
    when: "다섯 경우에서 조건에 맞는 해가 꼭 하나이다. 이차식이 되는 경우의 제곱한 값은 음수이거나 제곱수이고, 연립한 a는 정수이거나 분수로 쓴다.",
    branch:
      "축이 (가)의 범위 안에 있음 / 축이 (나)의 범위 안에 있음 / 축이 두 범위의 밖이나 사이에 있음",
    load: "두 최솟값과 b의 절댓값 40 이하",
    each: () =>
      pick(
        grid(
          span(-3, 5),
          span(-6, 10),
          span(-4, 2),
          span(2, 4),
          span(1, 3),
          span(2, 4),
        ).map(
          ([a, b, l1, L1, g, L2]) =>
            [a, b, l1, l1 + L1, l1 + L1 + g, l1 + L1 + g + L2] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
        "axis-from-two-range-minimums",
      ),
    test: (a, b, l1, h1, l2, h2) => {
      if (h2 > 9) return "범위가 큼";
      const t = twin(a, b, l1, h1, l2, h2);
      const c = twoRanges(t);
      const found = [
        ...(c.I.ok ? [c.I.a] : []),
        ...c.II.ok,
        ...(c.III.ok ? [c.III.a] : []),
        ...c.IV.ok,
        ...(c.V.ok ? [c.V.a] : []),
      ];
      const bad = (D: number) => D > 0 && !Number.isInteger(Math.sqrt(D));
      return (
        // HC10212 검토: 답의 축이 범위의 끝에 있으면 그 끝에서 b-a²과 끝의 함숫값이 같아 «범위 밖인데 꼭짓점의
        // 함숫값을 최솟값으로 놓았다»는 오류대로 해도 답이 나오고, 끝을 어느 경우에 넣느냐에 따라 맞는 풀이가
        // 해설이 버린 경우에서 답을 얻는다.
        ([l1, h1, l2, h2].includes(a) && "축이 범위의 끝") ||
        (found.length !== 1 && "해가 하나가 아님") ||
        (found[0] !== a && "해가 다름") ||
        ((bad(c.II.D) || bad(c.IV.D)) && "제곱수가 아님") ||
        (!within(40, t.m1, t.m2, b) && "값이 큼")
      );
    },
    twin: (a, b, l1, h1, l2, h2) => twinKey(twin(a, b, l1, h1, l2, h2), a),
    same: (a, b, l1, h1, l2, h2) => [twinKey(twin(a, b, l1, h1, l2, h2), a)],
    count: 5,
  },
  make(a0: number, b0: number, l1: number, h1: number, l2: number, h2: number) {
    const t = twin(a0, b0, l1, h1, l2, h2);
    const { m1, m2 } = t;
    const c = twoRanges(t);
    // 별책 풀이 높이(228.6mm): 채점 줄 하나가 별책에 세 번 찍힌다. 경우마다 그 경우의 두 최솟값(점수를 주는 까닭)과
    // 구한 값을 남기거나 버리는 결론만 한 문장으로 쓰고, «연립하면 · 이 값은 · 이때»로 늘어놓던 셈은 이어 쓴 등식과
    // «~에서»로 줄였다. 끝값의 식은 처음 쓰는 경우에만 풀어 쓴다(검산은 기준 1에서 f(l₁) · f(l₂), 기준 2에서 f(h₁),
    // 기준 3에서 f(h₂)의 식을 읽는다). 다른 풀이의 까닭(최솟값의 꼴)은 배점 없는 첫 풀이 줄에 한 번만 둔다.
    const end = (x: number, m: number, open: boolean) =>
      `$f(${x})=${open ? `${fAt(x)}=` : ""}${m}$`;
    const linear = (
      no: string,
      when: string,
      x: number,
      y: number,
      s: { a: number; text: string; ok: boolean },
      open: [boolean, boolean],
    ) => {
      const b = m1 - (x * x - 2 * s.a * x);
      return `(${no}) $${when}$이면 두 최솟값 ${end(x, m1, open[0])}, ${end(y, m2, open[1])}에서 $a=${s.text}$는 조건에 ${s.ok ? `맞고 $b=${b}$이다` : "맞지 않는다"}.`;
    };
    const square = (
      no: string,
      when: string,
      vertexOf: "가" | "나",
      x: number,
      D: number,
      list: number[],
      ok: number[],
    ) => {
      const [mv, mo] = vertexOf === "가" ? [m1, m2] : [m2, m1];
      const head = `(${no}) $${when}$이면 (${vertexOf})의 최솟값 $b-a^2=${mv}$와 $f(${x})=${mo}$에서 $(a${sgn(-x)})^2=${D}$`;
      if (!list.length) return `${head}이므로 실수 $a$가 없다.`;
      const vals = list.map((v) => `$a=${v}$`).join(" 또는 ");
      return ok.length
        ? `${head}이고, 조건에 맞는 $a=${ok[0]}$에서 $b=${ok[0] * ok[0] + mv}$이다.`
        : `${head}이고, ${vals}${list.length > 1 ? "는 모두" : "는"} 조건에 맞지 않는다.`;
    };
    const iText = linear("i", `a\\le ${l1}`, l1, l2, c.I, [true, true]);
    const iiText = square(
      "ii",
      `${l1}<a<${h1}`,
      "가",
      l2,
      c.II.D,
      c.II.list,
      c.II.ok,
    );
    const iiiText = linear("iii", `${h1}\\le a\\le ${l2}`, h1, l2, c.III, [
      true,
      false,
    ]);
    const ivText = square(
      "iv",
      `${l2}<a<${h2}`,
      "나",
      h1,
      c.IV.D,
      c.IV.list,
      c.IV.ok,
    );
    const vText = linear("v", `a\\ge ${h2}`, h1, h2, c.V, [false, true]);
    const where = c.II.ok.length
      ? 0
      : c.IV.ok.length
        ? 2
        : c.III.ok
          ? 1
          : c.I.ok
            ? 0
            : 2;
    const truthLinear = c.I.ok || c.III.ok || c.V.ok;
    const wrongRow = (has: boolean): [string, string] =>
      has
        ? [
            "두 최솟값의 식은 맞으나 $a$, $b$를 구하지 않았다.",
            truthLinear
              ? "축이 범위 밖인데도 꼭짓점의 함숫값 $b-a^2$을 그 범위의 최솟값으로 놓았다."
              : "제곱한 식에서 구한 두 값을 모두 답으로 남겼다.",
          ]
        : [
            "두 최솟값의 식은 맞으나 $a$의 값을 구하지 않았다.",
            "구한 값이 그 경우의 조건에 맞는지 보지 않고 답에 넣었다.",
          ];
    const rowOf = (i: number, text: string): Marked => {
      const [partial, error] = wrongRow(where === i);
      // HC10212 검토: 최솟값은 (꼭짓점의 함숫값)+(축에서 범위까지의 거리)²이므로 두 최솟값의 크기를 견주면 축이 어느
      // 범위에 더 가까운지 정해진다. 이 짧은 풀이도 만점으로 인정한다(그 까닭은 첫 풀이 줄에 있다).
      return [
        text,
        partial,
        "(가)의 최솟값을 $a$의 식으로 나타내 (나)와 견주거나, 두 최솟값의 크기로 경우를 줄여 풀어도 된다.",
        error,
      ];
    };
    const answer = `$a=${a0}$, $b=${b0}$`;
    return {
      branch: c.II.ok.length
        ? "축이 (가)의 범위 안에 있음"
        : c.IV.ok.length
          ? "축이 (나)의 범위 안에 있음"
          : "축이 두 범위의 밖이나 사이에 있음",
      slots: [l1, h1, m1, l2, h2, m2],
      answer,
      steps: [
        `$f(x)=(x-a)^2-a^2+b$이므로 그래프는 아래로 볼록하고 축은 $x=a$이며, 범위에서의 최솟값은 꼭짓점의 함숫값 $b-a^2$에 축에서 범위까지의 거리의 제곱을 더한 값이다. 축이 두 범위에 대하여 어디에 있는지로 다섯 경우를 나눈다.`,
        rowOf(0, `${iText} ${iiText}`),
        rowOf(1, iiiText),
        rowOf(2, `${ivText} ${vText}`),
        `따라서 ${answer}이다.`,
      ],
    };
  },
  check([l1, h1, m1, l2, h2, m2]) {
    const F = E("x^2-2ax+b");
    const [A1, B1, M1, A2, B2, M2] = [l1, h1, m1, l2, h2, m2].map((v) =>
      int(v),
    );
    const vertex = (m: number) => plus(E(`${m}`), power(E("a"), 2)); // b=m+a²
    const opts = (l: number, h: number, m: number): (Sum | "v")[] => [
      minus(put(F, "x", l), E(`${m}`)),
      minus(put(F, "x", h), E(`${m}`)),
      "v",
    ];
    const pairs: [Sum, Sum][] = [];
    for (const o1 of opts(A1, B1, M1))
      for (const o2 of opts(A2, B2, M2)) {
        if (o1 === "v" && o2 === "v") continue;
        if (o1 !== "v" && o2 !== "v") {
          try {
            const [a, b] = solve([o1, o2], ["a", "b"]);
            pairs.push([rat(a), rat(b)]);
          } catch {
            /* 해가 하나로 정해지지 않는 짝 */
          }
          continue;
        }
        const [m, other] = o1 === "v" ? [M1, o2 as Sum] : [M2, o1 as Sum];
        const one = put(other, "b", vertex(m));
        for (const a of quadRoots(one, "a").filter(isReal))
          pairs.push([a, put(vertex(m), "a", a)]);
      }
    const good = pairs.filter(([a, b]) => {
      const G = put(put(F, "a", a), "b", b);
      return (
        same(extremes(G, A1, B1).min.y, E(`${M1}`)) &&
        same(extremes(G, A2, B2).min.y, E(`${M2}`))
      );
    });
    const once = good.filter(
      (p, i) => good.findIndex((s) => same(s[0], p[0])) === i,
    );
    need(once.length === 1, "해가 하나가 아닙니다.");
    const [a, b] = once[0].map((v) => int(v));
    return res(
      `$a=${a}$, $b=${b}$`,
      [eq(`f(${A1})`, put(F, "x", A1)), eq(`f(${A2})`, put(F, "x", A2))],
      [eq(`f(${B1})`, put(F, "x", B1))],
      [eq(`f(${B2})`, put(F, "x", B2))],
    );
  },
});
function twin(
  a: number,
  b: number,
  l1: number,
  h1: number,
  l2: number,
  h2: number,
): Twin {
  const f: Tri = [1, -2 * a, b];
  const low = (l: number, h: number) => ends(f, l, h).min;
  return { l1, h1, l2, h2, m1: low(l1, h1), m2: low(l2, h2) };
}
function twinKey(t: Twin, a: number) {
  const one = `${t.l1 - a},${t.h1 - a},${t.l2 - a},${t.h2 - a},${t.m1 - t.m2}`;
  const two = `${a - t.h2},${a - t.l2},${a - t.h1},${a - t.l1},${t.m2 - t.m1}`;
  return `tw:${[one, two].sort()[0]}`;
}

export const x12Extra: readonly HighSpec[] = [
  factoredForm,
  throughTwoPoints,
  halfOpen,
  integerDomain,
  innerLinear,
  differenceOfTwo,
  outerAbsolute,
  extremeRatio,
  bothSigns,
  farSide,
  absLinear,
  rightEndGap,
  minimax,
  movingWindow,
  twoRangeConditions,
];
