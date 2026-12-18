import type { ReasoningCase } from "../types";
import {
  cm,
  figured,
  list,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  roman,
  sameFigure,
  seg,
  tex,
} from "./shared";

// 중1 뿔의 겉넓이와 부피 · 심화중. Tilting keeps the volume. The water
// becomes a triangular pyramid whose base is a right triangle on one face
// and whose height is an edge, so AP·AQ is fixed and the edges bound it.
const [A, D, P, Q] = Array.from("ADPQ", roman);
const question = prompt(
  tex`그림과 같이 $${seg("AB")}=@\,\mathrm{cm}$, $${seg("AD")}=@\,\mathrm{cm}$, $${seg("AE")}=@\,\mathrm{cm}$인 직육면체 모양의 그릇이 있다. 면 $${roman("ABCD")}$를 바닥으로 하여 물을 $@\,\mathrm{cm}$ 높이까지 채운 뒤, 물이 넘치지 않게 그릇을 기울였더니 물이 꼭짓점이 $${A}$, $${P}$, $${D}$, $${Q}$인 삼각뿔 모양이 되었다. 점 $${P}$는 모서리 $${seg("AB")}$ 위에, 점 $${Q}$는 모서리 $${seg("AE")}$ 위에 있고, $${seg("AP")}$와 $${seg("AQ")}$의 길이는 모두 $\mathrm{cm}$ 단위로 자연수이다. $${seg("AQ")}$의 길이로 가능한 값을 모두 구하시오. 단, 제외되는 경우의 이유를 포함하여 답의 근거를 쓰시오. 그림은 위치 관계만 나타내며 길이는 실제와 다를 수 있다.`,
);

function figure() {
  return {
    version: 2,
    style: { padding: 18, font_size: 17 },
    points: {
      A: [0, 200],
      B: [240, 200],
      C: [320, 150],
      D: [80, 150],
      E: [0, 0],
      F: [240, 0],
      G: [320, -50],
      H: [80, -50],
      P: [110, 200],
      Q: [0, 90],
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      BF: ["B", "F"],
      CG: ["C", "G"],
      AE: ["A", "E"],
      EF: ["E", "F"],
      FG: ["F", "G"],
      GH: ["G", "H"],
      HE: ["H", "E"],
      PQ: ["P", "Q"],
      AD: { points: ["A", "D"], dash: "5 4" },
      DC: { points: ["D", "C"], dash: "5 4" },
      DH: { points: ["D", "H"], dash: "5 4" },
      PD: { points: ["P", "D"], dash: "5 4" },
      QD: { points: ["Q", "D"], dash: "5 4" },
    },
    labels: {
      A: { text: "A", dx: -12, dy: 12 },
      B: { text: "B", dx: 4, dy: 15 },
      C: { text: "C", dx: 13, dy: 4 },
      D: { text: "D", dx: 14, dy: -12 },
      E: { text: "E", dx: -13, dy: -2 },
      F: { text: "F", dx: -10, dy: -13 },
      G: { text: "G", dx: 13, dy: -4 },
      H: { text: "H", dx: -6, dy: -13 },
      P: { text: "P", dx: 0, dy: 16 },
      Q: { text: "Q", dx: -14, dy: 0 },
    },
  };
}

type Givens = { a: number; b: number; c: number; h: number };

