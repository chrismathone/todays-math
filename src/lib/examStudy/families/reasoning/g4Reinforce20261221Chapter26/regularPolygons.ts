import {
  cm,
  deg,
  family,
  m,
  only,
  polyName,
  range,
  requireCondition,
  result,
  write,
} from "./shared";

const triangle = family({
  key: "one-stick-triangle-repair",
  lesson: 2,
  difficulty: "심화하",
  title: "막대 한 개로 정삼각형 틀 고치기",
  insight:
    "한 개만 바꿀 수 있으므로 남길 두 변이 이미 같은 길이여야 하며, 단위를 맞추어 그 두 변을 찾는다.",
  prerequisites: ["e3-1-5-1-c2", "e4-2-2-3-c2"],
  prompt:
    "세 막대의 양 끝을 이어 삼각형 틀을 만들었다. 막대의 길이는 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{mm}$, $@\\,\\mathrm{mm}$이다. 막대 한 개만 다른 길이로 바꾸고 세 막대를 양 끝에서 다시 이어 정다각형을 만들려 한다. 빼야 할 막대와 새로 넣을 막대의 길이를 모두 밀리미터 단위로 쓰고, 각도 조건도 확인하시오.",
  editions: [
    [6, 58, 60],
    [5, 45, 45],
    [7, 70, 82],
    [8, 77, 80],
  ],
  explain([c, b, d]) {
    const a = 10 * c;
    const original = [a, b, d];
    const keep = only(
      original.filter(
        (v, i) => i === original.indexOf(v) && original.lastIndexOf(v) !== i,
      ),
    );
    const remove = only(original.filter((v) => v !== keep));
    const mm = (v: number) => m(v + "\\,\\mathrm{mm}");
    const answer = `${mm(remove)} 막대를 ${mm(keep)} 막대로 교체`;
    return write(
      answer,
      "삼각형을 정다각형으로 만들려면 세 변의 길이가 같고 세 각의 크기도 같아야 한다.",
      [
        `길이를 모두 밀리미터 단위로 바꾼다. ${cm(c)}는 ${m(`${c}\\times10=${a}`)}밀리미터이므로 막대 길이는 차례로 ${mm(a)}, ${mm(b)}, ${mm(d)}이다.`,
        "센티미터와 밀리미터를 구별했다.",
        "밀리미터로 적힌 두 길이를 센티미터와 밀리미터로 나누어 적어도 된다.",
        "단위가 다른 수를 그대로 비교했다.",
      ],
      [
        `막대 한 개만 바꿀 수 있으므로 그대로 두는 두 막대의 길이는 서로 같아야 한다. ${mm(keep)} 막대가 두 개 있으므로 이 두 개를 두고 ${mm(remove)} 막대를 ${mm(keep)} 막대로 바꾼다.`,
        "같은 길이로 남길 두 막대를 찾았다.",
        "막대별로 한 개씩 빼 보며 남은 두 길이를 비교해도 된다.",
        "서로 다른 길이의 두 막대를 남겼다.",
      ],
      [
        `세 변의 길이가 같아 정삼각형이 되며 정삼각형의 세 각은 각각 ${deg(60)}로 같다. 따라서 변과 각의 조건을 모두 만족한다.`,
        "세 변이 같아 정삼각형임을 밝혔다.",
        "삼각형의 각의 합을 세 각에 똑같이 나누어 확인해도 된다.",
        "세 변이 같은지만 확인했다.",
      ],
      `따라서 ${answer}한다.`,
    );
  },
  check([c, b, d]) {
    const inMm = [c * 10, b, d];
    requireCondition(
      Math.max(...inMm) <
        inMm.reduce((sum, value) => sum + value, 0) - Math.max(...inMm),
    );
    const index = only(
      range(0, 2).filter(
        (i) => new Set(inMm.filter((_, j) => i !== j)).size === 1,
      ),
    );
    const keep = inMm[(index + 1) % 3];
    const mm = (v: number) => m(v + "\\,\\mathrm{mm}");
    return [
      `${mm(inMm[index])} 막대를 ${mm(keep)} 막대로 교체`,
      mm(c * 10),
      [mm(inMm[index]), mm(keep)],
      deg(60),
    ];
  },
});

