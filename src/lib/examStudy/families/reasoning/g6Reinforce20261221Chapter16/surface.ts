import {
  area,
  cm,
  div,
  family,
  m,
  mark,
  only,
  proof,
  range,
  requireCondition,
  solution,
  times,
} from "./shared";

const unpainted = family({
  key: "unpainted-band",
  lesson: 1,
  title: "전시대의 띠와 윗면을 칠하고 남는 넓이",
  difficulty: "심화하",
  insight:
    "옆면 네 장을 펼치면 띠의 전체 길이는 밑면의 둘레와 같고, 칠하지 않은 밑면은 따로 더한다.",
  prerequisites: ["e5-1-6-1-c4", "e5-1-6-2-c4", "e5-2-5-3-c3"],
  prompt: `가로 ${cm("@")}, 세로 ${cm("@")}, 높이 ${cm("@")}인 직육면체 전시대가 있습니다. 윗면 전체와 네 옆면의 아랫부분에 색을 칠합니다. 각 옆면에서 칠하는 부분은 밑면에 닿은 모서리 전체에서 위로 ${cm("@")}까지 이어지는 직사각형 띠입니다. 밑면을 포함하여 칠하지 않은 전체 넓이를 구하고, 어느 부분을 더했는지 설명하세요.`,
  editions: [
    [7, 4, 9, 2],
    [9, 5, 8, 3],
    [8, 6, 11, 4],
    [11, 3, 8, 5],
  ],
  explain([w, d, h, p]) {
    const high = h - p,
      perimeter = 2 * (w + d),
      side = perimeter * high,
      base = w * d;
    return solution(
      area(side + base),
      mark(
        `윗면은 전부 칠했다. 각 옆면의 칠하지 않은 띠는 높이가 ${cm(`${h}-${p}=${high}`)}이다.`,
        "높이에서 칠한 띠의 폭을 뺐다.",
        "그림에 칠한 띠와 남은 띠의 높이를 따로 표시해도 된다.",
        "옆면의 높이 전체를 칠하지 않은 띠의 높이로 썼다.",
      ),
      mark(
        `네 띠의 가로 길이를 이어 붙이면 밑면 둘레인 ${cm(`(${w}+${d})${times}2=${perimeter}`)}이다. 네 띠의 넓이 합은 ${area(`${perimeter}${times}${high}=${side}`)}이다.`,
        "띠의 가로 길이를 네 옆면의 길이와 연결했다.",
        "두 종류의 띠 넓이를 각각 구해 두 배씩 더해도 된다.",
        "가로 길이와 세로 길이를 한 번씩만 더했다.",
      ),
      mark(
        `밑면도 칠하지 않았다. 밑면 넓이 ${area(`${w}${times}${d}=${base}`)}를 남은 띠 넓이에 더하면 ${area(`${side}+${base}=${side + base}`)}이다.`,
        "칠하지 않은 밑면의 넓이를 구했다.",
        "처음 겉넓이에서 칠한 윗면과 네 띠를 빼도 된다.",
        "이미 칠한 윗면을 밑면과 함께 더했다.",
      ),
    );
  },
  check([w, d, h, p]) {
    requireCondition(p < h);
    const outside = [w * d, w * d, w * h, w * h, d * h, d * h];
    const coated = [w * d, w * p, w * p, d * p, d * p];
    const sum = (items: number[]) => items.reduce((a, b) => a + b, 0);
    return proof(
      area(sum(outside) - sum(coated)),
      areaToken(h - p, cm),
      [
        areaToken(2 * w + 2 * d, cm),
        areaToken(2 * w * h + 2 * d * h - 2 * w * p - 2 * d * p, area),
      ],
      areaToken(w * d, area),
    );
  },
});

