/**
 * 3-1 수직선 위 선분의 내분점 (기본 · 객관식 · 그림 없음). 설계 문서 `high-common2-design-20101-20104.md` §7.3.
 *
 * 판단 하나: 선분 AB 를 m:n 으로 내분하는 점은 (mb+na)/(m+n) — 끝점 B 쪽에 m 을 곱한다.
 *
 * 같은 수: 평행이동(두 끝점에 같은 수를 더함) · 배수 · 부호 · 맞바꿈(A 와 B, m 과 n)을 지우면 남는 것은 비의 묶음
 * {m, n} 하나뿐이다. 그래서 m, n 이 5 이하인 서로소 쌍(m ≠ n) 아홉이 이 유형의 전부이고, 열을 채우지 못해 아홉에서
 * 멈춘다(과목의 «유형마다 열»은 상한이다). 비를 6 이상으로 넓히면 분모가 7 을 넘어 기본 문항의 계산이 아니다.
 */
import { int, n, need, res } from "../../check";
import { aim, seat } from "../../more";
import { wrap } from "../../mp";
import { spec, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";

const KEY = "divide-on-line";
type Args = [a: number, b: number, m: number, k: number];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
const RATIOS: readonly (readonly [number, number])[] = [1, 2, 3, 4, 5].flatMap(
  (m) =>
    [1, 2, 3, 4, 5]
      .filter((k) => k !== m && gcd(m, k) === 1)
      .map((k) => [m, k] as const),
);
const ENDS = [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8];
const pt = "\\mathrm";

/**
 * 오답마다 값 · 까닭 · 다시 구한 값. 다시 구한 값은 «A 에서 B 쪽으로 한 칸 t = (b-a)/(m+n) 씩 간다»는 다른 길로
 * 같은 잘못을 따라간 것이다(`audit`가 둘이 같은지 본다).
 */
function slips(a: number, b: number, m: number, k: number) {
  const t = (b - a) / (m + k);
  const out: { v: number; why: string; again: number }[] = [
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
      why: `점 $${pt}{A}$에서 점 $${pt}{B}$의 반대쪽으로 $${Math.abs(m * t)}$만큼 갔다.`,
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
  const seen = new Set<number>([p]);
  return slips(a, b, m, k).filter((s) => !seen.has(s.v) && seen.add(s.v));
};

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
      "두 끝점은 0 이 아닌 -8 ~ 8 의 정수, 비는 5 이하의 서로소인 두 자연수(같지 않음)",
    when: "내분점이 정수이다(b-a 가 m+n 의 배수). 내분점이 원점이면 «나누지 않은» 오답이 정답과 같아 뺀다.",
    branch: "두 끝점이 원점의 같은 쪽 / 두 끝점 사이에 원점",
    load: "두 끝점 사이는 12 이하, 정답과 다른 오답 넷 이상",
    each: () =>
      spread(
        ENDS.flatMap((a) =>
          ENDS.flatMap((b) => RATIOS.map(([m, k]): Args => [a, b, m, k])),
        ),
        KEY,
      ),
    test: (a, b, m, k) =>
      (a === b && "두 끝점이 같다") ||
      ((b - a) % (m + k) !== 0 && "내분점이 정수가 아니다") ||
      (Math.abs(b - a) > 12 && "두 끝점이 멀다") ||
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
    return aim(
      {
        branch: a * b > 0 ? "두 끝점이 원점의 같은 쪽" : "두 끝점 사이에 원점",
        slots: [a, b, m, k],
        answer: `$${p}$`,
        steps: [
          `선분 $\\overline{${pt}{AB}}$를 $${m}:${k}$로 내분하는 점의 좌표는 끝점 $${pt}{B}$의 좌표에 $${m}$을, 끝점 $${pt}{A}$의 좌표에 $${k}$를 곱해 더한 뒤 $${m}+${k}$로 나눈 값이다.`,
          `$${pt}{P}=\\dfrac{${m}\\times ${wrap(b)}+${k}\\times ${wrap(a)}}{${m}+${k}}=\\dfrac{${m * b + k * a}}{${m + k}}=${p}$`,
        ],
        wrong,
      },
      seat([a, b, m, k]),
    );
  },
  check([a, b, m, k]) {
    const [A, B, M, K] = [a, b, m, k].map(int);
    need(A !== B && M > 0 && K > 0, "내분이 아닙니다.");
    // 다른 길: A 에서 B 쪽으로 AB 의 m/(m+n) 만큼 간다.
    return res(n(A * (M + K) + (B - A) * M, M + K));
  },
});
