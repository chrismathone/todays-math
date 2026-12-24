/**
 * 3-22 내분점이 주어질 때 흩어진 두 문자 — 서술 (기본 · 서술형 · 그림 없음 — 문자가 든 점은 그릴 수 없다). 설계 §10.2(원 #8).
 *
 * 묶음 «내분점의 공식을 거꾸로». 주어진 것이 다르다: 두 문자가 서로 다른 점의 좌표에 흩어져 있어 x좌표의 식과 y좌표의 식이
 * 각각 다른 점의 문자를 정한다. `drop` 은 비를 거꾸로 곱해 푼 값이다.
 * 갈래: 두 문자가 두 끝점에 / 한 문자는 끝점에, 한 문자는 내분점에(한 식은 공식을 거꾸로, 한 식은 그대로 쓴다).
 *
 * 같은 수: 3-2 ~ 3-4 와 같은 열쇠(비와 약분한 방향) — 같은 배치에서 모르는 것만 바꾼 문항을 고르지 않는다.
 */
import { eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, close, cut, ft, gcd, latticePairs, pick, seg, wr } from "./kit";

const KEY = "letters-from-division";
/** A, B, 비 m:k, 갈래(0: a 는 A 의 x좌표 · b 는 B 의 y좌표, 1: a 는 A 의 x좌표 · b 는 P 의 y좌표) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
  form: number,
];
const RATIOS: readonly (readonly [number, number])[] = [1, 2, 3, 4, 5].flatMap(
  (m) =>
    [1, 2, 3, 4, 5]
      .filter((k) => k !== m && gcd(m, k) === 1)
      .map((k) => [m, k] as const),
);
// 3-2 ~ 3-4 가 같은 열쇠를 먼저 쓰므로 좌표를 ±9 까지 둔다(그림이 없어 축에 붙는 좌표도 된다).
const R = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const keysOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) => {
  const [dx, dy] = [Math.abs(bx - ax), Math.abs(by - ay)];
  const g = gcd(dx, dy);
  const [u, v] = [dx / g, dy / g].sort((s, t) => s - t);
  return [...new Set([`end:${m}:${k}:${u}:${v}`, `end:${k}:${m}:${u}:${v}`])];
};
const term = (c: number, v: string, first: boolean) =>
  `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`;
/** 더하는 수의 글(부호를 붙인다) */
const sg = (v: number) => (v < 0 ? `${v}` : `+${v}`);

/** 흔한 오류를 끝까지 따라간 a, b */
function slips(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
  form: number,
) {
  const [px, py] = [cut(ax, bx, m, k), cut(ay, by, m, k)];
  // 기준 1: 비를 거꾸로 곱해 식을 세움
  const flipped = [
    ((m + k) * px - k * bx) / m,
    form === 0 ? ((m + k) * py - m * ay) / k : cut(ay, by, k, m),
  ] as const;
  // 기준 2: m·bx 를 옮길 때 부호를 바꾸지 않음
  const moved = ((m + k) * px + m * bx) / k;
  // 기준 3(갈래 0): 양변에 m+n 을 곱하지 않고 분자만 py 와 같게 놓음 · (갈래 1): 분자의 n·ay 의 부호를 반대로 계산함
  // (비를 거꾸로 쓴 실수는 기준 1 에서만 깎는다 — 첫 검토 2-8)
  const bare = form === 0 ? (py - k * ay) / m : (m * by - k * ay) / (m + k);
  return { px, py, flipped, moved, bare };
}

/** 성립 조건 · 부담을 어긴 까닭(없으면 false). 흔한 오류를 따라간 값이 정답과 같으면 그 오류를 못 가린다. */
function bad(...[ax, ay, bx, by, m, k, f]: Args): string | false {
  const s = slips(ax, ay, bx, by, m, k, f);
  return (
    ((ax === bx || ay === by) && "선분이 축에 나란하다") ||
    ((!Number.isInteger(s.px) || !Number.isInteger(s.py)) &&
      "내분점이 정수가 아니다") ||
    ((s.px === 0 || s.py === 0) && "내분점이 좌표축 위에 있다") ||
    ((Math.abs(s.px) > 9 || Math.abs(s.py) > 9) && "내분점이 멀다") ||
    ((close(s.flipped[0], ax) || close(s.flipped[1], f === 0 ? by : s.py)) &&
      "비를 거꾸로 곱해도 같은 값") ||
    (close(s.moved, ax) && "부호를 바꾸지 않아도 같은 값") ||
    (close(s.bare, f === 0 ? by : s.py) && "셋째 오류가 같은 값") ||
    (ax === (f === 0 ? by : s.py) && "a 와 b 가 같아 x, y 를 바꾸어도 맞다") ||
    // 재검토 1(30 ~ 32): 두 좌표의 차가 모두 m+n 이면 비의 합을 보지 않고 m 만큼 가도 정답이다.
    (Math.abs(bx - ax) === m + k &&
      Math.abs(by - ay) === m + k &&
      "두 좌표의 차가 모두 m+n 이다")
  );
}

