import {
  cm,
  explain,
  family,
  high,
  line,
  low,
  m,
  mark,
  middle,
  only,
  point,
  points,
  prior,
  range,
  ray,
  segment,
} from "./shared";

const [a, b, c, d] = ["A", "B", "C", "D", "E"].map(point);
const ab = segment("AB"),
  ac = segment("AC"),
  ad = segment("AD");
const bc = segment("BC"),
  bd = segment("BD"),
  cd = segment("CD");
const axis = line("AD");
const difference = (first: number, second: number) => Math.abs(first - second);
const span = (x: number, y: number) => cm(Math.max(x, y) - Math.min(x, y));

export const lines = [
  family({
    key: "one-end-moved",
    lesson: 1,
    difficulty: low,
    geometryPoints: "ABC",
    title: "끝점을 옮긴 두 선분의 차이",
    insight:
      "두 선분의 공통 끝에서 같은 방향으로 이어진 부분과 바깥으로 더 나간 부분을 구별한다.",
    prerequisites: [prior.difference],
    prompt: `한 직선 위에 왼쪽부터 ${points("ABC")} 순서로 점이 있다. ${ab}의 길이는 $@\\,\\mathrm{cm}$이고 ${ac}의 길이는 $@\\,\\mathrm{cm}$이다. ${ab}를 그린 다음 그 끝 ${b}에서 ${c}까지 파란색으로 더 이었다. 파란색으로 그린 선의 이름과 길이, 처음 그린 선과 파란 선을 합친 선의 이름을 쓰고 이유를 설명하시오.`,
    editions: [
      [6, 14],
      [8, 18],
      [7, 16],
      [9, 20],
    ],
    explain([short, long]) {
      const gap = long - short;
      const answer = `${bc} ${cm(gap)}, 합친 선 ${ac}`;
      return explain(
        answer,
        "선분은 두 끝점을 잇는 곧은 선이다.",
        mark(
          `${a}에서 뻗는 방향이 같으므로 ${ab}가 ${ac} 안에 들어 있다.`,
          "같은 끝점을 찾았다.",
          "점의 순서에 맞추어 선분을 포개어 비교한다.",
          "두 선분을 반대 방향으로 놓았다.",
        ),
        mark(
          `${b}에서 ${c}까지 더 그린 길이는 ${m(`${long}-${short}=${gap}`)}이므로 ${cm(gap)}이다.`,
          "큰 길이에서 작은 길이를 빼야 함을 보였다.",
          "두 길이가 같아질 때까지 작은 쪽에 보태어 센다.",
          "두 길이를 더한다.",
        ),
        mark(
          `파란 선의 끝점은 ${b}와 ${c}이므로 ${bc}이다. 두 선을 합치면 ${a}에서 ${c}까지 곧게 이어져 ${ac}가 된다.`,
          "파란 선의 두 끝점만 맞게 찾았다.",
          "합친 선의 가장 바깥 점 두 개를 지목한다.",
          "이음새를 합친 선의 끝으로 삼는다.",
        ),
        `따라서 파란 선은 ${bc}이고 길이는 ${cm(gap)}이며 합친 선은 ${ac}이다.`,
      );
    },
    check([short, long]) {
      const colored = only(range(1, long).filter((x) => short + x === long));
      return [
        `${bc} ${cm(colored)}, 합친 선 ${ac}`,
        [ab, ac],
        cm(colored),
        [bc, ac],
      ];
    },
  }),
  family({
    key: "same-ray-records",
    lesson: 1,
    difficulty: low,
    geometryPoints: "ABCDE",
    title: "지나는 점을 바꾸어 적은 반직선 기록",
    insight:
      "반직선의 이름에서 첫 점은 보존하고, 뻗는 방향을 나타내는 둘째 점은 바꿀 수 있음을 이용한다.",
    prerequisites: [prior.sum],
    prompt: `한 직선 위에 점 ${points("ABCDE")}가 왼쪽부터 이 순서로 있다. 탐사 일지에서 ${ray("CB")}는 $@$번, ${ray("CA")}는 $@$번, ${ray("CD")}는 $@$번, ${ray("DC")}는 $@$번 적혔다. ${c}에서 시작하여 ${b}를 지나는 반직선과 같은 반직선을 적은 기록은 모두 몇 번인지 구하고, 나머지를 세지 않는 까닭을 설명하시오.`,
    editions: [
      [2, 3, 4, 1],
      [4, 2, 3, 2],
      [3, 5, 1, 4],
      [2, 7, 3, 5],
    ],
    explain([cb, ca, cr, dl]) {
      const total = cb + ca;
      const answer = `${m(total)}번`;
      return explain(
        answer,
        "반직선은 시작점과 그 점에서 뻗는 방향으로 정해진다.",
        mark(
          `${ray("CB")}와 ${ray("CA")}는 모두 ${c}에서 시작하여 왼쪽으로 끝없이 뻗는다.`,
          "시작점이 같음을 밝혔다.",
          "두 반직선을 겹쳤을 때 완전히 포개짐을 보여도 된다.",
          "지나는 점의 이름이 다르면 언제나 다른 반직선으로 본다.",
        ),
        mark(
          `${ray("CD")}를 적은 ${m(cr)}번은 오른쪽으로 뻗어 제외한다. ${ray("DC")}를 적은 ${m(dl)}번은 왼쪽으로 뻗지만 시작점이 ${d}이므로 제외한다.`,
          "제외할 기록 한 종류의 까닭을 밝혔다.",
          "시작점과 방향을 나누어 표에 적어도 된다.",
          "방향만 같은 반직선도 포함한다.",
        ),
        mark(
          `처음 두 기록만 합하면 ${m(`${cb}+${ca}=${total}`)}이다.`,
          "합할 두 횟수를 찾았다.",
          "같은 반직선의 기록만 한꺼번에 묶어 센다.",
          "같은 반직선이라는 이유로 두 기록의 횟수 중 하나를 버린다.",
        ),
        `따라서 조건에 맞는 기록은 ${answer}이다.`,
      );
    },
    check(counts) {
      const positions = [
        [2, 1],
        [2, 0],
        [2, 3],
        [3, 2],
      ];
      const accepted = positions.map(([start, pass], i) =>
        start === 2 && pass < start ? counts[i] : 0,
      );
      const total = accepted.reduce<number>((sum, n) => sum + n, 0);
      return [
        `${m(total)}번`,
        [ray("CB"), ray("CA")],
        [m(counts[2]), m(counts[3])],
        m(`${counts[0]}+${counts[1]}=${total}`),
      ];
    },
  }),
  family({
    key: "two-measurements-one-overlap",
    lesson: 1,
    difficulty: middle,
    geometryPoints: "ABCD",
    title: "겹쳐 재어 남긴 거리 기록",
    insight:
      "겹치는 가운데를 두 번 잰 합과 전 구간의 기록을 대조하여 안쪽 양 끝을 복원한다.",
    prerequisites: [prior.sum, prior.difference],
    prompt: `한 직선 위에 왼쪽부터 ${points("ABCD")}가 차례로 있다. ${ac}는 $@\\,\\mathrm{cm}$이고 ${bd}는 $@\\,\\mathrm{cm}$이며 ${ad}는 $@\\,\\mathrm{cm}$이다. ${bc}와 ${cd}의 길이를 구하고, 가운데를 두 번 재게 되는 까닭을 설명하시오.`,
    editions: [
      [12, 11, 17],
      [14, 10, 19],
      [13, 15, 21],
      [15, 12, 23],
    ],
    explain([left, right, total]) {
      const overlap = left + right - total,
        tail = right - overlap;
      const answer = `${bc} ${cm(overlap)}, ${cd} ${cm(tail)}`;
      return explain(
        answer,
        "선분 위에서 끝점 사이의 길이는 이어지는 짧은 선분의 길이를 더하여 구할 수 있다.",
        mark(
          `${ac}는 ${ab}와 ${bc}를, ${bd}는 ${bc}와 ${cd}를 잰 기록이다. 두 기록의 합은 ${m(`${left}+${right}=${left + right}`)}이므로 ${cm(left + right)}이다.`,
          "두 기록의 공통 부분을 찾았다.",
          "짧은 선분을 하나씩 써서 센 횟수를 표시한다.",
          "두 기록 사이에 빈 부분이 있다고 본다.",
        ),
        mark(
          `합한 길이에는 ${ad} 전체와 두 번째로 센 ${bc}가 들어 있다. 따라서 ${bc}의 길이는 ${m(`${left + right}-${total}=${overlap}`)}이므로 ${cm(overlap)}이다.`,
          "전체 길이를 빼야 함을 보였다.",
          "합에서 전체를 한 번 지운 뒤 남는 구간을 확인한다.",
          "겹친 길이를 구하려고 두 기록을 서로 뺀다.",
        ),
        mark(
          `${bd}에서 ${bc}를 빼면 ${cd}만 남는다. 길이는 ${m(`${right}-${overlap}=${tail}`)}이므로 ${cm(tail)}이다.`,
          "빼어야 할 두 선분을 찾았다.",
          `${ad}에서 ${ac}를 빼도 된다.`,
          `${ac}에서 공통 부분을 빼고 오른쪽 길이라고 한다.`,
        ),
        `그러므로 두 길이는 차례로 ${cm(overlap)}와 ${cm(tail)}이다.`,
      );
    },
    check([left, right, total]) {
      const [start, end] = only(
        range(1, total - 2).flatMap((x) =>
          range(x + 1, total - 1)
            .filter((y) => y === left && total - x === right)
            .map((y) => [x, y]),
        ),
      );
      return [
        `${bc} ${cm(end - start)}, ${cd} ${cm(total - end)}`,
        cm(left + right),
        cm(end - start),
        cm(total - end),
      ];
    },
  }),
  family({
    key: "connected-track-through-gates",
    lesson: 1,
    difficulty: middle,
    geometryPoints: "ABCD",
    title: "두 문에서 바뀌는 선 표시",
    insight:
      "한 반직선의 시작점과 끝없이 이어지는 쪽을 먼저 정하고, 다른 종류의 선을 만들려면 어느 끝이 더 필요한지 판정한다.",
    prerequisites: [prior.difference],
    prompt: `${axis} 위에 ${points("ABCD")}가 왼쪽부터 차례대로 있다. 처음에는 ${b}부터 오른쪽만, 끝없이 이어지도록 길을 열었다. 수리 후에는 ${a}부터 ${b} 사이를 모두 열고 ${d}보다 오른쪽은 모두 막았다. ${a}보다 왼쪽은 계속 막혀 있고 ${ad} 안의 다른 곳은 막지 않았다. 이웃하는 두 점 사이의 거리가 왼쪽부터 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$일 때, 처음과 수리 후 열린 선의 이름 및 수리 후 열린 길이를 구하시오. 처음 열린 선의 이름은 같은 반직선을 나타내는 이름 하나만 쓰면 된다.`,
    editions: [
      [2, 5, 4],
      [4, 3, 6],
      [3, 6, 5],
      [5, 4, 7],
    ],
    explain([x, y, z]) {
      const total = x + y + z;
      const answer = `처음 ${ray("BD")}, 수리 후 ${ad} ${cm(total)}`;
      return explain(
        answer,
        "끝점의 개수를 살피면 열린 선의 종류를 구별할 수 있다.",
        mark(
          `처음에는 ${b}가 유일한 끝점이다. ${d}를 지나 오른쪽으로 끝없이 이어지므로 ${ray("BD")}이다.`,
          "처음 끝점을 찾았다.",
          `${c}를 둘째 점으로 써 같은 반직선을 나타내어도 된다.`,
          `${d}를 처음 열린 선의 끝으로 본다.`,
        ),
        mark(
          `왼쪽 끝은 ${b}에서 ${a}로 옮겨지고, 오른쪽에서는 ${d}가 새 끝점이 된다. 열린 부분은 그 사이가 모두 이어진 ${ad}이다.`,
          "수리 후의 끝 하나를 찾았다.",
          "바깥에서 막힌 부분을 각각 표시해 안쪽 두 끝을 찾는다.",
          "오른쪽에 끝이 생긴 뒤에도 반직선으로 본다.",
        ),
        mark(
          `선분 ${ab}, ${bc}, ${cd}가 이어져 ${ad}를 이룬다. 따라서 길이는 ${m(`${x}+${y}+${z}=${total}`)}이므로 ${cm(total)}이다.`,
          "수리 후 이어지는 구간을 모두 찾았다.",
          "가운데와 오른쪽을 먼저 합하고 왼쪽을 더한다.",
          "새로 열린 구간만 전체 길이로 삼는다.",
        ),
        `따라서 처음은 ${ray("BD")}이고, 수리 후는 길이가 ${cm(total)}인 ${ad}이다.`,
      );
    },
    check(gaps) {
      const positions = [
        0,
        ...gaps.map((_, i) =>
          gaps.slice(0, i + 1).reduce((sum, n) => sum + n, 0),
        ),
      ];
      return [
        `처음 ${ray("BD")}, 수리 후 ${ad} ${span(positions[0], positions[3])}`,
        ray("BD"),
        ad,
        cm(positions[3]),
      ];
    },
  }),
  family({
    key: "restore-order-from-distances",
    lesson: 1,
    difficulty: high,
    geometryPoints: "ABCD",
    title: "거리 기록으로 점의 순서 되찾기",
    insight:
      "기준점의 양쪽에 놓이는 두 가능성을 각각 만들어 다른 두 점과의 거리로 걸러 낸다.",
    prerequisites: [prior.sum, prior.difference],
    prompt: `점 ${points("ABCD")}는 한 직선 위의 서로 다른 점이고 ${b}는 ${a}보다 오른쪽에 있다. ${ab}, ${ac}, ${bc}의 길이는 차례로 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이다. ${ad}와 ${cd}의 길이는 차례로 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이다. 네 점을 왼쪽부터 차례로 쓰고 양쪽 끝점을 이은 선분의 길이를 설명하시오.`,
    editions: [
      [7, 4, 3, 3, 7],
      [8, 5, 13, 2, 3],
      [6, 9, 3, 4, 13],
      [9, 4, 13, 6, 10],
    ],
    explain([bDist, cDist, bToC, dDist, cToD]) {
      const cPos = bDist + cDist === bToC ? -cDist : cDist;
      const dPos = difference(cPos, dDist) === cToD ? dDist : -dDist;
      const coords = [0, bDist, cPos, dPos];
      const names = "ABCD"
        .split("")
        .sort((p, q) => coords["ABCD".indexOf(p)] - coords["ABCD".indexOf(q)])
        .join("");
      const length = cm(Math.max(...coords) - Math.min(...coords));
      const [left, right] = [names[0], names[3]];
      const answer = `${points(names)} 순서, ${segment(left + right)} ${length}`;
      return explain(
        answer,
        `${a}를 기준으로 ${b}는 오른쪽에 놓고, 다른 점의 방향은 길이 기록과 맞는 쪽으로 정한다.`,
        mark(
          `${c}가 ${a}의 왼쪽에 있다면 ${bc}의 길이는 합인 ${cm(bDist + cDist)}이다. 오른쪽이라면 두 거리의 차인 ${cm(difference(bDist, cDist))}이다. 기록 ${cm(bToC)}와 맞는 쪽은 ${cPos < 0 ? "왼쪽" : "오른쪽"}이다.`,
          "기준점에서 같은 쪽 또는 다른 쪽일 때의 거리 한 가지를 구했다.",
          `${b}를 먼저 놓고 ${c} 후보 두 곳을 그려 비교한다.`,
          "두 점이 어느 쪽에 있든 거리의 합으로 계산한다.",
        ),
        mark(
          `${d}가 ${a}의 왼쪽일 때 ${cd}는 ${cm(difference(cPos, -dDist))}이고, 오른쪽일 때는 ${cm(difference(cPos, dDist))}이다. 기록 ${cm(cToD)}에 맞는 쪽은 ${dPos < 0 ? "왼쪽" : "오른쪽"}뿐이다.`,
          `${d}의 후보 두 곳 중 한 곳의 거리를 구했다.`,
          `확정한 ${c}에서 양쪽으로 같은 길이만큼 가며 ${d} 후보와 맞춰 본다.`,
          `${c}의 방향을 확정하지 않고 길이 세 개를 더한다.`,
        ),
        mark(
          `같은 쪽에서는 ${a}까지의 거리로 앞뒤를 가르고 다른 쪽에서는 왼쪽을 앞에 놓는다. 순서는 ${points(names)}이고 양 끝을 이으면 ${segment(left + right)}이다.`,
          "양 끝점만 맞게 골랐다.",
          "네 점의 상대 위치를 곧은 줄 하나에 표시한다.",
          "가장 큰 주어진 거리의 끝점이 네 점의 양 끝이라고 단정한다.",
        ),
        `양 끝은 ${a}를 사이에 두거나 그중 하나가 ${a}이므로 ${a}까지의 거리 ${cm(difference(coords["ABCD".indexOf(left)], 0))}와 ${cm(difference(coords["ABCD".indexOf(right)], 0))}를 더한 ${length}가 답이다.`,
      );
    },
    check([bDist, cDist, bcDist, dDist, cdDist]) {
      const coords = only(
        [-cDist, cDist].flatMap((x) =>
          [-dDist, dDist]
            .filter(
              (y) =>
                new Set([0, bDist, x, y]).size === 4 &&
                difference(x, bDist) === bcDist &&
                difference(x, y) === cdDist,
            )
            .map((y) => [0, bDist, x, y]),
        ),
      );
      const indices = range(0, 3).sort((i, j) => coords[i] - coords[j]);
      const names = indices.map((i) => "ABCD"[i]).join("");
      return [
        `${points(names)} 순서, ${segment(names[0] + names[3])} ${span(coords[indices[0]], coords[indices[3]])}`,
        cm(bcDist),
        cm(cdDist),
        points(names),
      ];
    },
  }),
  family({
    key: "shortest-stock-with-overlap",
    lesson: 1,
    difficulty: high,
    geometryPoints: "AB",
    title: "겹침을 남기고 고르는 두 막대",
    insight:
      "양 끝을 고정한 두 선분의 겹친 길이를 길이의 합으로 나타내고, 겹침 범위를 만족하는 서로 다른 두 막대 중 가장 가까운 합을 찾는다.",
    prerequisites: [prior.sum, prior.difference],
    prompt: `${ab}의 길이는 $@\\,\\mathrm{cm}$이다. 길이가 $@$, $@$, $@$, $@\\,\\mathrm{cm}$인 막대가 각각 하나씩 있다. 두 막대를 잘라 쓰지 않고 ${a}와 ${b}에서 각각 한쪽 끝을 맞추어 ${ab} 안쪽을 향해 곧게 놓는다. 빈 곳 없이 덮고 겹친 길이가 $@\\,\\mathrm{cm}$ 이상 $@\\,\\mathrm{cm}$ 이하가 되게 하려 한다. 쓴 두 막대 길이의 합이 가장 작을 때 각 막대의 길이와 겹친 길이를 구하시오. 놓는 순서는 구별하지 않는다.`,
    editions: [
      [15, 6, 8, 10, 13, 2, 4],
      [17, 7, 9, 11, 14, 2, 3],
      [19, 8, 10, 13, 16, 3, 5],
      [20, 9, 12, 14, 16, 4, 6],
    ],
    explain([target, p, q, r, s, min, max]) {
      const pairs = [
        [p, q],
        [p, r],
        [p, s],
        [q, r],
        [q, s],
        [r, s],
      ];
      const [x, y] = pairs
        .filter(([a, b]) => a + b >= target + min && a + b <= target + max)
        .sort(([a, b], [c, d]) => a + b - c - d)[0];
      const pairSums = pairs
        .map(([a, b]) => m(`${a}+${b}=${a + b}`))
        .join(", ");
      const overlap = x + y - target;
      const answer = `${cm(x)}와 ${cm(y)}, 겹침 ${cm(overlap)}`;
      return explain(
        answer,
        `두 막대를 양 끝에 맞추면 가장 바깥쪽 두 점은 ${a}와 ${b}로 정해진다. 각 막대는 모두 ${ab}보다 짧으므로 어느 막대도 반대쪽 끝을 벗어나지 않는다.`,
        mark(
          `두 막대가 겹칠 때 전체가 한 번, 겹치는 부분은 한 번 더 길이의 합에 들어간다. 필요한 합은 ${m(`${target}+${min}=${target + min}`)}부터 ${m(`${target}+${max}=${target + max}`)}까지이다.`,
          "겹치는 부분이 한 번 더 센 길이임을 밝혔다.",
          "두 막대의 반대편 끝 사이 거리를 전체와 비교한다.",
          "겹칠수록 두 막대의 합이 전체보다 짧다고 본다.",
        ),
        mark(
          `짧은 막대를 먼저 적어 서로 다른 두 막대를 모두 짝지으면 합은 ${pairSums}이다. 가장 긴 막대를 먼저 적은 짝은 이미 세었기 때문에 더 없다.`,
          "중복 없이 막대를 짝짓기 시작했다.",
          "짧은 막대의 길이를 첫 열에 놓고 더 긴 막대만 이어 적는다.",
          "막대 하나를 두 번 쓰는 짝도 넣는다.",
        ),
        mark(
          `허용된 합 가운데 가장 작은 값은 ${m(x + y)}이고 이에 맞는 두 길이는 ${cm(x)}와 ${cm(y)}뿐이다. 겹친 길이는 ${m(`${x + y}-${target}=${overlap}`)}이므로 ${cm(overlap)}이다.`,
          "가장 작은 허용 합 또는 해당 막대 두 개를 맞게 찾았다.",
          "허용된 겹친 길이를 작은 것부터 검사한다.",
          "막대 길이만 짧으면 조건을 만족한다고 본다.",
        ),
        `두 막대는 ${cm(x)}와 ${cm(y)}이며, 겹친 부분이 ${cm(overlap)}여서 빈 곳도 없다.`,
      );
    },
    check([target, p, q, r, s, min, max]) {
      const rods = [p, q, r, s];
      const options = rods
        .flatMap((a, i) =>
          rods.slice(i + 1).map((b) => ({ a, b, overlap: a - (target - b) })),
        )
        .filter(({ overlap }) => overlap >= min && overlap <= max);
      const best = Math.min(...options.map((row) => row.overlap));
      const { a: x, b: y } = only(
        options.filter((row) => row.overlap === best),
      );
      return [
        `${cm(x)}와 ${cm(y)}, 겹침 ${cm(best)}`,
        [
          m(`${target}+${min}=${target + min}`),
          m(`${target}+${max}=${target + max}`),
        ],
        m(`${x}+${y}=${x + y}`),
        cm(best),
      ];
    },
  }),
];
