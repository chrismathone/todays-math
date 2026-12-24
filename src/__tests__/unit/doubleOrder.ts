/**
 * 겹부등식의 두 끝의 차례(2026-12-24 독립 검토 — 공통 결정 나). «4<x<3»처럼 왼쪽 끝이 오른쪽 끝보다 크면 그런 x가
 * 없다. 두 등호가 다 있으면 같아도 된다(그 한 값). 발문 · 해설 · 보기 · 채점 기준의 모든 글에서 찾는다.
 */
const NUM = String.raw`-?(?:\\dfrac\{\d+\}\{\d+\}|\d+)`;
// 끝의 수는 분수의 분모 · 분자 안(앞이 «{»), 곱의 앞(뒤가 «(» · «\»), 소수의 한 토막, 식의 끝 항(앞이 «+» · «-»
// — «-3a+6<…» 은 왼쪽 끝이 6이 아니다)이 아니어야 한다. 가운데는 연립의 줄바꿈 «\\»를 넘지 않는다.
const DOUBLE = new RegExp(
  String.raw`(?<![\w}{^.+\-])(${NUM})\s*(<|\\le)\s*((?:(?!\\\\)[^<>$=])+?)\s*(<|\\le)\s*(${NUM})(?![\w{^(.\\])`,
  "g",
);
const value = (t: string) => {
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  return f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(t);
};
/** 글에서 차례가 어긋난 겹부등식을 모두 돌려준다. */
export function badDoubles(text: string): string[] {
  const out: string[] = [];
  for (const seg of text.match(/\$[^$]*\$/g) ?? []) {
    for (const m of seg.matchAll(DOUBLE)) {
      const [, lo, r1, , r2, hi] = m;
      const [a, b] = [value(lo), value(hi)];
      const closed = r1 === "\\le" && r2 === "\\le";
      if (a > b || (a === b && !closed)) out.push(m[0]);
    }
  }
  return out;
}
/** 문항 하나의 모든 글 */
export function allText(d: {
  content: string;
  solution?: string | null;
  answer?: string | null;
  choices?: unknown;
  rubric?: unknown;
}): string {
  return JSON.stringify([
    d.content,
    d.solution ?? "",
    d.answer ?? "",
    d.choices ?? null,
    d.rubric ?? null,
  ]).replace(/\\\\/g, "\\");
}
