import { check, mark, read } from "../g4Medium/common";
import { range, numbers } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Strip = readonly [size: number, top: string, bottom: string];
const strips: readonly Strip[] = [
  [27, "○△□", "○○□△"],
  [26, "○○△", "○□□△"],
  [35, "○△○□", "○△△"],
  [34, "○△△□", "○○□"],
  [29, "○△□", "○□△△"],
  [44, "○○△□", "○△△"],
  [27, "○△□○", "○□△○△□"],
  [26, "○□△○", "□△△○□○"],
  [37, "○△", "□△○"],
  [62, "○△", "○□△○□"],
  [43, "△○", "△△□○□"],
  [47, "△△○□", "○□△○△○"],
];

const symbols = (s: string) =>
  `$${s.replaceAll("○", "\\bigcirc").replaceAll("△", "\\triangle").replaceAll("□", "\\square")}$`;
const reversed = (s: string) => [...s].reverse().join("");

function strip([size, top, bottom]: Strip): ReasoningCase {
  const b = bottom.length,
    t = top.length;
  const rest = size % b,
    full = Math.floor(size / b);
  const left = reversed(bottom.slice(0, rest)) + reversed(bottom.slice(rest));
  let length = t;
  while (length % b) length += t;
  const up = top.repeat(length / t),
    down = left.repeat(length / b);
  const same = range(1, length).filter((i) => up[i - 1] === down[i - 1]);
  const repeats = Math.floor(size / length),
    tail = size % length;
  const extra = same.filter((i) => i <= tail);
  const count = repeats * same.length + extra.length;
  const before = (extra.length ? repeats : repeats - 1) * length;
  const place = (extra.length ? extra : same).at(-1)!;
  const last = before + place;
  check(rest && same.length >= 2 && tail && up[place - 1] === down[place - 1]);
  const answer = `모두 $${count}$칸이고, 맨 오른쪽은 왼쪽에서 $${last}$번째 칸`;
  const fromRight = size - last + 1;
  const atTop = ((last - 1) % t) + 1,
    atBottom = ((fromRight - 1) % b) + 1;
  check(top[atTop - 1] === bottom[atBottom - 1]);
  const locate = (place: number, span: number, slot: number) =>
    slot === span
      ? `$${place}\\div${span}=${place / span}$이므로 $${place / span}$묶음의 맨 끝인 $${span}$번째`
      : `$${place}=${span}\\times${Math.floor(place / span)}+${slot}$이므로 묶음의 $${slot}$번째`;
  return {
    parameters: { size, top, bottom },
    branch:
      extra.length === 0
        ? "남은 곳에 일치 없음"
        : extra.length === same.length
          ? "같은 자리가 남은 곳에 모두 나타남"
          : "같은 자리가 남은 곳에 일부 나타남",
    content: `위아래로 나란한 두 줄에 각각 $${size}$칸이 있다. 위는 왼쪽 끝부터 ${symbols(top)} 순서를, 아래는 오른쪽 끝부터 ${symbols(bottom)} 순서를 되풀이하여 한 칸에 도형 하나씩 그린다.\n\n위아래 도형이 같은 칸은 모두 몇 칸이며, 그중 맨 오른쪽 칸은 왼쪽에서 몇 번째인지 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 줄을 같은 쪽에서 읽어야 마주 보는 도형을 비교하기 쉽다. 아래는 오른쪽에서 $${b}$칸씩 채우므로 $${size}=${b}\\times${full}+${rest}$에서 왼쪽 끝에 $${rest}$칸이 남는다.`,
      `남은 곳에도 오른쪽부터 묶음의 처음 ${symbols(bottom.slice(0, rest))} 순서로 그린다. 왼쪽에서 읽으면 ${symbols(reversed(bottom.slice(0, rest)))} 다음에 온전한 묶음을 거꾸로 읽은 ${symbols(reversed(bottom))} 순서가 이어진다. 오른쪽에서 같은 묶음이 이어지므로 왼쪽에서 읽을 때도 $${b}$칸 뒤에는 매번 같은 모양이 온다. 따라서 왼쪽부터는 ${symbols(left)} 묶음이 되풀이된다.`,
      `위의 묶음이 끝나는 칸을 왼쪽부터 차례로 쓰면 ${numbers(range(1, length / t).map((k) => k * t))}번째가 나온다. 이 중 $${length}$칸에는 위의 $${t}$칸 묶음이 $${length}\\div${t}=${length / t}$번, 아래의 $${b}$칸 묶음이 $${length}\\div${b}=${length / b}$번씩 꼭 들어간다. 그다음에는 두 줄이 모두 처음 순서부터 다시 시작하므로 $${length}$칸씩 끊어도 된다.`,
      `처음 $${length}$칸의 위는 ${symbols(up)}, 아래는 ${symbols(down)} 순서이다. 왼쪽부터 하나씩 짝지으면 ${same.map((i) => `$${i}$번째의 ${symbols(up[i - 1])}`).join(", ")}만 서로 같다.`,
      `$${size}=${length}\\times${repeats}+${tail}$이므로 온전한 $${repeats}$묶음에서 같은 칸은 $${same.length}\\times${repeats}=${same.length * repeats}$칸이다.`,
      extra.length
        ? `끝에 남은 $${tail}$칸에서는 처음 묶음의 $1$번째부터 $${tail}$번째까지가 다시 나온다. 이 중 ${numbers(extra)}번째가 같으므로 모두 $${same.length * repeats}+${extra.length}=${count}$칸이다. 마지막으로 같은 곳은 $${length}\\times${repeats}=${before}$칸 뒤의 $${place}$번째이므로 $${before}+${place}=${last}$번째이다.`
        : `끝의 $${tail}$칸은 같아지는 첫 자리인 $${same[0]}$번째까지 이르지 못한다. 따라서 마지막으로 같은 곳은 마지막 온전한 묶음의 $${place}$번째이다. 그 앞에는 $${length}\\times${repeats - 1}=${before}$칸이 있으므로 $${before}+${place}=${last}$번째이다.`,
      `실제로 이 칸은 오른쪽에서 $${size}-${last}+1=${fromRight}$번째이다. 위는 ${locate(last, t, atTop)}이고, 아래는 ${locate(fromRight, b, atBottom)}이므로 둘 다 ${symbols(top[atTop - 1])}이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `오른쪽부터 그린 아래 줄의 왼쪽 끝 $${rest}$칸을 고려해 왼쪽부터 읽은 반복 묶음 ${symbols(left)}을 얻는다.`,
        `$${b}$칸씩 나누어 왼쪽에 $${rest}$칸이 남는다는 것만 밝힌다.`,
        `왼쪽 끝이 오른쪽에서 $${size}$번째임을 이용하여 아래 줄에서 오른쪽으로 한 칸씩 가며 묶음 속 차례를 거슬러 찾는다.`,
        `아래 줄도 왼쪽부터 ${symbols(bottom)} 순서라고 읽는다.`,
      ),
      mark(
        `두 줄이 $${length}$칸 뒤에 함께 처음 순서로 돌아옴을 설명하고 묶음마다 같은 $${same.length}$곳을 찾는다.`,
        `처음 $${length}$칸에서 같은 곳을 찾지만 다음 묶음에서도 같은 까닭을 보이지 못한다.`,
        `위의 ${symbols(top)}에서 각 모양이 나타나는 자리와 아래의 ${symbols(bottom)}에서 같은 모양이 나타나는 자리를 따로 적어 겹치는 곳만 센다.`,
        `위쪽 한 묶음인 $${t}$칸만 살피고 아래쪽도 그 뒤에서 첫 순서로 되돌아간다고 본다.`,
      ),
      mark(
        `끝의 $${tail}$칸에서 $${extra.length}$곳만 더하고 $${last}$번째가 마지막인 이유를 설명한다.`,
        `온전한 묶음의 $${repeats * same.length}$곳을 맞혔으나 남은 칸을 확인하지 않는다.`,
        `오른쪽부터 거꾸로 세어 처음 같은 곳인 $${fromRight}$번째를 찾고, 나머지 자리도 모두 짝지어 전체 수와 왼쪽에서의 차례를 확인한다.`,
        `오른쪽에서 $${fromRight}$번째인 칸을 왼쪽에서 $${size - fromRight}$번째라고 적어 한 칸 앞을 고른다.`,
      ),
    ],
  };
}

export const patternsFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-patterns",
  grade: "초4",
  section: "1-6-2 도형의 배열에서 규칙 찾기",
  title: "양 끝에서 그려 온 두 줄의 도형",
  difficulty: "심화중",
  insight:
    "오른쪽에서 시작한 묶음의 남은 부분을 먼저 읽고 두 줄이 함께 되풀이되는 길이를 찾는다. 끝의 덜 찬 묶음까지 살펴야 마지막 위치가 정해진다.",
  cases: strips.map(strip),
  solve(content, figure) {
    const [size, t, b] = read(
      content,
      /^위아래로 나란한 두 줄에 각각 \$([1-9]\d?)\$칸이 있다\. 위는 왼쪽 끝부터 \$((?:\\(?:bigcirc|triangle|square)){2,6})\$ 순서를, 아래는 오른쪽 끝부터 \$((?:\\(?:bigcirc|triangle|square)){2,6})\$ 순서를 되풀이하여 한 칸에 도형 하나씩 그린다\.\n\n위아래 도형이 같은 칸은 모두 몇 칸이며, 그중 맨 오른쪽 칸은 왼쪽에서 몇 번째인지 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const top = t.split("\\").slice(1),
      bottom = b.split("\\").slice(1);
    const row = Array<string>(+size);
    for (let i = 0; i < +size; i++)
      row[row.length - 1 - i] = bottom[i % bottom.length];
    const spots = row
      .map((v, i) => (v === top[i % top.length] ? i + 1 : 0))
      .filter(Boolean);
    check(spots.length);
    return `모두 $${spots.length}$칸이고, 맨 오른쪽은 왼쪽에서 $${spots.at(-1)}$번째 칸`;
  },
};