const perimeter = family({
  key: "same-perimeter-different-frames",
  lesson: 2,
  difficulty: "심화하",
  title: "테두리 길이는 같고 모양은 다른 액자",
  insight:
    "마주 보는 두 변의 길이 합이 같게 되도록 짧아진 길이를 긴 쪽에 보태고, 둘레와 변의 길이 조건을 구별한다.",
  prerequisites: ["e3-1-2-4-c2", "e4-2-4-7-c3"],
  prompt:
    "가 액자는 한 변이 $@\\,\\mathrm{cm}$인 정사각형이다. 나 액자는 직사각형이고 테두리 전체 길이는 가 액자와 같다. 나 액자의 짧은 변은 가 액자의 한 변보다 $@\\,\\mathrm{cm}$ 짧다. 나 액자의 짧은 변과 긴 변을 각각 구하고 나 액자가 정다각형인지 설명하시오.",
  editions: [
    [7, 2],
    [9, 3],
    [12, 4],
    [14, 5],
  ],
  explain([side, less]) {
    const short = side - less;
    const long = side + less;
    const answer = `짧은 변 ${cm(short)}, 긴 변 ${cm(long)}, 정다각형이 아니다`;
    return write(
      answer,
      "두 액자는 마주 보는 변끼리 길이가 같으므로, 이웃한 두 변의 합을 두 번 모으면 각각 테두리 전체 길이가 된다.",
      [
        `가 액자의 이웃한 두 변의 합은 ${m(`${side}+${side}=${2 * side}`)}센티미터이다. 테두리 전체 길이가 같으므로 나 액자의 이웃한 두 변의 합도 ${cm(2 * side)}이다.`,
        "테두리의 절반에 해당하는 두 변을 찾았다.",
        "두 테두리 길이를 계산해 반으로 나누어도 된다.",
        "나의 이웃한 두 변이 반드시 서로 같다고 보았다.",
      ],
      [
        `나의 짧은 변은 ${m(`${side}-${less}=${short}`)}센티미터이다. 이웃한 두 변의 합에서 짧은 변을 빼면 긴 변은 ${m(`${2 * side}-${short}=${long}`)}센티미터이다.`,
        "짧은 변을 구한 후 긴 변을 찾았다.",
        "짧아진 길이만큼 다른 변이 길어져야 한다고 설명해도 된다.",
        "짧은 변에서 짧아진 길이를 다시 뺐다.",
      ],
      [
        `나 액자의 네 각은 직각이라 크기가 같다. 그러나 ${cm(short)}인 변과 ${cm(long)}인 변이 있어 모든 변의 길이가 같다는 조건을 만족하지 않는다.`,
        "직사각형의 각 조건을 확인했다.",
        "정사각형에 필요한 두 조건으로 판정해도 된다.",
        "둘레가 같으면 각 변의 길이도 같다고 보았다.",
      ],
      `따라서 짧은 변은 ${cm(short)}, 긴 변은 ${cm(long)}이며 나 액자는 정다각형이 아니다.`,
    );
  },
  check([side, less]) {
    const short = side - less;
    const long = only(
      range(short + 1, 4 * side).filter(
        (v) => [v, short, v, short].reduce((sum, x) => sum + x) === 4 * side,
      ),
    );
    return [
      `짧은 변 ${cm(short)}, 긴 변 ${cm(long)}, 정다각형이 아니다`,
      cm(2 * side),
      [result(short), result(long)],
      "모든 변의 길이",
    ];
  },
});

