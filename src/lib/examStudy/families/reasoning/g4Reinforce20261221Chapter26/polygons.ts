import {
  family,
  list,
  m,
  only,
  polyName,
  range,
  requireCondition,
  result,
  row,
  write,
} from "./shared";

const repair = family({
  key: "curve-replacement",
  lesson: 1,
  difficulty: "심화하",
  title: "둥근 테두리를 곧게 고치는 두 설계",
  insight:
    "곡선 양 끝의 선분 수를 따로 세고, 새 선분이 기존 선분과 합쳐지는 쪽을 구별한다.",
  prerequisites: ["e3-1-2-1-c1"],
  prompt:
    "안내판의 닫힌 테두리는 선분 $@$개와 굽은 선 한 개로 이루어져 있다. 굽은 선을 떼고 그 자리에 선분 $@$개를 차례로 이어 두 끝을 연결한다. 새 선분끼리는 항상 꺾이게 잇는다. 가 설계는 기존 테두리와 만나는 양 끝에서 모두 꺾이고, 나 설계는 한쪽 끝에서만 새 선분과 기존 선분이 일직선으로 이어진다. 이 밖에 겹치는 곳이나 일직선으로 이어지는 곳은 없다. 가와 나에서 완성되는 다각형의 이름을 각각 쓰시오.",
  editions: [
    [3, 3],
    [4, 3],
    [5, 3],
    [3, 2],
  ],
  explain([old, fresh]) {
    const sum = old + fresh;
    const answer = `가는 ${polyName(sum)}, 나는 ${polyName(sum - 1)}`;
    return write(
      answer,
      "처음 안내판의 테두리에는 굽은 선이 들어 있으므로 이 모양은 다각형이 아니다.",
      [
        `굽은 선을 없애고 곧은 선분을 넣으면 닫힌 테두리를 이루는 선분은 ${m(`${old}+${fresh}=${sum}`)}개이다.`,
        "기존 선분 수와 새 선분 수를 구별했다.",
        "새 테두리를 따라가며 기존과 새 선분을 따로 표시해도 된다.",
        "굽은 선도 남아 있다고 보았다.",
      ],
      [
        `가에서는 이어 붙인 두 끝에서도 방향이 꺾인다. 따라서 ${m(sum)}개가 각각 한 변이며 가는 ${polyName(sum)}이다.`,
        "가에서 꺾이는 조건을 확인했다.",
        "변 대신 꼭짓점을 하나씩 세어도 된다.",
        "가의 두 끝을 한 변으로 합쳤다.",
      ],
      [
        `나에서는 한쪽 끝이 꺾이지 않으므로 그곳에서 이어진 두 선분을 한 변으로 센다. 변은 ${m(`${sum}-1=${sum - 1}`)}개이며 나는 ${polyName(sum - 1)}이다.`,
        "일직선인 한 곳을 찾아 변을 하나 줄였다.",
        "꺾이지 않는 점을 빼고 꼭짓점을 세어도 된다.",
        "일직선으로 이어진 두 선분을 모두 뺐다.",
      ],
      `변의 수에 따라 ${answer}이다.`,
    );
  },
  check([old, fresh]) {
    const joints = [...Array(old).fill(true), ...Array(fresh).fill(true)];
    const left = joints.filter(Boolean).length;
    joints[old] = false;
    const right = joints.filter(Boolean).length;
    requireCondition(right >= 4 && left <= 8);
    return [
      `가는 ${polyName(left)}, 나는 ${polyName(right)}`,
      result(left),
      polyName(left),
      polyName(right),
    ];
  },
});

