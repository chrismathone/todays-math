import {
  area,
  cm,
  eq,
  factors,
  family,
  inverse,
  list,
  m,
  only,
  pairs,
  pattern,
  perimeter,
  product,
  range,
  rectangle,
  square,
} from "./shared";

export const rectangles = [
  family({
    key: "returned-tile-columns",
    lesson: 2,
    difficulty: "심화하",
    title: "다른 판에 옮겨 붙인 타일 기둥",
    insight:
      "세로 길이가 다른 판에서는 옮긴 타일 수가 같아도 새로 만든 기둥 수가 달라진다.",
    prerequisites: [inverse, rectangle],
    prompt:
      "모눈 한 칸은 한 변이 $1$ cm인 정사각형이다. 타일로 꽉 채운 가 판은 가로 $@$ cm, 세로 $@$ cm이다. 가 판의 오른쪽에서 위아래 끝까지 이어지는 타일 $@$줄을 떼어, 세로가 $@$ cm인 나 판의 오른쪽에 위아래 끝까지 꽉 차는 세로줄을 만들어 붙였다. 옮긴 타일은 남김없이 사용했다. 나 판의 가로가 얼마나 늘었는지와 가 판에서 타일이 남아 있는 곳의 넓이를 각각 구하시오.",
    editions: [
      [14, 9, 4, 6],
      [15, 8, 6, 12],
      [16, 12, 5, 10],
      [17, 10, 6, 20],
    ],
    explain([w, h, k, t]) {
      const moved = h * k,
        grow = moved / t,
        rest = (w - k) * h;
      return [
        `늘어난 가로 ${cm(grow)}, 남은 넓이 ${area(rest)}`,
        [
          `한 변이 ${cm(1)}인 타일은 한 칸에 하나씩 놓인다. 가 판에서 떼어 낸 한 세로줄에는 ${m(h)}개가 있고 ${m(k)}줄을 떼었으므로 ${product(h, k)}개의 타일을 옮긴다.`,
          "떼어 낸 한 줄의 타일 수를 구했다.",
          "가로가 떼어 낸 줄 수, 세로가 판의 높이인 직사각형의 넓이를 구한다.",
          "한 줄에 가 판의 가로만큼 들어 있다고 본다.",
        ],
        [
          `나 판에서는 세로줄 하나에 ${m(t)}개가 들어 있다. 옮긴 타일이 이 세로줄을 ${eq(`${moved}\\div${t}`, grow)}줄 만들므로 가로가 ${cm(grow)} 늘었다.`,
          "나 판의 한 세로줄 수가 다름을 설명했다.",
          "나 판에서 늘어난 직사각형의 넓이를 옮긴 타일 수와 같게 놓는다.",
          "떼어 낸 줄 수와 붙인 줄 수를 같게 놓는다.",
        ],
        [
          `가 판에 타일이 남아 있는 곳은 가로 ${eq(`${w}-${k}`, w - k)}에 해당하는 ${cm(w - k)}, 세로 ${cm(h)}인 직사각형이다. 넓이는 ${product(w - k, h)}이므로 ${area(rest)}이다.`,
          "가 판에 남은 타일의 가로를 구했다.",
          "처음 가 판의 타일 수에서 옮긴 타일 수를 뺀다.",
          "나 판에 붙인 줄 수를 가 판의 가로에서 뺀다.",
        ],
      ];
    },
    check([w, h, k, t]) {
      const moved = range(1, w)
        .flatMap((x) => range(1, h).map(() => x))
        .filter((x) => x > w - k).length;
      const grow = only(range(1, moved).filter((x) => t * x === moved));
      const rest = w * h - moved;
      return [
        `늘어난 가로 ${cm(grow)}, 남은 넓이 ${area(rest)}`,
        [[`=${moved}$`], [cm(grow)], [area(rest)]],
      ];
    },
  }),
  family({
    key: "rim-tiles",
    lesson: 2,
    difficulty: "심화하",
    title: "테두리를 떼고 남은 정사각형",
    insight:
      "정사각형 타일의 바깥 한 겹을 네 모서리와 그 사이로 나누어 원래 한 변과 안쪽 넓이를 찾는다.",
    prerequisites: [square, inverse],
    prompt:
      "한 변이 $1$ cm인 정사각형 타일을 줄지어 놓아 큰 정사각형을 빈틈없이 채웠다. 네 변에 닿는 바깥쪽 한 겹의 타일만 떼어 냈더니 모두 $@$개였다. 큰 정사각형의 한 변과 떼고 남은 타일 부분의 넓이를 구하시오. 떨어진 타일 개수를 바로 $4$로 나눈 값이 큰 정사각형 한 변의 길이가 되는지도 설명하시오.",
    editions: [[24], [36], [44], [60]],
    explain([rim]) {
      const inner = (rim - 4) / 4,
        s = inner + 2;
      return [
        `원래 한 변 ${cm(s)}, 남은 넓이 ${area(inner * inner)}`,
        [
          `모서리 타일은 변 두 곳에 닿지만 하나씩만 떼어 냈다. 그 ${m(4)}개를 먼저 빼면 변 가운데에 있던 타일은 ${eq(`${rim}-4`, rim - 4)}개이다.`,
          "모서리 타일이 두 변에 닿음을 설명했다.",
          "한 변씩 모두 세었을 때 중복되는 모서리 네 개를 찾아낸다.",
          "모서리 타일을 두 개씩 떼어 냈다고 보았다.",
        ],
        [
          `네 변의 가운데마다 ${eq(`${rim - 4}\\div4`, inner)}개씩 있다. 한 변에는 양끝의 모서리 타일 두 개도 있어 ${eq(`${inner}+2`, s)}개가 놓인다. 따라서 한 변은 ${cm(s)}이고, 전체에서 떼어 낸 타일을 바로 네 등분한 값과 다르다.`,
          "한 변 가운데의 타일 수를 구했다.",
          "떼어 낸 수에 모서리의 중복분 네 개를 더한 뒤 네 등분한다.",
          "한 변의 양끝 타일을 더하지 않았다.",
        ],
        [
          `남은 부분은 각 변에서 양끝이 하나씩 줄어 한 변이 ${eq(`${s}-2`, inner)}에 해당하는 ${cm(inner)}인 정사각형이다. ${product(inner, inner)}로 넓이는 ${area(inner * inner)}이다.`,
          "남은 정사각형의 한 변을 찾았다.",
          "큰 정사각형의 넓이에서 바깥 타일 수만큼 뺀다.",
          "남은 부분의 한 변 길이를 그대로 넓이로 썼다.",
        ],
      ];
    },
    check([n]) {
      const side = only(
        range(3, n).filter((x) => x * x - (x - 2) * (x - 2) === n),
      );
      return [
        `원래 한 변 ${cm(side)}, 남은 넓이 ${area(side * side - n)}`,
        [[`=${n - 4}$`], [cm(side)], [area(side * side - n)]],
      ];
    },
  }),
  family({
    key: "balanced-recut",
    lesson: 2,
    difficulty: "심화중",
    title: "폭을 덜고 길이를 늘려 같은 넓이 만들기",
    insight:
      "두 판에 공통인 직사각형을 남기고 잘려 나간 띠와 그 자리를 메울 새 띠의 넓이를 맞춘다.",
    prerequisites: [inverse, rectangle],
    prompt:
      "가로 $@$ cm, 세로 $@$ cm인 직사각형 종이의 위쪽에서 가로 전체에 걸쳐 폭 $@$ cm인 띠를 잘라 냈다. 그런 다음 다른 종이로 오른쪽에 띠를 끝까지 이어 붙여 원래와 넓이가 같은 직사각형을 만들었다. 이어 붙인 띠는 남아 있던 종이와 세로가 같으며 빈틈이나 겹침이 없다. 새 직사각형의 가로를 구하시오. 또 오른쪽에 자른 띠와 폭이 같은 띠를 붙인다면 보태는 넓이가 충분한지 판단하시오.",
    editions: [
      [15, 9, 4],
      [18, 12, 6],
      [16, 10, 2],
      [6, 12, 3],
    ],
    explain([w, h, d]) {
      const short = h - d,
        lost = w * d,
        add = lost / short;
      const enough = add <= d;
      return [
        `새 가로 ${cm(w + add)}, ${cm(d)}만 늘리면 ${enough ? "충분함" : "부족함"}`,
        [
          `위에서 잘라 낸 띠는 가로 ${cm(w)}, 세로 ${cm(d)}이므로 넓이는 ${product(w, d)}로 ${area(lost)}이다. 양쪽 판에 공통인 나머지 부분은 그대로 두므로 이 넓이만큼 채워야 한다.`,
          "잃은 부분을 띠로 보았다.",
          "원래 넓이와 잘라 낸 뒤의 넓이를 각각 구해 뺀다.",
          "절단한 부분의 가로로 원래 세로를 사용했다.",
        ],
        [
          `남은 세로는 ${eq(`${h}-${d}`, short)}에 해당하는 ${cm(short)}이다. 오른쪽 띠가 가져야 할 넓이는 ${area(lost)}이므로 폭은 ${eq(`${lost}\\div${short}`, add)}로 ${cm(add)}이다. 새 가로는 ${eq(`${w}+${add}`, w + add)}에 해당하는 ${cm(w + add)}이다.`,
          "새 종이의 세로 길이를 구했다.",
          "원래 전체 넓이를 새 세로로 나누어 새 가로를 찾는다.",
          "새 띠의 세로로 잘라 내기 전의 세로를 사용했다.",
        ],
        [
          `오른쪽 띠의 폭을 ${cm(d)}로 잡으면 보태는 넓이는 ${product(d, short)}이므로 ${area(d * short)}이다. 되돌려야 할 ${area(lost)}와 비교하면 ${d * short === lost ? "정확히 맞는다" : enough ? "더 크므로 일부를 잘라 내도 충분하다" : "더 작아 부족하다"}.`,
          "두 띠의 세로 또는 가로 중 한 길이가 달라짐을 설명했다.",
          "필요한 폭과 잘라 낸 폭을 비교한다.",
          "잘라 낸 폭만큼 더하면 넓이가 무조건 보존된다고 본다.",
        ],
      ];
    },
    check([w, h, d]) {
      const a = only(range(w + 1, w * h).filter((x) => x * (h - d) === w * h));
      const need = a - w;
      return [
        `새 가로 ${cm(a)}, ${cm(d)}만 늘리면 ${need <= d ? "충분함" : "부족함"}`,
        [[area(w * d)], [cm(a)], [area(d * (h - d))]],
      ];
    },
  }),
  family({
    key: "equal-ink-rows",
    lesson: 2,
    difficulty: "심화중",
    title: "잉크를 두 가지 줄무늬로 나누어 칠하기",
    insight:
      "서로 다른 반복 단위를 같은 전체 넓이에 적용해 줄 수를 따로 복원한다.",
    prerequisites: [inverse, pattern],
    prompt:
      "한 칸이 $1$ cm²인 모눈 위에 놓인 직사각형 가와 나의 가로는 각각 $@$ cm와 $@$ cm이다. 가는 맨 위부터 한 줄을 전부 칠하고 한 줄을 비우는 일을 같은 횟수로 반복한다. 나는 맨 위부터 두 줄을 전부 칠하고 한 줄을 비우는 일을 같은 횟수로 반복한다. 두 직사각형은 모두 빈 줄로 끝나며 칠한 넓이가 각각 $@$ cm²이다. 가와 나의 전체 넓이를 차례로 구하시오.",
    editions: [
      [6, 5, 60],
      [8, 6, 96],
      [9, 6, 108],
      [10, 9, 180],
    ],
    explain([a, b, ink]) {
      const ar = ink / a,
        br = ink / b;
      return [
        `가 ${area(ink * 2)}, 나 ${area((ink * 3) / 2)}`,
        [
          `한 칸의 넓이가 ${area(1)}이므로 한 줄을 전부 칠하면 가에는 ${m(a)}칸, 나에는 ${m(b)}칸이 칠해진다. 칠한 줄 수는 가에서 ${eq(`${ink}\\div${a}`, ar)}, 나에서 ${eq(`${ink}\\div${b}`, br)}이다.`,
          "한 판에서 칠한 줄 수를 구했다.",
          "칸 수 대신 가로와 세로가 한 줄인 직사각형의 넓이를 쓴다.",
          "가로가 다르지만 칠한 줄 수도 같다고 보았다.",
        ],
        [
          `가는 색 한 줄에 빈 한 줄이 붙는 묶음이므로 ${product(ar, 2)}줄이다. 나는 색 두 줄의 묶음이 ${eq(`${br}\\div2`, br / 2)}개 있고 묶음마다 세 줄이므로 ${product(br / 2, 3)}줄이다. 둘 다 빈 줄로 끝나므로 마지막 묶음도 온전히 센다.`,
          "한 판의 반복 묶음을 온전히 계산했다.",
          "가와 나의 빈 줄 수를 먼저 구해 칠한 줄 수에 더한다.",
          "나에서 색 한 줄마다 빈 줄이 하나씩 있다고 보았다.",
        ],
        [
          `가의 전체 넓이는 ${product(a, 2 * ar)}이므로 ${area(ink * 2)}이고 나의 전체 넓이는 ${product(b, (br * 3) / 2)}이므로 ${area((ink * 3) / 2)}이다.`,
          "한 판의 넓이를 구했다.",
          "칠해진 넓이에 각 판의 빈 줄 넓이를 더한다.",
          "칠한 넓이를 두 판의 전체 넓이로 보았다.",
        ],
      ];
    },
    check([a, b, s]) {
      const blocksA = only(range(1, s).filter((x) => x * a === s));
      const blocksB = only(range(1, s).filter((x) => 2 * x * b === s));
      return [
        `가 ${area(a * 2 * blocksA)}, 나 ${area(b * 3 * blocksB)}`,
        [
          [`=${blocksA}$`, `=${blocksB * 2}$`],
          [`=${blocksA * 2}$`, `=${blocksB * 3}$`],
          [area(a * 2 * blocksA), area(b * 3 * blocksB)],
        ],
      ];
    },
  }),
  family({
    key: "inner-sticker-audit",
    lesson: 2,
    difficulty: "심화상",
    title: "모서리를 피하는 타일 전시판",
    insight:
      "같은 넓이의 약수 짝을 모두 만든 뒤 외부 길이 제한과 안쪽에 실제로 쓸 칸의 수를 별도로 따진다.",
    prerequisites: [factors, perimeter],
    prompt:
      "한 변이 $1$ cm인 정사각형 타일 $@$개를 모두 써서 가로가 세로보다 긴 직사각형을 빈틈없이 만든다. 둘레는 $@$ cm를 넘지 않는다. 네 변에 닿는 바깥 한 겹에는 그림을 붙일 수 없고, 그 안쪽에는 그림을 붙일 수 없는 고장 타일이 따로 $@$개 있다. 안쪽의 고장 타일을 빼고 그림을 붙일 수 있는 칸이 정확히 $@$개인 직사각형의 가로와 세로를 구하시오.",
    editions: [
      [72, 42, 3, 37],
      [96, 44, 5, 55],
      [120, 52, 4, 76],
      [144, 54, 5, 93],
    ],
    explain([n, cap, broken, marked]) {
      const all = range(1, n)
        .filter((s) => s * s < n && n % s === 0)
        .map((s) => [n / s, s] as const);
      const fit = all.filter(([w, h]) => 2 * (w + h) <= cap && h > 2);
      const [w, h] = only(
        fit.filter(([x, y]) => (x - 2) * (y - 2) === marked + broken),
      );
      const sums = fit.map(([x, y]) => (x - 2) * (y - 2));
      return [
        `(가로, 세로) ${pairs([[w, h]])} cm`,
        [
          `가로와 세로의 곱이 ${m(n)}이고 가로가 더 길어야 하므로 두 길이를 곱의 짝으로 구한다. 세로를 작은 것부터 찾아 얻은 (가로, 세로)는 ${pairs(all)}이다. 세로를 두 번 곱한 값이 ${m(n)} 이상인 곳부터는 가로가 세로보다 길 수 없다.`,
          "넓이가 맞는 가로와 세로의 짝을 찾았다.",
          "한 줄의 타일 수가 전체 타일 수의 약수임을 이용한다.",
          "가로와 세로를 바꾸어 같은 배치를 다시 센다.",
        ],
        [
          `각 짝에서 가로와 세로의 합을 두 배 하여 ${cm(cap)}를 넘는 짝을 버린다. 세로가 두 칸 이하인 짝도 안쪽이 없다. 남은 짝은 ${pairs(fit)}이다.`,
          "후보 한 쌍의 둘레를 확인했다.",
          "두 길이의 합만 구해 둘레 제한의 절반과 비교한다.",
          "전체 타일 수를 둘레로 본다.",
        ],
        [
          `양쪽 끝을 하나씩 제외하므로 안쪽의 두 길이는 각각 두 칸씩 짧다. 남은 짝들의 안쪽 칸 수는 같은 순서로 ${list(sums)}이다. 그중 그림 칸과 고장 칸을 합한 ${eq(`${marked}+${broken}`, marked + broken)}칸이 되는 짝은 ${pairs([[w, h]])} 하나이다.`,
          "바깥 한 겹을 제외한 크기를 구했다.",
          "둘레에 닿는 타일과 고장 타일을 전체 칸에서 차례로 뺀다.",
          "고장 타일을 바깥 한 겹에도 들어 있는 것으로 셌다.",
        ],
      ];
    },
    check([n, cap, b, c]) {
      const all = range(1, n).flatMap((h) =>
        range(h + 1, Math.floor(n / h))
          .filter((w) => w * h === n)
          .map((w) => [w, h] as const),
      );
      const fit = all.filter(([w, h]) => w + w + h + h <= cap && h > 2);
      const inside = ([w, h]: readonly number[]) => w * h - (2 * w + 2 * h - 4);
      return [
        `(가로, 세로) ${pairs([only(fit.filter((p) => inside(p) - b === c))])} cm`,
        [[pairs(all)], [pairs(fit)], [list(fit.map(inside)), `=${c + b}$`]],
      ];
    },
  }),
  family({
    key: "fair-square-cut",
    lesson: 2,
    difficulty: "심화상",
    title: "한 번 잘라 최대한 공평하게 나누기",
    insight:
      "손잡이 여백은 칠하는 넓이에서만 빼고, 경계에서 달라지는 최소 조건과 짝의 넓이 차를 판단한다.",
    prerequisites: [square, pattern],
    prompt:
      "한 변이 $@$ cm인 정사각형 판을 왼쪽에서 자연수 cm만큼 떨어진 곳에서 위아래로 곧게 잘라 직사각형 두 장을 만든다. 왼쪽 조각에는 잘린 변을 따라 가로 폭 $@$ cm인 세로 띠를 처음부터 끝까지 색칠하지 않는다. 오른쪽 조각은 전부 색칠하되 가로가 $@$ cm보다 길면 선반에 넣을 수 없다. 왼쪽에서 색칠하는 넓이는 $@$ cm²보다 작으면 안 된다. 가능한 자르는 위치 중 두 조각의 색칠 넓이 차가 가장 작은 위치를 모두 쓰고 그 차를 구하시오.",
    editions: [
      [12, 3, 5, 60],
      [13, 2, 5, 65],
      [15, 4, 6, 90],
      [16, 3, 8, 96],
    ],
    explain([side, strip, max, min]) {
      const candidates = range(1, side - 1).filter(
        (x) => side - x <= max && (x - strip) * side >= min,
      );
      const differences = candidates.map((x) =>
        Math.abs((x - strip) * side - (side - x) * side),
      );
      const best = Math.min(...differences);
      const wins = candidates.filter((_, i) => differences[i] === best);
      return [
        `위치 ${list(wins)} cm, 차 ${area(best)}`,
        [
          `오른쪽 조각의 가로가 ${cm(max)}를 넘으면 안 된다. 따라서 왼쪽 가로는 ${eq(`${side}-${max}`, side - max)}에 해당하는 ${cm(side - max)} 이상이어야 한다. 세로는 두 조각 모두 ${cm(side)}이다.`,
          "오른쪽 조각의 가로 상한을 확인했다.",
          "오른쪽 가로를 하나씩 줄일 때 왼쪽 길이를 함께 기록한다.",
          "왼쪽 가로가 최대 폭보다 짧아야 한다고 읽었다.",
        ],
        [
          `왼쪽에서 실제로 칠하는 가로는 왼쪽 조각의 가로에서 ${cm(strip)}를 뺀 길이이다. 이 길이에 ${m(side)}를 곱해 ${area(min)} 이상이어야 하며 두 장 모두 폭이 있어야 한다. 두 제한을 통과한 왼쪽 가로는 ${list(candidates)} cm이다.`,
          "색칠하지 않는 띠를 빼고 한 위치의 넓이를 구했다.",
          "제한 넓이를 세로로 나누어 필요한 색칠 폭을 먼저 정한다.",
          "띠까지 색칠하는 넓이에 넣었다.",
        ],
        [
          `각 후보에서 왼쪽 색칠 넓이는 띠를 뺀 너비에 ${m(side)}를 곱하고 오른쪽 색칠 넓이는 나머지 너비에 ${m(side)}를 곱한다. 예를 들어 첫 후보에서는 ${product(candidates[0] - strip, side)}와 ${product(side - candidates[0], side)}이다. 왼쪽 너비를 한 칸 늘릴 때 왼쪽 색칠 넓이는 ${area(side)} 늘고 오른쪽은 그만큼 줄어든다. 후보 순서대로 두 넓이의 차는 ${list(differences)} cm²이다. 최솟값 ${area(best)}가 나오는 위치는 ${list(wins)} cm이다.`,
          "한 후보에서 두 색칠 넓이의 차를 구했다.",
          "색칠한 두 가로 폭의 차부터 비교하고 그 최솟값에 세로를 곱한다.",
          "둘을 더한 색칠 넓이를 가장 작은 차로 보았다.",
        ],
      ];
    },
    check([s, d, max, a]) {
      const choices = range(1, s - 1)
        .flatMap((right) => {
          const left = s - right - d;
          if (right > max || left * s < a) return [];
          return [{ cut: s - right, difference: s * Math.abs(left - right) }];
        })
        .reverse();
      const best = Math.min(...choices.map((x) => x.difference));
      const wins = choices
        .filter((x) => x.difference === best)
        .map((x) => x.cut);
      return [
        `위치 ${list(wins)} cm, 차 ${area(best)}`,
        [
          [cm(s - max)],
          [list(choices.map((x) => x.cut))],
          [area(best), list(wins)],
        ],
      ];
    },
  }),
];
