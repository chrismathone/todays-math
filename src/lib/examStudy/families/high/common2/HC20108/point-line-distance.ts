/**
 * 8-1 점과 직선 사이의 거리 (기본 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «거리의 공식». 판단 하나: 직선을 ax+by+c=0 으로 모은 뒤 |ax₁+by₁+c|/√(a²+b²).
 * 갈래: 직선이 일반형 / y=mx+n 꼴(한쪽으로 모을 때 상수항의 부호가 갈린다).
 * 막을 오해: 분모의 제곱근을 빠뜨림(⑤) — 모든 문항에서 그 값이 정답과 다르고 보기에 든다. 상수항의 부호(③) · 점의 x, y 를
 * 맞바꿔 넣음 · 상수항을 더하지 않음도 보기에 둔다. 정답이 근호의 꼴이면 같은 근호의 꼴인 오답이 둘 이상이다(꼴만으로 지워지지
 * 않게).
 * 같은 수: 법선의 방향과 |ax₁+by₁+c|(`pnKey` — 평행이동 · 대칭 · 식의 배수를 지운다). 차시 전체에서 함께 돌린다.
 */
import { res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  DIST_NORMALS,
  SLIP,
  signSlips,
  close,
  dist,
  distChain,
  ft,
  lineText,
  norm,
  overRoot,
  pick,
  pnKey,
  poly,
  rad,
  radVal,
  sameRad,
  scrub,
  span,
  loose,
  tidy,
  type Line,
  type Rad,
} from "./kit";
import { lineOf, num, qdist } from "./read";

const KEY = "point-line-distance";
/** form 0: ax+by+c=0 · form 1: y=mx+n (a=m, b=-1, c=n) */
type Args = [form: number, a: number, b: number, c: number, px: number, py: number];
const BRANCH = ["직선이 일반형", "직선이 y=mx+n 꼴"] as const;
const SLOPES = [2, -2, 3, -3, 1 / 2, -1 / 2, 1 / 3, -1 / 3];

function solve(...[form, a, b, c, px, py]: Args) {
  const raw: Line = [a, b, c];
  const L = norm(raw);
  const P: Pt = [px, py];
  const d = dist(L, P);
  const S = d.S;
  const at = (l: Line, p: Pt) => l[0] * p[0] + l[1] * p[1] + l[2];
  // 오답: ③ 상수항의 부호 · 점의 x, y 를 맞바꿈 · 상수항을 더하지 않음 · ⑤ 제곱근을 빠뜨림 · ⑤ |a|+|b|
  const flipLine: Line = form ? norm(SLIP.constSign(a, c)) : [L[0], L[1], -L[2]];
  const wrongs: { r: Rad; why: string }[] = [
    {
      r: overRoot(Math.abs(at(flipLine, P)), S),
      why: form
        ? `직선을 $${lineText(flipLine)}=0$으로 모아 상수항의 부호를 틀리고 공식에 넣었다.`
        : `상수항의 부호를 바꾸어 직선 $${lineText(flipLine)}=0$에 점을 넣어 계산했다.`,
    },
    {
      r: overRoot(Math.abs(at(L, [py, px])), S),
      why: `점의 $x$좌표와 $y$좌표를 맞바꾸어 $(${ft(py)}, ${ft(px)})$을 넣었다.`,
    },
    {
      r: overRoot(Math.abs(L[0] * px + L[1] * py), S),
      why: `$${lineText(L)}=0$에 점을 넣을 때 상수항 $${ft(L[2])}$를 더하지 않았다.`,
    },
    {
      r: SLIP.noRoot(d.N, S),
      why: `분모의 $\\sqrt{${S}}$ 대신 $${S}$로 나누었다.`,
    },
    {
      r: SLIP.absSum(d.N, L),
      why: `분모를 $\\sqrt{${S}}$ 대신 두 계수의 절댓값의 합 $${Math.abs(L[0]) + Math.abs(L[1])}$로 놓았다.`,
    },
  ];
  return { L, P, d, S, wrongs, flipLine };
}

/** 앞에서부터 서로 다르고 정답과 다른 오답 넷 */
function chosen(s: ReturnType<typeof solve>) {
  const seen: Rad[] = [s.d];
  const out: { r: Rad; why: string }[] = [];
  for (const w of s.wrongs) {
    if (close(w.r.c, 0) || seen.some((v) => sameRad(v, w.r))) continue;
    seen.push(w.r);
    out.push(w);
    if (out.length === 4) break;
  }
  return out;
}

function bad(...a: Args): string | false {
  const s = solve(...a);
  const { d, P } = s;
  if (close(d.c, 0)) return "점이 직선 위에 있다";
  if (!tidy(d)) return "거리의 꼴이 깔끔하지 않다";
  if (close(P[0], P[1])) return "점의 두 좌표가 같아 맞바꾸어도 같다";
  const four = chosen(s);
  if (four.length < 4) return "서로 다른 오답이 넷이 안 된다";
  if (four.some((w) => !loose(w.r))) return "오답의 꼴이 깔끔하지 않다";
  if (d.s !== 1 && four.filter((w) => w.r.s === d.s).length < 2)
    return "정답과 근호의 꼴이 같은 오답이 둘보다 적다";
  if (sameRad(SLIP.noRoot(d.N, s.S), d)) return "제곱근을 빠뜨려도 정답이다";
  if (signSlips(s.L, P).some((r) => sameRad(r, d)))
    return "계수나 좌표 하나의 부호를 바꾸어도 정답이다";
  if (radVal(d) > 9) return "거리가 크다";
  return false;
}

