/**
 * 심화하 · 단답형 — 원소가 셋인 두 집합 X={x₁, x₂, x₃}, Y={u, w, a} 에서 X 에서 Y 로의 일대일대응인 일차함수가 있도록
 * 하는 a 의 값 가운데 셋째로 큰 값 M 과 셋째로 작은 값 m 의 차.
 * 결정적인 판단: 일차함수는 X 의 원소의 차례를 그대로(기울기 양수) 또는 거꾸로(음수) 옮기고, 함숫값의 간격의 비가
 * X 의 원소의 간격의 비와 같다. a 가 Y 의 가운데 · 가장 작은 · 가장 큰 원소인 세 경우마다 두 방향 — 여섯 경우를 푼다.
 * (a 의 값의 합은 X 와 상관없이 3(u+w) 이고, 가장 큰 값 − 가장 작은 값은 가운데 경우를 빠뜨려도 같다 — fix302d 2.
 * 셋째로 큰 값과 셋째로 작은 값은 가운데 경우의 두 값이어서, 어느 경우를 빠뜨려도 셋째의 자리가 바뀐다.)
 * 오답: 한 방향만 품 · 가운데 경우를 빠뜨림 · 가장 작은(큰) 원소가 되는 경우를 빠뜨림 · 가장 큰 값과 가장 작은 값의 차.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { fracText, gcd, listText, readList, steady } from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** X(세 원소, 작은 것부터), Y 의 두 수 u<w */
type A = [xs: number[], u: number, w: number];
type Q = [n: number, d: number];
const q = (n: number, d = 1): Q => {
  const g = gcd(Math.abs(n), Math.abs(d)) || 1;
  return d < 0 ? [-n / g, -d / g] : [n / g, d / g];
};
const val = ([n, d]: Q) => n / d;
const qText = ([n, d]: Q) => fracText(n, d);
const sub = ([a, b]: Q, [c, d]: Q) => q(a * d - c * b, b * d);
const add = ([a, b]: Q, [c, d]: Q) => q(a * d + c * b, b * d);

/** 여섯 경우: a 의 자리(가운데 · 가장 작음 · 가장 큼)와 방향(같은 차례 · 거꾸로) */
const PLACES = ["가운데", "가장 작은", "가장 큰"] as const;
type Case = { place: number; up: boolean; a: Q; images: (number | "a")[] };
function cases([x1, x2, x3]: readonly number[], u: number, w: number): Case[] {
  const [G1, G2] = [x2! - x1!, x3! - x2!];
  const out: Case[] = [];
  for (let place = 0; place < 3; place++)
    for (const up of [true, false]) {
      // Y 를 작은 것부터: 가운데면 u, a, w · 가장 작으면 a, u, w · 가장 크면 u, w, a
      const sorted: (number | "a")[] =
        place === 0 ? [u, "a", w] : place === 1 ? ["a", u, w] : [u, w, "a"];
      const images = up ? sorted : [...sorted].reverse();
      // G2·(y₂−y₁) = G1·(y₃−y₂) — y 는 [a 의 계수, 상수]
      const lin = (y: number | "a"): [number, number] =>
        y === "a" ? [1, 0] : [0, y];
      const [y1, y2, y3] = images.map(lin) as [
        [number, number],
        [number, number],
        [number, number],
      ];
      const ca = G2 * (y2[0] - y1[0]) - G1 * (y3[0] - y2[0]);
      const cc = G2 * (y2[1] - y1[1]) - G1 * (y3[1] - y2[1]);
      out.push({ place, up, a: q(-cc, ca), images });
    }
  return out;
}
/** 큰 것부터 늘어놓은 a 의 값 */
const desc = (cs: readonly Case[]) =>
  [...cs].sort((p, r) => val(r.a) - val(p.a)).map((c) => c.a);
