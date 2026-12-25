/**
 * 11-3 일반형의 원이 한 축에 접할 때의 상수 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «일반형과 접할 조건».
 *
 * 판단 하나: 완전제곱식으로 중심 · r² 을 k 의 식으로 나타내고, 접하는 축에 따라 r² = (중심의 다른 좌표)² 를 세운다.
 * x축에 접하면 r = |중심의 y좌표|, y축에 접하면 r = |중심의 x좌표|.
 * 꼴 넷 = 접하는 축(x축 · y축) × 미정인 것(상수항 k · 접하는 축이 아닌 변수의 일차항의 계수 k — 이 꼴은 k 가 둘이라 양수를 묻는다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 접하는 축과 좌표를 바꿈(상수항 꼴 — 두 좌표의 절댓값이 다르다)
 * ② 일차항 꼴에서 중심의 좌표를 −k 로(절반을 빠뜨림 — k 가 절반이 된다).
 * 검산은 인쇄된 글의 k 에 정수를 차례로 넣어 다시 읽고(`readCircle`) 접할 조건을 맞추는 k 를 찾는다.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  gcd,
  pick,
  poly,
  readCircle,
  scrub,
  span,
  sqText,
  usedBefore,
} from "./kit";

const KEY = "general-axis-tangent-constant";
/** 중심 (h, c) · 접하는 축(0 x축 · 1 y축) · 미정(0 상수항 · 1 일차항) */
type Args = [h: number, c: number, axis: number, kind: number];
const BRANCH = ["상수항이 미정", "일차항의 계수가 미정"] as const;
const AX = ["x", "y"] as const;

/** 접하는 축의 반지름 좌표 t(|t| = r)와 다른 좌표 o */
const roles = (h: number, c: number, axis: number) =>
  axis ? { t: h, o: c } : { t: c, o: h };

/** 인쇄할 x²+y² 뒤의 글(k 가 든다) */
function slotText(...[h, c, axis, kind]: Args): string {
  const C = h * h + c * c - (axis ? h * h : c * c);
  if (kind === 0) {
    const t = poly([
      [-2 * h, "x"],
      [-2 * c, "y"],
    ]);
    return `${t.startsWith("-") ? t : `+${t}`}+k`;
  }
  // 일차항 꼴: 다른 변수의 계수가 k, 상수항은 (다른 좌표)²
  const parts =
    axis === 0
      ? `+kx${poly([[-2 * c, "y"]]).replace(/^(?!-)/, "+")}`
      : `${poly([[-2 * h, "x"]]).replace(/^(?!-)/, "+")}+ky`;
  return `${parts}+${C}`;
}

function solve(...a: Args) {
  const [h, c, axis, kind] = a;
  const { t, o } = roles(h, c, axis);
  const answer = kind ? 2 * Math.abs(o) : o * o;
  const slips = kind ? [Math.abs(o)] : [t * t];
  return { t, o, answer, slips };
}

