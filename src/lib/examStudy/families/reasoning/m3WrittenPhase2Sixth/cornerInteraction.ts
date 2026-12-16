import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

const answerFor = (t: number, area: number) =>
  `최대 $${t}\\,\\mathrm{cm}$까지 늘릴 수 있고, 그때 예상에서 빠진 넓이는 $${area}\\,\\mathrm{cm}^2$이다.`;

function make(widthExtra: number, limit: number) {
  const t = Math.floor(limit / widthExtra);
  const area = widthExtra * t;
  const answer = answerFor(t, area);
  return {
    parameters: { widthExtra, limit },
    branch: area === limit ? "허용 넓이에 정확히 닿음" : "허용 넓이가 남음",
    content: `가로가 $x\\,\\mathrm{cm}$, 세로가 $2x\\,\\mathrm{cm}$인 직사각형에서 $x>0$이다. 가로를 $${widthExtra}\\,\\mathrm{cm}$만 늘린 때의 넓이 증가량과 세로를 자연수 $t\\,\\mathrm{cm}$만 늘린 때의 넓이 증가량을 따로 구해 더한 값을 예상 증가량으로 삼았다. 두 변을 모두 늘렸을 때의 실제 증가량에서 예상 증가량을 뺀 값이 $${limit}\\,\\mathrm{cm}^2$ 이하가 되게 하려고 한다. $x$의 값에 관계없이 가능한 $t$의 최댓값과 그때 예상에서 빠진 넓이를 구하고, $x$와 관계없는 까닭을 곱셈으로 설명하시오.`,
    ...response(
      answer,
      "넓이의 증가량은 변을 늘린 뒤의 넓이에서 처음 넓이를 뺀 값이다.",
      mark(
        `처음 넓이는 $2x^2$이다. 가로만 늘릴 때의 증가량은 $(x+${widthExtra})\\cdot 2x-2x^2=${2 * widthExtra}x$이다. 세로만 늘릴 때의 증가량은 $x(2x+t)-2x^2=xt$이다. 따라서 예상 증가량은 $${2 * widthExtra}x+xt$이다.`,
        `한 변만 늘릴 때의 증가량 하나를 처음 넓이를 빼서 정확히 구했다.`,
        `처음 직사각형에 붙는 두 띠의 넓이를 따로 구해 더해도 된다.`,
        `한 변만 늘린 뒤 넓이에서 처음 넓이를 빼지 않았다.`,
      ),
      mark(
        `두 변을 늘린 뒤의 넓이는 $(x+${widthExtra})(2x+t)=2x^2+${2 * widthExtra}x+xt+${widthExtra}t$이다. 여기서 처음 넓이와 예상 증가량을 빼면 $${widthExtra}t$만 남는다. 이 곱에는 $x$가 없다. 두 띠를 모두 붙이고 남는 모서리 직사각형이 바로 빠진 부분이다.`,
        `두 변을 모두 늘린 뒤의 넓이를 올바르게 전개했다.`,
        `곱셈을 네 항으로 나눈 뒤 두 띠와 원래 부분을 짝지어 소거해도 된다.`,
        `두 띠가 모서리까지 덮는다고 생각해 예상 증가량과 실제 증가량이 같다고 했다.`,
      ),
      mark(
        `빠진 넓이는 $t$가 커질 때마다 커진다. $${widthExtra}\\times ${t}=${area}$, $${widthExtra}\\times ${t + 1}=${area + widthExtra}$이므로 $${area}\\le ${limit}<${area + widthExtra}$이다. 따라서 $t=${t}$은 허용되고 그보다 큰 자연수는 모두 허용되지 않는다.`,
        `$t=${t}$이 조건을 만족함을 확인했으나 더 큰 자연수가 왜 불가능한지 설명하지 않았다.`,
        `$${limit}$을 $${widthExtra}$로 나눈 몫과 나머지를 이용해도 된다.`,
        `허용 넓이와 같을 때도 조건을 어긴다고 보았다.`,
      ),
      answer,
    ),
  };
}

export const cornerInteraction = written({
  id: "reasoning-m3-lower-product-corner-interaction",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["e5-1-6-2-c2"],
  title: "두 변을 함께 늘릴 때 남는 모서리의 넓이",
  insight:
    "한 변씩 늘려 계산한 두 띠를 실제 전개식의 항과 대응시키면 두 증가량의 곱만 남는다. 그 넓이가 허용되는 마지막 자연수와 바로 다음 자연수의 경계를 결정한다.",
  cases: [3, 4, 5, 6].flatMap((width) => [
    make(width, width * (width + 1)),
    make(width, width * (width + 2) - 1),
  ]),
  inspect(content) {
    const [width, limit] = read(
      content,
      /^가로가 \$x\\,\\mathrm\{cm\}\$, 세로가 \$2x\\,\\mathrm\{cm\}\$인 직사각형에서 \$x>0\$(?:이다|다)\. 가로를 \$(\d+)\\,\\mathrm\{cm\}\$만 늘린 때의 넓이 증가량과 세로를 자연수 \$t\\,\\mathrm\{cm\}\$만 늘린 때의 넓이 증가량을 따로 구해 더한 값을 예상 증가량으로 삼았다\. 두 변을 모두 늘렸을 때의 실제 증가량에서 예상 증가량을 뺀 값이 \$(\d+)\\,\\mathrm\{cm\}\^2\$ 이하가 되게 하려고 한다\. \$x\$의 값에 관계없이 가능한 \$t\$의 최댓값과 그때 예상에서 빠진 넓이를 구하고, \$x\$와 관계없는 까닭을 곱셈으로 설명하시오\.$/,
    ).map(Number);
    requireCondition(width >= 1 && limit >= width && limit <= 500);
    // Intersect the extended width strip with the extended height strip.
    // Their intersection is exactly one width-by-t rectangle.
    let cells = 0;
    let t = 0;
    while (cells + width <= limit) {
      cells += width;
      t++;
    }
    return proof(
      answerFor(t, cells),
      [`=${2 * width}x$`, "=xt$"],
      [`+xt+${width}t$`, `$${width}t$만 남는다`],
      [`=${cells}$`, `$${cells}\\le ${limit}<${cells + width}$`],
    );
  },
});
