/**
 * 4-11 꼭짓점과 무게중심에 같은 두 문자가 있을 때 (응용 · 단답형 · 그림 없음). 설계 §4(원 #13).
 *
 * 묶음 «무게중심을 거꾸로»: 세 꼭짓점의 좌표의 합이 무게중심의 좌표의 3 배라는 식을 세우는데, 문자 a, b 가 꼭짓점에도
 * 무게중심에도 있다. `drop` 은 3 을 곱하지 않고 세운 풀이의 답이다.
 * 갈래: 무게중심이 (a, b) — 두 식이 문자 하나씩 / 무게중심이 (b, a) — 두 식을 연립한다.
 * 묻는 값은 갈래 1 에서 a − b(ab 는 두 문자의 부호를 함께 잘못 옮겨도 같다), 갈래 2 에서 ab(a + b 는 두 식을 더한 하나로 나온다).
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 3 을 곱하지 않음(`drop`) · 문자를 옮길 때 부호 · (갈래 2) 무게중심의 좌표를 (a, b) 로
 * 읽음.
 *
 * 같은 수: 갈래와 주어진 수 · a, b 의 절댓값의 목록.
 */
import { eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, hashOf, mix, wr } from "./kit";

const KEY = "letters-in-centroid";
/** A(a, p), B(q, b), C(r, s), 무게중심 (a, b) 또는 (b, a) */
type Args = [p: number, q: number, r: number, s: number, form: number];

/** 무게중심이 (u, v) 일 때의 a, b. 없으면 null */
function solve(...[p, q, r, s, form]: Args): { a: number; b: number } | null {
  if (form === 0) {
    // (a + q + r)/3 = a, (p + b + s)/3 = b
    const [a, b] = [(q + r) / 2, (p + s) / 2];
    return Number.isInteger(a) && Number.isInteger(b) ? { a, b } : null;
  }
  // (a + q + r)/3 = b, (p + b + s)/3 = a → a + Q = 3b, b + S = 3a
  const [Q, S] = [q + r, p + s];
  const b = (S + 3 * Q) / 8;
  const a = 3 * b - Q;
  return Number.isInteger(b) ? { a, b } : null;
}
/** 갈래 2 에서 무게중심을 (a, b) 로 읽은 풀이의 ab */
const misread = (...[p, q, r, s]: Args) => {
  const [a, b] = [(q + r) / 2, (p + s) / 2];
  return a * b;
};
function bad(...x: Args): string | false {
  const [p, q, r, s, form] = x;
  const v = solve(...x);
  if (!v) return "a, b 가 정수가 아니다";
  const { a, b } = v;
  return (
    ((a === 0 || b === 0) && "문자의 값이 0 이다") ||
    (Math.abs(a) === Math.abs(b) && "a, b 의 절댓값이 같다") ||
    ([a, b].some((t) => Math.abs(t) > 9) && "문자의 값이 크다") ||
    (form === 1 && misread(...x) === a * b && "(a, b) 로 읽어도 답이 같다") ||
    (new Set([p, q, r, s, a, b].map(Math.abs)).size < 5 &&
      "같은 수가 여럿이다") ||
    // 3 을 곱하지 않으면 a + Q = b, b + S = a — S = −Q 이면 그 풀이로도 식이 어긋나지 않는다(답이 정해지지 않을 뿐).
    (form === 1 &&
      (q + r === 0 || p + s === -(q + r)) &&
      "3 을 곱하지 않은 식이 어긋나지 않는다")
  );
}
const R = [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const p of R)
    for (const q of R)
      for (const r of R)
        for (const s of R) out.push([p, q, r, s, hashOf([p, q, r, s], 2)]);
  return out;
}
const keyOf = (...x: Args) => {
  const v = solve(...x)!;
  return `lic:${x[4]}:${[x[0], x[1], x[2], x[3], v.a, v.b]
    .map(Math.abs)
    .sort((u, w) => u - w)
    .join(",")}`;
};
/** 묻는 값: 갈래 1 은 a − b, 갈래 2 는 ab */
const askOf = (a: number, b: number, form: number) =>
  form === 0 ? a - b : a * b;