const survey = family({
  key: "missing-survey-legs",
  lesson: 1,
  difficulty: "심화하",
  title: "측량 기록으로 닫힌 테두리 완성하기",
  insight:
    "가로 이동과 세로 이동을 따로 되돌려 테두리를 닫은 뒤 꺾이는 자리로 이름을 정한다.",
  prerequisites: ["e4-1-4-2-c3", "e3-1-2-1-c1"],
  prompt:
    "모눈 바닥에서 출발점부터 오른쪽으로 $@$칸, 아래로 $@$칸, 왼쪽으로 $@$칸, 아래로 $@$칸 이동하며 지나는 길을 선분으로 그었다. 끝난 곳에서 왼쪽과 위쪽으로 차례로 움직여 출발점에 돌아온다. 두 방향에서 각각 몇 칸을 그어야 하는지와 완성한 다각형의 이름을 쓰시오.",
  editions: [
    [8, 2, 3, 4],
    [9, 3, 2, 4],
    [7, 4, 4, 4],
    [10, 2, 4, 3],
  ],
  explain([right, down, back, more]) {
    const x = right - back;
    const y = down + more;
    const answer = `왼쪽 ${m(x)}칸, 위쪽 ${m(y)}칸, 육각형`;
    return write(
      answer,
      "출발점으로 돌아오려면 오른쪽으로 간 칸 수와 왼쪽으로 간 칸 수가 같고, 아래로 간 칸 수와 위로 간 칸 수도 같아야 한다.",
      [
        `오른쪽으로 ${m(right)}칸 간 뒤 왼쪽으로 ${m(back)}칸 왔으므로 왼쪽으로 ${m(`${right}-${back}=${x}`)}칸을 더 간다.`,
        "오른쪽과 왼쪽의 이동을 구별했다.",
        "출발점과 현재 점의 세로 모눈선을 견주어도 된다.",
        "앞서 왼쪽으로 간 칸을 더했다.",
      ],
      [
        `아래로는 두 번 갔다. 출발점의 높이로 돌아가려면 아래로 이동한 만큼인 ${m(`${down}+${more}=${y}`)}칸을 위로 간다.`,
        "아래쪽 두 이동을 모두 셌다.",
        "출발점과 현재 점 사이의 가로 모눈선을 세어도 된다.",
        "마지막에 아래로 간 칸만 세었다.",
      ],
      [
        "여섯 이동 구간이 차례로 가로와 세로를 번갈아 이루며 출발점에서도 꺾인다. 따라서 닫힌 테두리에 변이 $6$개인 육각형이 된다.",
        "닫힌 선분 테두리임을 확인했다.",
        "꺾이는 자리 여섯 곳을 표시해도 된다.",
        "출발점에서 이어진 두 선분을 한 변으로 셌다.",
      ],
      `나머지 기록과 모양은 ${answer}이다.`,
    );
  },
  check([right, down, back, more]) {
    let x = 0;
    let y = 0;
    for (const [dx, dy] of [
      [right, 0],
      [0, down],
      [-back, 0],
      [0, more],
    ]) {
      x += dx;
      y += dy;
    }
    requireCondition(back > 0 && x > 0 && down > 0 && more > 0);
    return [
      `왼쪽 ${m(x)}칸, 위쪽 ${m(y)}칸, 육각형`,
      result(x),
      result(y),
      "육각형",
    ];
  },
});