const net = family({
  key: "net-seam-allowance",
  lesson: 1,
  title: "상자 전개도의 풀칠 날개와 겉넓이",
  difficulty: "심화하",
  insight:
    "여섯 면의 넓이와 종이를 자를 때 필요한 접착 날개의 넓이를 구별한다.",
  prerequisites: ["e5-2-5-6-c1", "e5-1-6-2-c4"],
  prompt: `가로 ${cm("@")}, 세로 ${cm("@")}, 높이 ${cm("@")}인 직육면체의 여섯 면을 종이 전개도로 만듭니다. 여섯 면 외에, 높이와 같은 길이의 띠 모양 풀칠 날개 네 장과 가로와 같은 길이의 띠 모양 풀칠 날개 한 장을 덧붙여 한 장으로 자릅니다. 각 날개는 폭이 ${cm("@")}인 직사각형이고 전개도를 펼쳤을 때 다른 부분과 겹치지 않습니다. 완성한 상자의 겉넓이와 잘라 낸 전개도 전체의 넓이를 각각 구하고 두 넓이가 다른 까닭을 설명하세요.`,
  editions: [
    [6, 4, 5, 1],
    [8, 5, 7, 2],
    [9, 6, 4, 2],
    [12, 7, 8, 3],
  ],
  explain([w, d, h, t]) {
    const outside = 2 * (w * d + w * h + d * h),
      tabs = (4 * h + w) * t;
    return solution(
      netAnswer(outside, outside + tabs),
      mark(
        `윗면의 넓이는 ${area(`${w}${times}${d}=${w * d}`)}이다. 두 옆면의 넓이는 가로와 높이, 세로와 높이를 각각 곱한 ${area(`${w}${times}${h}=${w * h}`)}, ${area(`${d}${times}${h}=${d * h}`)}이다. 마주 보는 면은 각각 넓이가 같으므로 상자의 겉넓이는 ${area(`(${w * d}+${w * h}+${d * h})${times}2=${outside}`)}이다.`,
        "크기가 다른 면의 넓이 중 두 가지를 구했다.",
        "여섯 면을 한 장씩 구해 더해도 된다.",
        "풀칠 날개를 상자의 겉면으로 세었다.",
      ),
      mark(
        `높이를 따라 붙인 네 날개와 가로를 따라 붙인 한 날개의 폭은 같다. 따라서 날개 넓이의 합은 ${area(`(4${times}${h}+${w})${times}${t}=${tabs}`)}이다.`,
        "두 종류의 날개 중 한 종류의 넓이를 구했다.",
        "날개 다섯 장의 넓이를 따로 더해도 된다.",
        "날개 다섯 장의 길이가 모두 같다고 보았다.",
      ),
      mark(
        `날개는 접어서 풀칠할 부분이므로 겉넓이에는 들어가지 않지만, 펼친 종이에서는 겹치지 않는 별도의 부분이다. 자른 전개도 전체의 넓이는 ${area(`${outside}+${tabs}=${outside + tabs}`)}이다.`,
        "날개를 어느 넓이에 더해야 하는지 설명했다.",
        "전개도를 여러 직사각형 구역으로 나누어 더해도 된다.",
        "날개의 길이만 더했다.",
      ),
    );
  },
  check([w, d, h, t]) {
    const faces = [w * d, d * h, w * h, w * d, d * h, w * h];
    const outside = faces.reduce((a, b) => a + b);
    const tabs = 4 * (h * t) + w * t;
    return proof(
      netAnswer(outside, outside + tabs),
      areaToken(outside, area),
      areaToken(tabs, area),
      areaToken(outside + tabs, area),
    );
  },
});

function netAnswer(outside: number, total: number) {
  return `겉넓이 ${area(outside)}, 전개도 전체 ${area(total)}`;
}

