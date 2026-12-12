import { fifth, mark, read, requireList, range } from "../g5Depth/common";
import { firstCommon } from "../g5Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const data = [
  [4, 6, 2, 4, "합"],
  [6, 8, 3, 3, "차"],
  [6, 9, 2, 5, "합"],
  [8, 12, 4, 3, "차"],
  [8, 10, 6, 3, "합"],
  [9, 12, 7, 4, "차"],
  [5, 8, 2, 4, "합"],
  [4, 7, 1, 5, "차"],
  [6, 10, 4, 5, "합"],
  [10, 15, 6, 4, "차"],
  [7, 9, 5, 3, "합"],
  [5, 6, 4, 5, "차"],
] as const;
const result = (pages: number, a: number, b: number) =>
  `원래 $${pages}$장, 첫째 안 $${a}$묶음, 둘째 안 $${b}$묶음`;
function make([a, b, extra, k, kind]: (typeof data)[number]): ReasoningCase {
  const skip = b - extra;
  const { first, proof } = firstCommon(a, b);
  const pages = first * k - extra;
  const u = first / a,
    v = first / b,
    A = u * k,
    B = v * k - 1;
  const sum = kind === "합";
  const clue = sum ? A + B : A - B,
    per = sum ? u + v : u - v;
  const word = sum ? "합" : "첫째 안의 묶음 수에서 둘째 안의 묶음 수를 뺀 차";
  const answer = result(pages, A, B);
  return {
    parameters: { a, b, extra, skip, kind, clue },
    branch: sum ? "빠진 한 묶음을 합에 보탬" : "한 묶음을 보태면 차는 줄어듦",
    content: reasoningJosa(
      `출판사에서 원고를 묶는 두 가지 안을 검토했다. 첫째 안은 원래 원고에 $${extra}$장을 더하여 $${a}$장씩 묶는다. 둘째 안은 원래 원고에서 $${skip}$장을 빼고 $${b}$장씩 묶는다. 어느 안에서도 남는 원고는 없다. ${sum ? "두 안의 묶음 수의 합" : "첫째 안의 묶음 수에서 둘째 안의 묶음 수를 뺀 차"}${sum ? "은" : "는"} $${clue}$이다. 원래 원고는 몇 장이고 각 안에서는 몇 묶음이 되는지 그 이유와 함께 구하시오.`,
    ),
    answer,
    steps: [
      `두 안은 같은 원고에서 시작한다. 첫째 안에는 원래보다 $${extra}$장이 더 있고 둘째 안에는 $${skip}$장이 덜 있으므로 첫째 안이 둘째 안보다 $${extra}+${skip}=${b}$장 많다.`,
      `둘째 안에 $${b}$장짜리 한 묶음을 더하면 첫째 안과 장수가 같다. 이 장수는 $${a}$장씩 묶을 수도 있고 $${b}$장씩 묶을 수도 있으므로 두 수의 공배수이다.`,
      `${proof} 따라서 같은 장수는 이 최소공배수의 배수이다.`,
      `$${first}$장마다 첫째 안에서는 $${first}\\div${a}=${u}$묶음, 한 묶음을 보탠 둘째 안에서는 $${first}\\div${b}=${v}$묶음이 생긴다. 이때 묶음 수의 ${kind}${sum ? "은" : "는"} $${u}${sum ? "+" : "-"}${v}=${per}$이다.`,
      `둘째 안의 묶음 수가 하나 늘면 두 묶음 수의 ${kind}${sum ? "은" : "는"} $1$만큼 ${sum ? "커진다" : "작아진다"}. 그러므로 장수를 같게 한 뒤의 ${kind}${sum ? "은" : "는"} $${clue}${sum ? "+" : "-"}1=${per * k}$이다.`,
      `$${first}$장마다 ${kind}${sum ? "이" : "가"} $${per}$씩 커지므로 $${per * k}\\div${per}=${k}$번에 해당한다. 첫째 안의 원고는 $${first}\\times${k}=${first * k}$장이고, 원래는 $${first * k}-${extra}=${pages}$장이다.`,
      `실제로 첫째 안은 $(${pages}+${extra})\\div${a}=${A}$묶음이고 둘째 안은 $(${pages}-${skip})\\div${b}=${B}$묶음이다. ${word}${sum ? "은" : "는"} $${A}${sum ? "+" : "-"}${B}=${clue}$이므로 조건에 맞는다.`,
      `따라서 원래 원고는 $${pages}$장이고 첫째 안은 $${A}$묶음, 둘째 안은 $${B}$묶음이다.`,
    ],
    methods: [
      mark(
        `첫째 안의 원고가 둘째 안보다 $${b}$장 많아 한 묶음을 보태면 두 장수가 같은 공배수가 됨을 설명했다.`,
        `두 안의 장수 차가 $${b}$장임을 구했다.`,
        "첫째 안의 장수에서 둘째 안의 한 묶음만큼 빼면 둘째 안의 장수가 된다고 보아도 된다.",
        "원래 장수가 두 묶음 크기의 공배수라고 보았다.",
      ),
      mark(
        `최소공배수 $${first}$장마다 묶음 수의 ${kind}${sum ? "이" : "가"} $${per}$이고, 한 묶음을 보탠 뒤의 ${kind}${sum ? "은" : "는"} $${per * k}$임을 구했다.`,
        `두 가지 묶음 크기의 최소공배수 $${first}$를 구했다.`,
        "두 묶음 수의 합과 차가 어떻게 바뀌는지 작은 공배수부터 표로 비교하고 증가하는 양을 확인해도 된다.",
        `한 묶음을 보태기 전의 $${clue}$을 그대로 사용했다.`,
      ),
      mark(
        `원래 $${pages}$장에서 각 안을 적용하여 $${A}$묶음과 $${B}$묶음이 됨을 확인했다.`,
        `첫째 안의 장수 $${first * k}$를 구했다.`,
        "둘째 안의 묶음 수를 먼저 구하고 뺀 원고를 다시 더하여 원래 장수를 확인해도 된다.",
        "첫째 안의 장수를 원래 장수로 잘못 답했다.",
      ),
    ],
  };
}

