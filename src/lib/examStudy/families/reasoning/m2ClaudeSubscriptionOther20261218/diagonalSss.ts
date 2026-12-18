import type { ReasoningCase, ReasoningFamily } from "../types";
import { gcd, mark, middleTwo, need, rm, sameFigure, seg, tex } from "./common";

/** A generic convex quadrilateral; it fixes no length or correspondence. */
function figure() {
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: { A: [50, 0], B: [0, 150], C: [230, 160], D: [270, 30] },
    labels: {
      A: { text: "A", dx: -10, dy: -10 },
      B: { text: "B", dx: -12, dy: 12 },
      C: { text: "C", dx: 12, dy: 12 },
      D: { text: "D", dx: 12, dy: -10 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      AC: ["A", "C"],
    },
  };
}

/**
 * J20602 삼각형의 닮음 조건 · 심화중. A diagonal AC splits ABCD into two
 * triangles that are similar with an unknown correspondence. AC can match
 * any side of △ABC and CD one of the other two: six SSS checks decide which
 * correspondences hold, and congruence (ratio 1:1) is kept as a similarity.
 */
interface Quad {
  ab: number;
  bc: number;
  ac: number;
  cd: number;
}

const AB = seg("AB"),
  BC = seg("BC"),
  AC = seg("AC"),
  CD = seg("CD"),
  DA = seg("DA");

type Side = "AB" | "BC" | "AC";
const sideTex: Record<Side, string> = { AB, BC, AC };

function prompt(q: Quad) {
  return tex`사각형 $${rm("ABCD")}$에서 $${AB}=${q.ab}$, $${BC}=${q.bc}$, $${CD}=${q.cd}$이고 대각선의 길이는 $${AC}=${q.ac}$이다. 대각선 $${AC}$로 나뉜 두 삼각형 $${rm("ACD")}$와 $${rm("ABC")}$는 서로 닮은 도형이지만, 두 삼각형에서 대응하는 꼭짓점은 정해져 있지 않다. $${DA}$의 길이로 가능한 값을 모두 구하고, 변의 대응을 빠짐없이 따져 성립하지 않는 대응을 버린 근거를 쓰시오.`;
}

const ratio = (a: number, b: number) => {
  const g = gcd(a, b);
  return g === 1 ? `${a}:${b}` : `${a}:${b}=${a / g}:${b / g}`;
};
const reduced = (a: number, b: number) => {
  const g = gcd(a, b);
  return [a / g, b / g] as const;
};

function cases(q: Quad) {
  const len: Record<Side, number> = { AB: q.ab, BC: q.bc, AC: q.ac };
  const sides: Side[] = ["AB", "BC", "AC"];
  return sides.flatMap((i) =>
    sides
      .filter((j) => j !== i)
      .map((j) => {
        const l = sides.find((s) => s !== i && s !== j)!;
        const [p1, q1] = reduced(q.ac, len[i]);
        const [p2, q2] = reduced(q.cd, len[j]);
        const holds = p1 === p2 && q1 === q2;
        const da = holds ? (len[l] * q.ac) / len[i] : null;
        return { i, j, l, holds, da, k: [p1, q1] as const, len };
      }),
  );
}

function analyse(q: Quad) {
  const all = cases(q);
  const held = all.filter((c) => c.holds);
  const values = [...new Set(held.map((c) => c.da!))].sort((a, b) => a - b);
  return { all, held, values };
}

const daLine = (c: ReturnType<typeof cases>[number]) =>
  tex`${DA}:${sideTex[c.l]}=${c.k[0]}:${c.k[1]}`;

function answerOf(q: Quad) {
  return tex`$${DA}$의 길이로 가능한 값은 ${analyse(q)
    .values.map((v) => `$${v}$`)
    .join(", ")}이다.`;
}

