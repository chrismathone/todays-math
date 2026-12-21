import {
  add,
  f,
  family,
  judged,
  line,
  list,
  mixed,
  n,
  only,
  requireCondition,
  slots,
} from "./shared";

const d = 12;
const part = slots(d);
const sameSize = "e3-2-4-6-c1";
const wholeBoundary = "e3-2-4-4-c4";

export const properAddition = [
  family({
    key: "shared-panel-standard",
    lesson: 1,
    difficulty: "심화하",
    title: "모눈판 길이가 다를 때 이어 붙인 띠",
    insight:
      "같은 기준판에서 얻은 조각끼리 먼저 분수로 합치고, 폭이 더 넓은 기준판에서 떼어 온 조각은 실제 칸 길이로 환산한다.",
    prerequisites: ["e3-2-4-1-c2", "e3-1-4-2-c1"],
    prompt: `세 모눈판은 각각 가로로 ${n(d)}칸씩이다. 가와 나의 한 칸은 각각 $@$ cm이고 다의 한 칸은 $@$ cm이다. 가에서 가로 전체의 ${part}, 나에서 ${part}, 다에서 ${part}만큼의 띠를 가로로 잘라 냈다. 가와 나의 띠를 이어 붙인 길이를 가 모눈판 전체에 대한 분수로 나타내고, 세 띠를 모두 이어 붙인 실제 길이를 구하시오. 다의 분수까지 그대로 더하면 실제 길이와 달라지는 까닭도 쓰시오.`,
    editions: [
      [2, 3, 3, 4, 2],
      [3, 5, 2, 5, 3],
      [2, 5, 4, 5, 3],
      [3, 4, 4, 6, 5],
    ],
    work([base, other, a, b, c]) {
      const sum = a + b;
      const equal = sum * base;
      const extra = c * other;
      return judged(
        `${f(sum, d)}, ${n(equal + extra)} cm`,
        line(
          `가는 ${n(a)}칸, 나는 ${n(b)}칸이다. 가와 나는 한 칸 길이가 ${n(base)} cm로 같으므로 가 전체에 대한 이어 붙인 길이는 ${add(a, b, d)}이다.`,
          "가와 나의 칸 수를 바르게 읽는다.",
          "가의 모눈판에 나의 칸을 옮겨 센다.",
          "가와 나의 칸을 합치면서 분모도 두 배로 늘린다.",
        ),
        line(
          `가와 나를 이은 ${n(sum)}칸은 ${n(String.raw`${sum}\times${base}=${equal}`)} cm이다. 다의 ${n(c)}칸은 한 칸에 ${n(other)} cm이므로 ${n(String.raw`${c}\times${other}=${extra}`)} cm이다.`,
          "두 길이 중 하나를 실제 길이로 바꾼다.",
          "각 칸 길이를 칸 수만큼 거듭 더한다.",
          "다의 한 칸도 가와 같은 길이라고 본다.",
        ),
        line(
          `합친 실제 길이는 ${n(`${equal}+${extra}=${equal + extra}`)} cm이다. 다에 쓰인 분수의 한 칸은 ${n(other)} cm이고 기준인 가의 한 칸은 ${n(base)} cm이다. 다의 분수를 그대로 더하면 길이가 다른 칸을 같은 길이의 칸으로 센 셈이다.`,
          "실제 두 길이를 더하나 기준의 차이를 설명하지 못한다.",
          "다의 칸을 가의 칸으로 잘못 읽었을 때의 길이와 비교한다.",
          "분모가 같다는 이유로 세 판의 칸 길이가 모두 같다고 한다.",
        ),
      );
    },
  }),
  family({
    key: "transfer-invariant",
    lesson: 1,
    difficulty: "심화하",
    title: "한 접시에서 다른 접시로 옮겨도 남는 합",
    insight:
      "한쪽에서 줄고 다른 쪽에서 늘어나는 양이 같다는 것을 알아내어 합을 보존하고, 옮긴 뒤의 조각 수만 새로 비교한다.",
    prerequisites: ["e3-2-4-1-c2", sameSize],
    prompt: `같은 빵 한 덩이 크기를 ${n(d)}등분한 조각을 쓴다. 가 접시에는 한 덩이의 ${part}, 나 접시에는 ${part}만큼이 있다. 가에서 나로 한 덩이의 ${part}만큼을 옮긴다. 두 접시를 합친 양이 그대로인지 설명하고, 옮긴 뒤 더 많은 접시와 그 접시에 있는 양을 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [7, 2, 1],
      [8, 3, 3],
      [6, 2, 3],
      [9, 2, 2],
    ],
    work([a, b, x]) {
      const left = a - x;
      const right = b + x;
      const bigger = left > right ? "가" : "나";
      requireCondition(left !== right);
      return judged(
        `합은 ${f(a + b, d)}로 그대로, ${bigger} 접시 ${f(Math.max(left, right), d)}`,
        line(
          `옮기기 전에는 두 접시 모두 같은 크기의 조각이므로 ${add(a, b, d)}만큼 있다.`,
          "두 접시의 처음 조각 수를 읽는다.",
          "가와 나의 조각을 모아 센다.",
          "두 접시의 분모도 더한다.",
        ),
        line(
          `가에서 ${n(x)}조각을 옮겨 ${n(`${a}-${x}=${left}`)}조각이 남는다. 나에는 바로 그 조각들이 들어오므로 ${add(b, x, d)}만큼 있다.`,
          "옮긴 뒤 한 접시의 양을 구한다.",
          "옮긴 조각을 가에서 지우고 나에 같은 수만큼 표시한다.",
          "가 접시에서 조각을 덜었지만 나 접시에 옮긴 양을 더하지 않는다.",
        ),
        line(
          `옮긴 뒤 두 접시를 모으면 ${n(`${left}+${right}=${a + b}`)}조각이다. 같은 조각이 한쪽에서 빠지고 다른 쪽에 들어왔으므로 합은 그대로이다. ${bigger} 접시의 ${n(Math.max(left, right))}조각이 더 많아 그 양은 ${f(Math.max(left, right), d)}이다.`,
          "합이 그대로임과 더 많은 쪽 중 하나를 밝힌다.",
          "두 접시를 합쳐 놓고 옮긴 조각이 한 번만 들어 있는 것을 보인다.",
          "옮긴 조각을 합에 한 번 더 보탠다.",
        ),
      );
    },
  }),
  family({
    key: "first-full-signal",
    lesson: 1,
    difficulty: "심화중",
    title: "액체의 합이 처음 한 통에 이르는 때",
    insight:
      "붓는 순서를 따라 아직 한 통 미만인 마지막 기록과 처음 한 통 이상인 기록을 구별하고, 넘침을 전체 양과 따로 센다.",
    prerequisites: [wholeBoundary, "e3-2-4-5-c3"],
    prompt: `빈 통의 용량은 ${n(1)} L이다. ${part} L, ${part} L, ${part} L의 물을 차례대로 붓고 넘친 물은 모두 옆 통에 받는다. 원래 통이 가득 차는 것은 몇 번째 붓는 동안인지와 세 번을 모두 부은 뒤 옆 통에 받은 양을 구하시오. 원래 통을 정확히 채운 경우도 가득 찬 것으로 본다. 풀이 과정도 쓰시오.`,
    editions: [
      [5, 7, 2],
      [6, 8, 4],
      [3, 5, 7],
      [4, 3, 6],
    ],
    work([a, b, c]) {
      const ab = a + b;
      const total = ab + c;
      const first = ab >= d ? 2 : 3;
      return judged(
        `${n(first)}번째, ${f(total - d, d)} L`,
        line(
          `처음에 ${f(a, d)} L를 부으면 아직 한 통 미만이다. 두 번째까지 부은 양은 ${add(a, b, d)} L이다.`,
          "첫 번째 양이 한 통 미만임을 판단한다.",
          "작은 물눈금에 처음과 두 번째의 양을 누적하여 표시한다.",
          "먼저 부은 물을 빼고 두 번째 양만 쓴다.",
        ),
        line(
          `한 통 분량은 ${f(d, d)} L이다. 두 번째까지의 ${n(ab)}조각은 ${n(d)}조각보다 ${ab === d ? "같다" : ab > d ? "많다" : "적다"}. ${first === 2 ? "따라서 두 번째에 처음 가득 찬다." : `세 번째까지는 ${add(ab, c, d)} L이고 한 통을 넘으므로 세 번째에 처음 가득 찬다.`}`,
          "두 번째까지의 양을 한 통과 비교한다.",
          "한 통을 나타내는 눈금에 처음 도달한 기록을 찾는다.",
          "정확히 한 통인 경우와 넘친 경우를 모두 제외한다.",
        ),
        line(
          `세 번 부은 전체 양은 ${add(ab, c, d)} L이다. 이 중 한 통을 채운 ${n(d)}조각을 빼면 ${n(`${total}-${d}=${total - d}`)}조각이 옆 통에 남는다. 따라서 ${f(total - d, d)} L를 받았다.`,
          "세 번 부은 양을 모두 구한다.",
          "두 번째와 세 번째에 옆 통으로 넘친 양을 따로 구해 더한다.",
          "세 번 부은 전체 양을 옆 통의 양으로 쓴다.",
        ),
      );
    },
  }),
  family({
    key: "shortcut-with-leg-limit",
    lesson: 1,
    difficulty: "심화중",
    title: "한 번에 걸을 수 있는 거리와 가장 짧은 길",
    insight:
      "합이 짧아 보여도 단일 구간 상한을 넘는 길을 빼고, 남은 두 경로의 합을 같은 단위에서 비교한다.",
    prerequisites: [sameSize, "e3-1-5-2-c1"],
    prompt: `출발지에서 쉼터 하나를 지나 목적지에 간다. 가 쉼터로 가는 두 구간은 ${part} km, ${part} km이고, 나 쉼터로 가는 두 구간은 ${part} km, ${part} km이며, 다 쉼터로 가는 두 구간은 ${part} km, ${part} km이다. 어느 한 구간도 ${part} km를 넘을 수 없다. 어떤 쉼터를 거쳐야 전체 거리가 가장 짧은지와 그때의 전체 거리를 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [7, 1, 5, 5, 6, 3, 6],
      [8, 1, 7, 3, 5, 6, 7],
      [6, 5, 9, 1, 7, 5, 7],
      [7, 7, 6, 7, 9, 2, 8],
    ],
    work([a, b, c, e, g, h, limit]) {
      const routes = [
        [a, b],
        [c, e],
        [g, h],
      ].map(([x, y], i) => ({
        name: ["가", "나", "다"][i],
        x,
        y,
        total: x + y,
      }));
      const allowed = routes.filter(({ x, y }) => x <= limit && y <= limit);
      const failed = only(routes.filter((item) => !allowed.includes(item)));
      const best = only(
        allowed.filter(
          ({ total }) =>
            total === Math.min(...allowed.map((item) => item.total)),
        ),
      );
      requireCondition(allowed.length === 2 && failed.total < best.total);
      const tooLong = Math.max(failed.x, failed.y);
      return judged(
        `${best.name} 쉼터, ${mixed(best.total, d)} km`,
        line(
          `구간마다 ${f(limit, d)} km 이하인지 살핀다. ${failed.name} 쉼터 쪽은 ${f(tooLong, d)} km인 구간이 상한을 넘고, ${allowed.map((item) => item.name).join("와 ")} 쉼터 쪽은 두 구간이 모두 상한 이하여서 갈 수 있다.`,
          "탈락 경로에서 긴 구간을 찾는다.",
          "각 경로의 두 구간 중 더 긴 것만 상한과 비교한다.",
          "구간 상한을 경로 전체 거리의 상한으로 읽는다.",
        ),
        line(
          `가능한 길의 두 구간을 더하면 ${allowed.map(({ name, x, y }) => `${name} 쉼터 쪽이 ${add(x, y, d)} km`).join("이고 ")}이다.`,
          "가능한 길 하나의 전체 거리를 구한다.",
          "한 구간의 끝에 다른 구간을 이어 붙여 분자만 합한다.",
          "짧은 구간의 길이만 비교한다.",
        ),
        line(
          `같은 크기의 조각으로 센 거리이므로 합의 분자가 작은 쪽이 더 짧다. ${best.name} 쉼터 쪽이 ${n(best.total)}조각으로 가장 짧아 전체 거리는 ${mixed(best.total, d)} km이다.`,
          "가능한 두 길 중 더 짧은 것을 고른다.",
          "두 합을 각각 한 km의 몇 조각인지 비교한다.",
          "상한을 넘는 길의 합이 더 작아 그 길을 고른다.",
        ),
      );
    },
  }),
  family({
    key: "least-waste-two-packets",
    lesson: 1,
    difficulty: "심화상",
    title: "한 통 이상 채우고 덜 남기는 두 봉지",
    insight:
      "한 묶음의 봉지를 고정할 때 맞은편에서 필요한 최소 분자를 찾고, 각 행의 경계 후보끼리만 비교해 최선과 유일성을 확정한다.",
    prerequisites: [wholeBoundary, sameSize],
    prompt: `가 상자에는 ${part} L, ${part} L, ${part} L인 봉지가 하나씩 있다. 나 상자에는 ${part} L, ${part} L, ${part} L인 봉지가 하나씩 있다. 상자마다 한 봉지씩 골라 전부 부어 ${n(1)} L짜리 통을 가득 채운다. 남는 양이 가장 적도록 고른 두 봉지의 양을 (가, 나) 순서로 쓰고 남는 양을 구하시오. 정확히 한 통인 경우도 허용한다. 풀이 과정도 쓰시오.`,
    editions: [
      [2, 5, 7, 2, 6, 10],
      [3, 5, 8, 2, 6, 10],
      [2, 4, 7, 3, 5, 9],
      [1, 5, 8, 2, 6, 10],
    ],
    work([a, b, c, x, y, z]) {
      const left = [a, b, c];
      const right = [x, y, z];
      const rows = left.map((v) => ({
        v,
        need: d - v,
        match: right.find((r) => v + r >= d),
      }));
      const reachable = rows.flatMap(({ v, match }) =>
        match === undefined ? [] : [{ v, match, sum: v + match }],
      );
      const bound = Math.min(...reachable.map(({ sum }) => sum));
      const best = only(reachable.filter(({ sum }) => sum === bound));
      const excess = bound - d;
      const final = excess === 0 ? n(0) : f(excess, d);
      return judged(
        `(${f(best.v, d)}, ${f(best.match, d)}) L, ${final} L`,
        line(
          `한 통 분량은 ${n(d)}조각이다. 가에서 ${list(left)}조각을 골랐을 때 나에서 더 필요한 조각 수는 차례로 ${list(rows.map(({ need }) => need))}개 이상이다. 가의 조각 수와 나의 조각 수를 더해 ${n(d)}개 이상이어야 하기 때문이다.`,
          "가 봉지 하나에 필요한 나 봉지의 최소 조각 수를 구한다.",
          "가 봉지마다 빈자리를 세어 나 봉지의 하한을 적는다.",
          "정확히 한 통이 되는 짝을 제외한다.",
        ),
        line(
          `나의 봉지는 ${list(right)}조각이다. ${rows.map(({ v, need, match }) => (match === undefined ? `가에서 ${n(v)}조각이면 ${n(need)}조각 이상인 나 봉지가 없다.` : `가에서 ${n(v)}조각이면 가능한 나 봉지 중 가장 작은 것은 ${n(match)}조각이므로 ${add(v, match, d)} L가 가장 작은 합이다.`)).join(" ")} 같은 가 봉지에 더 큰 나 봉지를 골라서는 남는 양이 더 적어지지 않는다. 행마다 남긴 후보의 전체 조각 수는 ${list(reachable.map(({ sum }) => sum))}개이다.`,
          "가 봉지 두 가지에 대한 최적 짝을 각각 구한다.",
          "아홉 짝을 모두 표로 만들고 한 통 미만인 짝을 제외한다.",
          "필요한 양보다 조금 적은 봉지를 더 가깝다는 이유로 고른다.",
        ),
        line(
          `가 봉지별 최소 합 중 ${n(bound)}조각이 가장 작고 그런 짝은 하나이다. 가에서 ${f(best.v, d)} L, 나에서 ${f(best.match, d)} L를 고르면 ${n(`${bound}-${d}=${excess}`)}조각, 곧 ${final} L가 남는다.`,
          "가능한 합을 비교해 가장 작은 합을 고르나 남는 양을 구하지 못한다.",
          "조건을 만족한 모든 합에서 한 통 분량을 빼 서로 비교한다.",
          "한 통을 채우기 전에 봉지의 양 차를 남는 양으로 판단한다.",
        ),
      );
    },
  }),
  family({
    key: "switches-with-equal-totals",
    lesson: 1,
    difficulty: "심화상",
    title: "조합은 달라도 같은 양이 되는 세 손잡이",
    insight:
      "모두 작은 쪽일 때의 합을 기준으로 손잡이를 바꿀 때의 증가량만 더한다. 같은 양을 만드는 서로 다른 선택을 구분해 세고 양쪽 경계를 적용한다.",
    prerequisites: [sameSize, wholeBoundary, "e3-2-4-5-c3"],
    prompt: `세 손잡이는 각각 작은 양과 큰 양 중 하나를 정해 물을 한 번 내보낸다. 첫째 손잡이의 두 양은 ${part} L와 ${part} L, 둘째는 ${part} L와 ${part} L, 셋째는 ${part} L와 ${part} L이다. 세 손잡이에서 나온 양을 합쳐 ${part} L 이상 ${part} L 이하인 경우만 쓴다. 가능한 전체 물의 양을 작은 순서대로 쓰고, 각 양을 만드는 손잡이 선택의 가지 수도 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [1, 3, 2, 4, 3, 7, 8, 11],
      [1, 2, 2, 5, 3, 7, 7, 10],
      [1, 3, 1, 4, 2, 7, 7, 10],
      [2, 3, 1, 5, 2, 7, 9, 11],
    ],
    work([a, b, c, e, g, h, lo, hi]) {
      const base = a + c + g;
      const inc = [b - a, e - c, h - g];
      const names = ["첫째", "둘째", "셋째"];
      const rows = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]].map(
        (group) => {
          const extra = group.map((i) => inc[i]);
          const total = base + extra.reduce((sum, v) => sum + v, 0);
          return {
            name: group.length ? group.map((i) => names[i]).join("·") : "없음",
            extra,
            total,
          };
        },
      );
      const totals = [...new Set(rows.map(({ total }) => total))]
        .filter((total) => lo <= total && total <= hi)
        .sort((x, y) => x - y);
      const counts = totals.map(
        (v) => rows.filter(({ total }) => total === v).length,
      );
      requireCondition(
        counts.some((count) => count > 1) &&
          rows.some(({ total }) => total < lo) &&
          rows.some(({ total }) => total > hi),
      );
      const answer = totals
        .map((v, i) => `${f(v, d)} L ${n(counts[i])}가지`)
        .join(", ");
      return judged(
        answer,
        line(
          `세 손잡이에서 모두 작은 양을 택하면 ${n(`${a}+${c}+${g}=${base}`)}조각이다. 큰 양으로 바꿀 때 손잡이별로 ${n(`${b}-${a}=${inc[0]}`)}개, ${n(`${e}-${c}=${inc[1]}`)}개, ${n(`${h}-${g}=${inc[2]}`)}개가 더 나온다. 늘어나는 조각 수는 순서대로 ${list(inc)}개이다.`,
          "모두 작은 쪽일 때의 양을 구한다.",
          "세 손잡이 각각의 작은 양과 큰 양을 조각 수로 표에 적는다.",
          "큰 쪽을 택할 때 기존 작은 양에 큰 양 전체를 더한다.",
        ),
        line(
          `조각이 늘어나는 손잡이가 없거나, 하나이거나, 둘이거나, 셋일 수 있다. 큰 쪽을 선택한 손잡이와 전체 조각 수를 짝지으면 ${rows.map(({ name, extra, total }) => `${name}은 ${n(extra.length ? `${[base, ...extra].join("+")}=${total}` : total)}개`).join(", ")}로 모두 ${n(rows.length)}가지이다.`,
          "손잡이를 하나 또는 둘 바꾼 경우를 빠짐없이 계산한다.",
          "각 손잡이에 두 갈래를 그려 여덟 끝의 값을 구한다.",
          "늘어나는 조각 수가 같으면 손잡이 선택도 같다고 보고 한 번만 센다.",
        ),
        line(
          `가장 작은 허용 조각 수는 ${n(lo)}개이고 가장 큰 허용 조각 수는 ${n(hi)}개이며 두 끝도 허용한다. 그 사이에 남은 조각 수를 같은 수끼리 묶어 세면 ${answer}이다.`,
          "범위에 맞는 양을 찾으나 같은 양을 만드는 선택을 하나 빠뜨린다.",
          "각 허용 조각 수 옆에 해당하는 손잡이 조합을 직접 적는다.",
          "다른 손잡이 선택이 같은 양을 만들면 양도 서로 다르다고 적는다.",
        ),
      );
    },
  }),
];