export const booklets = fifth({
  id: "reasoning-g5-booklets",
  section: "1-2-6 최소공배수 구하는 방법",
  difficulty: "심화중",
  title: "원고를 묶는 두 가지 안",
  insight:
    "두 원고의 차이가 한 묶음임을 찾아 장수를 일치시키고, 최소공배수마다 바뀌는 묶음 수와 원래 기록을 연결한다.",
  cases: data.map(make),
  solve(content, figure) {
    const [plus, fewer, minus, more, form, num] = read(
      content,
      /^출판사에서 원고를 묶는 두 가지 안을 검토했다\. 첫째 안은 원래 원고에 \$([1-9])\$장을 더하여 \$([1-9]\d?)\$장씩 묶는다\. 둘째 안은 원래 원고에서 \$([1-9]\d?)\$장을 빼고 \$([1-9]\d?)\$장씩 묶는다\. 어느 안에서도 남는 원고는 없다\. (두 안의 묶음 수의 합|첫째 안의 묶음 수에서 둘째 안의 묶음 수를 뺀 차)[은는] \$([1-9]\d?)\$이다\. 원래 원고는 몇 장이고 각 안에서는 몇 묶음이 되는지 그 이유와 함께 구하시오\.$/,
      figure,
    );
    const a = Number(fewer),
      b = Number(more),
      x = Number(plus),
      y = Number(minus),
      n = Number(num);
    if (!(a < b && x + y === b)) throw Error("묶음 크기 확인");
    // Recover the two pack counts from the actual page difference without a common-multiple construction.
    const candidates = range(1, a * n).flatMap((B) => {
      const A = form.endsWith("합") ? n - B : n + B;
      if (A <= 0 || A * a - x !== B * b + y) return [];
      return [result(B * b + y, A, B)];
    });
    if (requireList(candidates).length !== 1) throw Error("묶음 수 확인");
    return candidates[0];
  },
});
