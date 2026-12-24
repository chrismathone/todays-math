/**
 * 심화하 · 서술형 (통합 — HC10212 이차함수의 최대 · 최소) — 0 ≤ x ≤ t 에서 정의된 f(x)=x²−2ax+c 의 최솟값이 m 일 때 a.
 * 결정적인 판단(둘 이상): 축 x=a 가 정의역의 왼쪽 밖 · 안 · 오른쪽 밖인 경우로 나누어 최솟값을 주는 x 를 정하고,
 * 경우마다 얻은 a 가 그 경우의 조건을 만족하는지 확인한다 — a<0 이면 최솟값이 f(0)=c 라 m 이 될 수 없고, 축이 안이면
 * a=±√(c−m) 이 둘 다 정의역 밖이라 버려지며, a>t 일 때의 값 하나만 남는다.
 * 이 짜임만 남긴 까닭: 남는 a 가 축이 안인 경우에서 나오면 t 를 1 바꾸어도 답이 같다(칸 바꾸기 검사). 왼쪽 끝을 발문의 0 으로
 * 박아 두면 칸은 t · 식 · 최솟값뿐이고 셋 다 답을 바꾼다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { steady } from "./kit";

const VALUE = "m2-04-01-c3";
const QMAX = "h1-02-12-c1";

/** 정의역 0 ≤ x ≤ t, f(x)=x²−2ax+c 의 c, 최솟값 m */
type A = [t: number, c: number, m: number];
const cText = (c: number) => (c ? (c > 0 ? `+${c}` : `${c}`) : "");
const fText = (c: number) => `x^2-2ax${cText(c)}`;
/** √d 를 k√q 꼴로(d 가 제곱수면 정수) */
function rootText(d: number) {
  let k = 1;
  let q = d;
  for (let p = 2; p * p <= q; p++)
    while (q % (p * p) === 0) {
      q /= p * p;
      k *= p;
    }
  return q === 1 ? `${k}` : `${k > 1 ? k : ""}\\sqrt{${q}}`;
}
const isSquare = (d: number) => Number.isInteger(Math.sqrt(d));
/** 세 경우에서 남는 a. a<0 이면 최솟값이 f(0)=c(c=m 이면 a<0 모두 — 여기서는 c≠m), 안이면 c−a², a>t 이면 f(t). */
function solve(t: number, c: number, m: number) {
  const d = c - m;
  const right = (t * t + d) / (2 * t);
  const r = Math.sqrt(Math.max(d, 0));
  const mid = d < 0 ? [] : d === 0 ? [0] : [-r, r];
  const kept = [
    ...mid.filter((a) => 0 <= a && a <= t),
    ...(right > t ? [right] : []),
  ];
  return { d, right, kept, leftAll: c === m };
}
function readSlots([tt, ft, mt]: readonly string[]) {
  const f = /^x\^2-2ax(?:([+-]\d+))?$/.exec(String(ft).trim());
  if (!f || !/^\d+$/.test(String(tt).trim()))
    throw Error(`칸을 읽지 못했다: ${tt} ${ft}`);
  const [t, c, m] = [Number(tt), Number(f[1] ?? 0), Number(mt)];
  need(t > 0 && Number.isInteger(m), "정의역 · 최솟값");
  return { t, c, m };
}
/** 칸에서 다시 구한 답의 열쇠 — 남는 a 의 목록(무리수 · 분수도 값으로 견준다) */
const solveSlots = (slots: readonly string[]) => {
  const { t, c, m } = readSlots(slots);
  const { kept, leftAll } = solve(t, c, m);
  return leftAll ? "a<0 모두" : kept.map((a) => a.toFixed(9)).join(",");
};
const listText = (as: readonly string[]) => as.map((a) => `$${a}$`).join(", ");
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));

/** 첫 독립 검토(msg_3a4c64a7e00f)를 지난 여섯 — 맨 앞에 두어 다시 뽑히지 않게 한다(검토 179 · 182 자리만 새로 고른다). */
const KEEP: readonly A[] = [
  [1, -1, -6],
  [2, -1, -37],
  [2, 4, -12],
  [2, 0, -24],
  [5, 0, -45],
  [5, 2, -33],
];