const labels = family({
  key: "swapped-rhombus-angle-labels",
  lesson: 2,
  difficulty: "심화중",
  title: "서로 바뀐 마름모의 각도표 두 장",
  insight:
    "마주 보는 각이 같은 자리를 찾아 잘못 옮긴 표시를 복원하고, 사각형의 각의 합과 정다각형 조건을 확인한다.",
  prerequisites: ["e4-2-4-5-c2", "e4-2-4-6-c1", "e4-1-2-6-c1"],
  prompt:
    "두 마름모 가와 나에 각도표를 붙이다가 서로 다른 두 마름모에서 각도표 한 장씩을 맞바꾸었다. 나머지 각도표는 모두 옳으며, 맞바꾼 두 각도표의 수는 서로 다르다. 시계 방향으로 읽으니 가의 첫째, 둘째, 넷째 각은 직각이고 셋째 각은 $@^\\circ$로 표시되어 있다. 나의 첫째 각은 $@^\\circ$, 둘째 각은 $@^\\circ$, 셋째 각은 직각, 넷째 각은 $@^\\circ$로 표시되어 있다. 맞바꾼 자리와 그 자리에 돌아갈 각도를 찾아 어느 마름모가 정다각형인지 설명하시오.",
  editions: [
    [64, 64, 116, 116],
    [75, 75, 105, 105],
    [98, 98, 82, 82],
    [112, 112, 68, 68],
  ],
  explain([a, b, c]) {
    const answer = `가의 셋째 각 ${deg(90)}, 나의 셋째 각 ${deg(b)}, 가만 정다각형`;
    return write(
      answer,
      "마름모는 평행사변형이므로 마주 보는 두 각의 크기가 같다. 첫째 각은 셋째 각과 마주 보고, 둘째 각은 넷째 각과 마주 본다.",
      [
        `가의 첫째 각과 셋째 각은 표시가 직각과 ${deg(a)}로 서로 다르다. 둘 중 한 장을 바꾸어야 한다. 나에서 가의 첫째 각을 고칠 ${deg(a)} 표시를 가져가면 나의 첫째와 셋째가 모두 직각이 되지만 둘째와 넷째가 각각 ${deg(c)}라 네 각의 합은 ${m(`90+90+${c}+${c}=${2 * (90 + c)}`)}도가 되어 ${deg(360)}가 아니다.`,
        "가의 맞바뀐 자리를 마주 보는 각으로 좁혔다.",
        "가능한 두 교환을 모두 적고 사각형의 합을 확인해도 된다.",
        "둘째 각과 넷째 각이 서로 마주 보지 않는다고 했다.",
      ],
      [
        `따라서 가의 셋째 각과 나의 셋째 각의 표시를 맞바꾼 것이다. 가의 셋째 각을 ${deg(90)}로, 나의 셋째 각을 ${deg(b)}로 돌려놓으면 마주 보는 각이 두 쌍씩 같다. 나의 각도 합도 ${m(`${b}+${c}+${b}+${c}=360`)}도가 된다.`,
        "두 자리 가운데 한 자리에서 맞는 각도표를 복원했다.",
        "나에서 마주 보는 각을 먼저 맞춘 다음 가의 합을 확인해도 된다.",
        "맞바꾼 각을 같은 마름모 안에서만 옮겼다.",
      ],
      [
        `두 마름모는 변의 길이가 각각 모두 같다. 가는 네 각이 모두 직각이고 나는 ${deg(b)}와 ${deg(c)}가 달라 가만 정다각형이다.`,
        "두 마름모의 변이 모두 같은 길이임을 밝혔다.",
        "가가 정사각형임을 밝혀도 된다.",
        "모든 마름모를 정다각형으로 보았다.",
      ],
      `돌아갈 각도는 가의 셋째 각 ${deg(90)}, 나의 셋째 각 ${deg(b)}이며, 가만 정다각형이다.`,
    );
  },
  check([a, b, c, d]) {
    const left = [90, 90, a, 90];
    const right = [b, c, 90, d];
    const valid = (angles: number[]) =>
      angles[0] === angles[2] &&
      angles[1] === angles[3] &&
      angles.reduce((sum, value) => sum + value) === 360;
    const solution = only(
      left.flatMap((u, i) =>
        right.flatMap((v, j) => {
          if (u === v) return [];
          const l = left.map((x, k) => (k === i ? v : x));
          const r = right.map((x, k) => (k === j ? u : x));
          return valid(l) && valid(r) ? [{ i, j, l, r }] : [];
        }),
      ),
    );
    requireCondition(
      solution.i === 2 &&
        solution.j === 2 &&
        new Set(solution.l).size === 1 &&
        new Set(solution.r).size === 2,
    );
    return [
      `가의 셋째 각 ${deg(solution.l[2])}, 나의 셋째 각 ${deg(solution.r[2])}, 가만 정다각형`,
      "둘 중 한 장",
      [deg(solution.l[2]), deg(solution.r[2])],
      "가만 정다각형",
    ];
  },
});