const edgeCut = family({
  key: "side-interior-cut",
  lesson: 1,
  difficulty: "심화중",
  title: "두 변을 가로질러 잘라 얻은 조각",
  insight:
    "원래 꼭짓점은 한 조각에만 속하지만 자른 끝점은 두 조각 모두에 생긴다.",
  prerequisites: ["e3-1-2-1-c6"],
  prompt:
    "안으로 들어간 모서리가 없는 다각형 종이가 있다. 꼭짓점은 $@$개이다. 이웃하지 않는 두 변을 고르고, 각 변 위에서 꼭짓점이 아닌 점을 하나씩 잡았다. 두 점을 이은 선분을 따라 종이를 두 조각으로 잘랐다. 한 조각의 꼭짓점이 $@$개일 때 다른 조각의 다각형 이름을 구하시오.",
  editions: [
    [6, 4],
    [7, 4],
    [8, 4],
    [6, 5],
  ],
  explain([old, first]) {
    const used = first - 2;
    const remaining = old - used;
    const sides = remaining + 2;
    return write(
      polyName(sides),
      "자른 선분의 두 끝은 원래 꼭짓점이 있는 곳을 지나지 않는다. 따라서 원래 꼭짓점은 둘 중 한 조각에만 속한다.",
      [
        "자른 선분과 원래 변은 자른 끝에서 다른 방향으로 만난다. 따라서 자른 끝 두 곳은 두 조각 모두에서 새 꼭짓점이 된다.",
        "자른 끝이 새 꼭짓점임을 밝혔다.",
        "두 조각 각각에 새 끝점 두 곳을 표시해도 된다.",
        "자른 끝점을 두 조각 중 한쪽에만 넣었다.",
      ],
      [
        `꼭짓점이 ${m(first)}개인 조각에는 원래 꼭짓점이 ${m(`${first}-2=${used}`)}개 있다. 다른 조각에는 원래 꼭짓점이 ${m(`${old}-${used}=${remaining}`)}개 남는다.`,
        "새 점을 빼고 원래 꼭짓점을 나누었다.",
        "원래 꼭짓점에만 색을 칠해 나누어 세어도 된다.",
        "한 조각의 모든 꼭짓점을 원래 꼭짓점에서 뺐다.",
      ],
      [
        `다른 조각의 꼭짓점도 새 점 두 개를 더해 ${m(`${remaining}+2=${sides}`)}개이다. 둘레의 한 변마다 끝에 꼭짓점 하나가 있으므로 변도 ${m(sides)}개이다.`,
        "다른 조각의 새 점을 더했다.",
        "두 조각의 꼭짓점 수의 합이 처음보다 네 개 늘어남을 써도 된다.",
        "다른 조각에 새 끝점을 하나만 더했다.",
      ],
      `따라서 다른 조각은 ${polyName(sides)}이다.`,
    );
  },
  check([old, first]) {
    const ring = range(1, old);
    const result = only(
      ring.slice(1, -2).filter((index) => index + 2 === first),
    );
    const sides = [0, ...ring.slice(result), 0].length;
    return [polyName(sides), "두 조각 모두", `=${old - result}$`, m(sides)];
  },
});