/** 셋째로 큰 값 − 셋째로 작은 값(값이 셋보다 적으면 null) */
const gapOf = (cs: readonly Case[]): Q | null => {
  const d = desc(cs);
  return d.length < 3 ? null : sub(d[2]!, d[d.length - 3]!);
};
/**
 * 정답: 셋째로 큰 값 M − 셋째로 작은 값 m. a 가 가장 작은 원소이면 a<u, 가장 큰 원소이면 a>w, 가운데이면 u<a<w 이다.
 * 여섯 값을 모두 더하면 X 와 상관없이 3(u+w) 이고(정수인 것만 더해도 세 짝이 저마다 u+w 라 X 가 답을 못 정한다),
 * 가장 큰 값 − 가장 작은 값은 가운데 경우를, 셋째로 큰 값 하나는 가장 작은 경우를 빠뜨려도 같다(fix302d 2).
 * M 과 m 은 가운데 경우의 두 값이고, 어느 경우를 빠뜨려도 · 한 방향만 풀어도 셋째의 자리가 바뀐다.
 */
const answerOf = (xs: readonly number[], u: number, w: number) =>
  gapOf(cases(xs, u, w))!;
/** 잘못 푼 값과 까닭 */
function slips(
  xs: readonly number[],
  u: number,
  w: number,
): [Q | null, string][] {
  const cs = cases(xs, u, w);
  const d = desc(cs);
  return [
    [
      gapOf(cs.filter((c) => c.up)),
      "기울기가 양수인 경우(차례를 그대로 옮김)만 풀고 거꾸로 옮기는 경우를 빠뜨렸다.",
    ],
    [
      gapOf(cs.filter((c) => !c.up)),
      "기울기가 음수인 경우(차례를 거꾸로 옮김)만 풀고 그대로 옮기는 경우를 빠뜨렸다.",
    ],
    [
      gapOf(cs.filter((c) => c.place !== 0)),
      "$a$가 $Y$의 가운데 원소인 경우를 빠뜨렸다.",
    ],
    [
      gapOf(cs.filter((c) => c.place !== 1)),
      "$a$가 $Y$의 가장 작은 원소가 되는 경우를 빠뜨렸다.",
    ],
    [
      gapOf(cs.filter((c) => c.place !== 2)),
      "$a$가 $Y$의 가장 큰 원소가 되는 경우를 빠뜨렸다.",
    ],
    [sub(d[0]!, d[5]!), "가장 큰 값과 가장 작은 값의 차를 구했다."],
    [sub(d[1]!, d[4]!), "둘째로 큰 값과 둘째로 작은 값의 차를 구했다."],
  ];
}
/** 인쇄된 X, u, w 를 읽는다 */
function read(xt: string, ut: string, wt: string) {
  const xs = readList(xt).sort((p, r) => p - r);
  need(xs.length === 3, "X 의 원소가 셋이 아니다");
  const [u, w] = [Number(ut), Number(wt)];
  need(
    Number.isInteger(u) && Number.isInteger(w) && u < w,
    "Y 의 수를 읽지 못했다",
  );
  return [xs, u, w] as const;
}
/** 인쇄된 X, u, w 에서 다시 구한 답 */
const solve = (xt: string, ut: string, wt: string) =>
  qText(answerOf(...read(xt, ut, wt)));

const XS = [
  [-1, 0, 2],
  [-1, 1, 5],
  [-1, 0, 3],
  [-2, 0, 3],
  [-2, 0, 5],
  [-1, 2, 6],
  [-3, 0, 5],
  [-2, -1, 3],
  [0, 2, 3],
  [-3, 0, 2],
];
/** 간격의 비(큰 것 : 작은 것, 기약) */
const ratio = (xs: readonly number[]) => {
  const [G1, G2] = [xs[1]! - xs[0]!, xs[2]! - xs[1]!];
  const [hi, lo] = [Math.max(G1, G2), Math.min(G1, G2)];
  return q(hi, lo);
};

