/**
 * 10-1 표준형의 중심과 반지름 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: (x−a)²+(y−b)²=k 를 읽어 중심 (a, b) · 반지름 √k. 같은 판단이 흔들리는 글의 꼴 셋을 함께 낸다 —
 * 꼴 0 «(x−a)²+(y−b)²=r²» · 꼴 1 «(a−x)²+(y−b)²=r²»(괄호 안의 차례가 바뀜 — 제곱하면 같다) ·
 * 꼴 2 «m(x−a)²+m(y−b)²=mr²»(양변을 m 으로 나누어야 반지름이 나온다, m = 4 · 9).
 * 묻는 것: 중심 (a, b) · 반지름 r 일 때 a+b+r 또는 a+b−r(뺄셈 물음이 있어야 반지름의 실수가 정답보다 작은 보기가 되어 ⑤ 자리가 난다).
 * 핵심 실수(실수대로 끝까지 셈한 값이 보기 · `audit` 이 인쇄된 수로 다시 셈해 견준다): ① 괄호 안의 수 그대로 중심으로
 * ② 반지름 대신 우변 ③ 지름을 더함 ④ 꼴 1 에서 (a−x) 의 a 의 부호를 바꿈 ⑤ 꼴 2 에서 나누지 않고 우변의 제곱근 ⑥ 한 좌표만 부호를 바꿈.
 * 같은 원 열쇠는 차시 전체(10-2 · 10-3 · 10-4)와 함께 본다: (|a|, |b|, r²) — 총괄 ⑽.
 * 검산은 인쇄된 등식을 다시 읽어 x², y² 의 계수로 나누고 중심과 r² 을 정확한 유리수로 구한다.
 */
import { E, Q, coefOf, n, need, put, q, res, same, val } from "../../check";
import { spec, type Wrong } from "../../spec";
import { circleKey, ft, pick, pt, qroot, scrub, span, sqText } from "./kit";

const KEY = "standard-form-center-radius";
/** 중심 (h, k) · 반지름 r · 꼴(0 · 1 · 2 · 3 — 3 은 꼴 2 의 m = 9) · 정답의 자리 */
type Args = [
  h: number,
  k: number,
  r: number,
  form: number,
  ask: number,
  pos: number,
];
/** 물음 0 = a+b+r · 1 = a+b−r */
const sgOf = (ask: number) => (ask ? -1 : 1);
const BRANCH = [
  "괄호 안이 x−a 꼴",
  "괄호 안의 차례가 바뀜",
  "양변에 같은 수가 곱해짐",
] as const;
const mOf = (form: number) => (form === 2 ? 4 : form === 3 ? 9 : 1);
const branchOf = (form: number) => Math.min(form, 2);

/** 인쇄할 등식 */
function equation(h: number, k: number, r: number, form: number): string {
  const m = mOf(form);
  const xs = form === 1 ? `(${ft(h)}-x)^{2}` : sqText("x", h);
  const lead = m === 1 ? "" : `${m}`;
  return `${lead}${xs}+${lead}${sqText("y", k)}=${ft(m * r * r)}`;
}

/** 핵심 실수의 후보(값 · 까닭) — 앞의 것을 먼저 쓴다 */
function slips(h: number, k: number, r: number, form: number, ask: number) {
  const m = mOf(form);
  const sg = sgOf(ask);
  const R = m * r * r;
  const out: { v: number; why: string }[] = [];
  if (form === 1)
    out.push({
      v: -h + k + sg * r,
      why: `$(${ft(h)}-x)^{2}$에서 중심의 $x$좌표를 $${ft(-h)}$로 읽었다.`,
    });
  if (m > 1)
    out.push({
      v: h + k + sg * Math.sqrt(R),
      why: `양변을 $${m}$로 나누지 않고 우변의 제곱근을 반지름의 길이로 보았다.`,
    });
  if (form !== 1)
    out.push({
      v: -h - k + sg * r,
      why: `중심의 좌표를 괄호 안의 수 그대로 $${pt(-h, -k)}$로 읽었다.`,
    });
  out.push(
    {
      v: h + k + sg * r * r,
      why: `반지름의 길이 대신 반지름의 길이의 제곱을 더했다.`,
    },
    {
      v: h + k + sg * 2 * r,
      why: `반지름의 길이 대신 지름의 길이를 더했다.`,
    },
    {
      v: h - k + sg * r,
      why: `중심의 $y$좌표만 부호를 바꾸어 $${pt(h, -k)}$로 읽었다.`,
    },
  );
  if (form !== 1)
    out.push({
      v: -h + k + sg * r,
      why: `중심의 $x$좌표만 부호를 바꾸어 $${pt(-h, k)}$로 읽었다.`,
    });
  return out;
}