const repair = family({
  key: "paired-face-readings",
  lesson: 1,
  title: "두 면씩 잰 기록으로 가장 넓은 면 찾기",
  difficulty: "심화중",
  insight:
    "두 면씩 잰 세 기록에서 각 면이 두 번씩 세어지는 원리로 겉넓이와 면별 넓이를 복원한다.",
  prerequisites: ["e5-2-5-3-c5", "e5-1-6-2-c4"],
  prompt: `닫힌 직육면체의 윗면과 앞면의 넓이 합은 ${area("@")}, 앞면과 오른쪽 면의 합은 ${area("@")}, 오른쪽 면과 윗면의 합은 ${area("@")}입니다. 직육면체의 겉넓이와, 윗면·앞면·오른쪽 면 중 가장 넓은 면의 이름과 넓이를 구하세요. 두 면씩 잰 기록을 어떻게 이용했는지 설명하세요.`,
  editions: [
    [72, 77, 65],
    [80, 56, 72],
    [90, 120, 130],
    [126, 120, 102],
  ],
  explain([tf, fr, rt]) {
    const total = tf + fr + rt,
      half = total / 2;
    const top = half - fr,
      front = half - rt,
      right = half - tf;
    const largest = Math.max(top, front, right);
    const face =
      largest === top ? "윗면" : largest === front ? "앞면" : "오른쪽 면";
    return solution(
      repairAnswer(total, face, largest),
      mark(
        `세 기록을 더하면 윗면, 앞면, 오른쪽 면이 각각 두 번씩 세어진다. 마주 보는 면의 넓이는 서로 같으므로 ${area(`${tf}+${fr}+${rt}=${total}`)}가 여섯 면의 넓이 합과 같다.`,
        "세 면이 각각 두 번씩 세어짐을 알아냈다.",
        "각 면을 가리키는 종이 조각을 두 장씩 놓고 짝을 지어도 된다.",
        "세 기록의 합을 겉넓이의 절반으로 보았다.",
      ),
      mark(
        `윗면, 앞면, 오른쪽 면을 한 번씩 더한 넓이는 ${area(`${total}${div}2=${half}`)}이다. 여기에서 두 면의 기록을 빼면 그 기록에서 빠진 한 면의 넓이가 남는다.`,
        "세 기록의 합을 반으로 나누어 세 면의 합을 구했다.",
        "같은 면을 공통으로 포함하는 두 기록의 차를 써도 된다.",
        "두 면의 기록을 반으로 나누면 한 면의 넓이가 된다고 보았다.",
      ),
      mark(
        `따라서 윗면은 ${area(`${half}-${fr}=${top}`)}, 앞면은 ${area(`${half}-${rt}=${front}`)}, 오른쪽 면은 ${area(`${half}-${tf}=${right}`)}이다. 이 중 가장 넓은 면은 ${face}이다.`,
        "한 면의 넓이를 바르게 되찾았다.",
        "합이 가장 작은 기록에서 빠진 면이 가장 크다고 판단하고 그 넓이를 구해도 된다.",
        "가장 큰 합을 한 면의 넓이로 답했다.",
      ),
    );
  },
  check([tf, fr, rt]) {
    const [top, front, right] = only(
      range(1, Math.min(tf, rt) - 1)
        .map((t) => [t, tf - t, rt - t])
        .filter(([, f, r]) => f + r === fr),
    );
    const half = top + front + right;
    const greatest = Math.max(top, front, right);
    const face = only(
      ["윗면", "앞면", "오른쪽 면"].filter(
        (_, i) => [top, front, right][i] === greatest,
      ),
    );
    return proof(
      repairAnswer(2 * half, face, greatest),
      areaToken(2 * half, area),
      areaToken(half, area),
      [areaToken(top, area), areaToken(front, area), areaToken(right, area)],
    );
  },
});

function repairAnswer(total: number, face: string, largest: number) {
  return `겉넓이 ${area(total)}, 가장 넓은 면은 ${face} ${area(largest)}`;
}

