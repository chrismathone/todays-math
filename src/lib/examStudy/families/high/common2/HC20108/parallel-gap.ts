/**
 * 8-12 평행한 두 직선 사이의 거리 (기본 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «평행한 두 직선». 판단 하나: 한 직선 위의 한 점을 골라 다른 직선까지의 거리를 재거나, x, y 의 계수를 맞춘 뒤
 * |c−c'|/√(a²+b²).
 * 갈래: 두 직선의 x, y 의 계수가 같음 / 한 직선이 다른 직선의 배수(계수를 맞춰야 한다).
 * 막을 오해: 계수를 맞추지 않음(④) — 배수 갈래에서 그 값이 보기에 들고 정답과 다르다. 계수가 같은 갈래는 근호의 꼴로 지워지지
 * 않게 a²+b² 가 제곱수(25 · 169)인 것만 쓴다(보기가 모두 유리수).
 * 같은 수: `gapKey`(법선의 방향과 계수를 맞춘 상수항의 차) — 8-13 · 8-14 · 8-15 와 함께.
 */
import { res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  DIST_NORMALS,
  SLIP,
  close,
  ft,

  gapKey,
  lineText,
  overChain,
  overRoot,
  pick,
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
import { lineOf, qgap } from "./read";

const KEY = "parallel-gap";
/** 첫 직선 ax+by+c=0, 둘째 직선 t(ax+by)+e=0 */
type Args = [a: number, b: number, c: number, t: number, e: number];
const BRANCH = ["계수가 같음", "배수"] as const;

function solve(...[a, b, c, t, e]: Args) {
  const L1: Line = [a, b, c];
  const L2: Line = [t * a, t * b, e];
  if (close(c * t, e)) return null; // 두 직선이 겹친다
  // 계수를 맞춘 거리 |c − e/t|/√(a²+b²)
  const g = overRoot(Math.abs(c - e / t), a * a + b * b);
  const S = a * a + b * b;
  const ec = e / t; // 계수를 맞춘 둘째 직선의 상수항
  const wrongs: { r: Rad; why: string }[] = [];
  if (t !== 1) {
    wrongs.push({
      r: SLIP.noMatch(L1, L2) ?? { c: 0, s: 1 },
      why: `계수를 맞추지 않고 상수항의 차 $|${ft(c)}-${wr(e)}|=${ft(Math.abs(c - e))}$을 $\\sqrt{${S}}$로 나누었다.`,
    });
    wrongs.push({
      r: overRoot(Math.abs(t * c - e), S),
      why: `첫째 직선의 양변에 $${ft(t)}$를 곱해 상수항을 맞춘 $|${ft(t * c)}-${wr(e)}|$을 $\\sqrt{${S}}$로 나누었다(분모는 $\\sqrt{${t * t * S}}$이어야 한다).`,
    });
  }
  wrongs.push({
    r: overRoot(Math.abs(c + ec), S),
    why: `상수항의 차 대신 합 $|${ft(c)}+${wr(ec)}|$을 썼다.`,
  });
  wrongs.push({
    r: SLIP.noRoot(c - ec, S),
    why: `분모의 $\\sqrt{${S}}$ 대신 $${S}$로 나누었다.`,
  });
  wrongs.push({
    r: { c: Math.abs(c - ec), s: 1 },
    why: `상수항의 차 $${ft(Math.abs(c - ec))}$을 그대로 거리로 보았다.`,
  });
  wrongs.push({
    r: SLIP.absSum(c - ec, L1),
    why: `분모를 두 계수의 절댓값의 합 $${Math.abs(a) + Math.abs(b)}$로 놓았다.`,
  });
  return { L1, L2, g, S, ec, wrongs };
}
const wr = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));

function chosen(s: NonNullable<ReturnType<typeof solve>>) {
  const seen: Rad[] = [s.g];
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
  const [A, B, c, t, e] = a;
  const s = solve(...a);
  if (!s) return "두 직선이 겹친다";
  const S = A * A + B * B;
  if (t === 1 && Math.round(Math.sqrt(S)) ** 2 !== S) return "계수가 같은 갈래는 a²+b² 가 제곱수인 것만";
  if (!tidy(s.g) || radVal(s.g) > 9) return "거리가 깔끔하지 않거나 크다";
  if (t !== 1 && Number.isInteger(e / t)) return "둘째 직선이 나누어떨어져 계수를 바로 맞출 수 있다";
  const four = chosen(s);
  if (four.length < 4 || four.some((w) => !loose(w.r))) return "서로 다른 오답 넷이 깔끔하지 않다";
  if (s.g.s !== 1 && four.filter((w) => w.r.s === s.g.s).length < 2)
    return "정답과 근호의 꼴이 같은 오답이 둘보다 적다";
  if (c * e > 0 && t === 1 && Math.abs(c) === Math.abs(e)) return "상수항이 같다";
  return false;
}

