/**
 * 3-1 수직선 위 선분의 내분점 (기본 · 객관식 · 그림 없음). 설계 문서 `high-common2-design-20101-20104.md` §7.3.
 *
 * 판단 하나: 선분 AB 를 m:n 으로 내분하는 점은 (mb+na)/(m+n) — 끝점 B 쪽에 m 을 곱한다.
 *
 * 같은 수: 평행이동(두 끝점에 같은 수를 더함) · 배수 · 부호 · 맞바꿈(A 와 B, m 과 n)을 지우면 남는 것은 비의 묶음
 * {m, n} 하나뿐이다. 선분의 길이를 m+n 의 두 배 이상(첫 검토 2-1) · 18 이하로 두고 비의 합을 8 이하로 묶어, 서로소 쌍(m ≠ n)
 * {1,2} {1,3} {1,4} {1,5} {1,6} {1,7} {2,3} {2,5} {3,4} {3,5} 열이 이 유형의 전부다.
 * 갈래는 비의 앞 수가 작은가 · 큰가다(끝점이 원점의 같은 쪽인 조건은 길이 조건 뒤에 {1,2} 하나만 남아 갈래가 못 된다).
 */
import { int, n, need, res } from "../../check";
import { aim, seat } from "../../more";
import { wrap } from "../../mp";
import { spec, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";

const KEY = "divide-on-line";
type Args = [a: number, b: number, m: number, k: number];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
const RATIOS: readonly (readonly [number, number])[] = [
  1, 2, 3, 4, 5, 6, 7,
].flatMap((m) =>
  [1, 2, 3, 4, 5, 6, 7]
    .filter((k) => k !== m && gcd(m, k) === 1 && m + k <= 8)
    .map((k) => [m, k] as const),
);
// ±9 까지 — 비의 합이 8 인 1:7 · 3:5 는 길이 16 이 들어야 하는데 ±8 안에서는 8 과 -8(원점에 대해 맞서는 수 — 재검토 나)뿐이다.
const ENDS = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const pt = "\\mathrm";

/**
 * 오답마다 값 · 까닭 · 다시 구한 값. 다시 구한 값은 «A 에서 B 쪽으로 한 칸 t = (b-a)/(m+n) 씩 간다»는 다른 길로
 * 같은 잘못을 따라간 것이다(`audit`가 둘이 같은지 본다).
 */
function slips(a: number, b: number, m: number, k: number) {
  const t = (b - a) / (m + k);
  const s = Math.sign(b - a);
  const out: { v: number; why: string; again: number }[] = [
    // 첫 오답은 선분 위 · 정답과 같은 쪽의 점이다(첫 검토 2-2 — 위치만으로 정답이 하나가 되지 않게). 비의 합을 무시하고
    // 비의 수만큼 간 점: m < n 이면 A 쪽, m > n 이면 B 쪽(길이가 m+n 의 두 배 이상이라 정답과 같은 쪽에 놓인다).
    m < k
      ? {
          v: a + m * s,
          why: `비의 합을 보지 않고 점 $${pt}{A}$에서 점 $${pt}{B}$ 쪽으로 비의 앞 수 $${m}$만큼 간 점을 구했다.`,
          again: a + (m * (b - a)) / Math.abs(b - a),
        }
      : {
          v: b - k * s,
          why: `비의 합을 보지 않고 점 $${pt}{B}$에서 점 $${pt}{A}$ 쪽으로 비의 뒤 수 $${k}$만큼 간 점을 구했다.`,
          again: b - (k * (b - a)) / Math.abs(b - a),
        },
    {
      v: (m * a + k * b) / (m + k),
      why: `비를 거꾸로 곱해 $\\dfrac{${m}\\times ${wrap(a)}+${k}\\times ${wrap(b)}}{${m + k}}$을 계산했다.`,
      again: a + k * t,
    },
    {
      v: m * b + k * a,
      why: `분자 $${m}\\times ${wrap(b)}+${k}\\times ${wrap(a)}$를 $${m}+${k}$로 나누지 않았다.`,
      again: (m + k) * (a + m * t),
    },
    {
      v: Math.abs(m * t),
      why: `선분 $\\overline{${pt}{AP}}$의 길이 $${Math.abs(m * t)}$를 점 $${pt}{P}$의 좌표로 답했다.`,
      again: Math.abs(b - a) - Math.abs(k * t),
    },
    {
      v: a - m * t,
      why: `점 $${pt}{A}$에서 점 $${pt}{B}$의 반대쪽으로 선분 $\\overline{${pt}{AP}}$의 길이 $${Math.abs(m * t)}$만큼 갔다.`,
      again: 2 * a - (a + m * t),
    },
  ];
  // 정수가 될 때만 보기가 되는 잘못
  if (Number.isInteger((m * (b - a)) / k))
    out.push({
      v: a + (m * (b - a)) / k,
      why: `$\\overline{${pt}{AP}}:\\overline{${pt}{PB}}=${m}:${k}$를 $\\overline{${pt}{AP}}:\\overline{${pt}{AB}}=${m}:${k}$로 읽었다.`,
      again: a + (m * (m + k) * t) / k,
    });
  if (Number.isInteger((a + b) / 2))
    out.push({
      v: (a + b) / 2,
      why: `비를 보지 않고 두 끝점의 한가운데, 곧 중점의 좌표를 구했다.`,
      again: a + ((m + k) * t) / 2,
    });
  return out;
}
const answerOf = (a: number, b: number, m: number, k: number) =>
  (m * b + k * a) / (m + k);
/** 정답과 다르고 서로 다른 오답 */
const distinct = (a: number, b: number, m: number, k: number) => {
  const p = answerOf(a, b, m, k);
  // 정답과 부호만 다른 값은 쓰지 않는다(재검토 나 — 그런 짝이 하나뿐이면 부호만 보고 고른다).
  const seen = new Set<number>([p, -p]);
  return slips(a, b, m, k).filter((s) => !seen.has(s.v) && seen.add(s.v));
};
/** 선분 위(두 끝점은 빼고)에 있는 값인가 */
const inside = (a: number, b: number, v: number) =>
  v > Math.min(a, b) && v < Math.max(a, b);

export const divideOnLine = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "수직선 위 선분의 내분점",
  ability: "calculation",
  plan: "선분 AB 를 m:n 으로 내분하는 점의 좌표 (mb+na)/(m+n) 에 두 끝점의 좌표와 비를 넣는다.",
  why: "내분점의 공식을 한 번 적용한다. 판단할 것은 비의 앞 수 m 을 끝점 B 쪽에 곱한다는 것 하나이다.",
  concepts: [1],
  pre: [],
  // 3-2(좌표평면)와 같은 판단 — 묶음의 첫 유형이라 `drop` 이 없다.
  bundle: "내분점의 공식",
  prompt: `수직선 위의 두 점 $${pt}{A}(@)$, $${pt}{B}(@)$에 대하여 선분 $\\overline{${pt}{AB}}$를 $@:@$로 내분하는 점 $${pt}{P}$의 좌표는?`,
  args: [],
  more: {
    domain:
      "두 끝점은 0 이 아닌 -9 ~ 9 의 정수, 비는 합이 8 이하인 서로소인 두 자연수(같지 않음)",
    when: "내분점이 정수이다(b-a 가 m+n 의 배수). 선분의 길이가 m+n 의 두 배 이상이다(같으면 «A 에서 m 만큼 간다»는 잘못이 정답을 낸다 — 첫 검토 2-1). 내분점이 원점이면 «나누지 않은» 오답이 정답과 같아 뺀다. 두 끝점이 원점에 대해 맞서지 않는다. 정답을 넣어 보기 셋 이상이 선분 위(끝점은 빼고)에 있고, 정답과 부호만 다른 보기는 쓰지 않는다(재검토 가 · 나).",
    branch: "A 쪽 비가 작다(m<n) / A 쪽 비가 크다(m>n)",
    load: "두 끝점 사이는 18 이하, 정답과 다른 오답 넷 이상(선분 위 · 정답과 같은 쪽의 오답 하나를 넣는다)",
    each: () =>
      spread(
        ENDS.flatMap((a) =>
          ENDS.flatMap((b) => RATIOS.map(([m, k]): Args => [a, b, m, k])),
        ),
        KEY,
      ),
    test: (a, b, m, k) =>
      (a === b && "두 끝점이 같다") ||
      (a === -b && "두 끝점이 원점에 대해 맞선다(재검토 나)") ||
      ((b - a) % (m + k) !== 0 && "내분점이 정수가 아니다") ||
      (Math.abs(b - a) < 2 * (m + k) &&
        "선분의 길이가 m+n 의 두 배보다 짧다") ||
      (answerOf(a, b, m, k) === 0 && "내분점이 원점") ||
      (distinct(a, b, m, k).length < 4 && "서로 다른 오답이 넷이 안 된다"),
    // 평행이동 · 배수 · 부호 · 맞바꿈을 지운 열쇠(머리 주석)
    twin: (_a, _b, m, k) => `div:${Math.min(m, k)}:${Math.max(m, k)}`,
    same: (_a, _b, m, k) => [`div:${Math.min(m, k)}:${Math.max(m, k)}`],
    count: 10,
    audit(a, b, m, k) {
      const p = a + m * ((b - a) / (m + k));
      if (p !== answerOf(a, b, m, k))
        return "정답을 다른 길로 구한 값과 다르다";
      for (const s of slips(a, b, m, k))
        if (s.v !== s.again)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(a, b, m, k) {
    const p = answerOf(a, b, m, k);
    const wrong: Wrong[] = distinct(a, b, m, k).map((s) => [s.v, s.why]);
    const item = {
      branch: m < k ? "A 쪽 비가 작다(m<n)" : "A 쪽 비가 크다(m>n)",
      slots: [a, b, m, k],
      answer: `$${p}$`,
      steps: [
        `선분 $\\overline{${pt}{AB}}$를 $${m}:${k}$로 내분하는 점의 좌표는 끝점 $${pt}{B}$의 좌표에 $${m}$을, 끝점 $${pt}{A}$의 좌표에 $${k}$를 곱해 더한 뒤 $${m}+${k}$로 나눈 값이다.`,
        `따라서 점 $${pt}{P}$의 좌표는 $\\dfrac{${m}\\times ${wrap(b)}+${k}\\times ${wrap(a)}}{${m}+${k}}=\\dfrac{${m * b + k * a}}{${m + k}}=${p}$이다.`,
      ],
      wrong,
    };
    // 선분 위 · 정답과 같은 쪽의 오답(첫 오답)이 보기 넷에 들도록, 빠지면 정답 자리를 옮겨 다시 놓는다.
    // 또 정답을 넣어 보기 셋 이상이 선분 위에 있어야 한다(재검토 가 — 위치만으로 지워지지 않게).
    const side = wrong[0];
    const target = seat([a, b, m, k]);
    for (const at of [target, 1, 2, 3]) {
      const out = aim(item, at);
      const four = (out.wrong ?? []).slice(0, 4);
      if (
        four.includes(side) &&
        four.filter(([v]) => inside(a, b, Number(v))).length >= 2
      )
        return out;
    }
    throw Error("선분 위의 보기가 셋이 안 된다");
  },
  check([a, b, m, k]) {
    const [A, B, M, K] = [a, b, m, k].map(int);
    need(A !== B && M > 0 && K > 0, "내분이 아닙니다.");
    // 다른 길: A 에서 B 쪽으로 AB 의 m/(m+n) 만큼 간다.
    return res(n(A * (M + K) + (B - A) * M, M + K));
  },
});