const height = family({
  key: "surface-height-change",
  lesson: 1,
  title: "겉넓이 두 기록으로 원래 높이 찾기",
  difficulty: "심화중",
  insight:
    "높이 증가로 생긴 네 띠에서 밑면 둘레를 역산하고 처음의 옆넓이로 높이를 복원한다.",
  prerequisites: ["e5-1-6-1-c4", "e5-1-6-2-c4", "e5-2-5-3-c3"],
  prompt: `닫힌 직육면체 통의 겉넓이는 처음에 ${area("@")}입니다. 밑면의 가로와 세로는 그대로 두고 높이만 ${cm("@")} 늘리니 겉넓이가 ${area("@")}가 되었습니다. 밑면 한 장의 넓이는 ${area("@")}입니다. 밑면의 둘레와 처음 높이를 구하고, 두 겉넓이의 차가 어느 부분의 넓이인지 설명하세요.`,
  editions: [
    [166, 2, 214, 35],
    [236, 3, 314, 40],
    [220, 4, 340, 50],
    [344, 5, 504, 60],
  ],
  explain([start, rise, end, base]) {
    const change = end - start,
      perimeter = change / rise,
      wall = start - 2 * base,
      h = wall / perimeter;
    return solution(
      heightAnswer(perimeter, h),
      mark(
        `윗면과 밑면의 크기는 그대로이고, 네 옆면의 위쪽에 높이가 모두 ${cm(rise)}인 직사각형 띠가 하나씩 늘어난다. 그 넓이의 합은 ${area(`${end}-${start}=${change}`)}이다.`,
        "두 겉넓이의 차를 구했다.",
        "늘어난 옆면을 따로 펼쳐 표시해도 된다.",
        "윗면과 밑면에도 띠가 생겼다고 보았다.",
      ),
      mark(
        `늘어난 띠를 옆으로 이으면 가로가 밑면 둘레인 긴 직사각형이 된다. 이 가로는 ${cm(`${change}${div}${rise}=${perimeter}`)}이다.`,
        "띠의 가로 길이 합이 밑면 둘레임을 설명했다.",
        "마주 보는 두 띠 쌍으로 나누어 둘레를 구해도 된다.",
        "밑면의 넓이를 둘레 대신 썼다.",
      ),
      mark(
        `처음 네 옆면의 넓이 합은 두 밑면을 제외한 ${area(`${start}-2${times}${base}=${wall}`)}이다. 이 네 옆면도 가로가 밑면 둘레인 한 직사각형으로 이을 수 있으므로 처음 높이는 ${cm(`${wall}${div}${perimeter}=${h}`)}이다.`,
        "처음 겉넓이에서 두 밑면의 넓이를 뺐다.",
        "늘어난 뒤 높이를 먼저 구하고 늘린 길이를 빼도 된다.",
        "처음 옆넓이 합에서 높이 대신 한 옆면의 가로를 구했다.",
      ),
    );
  },
  check([start, rise, end, base]) {
    const [w, d, h] = only(
      range(1, base)
        .flatMap((w) =>
          range(w, base)
            .filter((d) => w * d === base)
            .map((d) => [w, d, (start / 2 - base) / (w + d)]),
        )
        .filter(
          ([w, d, h]) =>
            h > 0 && end === 2 * (w * d + w * (h + rise) + d * (h + rise)),
        ),
    );
    return proof(
      heightAnswer(2 * (w + d), h),
      areaToken(end - start, area),
      areaToken(2 * w + 2 * d, cm),
      [areaToken(2 * w * h + 2 * d * h, area), areaToken(h, cm)],
    );
  },
});

function heightAnswer(perimeter: number, h: number) {
  return `밑면의 둘레 ${cm(perimeter)}, 처음 높이 ${cm(h)}`;
}

