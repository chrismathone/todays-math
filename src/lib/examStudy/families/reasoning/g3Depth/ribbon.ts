import type { ReasoningCase } from "../types";
import { minus, only, plus, times } from "./shared";

// A motif can occur several times in one repeat. Neither end by itself
// tells how many stars occur in the incomplete part of the strip.
const strips = [
  ["별별달별달해", 33, "별", "달"],
  ["별달해별별달달", 54, "달", "별"],
  ["별달해달달해달해", 59, "해", "해"],
  ["별달별달별해달해해", 41, "해", "달"],
  ["별달달별별해", 64, "별", "달"],
  ["별별달달해별달", 46, "달", "별"],
  ["별달해달별달해별", 62, "별", "별"],
  ["별달달해달해달별해", 69, "해", "해"],
  ["별별달해해별", 53, "별", "별"],
  ["별달달해해달달", 66, "달", "달"],
  ["별달해달달해별달", 29, "달", "해"],
  ["별별달달별달해달해", 61, "별", "별"],
  ["별달해달달별", 58, "달", "별"],
  ["별달달해달별별", 25, "달", "달"],
  ["별달달해달별해별", 46, "달", "달"],
  ["별달해해별별해별달", 76, "별", "별"],
] as const;

function make([
  pattern,
  length,
  first,
  last,
]: (typeof strips)[number]): ReasoningCase {
  const width = pattern.length;
  const blocks = Math.floor(length / width),
    used = blocks * width,
    rest = length - used;
  const count = (word: string) => word.split("별").length - 1;
  const stars = count(pattern),
    whole = stars * blocks;
  const trials = Array.from(pattern, (mark, i) => ({
    mark,
    position: i + 1,
    tail: (pattern + pattern).slice(i, i + rest),
  })).filter((t) => t.mark === first);
  const { position, tail } = only(trials.filter((t) => t.tail.endsWith(last)));
  const wrong = trials.find((t) => count(t.tail) !== count(tail))!;
  const wraps = position + rest - 1 > width;
  const answer = `${whole + count(tail)}개`;
  const positions = trials.map((t) => t.position).join(", ");
  const prints = (word: string) => [...word].join("·");
  return {
    parameters: { pattern, length, first, last },
    branch: wraps ? "across-repeat" : "inside-repeat",
    content: `한 칸에 무늬 하나씩, 왼쪽부터 ‘${prints(pattern)}’ 순서가 계속 반복되는 긴 띠가 있습니다. 중간에서 연달아 ${length}칸을 잘라 방향을 그대로 두었습니다. 맨 왼쪽은 ${first} 무늬, 맨 오른쪽은 ${last} 무늬입니다. 잘라 낸 띠의 별 무늬는 모두 몇 개인지, 두 끝을 어떻게 이용했는지 설명하며 구하세요.`,
    answer,
    steps: [
      `한 묶음의 중간에서 잘라도 묶음 뒤쪽을 지나면 빠진 앞쪽 무늬가 다음 묶음에서 이어진다. 따라서 어디에서 시작해도 연달아 ${width}칸을 세면 별이 ${stars}개씩 있다.`,
      `왼쪽부터 ${width}칸씩 묶으면 ${times(width, blocks)}, ${minus(length, used)}이다. ${rest}칸은 ${width}칸보다 짧으므로 온전한 묶음은 ${blocks}개이고 별은 여기까지 ${times(stars, blocks)}개이다.`,
      `한 묶음씩 지나면 같은 자리로 돌아온다. 따라서 남은 ${rest}칸도 잘라 낸 띠의 첫 칸과 같은 자리에서 시작한다. 문제에 적힌 순서에 왼쪽부터 번호를 붙이면 ${first} 무늬의 자리는 차례로 ${positions}이다.`,
      `첫 칸도 세어 ${rest}칸씩 읽고, 끝에 닿으면 처음부터 이어 읽는다. ${trials.map((t) => `${t.position}번째에서 시작하면 ‘${prints(t.tail)}’`).join(", ")}이다.`,
      `오른쪽 끝이 ${last} 무늬인 것은 ${position}번째에서 시작한 경우뿐이다. ${wraps ? `끝까지 ${width - position + 1}칸을 읽고 처음부터 ${minus(rest, width - position + 1)}칸을 더 읽는다.` : `이때 남은 부분은 적힌 순서의 ${position}번째부터 ${position + rest - 1}번째까지이다.`}`,
      `‘${prints(tail)}’의 첫 무늬는 ${first}, 끝 무늬는 ${last}이다. 온전한 묶음과 합치면 ${plus(used, rest)}칸으로 길이도 맞는다. 남은 별까지 세면 ${plus(whole, count(tail))}이므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `어디서 시작해도 ${width}칸에 별이 ${stars}개씩인 이유를 들어 온전한 부분의 별 ${whole}개와 남은 ${rest}칸을 구한다.`,
        partial: `${length}칸을 ${width}칸씩 묶어 몫 ${blocks}와 나머지 ${rest}를 구한다.`,
        alternative: `오른쪽 끝에서부터 거꾸로 ${width}칸씩 ${blocks}묶음을 지우고 왼쪽에 남는 ${rest}칸만 따로 표시한다.`,
        error: `중간에서 자르면 한 묶음의 별 ${stars}개 중 일부가 매번 빠진다고 본다.`,
      },
      {
        full: `시작할 수 있는 자리 ${positions}에서 각각 ${rest}칸을 읽어 끝이 ${last} 무늬인 ${position}번째 자리만 남긴다.`,
        partial: `맨 왼쪽이 ${first} 무늬라는 단서로 가능한 시작 자리를 둘 이상 찾는다.`,
        alternative: `모든 ${last} 무늬에서 그 칸을 포함해 거꾸로 ${rest}칸을 세고 맨 왼쪽이 ${first} 무늬인 경우만 고른다.`,
        error: `${wrong.position}번째도 ${first} 무늬여서 고를 수 있다고 보고 마지막 ${wrong.tail.at(-1)} 무늬를 확인하지 않는다.`,
      },
      {
        full: `‘${prints(tail)}’에서 별 ${count(tail)}개를 세고 앞의 ${whole}개와 합해 두 끝과 길이가 모두 맞는 답을 쓴다.`,
        partial: `남은 ${rest}칸의 별 ${count(tail)}개만 정확하게 센다.`,
        alternative: `조건에 맞게 이어 그린 ${length}칸에서 달과 해를 세어 전체 칸 수에서 뺀다.`,
        error: `첫 무늬가 같은 ‘${prints(wrong.tail)}’의 별을 더해 ${whole + count(wrong.tail)}개라고 한다.`,
      },
    ],
  };
}
export const ribbonCases = strips.map(make);
