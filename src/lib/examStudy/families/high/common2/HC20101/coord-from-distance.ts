/**
 * 1-3 거리가 주어질 때 좌표의 모든 값 (기본 · 단답형 · 그림 없음 — 문자가 든 점은 그릴 수 없다). 설계 §1 #3.
 *
 * 묶음 «거리로 좌표 구하기». 판단: 거리의 제곱을 문자의 식으로 놓아 이차방정식을 세우고 두 근을 모두 구한다.
 * 갈래: 한 좌표가 문자이고 두 값의 부호가 다르다 / 같다(완전제곱 꼴을 ± 로 푼다) / 두 좌표가 같은 문자의 식이다(전개하여
 * 인수분해한다). `drop` 은 근 하나만 적은 답이다(±의 한쪽을 빠뜨림).
 *
 * 같은 수: 한 좌표가 문자인 꼴은 1-1 과 같은 열쇠(약분한 좌표의 차의 쌍 — 조건과 답을 맞바꾼 문항)다. 두 좌표가 같은 문자의
 * 식인 꼴은 점 B 를 원점으로 옮긴 A(t, t+s) 의 |s| 와 거리의 제곱을 공약수로 나눈 열쇠다.
 */
import { E, int, need, product, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { segKey } from "./distance-plane";
import { P, gcd, isSquare, pick, rt, wr } from "./kit";

const KEY = "coord-from-distance";
/** 갈래 0 · 1: A(a, ay) 또는 A(ay, a) — c 는 A 의 다른 좌표. 갈래 2: A(a, a+c) */
type Args = [form: number, c: number, bx: number, by: number, d2: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
/** `(a-r)^2` 또는 r 이 0이면 `a^2` */
const sq = (r: number) => (r === 0 ? "a^2" : `(a${sgn(-r)})^2`);
const fac = (r: number) => (r === 0 ? "a" : `(a${sgn(-r)})`);
/** a 의 이차식 a²+pa+q 의 글 */
const quad = (p: number, q: number) =>
  `a^2${p === 0 ? "" : p === 1 ? "+a" : p === -1 ? "-a" : `${sgn(p)}a`}${sgn(q)}`;

/** 두 근(작은 것부터). 정수 두 근이 없으면 undefined */
function rootsOf(...a: Args): [number, number] | undefined {
  const [form, c, bx, by, D] = a;
  if (form < 2) {
    // 갈래 0: (a-bx)²+(c-by)²=D · 갈래 1: (c-bx)²+(a-by)²=D
    const [mid, other] = form === 0 ? [bx, by] : [by, bx];
    const rest = D - (c - other) ** 2;
    if (rest <= 0 || !isSquare(rest)) return undefined;
    const k = Math.sqrt(rest);
    return [mid - k, mid + k];
  }
  // (a-bx)²+(a+c-by)²=D → 2a²+2(e-bx)a+bx²+e²-D=0, e=c-by
  const e = c - by;
  const disc = (bx - e) ** 2 - 2 * (bx * bx + e * e - D);
  if (disc <= 0 || !isSquare(disc)) return undefined;
  const s = Math.sqrt(disc);
  const [r1, r2] = [(bx - e - s) / 2, (bx - e + s) / 2];
  return Number.isInteger(r1) && Number.isInteger(r2) ? [r1, r2] : undefined;
}
const keyOf = (...a: Args) => {
  const [form, c, bx, by, D] = a;
  if (form < 2) {
    const r = rootsOf(...a)!;
    const k = (r[1] - r[0]) / 2;
    return form === 0 ? segKey(k, c - by) : segKey(c - bx, k);
  }
  const s = c + bx - by;
  const [r1, r2] = rootsOf(...a)!;
  const g = gcd(gcd(s, r1 - bx), r2 - bx) || 1;
  return `lin:${Math.abs(s) / g}:${D / (g * g)}`;
};
const BRANCH = [
  "한 좌표가 문자이고 두 값의 부호가 다르다",
  "한 좌표가 문자이고 두 값의 부호가 같다",
  "두 좌표가 같은 문자의 식이다",
];
const branchOf = (...a: Args) => {
  if (a[0] === 2) return 2;
  const [r1, r2] = rootsOf(...a)!;
  return r1 * r2 < 0 ? 0 : 1;
};

export const coordFromDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "거리가 주어질 때 좌표의 모든 값",
  ability: "calculation",
  plan: "두 점 사이의 거리의 제곱을 문자의 식으로 나타내어 주어진 거리의 제곱과 같게 놓고, 이차방정식의 두 근을 모두 구한다.",
  why: "거리의 공식으로 이차방정식을 한 번 세워 푼다. 근이 둘이므로 두 값을 모두 적는 것이 판단할 것이다.",
  concepts: [2],
  pre: ["HC10206"],
  bundle: "거리로 좌표 구하기",
  signed: true,
  // 두 좌표가 문자의 식인 틀을 앞에 둔다(검산은 앞의 틀부터 읽어 «A(a, a+2)» 를 «A(a, @)» 로 읽지 않게).
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(a, a+@)$, $${P("B")}(@, @)$ 사이의 거리가 $@$일 때, 모든 실수 $a$의 값을 구하시오.`,
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$ 사이의 거리가 $@$일 때, 모든 실수 $a$의 값을 구하시오.`,
    `좌표평면 위의 두 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$ 사이의 거리가 $@$일 때, 모든 실수 $a$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "점의 좌표는 0 이 아닌 -6 ~ 6 의 정수, 거리의 제곱은 80 이하. 두 좌표가 문자의 식인 꼴은 a+c 의 c 가 0 이 아닌 -4 ~ 4",
    when: "두 근이 서로 다른 정수이고 0 이 아니다. 근이 발문의 수와 같지 않다(답이 발문에 보이지 않게).",
    branch: BRANCH.join(" / "),
    load: "근의 절댓값 10 이하",
    each: () =>
      pick(
        [0, 1, 2].flatMap((form) =>
          (form === 2 ? [-4, -3, -2, -1, 1, 2, 3, 4] : R).flatMap((c) =>
            R.flatMap((bx) =>
              R.flatMap((by) =>
                Array.from({ length: 80 }, (_, i): Args => [
                  form,
                  c,
                  bx,
                  by,
                  i + 1,
                ]),
              ),
            ),
          ),
        ),
        KEY,
        6000,
      ),
    test: (...a) => {
      const [form, c, bx, by, D] = a;
      const r = rootsOf(...a);
      if (!r) return "정수인 두 근이 없다";
      const shown = [c, bx, by];
      return (
        (r.some((v) => v === 0 || Math.abs(v) > 10) && "근이 0 이거나 멀다") ||
        (r.some((v) => shown.includes(v)) && "근이 발문의 수와 같다") ||
        (form < 2 &&
          (form === 0 ? c === by : c === bx) &&
          "두 점이 축에 나란한 자리") ||
        (D > 80 && "거리가 멀다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    drop: (...a) => `$a=${rootsOf(...a)![1]}$`,
  },
  make(...a) {
    const [form, c, bx, by, D] = a;
    const [r1, r2] = rootsOf(...a)!;
    const d = rt(D);
    const answer = `$a=${r1}$ 또는 $a=${r2}$`;
    if (form < 2) {
      const [mid, other] = form === 0 ? [bx, by] : [by, bx];
      const diff = c - other;
      const rest = D - diff * diff;
      const k = Math.sqrt(rest);
      const square =
        form === 0
          ? `${sq(bx)}+(${c}-${wr(by)})^2`
          : `(${c}-${wr(bx)})^2+${sq(by)}`;
      return {
        branch: BRANCH[branchOf(...a)]!,
        form: form + 1,
        slots: [c, bx, by, d],
        answer,
        steps: [
          `두 점 사이의 거리의 제곱을 $a$의 식으로 나타내어 거리의 제곱 $${D}$와 같게 놓는다.`,
          `$${square}=${D}$에서 $${sq(mid)}+${diff * diff}=${D}$이므로 $${sq(mid)}=${rest}$이다.`,
          `$${fac(mid).replace(/^\((.*)\)$/, "$1")}=${k}$ 또는 $${fac(mid).replace(/^\((.*)\)$/, "$1")}=-${k}$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        ],
      };
    }
    const e = c - by;
    const [p, q] = [-(r1 + r2), r1 * r2];
    return {
      branch: BRANCH[2]!,
      form: 0,
      slots: [c, bx, by, d],
      answer,
      steps: [
        `두 점 사이의 거리의 제곱을 $a$의 식으로 나타내어 거리의 제곱 $${D}$와 같게 놓는다.`,
        `$${sq(bx)}+${sq(-e)}=${D}$을 전개하여 정리하면 $2a^2${sgn(2 * p)}a${sgn(2 * q)}=0$, 곧 $${quad(p, q)}=0$이다.`,
        `$${fac(r1)}${fac(r2)}=0$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [C, BX, BY] = slots.slice(0, 3).map(int);
    const dist = E(slots[3]!);
    const D = int(product(E(slots[3]!), E(slots[3]!)));
    need(D > 0 && !!dist.size, "거리가 맞지 않습니다.");
    // 다른 길: 정수 a 를 차례로 넣어 거리의 제곱이 D 인 것을 모두 찾는다(이차방정식의 근은 둘까지).
    const hits: number[] = [];
    for (let v = -40; v <= 40; v++) {
      // 틀 0: A(a, a+C) · 1: A(a, C) · 2: A(C, a)
      const [x, y] = form === 1 ? [v, C] : form === 2 ? [C, v] : [v, v + C];
      if ((x - BX) ** 2 + (y - BY) ** 2 === D) hits.push(v);
    }
    need(hits.length === 2, "정수인 두 값이 아닙니다.");
    return res(`$a=${hits[0]}$ 또는 $a=${hits[1]}$`, [D]);
  },
});