const catalog = family({
  key: "carton-catalog",
  lesson: 1,
  title: "겉넓이와 규격표로 상자의 두 변 고르기",
  difficulty: "심화상",
  insight:
    "겉넓이 절반에서 한 옆면을 빼고 남은 두 면을 한 줄로 붙여, 두 조건을 통과하는 규격만 남긴다.",
  prerequisites: ["e5-1-6-2-c4", "e5-1-2-1-c1", "e5-1-2-1-c2", "e5-2-1-1-c3"],
  prompt: `닫힌 직육면체 상자의 높이는 ${cm("@")}입니다. 가로와 세로를 센티미터로 나타내면 각각 자연수이고, 가로는 세로보다 짧으며 ${cm("@")} 이상 ${cm("@")} 이하입니다. 겉넓이는 ${area("@")}이고, 세로를 센티미터로 나타낸 수는 ${m("@")}의 배수입니다. 가로와 세로를 구하고 가능한 규격을 빠짐없이 확인한 방법을 설명하세요.`,
  editions: [
    [2, 2, 5, 132, 3],
    [2, 3, 6, 136, 5],
    [3, 3, 6, 150, 3],
    [5, 3, 6, 310, 3],
  ],
  explain([h, first, last, total, multiple]) {
    const half = total / 2;
    const rows = range(first, last).map((w) => {
      const rest = half - w * h,
        side = w + h,
        d = Math.floor(rest / side);
      return { w, rest, side, d, rem: rest - side * d };
    });
    const near = rows.filter((r) => r.rem === 0 && r.d > r.w);
    const { w, d } = only(near.filter((r) => r.d % multiple === 0));
    return solution(
      catalogAnswer(w, d),
      mark(
        `마주 보는 두 면의 넓이가 같으므로 서로 다른 방향의 세 면을 한 장씩 고르면 그 넓이 합은 ${area(`${total}${div}2=${half}`)}이다. 가로와 높이로 이루어진 면을 빼고 남은 두 면은 세로 길이가 같다. 두 면을 세로 방향의 모서리끼리 이어 붙이면 한 변은 세로 길이, 다른 변은 가로와 높이의 합이다.`,
        "겉넓이의 절반을 구하고 가로와 높이로 된 면을 찾았다.",
        "높이와 가로로 된 두 면을 모두 빼고 나머지를 반으로 나누어도 된다.",
        "세 면의 넓이가 모두 같다고 보았다.",
      ),
      mark(
        `범위 안의 가로를 작은 것부터 시험한다. ${rows.map((r) => `가로 ${cm(r.w)}일 때 남은 두 면은 ${area(`${half}-${r.w}${times}${h}=${r.rest}`)}이고, 이를 가로와 높이의 합인 ${cm(r.side)}로 나누면 몫은 ${m(r.d)}, 나머지는 ${m(r.rem)}이다.`).join(" ")} 나머지가 없고 세로가 가로보다 긴 짝은 센티미터 단위로 ${near.map((r) => m(`(${r.w},${r.d})`)).join(", ")}이다.`,
        "가로 하나 이상에서 나머지까지 계산해 자연수 세로를 확인했다.",
        "가로마다 세로를 늘려 세 면의 넓이 합과 맞는지 확인해도 된다.",
        "나누어떨어지지 않을 때 몫만 세로로 썼다.",
      ),
      mark(
        `가능한 세로 중 ${m(multiple)}의 배수는 ${m(d)}뿐이다. 따라서 가로는 ${cm(w)}, 세로는 ${cm(d)}이다. 이때 ${area(`(${w}${times}${d}+${w}${times}${h}+${d}${times}${h})${times}2=${total}`)}로 처음 기록과 맞는다.`,
        "배수 조건을 맞는 후보에 적용했다.",
        "처음부터 세로를 지정된 수의 배수만 놓고 겉넓이로 맞춰도 된다.",
        "나누어떨어지는 가로와 세로를 모두 답으로 썼다.",
      ),
    );
  },
  check([h, first, last, total, multiple]) {
    const candidates = range(first, last).flatMap((w) =>
      range(w + 1, Math.floor(total / (2 * h)))
        .filter((d) => w * d + w * d + w * h + w * h + d * h + d * h === total)
        .map((d) => [w, d]),
    );
    requireCondition(candidates.length > 1);
    const [w, d] = only(candidates.filter(([, d]) => d % multiple === 0));
    return proof(
      catalogAnswer(w, d),
      areaToken(total / 2, area),
      candidates.map(([a, b]) => m(`(${a},${b})`)),
      [cm(w), cm(d), areaToken(total, area)],
    );
  },
});