function explain({ a, b, c, h }: Givens) {
  const water = a * b * h;
  const product = 6 * a * h;
  const pairs: [number, number][] = [];
  for (let x = 1; x <= product; x++)
    if (product % x === 0) pairs.push([x, product / x]);
  const kept = pairs.filter(([x, z]) => x <= a && z <= c);
  requireCondition(kept.length > 0 && kept.length < pairs.length);
  const answers = kept.map(([, z]) => z).sort((m, n) => m - n);
  const answer = list(answers.map((z) => cm(z)));
  const overA = pairs.filter(([x]) => x > a);
  const overC = pairs.filter(([x, z]) => x <= a && z > c);
  const pair = ([x, z]: [number, number]) => tex`$(${x},${z})$`;
  return {
    branch:
      kept.length === 1
        ? "한 가지만 남음"
        : kept.length === 2
          ? "두 가지가 남음"
          : "세 가지가 남음",
    ...response(
      answer,
      tex`그릇을 기울여도 물이 넘치지 않으므로 물의 부피는 변하지 않는다. 처음 물은 밑면이 바닥 $${roman("ABCD")}$이고 높이가 $${cm(h)}$인 직육면체 모양이다.`,
      mark(
        tex`처음 물의 부피는 $${a}\times${b}\times${h}=${water}\,\mathrm{cm}^3$이다. $${seg("AP")}=x\,\mathrm{cm}$, $${seg("AQ")}=y\,\mathrm{cm}$라 한다.`,
        tex`물의 부피가 변하지 않음은 밝혔으나 처음 부피를 잘못 계산했다.`,
        tex`바닥의 넓이 $${a * b}\,\mathrm{cm}^2$에 높이를 곱해 구해도 된다.`,
        tex`기울인 뒤 물의 높이가 그대로라고 본다.`,
      ),
      mark(
        tex`모서리 $${seg("AE")}$는 면 $${roman("ABCD")}$에 수직이므로 삼각뿔의 밑면을 직각삼각형 $${roman("APD")}$로 보면 높이는 $${seg("AQ")}$이다. 밑넓이는 $\frac{1}{2}\times x\times${b}$이므로 부피는 $\frac{1}{3}\times\frac{1}{2}\times x\times${b}\times y$이고, 이것이 $${water}$와 같으므로 $xy=${product}$이다.`,
        tex`삼각뿔의 부피의 식은 세웠으나 $\frac{1}{3}$을 빠뜨렸거나 $xy$의 값을 잘못 구했다.`,
        tex`직육면체에서 삼각뿔이 차지하는 비율을 생각하여 같은 식을 얻어도 된다.`,
        tex`삼각뿔의 부피를 밑넓이와 높이의 곱으로만 계산한다.`,
      ),
      mark(
        tex`곱이 $${product}$인 자연수의 순서쌍 $(x,y)$는 ${pairs.map(pair).join(", ")}이다. 점 $${P}$는 모서리 $${seg("AB")}$ 위에 있으므로 $x\le${a}$이고, 점 $${Q}$는 모서리 $${seg("AE")}$ 위에 있으므로 $y\le${c}$이다. ${overA.length ? tex`${overA.map(pair).join(", ")}는 $x>${a}$이므로 제외된다. ` : ""}${overC.length ? tex`${overC.map(pair).join(", ")}는 $y>${c}$이므로 제외된다. ` : ""}남는 것은 ${kept.map(pair).join(", ")}이다.`,
        tex`순서쌍은 모두 찾았으나 모서리의 길이로 제외하는 조건 중 하나를 빠뜨렸다.`,
        tex`$y$에 $${c}$ 이하의 자연수를 차례로 넣어 $x$가 $${a}$ 이하의 자연수가 되는지 확인해도 된다.`,
        tex`$x$, $y$의 크기 제한 없이 모든 약수를 답으로 쓴다.`,
      ),
      tex`따라서 $${seg("AQ")}$의 길이로 가능한 값은 ${answer}이다.`,
    ),
  };
}

const editions: readonly Givens[] = [
  { a: 6, b: 4, c: 10, h: 1 },
  { a: 8, b: 5, c: 12, h: 1 },
  { a: 5, b: 6, c: 15, h: 2 },
  { a: 9, b: 4, c: 8, h: 1 },
];

const cases: ReasoningCase[] = editions.map((g) => ({
  parameters: { ...g },
  content: question.print([g.a, g.b, g.c, g.h]),
  figureSpec: figure(),
  ...explain(g),
}));

export const tiltedBoxPyramid = figured({
  id: "reasoning-m1-csr1218-tilted-box-water-pyramid",
  grade: "중1",
  section: "뿔의 겉넓이와 부피",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-07-04-c2"],
  geometryPoints: "ABCDEFGHPQ",
  title: "기울인 그릇의 물이 삼각뿔이 될 때 모서리 길이 모두 찾기",
  insight:
    "기울여도 물의 부피가 같다는 것에서 삼각뿔의 부피 식을 세워 두 길이의 곱을 얻고, 점이 모서리 위에 있어야 한다는 두 조건으로 약수의 쌍을 걸러야 한다. 높이가 모서리가 되는 까닭과 $\\frac{1}{3}$을 함께 써야 한다.",
  cases,
  inspect(content, printed) {
    const [a, b, c, h] = question.parse(content);
    sameFigure(printed, figure());
    requireCondition([a, b, c, h].every((n) => n > 0) && h < c);
    // Independent check: compare volumes exactly as 6·(pyramid) = 6·(box).
    const ys: number[] = [];
    for (let x = 1; x <= a; x++)
      for (let y = 1; y <= c; y++) if (x * b * y === 6 * a * b * h) ys.push(y);
    requireCondition(ys.length > 0);
    return proof(
      list(ys.sort((m, n) => m - n).map((y) => cm(y))),
      [tex`=${a * b * h}\,\mathrm{cm}^3$이다`],
      [tex`$xy=${6 * a * h}$`],
      [tex`$x\le${a}$`, tex`$y\le${c}$`],
    );
  },
});