const chain = family({
  key: "linked-side-measurements",
  lesson: 2,
  difficulty: "심화중",
  title: "변 두 곳만 재고 정다각형 검사하기",
  insight:
    "마주 보는 변의 관계를 이용해 한쪽 묶음으로 옮기고, 이웃한 변을 비교한 기록을 따라 길이를 전달한다.",
  prerequisites: ["e4-2-6-1-c6", "e4-1-6-1-c2"],
  prompt:
    "모든 각의 크기가 같은 다각형의 변을 한 바퀴 도는 순서대로 번호 붙였다. 첫 변부터 $@$개가 앞 묶음이고, 나머지 $@$개가 뒤 묶음이다. 두 묶음에서 차례가 같은 변끼리는 길이가 같다. 앞 묶음에서 $@$번째 변과 그다음 변 사이만 빼고, 서로 이웃한 변끼리는 길이가 같다. 전체의 맨 첫 변은 $@\\,\\mathrm{cm}$, 맨 마지막 변은 $@\\,\\mathrm{cm}$이다. 첫 변과 같은 길이인 변이 첫 변을 포함해 몇 개이며 이 모양이 정다각형인지 설명하시오.",
  editions: [
    [3, 3, 1, 4, 5],
    [4, 4, 3, 6, 5],
    [5, 5, 2, 7, 7],
    [6, 6, 4, 5, 8],
  ],
  explain([half, rear, cut, first, last]) {
    const same = first === last;
    const count = same ? half + rear : 2 * cut;
    const answer = `변 ${m(count)}개, ${same ? "정다각형이다" : "정다각형이 아니다"}`;
    return write(
      answer,
      "앞 묶음의 각 변은 뒤 묶음의 같은 차례 변과 길이가 같으므로, 앞 묶음에서 각 변의 길이를 알면 뒤 묶음에도 그대로 적용할 수 있다.",
      [
        `뒤 묶음의 마지막 변은 앞 묶음의 ${m(half)}번째 변과 같은 차례이다. 따라서 앞 묶음의 첫 변은 ${cm(first)}, 마지막 변은 ${cm(last)}이다.`,
        "뒤 묶음의 마지막 측정값을 앞 묶음으로 옮겼다.",
        "차례를 맞추어 두 묶음을 위아래로 적어도 된다.",
        "뒤 묶음의 마지막 변을 앞 묶음의 첫 변과 짝지었다.",
      ],
      [
        `앞 묶음의 처음 ${m(cut)}개는 이웃한 두 변끼리 같다는 관계가 계속 이어져 모두 ${cm(first)}이다. 뒤쪽에서 거꾸로 같은 관계를 따라가면 나머지 ${m(`${half}-${cut}=${half - cut}`)}개는 모두 ${cm(last)}이다.`,
        "비교 기록이 끊기는 곳에서 앞뒤를 나누었다.",
        "양쪽 끝부터 길이가 같은 변을 차례로 표시해도 된다.",
        "비교 기록이 없는 자리에서 두 길이가 반드시 다르다고 보았다.",
      ],
      [
        same
          ? `두 길이가 모두 ${cm(first)}로 같으므로 두 묶음의 변 ${m(`${half}+${rear}=${count}`)}개가 모두 첫 변과 같다. 각의 크기도 전부 같아 정다각형이다.`
          : `${cm(first)}와 ${cm(last)}가 다르므로 두 묶음에서 처음 ${m(cut)}개씩만 첫 변과 같다. 따라서 ${m(`${cut}+${cut}=${count}`)}개이고, 각은 모두 같아도 변의 길이가 달라 정다각형이 아니다.`,
        "첫 변과 길이가 같은 두 묶음의 변을 확인했다.",
        "두 묶음의 길이를 전부 펼쳐 놓고 개수를 세어도 된다.",
        "각의 크기만 보고 정다각형으로 보았다.",
      ],
      `따라서 첫 변과 길이가 같은 변은 ${m(count)}개이며 이 모양은 ${same ? "정다각형이다" : "정다각형이 아니다"}.`,
    );
  },
  check([half, rear, cut, first, last]) {
    requireCondition(half === rear && cut > 0 && cut < half);
    const values = range(1, 2 * half).map((i) =>
      (i - 1) % half < cut ? first : last,
    );
    const count = values.filter((v) => v === values[0]).length;
    const verdict =
      new Set(values).size === 1 ? "정다각형이다" : "정다각형이 아니다";
    return [
      `변 ${m(count)}개, ${verdict}`,
      cm(last),
      [cm(first), cm(last)],
      [result(count), verdict],
    ];
  },
});