const renumber = family({
  key: "wrapped-vertex-labels",
  lesson: 1,
  difficulty: "심화중",
  title: "둘레 번호 두 기록 맞추기",
  insight:
    "이어 적은 번호가 되감기는 곳을 기준으로 가려진 전체 꼭짓점 수와 새 번호를 복원한다.",
  prerequisites: ["e4-1-6-1-c1"],
  prompt:
    "다각형의 꼭짓점에 시계 방향으로 $1$번부터 빠짐없이 번호를 붙였다. 마지막 번호 다음에는 다시 $1$번이 온다. 같은 방향으로 새 번호를 붙이되, 옛 $@$번 자리를 새 $1$번으로 삼았다. 거기서 시계 방향으로 변 $@$개를 따라간 곳은 옛 $@$번이다. 따라가는 동안 옛 $1$번에 꼭 한 번 닿았다. 이 다각형의 이름과 옛 $1$번 자리의 새 번호를 구하시오.",
  editions: [
    [4, 3, 2],
    [5, 4, 3],
    [5, 5, 3],
    [6, 6, 4],
  ],
  explain([start, walk, end]) {
    const toFirst = walk - (end - 1);
    const last = start + toFirst - 1;
    const index = toFirst + 1;
    const answer = `${polyName(last)}, 새 ${m(index)}번`;
    return write(
      answer,
      "시계 방향으로는 큰 번호 다음에 바로 다음 번호가 오고, 가장 큰 번호에서 한 변을 더 가면 옛 $1$번에 닿는다.",
      [
        `옛 $1$번에서 옛 ${m(end)}번까지는 ${m(`${end}-1=${end - 1}`)}변이다. 따라서 새 $1$번 자리에서 옛 $1$번까지 따라서 움직인 변은 ${m(`${walk}-${end - 1}=${toFirst}`)}개이다.`,
        "옛 첫 번호를 기준으로 거리를 나누었다.",
        "도착점에서 옛 첫 번호까지 거꾸로 따라가도 된다.",
        "번호의 수만큼 변을 지났다고 보았다.",
      ],
      [
        `그 ${m(toFirst)}변 중 마지막 변이 가장 큰 옛 번호에서 옛 $1$번으로 가는 변이다. 옛 ${m(start)}번에서 가장 큰 번호까지는 ${m(`${toFirst}-1=${toFirst - 1}`)}변이므로 가장 큰 번호는 ${m(`${start}+${toFirst - 1}=${last}`)}번이다.`,
        "옛 첫 번호로 연결되는 한 변을 제외했다.",
        "번호가 바뀌는 변까지 순서대로 빈칸을 그려 넣어도 된다.",
        "가장 큰 옛 번호를 하나 크게 세었다.",
      ],
      [
        `시작점이 새 $1$번이므로 거기서 ${m(toFirst)}변을 가면 새 ${m(`1+${toFirst}=${index}`)}번에 닿는다. 한 바퀴에 꼭짓점이 ${m(last)}개이므로 변도 ${m(last)}개이다.`,
        "새 시작 번호에서 다시 셌다.",
        "새 번호를 꼭짓점에 순서대로 적어도 된다.",
        "옛 번호를 그대로 새 번호로 옮겼다.",
      ],
      `따라서 ${answer}이다.`,
    );
  },
  check([start, walk, end]) {
    const last = only(
      range(start, 8).filter(
        (n) =>
          1 + ((start - 1 + walk) % n) === end &&
          range(1, walk).filter((k) => (start - 1 + k) % n === 0).length === 1,
      ),
    );
    const toFirst = range(1, walk).find((k) => (start - 1 + k) % last === 0)!;
    return [
      `${polyName(last)}, 새 ${m(toFirst + 1)}번`,
      result(toFirst),
      result(last),
      result(toFirst + 1),
    ];
  },
});

const sidePairs = (gaps: readonly (readonly number[])[]) =>
  gaps.map(([a, b]) => m(`(${a + 2}, ${a + b + 3})`)).join(", ");