const exchange = family({
  key: "surface-transfer-threshold",
  lesson: 1,
  title: "길이를 옮길 때 포장지의 대소가 바뀌는 순간",
  difficulty: "심화상",
  insight:
    "양쪽의 네 옆면에서 생기는 한 단위의 변화를 합해 겉넓이 차가 처음 역전되는 지점을 찾는다.",
  prerequisites: ["e5-2-5-3-c3", "e5-1-6-1-c2", "e5-1-6-2-c3", "e5-2-1-2-c1"],
  prompt: `닫힌 직육면체 상자 가의 정사각형 밑면 한 변은 ${cm("@")}, 상자 나의 정사각형 밑면 한 변은 ${cm("@")}입니다. 처음 높이는 가가 ${cm("@")}, 나가 ${cm("@")}입니다. 두 밑면 크기를 그대로 두고 가의 높이를 자연수 센티미터만큼 늘리는 동시에 나의 높이를 정확히 그만큼 줄입니다. 나의 높이는 ${cm(1)} 이상이어야 합니다. 가의 겉넓이가 나보다 처음으로 더 커지게 하려면 높이를 몇 센티미터 옮겨야 하는지 구하고, 그때 두 상자의 겉넓이도 각각 구하세요.`,
  editions: [
    [3, 5, 8, 12],
    [4, 6, 7, 13],
    [5, 7, 8, 11],
    [3, 8, 18, 13],
  ],
  explain([a, b, h, k]) {
    const a0 = 2 * a * a + 4 * a * h,
      b0 = 2 * b * b + 4 * b * k;
    const gap = b0 - a0,
      step = 4 * a + 4 * b,
      n = Math.floor(gap / step) + 1;
    const left = a0 + 4 * a * n,
      right = b0 - 4 * b * n;
    return solution(
      exchangeAnswer(n, left, right),
      mark(
        `정사각형인 윗면과 밑면, 넓이가 같은 옆면 네 장을 더한다. 처음 겉넓이는 가가 ${area(`2${times}${a}${times}${a}+4${times}${a}${times}${h}=${a0}`)}, 나가 ${area(`2${times}${b}${times}${b}+4${times}${b}${times}${k}=${b0}`)}이다. 나는 가보다 ${area(`${b0}-${a0}=${gap}`)} 더 크다.`,
        "한 상자의 처음 겉넓이를 바르게 구했다.",
        "윗면, 밑면과 옆면을 한 장씩 더해도 된다.",
        "옆면 한 장의 넓이를 네 장 전체로 보았다.",
      ),
      mark(
        `높이를 ${cm(1)} 옮길 때 가의 네 옆면이 ${area(4 * a)} 늘고 나의 네 옆면은 ${area(4 * b)} 줄어든다. 정사각형 두 면은 그대로이므로 나와 가의 겉넓이 차는 한 번에 ${area(`${4 * a}+${4 * b}=${step}`)}씩 줄어든다.`,
        "한쪽 겉넓이의 변화량을 구했다.",
        "두 상자의 겉넓이를 한 칸씩 직접 표로 만들어 차를 비교해도 된다.",
        "두 변화량을 서로 빼서 차가 줄어드는 크기를 구했다.",
      ),
      mark(
        `${cm(n - 1)}를 옮겼을 때 차를 줄이는 양은 ${area(`${step}${times}${n - 1}=${step * (n - 1)}`)}로 처음 차 ${area(gap)}를 넘지 못한다. ${cm(n)}를 옮기면 ${area(`${step}${times}${n}=${step * n}`)}만큼 줄어 처음 차를 넘는다. 이때 나의 높이는 ${cm(`${k}-${n}=${k - n}`)}이므로 조건에 맞고, 겉넓이는 가가 ${area(`${a0}+${4 * a}${times}${n}=${left}`)}, 나가 ${area(`${b0}-${4 * b}${times}${n}=${right}`)}이다.`,
        "역전되는 높이나 그 높이에서 한 상자의 겉넓이를 구했다.",
        "두 상자의 새 높이를 써서 겉넓이를 처음부터 다시 계산해도 된다.",
        "두 겉넓이가 같아지는 경우도 가가 더 크다고 보았다.",
      ),
    );
  },
  check([a, b, h, k]) {
    const skin = (base: number, ht: number) => 2 * base * base + 4 * base * ht;
    const rows = range(0, k - 1).map((n) => [
      n,
      skin(a, h + n),
      skin(b, k - n),
    ]);
    requireCondition(rows[0][1] < rows[0][2]);
    const [n, left, right] = rows.find(([, l, r]) => l > r) ?? [];
    requireCondition(n > 1);
    return proof(
      exchangeAnswer(n, left, right),
      areaToken(rows[0][2] - rows[0][1], area),
      areaToken(rows[0][2] - rows[0][1] - (rows[1][2] - rows[1][1]), area),
      [cm(n), areaToken(left, area), areaToken(right, area)],
    );
  },
});

function exchangeAnswer(n: number, left: number, right: number) {
  return `옮기는 높이 ${cm(n)}, 가 ${area(left)}, 나 ${area(right)}`;
}

function catalogAnswer(w: number, d: number) {
  return `가로 ${cm(w)}, 세로 ${cm(d)}`;
}

function areaToken(value: number, unit: typeof area) {
  return unit(`=${value}`).slice(1);
}

export const surfaceFamilies = [
  unpainted,
  net,
  repair,
  height,
  catalog,
  exchange,
];
