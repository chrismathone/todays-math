import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";

const tex = String.raw;
const conclusion = (low: number, high: number, fraction: string) =>
  `$(m,n)=(${low},${high})$, $x=${fraction}$`;

function make(head: string, block: string) {
  const m = head.length;
  const n = m + 2;
  const shown = (head + block.repeat(3)).slice(0, 4);
  const later = (head + block.repeat(3)).slice(4, 6);
  const before = Number(head);
  const after = Number(head + block);
  const fraction = ratio(after - before, 99 * 10 ** m);
  const answer = conclusion(m, n, fraction);
  return {
    parameters: { shown, later },
    branch: `순환하지 않는 부분 ${m}자리`,
    content: tex`순환소수 $x$의 정수 부분은 $0$이고 소수점 아래 처음 네 숫자는 왼쪽부터 $${shown}$이다. 소수점 아래 다섯째 자리부터는 두 숫자로 된 묶음 $${later}$가 이 순서로 계속 반복된다. $10^nx-10^mx$가 정수가 되는 음이 아닌 정수 $m,n$ $(m<n)$ 중 $m$이 가장 작고, 그 $m$에서 $n$이 가장 작은 쌍을 구하시오. 이 두 식을 빼서 $x$를 기약분수로 나타내고, 두 지수를 그렇게 정한 이유를 설명하시오.`,
    ...response(
      answer,
      `두 식의 차가 정수가 되려면 두 식의 소수 부분이 같아야 한다. 소수 부분이 같으면 $m$ 다음 자리부터 $n-m$자리 간격으로 같은 숫자가 계속 나온다.`,
      mark(
        tex`다섯째 자리부터 반복되는 두 숫자를 앞자리 쪽으로 이어 맞추면 $x=0.${head}\overline{${block}}$로 쓸 수 있다. 소수점 아래 $${m}$번째 숫자 $${head.at(-1)}$는 이 반복을 한 자리 더 앞당길 때 와야 할 숫자 $${block[1]}$와 다르다. 따라서 이 반복은 소수점 아래 $${m + 1}$번째 자리에서 시작한다.`,
        "넷째 자리의 숫자를 다섯째 자리 뒤의 반복과 대조해 두 자리 묶음을 왼쪽으로 한 자리 이상 이어 썼다.",
        "같은 홀짝의 자리끼리 뒤에서부터 비교해 두 자리 간격으로 숫자가 처음 어긋나는 곳을 찾을 수 있다.",
        "묶음이 다섯째 자리부터 주어졌으므로 그보다 앞에서는 반복할 수 없다고 보았다.",
      ),
      mark(
        `뒤에서 두 숫자가 서로 다르므로 홀수 간격으로는 소수 부분이 같아질 수 없다. 짝수 간격에서는 같은 홀짝의 자리를 비교하므로, 소수점 아래 $${m}$번째의 어긋난 숫자까지 포함하는 $m$은 쓸 수 없다. 가장 작은 $m$은 $${m}$이며, 그때 가능한 가장 짧은 간격은 $${n - m}$이므로 $n=${n}$이다.`,
        "서로 다른 두 숫자가 반복되므로 두 지수의 차가 짝수여야 함을 설명했다.",
        "더 앞에서 시작하는 소수 부분과 그 소수 부분을 두 자리씩 옮긴 결과를 비교해 경계에서의 불일치를 보여도 된다.",
        "두 지수의 차를 한 자리로 정하거나, 서로 같은 꼬리가 되기 전에 있는 숫자까지 반복에 넣었다.",
      ),
      `두 소수 부분이 모두 같은 순서로 $${block}$를 되풀이하므로 뺄셈에서는 정수 부분의 차만 남는다.`,
      mark(
        tex`$10^{${n}}x=${after}.\overline{${block}}$, $10^{${m}}x=${before}.\overline{${block}}$이다. 두 식을 빼면 $${99 * 10 ** m}x=${after}-${before}=${after - before}$이므로 약분하면 $x=${fraction}$이다.`,
        "두 식의 정수 부분을 각각 바르게 찾았으나 뺄셈이나 약분에서 틀렸다.",
        "반복마디에서 얻은 분모와 옮긴 두 식의 정수 부분에서 얻은 분자를 사용해 같은 기약분수를 구할 수 있다.",
        "큰 쪽 정수 부분만 분자로 쓰고 작은 쪽 정수 부분을 빼지 않았다.",
      ),
    ),
  };
}

export const recoveredRepeatStart = written({
  id: "reasoning-m2-lower-recover-repeat-start",
  grade: "중2",
  section: "순환소수의 분수 표현",
  difficulty: "심화하",
  title: "뒤에서 드러난 순환의 시작과 두 배수 찾기",
  directSelectionOnly: true,
  prerequisites: ["m2-01-02-c2"],
  insight:
    "알려진 두 자리 순환마디를 앞의 숫자와 맞추어 실제 시작을 찾고, 소수 부분이 처음으로 같아지는 최소 이동으로 분수를 구한다.",
  cases: [
    ["3", "17"],
    ["2", "68"],
    ["5", "42"],
    ["7", "83"],
    ["24", "26"],
    ["53", "51"],
    ["76", "78"],
    ["48", "43"],
  ].map(([head, block]) => make(head, block)),
  inspect(content) {
    const [shown, later] = read(
      content,
      /^순환소수 \$x\$의 정수 부분은 \$0\$이고 소수점 아래 처음 네 숫자는 왼쪽부터 \$(\d{4})\$이다\. 소수점 아래 다섯째 자리부터는 두 숫자로 된 묶음 \$(\d{2})\$[이가] 이 순서로 계속 반복된다\. \$10\^nx-10\^mx\$가 정수가 되는 음이 아닌 정수 \$m,n\$ \$\(m<n\)\$ 중 \$m\$이 가장 작고, 그 \$m\$에서 \$n\$이 가장 작은 쌍을 구하시오\. 이 두 식을 빼서 \$x\$를 기약분수로 나타내고, 두 지수를 그렇게 정한 이유를 설명하시오\.$/,
    );
    requireCondition(later[0] !== later[1]);
    const denominator = 990_000;
    const numerator = 99 * Number(shown) + Number(later);
    // Compare the exact remainders of decimal shifts. Both residues after
    // the fourth shift repeat every two shifts, so n <= 6 suffices.
    for (let m = 0; m <= 4; m++) {
      for (let n = m + 1; n <= 6; n++) {
        if (((10 ** n - 10 ** m) * numerator) % denominator !== 0) continue;
        const fraction = ratio(numerator, denominator);
        const block = (shown + later)[m] + (shown + later)[m + 1];
        return {
          answer: conclusion(m, n, fraction),
          methods: [
            [tex`0.${shown.slice(0, m)}\overline{${block}}`],
            [`$${m}$`, `$n=${n}$`],
            [`x=${fraction}`],
          ],
        };
      }
    }
    throw Error("소수 부분이 일치하는 두 식을 찾을 수 없습니다.");
  },
});