const cyclic = family({
  key: "three-blue-boundary-runs",
  lesson: 1,
  difficulty: "심화상",
  title: "다각형 둘레의 서로 다른 빨간 구간",
  insight:
    "빨간 구간의 길이를 덧셈으로 찾고, 방향 조건을 써서 파란 변의 번호 순서로 바꾼다.",
  prerequisites: ["e4-1-6-1-c1"],
  prompt:
    "꼭짓점이 $@$개인 다각형의 변에 시계 방향으로 $1$번부터 번호를 붙인다. 마지막 변과 $1$번 변도 이웃한다. $1$번을 포함한 변 세 개는 파란색이고 나머지는 빨간색이다. 파란 두 변 사이마다 빨간 변이 하나 이상 있고, 그렇게 생기는 빨간 구간 세 곳의 변 수는 모두 다르다. 가장 긴 빨간 구간은 변 $@$개이다. $1$번 직후의 빨간 구간은 $1$번 직전의 빨간 구간보다 짧다. $1$번을 제외한 파란 변의 번호를 작은 것부터 짝지어 가능한 짝을 모두 쓰시오.",
  editions: [
    [9, 3],
    [10, 4],
    [12, 4],
    [13, 5],
  ],
  explain([n, longest]) {
    const red = n - 3;
    const rest = red - longest;
    const candidates = range(1, longest - 1)
      .map((a) => [a, rest - a])
      .filter(([a, b]) => a < b && b < longest);
    const triples = candidates
      .flatMap(([a, b]) => [
        [a, b, longest],
        [a, longest, b],
        [b, a, longest],
      ])
      .sort(([a, b], [c, d]) => a - c || b - d);
    const answer = sidePairs(triples);
    const sums = candidates.map(([a, b]) => m(`${a}+${b}=${rest}`)).join(", ");
    return write(
      answer,
      "다각형의 꼭짓점 수와 변 수는 같으므로 번호를 붙이는 변은 꼭짓점 수만큼이다. 파란 변이 세 개이고 서로 이웃하지 않으므로 빨간 구간도 세 곳이다.",
      [
        `빨간 변은 ${m(`${n}-3=${red}`)}개이다. 가장 긴 구간에 ${m(longest)}개가 있으므로 다른 두 구간에는 합하여 ${m(`${red}-${longest}=${rest}`)}개가 있다.`,
        "파란 변을 빼고 빨간 변 수를 구했다.",
        "파란 변 세 개를 먼저 표시해도 된다.",
        "가장 긴 구간을 두 번 뺐다.",
      ],
      [
        `남은 두 구간은 ${m(longest)}보다 작은 서로 다른 수이다. 작은 수를 $1$부터 확인하면 합이 ${m(rest)}인 짝은 ${sums}뿐이다. 길이를 짧은 순서대로 가, 나, 다라 하면 첫 구간이 마지막보다 짧은 순서는 가·나·다, 가·다·나, 나·가·다이다.`,
        "남은 길이의 쌍을 찾았다.",
        "빨간 구간의 세 길이를 배열한 뒤 첫 구간과 마지막 구간을 비교해도 된다.",
        "중간 구간도 첫 구간보다 길어야 한다고 보았다.",
      ],
      [
        `$1$번 뒤에서 첫 빨간 구간을 지난 다음 변이 두 번째 파란 변이고, 그 뒤에서 두 번째 빨간 구간을 지난 다음 변이 세 번째 파란 변이다. ${triples.map(([a, b, c]) => `구간이 ${list([a, b, c])}이면 두 번호는 ${m(`1+${a}+1=${a + 2}`)}과 ${m(`${a + 2}+${b}+1=${a + b + 3}`)}이다.`).join(" ")}`,
        "빨간 구간을 파란 변 번호로 바꾸었다.",
        "번호를 붙인 둘레에 두 파란 변을 칠해도 된다.",
        "빨간 구간의 다음 변까지 한 칸 더 가지 않았다.",
      ],
      `따라서 가능한 번호 짝은 ${answer}이다.`,
    );
  },
  check([n, longest]) {
    const hits = range(2, n).flatMap((a) =>
      range(a + 1, n).flatMap((b) => {
        const gaps = [a - 2, b - a - 1, n - b];
        return gaps.every((value) => value > 0) &&
          new Set(gaps).size === 3 &&
          Math.max(...gaps) === longest &&
          gaps[0] < gaps[2]
          ? [gaps]
          : [];
      }),
    );
    requireCondition(hits.length >= 3);
    const sample = hits[0];
    return [
      sidePairs(hits),
      result(n - 3 - longest),
      "첫 구간이 마지막보다 짧은",
      result(sample[0] + 2),
    ];
  },
});