const pairs = [
  [4, 6],
  [4, 8],
  [6, 8],
] as const;
const frames = (a: number, b: number) =>
  `${polyName(a, true)}과 ${polyName(b, true)}`;
const stickBudget = family({
  key: "two-frames-whole-stick-budget",
  lesson: 2,
  difficulty: "심화상",
  title: "두 막대를 남김없이 잘라 만드는 정다각형",
  insight:
    "두 도형의 변 수로 가능한 조각 길이를 좁히고, 막대를 각각 자르는 조건을 적용해 가장 긴 길이를 고른다.",
  prerequisites: ["e4-2-6-1-c6", "e4-1-3-5-c1", "e4-1-3-6-c2"],
  prompt:
    "길이가 각각 $@\\,\\mathrm{cm}$와 $@\\,\\mathrm{cm}$인 막대 두 개가 있다. 두 막대를 자연수 센티미터 길이의 같은 조각들로 자른다. 정사각형, 정육각형, 정팔각형 틀 중 서로 다른 두 틀을 골라 각 변에 조각 한 개씩을 넣는다. 두 막대에서 자투리가 남지 않고 잘라 낸 조각도 모두 써야 한다. 자르는 두께는 무시한다. 한 조각이 가장 길 때 길이와 만들 두 틀을 구하시오.",
  editions: [
    [12, 48],
    [20, 120],
    [60, 60],
    [84, 84],
  ],
  explain([x, y]) {
    const total = x + y;
    const trials = pairs.map(([a, b]) => ({
      a,
      b,
      n: a + b,
      length: total / (a + b),
    }));
    const valid = trials.filter(
      ({ length }) =>
        Number.isInteger(length) && x % length === 0 && y % length === 0,
    );
    const best = valid.sort((a, b) => b.length - a.length)[0];
    const answer = `${cm(best.length)}, ${frames(best.a, best.b)}`;
    return write(
      answer,
      "각 틀의 변 하나에 같은 길이의 조각 한 개를 넣으므로, 필요한 조각 수는 두 틀의 변 수를 더한 값이다. 틀이 각의 크기가 같은 자리를 정해 준다.",
      [
        `두 막대의 전체 길이는 ${m(`${x}+${y}=${total}`)}센티미터이다. ${trials.map(({ a, b, n }) => `${frames(a, b)}에는 조각 ${m(`${a}+${b}=${n}`)}개가 필요하다.`).join(" ")}`,
        "가능한 두 틀의 짝을 만들었다.",
        "틀을 하나씩 짝지어 변 수를 표시해도 된다.",
        "같은 틀 두 개도 후보에 넣었다.",
      ],
      [
        trials
          .map(({ n, length }) => {
            const whole = Math.floor(length);
            if (!Number.isInteger(length))
              return `${m(n)}개로 나누면 몫은 ${m(whole)}, 나머지는 ${m(total % n)}이라 조각 길이가 자연수 센티미터가 되지 않는다.`;
            return `${m(n)}개이면 한 조각은 ${m(`${total}\\div${n}=${length}`)}센티미터이다. 두 막대를 따로 자르면 나머지는 각각 ${m(x % length)}, ${m(y % length)}센티미터이므로 ${x % length === 0 && y % length === 0 ? "쓸 수 있다" : "자투리가 남아 쓸 수 없다"}.`;
          })
          .join(" "),
        "전체 길이로 가능한 조각 길이를 구했다.",
        "조각 길이를 곱하여 전체와 각 막대의 길이를 따로 확인해도 된다.",
        "두 막대 길이의 합만 나누어떨어지는지 보았다.",
      ],
      [
        `가능한 조각 길이는 ${valid.map(({ length }) => cm(length)).join(", ")}이다. 가장 긴 ${cm(best.length)}로 자르면 두 막대에서 각각 ${m(`${x}\\div${best.length}=${x / best.length}`)}개와 ${m(`${y}\\div${best.length}=${y / best.length}`)}개를 얻는다. 합하여 ${m(best.n)}개이므로 두 틀을 정확히 채운다.`,
        "가능한 길이 중 가장 큰 값을 골랐다.",
        "두 틀의 모든 변에 조각을 배정해 남는 조각이 없는지 확인해도 된다.",
        "가능한 길이 중 더 짧은 것을 골랐다.",
      ],
      `따라서 답은 ${answer}이다.`,
    );
  },
  check([x, y]) {
    const longest = range(1, Math.min(x, y))
      .reverse()
      .find(
        (size) =>
          x % size === 0 &&
          y % size === 0 &&
          pairs.some(([a, b]) => a + b === x / size + y / size),
      );
    requireCondition(longest !== undefined);
    const [a, b] = only(pairs.filter(([a, b]) => a + b === (x + y) / longest));
    return [
      `${cm(longest)}, ${frames(a, b)}`,
      frames(a, b),
      "나머지",
      [cm(longest), m(a + b)],
    ];
  },
});