/** 정답보다 작은 오답이 pos 개가 되게 후보에서 앞의 것부터 고른다 */
function chosen(answer: number, list: ReturnType<typeof slips>, pos: number) {
  const seen = new Set([answer]);
  const uniq = list.filter((w) => !seen.has(w.v) && (seen.add(w.v), true));
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...[h, k, r, form, ask, pos]: Args) {
  const answer = h + k + sgOf(ask) * r;
  return { answer, wrongs: chosen(answer, slips(h, k, r, form, ask), pos) };
}

function bad(...a: Args): string | false {
  const [h, k, , form] = a;
  if (!h && !k) return "중심이 원점";
  if (form === 1 && h <= 0) return "괄호 안의 차례를 바꿀 양수 x좌표가 없음";
  if (!solve(...a).wrongs)
    return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  return false;
}

/** 정답의 자리 · 부호 · 꼴이 차례로 돌게 늘어놓는다(⑤ 부터) */
function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [true, false].flatMap((neg) =>
      [0, 1, 2].map((b) =>
        list.filter(
          (a) =>
            a[5] === p &&
            a[0] + a[1] + sgOf(a[4]) * a[2] < 0 === neg &&
            branchOf(a[3]) === b,
        ),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= byPlace(
    pick(
      span(-6, 6).flatMap((h) =>
        span(-6, 6).flatMap((k) =>
          span(2, 6).flatMap((r) =>
            span(0, 3).flatMap((form) =>
              span(0, 1).flatMap((ask) =>
                span(0, 4)
                  .map((pos): Args => [h, k, r, form, ask, pos])
                  .filter((a) => !bad(...a)),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      4000,
    ),
  ));

/* ── 검산 쪽: 인쇄된 등식을 다시 읽는다 ─────────────────────────────── */
const fq = (v: Q) => (v.d === BigInt(1) ? `${v.n}` : `\\dfrac{${v.n}}{${v.d}}`);
const qt = (v: Q) => (v.n < BigInt(0) ? `(${fq(v)})` : fq(v));
function readEquation(text: string) {
  const [l, r] = text.split("=");
  need(!!l && !!r, "등식이 아닙니다.");
  const s = E(`${l}-(${r})`);
  const at = (x: number, y: number) => val(put(put(s, "x", x), "y", y));
  const c0 = at(0, 0);
  const m = at(1, 0)
    .add(at(-1, 0))
    .sub(c0.mul(q(2)))
    .mul(q(1, 2));
  need(m.cmp(q(0)) > 0, "x² 의 계수가 양수가 아닙니다.");
  const A = coefOf(s, "x");
  const B = coefOf(s, "y");
  need(
    same(s, E(`${qt(m)}x^{2}+${qt(m)}y^{2}+${qt(A)}x+${qt(B)}y+${qt(c0)}`)),
    "m(x²+y²)+Ax+By+C 꼴이 아닙니다.",
  );
  const inv = new Q(m.d, m.n);
  const a = A.mul(inv).mul(q(-1, 2));
  const b = B.mul(inv).mul(q(-1, 2));
  const r2 = a.mul(a).add(b.mul(b)).sub(c0.mul(inv));
  need(r2.cmp(q(0)) > 0, "원이 아닙니다.");
  return { a, b, r2, m };
}

export const standardCenter = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "표준형에서 원의 중심과 반지름",
  ability: "calculation",
  plan: "등식을 (x−a)²+(y−b)²=r² 꼴로 맞춘 뒤(양변에 곱해진 수가 있으면 나누고, 괄호 안의 차례는 제곱하면 같으므로 바꾸어) 중심 (a, b) 와 반지름 r 을 읽는다.",
  why: "중심은 괄호 안의 수의 부호를 바꾼 것이고 반지름은 우변의 제곱근이다 — 우변이 r² 이 되도록 먼저 맞추어야 한다.",
  concepts: [1],
  pre: [],
  bundle: "V",
  prompt: [
    `원 $@$의 중심의 좌표를 $(a, b)$, 반지름의 길이를 $r$라 할 때, $a+b+r$의 값은?`,
    `원 $@$의 중심의 좌표를 $(a, b)$, 반지름의 길이를 $r$라 할 때, $a+b-r$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "중심의 두 좌표는 -6 ~ 6 의 정수(원점 제외), 반지름은 2 ~ 6 의 정수 · 꼴 넷(기본 · 괄호 안의 차례 바뀜 · 양변에 4 · 9 가 곱해짐)",
    when: "핵심 실수 넷의 값이 정답과도, 서로도 다르고, 정답보다 작은 것이 pos 개다(정답의 자리를 고르게).",
    branch: BRANCH.join(" / "),
    load: "표준형 읽기 한 번(꼴 2 는 나눗셈 한 번)",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}`,
    same: (h, k, r) => [circleKey(h, k, r * r)],
    count: 10,
    audit(...a) {
      const [h, k, r, form, ask] = a;
      const sg = sgOf(ask);
      const s = solve(...a);
      // 다른 길: 인쇄된 등식을 검산 쪽 읽기로 다시 읽는다
      const e = readEquation(equation(h, k, r, form));
      const rr = qroot(e.r2);
      const ans = ask ? e.a.add(e.b).sub(rr) : e.a.add(e.b).add(rr);
      if (!(ans.d === BigInt(1) && Number(ans.n) === s.answer))
        return "정답을 다른 길로 구한 값과 다르다";
      const [A, B] = [Number(e.a.n), Number(e.b.n)];
      const R = Number(rr.n);
      const M = Number(e.m.n);
      // 오답마다 까닭대로 다시 셈한다(읽은 중심 · 반지름 · 곱해진 수로)
      const redo = new Map<string, number>([
        ["$x$좌표를 $", -A + B + sg * R],
        ["나누지 않고", A + B + sg * Math.sqrt(M * R * R)],
        ["괄호 안의 수 그대로", -A - B + sg * R],
        ["길이의 제곱", A + B + sg * R * R],
        ["지름의", A + B + sg * 2 * R],
        ["$y$좌표만", A - B + sg * R],
        ["$x$좌표만", -A + B + sg * R],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(중심 · 반지름 ↔ 방정식)을 빼면 우변을 반지름으로 본다
    drop: (h, k, r, _f, ask) => `$${ft(h + k + sgOf(ask) * r * r)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r, form, ask] = a;
    const m = mOf(form);
    const s = solve(...a);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const eq = equation(h, k, r, form);
    const std = `${sqText("x", h)}+${sqText("y", k)}=${ft(r * r)}`;
    const first =
      form === 1
        ? `$(${ft(h)}-x)^{2}=(x-${ft(h)})^{2}$이므로 주어진 원은 $${std}$이다.`
        : m > 1
          ? `양변을 $${m}$로 나누면 $${std}$이다.`
          : `주어진 원은 $${std}$이다.`;
    return scrub({
      branch: BRANCH[branchOf(form)],
      form: ask,
      slots: [eq],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        first,
        `중심의 좌표는 $${pt(h, k)}$, 반지름의 길이는 $\\sqrt{${ft(r * r)}}=${ft(r)}$이다.`,
        `따라서 $a+b${ask ? "-" : "+"}r=${[h, k]
          .filter((v) => v)
          .map((v, i) => (i && v < 0 ? `(${ft(v)})` : ft(v)))
          .join("+")}${ask ? "-" : "+"}${ft(r)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([slot], form) {
    const { a, b, r2 } = readEquation(String(slot));
    need(
      a.d === BigInt(1) && b.d === BigInt(1),
      "중심의 좌표가 정수가 아닙니다.",
    );
    const r = qroot(r2);
    need(r.d === BigInt(1), "반지름이 정수가 아닙니다.");
    const v = form ? a.add(b).sub(r) : a.add(b).add(r);
    return res(n(Number(v.n), Number(v.d)));
  },
});