const rowTrim = family({
  key: "minimum-corners-after-trim",
  lesson: 1,
  difficulty: "심화상",
  title: "한 칸을 떼어 테두리의 변 줄이기",
  insight:
    "이웃한 행의 길이가 달라지는 곳에서 생기는 두 꼭짓점을 세고, 한 칸을 떼었을 때를 모두 비교한다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-2-c4"],
  prompt:
    "똑같은 정사각형 종이 칸을 위에서부터 다섯 행에 각각 $@$개, $@$개, $@$개, $@$개, $@$개씩 놓았다. 각 행은 같은 왼쪽 세로선에서 시작해 오른쪽으로 빈틈없이 이어지며, 행과 행도 모눈에 맞추어 바로 붙어 있다. 한 행을 골라 그 행의 맨 오른쪽 칸 하나를 뗀다. 일직선으로 이어진 부분을 한 변으로 보면, 남은 모양의 바깥쪽 변이 가장 적을 때 그 변의 수와 가능한 행 번호를 모두 구하시오.",
  editions: [
    [2, 2, 3, 2, 2],
    [3, 2, 2, 2, 3],
    [2, 3, 2, 3, 4],
    [2, 4, 5, 2, 3],
  ],
  explain(widths) {
    const trials = widths.map((_, i) => {
      const widthsAfter = widths.map((w, j) => w - Number(i === j));
      return {
        widthsAfter,
        ledges: widthsAfter.slice(1).filter((w, j) => w !== widthsAfter[j])
          .length,
      };
    });
    const minimum = Math.min(...trials.map(({ ledges }) => ledges));
    const rows = trials.flatMap(({ ledges }, i) =>
      ledges === minimum ? [i + 1] : [],
    );
    const best = 4 + 2 * minimum;
    const answer = `변 ${m(best)}개, ${rows.map(row).join(", ")}`;
    return write(
      answer,
      "모든 행의 왼쪽 끝이 같은 선 위에 있으므로 왼쪽 테두리는 한 변이다. 행마다 칸이 남아서 위, 아래, 왼쪽과 오른쪽 테두리가 계속 이어진다.",
      [
        "맨 위와 맨 아래의 좌우 끝에서 꼭짓점이 네 개 생긴다. 그 사이 오른쪽 테두리에서는 이웃한 두 행의 칸 수가 다를 때 가로로 한 번 꺾였다 다시 세로로 꺾여 꼭짓점 두 개가 더 생긴다. 두 행의 칸 수가 같으면 일직선이어서 꼭짓점이 생기지 않는다.",
        "오른쪽 테두리에서 꺾이는 곳을 찾았다.",
        "바깥둘레를 따라가며 가로로 튀어나온 구간의 양 끝을 표시해도 된다.",
        "옆 행과 길이가 다른 자리에서 꼭짓점을 하나만 셌다.",
      ],
      [
        `뗀 뒤의 행별 칸 수와 달라지는 곳을 비교한다. ${trials.map(({ widthsAfter, ledges }, i) => `${row(i + 1)}에서 떼면 칸 수는 ${list(widthsAfter)}이고 달라지는 곳은 ${m(ledges)}곳이다.`).join(" ")}`,
        "모든 행에 대해 칸 하나를 뗀 뒤의 모양을 살폈다.",
        "달라지지 않는 오른쪽 높이 구간을 세어도 된다.",
        "원래 모양의 꺾이는 곳만 세었다.",
      ],
      [
        `달라지는 곳이 가장 적은 행은 ${rows.map(row).join(", ")}이고 ${m(minimum)}곳이 달라진다. 꼭짓점은 ${m(`4+2\\times${minimum}=${best}`)}개이며 닫힌 둘레를 따라서 한 꼭짓점마다 한 변이 이어지므로 변도 ${m(best)}개이다.`,
        "최솟값을 만드는 행을 모두 골랐다.",
        "다섯 모양의 변을 직접 세어 비교해도 된다.",
        "최솟값이 같은 행 중 하나만 썼다.",
      ],
      `따라서 답은 ${answer}이다.`,
    );
  },
  check(widths) {
    const counts = widths.map((_, removed) => {
      const filled = (x: number, y: number) =>
        y >= 0 &&
        y < widths.length &&
        x >= 0 &&
        x < widths[y] - Number(y === removed);
      let corners = 0;
      for (const y of range(0, widths.length))
        for (const x of range(0, Math.max(...widths))) {
          const around = [
            filled(x, y),
            filled(x - 1, y),
            filled(x, y - 1),
            filled(x - 1, y - 1),
          ].filter(Boolean).length;
          if (around === 1 || around === 3) corners++;
        }
      return corners;
    });
    const best = Math.min(...counts);
    const rows = counts.flatMap((count, i) =>
      count === best ? [row(i + 1)] : [],
    );
    return [
      `변 ${m(best)}개, ${rows.join(", ")}`,
      "꼭짓점 두 개",
      row(5),
      [m(best), ...rows],
    ];
  },
});

export const polygonFamilies = [
  repair,
  survey,
  edgeCut,
  renumber,
  cyclic,
  rowTrim,
];