function* candidates(): Generator<Args> {
  const C = span(-9, 9).filter((v) => v);
  for (const [a, b] of DIST_NORMALS)
    for (const c of C)
      for (const t of [1, 2, 3])
        for (const e of span(-15, 15).filter((v) => v)) yield [a, b, c, t, e];
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [
    ...pick(ok.filter((a) => a[3] === 1), `${KEY}:같음`, 1500),
    ...pick(ok.filter((a) => a[3] !== 1), `${KEY}:배수`, 1500),
  ]);
};

export const parallelGap = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "평행한 두 직선 사이의 거리",
  ability: "calculation",
  plan: "두 직선의 x, y 의 계수를 같게 맞춘 뒤 상수항의 차의 절댓값을 계수의 제곱의 합의 제곱근으로 나누거나, 한 직선 위의 한 점과 다른 직선 사이의 거리를 구한다.",
  why: "평행한 두 직선 사이의 거리를 한 번 구한다. 한 직선이 다른 직선의 배수 꼴이면 계수를 먼저 맞춘다.",
  concepts: [2],
  pre: [],
  bundle: "평행한 두 직선",
  prompt: `평행한 두 직선 $@=0$, $@=0$ 사이의 거리는?`,
  args: [],
  more: {
    domain:
      "첫 직선의 법선은 a²+b² 가 2 · 5 · 10 · 13 · 25 · 169 인 서로소 정수, 상수항 -9 ~ 9. 둘째 직선은 x, y 의 계수가 첫 직선의 1 · 2 · 3 배, 상수항 -15 ~ 15",
    when: "두 직선은 겹치지 않는다. 배수 갈래는 둘째 직선의 상수항이 그 배수로 나누어떨어지지 않는다(계수를 맞추는 판단이 남게).",
    branch: BRANCH.join(" / "),
    load: "거리는 p√s/t 꼴(t 는 10 이하) · 9 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`g:${lineText(solve(...a)!.L1)}|${lineText(solve(...a)!.L2)}`],
    same: (...a) => {
      const s = solve(...a)!;
      return [gapKey(s.L1, s.L2)];
    },
    count: 10,
    drop: (...a) => {
      const s = solve(...a)!;
      const nm = SLIP.noMatch(s.L1, s.L2);
      // 계수가 같은 갈래는 맞출 것이 없다 — 제곱근을 빠뜨린 값
      return `$${rad(a[3] === 1 || !nm ? SLIP.noRoot(a[2] - s.ec, s.S) : nm)}$`;
    },
    audit(...a) {
      const [A, B, c, t, e] = a;
      const s = solve(...a)!;
      // 다른 길: 첫 직선 위의 한 점을 골라 둘째 직선까지의 거리
      const p = close(B, 0) ? [-c / A, 0] : [0, -c / B];
      const v = Math.abs(t * A * p[0] + t * B * p[1] + e) / Math.sqrt(t * t * (A * A + B * B));
      if (!close(v, radVal(s.g))) return "한 점을 골라 잰 거리와 다르다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [, , c, t] = a;
    const s = solve(...a)!;
    const wrong: Wrong[] = chosen(s).map((w) => [`$${rad(w.r)}$`, w.why]);
    const steps = [
      ...(t !== 1
        ? [
            `직선 $${lineText(s.L2)}=0$의 양변을 $${ft(t)}$로 나누면 $${lineText([s.L1[0], s.L1[1], s.ec])}=0$이다.`,
          ]
        : []),
      `두 직선 $${lineText([s.L1[0], s.L1[1], c])}=0$, $${lineText([s.L1[0], s.L1[1], s.ec])}=0$ 사이의 거리는 $\\dfrac{|${ft(c)}-${wr(s.ec)}|}{\\sqrt{${s.S}}}=${overChain(c - s.ec, s.S)}$이다.`,
    ];
    return scrub({
      branch: BRANCH[t === 1 ? 0 : 1],
      slots: [lineText(s.L1), lineText(s.L2)],
      answer: `$${rad(s.g)}$`,
      wrong,
      steps,
    });
  },
  check([l1, l2]) {
    return res(qgap(lineOf(l1), lineOf(l2)));
  },
});
