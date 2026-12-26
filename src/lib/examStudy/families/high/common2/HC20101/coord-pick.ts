/**
 * 1-7 거리 조건으로 좌표 구하기 — 조건으로 한 값 고르기 (기본 · 서술형 · 그림 없음). 설계 §1 #7.
 *
 * 묶음 «거리로 좌표 구하기»(1-3 과 같은 판단). 더해지는 판단: 두 근 가운데 주어진 부호 조건을 만족하는 것을 고른다 —
 * `drop` 은 조건을 보지 않고 고른 다른 근이다.
 * 갈래: 조건이 a>0 / a<0.
 *
 * 같은 수: 1-1 · 1-3 과 같은 열쇠(약분한 좌표의 차의 쌍).
 */
import { E, int, need, product, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { segKey } from "./distance-plane";
import { P, isSquare, pick, rt, wr } from "./kit";

const KEY = "coord-pick";
/** form 0: A(a, c) · form 1: A(c, a). side 는 두 근 가운데 어느 것이 답인지 — 조건의 부호는 그 근의 부호로 정한다. */
type Args = [form: number, c: number, bx: number, by: number, D: number, side: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const sq = (r: number) => `(a${sgn(-r)})^2`;

function partsOf(...a: Args) {
  const [form, c, bx, by, D] = a;
  const [mid, other] = form === 0 ? [bx, by] : [by, bx];
  const diff = c - other;
  const rest = D - diff * diff;
  const k = rest > 0 && isSquare(rest) ? Math.sqrt(rest) : NaN;
  // lo 가 답, hi 가 버리는 근(side 0: mid−k 가 답 · 1: mid+k 가 답). 조건의 부호는 lo 의 부호이고, hi 는 그 반대 부호여야 한다.
  const [lo, hi] = a[5] === 0 ? [mid - k, mid + k] : [mid + k, mid - k];
  const pos = lo > 0;
  // 흔한 오류(기준 1): A 쪽 좌표의 차를 a+mid 로 써서 (a+mid)²=rest → 조건에 맞는 근
  const wrongs = [-mid - k, -mid + k];
  const flipped = wrongs.find((v) => (pos ? v > 0 : v < 0));
  return { mid, other, diff, rest, k, lo, hi, pos, flipped };
}
const keyOf = (...a: Args) => {
  const s = partsOf(...a);
  return a[0] === 0 ? segKey(s.k, s.diff) : segKey(s.diff, s.k);
};

export const coordPick = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "거리 조건과 부호 조건으로 좌표 구하기",
  ability: "calculation",
  plan: "거리의 제곱을 문자의 식으로 놓아 이차방정식을 풀고, 두 근 가운데 주어진 부호 조건을 만족하는 것을 고른다.",
  why: "거리의 공식으로 이차방정식을 세워 두 근을 구한 뒤 조건으로 하나를 고른다. 판단은 식 세우기 · 근 구하기 · 고르기의 세 단계이다.",
  concepts: [2],
  pre: ["HC10206"],
  bundle: "거리로 좌표 구하기",
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$ 사이의 거리가 $@$일 때, $a$의 값을 구하고, 그 과정을 서술하시오. (단, $a@0$)`,
    `좌표평면 위의 두 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$ 사이의 거리가 $@$일 때, $a$의 값을 구하고, 그 과정을 서술하시오. (단, $a@0$)`,
  ],
  args: [],
  more: {
    domain: "점의 좌표는 0 이 아닌 -6 ~ 6 의 정수, 거리의 제곱은 80 이하",
    when: "두 근이 0 이 아닌 정수이고 부호가 서로 다르다. 두 근과 흔한 오류의 값이 발문의 수와 같지 않다. 흔한 오류(좌표의 차를 합으로 씀)가 정답과 다른 값을 낸다.",
    branch: "조건이 a>0 / a<0",
    load: "근의 절댓값 10 이하",
    each: () =>
      pick(
        [0, 1].flatMap((form) =>
          R.flatMap((c) =>
            R.flatMap((bx) =>
              R.flatMap((by) =>
                [0, 1].flatMap((side) =>
                  Array.from({ length: 80 }, (_, i): Args => [form, c, bx, by, i + 1, side]),
                ),
              ),
            ),
          ),
        ),
        KEY,
        6000,
      ),
    test: (...a) => {
      const [, c, bx, by] = a;
      const s = partsOf(...a);
      if (!Number.isFinite(s.k)) return "정수인 두 근이 없다";
      // 검토 3: 음의 제곱근을 빠뜨린 풀이(a = mid + k)가 정답이 되면 안 된다 — 답은 늘 mid − k 쪽
      if (a[5] !== 0) return "음의 제곱근을 빠뜨려도 정답이 나온다";
      const shown = [c, bx, by];
      return (
        (s.diff === 0 && "두 점이 축에 나란한 자리") ||
        ((s.lo === 0 || s.hi === 0 || s.lo * s.hi > 0) &&
          "두 근의 부호가 다르지 않다") ||
        ((Math.abs(s.lo) > 10 || Math.abs(s.hi) > 10) && "근이 멀다") ||
        ([s.lo, s.hi].some((v) => shown.includes(v)) && "근이 발문의 수와 같다") ||
        ((s.flipped === undefined || s.flipped === s.lo) &&
          "흔한 오류가 정답과 같거나 조건에 맞는 값이 없다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    drop: (...a) => `$a=${partsOf(...a).hi}$`,
    audit: (...a) => {
      const s = partsOf(...a);
      // 대안: 전개하여 a²−2·mid·a+(mid²−k²)=0 을 인수분해한 두 근
      const [p, q] = [-2 * s.mid, s.mid * s.mid - s.rest];
      const disc = p * p - 4 * q;
      const r = [(-p - Math.sqrt(disc)) / 2, (-p + Math.sqrt(disc)) / 2];
      if (r[0] !== Math.min(s.lo, s.hi) || r[1] !== Math.max(s.lo, s.hi)) return "대안의 두 근이 정답과 다르다";
      if (s.flipped === s.lo) return "기준 1 의 흔한 오류가 정답과 같다";
      if (s.hi === s.lo) return "기준 2 의 흔한 오류가 정답과 같다";
      if ((s.hi > 0) === s.pos) return "기준 3 의 흔한 오류가 조건을 만족한다";
      return false;
    },
  },
  make(...a) {
    const [form, c, bx, by, D] = a;
    const s = partsOf(...a);
    const d = rt(D);
    const square =
      form === 0 ? `${sq(bx)}+(${c}-${wr(by)})^2` : `(${c}-${wr(bx)})^2+${sq(by)}`;
    const wrongSquare =
      form === 0 ? `(a${sgn(bx)})^2+(${c}-${wr(by)})^2` : `(${c}-${wr(bx)})^2+(a${sgn(by)})^2`;
    const cond = s.pos ? "a>0" : "a<0";
    const p = -2 * s.mid;
    const q = s.mid * s.mid - s.rest;
    const lin = `a${sgn(-s.mid)}`;
    return {
      branch: s.pos ? "조건이 a>0" : "조건이 a<0",
      form,
      slots: [c, bx, by, d, s.pos ? ">" : "<"],
      answer: `$a=${s.lo}$`,
      steps: [
        `두 점 사이의 거리의 제곱을 $a$의 식으로 나타내어 거리의 제곱 $${D}$와 같게 놓고, 두 근 가운데 조건 $${cond}$를 만족하는 것을 고른다.`,
        [
          `$\\overline{${P("AB")}}^2=${D}$이므로 $${square}=${D}$이다.`,
          "두 점 사이의 거리의 공식을 $a$의 식으로 썼으나 거리의 제곱과 같게 놓지 않았다.",
          `$\\sqrt{${square}}=${d}$로 놓고 양변을 제곱해도 된다.`,
          `좌표의 차 $a${sgn(-s.mid)}$를 $a${sgn(s.mid)}$로 써서 $${wrongSquare}=${D}$로 세우고 $a=${s.flipped}$를 얻었다.`,
          undefined,
          { evidence: "거리의 제곱을 $a$의 식으로 놓은 등식" },
        ],
        [
          `$(${lin})^2=${s.rest}$이므로 $${lin}=${s.k}$ 또는 $${lin}=-${s.k}$, 곧 $a=${s.mid + s.k}$ 또는 $a=${s.mid - s.k}$이다.`,
          `$(${lin})^2=${s.rest}$에서 $a$의 두 값 가운데 하나만 구했다.`,
          `전개하여 $a^2${sgn(p)}a${sgn(q)}=0$, 곧 $(a${sgn(-s.lo)})(a${sgn(-s.hi)})=0$으로 인수분해해도 된다.`,
          `$${lin}=${s.lo - s.mid}$인 경우를 빠뜨려 $a=${s.hi}$ 하나만 얻었다.`,
          undefined,
          { evidence: `$(${lin})^2=${s.rest}$에서 구한 두 값` },
        ],
        [
          `두 값 가운데 $a=${s.hi}$는 조건 $${cond}$를 만족하지 않으므로 버린다.`,
          `두 값을 구했으나 조건으로 하나를 고르지 않고 두 값을 모두 답했다. 또는 한 값 $a=${s.hi}$만 구하고 그 값이 조건 $${cond}$에 맞지 않음을 밝혔다.`,
          `두 값을 차례로 조건 $${cond}$에 넣어 보아 만족하는 것을 골라도 된다. 조건에 맞는 값 $a=${s.lo}$ 하나만 구한 답안은 앞 기준에서 깎았으므로 이 기준에서는 만점을 준다.`,
          `조건을 거꾸로 읽어 $a=${s.hi}$를 골랐다.`,
          undefined,
          { evidence: `조건 $${cond}$로 버린 값` },
        ],
        `따라서 $a=${s.lo}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [C, BX, BY] = slots.slice(0, 3).map(int);
    const D = int(product(E(slots[3]!), E(slots[3]!)));
    const pos = slots[4] === ">";
    need(slots[4] === ">" || slots[4] === "<", "조건이 없습니다.");
    // 다른 길: 정수 a 를 차례로 넣어 거리의 제곱이 D 인 것을 모두 찾고 조건으로 고른다.
    const hits: number[] = [];
    for (let v = -40; v <= 40; v++) {
      const [x, y] = form === 0 ? [v, C] : [C, v];
      if ((x - BX) ** 2 + (y - BY) ** 2 === D) hits.push(v);
    }
    need(hits.length === 2, "정수인 두 값이 아닙니다.");
    const ok = hits.filter((v) => (pos ? v > 0 : v < 0));
    need(ok.length === 1, "조건을 만족하는 값이 하나가 아닙니다.");
    return res(`$a=${ok[0]}$`, [D], [hits[0]!, hits[1]!], hits.filter((v) => v !== ok[0]));
  },
});
