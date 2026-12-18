import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  gcd,
  mark,
  middleTwo,
  need,
  point,
  rm,
  sameFigure,
  seg,
  tex,
  tri,
} from "./common";

/**
 * J20602 삼각형의 닮음 조건 · 심화상. In a trapezoid the diagonals cut
 * similar triangles OAD and OCB (AA with alternate angles). Ratios of
 * triangles with a common height give every piece of area from △OAD; a
 * natural area forces BC to be a multiple of some number (prime exponents
 * for the square case) and the total area bounds BC.
 */
interface Trap {
  ad: number;
  small: number;
  named: "OAB" | "OBC";
  limit: number;
}

const [O] = [..."O"].map(point);
const AD = seg("AD"),
  BC = seg("BC");

function figure() {
  // A generic trapezoid; its proportions are fixed and carry no length.
  const pts = { A: [70, 0], D: [170, 0], B: [0, 150], C: [260, 150] };
  const [ax, ay] = pts.A,
    [cx, cy] = pts.C,
    [bx, by] = pts.B,
    [dx, dy] = pts.D;
  // Intersection of AC and BD.
  const den = (ax - cx) * (by - dy) - (ay - cy) * (bx - dx);
  const t = ((ax - bx) * (by - dy) - (ay - by) * (bx - dx)) / den;
  const ox = Math.round((ax + t * (cx - ax)) * 100) / 100;
  const oy = Math.round((ay + t * (cy - ay)) * 100) / 100;
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: { ...pts, O: [ox, oy] },
    labels: {
      A: { text: "A", dx: -10, dy: -10 },
      B: { text: "B", dx: -12, dy: 12 },
      C: { text: "C", dx: 12, dy: 12 },
      D: { text: "D", dx: 10, dy: -10 },
      O: { text: "O", dx: 0, dy: 18 },
    },
    segments: {
      AD: ["A", "D"],
      BC: ["B", "C"],
      AB: ["A", "B"],
      CD: ["C", "D"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
  };
}

const namedTex = (t: Trap) => tri(t.named);

function prompt(t: Trap) {
  return tex`사다리꼴 $${rm("ABCD")}$에서 $${AD}\parallel${BC}$이고 $${AD}=${t.ad}$, $${BC}>${AD}$이다. 두 대각선의 교점을 ${O}라 하면 $${tri("OAD")}$의 넓이는 $${t.small}$이다. $${BC}$의 길이와 $${namedTex(t)}$의 넓이가 모두 자연수이고 사다리꼴 $${rm("ABCD")}$의 넓이가 $${t.limit}$ 이하일 때, $${BC}$의 길이로 가능한 값을 모두 구하시오. 닮음을 이용하여 각 삼각형의 넓이를 나타낸 과정과 조건에 맞지 않는 값을 버린 이유를 함께 쓰시오.`;
}

/** Reduced a/b of a fraction n/d. */
function reduce(n: number, d: number) {
  const g = gcd(n, d);
  return [n / g, d / g] as const;
}
function monomial(n: number, d: number, power: 1 | 2) {
  const [a, b] = reduce(n, d);
  const xp = power === 1 ? "x" : "x^2";
  const top = a === 1 ? xp : `${a}${xp}`;
  return b === 1 ? top : `\\frac{${top}}{${b}}`;
}
function factorTex(n: number) {
  const parts: string[] = [];
  for (let q = 2, m = n; m > 1; q++)
    if (m % q === 0) {
      let e = 0;
      while (m % q === 0) {
        m /= q;
        e++;
      }
      parts.push(e === 1 ? `${q}` : `${q}^${e}`);
    }
  return parts.join("\\times");
}
/** Smallest d with: b | x^power ⇔ d | x. */
function step(b: number, power: 1 | 2) {
  if (power === 1) return b;
  let d = 1;
  for (let q = 2, m = b; m > 1; q++)
    if (m % q === 0) {
      let e = 0;
      while (m % q === 0) {
        m /= q;
        e++;
      }
      d *= q ** Math.ceil(e / 2);
    }
  return d;
}

function analyse(t: Trap) {
  const power: 1 | 2 = t.named === "OAB" ? 1 : 2;
  const [, b] = reduce(t.small, t.ad ** power);
  const d = step(b, power);
  let xmax = 0;
  while (t.small * (xmax + 1 + t.ad) ** 2 <= t.limit * t.ad * t.ad) xmax++;
  const values: number[] = [];
  for (let x = t.ad + 1; x <= xmax; x++) if (x % d === 0) values.push(x);
  return { power, b, d, xmax, values };
}

const abArea = (t: Trap) => monomial(t.small, t.ad, 1);
const bcArea = (t: Trap) => monomial(t.small, t.ad * t.ad, 2);
const totalTex = (t: Trap) =>
  `${t.small}+${monomial(2 * t.small, t.ad, 1)}+${bcArea(t)}`;
const fracTex = (n: number, d: number) => {
  const [a, b] = reduce(n, d);
  return b === 1 ? `${a}` : `\\frac{${a}}{${b}}`;
};
/** The three terms of the area at BC = x and their exact sum. */
const areaAt = (t: Trap, x: number) =>
  `${t.small}+${fracTex(2 * t.small * x, t.ad)}+${fracTex(t.small * x * x, t.ad * t.ad)}=${fracTex(t.small * (x + t.ad) ** 2, t.ad * t.ad)}`;
const ratioLine = (t: Trap) =>
  tex`\overline{\mathrm{OD}}:\overline{\mathrm{OB}}=\overline{\mathrm{OA}}:\overline{\mathrm{OC}}=${t.ad}:x`;
const boundLine = (t: Trap) => `x\\le ${analyse(t).xmax}`;

function answerOf(t: Trap) {
  return tex`$${BC}$의 길이로 가능한 값은 ${analyse(t)
    .values.map((v) => `$${v}$`)
    .join(", ")}이다.`;
}

function trapCase(t: Trap): ReasoningCase {
  const { power, b, d, xmax, values } = analyse(t);
  const answer = answerOf(t);
  const similar = tex`$${BC}=x$로 놓는다. $${AD}\parallel${BC}$이므로 엇각의 크기가 같아 $\angle ${rm("OAD")}=\angle ${rm("OCB")}$, $\angle ${rm("ODA")}=\angle ${rm("OBC")}$이다. 두 쌍의 대응하는 각의 크기가 같으므로 $${tri("OAD")}\sim${tri("OCB")}$이고, 닮음비는 $${AD}:${seg("CB")}=${t.ad}:x$이다. 따라서 $${ratioLine(t)}$이다.`;
  const pieces = tex`$${tri("OAD")}$와 $${tri("OAB")}$는 꼭짓점 ${point("A")}에서 직선 $${rm("BD")}$까지의 높이가 같으므로 넓이의 비는 밑변의 비 $${t.ad}:x$와 같고, $${tri("OAB")}$의 넓이는 $${abArea(t)}$이다. 같은 까닭으로 꼭짓점 ${point("D")}에서 직선 $${rm("AC")}$까지의 높이를 함께 쓰는 $${tri("OCD")}$의 넓이도 $${abArea(t)}$이다. 또 $${tri("OAB")}$와 $${tri("OBC")}$는 꼭짓점 ${point("B")}에서 직선 $${rm("AC")}$까지의 높이가 같으므로 넓이의 비가 $${t.ad}:x$이고, $${tri("OBC")}$의 넓이는 $${bcArea(t)}$이다.`;
  const total = tex`네 삼각형의 넓이를 모두 더하면 사다리꼴 $${rm("ABCD")}$의 넓이는 $${totalTex(t)}$이다. $x$가 커지면 둘째 항과 셋째 항이 모두 커지므로 사다리꼴의 넓이도 커진다. $x=${xmax}$이면 넓이는 $${areaAt(t, xmax)}$로 $${t.limit}$ 이하이고, $x=${xmax + 1}$이면 넓이는 $${areaAt(t, xmax + 1)}$로 $${t.limit}$보다 크다. 따라서 넓이가 $${t.limit}$ 이하이려면 $${boundLine(t)}$이어야 한다.`;
  const named = t.named === "OAB" ? abArea(t) : bcArea(t);
  const natural =
    power === 1
      ? tex`$${namedTex(t)}$의 넓이 $${named}$가 자연수이려면 $x$는 $${b}$의 배수여야 한다.`
      : tex`$${namedTex(t)}$의 넓이 $${named}$가 자연수이려면 $x^2$이 $${b}$의 배수여야 한다. $x^2$을 소인수분해하면 각 소인수의 지수가 모두 짝수이므로, $${b === d ? `${b}` : factorTex(b)}$의 배수가 되려면 각 소인수의 지수가 그 이상인 짝수여야 한다. 따라서 $x$는 $${d === b ? `${d}` : `${factorTex(d)}=${d}`}$의 배수이고, 거꾸로 $x$가 $${d}$의 배수이면 $x^2$은 $${b}$의 배수이다.`;
  const smallMultiples: number[] = [];
  for (let x = d; x <= t.ad; x += d) smallMultiples.push(x);
  const lower =
    smallMultiples.length > 0
      ? tex` $${d}$의 배수 가운데 $${smallMultiples.join(", ")}$는 $${BC}>${AD}$에 어긋나 버린다.`
      : "";
  const pick = tex`그러므로 $x$는 $${t.ad}$보다 크고 $${xmax}$ 이하인 $${d}$의 배수이다. 이 조건으로 남는 값의 넓이를 확인하면 $x=${values.at(-1)}$일 때도 사다리꼴의 넓이가 $${t.limit}$ 이하이므로 ${answer}`;
  return {
    parameters: { ...t },
    branch: t.named === "OAB" ? "한 번 곱한 넓이" : "제곱이 든 넓이",
    content: prompt(t),
    figureSpec: figure(),
    answer,
    steps: [similar, pieces, total, natural + lower, pick],
    methods: [
      mark(
        tex`엇각으로 $${tri("OAD")}\sim${tri("OCB")}$를 보이고 $${ratioLine(t)}$를 얻는다.`,
        "닮음은 썼으나 근거가 되는 두 쌍의 각을 밝히지 않았거나 대응하는 변의 순서를 틀렸다.",
        "맞꼭지각과 엇각 한 쌍으로 닮음을 보여도 인정한다.",
        "평행선의 엇각을 동위각으로 잘못 보아 대응하는 꼭짓점을 바꾸었다.",
      ),
      mark(
        tex`높이가 같은 삼각형의 넓이의 비로 $${tri("OAB")}$의 넓이 $${abArea(t)}$, $${tri("OBC")}$의 넓이 $${bcArea(t)}$, 사다리꼴의 넓이 $${totalTex(t)}$를 구한다.`,
        "삼각형 넓이 가운데 일부만 바르게 나타냈거나 합을 정리하는 과정에서 계산이 틀렸다.",
        "닮은 두 삼각형의 넓이의 비를 써서 같은 결과를 얻어도 인정한다.",
        "넓이의 비를 닮음비와 같다고 보아 $\\triangle\\mathrm{OBC}$의 넓이를 한 번만 곱했다.",
      ),
      mark(
        tex`자연수 조건으로 $x$를 $${d}$의 배수로 좁히고, 넓이의 조건에서 $${boundLine(t)}$, 길이의 조건에서 $x>${t.ad}$를 함께 써서 값을 고른다.`,
        "세 조건 가운데 하나를 빠뜨려 값이 남거나 모자란다.",
        "후보를 하나씩 넣어 넓이와 자연수 조건을 확인해도 인정한다.",
        "넓이의 조건에서 등호가 성립하는 경우를 빼거나 $x\\le " +
          t.ad +
          "$인 값을 남겼다.",
      ),
    ],
  };
}

const editions: Trap[] = [
  { ad: 4, small: 2, named: "OAB", limit: 50 },
  { ad: 4, small: 2, named: "OBC", limit: 50 },
  { ad: 6, small: 3, named: "OAB", limit: 30 },
  { ad: 6, small: 3, named: "OBC", limit: 80 },
  { ad: 5, small: 5, named: "OBC", limit: 150 },
  { ad: 9, small: 3, named: "OAB", limit: 40 },
];

function read(content: string, figureSpec?: Record<string, unknown>): Trap {
  const g =
    /^사다리꼴 \$\\mathrm\{ABCD\}\$에서 \$\\overline\{\\mathrm\{AD\}\}\\parallel\\overline\{\\mathrm\{BC\}\}\$이고 \$\\overline\{\\mathrm\{AD\}\}=(\d+)\$, .*\$\\triangle \\mathrm\{OAD\}\$의 넓이는 \$(\d+)\$이다\. .*\$\\triangle \\mathrm\{(OAB|OBC)\}\$의 넓이가 모두 자연수이고 사다리꼴 \$\\mathrm\{ABCD\}\$의 넓이가 \$(\d+)\$ 이하일 때,/.exec(
      content,
    );
  need(g, "발문의 조건을 읽을 수 없습니다.");
  const t: Trap = {
    ad: Number(g[1]),
    small: Number(g[2]),
    named: g[3] as Trap["named"],
    limit: Number(g[4]),
  };
  need(t.ad >= 2 && t.ad <= 20 && t.small >= 1, "조건의 수를 확인하세요.");
  need(prompt(t) === content, "발문의 조건이 완전하지 않습니다.");
  sameFigure(figureSpec, figure());
  return t;
}

export const trapezoidAaArea: ReasoningFamily = {
  ...middleTwo,
  section: "삼각형의 닮음 조건",
  difficulty: "심화상",
  id: "reasoning-m2-claude-sub-other-20261218-trapezoid-aa-area",
  geometryPoints: "ABCDO",
  title:
    "사다리꼴 대각선이 만든 닮은 삼각형으로 넓이를 나타내 밑변의 길이 찾기",
  insight:
    "사다리꼴의 두 대각선이 만드는 위아래 두 삼각형은 엇각으로 닮음이고, 그 닮음비가 대각선을 나누는 비가 된다. 높이가 같은 삼각형끼리 넓이를 비교하면 네 조각의 넓이가 모두 한 문자로 나타나며, 넓이가 자연수라는 조건은 배수 조건으로, 전체 넓이의 상한은 길이의 상한으로 바뀌어 두 조건을 함께 써야 값이 정해진다.",
  prerequisites: ["m1-01-02-c5", "m1-05-05-c3"],
  cases: editions.map(trapCase),
  solve(content, figureSpec) {
    const t = read(content, figureSpec);
    // Independent route: exact areas scaled by AD² and a direct scan.
    const found: number[] = [];
    for (let x = t.ad + 1; x <= 500; x++) {
      const scaledTotal = t.small * (x + t.ad) ** 2; // area × AD²
      if (scaledTotal > t.limit * t.ad * t.ad) continue;
      const namedScaled =
        t.named === "OAB" ? t.small * x * t.ad : t.small * x * x; // × AD²
      if (namedScaled % (t.ad * t.ad) === 0) found.push(x);
    }
    return tex`$${BC}$의 길이로 가능한 값은 ${found.map((v) => `$${v}$`).join(", ")}이다.`;
  },
  methodEvidence(content, figureSpec) {
    const t = read(content, figureSpec);
    return [
      [ratioLine(t)],
      [abArea(t), bcArea(t), totalTex(t)],
      [boundLine(t)],
    ];
  },
};
