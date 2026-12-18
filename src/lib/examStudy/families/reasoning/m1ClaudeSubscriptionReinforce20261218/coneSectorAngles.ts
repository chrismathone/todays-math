import { written } from "../foundations/shared";
import type { ReasoningCase } from "../types";
import {
  deg,
  frac,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  tex,
} from "./shared";

// 중1 뿔의 겉넓이와 부피 · 심화중. The lateral area fixes r·l, the arc of
// the net forces r < l, and the central angle 360r/l must be a whole number.
const question = prompt(
  tex`원뿔의 옆넓이가 $@\pi\,\mathrm{cm}^2$이고, 밑면의 반지름의 길이와 모선의 길이가 모두 $\mathrm{cm}$ 단위로 자연수이다. 이 원뿔의 전개도에서 옆면인 부채꼴의 중심각의 크기가 도 단위로 자연수가 되는 경우, 중심각의 크기를 모두 구하시오. 단, 반지름의 길이와 모선의 길이 사이의 관계와 제외되는 경우의 이유를 포함하여 답의 근거를 쓰시오.`,
);

function pairsOf(k: number) {
  const out: [number, number][] = [];
  for (let r = 1; r * r < k; r++) if (k % r === 0) out.push([r, k / r]);
  return out;
}

function explain(k: number) {
  const rows = pairsOf(k);
  const kept = rows.filter(([r, l]) => (360 * r) % l === 0);
  requireCondition(kept.length > 0 && kept.length < rows.length);
  const angles = kept.map(([r, l]) => (360 * r) / l);
  const answer = angles.map((a) => `$${deg(a)}$`).join(", ");
  const checks = rows
    .map(([r, l]) => {
      const value = frac(360 * r, l);
      return (360 * r) % l === 0
        ? tex`$r=${r}$, $l=${l}$이면 $360\times\frac{${r}}{${l}}=${value}$로 자연수이다`
        : tex`$r=${r}$, $l=${l}$이면 $360\times\frac{${r}}{${l}}=${value}$로 자연수가 아니어서 제외된다`;
    })
    .join(". ");
  return response(
    answer,
    tex`원뿔의 전개도는 밑면인 원 하나와 옆면인 부채꼴 하나로 이루어진다. 원뿔을 접으면 부채꼴의 호가 밑면의 둘레에 꼭 맞게 붙고, 부채꼴의 반지름은 원뿔의 모선이 된다.`,
    mark(
      tex`밑면의 반지름의 길이를 $r\,\mathrm{cm}$, 모선의 길이를 $l\,\mathrm{cm}$라 한다. 전개도에서 옆면인 부채꼴은 반지름의 길이가 $l$이고 호의 길이가 밑면의 둘레 $2\pi r$와 같다. 부채꼴의 넓이는 $\frac{1}{2}\times l\times2\pi r=\pi rl$이므로 $\pi rl=${k}\pi$에서 $rl=${k}$이다.`,
      tex`부채꼴의 호의 길이가 밑면의 둘레와 같음은 밝혔으나 옆넓이를 $\pi rl$로 정리하지 못했다.`,
      tex`부채꼴의 넓이를 원의 넓이 $\pi l^2$에 중심각의 비율을 곱해 구한 뒤 $rl=${k}$를 얻어도 된다.`,
      tex`옆넓이를 $\pi r^2$이나 $2\pi rl$로 계산한다.`,
    ),
    mark(
      tex`부채꼴의 호의 길이 $2\pi r$는 반지름이 $l$인 원의 둘레 $2\pi l$보다 짧아야 원뿔을 만들 수 있으므로 $r<l$이다. $r=l$이면 부채꼴이 원 전체가 되어 원뿔이 만들어지지 않는다. 따라서 $rl=${k}$인 자연수 순서쌍 가운데 $r<l$인 것은 ${rows.map(([r, l]) => `$(${r},${l})$`).join(", ")}이다.`,
      tex`$rl=${k}$인 쌍은 찾았으나 $r<l$인 이유가 없거나 쌍을 하나 빠뜨렸다.`,
      tex`$${k}$의 약수를 작은 것부터 늘어놓고 짝을 지어 $r<l$인 것만 골라도 된다.`,
      tex`$r\ge l$인 쌍까지 포함하여 중심각이 $${deg(360)}$ 이상인 경우를 답에 넣는다.`,
    ),
    mark(
      tex`부채꼴의 중심각의 크기는 호의 길이가 원의 둘레에서 차지하는 비율로 정해지므로 $360\times\frac{2\pi r}{2\pi l}=360\times\frac{r}{l}$이다. ${checks}.`,
      tex`중심각의 식은 맞지만 일부 쌍에서 자연수인지 잘못 판단했다.`,
      tex`$360r$이 $l$로 나누어떨어지는지를 쌍마다 확인해도 된다.`,
      tex`중심각을 $360\times\frac{l}{r}$로 거꾸로 계산한다.`,
    ),
    tex`따라서 중심각의 크기는 ${answer}이다.`,
  );
}

const editions = [56, 150, 96, 135] as const;

const cases: ReasoningCase[] = editions.map((k) => ({
  parameters: { k },
  branch:
    k === 56
      ? "한 가지만 남는 경우"
      : k === 96
        ? "여러 가지가 남는 경우"
        : "두 가지가 남는 경우",
  content: question.print([k]),
  ...explain(k),
}));

export const coneSectorAngles = written({
  id: "reasoning-m1-csr1218-cone-lateral-sector-angles",
  grade: "중1",
  section: "뿔의 겉넓이와 부피",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-06-05-c3", "m1-06-05-c5"],
  title: "원뿔의 옆넓이에서 자연수 중심각이 되는 전개도 모두 찾기",
  insight:
    "옆넓이에서 반지름과 모선의 곱을 얻고, 호의 길이가 원 둘레보다 짧아야 한다는 조건으로 반지름이 모선보다 짧음을 세운 뒤, 가능한 모든 쌍의 중심각을 확인해 자연수가 아닌 경우를 이유와 함께 제외해야 한다.",
  cases,
  inspect(content) {
    const [k] = question.parse(content);
    requireCondition(k >= 2 && k <= 999);
    // Independent check: try every radius and slant up to the area.
    const angles: number[] = [];
    const facts: string[] = [];
    let candidates = 0;
    for (let r = 1; r <= k; r++)
      for (let l = r + 1; l <= k; l++)
        if (r * l === k) {
          candidates++;
          if (Number.isInteger((360 * r) / l)) {
            angles.push((360 * r) / l);
            facts.push(tex`\frac{${r}}{${l}}=${(360 * r) / l}$`);
          }
        }
    requireCondition(angles.length > 0 && angles.length < candidates);
    return proof(
      angles.map((a) => `$${deg(a)}$`).join(", "),
      [tex`$rl=${k}$`],
      [tex`$r<l$`],
      facts,
    );
  },
});