export const lettersInCentroid = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "꼭짓점과 무게중심에 같은 문자가 있을 때",
  ability: "reasoning",
  plan: "세 꼭짓점의 x좌표의 합, y좌표의 합이 각각 무게중심의 x좌표, y좌표의 3 배라는 두 식을 세우고, 문자가 양변에 있는 일차방정식(또는 연립방정식)을 푼다.",
  why: "문자가 꼭짓점에도 무게중심에도 있어 식을 정리해야 한다. 무게중심의 좌표에서 a, b 의 자리가 바뀌면 두 식을 연립해야 한다.",
  concepts: [3],
  pre: ["h2-01-03-c2"],
  bundle: "무게중심을 거꾸로",
  prompt: [
    `세 점 $${P("A")}(a, @)$, $${P("B")}(@, b)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심의 좌표가 $(a, b)$일 때, $a-b$의 값을 구하시오.`,
    `세 점 $${P("A")}(a, @)$, $${P("B")}(@, b)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심의 좌표가 $(b, a)$일 때, $ab$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain: "주어진 좌표는 0 이 아닌 -8 ~ 8 의 정수",
    when: "a, b 가 0 이 아닌 정수이고 절댓값이 다르며 9 이하이다(문자를 옮길 때 부호를 잘못 바꾼 풀이가 정답과 다르다). (b, a) 를 (a, b) 로 읽은 풀이가 정답과 다르다.",
    branch: "무게중심이 (a, b) / 무게중심이 (b, a)",
    load: "a, b 의 절댓값 9 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 3 을 곱하지 않으면(세 좌표의 합을 무게중심의 좌표와 같게 놓으면) 문자가 사라지거나 식이 어긋나 a, b 를 구할 수 없다 —
    // 그 풀이가 내는 답은 «구할 수 없다»이다.
    drop: () => "구할 수 없다",
    audit(...x) {
      const [p, q, r, s, form] = x;
      const v = solve(...x)!;
      const G = form === 0 ? [v.a, v.b] : [v.b, v.a];
      if ((v.a + q + r) / 3 !== G[0] || (p + v.b + s) / 3 !== G[1])
        return "구한 a, b 로 무게중심이 맞지 않는다";
      return false;
    },
  },
  make(...x) {
    const [p, q, r, s, form] = x;
    const { a, b } = solve(...x)!;
    const [Q, S] = [q + r, p + s];
    const steps =
      form === 0
        ? [
            "세 꼭짓점의 $x$좌표의 합, $y$좌표의 합은 각각 무게중심의 $x$좌표, $y$좌표의 $3$배이다.",
            `$x$좌표에서 $a+${wr(q)}+${wr(r)}=3a$이므로 $2a=${Q}$, $a=${a}$이다.`,
            `$y$좌표에서 $${p}+b+${wr(s)}=3b$이므로 $2b=${S}$, $b=${b}$이다.`,
            `따라서 $a-b=${a}-${wr(b)}=${a - b}$이다.`,
          ]
        : [
            "세 꼭짓점의 $x$좌표의 합, $y$좌표의 합은 각각 무게중심의 $x$좌표, $y$좌표의 $3$배이다.",
            `$x$좌표에서 $a+${wr(q)}+${wr(r)}=3b$, $y$좌표에서 $${p}+b+${wr(s)}=3a$이다.`,
            `첫 식에서 $a=3b${Q < 0 ? `+${-Q}` : `-${Q}`}$이고, 이것을 둘째 식에 넣으면 $${p}+b+${wr(s)}=3(3b${Q < 0 ? `+${-Q}` : `-${Q}`})$, $8b=${8 * b}$이므로 $b=${b}$이다.`,
            `$a=3\\times ${wr(b)}${Q < 0 ? `+${-Q}` : `-${Q}`}=${a}$이다.`,
            `따라서 $ab=${a}\\times ${wr(b)}=${a * b}$이다.`,
          ];
    return {
      branch: form === 0 ? "무게중심이 (a, b)" : "무게중심이 (b, a)",
      form,
      slots: [p, q, r, s],
      answer: `$${askOf(a, b, form)}$`,
      steps,
    };
  },
  check(slots, form) {
    const [p, q, r, s] = slots.map(int);
    // 다른 길: 무게중심의 좌표를 (u, v) 로 두고 a, b 에 대한 연립일차방정식을 크라메르로 푼다.
    // x: a + (q + r) = 3u, y: b + (p + s) = 3v. 갈래 1: u = a, v = b / 갈래 2: u = b, v = a.
    const [Q, S] = [q + r, p + s];
    let a: number;
    let b: number;
    if (form === 0) {
      // −2a = −Q, −2b = −S
      a = Q / 2;
      b = S / 2;
    } else {
      // a − 3b = −Q, −3a + b = −S → 행렬식 1 − 9 = −8
      a = (-Q - 3 * S) / -8;
      b = (-S - 3 * Q) / -8;
    }
    need(
      Number.isInteger(a) && Number.isInteger(b),
      "a, b 가 정수가 아닙니다.",
    );
    return res(`$${form === 0 ? a - b : a * b}$`, [
      eq("a", n(a)),
      eq("b", n(b)),
    ]);
  },
});