function partnerSentence(q: Quad, partner: Side) {
  const group = cases(q).filter((c) => c.i === partner);
  const target =
    partner === "AC"
      ? tex`삼각형 $${rm("ABC")}$의 변 $${AC}$ 자신`
      : tex`$${sideTex[partner]}$`;
  const intro = tex`$${AC}$가 ${target}에 대응하면 닮음비는 $${ratio(q.ac, group[0].len[partner])}$이다.`;
  const parts = group.map((c, n) => {
    const lead = n === 0 ? "이때" : "한편";
    const cdRatio = ratio(q.cd, c.len[c.j]);
    if (!c.holds)
      return tex`${lead} $${CD}$가 $${sideTex[c.j]}$에 대응하면 $${cdRatio}$이 되어 닮음비와 같지 않으므로 이 대응은 성립하지 않는다.`;
    const same =
      c.k[0] === c.k[1]
        ? tex` 닮음비가 $1:1$이므로 두 삼각형은 합동인데, 합동은 닮음비가 $1:1$인 닮음이므로 이 경우도 버리지 않는다.`
        : "";
    return tex`${lead} $${CD}$가 $${sideTex[c.j]}$에 대응하면 $${cdRatio}$이 되어 닮음비와 같으므로 남은 $${DA}$는 $${sideTex[c.l]}$에 대응하고, $${daLine(c)}$에서 $${DA}=${c.da}$이다.${same}`;
  });
  return [intro, ...parts].join(" ");
}

function sssCase(q: Quad): ReasoningCase {
  const { all, held, values } = analyse(q);
  const answer = answerOf(q);
  const failing = all.find((c) => !c.holds)!;
  const setup = tex`삼각형 $${rm("ACD")}$의 세 변은 $${AC}$, $${CD}$, $${DA}$이고 삼각형 $${rm("ABC")}$의 세 변은 $${AB}$, $${BC}$, $${AC}$이다. 두 삼각형이 닮으려면 세 쌍의 대응하는 변의 길이의 비가 모두 같아야 한다. 대응이 정해져 있지 않으므로 $${AC}$의 짝을 세 변 가운데 하나로 정하고, $${CD}$의 짝을 남은 두 변 가운데 하나로 정하면 대응은 모두 $3\times2=6$가지이다. 이때 $${DA}$의 짝은 마지막 남은 변으로 정해진다.`;
  const check = held
    .map(
      (c) =>
        tex`$${DA}=${c.da}$이면 세 변의 비 $${ratio(q.ac, c.len[c.i])}$, $${ratio(q.cd, c.len[c.j])}$, $${ratio(c.da!, c.len[c.l])}$이 모두 같다.`,
    )
    .join(" ");
  const close = tex`${check} 따라서 세 쌍의 변의 길이의 비가 같아 두 삼각형은 닮은 도형이고, 나머지 대응은 모두 비가 맞지 않았으므로 ${answer}`;
  return {
    parameters: { ...q },
    branch:
      values.length > 1
        ? "성립하는 대응 둘"
        : held.length === 1
          ? "성립하는 대응 하나"
          : "같은 값을 주는 대응 여럿",
    content: prompt(q),
    figureSpec: figure(),
    answer,
    steps: [
      setup,
      partnerSentence(q, "AB"),
      partnerSentence(q, "BC"),
      partnerSentence(q, "AC"),
      close,
    ],
    methods: [
      mark(
        tex`대응이 정해지지 않았음을 보고 $${AC}$와 $${CD}$의 짝을 차례로 정하여 $3\times2=6$가지 대응을 빠짐없이 세운다.`,
        "대응을 여러 가지 따졌으나 여섯 가지 가운데 일부를 빠뜨렸다.",
        "두 삼각형의 세 변을 길이 순서로 늘어놓아 비교하는 풀이도 인정한다.",
        "꼭짓점을 쓰인 순서대로 대응시켜 한 가지 대응만 따졌다.",
      ),
      mark(
        tex`각 대응에서 대응하는 변의 길이의 비를 견주어 $${ratio(q.cd, failing.len[failing.j])}$처럼 닮음비와 다른 대응을 버린다.`,
        "비를 견주었으나 버리는 근거를 일부 대응에만 썼다.",
        "길이 하나를 닮음비로 계산해 주어진 길이와 다름을 보여도 인정한다.",
        "두 변의 비만 같으면 닮음이라고 보아 세 번째 변을 확인하지 않았다.",
      ),
      mark(
        tex`성립하는 대응에서 $${daLine(held[0])}$로 $${DA}=${held[0].da}$를 구하고, 닮음비가 $1:1$인 합동도 닮음에 포함하여 가능한 값을 모두 쓴다.`,
        "성립하는 대응은 찾았으나 길이를 하나만 구했거나 합동인 경우를 닮음이 아니라고 버렸다.",
        "닮음비를 분수로 놓고 곱하여 길이를 구해도 인정한다.",
        "닮음비를 거꾸로 적용하여 길이를 구했다.",
      ),
    ],
  };
}

