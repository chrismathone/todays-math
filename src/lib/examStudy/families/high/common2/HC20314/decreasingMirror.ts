/** 14-8 감소하는 무리함수에서 서로 바뀌는 두 점은 대각선 밖에 놓인다. */
import { need, res, E, poly } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 계산 실수, 겹침이나 경계 판정 오류, 누락만 이어지고 그 결과를 바르게 정리하면 결론 $1$점이다. 답만 쓰면 정답일 때만 $1$점이다.";

type Args = [end: number, a: number, b: number, q: number];
const CASES: Args[] = [
  [1, 2, -2, 3],
  [0, 12, 13, 10],
];
const BRANCH = [
  "가지의 시작점이 다른 점과 대응",
  "서로 바뀌는 두 점이 안쪽에 있음",
] as const;
const point = (x: string | number, y: string | number) => `$(${x}, ${y})$`;
const list = (l: number, d: string, h: number) =>
  [point(l, h), point(d, d), point(h, l)].join(", ");
function solve(end: number, a: number, b: number, q: number) {
  const H = a * q + b,
    t = a * a - H,
    V = a * a - 4 * t;
  const L = (a - Math.sqrt(V)) / 2,
    R = a - L;
  const d = end
    ? `${q + a / 2}-\\sqrt{${H + (a * a) / 4}}`
    : String(q - (Math.sqrt(a * a + 4 * H) - a) / 2);
  const x = q - R,
    y = q - L;
  const answer = list(x, d, y),
    slips = [
      point(d, d),
      [point(x, y), point(d, d)].join(", "),
      point(x, y) + ", " + point(y, x),
      list(L, d, R),
      list(x, `${q + a / 2}+\\sqrt{${H + (a * a) / 4}}`, y),
    ];
  return { H, t, L, R, d, x, y, answer, slips };
}
function bad(...g: Args) {
  const [f, a, b, q] = g,
    { H, L, R, x, y, answer, slips } = solve(...g);
  if (
    a <= 0 ||
    !b ||
    q <= 0 ||
    a % 2 ||
    !Number.isInteger(L) ||
    L < 0 ||
    L >= R ||
    Number(L === 0) !== f
  )
    return "비대각선 두 점";
  if (
    (!f && !Number.isInteger(Math.sqrt(a * a + 4 * H))) ||
    slips.includes(answer) ||
    !(x < y)
  )
    return "부호와 교점";
  return false;
}
export const decreasingMirror = spec<Args>({
  key: "decreasing-mirror",
  format: "서술형",
  difficulty: "심화중",
  title: "감소하는 무리함수와 역함수의 그래프가 공유하는 점",
  ability: "reasoning",
  plan: "두 좌표가 같은 경우와 서로 바뀌는 경우를 나누고 두 좌표 모두 치역의 제한을 만족시키는지 본다.",
  why: "각 경우의 실근과 부호, 좌표 순서를 확인하고 두 점을 바꾸어도 원래 식에 맞는지 판단한다.",
  concepts: [1, 5],
  pre: [],
  bundle: "역함수",
  prompt:
    "함수 $f(x)=@$의 역함수를 $g$라 하자. 두 그래프 $y=f(x)$, $y=g(x)$의 교점의 좌표를 모두 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "무리함수의 값은 감소한다. 서로 대응하는 점 두 개가 정의역의 끝 또는 안쪽에서 생긴다.",
    when: "두 좌표가 같은 점만 적거나 두 점을 하나로 보거나 근호 밖의 상수를 빼먹으면 다른 답이 된다.",
    branch: BRANCH.join(" / "),
    load: "두 대응식 · 등호의 분기 · 부호와 순서",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, a, b, q) => [`h2f14:decrease:${(a * q + b) / (a * a)}`],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): string | false {
      const item = decreasingMirror.make(...g),
        w = independent(item.slots.map(String));
      return (
        (item.answer !== w.answer ||
          solve(...g).slips.includes(String(w.answer))) &&
        "맞바꾼 두 점을 대조한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 방향의 공통점");
    const [end, a, b, q] = g,
      { H, t, L, R, d, x, y, answer } = solve(...g);
    const m1: Marked = [
      `$u=${q}-x$, $v=${q}-y$로 놓으면 $u\\ge 0$, $v\\ge 0$이다. 두 식을 제곱하면 $v^{2}=${H}-${a}u$, $u^{2}=${H}-${a}v$이다. 빼서 정리하면 $(u-v)(u+v-${a})=0$이다.`,
      "두 식을 옳게 제곱했으나 정리 과정에 실수가 있다.",
      "원래 좌표로 두 식을 빼거나 합성식에서 인수분해해도 된다.",
      "교점은 모두 $y=x$ 위에 있다고 보았다.",
      undefined,
      { evidence: "서로의 입력과 출력인 두 식과 경우 구분" },
    ];
    const z = end
      ? `${-a / 2}+\\sqrt{${H + (a * a) / 4}}`
      : String(q - Number(d));
    const m2: Marked = [
      `$u=v$일 때 $u^{2}+${a}u-${H}=0$이다. 음의 근은 버리고 $u=${z}$를 택하면 $x=y=${d}$이다.`,
      "한 점의 방정식은 맞으나 계산이나 근을 고른 근거가 빠졌다.",
      "처음 식에 $y=x$를 넣어 부호에 맞는 근을 골라도 된다." + carry,
      "제곱한 식의 음의 근도 택했다.",
      undefined,
      { evidence: "두 좌표가 같은 점의 판정" },
    ];
    const m3: Marked = [
      `$u+v=${a}$이면 $u^{2}-${a}u${t ? "+" + t : ""}=0$이므로 $(u,v)=(${L},${R}),(${R},${L})$이다. $f(${x})=${y}$, $f(${y})=${x}$이므로 ${point(x, y)}, ${point(y, x)}도 교점이다.`,
      "두 값은 구했으나 한 순서만 확인하거나 두 순서 모두 근거가 빠졌다.",
      "두 순서 모두 원식에 대입하거나 부호 조건 아래 제곱식과 원식이 동치임을 보이면 $2$점이다." +
        carry,
      end
        ? "근호 안이 $0$인 점을 빼서 두 점을 놓쳤다."
        : "서로 대칭인 두 점을 한 점으로 셌다.",
      undefined,
      { evidence: "두 순서의 좌표와 성립 근거" },
    ];
    return {
      branch: BRANCH[end]!,
      form: 0,
      slots: [`${q}-\\sqrt{${linear(a, b)}}`],
      answer,
      answerError: "한 순서의 좌표만 결론에 썼다. " + conclusion,
      steps: [
        "교점 $(x,y)$에서는 $y=f(x)$, $x=f(y)$가 함께 성립한다.",
        m1,
        m2,
        m3,
        `따라서 구하는 교점은 ${answer}이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[]) {
  const [, out, r] = s[0]!.match(/^(\d+)-\\sqrt\{([^}]+)\}$/)!;
  const [a, b] = readLinear(r!),
    q = Number(out);
  // x=y이면 (q-x)²=ax+b를 x에 대해 푼다. 나머지 두 점은 함수의 두 번 대입으로 검사한다.
  const k = q + a / 2,
    rad = k * k - q * q + b,
    d = k - Math.sqrt(rad);
  const f = (x: number) => q - Math.sqrt(a * x + b),
    possible: number[] = [];
  for (let i = -200; i <= 200; i++) {
    const x = i / 2,
      y = f(x);
    if (x !== y && f(y) === x) possible.push(x);
  }
  need(possible.length === 2 && Math.abs(f(d) - d) < 1e-8, "교점의 좌표");
  const D = Number.isInteger(d) ? String(d) : `${k}-\\sqrt{${rad}}`;
  return res(
    list(possible[0]!, D, possible[1]!),
    [poly([-a, a * q + b], "v"), poly([-a, a * q + b], "u")],
    [E(D)],
    [...possible],
  );
}