export const lettersFromDivision = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "내분점이 주어질 때 흩어진 두 문자의 값",
  ability: "calculation",
  plan: "선분 AB 를 m:n 으로 내분하는 점의 x좌표와 y좌표를 문자를 넣어 나타내고, 주어진 점의 좌표와 견주어 두 일차방정식을 푼다.",
  why: "내분점의 공식을 한 번 세우고, 두 좌표의 식을 각각 풀어 두 문자를 구한다. 문자가 끝점에 있으면 공식을 거꾸로 써야 한다.",
  concepts: [2],
  pre: [],
  bundle: "내분점의 공식을 거꾸로",
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, b)$에 대하여 선분 $${seg("AB")}$를 $@:@$로 내분하는 점의 좌표가 $(@, @)$일 때, $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$에 대하여 선분 $${seg("AB")}$를 $@:@$로 내분하는 점의 좌표가 $(@, b)$일 때, $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 0 이 아닌 -9 ~ 9 의 정수, 비는 5 이하의 서로소인 두 자연수(같지 않음 — 1:1 이면 비를 거꾸로 곱하는 오류가 없다)",
    when: "내분점과 a, b 가 정수이다. 선분이 축에 나란하지 않다. 흔한 오류 셋을 끝까지 따라간 값이 모두 정답과 다르다.",
    branch: "두 문자가 두 끝점에 / 한 문자는 끝점에, 한 문자는 내분점에",
    load: "모든 좌표의 절댓값 9 이하",
    // 거름을 먼저 지난 후보에서 3,000 개를 고른다 — 남은 열쇠가 표본에 들게.
    each: () =>
      pick(
        latticePairs(R, RATIOS)
          .flatMap((p) => [0, 1].map((f): Args => [...p, f]))
          .filter((a) => !bad(...a)),
        KEY,
      ),
    test: (...a) => bad(...a),
    twin: (...a) => keysOf(a[0], a[1], a[2], a[3], a[4], a[5]),
    same: (...a) => keysOf(a[0], a[1], a[2], a[3], a[4], a[5]),
    count: 10,
    // 비를 거꾸로 곱하면(비의 앞 수를 끝점 A 쪽에) 다른 a, b 가 나온다.
    drop: (ax, ay, bx, by, m, k, f) => {
      const s = slips(ax, ay, bx, by, m, k, f);
      return `$a=${ft(s.flipped[0])}$, $b=${ft(s.flipped[1])}$`;
    },
    audit: (ax, ay, bx, by, m, k, f) => {
      const s = slips(ax, ay, bx, by, m, k, f);
      // 대안: A 에서 B 쪽으로 AB 의 m/(m+n) 만큼 간 점이 내분점 → a 는 px − m/(m+n)(bx − a) 를 푼 값
      const t = m / (m + k);
      const a = (s.px - t * bx) / (1 - t);
      if (!close(a, ax)) return "대안의 a 가 정답과 다르다";
      const b = f === 0 ? (s.py - (1 - t) * ay) / t : ay + t * (by - ay);
      if (!close(b, f === 0 ? by : s.py)) return "대안의 b 가 정답과 다르다";
      // 허용 풀이(좌표의 차의 비)를 글대로: n(px − a) = m(bx − px), m(b − py) = n(py − ay)
      if (!close(s.px - (m * (bx - s.px)) / k, ax))
        return "차의 비로 구한 a 가 정답과 다르다";
      if (f === 0 && !close(s.py + (k * (s.py - ay)) / m, by))
        return "차의 비로 구한 b 가 정답과 다르다";
      // 갈래 1: k(b − ay) = m(by − b) 에서 b = (k·ay + m·by)/(m+n)
      if (f === 1 && !close((k * ay + m * by) / (m + k), s.py))
        return "차의 비로 구한 b 가 정답과 다르다";
      // 흔한 오류를 글대로 다시: 비를 거꾸로 (m·a + n·bx)/(m+n) = px · 부호를 그대로 n·a = (m+n)px + m·bx
      if (!close((m * s.flipped[0] + k * bx) / (m + k), s.px))
        return "비를 거꾸로 쓴 a 가 글과 다르다";
      if (!close(k * s.moved - m * bx, (m + k) * s.px))
        return "부호를 그대로 둔 a 가 글과 다르다";
      if (f === 0 && !close(m * s.bare + k * ay, s.py))
        return "m+n 을 곱하지 않은 b 가 글과 다르다";
      if (f === 1 && !close((m + k) * s.bare + k * ay, m * by))
        return "부호를 반대로 한 b 가 글과 다르다";
      return false;
    },
  },
  make(ax, ay, bx, by, m, k, f) {
    const s = slips(ax, ay, bx, by, m, k, f);
    const [px, py] = [s.px, s.py];
    const b = f === 0 ? by : py;
    // 계수 1 은 적지 않는다(첫 검토 2-6 — «1b»)
    const X = `\\dfrac{${m}\\times ${wr(bx)}${term(k, "a", false)}}{${m}+${k}}`;
    const Y =
      f === 0
        ? `\\dfrac{${term(m, "b", true)}+${k}\\times ${wr(ay)}}{${m}+${k}}`
        : `\\dfrac{${m}\\times ${wr(by)}+${k}\\times ${wr(ay)}}{${m}+${k}}`;
    const xEq = `${term(k, "a", true)}${sg(m * bx)}=${(m + k) * px}`;
    const yEq = `${term(m, "b", true)}${sg(k * ay)}=${(m + k) * py}`;
    const xSolve = `$x$좌표의 식의 양변에 $${m + k}$를 곱하면 $${xEq}$이므로 $a=${ft(ax)}$이다.`;
    const yLine =
      f === 0
        ? `$y$좌표의 식의 양변에 $${m + k}$를 곱하면 $${yEq}$이므로 $b=${ft(by)}$이다.`
        : `$b=${Y}=${ft(py)}$이다.`;
    // 좌표의 차의 비로 세운 식(첫 검토 2-10): 빼는 수가 음수면 바깥 괄호를 중괄호로
    const grp = (s: string) => (s.includes("(") ? `\\{${s}\\}` : `(${s})`);
    // 계수가 1 이면 괄호 없이(재검토 6 — «\{b-(-6)\}=2» 대신 «b-(-6)=2»)
    const times = (c: number, inner: string) =>
      c === 1 ? inner : `${c}${grp(inner)}`;
    // 차의 비로 세운 식: a 는 k(px − a) = m(bx − px), b 는 갈래 0 이면 m(b − py) = k(py − ay), 갈래 1 이면 k(b − ay) = m(by − b)
    const aRatio = `${times(k, `${px}-a`)}=${m * (bx - px)}`;
    const bRatio =
      f === 0
        ? `${times(m, `b-${wr(py)}`)}=${k * (py - ay)}`
        : `${times(k, `b-${wr(ay)}`)}=${times(m, `${ft(by)}-b`)}`;
    const bPair =
      f === 0
        ? `${grp(`${py}-${wr(ay)}`)}:${grp(`b-${wr(py)}`)}=${m}:${k}`
        : `${grp(`b-${wr(ay)}`)}:${grp(`${ft(by)}-b`)}=${m}:${k}`;
    return {
      branch:
        f === 0
          ? "두 문자가 두 끝점에"
          : "한 문자는 끝점에, 한 문자는 내분점에",
      form: f,
      slots: f === 0 ? [ay, bx, m, k, px, py] : [ay, bx, by, m, k, px],
      answer: `$a=${ft(ax)}$, $b=${ft(b)}$`,
      steps: [
        `선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 $x$좌표, $y$좌표를 각각 문자를 넣어 나타내고 주어진 점의 좌표와 같게 놓는다.`,
        [
          f === 0
            ? `선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 좌표 $\\left(${X}, ${Y}\\right)$가 $(${px}, ${py})$이므로 $${X}=${px}$, $${Y}=${py}$이다.`
            : `선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 좌표 $\\left(${X}, ${Y}\\right)$가 $(${px}, b)$이므로 $${X}=${px}$이고 $b$는 내분점의 $y$좌표이다.`,
          "내분점의 좌표를 문자를 넣어 나타냈으나 비를 거꾸로 곱해 식을 세웠거나, 두 좌표 가운데 하나만 주어진 점의 좌표와 같게 놓았다.",
          `내분점을 $${P("P")}$라 하면 점 $${P("P")}$가 선분 $${seg("AB")}$ 위에서 $${seg("AP")}:${seg("PB")}=${m}:${k}$이므로 좌표의 차의 비로 $${grp(`${px}-a`)}:${grp(`${ft(bx)}-${wr(px)}`)}=${m}:${k}$, $${bPair}$와 같이 세워도 된다.`,
          `비를 거꾸로 곱해 $\\dfrac{${term(m, "a", true)}+${k}\\times ${wr(bx)}}{${m}+${k}}$, ${f === 0 ? `$\\dfrac{${m}\\times ${wr(ay)}${term(k, "b", false)}}{${m}+${k}}$` : `$\\dfrac{${m}\\times ${wr(ay)}+${k}\\times ${wr(by)}}{${m}+${k}}$`}로 세워 $a=${ft(s.flipped[0])}$, $b=${ft(s.flipped[1])}$을 얻었다. 이 답안은 이 기준에서 부분 점수를 받고, 거꾸로 세운 식에서 $a$, $b$를 바르게 구했으면 이어지는 두 기준은 만점, 답의 기준은 $0$점이다. 풀이 과정의 점수는 이 기준에서만 깎는다.`,
        ],
        [
          xSolve,
          `분모를 없애 $${xEq}$까지 정리했거나 좌표의 차의 비로 $${aRatio}$까지 세웠으나 $a$의 값을 틀렸다.`,
          `좌표의 차의 비로 세운 식 $${aRatio}$에서 $a$를 구해도 된다.`,
          k === 1
            ? `$${m * bx}$를 옮길 때 부호를 바꾸지 않아 $a=${ft(s.moved)}$를 얻었다.`
            : `$${m * bx}$를 옮길 때 부호를 바꾸지 않아 $${k}a=${(m + k) * px + m * bx}$로 놓고 $a=${ft(s.moved)}$를 얻었다.`,
        ],
        [
          yLine,
          f === 0
            ? `분모를 없애 $${yEq}$까지 정리했거나 좌표의 차의 비로 $${bRatio}$까지 세웠으나 $b$의 값을 틀렸다.`
            : `분자 $${m}\\times ${wr(by)}+${k}\\times ${wr(ay)}=${m * by + k * ay}$까지 계산했거나 좌표의 차의 비로 $${bRatio}$까지 세웠으나 $b$의 값을 틀렸다.`,
          f === 0
            ? `좌표의 차의 비로 세운 식 $${bRatio}$에서 $b$를 구해도 된다.`
            : `좌표의 차의 비로 세운 식 $${bRatio}$에서 $b$를 구해도 되고, 점 $${P("B")}$의 $y$좌표에서 점 $${P("A")}$의 $y$좌표를 뺀 값 $${ft(by)}-${wr(ay)}=${by - ay}$의 $\\dfrac{${m}}{${m + k}}$배를 점 $${P("A")}$의 $y$좌표에 더해 $${ft(ay)}+${wr(by - ay)}\\times \\dfrac{${m}}{${m + k}}=${ft(py)}$으로 구해도 된다.`,
          f === 0
            ? `양변에 $${m + k}$를 곱하지 않고 $${term(m, "b", true)}${sg(k * ay)}=${py}$로 놓아 $b=${ft(s.bare)}$를 얻었다.`
            : `분자에서 $${k}\\times ${wr(ay)}$의 부호를 반대로 계산해 $\\dfrac{${m * by - k * ay}}{${m + k}}$로 놓고 $b=${ft(s.bare)}$를 얻었다.`,
        ],
        `따라서 $a=${ft(ax)}$, $b=${ft(b)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    // 갈래 0: [ay, bx, m, k, px, py] · 갈래 1: [ay, bx, by, m, k, px]
    const [AY, BX] = v;
    const [BY, M, K, PX, PY] =
      form === 0
        ? [NaN, v[2], v[3], v[4], v[5]]
        : [v[2], v[3], v[4], v[5], NaN];
    need(M > 0 && K > 0 && M !== K, "내분의 비가 맞지 않습니다.");
    // 다른 길: 내분점 = A + t(B − A), t = m/(m+n). 분수로 정확히: a = (PX − t·BX)/(1 − t) = ((m+n)PX − m·BX)/n
    const [aN, aD] = [(M + K) * PX - M * BX, K];
    const [bN, bD] =
      form === 0
        ? [(M + K) * PY - K * AY, M]
        : [(M + K) * AY + M * (BY - AY), M + K];
    // 채점 줄마다의 중간값: 1 내분점의 x좌표(주어진 점) · 2 a · 3 b
    return res(
      `$a=${ft(aN / aD)}$, $b=${ft(bN / bD)}$`,
      [PX],
      [eq("a", n(aN, aD))],
      [eq("b", n(bN, bD))],
    );
  },
});