const editions: Quad[] = [
  { ab: 8, bc: 12, ac: 18, cd: 12 },
  { ab: 12, bc: 27, ac: 18, cd: 12 },
  { ab: 16, bc: 24, ac: 36, cd: 54 },
  { ab: 6, bc: 9, ac: 12, cd: 18 },
  { ab: 9, bc: 6, ac: 12, cd: 8 },
  { ab: 10, bc: 8, ac: 12, cd: 18 },
];

function read(content: string, figureSpec?: Record<string, unknown>): Quad {
  const g =
    /^사각형 \$\\mathrm\{ABCD\}\$에서 \$\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CD\}\}=(\d+)\$이고 대각선의 길이는 \$\\overline\{\\mathrm\{AC\}\}=(\d+)\$이다\./.exec(
      content,
    );
  need(g, "발문의 길이를 읽을 수 없습니다.");
  const q: Quad = {
    ab: Number(g[1]),
    bc: Number(g[2]),
    cd: Number(g[3]),
    ac: Number(g[4]),
  };
  need(
    q.ab + q.bc > q.ac && q.ab + q.ac > q.bc && q.bc + q.ac > q.ab,
    "삼각형이 되지 않는 길이입니다.",
  );
  need(prompt(q) === content, "발문의 조건이 완전하지 않습니다.");
  sameFigure(figureSpec, figure());
  return q;
}

export const diagonalSssSimilarity: ReasoningFamily = {
  ...middleTwo,
  section: "삼각형의 닮음 조건",
  difficulty: "심화중",
  id: "reasoning-m2-claude-sub-other-20261218-diagonal-sss-similarity",
  geometryPoints: "ABCD",
  title:
    "대각선으로 나뉜 두 삼각형이 닮을 때 여섯 가지 대응으로 변의 길이 찾기",
  insight:
    "대각선을 공유하는 두 삼각형이 닮았다고만 하면 꼭짓점의 대응이 정해지지 않는다. 공유한 변의 짝과 주어진 변의 짝을 차례로 정해 여섯 가지 대응을 세우고, 세 쌍의 변의 비가 모두 같은지로 하나하나 판정해야 하며, 비가 $1:1$인 합동도 닮음으로 남겨야 가능한 길이를 빠뜨리지 않는다.",
  prerequisites: ["m2-06-01-c3", "m2-06-01-c10"],
  cases: editions.map(sssCase),
  solve(content, figureSpec) {
    const q = read(content, figureSpec);
    // Independent route: sort the three sides of each triangle and compare
    // them in order, trying every length that some scale could produce.
    const base = [q.ab, q.bc, q.ac].sort((a, b) => a - b);
    const found = new Set<number>();
    for (const s of base)
      for (const t of base) {
        const x = (t * q.ac) / s;
        const other = [q.ac, q.cd, x].sort((a, b) => a - b);
        const proportional =
          other[0] * base[1] === other[1] * base[0] &&
          other[1] * base[2] === other[2] * base[1];
        if (proportional) found.add(x);
      }
    const values = [...found].sort((a, b) => a - b);
    need(values.every(Number.isInteger), "길이가 자연수가 아닙니다.");
    return tex`$${DA}$의 길이로 가능한 값은 ${values.map((v) => `$${v}$`).join(", ")}이다.`;
  },
  methodEvidence(content, figureSpec) {
    const q = read(content, figureSpec);
    const { all, held } = analyse(q);
    const failing = all.find((c) => !c.holds)!;
    return [
      ["3\\times2=6"],
      [ratio(q.cd, failing.len[failing.j])],
      [daLine(held[0]), `${DA}=${held[0].da}`],
    ];
  },
};
