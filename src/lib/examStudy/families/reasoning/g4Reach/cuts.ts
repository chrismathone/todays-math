import { n, polyName } from "@/lib/elementary/format";
import { point } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const alphabet = "ABCDEFGHIJKL";
type Sheet = readonly [
  sides: number,
  gap: number,
  first: string,
  second: string,
  together: boolean,
];
const sheets: readonly Sheet[] = [
  [8, 2, "D", "F", true],
  [8, 2, "B", "E", false],
  [9, 3, "C", "F", true],
  [9, 3, "D", "F", false],
  [10, 3, "B", "E", true],
  [10, 3, "C", "F", false],
  [10, 4, "B", "G", true],
  [10, 4, "D", "H", false],
  [11, 3, "D", "G", true],
  [11, 3, "B", "F", false],
  [12, 4, "D", "H", true],
  [12, 4, "F", "H", false],
];
const diagonalPair = (x: string, y: string) =>
  `$(\\overline{\\mathrm{A${x}}},\\overline{\\mathrm{A${y}}})$`;
const triple = (values: number[]) => `$(${values.join(",")})$`;

function cut([sides, gap, first, second, together]: Sheet): ReasoningCase {
  const corners = alphabet.slice(0, sides);
  const rim = sides - 2;
  const inner = [
    ...corners.slice(corners.indexOf(first) + 1, corners.indexOf(second)),
  ];
  const candidates: number[][] = [];
  const sizes: string[] = [];
  for (let short = 1; short <= rim; short++) {
    const long = short + gap;
    const used = short + long;
    const start = `가장 적은 수가 ${n(short)}이면 가장 많은 수는 $${short}+${gap}=${long}$이다.`;
    if (used + short > rim) {
      sizes.push(
        `${start} 나머지 한 곳에 적어도 ${n(short)}개가 필요해 $${short}+${short}+${long}=${used + short}$개로 ${n(rim)}개를 넘는다. 가장 적은 수를 더 늘려도 마찬가지이다.`,
      );
      break;
    }
    const mid = rim - used;
    const middle = `나머지는 $${rim}-${short}-${long}=${mid}$개이다.`;
    if (mid > long) {
      sizes.push(
        `${start} ${middle} 가장 많아야 하는 ${n(long)}개보다 많으므로 제외한다.`,
      );
      continue;
    }
    const group = [short, mid, long];
    sizes.push(
      `${start} ${middle} 따라서 작은 것부터 ${triple(group)}이고, 조각의 꼭짓점 수는 각각 ${group.map((k) => `$${k}+2=${k + 2}$`).join(", ")}이다.`,
    );
    // Choose a first piece, then both possible orders of the remainder.
    for (const x of new Set(group)) {
      const rest = [...group];
      rest.splice(rest.indexOf(x), 1);
      for (const y of new Set(rest)) candidates.push([x, y, rim - x - y]);
    }
  }
  const target = inner.map(point).join(", ");
  const rows = candidates.map(([x, y, z]) => {
    const a = corners[1 + x],
      b = corners[1 + x + y];
    const dividing = [a, b].filter((v) => inner.includes(v));
    const same = dividing.length === 0;
    const proof = same
      ? `두 점 사이의 꼭짓점에서 자르지 않아 한 조각에 두 점이 모두 있다.`
      : `두 점 사이의 ${dividing.map(point).join(", ")}에서 잘라 두 점이 갈라진다.`;
    return {
      x,
      y,
      z,
      a,
      b,
      ok: same === together,
      label: diagonalPair(a, b),
      proof: `${triple([x, y, z])}이면 점 ${point("B")}에서 ${n(x)}칸째는 ${point(a)}, $${x}+${y}=${x + y}$칸째는 ${point(b)}이다. ${proof} 따라서 ${same === together ? "가능하다" : "제외한다"}.`,
    };
  });
  const good = rows.filter((r) => r.ok).sort((r, s) => r.x - s.x || r.y - s.y);
  const bad = rows.find((r) => !r.ok)!;
  check(good.length >= 2 && bad);
  const answer = good.map((r) => r.label).join(", ");
  const example = good[0];
  const counts = [example.x + 2, example.y + 2, example.z + 2];
  const shape = polyName(sides, true);
  const ends = [...corners.slice(2, -1)].map(point).join(", ");
  return {
    parameters: { sides, gap, first, second, together },
    branch: together
      ? "두 표시를 함께 남기는 자르기"
      : "두 표시를 갈라놓는 자르기",
    content: `${shape} ${point(corners)} 모양의 종이를 점 ${point("A")}에서 그은 서로 다른 대각선 두 개를 따라 세 조각으로 자른다. 꼭짓점 수가 가장 많은 조각과 가장 적은 조각의 꼭짓점 수는 ${n(gap)}개 차이 난다.\n\n점 ${point(first)}와 점 ${point(second)}가 모두 있는 조각이 ${together ? "있다" : "없다"}. 자른 선의 끝점은 그 점에 닿는 조각마다 꼭짓점으로 센다. 자를 수 있는 두 대각선의 짝을 모두 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `점 ${point("A")}에서 대각선을 그을 때는 자기 자신과 양옆의 두 점 ${point("B")}, ${point(corners.at(-1)!)}까지 세 점을 뺀다. 이을 수 있는 점은 ${ends}의 $${sides}-3=${sides - 3}$개이다.`,
      `점 ${point("A")}에 닿는 두 변을 빼면 점 ${point("B")}부터 점 ${point(corners.at(-1)!)}까지 둘레를 따라 $${sides}-2=${rim}$개의 변이 남는다. 이 변 하나를 한 칸으로 세면 두 대각선의 끝에서 끊어 세 조각에 나누어 줄 수 있다. 이웃한 꼭짓점을 잘라도 그 사이에 한 칸은 있다.`,
      `한 조각에서 나누어 받은 칸 수보다 그 길 위의 꼭짓점이 시작점까지 한 개 더 많다. 여기에 점 ${point("A")}도 있으므로 꼭짓점은 칸 수보다 $1+1=2$개 더 많다. 세 조각에 똑같이 두 개씩 더하므로 가장 많은 칸 수와 가장 적은 칸 수도 ${n(gap)}개 차이 난다.`,
      ...sizes,
      `두 점 ${point(first)}, ${point(second)}를 한 조각에 남기려면 둘 사이에 있는 점 ${target} 중 어느 곳에서도 자르지 않아야 한다. 두 점 자체에서 자르면 그 점은 양쪽 조각에 모두 남는다. 따라서 두 점 사이에서 한 번이라도 자를 때에만 서로 다른 조각으로 갈라진다.`,
      `점 ${point("B")}에서 출발하여 첫 조각의 칸 수만큼 가면 첫 자리에 닿고, 둘째 조각의 칸 수만큼 더 가면 다음 자리에 닿는다. 맨 앞의 칸 수를 하나씩 정하고 남은 둘의 순서를 바꾸되 같은 수끼리 바꾼 것은 한 번만 센다.`,
      ...rows.map((r) => r.proof),
      `예를 들어 ${example.label}로 자르면 $${example.x}+${example.y}+${example.z}=${rim}$칸을 다 쓰고 꼭짓점 수는 차례로 ${triple(counts)}이다. 차도 $${Math.max(...counts)}-${Math.min(...counts)}=${gap}$개이다. 남긴 짝마다 두 끝점이 서로 다르고 점 ${point("A")}의 이웃이 아니므로 실제로 두 대각선을 그을 수 있다. 두 선은 점 ${point("A")}에서만 만나 세 조각이 된다.`,
      `따라서 두 대각선의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `대각선을 이을 수 있는 점 ${ends}를 찾고 둘레의 ${n(rim)}칸을 나누면 조각의 꼭짓점 수가 각 칸 수보다 두 개씩 많음을 설명했다.`,
        `점 ${point("A")}에서 나오는 대각선이 ${n(sides - 3)}개임을 이웃한 점을 제외하여 구했다.`,
        `점 ${point("A")}를 세 번, 두 대각선의 다른 끝점을 두 번씩 세어 세 조각의 꼭짓점 수의 합을 $${sides}+2+2=${sides + 4}$로 구했다.`,
        `둘레의 변을 ${n(example.x)}개 받은 첫 조각에 점 ${point("A")}를 빠뜨려 꼭짓점이 ${n(example.x + 1)}개라고 했다.`,
      ),
      mark(
        `칸 수의 합 ${n(rim)}과 차 ${n(gap)}를 이용해 가능한 크기를 가리고 ${n(rows.length)}가지 순서를 모두 찾았다.`,
        `${triple(counts)}에서 가장 많은 꼭짓점 수와 가장 적은 수가 ${n(gap)}개 차이 난다고 확인했다.`,
        `${ends} 중 서로 다른 두 점을 지나는 대각선의 짝을 모두 그린 뒤 조각마다 꼭짓점을 직접 세어 차가 ${n(gap)}개인 짝을 골랐다.`,
        `${triple([example.x, example.y, example.z])}에서 둘째 칸 수까지 더하지 않고 점 ${point("B")}에서 ${n(example.y)}칸만 가서 둘째 자리를 정했다.`,
      ),
      mark(
        `두 점 사이의 ${target}에서 자르는지 확인하여 ${answer}를 모두 찾고 실제로 가능함을 설명했다.`,
        `${example.label}로 잘라 두 점 ${point(first)}, ${point(second)}의 조건을 확인했다.`,
        `조각마다 꼭짓점 이름을 둘레 순으로 적어 ${point(first)}, ${point(second)}가 같은 목록에 나타나는지 대조했다.`,
        `${bad.label}로 자르면 점 ${point(first)}와 점 ${point(second)}가 ${together ? "서로 다른 조각으로 갈라지는데도" : "한 조각에 함께 남는데도"} 이 짝을 넣었다.`,
      ),
    ],
  };
}