const squareAnswer = (side: number, count: number, starts: string) =>
  `한 변 ${m(side)}칸, ${m(count)}칸 추가, 왼쪽 위 ${starts}`;
const square = family({
  key: "smallest-square-patch",
  lesson: 2,
  difficulty: "심화상",
  title: "금지 칸을 피해 가장 작은 정다각형 붙이기",
  insight:
    "정사각형의 최소 변 길이를 먼저 정하고, 붙인 칸과 금지 칸으로 가능한 위치를 모두 제한한다.",
  prerequisites: ["e4-2-4-7-c3", "e3-1-3-2-c1"],
  prompt:
    "$6$행 $7$열 모눈판에서 행은 위에서, 열은 왼쪽에서 센다. $@$행부터 $@$행까지, $@$열부터 $@$열까지가 만나는 직사각형 안의 칸을 모두 색칠했다. $@$행 $@$열 칸은 색칠하면 안 된다. 모눈선을 따라 칸을 더 색칠하여 원래 칸을 모두 품는 정다각형인 사각형을 완성한다. 내부는 빠짐없이 색칠한다. 가장 적게 칠할 때 완성된 모양의 한 변은 몇 칸인지, 몇 칸을 더 칠하는지, 왼쪽 위 칸의 위치는 어떻게 정할 수 있는지 모두 쓰시오.",
  editions: [
    [2, 4, 2, 3, 2, 1],
    [2, 3, 4, 7, 1, 4],
    [3, 5, 3, 3, 3, 1],
    [2, 5, 4, 4, 2, 1],
  ],
  explain([top, bottom, left, right, bannedRow, bannedCol]) {
    const height = bottom - top + 1;
    const width = right - left + 1;
    const side = Math.max(height, width);
    const starts = range(
      Math.max(1, bottom - side + 1),
      Math.min(top, 7 - side),
    ).flatMap((r) =>
      range(Math.max(1, right - side + 1), Math.min(left, 8 - side)).map(
        (c) => [r, c],
      ),
    );
    const forbidden = ([r, c]: number[]) =>
      r <= bannedRow &&
      bannedRow < r + side &&
      c <= bannedCol &&
      bannedCol < c + side;
    const names = starts
      .filter((position) => !forbidden(position))
      .map(([r, c]) => m(`(${r}, ${c})`))
      .join(", ");
    const added = side * side - height * width;
    const answer = squareAnswer(side, added, names);
    return write(
      answer,
      "정다각형인 사각형은 변의 길이 네 개와 각의 크기 네 개가 각각 모두 같은 정사각형이다. 모눈선을 따라 색칠하면 네 모서리는 직각이므로 가로와 세로에 색칠하는 칸의 수를 같게 한다.",
      [
        `처음 색칠한 칸은 세로 ${m(`${bottom}-${top}+1=${height}`)}칸, 가로 ${m(`${right}-${left}+1=${width}`)}칸을 차지한다. 전부 포함하려면 한 변을 적어도 ${m(side)}칸으로 잡아야 한다.`,
        "처음 색칠한 행 수와 열 수를 계산했다.",
        "더 긴 방향의 양 끝 칸을 모눈판에 표시해도 된다.",
        "두 길이 중 작은 수를 한 변으로 잡았다.",
      ],
      [
        `한 변을 ${m(side)}칸으로 정한 뒤 모눈판 안에서 처음 칠한 범위를 담는 자리를 찾는다. 왼쪽 위 칸부터 아래와 오른쪽으로 각각 ${m(side - 1)}칸까지 닿아야 한다. ${starts.map(([r, c]) => `${m(`(${r}, ${c})`)}에서는 ${m(r)}행부터 ${m(r + side - 1)}행, ${m(c)}열부터 ${m(c + side - 1)}열을 칠하므로 금지 칸이 ${forbidden([r, c]) ? "들어간다" : "들어가지 않는다"}.`).join(" ")}`,
        "처음 칠한 칸을 포함하는 왼쪽 위 위치를 찾았다.",
        "정사각형 틀을 모눈에 밀며 가능한 자리를 표시해도 된다.",
        "이미 칠한 칸만 보고 금지 칸을 건너뛰었다.",
      ],
      [
        `금지 칸을 포함하지 않는 왼쪽 위 자리는 ${names}이다. 가장 작은 변 길이로도 가능하므로 더 큰 정사각형을 만들 필요가 없다. 한 줄씩 세면 ${m(`${side}\\times${side}=${side * side}`)}칸 중 ${m(`${height}\\times${width}=${height * width}`)}칸이 이미 색칠되어 있어 ${m(`${side * side}-${height * width}=${added}`)}칸을 더 칠한다.`,
        "남은 자리가 있음을 확인하여 한 변의 길이를 정했다.",
        "정사각형마다 비어 있는 칸을 직접 세어도 된다.",
        "정사각형의 모든 칸을 새로 칠한다고 셌다.",
      ],
      `따라서 답은 ${answer}이다.`,
    );
  },
  check([top, bottom, left, right, bannedRow, bannedCol]) {
    const present = range(top, bottom).flatMap((r) =>
      range(left, right).map((c) => [r, c]),
    );
    for (const side of range(1, 6)) {
      const hits = range(1, 7 - side).flatMap((r) =>
        range(1, 8 - side).flatMap((c) => {
          const cells = new Set(
            range(r, r + side - 1).flatMap((y) =>
              range(c, c + side - 1).map((x) => y + "," + x),
            ),
          );
          return present.every((p) => cells.has(p.join(","))) &&
            !cells.has([bannedRow, bannedCol].join(","))
            ? [m(`(${r}, ${c})`)]
            : [];
        }),
      );
      if (hits.length) {
        const added = side * side - present.length;
        return [
          squareAnswer(side, added, hits.join(", ")),
          m(side),
          hits[0],
          [result(added), ...hits],
        ];
      }
    }
    throw Error("가능한 정사각형 자리가 없습니다.");
  },
});

export const regularPolygonFamilies = [
  triangle,
  perimeter,
  labels,
  chain,
  stickBudget,
  square,
];
