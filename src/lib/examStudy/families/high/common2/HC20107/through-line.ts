/**
 * 7-2 · 7-3 이 함께 쓰는 틀: 점 (p, q) 를 지나고 직선 ax+by+c=0 에 평행(수직)한 직선의 절편.
 *
 * - 평행: 기울기 m=-a/b 를 옮긴다. 막을 오해 — 기울기를 a/b 로(부호).
 * - 수직: 기울기 -1/m=b/a. 막을 오해 — 역수만 하고 부호를 바꾸지 않음(-b/a).
 * 묻는 것(form): 0 y절편 · 1 x절편.
 * 같은 수: 묻는 절편이 놓인 축을 지키는 대칭(y절편이면 x → -x, x절편이면 y → -y)과 배수를 지운 열쇠(머리 `th:`).
 * 주어진 직선의 상수항 c 는 기울기를 바꾸지 않는다 — 점이 그 직선 위에 있지 않게만 거른다(평행에서 일치를 막는다).
 */
import { int, n, need, res } from "../../check";
import type { HighCase } from "../../spec";
import { sgn } from "../../mp";
import { type R, P, div, fr, frw, isInt, lineTex, mul, norm, r, same, sub, xy, yForm } from "./kit";

export type ThroughArgs = [form: number, p: number, q: number, a: number, b: number, c: number];
export type Kind = "평행" | "수직";

/** 기울기와 지나는 점에서 절편: y절편 q − m p · x절편 p − q/m */
const icept = (form: number, m: R, p: number, q: number): R | null =>
  form === 0 ? sub(r(q), mul(m, r(p))) : m[0] === 0 ? null : sub(r(p), div(r(q), m));

export function partsOf(kind: Kind, ...x: ThroughArgs) {
  const [form, p, q, a, b] = x;
  const given = r(-a, b);
  const m = kind === "평행" ? given : div(r(-1), given);
  const ans = icept(form, m, p, q);
  // 막을 오해와 흔한 오류
  const slip = kind === "평행" ? r(a, b) : r(-b, a); // 평행: 부호 · 수직: 역수만
  const other = kind === "평행" ? r(b, a) : given; // 평행: 수직 기울기로 · 수직: 기울기를 그대로(평행으로)
  const wrongs = [slip, other, kind === "평행" ? r(-b, a) : r(a, b)].map((s) => icept(form, s, p, q));
  return { form, p, q, a, b, given, m, ans, wrongs };
}

export function keyOf(...x: ThroughArgs) {
  const [form, p, q, a, b, c] = x;
  const [na, nb, nc] = norm([a, b, c]);
  // y절편은 x → −x(a, p 의 부호), x절편은 y → −y(b, q 의 부호)로 같다
  const pairs =
    form === 0
      ? [
          [p, q, na, nb, nc],
          [-p, q, ...norm([-na, nb, nc])],
        ]
      : [
          [p, q, na, nb, nc],
          [p, -q, ...norm([na, -nb, nc])],
        ];
  return `th:${form}:${pairs.map((t) => t.join(",")).sort()[0]}`;
}

export function each(): ThroughArgs[] {
  const out: ThroughArgs[] = [];
  const S = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
  for (const form of [0, 1])
    for (const p of S)
      for (const q of S)
        for (const a of [1, 2, 3, 4, 5])
          for (const b of S) for (const c of [-6, -4, -3, -2, -1, 1, 2, 3, 5, 6]) out.push([form, p, q, a, b, c]);
  return out;
}

export function testOf(kind: Kind, ...x: ThroughArgs): string | false {
  const [, p, q, a, b, c] = x;
  const s = partsOf(kind, ...x);
  if (norm([a, b, c]).join() !== [a, b, c].join()) return "계수가 서로소인 정수가 아니다";
  if (Math.abs(a) === Math.abs(b)) return "기울기가 ±1 이다(부호 · 역수의 오해가 같은 값)";
  if (a * p + b * q + c === 0) return "점이 주어진 직선 위에 있다";
  if (!s.ans) return "절편이 없다";
  if (s.ans[0] === 0) return "절편이 0 이다";
  if (s.ans[1] > 6 || Math.abs(s.ans[0]) > 40) return "답이 크다";
  if (s.wrongs.some((w) => !w || same(w, s.ans!))) return "흔한 오류의 답이 정답과 같다";
  // 주어진 직선의 같은 절편(점을 안 쓴 답)
  const own = s.form === 0 ? r(-c, b) : r(-c, a);
  if (same(own, s.ans)) return "주어진 직선의 절편이 정답과 같다";
  return false;
}

export function make(kind: Kind, ...x: ThroughArgs): HighCase {
  const [form, p, q, a, b, c] = x;
  const s = partsOf(kind, ...x);
  const yInt = sub(r(q), mul(s.m, r(p)));
  const line = yForm(s.m, yInt);
  const steps = [
    `직선 $${lineTex([a, b, c])}$에서 $${yForm(s.given, r(-c, b))}$이므로 기울기는 $${fr(s.given)}$이다.`,
    kind === "평행"
      ? `평행한 두 직선의 기울기는 같으므로 구하는 직선의 기울기는 $${fr(s.m)}$이다.`
      : `수직인 두 직선의 기울기의 곱은 $-1$이므로 구하는 직선의 기울기를 $m$이라 하면 $${frw(s.given)}\\times m=-1$에서 $m=${fr(s.m)}$이다.`,
    `점 $${P("A")}${xy(p, q)}$를 지나므로 $y${sgn(-q)}=${fr(s.m)}(x${sgn(-p)})$, 곧 $${line}$이다.`,
    form === 0
      ? `따라서 구하는 직선의 $y$절편은 $${fr(s.ans!)}$이다.`
      : `$y=0$을 넣으면 $${fr(s.m)}x=${fr(r(-yInt[0], yInt[1]))}$에서 $x=${fr(s.ans!)}$이므로 구하는 직선의 $x$절편은 $${fr(s.ans!)}$이다.`,
  ];
  return {
    branch: `${isInt(s.m) ? "기울기 정수" : "기울기 분수"} · ${form === 0 ? "y절편" : "x절편"}`,
    form,
    slots: [p, q, a, b, c],
    answer: `$${fr(s.ans!)}$`,
    steps,
  };
}

export function checkOf(kind: Kind, form: number, slots: readonly unknown[]) {
  const [p, q, a, b, c] = (slots as string[]).map(int);
  need(b !== 0 && a !== 0, "기울기가 없거나 0 입니다.");
  need(a! * p! + b! * q! + c! !== 0, "점이 주어진 직선 위에 있습니다.");
  // 다른 길: 평행이면 ax+by+d=0, 수직이면 bx−ay+d=0 꼴로 놓고 점을 넣어 d 를 구한 뒤 절편을 읽는다
  const [u, v] = kind === "평행" ? [a!, b!] : [b!, -a!];
  const d = -(u * p! + v * q!);
  const ans = form === 0 ? r(-d, v) : r(-d, u);
  const given = r(-a!, b!);
  const m = kind === "평행" ? given : r(b!, a!);
  return res(n(ans[0], ans[1]), [n(given[0], given[1])], [n(m[0], m[1])]);
}