function* candidates(): Generator<Args> {
  const C = span(-9, 9).filter((c) => c);
  const XY = span(-5, 5);
  for (const [a, b] of DIST_NORMALS)
    for (const c of C)
      for (const px of XY)
        for (const py of XY) yield [0, a, b, c, px, py];
}
function* slopeForms(): Generator<Args> {
  const C = span(-6, 6).filter((c) => c);
  const XY = span(-5, 5);
  for (const m of SLOPES)
    for (const n of C)
      for (const px of XY) for (const py of XY) yield [1, m, -1, n, px, py];
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= [
    ...pick([...candidates()].filter((a) => !bad(...a)), `${KEY}:일반형`, 1500),
    ...pick([...slopeForms()].filter((a) => !bad(...a)), `${KEY}:기울기`, 1500),
  ]);

export const pointLineDistance = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "점과 직선 사이의 거리",
  ability: "calculation",
  plan: "직선의 방정식을 한쪽으로 모은 뒤 점의 좌표를 넣은 값의 절댓값을 x, y 의 계수의 제곱의 합의 제곱근으로 나누고, 분모를 유리화한다.",
  why: "점과 직선 사이의 거리의 공식을 한 번 쓴다. 직선이 y=mx+n 꼴이면 먼저 한쪽으로 모아야 한다.",
  concepts: [1],
  pre: [],
  bundle: "거리의 공식",
  prompt: [
    `점 $(@, @)$과 직선 $@=0$ 사이의 거리는?`,
    `점 $(@, @)$과 직선 $y=@$ 사이의 거리는?`,
  ],
  args: [],
  more: {
    domain:
      "직선의 법선은 a²+b² 가 2 · 5 · 10 · 13 · 25 · 169 인 서로소 정수, 상수항 절댓값 9 이하. y=mx+n 꼴은 m 이 ±2 · ±3 · ±1/2 · ±1/3, n 은 절댓값 6 이하. 점의 좌표는 -5 ~ 5 의 정수",
    when: "점은 직선 위에 있지 않고 두 좌표가 다르다(맞바꾼 점이 같은 점이 되지 않게). 서로 다른 오답 넷이 실제 잘못에서 나온다.",
    branch: BRANCH.join(" / "),
    load: "거리는 p√s/t 꼴(s 는 1 · 2 · 5 · 10 · 13, t 는 10 이하) · 9 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const s = solve(...a);
      return [`L:${lineText(s.L)}`, `d:${rad(s.d)}`];
    },
    same: (...a) => {
      const s = solve(...a);
      return [pnKey(s.L, s.P)];
    },
    count: 10,
    drop: (...a) => {
      const s = solve(...a);
      return `$${rad(SLIP.noRoot(s.d.N, s.S))}$`;
    },
    audit(...a) {
      const [form, A, B, C, px, py] = a;
      const s = solve(...a);
      // 다른 길: 정규화하지 않은 계수로 다시 구한다(y=mx+n 은 mx−y+n=0 그대로).
      const raw: Line = form ? [A, -1, C] : [A, B, C];
      const v = Math.abs(raw[0] * px + raw[1] * py + raw[2]);
      const r = Math.sqrt(raw[0] ** 2 + raw[1] ** 2);
      if (!close(v / r, radVal(s.d))) return "정답을 다른 길로 구한 값과 다르다";
      // 오답 설명대로 다시: 맞바꾼 점 · 상수항을 빼고 · 제곱근 없이
      const again = [
        Math.abs(raw[0] * py + raw[1] * px + raw[2]) / r,
        Math.abs(raw[0] * px + raw[1] * py) / r,
      ];
      if (!close(again[0], radVal(s.wrongs[1].r)) || !close(again[1], radVal(s.wrongs[2].r)))
        return "오답 설명대로 다시 구한 값이 보기와 다르다";
      return false;
    },
  },
  make(...a) {
    const s = solve(...a);
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [form, A, , C, px, py] = a;
    const { L, P, d } = s;
    const wrong: Wrong[] = chosen(s).map((w) => [`$${rad(w.r)}$`, w.why]);
    const lineSlot = form
      ? poly([
          [A, "x"],
          [C, ""],
        ])
      : lineText(L);
    const steps = [
      ...(form
        ? [
            `직선 $y=${lineSlot}$을 한쪽으로 모으면 $${lineText(L)}=0$이다.`,
          ]
        : []),
      `점 $(${ft(px)}, ${ft(py)})$과 직선 $${lineText(L)}=0$ 사이의 거리는 $${distChain(L, P)}$이다.`,
    ];
    return scrub({
      branch: BRANCH[form],
      form,
      slots: [ft(px), ft(py), lineSlot],
      answer: `$${rad(d)}$`,
      wrong,
      steps,
    });
  },
  check([px, py, l], form) {
    const L = form ? lineOf(`${l}-y`) : lineOf(l);
    return res(qdist(L, [num(px), num(py)]));
  },
});