function bad(...a: Args): string | false {
  const [h, c, , kind] = a;
  if (!h || !c) return "중심이 축 위";
  if (Math.abs(h) === Math.abs(c)) return "두 좌표의 절댓값이 같음";
  const s = solve(...a);
  // 일차항 꼴은 양수 k 를 묻는다 — 중심의 다른 좌표는 −k/2 < 0
  if (kind && s.o > 0) return "양수 k 에 맞는 중심이 아님";
  if (usedBefore(h, c, s.t * s.t)) return "HC20110 이 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((kind) =>
    [0, 1].map((axis) => list.filter((a) => a[3] === kind && a[2] === axis)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/**
 * 첫 검토(fix-111a)를 지난 조건. 검토의 24(원 x²+y²+4x+8y+k=0 · y축)는 22 와 맞바꿈 · 배수로 같아 (−4, −7) 로 바꿨다(k = 49) — 검토가 준 (−5, −7) 은 11-10 의 원 (x+5)²+(y+7)²=25 와 같은 원이다.
 */
const REVIEWED: Args[] = [
  [-4, -7, 1, 0],
  [-1, 6, 0, 1],
  [-3, -4, 0, 0],
  [-4, -1, 1, 1],
  [-6, -4, 1, 0],
  [-6, -1, 0, 1],
  [-6, -3, 0, 0],
  [-4, -5, 1, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-6, 6).flatMap((h) =>
        span(-6, 6).flatMap((c) =>
          [0, 1].flatMap((axis) =>
            [0, 1]
              .map((kind): Args => [h, c, axis, kind])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      600,
    ),
  ));

export const generalTangent = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "일반형의 원이 한 축에 접할 때의 상수",
  ability: "calculation",
  plan: "완전제곱식으로 중심과 반지름의 제곱을 k 의 식으로 나타내고, x축에 접하면 r = |중심의 y좌표|, y축에 접하면 r = |중심의 x좌표| 로 놓아 k 를 구한다.",
  why: "원이 축에 접하면 중심에서 그 축까지의 거리가 반지름이다 — x축까지의 거리는 중심의 y좌표의 절댓값이다.",
  concepts: [3],
  pre: [],
  bundle: "일반형과 접할 조건",
  prompt: AX.flatMap((ax) =>
    ["상수", "양수"].map(
      (w) =>
        `원 $x^{2}+y^{2}@=0$이 $${ax}$축에 접할 때, ${w} $k$의 값을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "중심의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수(절댓값이 다르다) · 접하는 축 둘 × 미정 둘(상수항 · 일차항의 계수) · HC20110 이 쓴 원은 뺀다",
    when: "상수항 꼴은 축을 바꾼 값이, 일차항 꼴은 절반을 빠뜨린 값이 정답과 다르다. 일차항 꼴은 양수 k 하나를 묻는다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 한 번 · 접할 조건 한 번",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // 맞바꿈 · 부호 · 배수를 지운 꼴(첫 검토 fix-111a 3): 반지름이 되는 좌표와 다른 좌표의 절댓값의 비
    same: (h, c, axis, kind) => {
      const { t, o } = roles(h, c, axis);
      const g = gcd(Math.abs(t), Math.abs(o)) || 1;
      return [
        `h2f11:gentan:${kind}|${Math.abs(t) / g}|${Math.abs(o) / g}`,
        circleKey(h, c, t ** 2),
      ];
    },
    count: 8,
    audit(...a) {
      const [, , axis, kind] = a;
      return (
        byText(slotText(...a), axis, kind) !== solve(...a).answer &&
        "k 를 넣어 다시 읽은 값과 다르다"
      );
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, c, axis, kind] = a;
    const s = solve(...a);
    const slot = slotText(...a);
    const ax = AX[axis];
    const co = axis ? "x" : "y";
    const r2 = `r^{2}=${s.t * s.t}`;
    const tangent = `원이 $${ax}$축에 접하므로 반지름의 길이는 중심의 $${co}$좌표의 절댓값 $${Math.abs(s.t)}$이다. 곧 $${r2}$이다.`;
    if (kind === 0) {
      const rhs = `${h * h + c * c}-k`;
      return scrub({
        branch: BRANCH[0],
        form: axis * 2,
        slots: [slot],
        answer: `$${ft(s.answer)}$`,
        steps: [
          `$x^{2}+y^{2}${slot}=0$을 완전제곱식으로 나타내면 $${sqText("x", h)}+${sqText("y", c)}=${rhs}$이다.`,
          tangent,
          `$${rhs}=${s.t * s.t}$에서 $k=${ft(s.answer)}$이다.`,
        ],
      });
    }
    // 일차항 꼴: 다른 변수 v 의 계수가 k — (v + k/2)² 로 묶는다
    const v = axis ? "y" : "x";
    const C = s.o * s.o;
    const sq = `(${v}+\\dfrac{k}{2})^{2}`;
    const tSq = sqText(axis ? "x" : "y", s.t);
    const lhs = axis ? `${tSq}+${sq}` : `${sq}+${tSq}`;
    const rhs = `\\dfrac{k^{2}}{4}+${s.t * s.t}-${C}`;
    return scrub({
      branch: BRANCH[1],
      form: axis * 2 + 1,
      slots: [slot],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `$x^{2}+y^{2}${slot}=0$을 완전제곱식으로 나타내면 $${lhs}=${rhs}$이다.`,
        tangent,
        `$${rhs}=${s.t * s.t}$에서 $k^{2}=${4 * C}$이므로 $k=${s.answer}$ 또는 $k=${-s.answer}$이고, 양수인 $k$는 $${s.answer}$이다.`,
      ],
    });
  },
  check([slot], form) {
    const axis = Math.floor(form / 2);
    const kind = form % 2;
    const t = String(slot);
    const got = byText(t, axis, kind);
    // 사실: 반지름의 제곱(k 와 상관없이 접하는 축의 좌표에서 나온다)
    const c = readCircle(`x^{2}+y^{2}${t.replace(/k/g, `(${got})`)}`);
    const num = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
    const [a, b] = [num(c.a), num(c.b)];
    // 사실 둘째: 완전제곱식의 좌변(중심의 부호를 바꾼 변조를 막는다) — 일차항 꼴은 k 가 든 쪽을 그대로
    const half = (v: string) =>
      `(${v}${t.includes(`-k${v}`) ? "-" : "+"}\\dfrac{k}{2})^{2}`;
    const lhs = kind
      ? axis
        ? `${sqText("x", a)}+${half("y")}`
        : `${half("x")}+${sqText("y", b)}`
      : `${sqText("x", a)}+${sqText("y", b)}`;
    return res(n(got), [{ name: "r^{2}", value: n(num(c.r2)) }, E(lhs)]);
  },
});

/** 인쇄된 글의 k 에 정수를 넣어 다시 읽고, 접하는 축의 조건(r² = 그 좌표²)을 맞추는 k(일차항 꼴은 양수) */
function byText(t: string, axis: number, kind: number): number {
  const hits: number[] = [];
  for (let k = -200; k <= 200; k++) {
    let c;
    try {
      c = readCircle(`x^{2}+y^{2}${t.replace(/k/g, `(${k})`)}`);
    } catch {
      continue;
    }
    const coord = axis ? c.a : c.b;
    if (coord.mul(coord).cmp(c.r2) === 0) hits.push(k);
  }
  const pick1 = kind ? hits.filter((k) => k > 0) : hits;
  need(pick1.length === 1, "k 가 하나로 정해지지 않습니다.");
  return pick1[0]!;
}