export const cuts: ReasoningFamily = {
  id: "reasoning-g4-reach-cuts",
  grade: "초4",
  difficulty: "심화상",
  geometryPoints: alphabet,
  section: "2-6-3 대각선",
  title: "세 조각이 된 종이",
  insight:
    "한 꼭짓점에서 나가는 대각선이 둘레를 나누는 방식과 조각마다 다시 세는 꼭짓점을 연결하고 표시한 두 점이 남는 자리를 가린다.",
  cases: sheets.map(cut),
  solve(content, figure) {
    const [name, vertices, gap, left, right, state] = read(
      content,
      /^(정(?:팔|구|십|십일|십이)각형) \$\\mathrm\{([A-L]{8,12})\}\$ 모양의 종이를 점 \$\\mathrm\{A\}\$에서 그은 서로 다른 대각선 두 개를 따라 세 조각으로 자른다\. 꼭짓점 수가 가장 많은 조각과 가장 적은 조각의 꼭짓점 수는 \$([1-9])\$개 차이 난다\.\n\n점 \$\\mathrm\{([B-L])\}\$와 점 \$\\mathrm\{([B-L])\}\$가 모두 있는 조각이 (있다|없다)\. 자른 선의 끝점은 그 점에 닿는 조각마다 꼭짓점으로 센다\. 자를 수 있는 두 대각선의 짝을 모두 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    check(
      polyName(vertices.length, true) === name &&
        vertices === alphabet.slice(0, vertices.length),
    );
    check(
      vertices.includes(left) && vertices.includes(right) && left !== right,
    );
    // Build actual vertex lists, including both endpoints of every cut.
    // Membership and sizes are read off the lists, not inferred from gaps.
    const out: string[] = [];
    for (let i = 2; i < vertices.length - 2; i++)
      for (let j = i + 1; j < vertices.length - 1; j++) {
        const pieces = [
          vertices.slice(0, i + 1),
          "A" + vertices.slice(i, j + 1),
          "A" + vertices.slice(j),
        ];
        const counts = pieces.map((part) => part.length);
        if (Math.max(...counts) - Math.min(...counts) !== +gap) continue;
        const share = pieces.some(
          (part) => part.includes(left) && part.includes(right),
        );
        if (share === (state === "있다"))
          out.push(diagonalPair(vertices[i], vertices[j]));
      }
    check(out.length);
    return out.join(", ");
  },
};