export const affineSets = spec<A>({
  key: "linear-bijection-finite-sets-unknown-element",
  // 설계는 객관식이지만, 경우를 빠뜨린 풀이의 M−m 은 늘 정답보다 작아(여섯 값의 일부) 수의 차례로 놓인 보기에서 정답이
  // 늘 ⑤ 에 선다. 정답보다 큰 값이 나오는 흔한 실수가 없어 단답으로 짓는다.
  format: "단답형",
  difficulty: "심화하",
  title: "유한집합 사이의 일대일대응인 일차함수가 있도록 하는 원소",
  ability: "problem_solving",
  plan: "일차함수는 X 의 원소의 차례를 그대로 또는 거꾸로 옮기고 간격의 비를 지킨다. a 가 Y 의 가운데 · 가장 작은 · 가장 큰 원소인 경우마다 두 방향으로 비례식을 세워 a 를 구한다.",
  why: "일차함수 f(x)=px+q 에서 f(x₂)−f(x₁)=p(x₂−x₁), f(x₃)−f(x₂)=p(x₃−x₂) 이므로 함숫값의 간격의 비는 X 의 원소의 간격의 비와 같다. p 의 부호에 따라 차례가 그대로이거나 거꾸로이다.",
  concepts: [1, 2],
  pre: [FUNC, RANGE],
  bundle: "판별(식 · 그래프 · 유한)",
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@, @, a\\}$에 대하여 $X$에서 $Y$로의 일대일대응인 일차함수가 존재하도록 하는 상수 $a$의 값 가운데 셋째로 큰 값을 $M$, 셋째로 작은 값을 $m$이라 할 때, $M-m$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "X 는 간격의 비가 2 · 3 · 4 · 3/2 · 5/2 · 4/3 · 5/3 인 세 원소, Y 의 두 수 u<w 는 −6 ~ 18(간격 2 ~ 12)",
    when: "여섯 경우의 a 는 분모가 9 이하이고 절댓값이 40 이하이며, 여섯 값이 서로 다르고 M−m 은 정수이다. 한 방향만 · 경우 하나를 빠뜨린 풀이와 끝에서 첫째 · 둘째로 센 풀이가 정답과 다르다. 문항끼리 답이 다르다.",
    branch: "간격의 비가 정수 / 분수",
    load: "a 의 절댓값 30 이하",
    each: () => {
      const out: A[] = [];
      for (const xs of XS)
        for (let u = -6; u <= 6; u++)
          for (let D = 2; D <= 12; D++) out.push([xs, u, u + D]);
      return spread(out, "h2-0302-affine-sets") as A[];
    },
    test: (xs, u, w) => {
      const cs = cases(xs, u, w);
      return (
        (cs.some((c) => Math.abs(val(c.a)) > 40 || c.a[1] > 9) &&
          "a 가 크거나 분모가 큼") ||
        (cs.some((c) => c.a[1] === 1 && [u, w].includes(c.a[0])) &&
          "a 가 Y 의 다른 원소와 같음") ||
        (new Set(cs.map((c) => `${c.a}`)).size !== 6 && "a 의 값이 겹침") ||
        (answerOf(xs, u, w)[1] !== 1 && "M−m 이 정수가 아님") ||
        // 한 방향만 · 경우 하나를 빠뜨린 풀이 · 차례를 잘못 센 풀이가 정답에 이르면 막는다.
        (slips(xs, u, w).some(
          ([v]) => v && `${v}` === `${answerOf(xs, u, w)}`,
        ) &&
          "잘못 푼 값이 정답") ||
        (steady([listText(xs), `${u}`, `${w}`], ([xt, ut, wt]) =>
          solve(xt!, ut!, wt!),
        ) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (xs, u, w) => `${xs}|${u}|${w}`,
    // 평행이동 · 배수 · 뒤집기로 같은 X 는 간격의 비(큰 것 : 작은 것)가 같다. Y 의 두 수는 답을 옮기거나 늘이기만 한다.
    // 문항끼리 답이 같지 않게 한다(fix302d 2).
    same: (xs, u, w) => [
      `h2f2:affine-sets:${ratio(xs)}`,
      `h2f2:affine-sets-answer:${answerOf(xs, u, w)}`,
    ],
    count: 6,
    // 이 유형이 묶음에 더하는 판단(함숫값의 차례를 거꾸로 옮기는 경우)을 빼면 한 방향만 푼 값이 나온다.
    drop: (xs, u, w) => qText(gapOf(cases(xs, u, w).filter((c) => c.up))!),
    audit: (xs, u, w) => {
      // 여섯 경우마다 구한 a 로 Y 를 만들어, X 의 원소를 차례로 옮기는 일차함수가 정말 있는지 본다.
      for (const c of cases(xs, u, w)) {
        const ys = c.images.map((y) => (y === "a" ? c.a : q(y)));
        const d = sub(ys[1]!, ys[0]!);
        const p = q(d[0], d[1] * (xs[1]! - xs[0]!));
        const third = add(ys[1]!, q(p[0] * (xs[2]! - xs[1]!), p[1]));
        if (`${third}` !== `${ys[2]}`)
          return `${PLACES[c.place]} 경우의 a 가 맞지 않음`;
        if (val(p) > 0 !== c.up) return "방향이 맞지 않음";
        if (new Set(ys.map((y) => `${y}`)).size !== 3)
          return "Y 의 원소가 겹침";
      }
      if (solve(listText(xs), `${u}`, `${w}`) !== qText(answerOf(xs, u, w)))
        return "다시 구한 답이 다름";
      return false;
    },
  },
  make(xs, u, w) {
    const [x1, x2, x3] = xs as [number, number, number];
    const [G1, G2] = [x2 - x1, x3 - x2];
    const cs = cases(xs, u, w);
    const ans = answerOf(xs, u, w);
    const show = (y: number | "a") => (y === "a" ? "a" : `${y}`);
    /** y₂−y₁ 의 글: 둘 다 수이면 계산한 값, a 가 들면 «(a-3)» · «(5-a)» · «(a+2)» */
    const diff = (p: number | "a", r: number | "a") => {
      if (p !== "a" && r !== "a") return p - r < 0 ? `(${p - r})` : `${p - r}`;
      if (r === "a") return p === 0 ? "(-a)" : `(${show(p)}-a)`;
      if (r === 0) return "a";
      return `(a${r < 0 ? `+${-r}` : `-${r}`})`;
    };
    const line = (place: number) => {
      const two = cs.filter((c) => c.place === place);
      const parts = two.map((c) => {
        const [y1, y2, y3] = c.images;
        return `기울기가 ${c.up ? "양수" : "음수"}이면 $f(${x1})=${show(y1!)}$, $f(${x2})=${show(y2!)}$, $f(${x3})=${show(y3!)}$이고 $${diff(y2!, y1!)}:${diff(y3!, y2!)}=${G1}:${G2}$에서 $a=${qText(c.a)}$`;
      });
      return `$a$가 $Y$의 ${PLACES[place]} 원소일 때, ${parts.join("이고, ")}이다.`;
    };
    return {
      branch: ratio(xs)[1] === 1 ? "간격의 비가 정수" : "간격의 비가 분수",
      slots: [listText(xs), `${u}`, `${w}`],
      answer: `$${qText(ans)}$`,
      steps: [
        `일차함수 $f(x)=px+q$에서 $f(${x2})-f(${x1})=${G1}p$, $f(${x3})-f(${x2})=${G2}p$이므로 함숫값의 간격의 비는 $${G1}:${G2}$이다. $p>0$이면 $X$의 원소의 차례대로, $p<0$이면 거꾸로 $Y$의 원소가 대응한다.`,
        line(0),
        line(1),
        line(2),
        `$a$의 값을 큰 것부터 늘어놓으면 ${desc(cs)
          .map((v) => `$${qText(v)}$`)
          .join(", ")}이다.`,
        `따라서 $M=${qText(desc(cs)[2]!)}$, $m=${qText(desc(cs)[3]!)}$이므로 $M-m=${qText(ans)}$이다.`,
      ],
    };
  },
  check([xt, ut, wt]) {
    // 인쇄된 X 와 Y 의 두 수에서 여섯 경우를 다시 풀어 셋째로 큰 값과 셋째로 작은 값의 차를 구한다.
    const [xs, u, w] = read(String(xt), String(ut), String(wt));
    const v = gapOf(cases(xs, u, w));
    need(v !== null && v[1] === 1, "M−m 이 정수가 아니다");
    return res(n(v![0]));
  },
});
