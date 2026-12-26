import {
  answer,
  secondMark,
  frac,
  m,
  mark,
  need,
  numbers,
  square,
  type Case,
  type ReasoningFamily,
} from "./shared";
const sine = m`$0^{\circ}<x<30^{\circ}$이고 $\sqrt{(2\sin x-1)^{2}}+\sin x=\dfrac{#}{#}$이다. 수아는 $t=2\sin x-1$로 놓고 $\sqrt{(2\sin x-1)^{2}}=\sqrt{t^{2}}=t$라고 썼다. 처음 틀린 등식을 찾아 각의 범위를 근거로 고치고, $\cos x$의 값을 구하는 과정을 설명하시오.`;
const cosine = m`$45^{\circ}<x<90^{\circ}$이고 $\sqrt{(\cos x-\sin x)^{2}}+\cos x=\dfrac{#}{#}$이다. 민수는 $t=\cos x-\sin x$로 놓고 $\sqrt{(\cos x-\sin x)^{2}}=\sqrt{t^{2}}=t$라고 썼다. 처음 틀린 등식을 찾아 각의 범위를 근거로 고치고, $\tan x$의 값을 구하는 과정을 설명하시오.`;
const populate = (pattern: string, n: number, d: number) =>
  pattern.replace("#", String(n)).replace("#", String(d));
function item(second: boolean): Case {
  const a = second ? 35 : 7,
    b = second ? 12 : 24,
    h = second ? 37 : 25;
  const value = frac(a, h),
    ratio = second ? frac(a, b) : frac(b, h);
  const reason = second
    ? m`$\sin x>\sin45^{\circ}=\cos45^{\circ}>\cos x$`
    : m`$\sin x<\sin30^{\circ}=\dfrac{1}{2}$`;
  const corrected = second ? m`\sin x-\cos x` : m`1-2\sin x`;
  const dest = second ? m`\tan x` : m`\cos x`;
  const den = second ? b : h;
  return {
    parameters: { bound: second ? 45 : 30, n: second ? a : h - a, h },
    branch: second ? "두 직각변의 대소를 견줌" : "특수각과 견줌",
    content: populate(second ? cosine : sine, second ? a : h - a, h),
    answer: answer(`${dest}=${ratio}`),
    steps: [
      second
        ? m`각이 커지면 사인 값은 커지고 코사인 값은 작아지므로 ${reason}이다.`
        : m`예각의 크기가 커지면 사인 값이 커지므로 ${reason}이다.`,
      second ? m`따라서 $\cos x-\sin x<0$이다.` : m`따라서 $2\sin x-1<0$이다.`,
      m`음수의 제곱에서 양의 제곱근을 취하면 처음 수와 부호가 반대이므로 마지막 등식 $\sqrt{t^{2}}=t$가 틀렸다. 바르게 쓰면 $\sqrt{t^{2}}=-t=${corrected}$이다.`,
      second
        ? m`주어진 식은 $\sin x-\cos x+\cos x=${value}$이므로 $\sin x=${value}$이다.`
        : m`식을 정리하면 $1-2\sin x+\sin x=\dfrac{18}{25}$이므로 $\sin x=${value}$이다.`,
      m`한 예각의 크기가 $x$인 직각삼각형에서 빗변의 길이를 $${h}$로 잡으면 이 각의 맞은편 변의 길이는 $${a}$이다.`,
      m`피타고라스 정리에 의하여 나머지 한 변의 길이는 $\sqrt{${h}^{2}-${a}^{2}}=${b}$이다.`,
      m`따라서 $${dest}=\dfrac{${second ? a : b}}{${den}}$이다.`,
    ],
    methods: [
      mark(
        m`${reason}임을 이용해 마지막 등식 $\sqrt{t^{2}}=t$를 고쳐 $\sqrt{t^{2}}=-t=${corrected}$로 쓴다.`,
        "부호를 고쳤지만 주어진 각의 범위로 그 까닭을 밝히지 않았다.",
        "직각삼각형의 두 직각변이나 특수각에서의 길이를 비교해 부호를 설명해도 만점이다.",
        "제곱을 풀 때 원래 식의 부호를 그대로 두었다.",
      ),
      secondMark(
        m`$\sin x=${value}$에서 직각삼각형의 세 변을 찾아 $${dest}=${ratio}$를 얻는다.`,
        "사인 값은 구했으나 구하려는 비에 쓸 변을 잘못 골랐다.",
        "빗변을 $1$로 잡고 나머지 두 변을 분수로 구해도 만점이다.",
        "삼각비의 분자와 분모를 거꾸로 놓았다.",
      ),
    ],
  };
}
// 발문에서 얻은 비를 직각삼각형에 놓고 길이와 각의 범위를 모두 확인한다.
function read(content: string) {
  const second = content.includes("\\tan x");
  const [n, d] = numbers(content, second ? cosine : sine) as [number, number];
  const y = second ? n : d - n;
  const x = square(d * d - y * y);
  need(second ? y > x : 2 * y < d);
  need(Math.abs(second ? x - y : 2 * y - d) + (second ? x : y) === n);
  return { second, y, x, d };
}
export const signReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-trig-root-error",
  grade: "중3",
  section: "삼각비의 값",
  title: "각의 범위로 제곱근 풀이의 부호 고치기",
  difficulty: "심화하",
  directSelectionOnly: true,
  insight:
    "제곱하기 전 식이 음수인지 먼저 살펴야 한다. 바르게 구한 삼각비를 직각삼각형의 두 변에 옮겨 다른 삼각비를 구한다.",
  cases: [item(false), item(true)],
  solve(content, figure) {
    need(!figure);
    const { second, x, y, d } = read(content);
    return answer(second ? m`\tan x=${frac(y, x)}` : m`\cos x=${frac(x, d)}`);
  },
  methodEvidence(content) {
    const { second, y, d } = read(content);
    return [
      [second ? m`\sin x-\cos x` : m`1-2\sin x`],
      [m`\sin x=${frac(y, d)}`],
    ];
  },
};