export const minCoef = spec<A>({
  key: "coefficient-from-minimum-on-interval",
  format: "서술형",
  difficulty: "심화하",
  title: "닫힌 구간에서의 최솟값으로 정하는 미정계수",
  ability: "reasoning",
  plan: "축 x=a 가 정의역의 왼쪽 밖 · 안 · 오른쪽 밖인 경우로 나누어 최솟값을 주는 x 를 정해 a 를 구하고, 경우의 조건에 맞지 않는 값은 버린다.",
  why: "최솟값을 주는 x 는 축과 정의역의 자리에 따라 다르므로 경우를 나누어야 하고, 각 경우에서 얻은 a 가 그 경우의 조건에 맞아야 한다.",
  concepts: [3],
  pre: [VALUE, QMAX],
  prompt:
    "정의역이 $\\{x\\mid 0\\le x\\le @\\}$인 함수 $f(x)=@$의 최솟값이 $@$일 때, 실수 $a$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "t 는 1 ~ 6, c 는 −3 ~ 6, c − m 은 2 ~ 60",
    when: "c − m 이 t² 보다 커서 축이 안일 때의 a=±√(c−m)은 둘 다 버려지고, a>t 인 경우에서 정수 a 가 하나 남는다. 경우마다의 흔한 오류(a<0 에서도 꼭짓점으로 봄 · 조건과 견주지 않음 · f(t)의 부호 오류)와 버린 값까지 쓴 답이 정답과 다르다. 발문의 수를 하나 바꾸면 남는 a 가 바뀐다.",
    branch: "버리는 a 가 정수 / 무리수",
    load: "남는 a 는 10 이하",
    each: () => [
      ...KEEP,
      ...(spread(
        grid(span(1, 6), span(-3, 6), span(2, 60)).map(([t, c, d]) => [
          t,
          c,
          c - d,
        ]),
        "h2-0301-min-coef-3",
      ) as A[]),
    ],
    test: (t, c, m) => {
      const { d, right, kept } = solve(t, c, m);
      return (
        (!(d > t * t) && "축이 안일 때 남는 a 가 있음") ||
        (kept.length !== 1 && "남는 a 가 하나가 아님") ||
        (!Number.isInteger(right) && "남는 a 가 분수") ||
        (right > 10 && "a 가 큼") ||
        (isSquare(d) && Math.sqrt(d) === right && "버리는 값이 답과 같음") ||
        (echoes(`$${right}$`, `0 ${t} ${fText(c)} ${m}`) &&
          "답이 발문에 보임") ||
        (steady([String(t), fText(c), String(m)], solveSlots) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    // 채점 줄마다의 흔한 오류를 끝까지 다시 풀어 남는 a 의 목록이 정답 [a] 와 다른지 본다.
    audit: (t, c, m) => {
      const { d, right } = solve(t, c, m);
      const r = Math.sqrt(d);
      const want = [right].join(",");
      const wrongs = [
        // (i) a<0 에서도 꼭짓점으로 봄 — −√d(<0)를 남김
        [-r, right],
        // (ii) 조건과 견주지 않음 — √d 도 남김(−√d 는 a<0 에서 이미 버림)
        [r, right],
        // (iii) f(t)의 부호를 바꿈 — a = −right 는 a>t 가 아니라 버림
        [...(-right > t ? [-right] : [])],
        // 답: 버린 √d 까지 씀
        [right, r],
      ].map((as) => as.join(","));
      return wrongs.includes(want) && "오류의 답이 정답과 같음";
    },
    twin: (...args) => args.join("|"),
    // c, m 은 c − m 으로만 답에 든다(위아래 이동). 가로를 k배 · 세로를 k²배 하면 t → kt, c − m → k²(c − m) 이므로
    // (c − m) : t² 가 같으면 같은 문항이다(검토 177 = 179, 178 = 182).
    same: (t, c, m) => {
      const g = gcd(c - m, t * t);
      return [`h2f1:mincoef0:${(c - m) / g}|${(t * t) / g}`];
    },
    count: 10,
  },
  make(t, c, m) {
    const { d, right } = solve(t, c, m);
    const root = rootText(d);
    const top = c ? `${c}-a^2` : "-a^2";
    const k0 = t * t + c;
    const lin = `${k0 || ""}-${2 * t}a`;
    const flip = `${k0 || ""}${k0 ? "+" : ""}${2 * t}a`;
    const wrongFlip = (m - k0) / (2 * t);
    const cond3 = `a>${t}`;
    const midCond = `0\\le a\\le ${t}`;
    return {
      branch: isSquare(d) ? "버리는 a 가 정수" : "버리는 a 가 무리수",
      slots: [String(t), fText(c), String(m)],
      answer: `$${right}$`,
      answerError: `$a=${right}$를 구하고 버린 $a=${root}$까지 함께 써서 답했다.`,
      steps: [
        `$f(x)=(x-a)^2${cText(c)}-a^2$이므로 그래프의 축은 직선 $x=a$이고, 최솟값을 주는 $x$는 축과 정의역 $0\\le x\\le ${t}$의 자리에 따라 다르다.`,
        [
          `(i) $a<0$일 때, 축이 정의역의 왼쪽 밖에 있으므로 최솟값은 $f(0)=${c}$이다. $${c}\\ne ${m}$이므로 이 경우를 만족하는 $a$는 없다.`,
          `$a<0$일 때 최솟값이 $f(0)$임은 썼으나 $${c}\\ne ${m}$이어서 이 경우에 $a$가 없다는 것을 밝히지 않았다.`,
          `$a<0$이면 $0\\le x\\le ${t}$에서 $f(x)$가 증가하므로 최솟값은 $f(0)$이라고 써도 된다.`,
          `$a<0$일 때도 최솟값을 꼭짓점의 $y$좌표로 보아 $a=-${root}$을 남겼다. 끝까지 풀어 $a$의 값을 ${listText([`-${root}`, `${right}`])}로 답했다.`,
          undefined,
          { evidence: `$a<0$일 때의 최솟값 $f(0)$과 이 경우에 $a$가 없음` },
        ],
        [
          `(ii) $${midCond}$일 때, 최솟값은 꼭짓점의 $y$좌표 $f(a)=${top}$이다. $${top}=${m}$에서 $a^2=${d}$이므로 $a=-${root}$ 또는 $a=${root}$이다. ${isSquare(d) ? `$-${root}<0$이고 $${root}>${t}$이다.` : `$-${root}<0$이고, $${d}>${t * t}$이므로 $${root}>${t}$이다.`} 따라서 두 값 모두 $${midCond}$를 만족하지 않으므로 버린다.`,
          `$a^2=${d}$을 풀었으나 얻은 값이 $${midCond}$를 만족하는지 확인하지 않았다.`,
          `$${midCond}$이면 $a^2\\le ${t * t}$이므로 최솟값 $${top}$은 $${c - t * t}$ 이상이다. $${c - t * t}>${m}$이므로 이 경우에는 최솟값이 $${m}$이 될 수 없다고 한 번에 버려도 된다. $a$의 값마다 꼭짓점이 정의역 안에 있는지로 확인해도 된다.`,
          `조건 $${midCond}$와 견주지 않아 $a=${root}$도 답으로 보았다. 끝까지 풀어 $a$의 값을 ${listText([root, `${right}`])}로 답했다.`,
          undefined,
          {
            evidence: `축이 정의역 안일 때 꼭짓점의 $y$좌표로 세운 식과 버리는 까닭`,
          },
        ],
        [
          `(iii) $${cond3}$일 때, 축이 정의역의 오른쪽 밖에 있으므로 최솟값은 $f(${t})=${t}^2-2a\\times ${t}${cText(c)}=${lin}$이다. $${lin}=${m}$에서 $a=${right}$이고, 이 값은 $${cond3}$를 만족한다.`,
          `$a>${t}$일 때 최솟값의 식을 세웠으나 얻은 $a$가 $${cond3}$를 만족하는지 확인하지 않았다.`,
          `$f(${t})$를 전개하지 않고 $(${t}-a)^2${cText(c)}-a^2$에 그대로 넣어 풀어도 된다.`,
          `$f(${t})$를 구할 때 $-2ax$의 부호를 바꾸어 $${flip}=${m}$에서 $a=${wrongFlip}$을 얻고 $${cond3}$에 맞지 않아 버렸다. 끝까지 풀어 조건을 만족하는 $a$가 없다고 답했다.`,
          undefined,
          {
            evidence: `$${cond3}$일 때의 최솟값 $f(${t})$로 세운 식과 조건의 확인`,
          },
        ],
        `따라서 조건을 만족하는 $a$는 $${right}$뿐이므로 $a=${right}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 t · 식 · 최솟값을 읽어 세 경우로 나누어 a 를 구하고 조건에 맞는 값만 남긴다.
    const { t, c, m } = readSlots(slots.map(String));
    const { d, right, kept, leftAll } = solve(t, c, m);
    need(
      !leftAll && kept.length === 1 && Number.isInteger(right),
      "남는 a 가 정수 하나가 아님",
    );
    // 채점 줄마다의 중간값: (i) f(0)=c, (ii) a²=c−m, (iii) a.
    return res(
      num(right),
      [eq("f(0)", num(c))],
      [eq("a^2", num(d))],
      [eq("a", num(right))],
    );
  },
});
