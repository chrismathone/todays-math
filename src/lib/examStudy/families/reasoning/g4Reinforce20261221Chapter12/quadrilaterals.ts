import {
  angleType,
  classification,
  degree,
  degrees,
  degreeUnit,
  division,
  family,
  joinAngles,
  num,
  only,
  proof,
  range,
  requireCondition,
  solution,
  sum,
  tex,
  triangleSum,
} from "./shared";

const eq = num;
const qrow = (row: readonly number[]) => `(${degrees(row)})`;
const maxim = (n: number, rows: readonly (readonly number[])[]) =>
  `최대 ${num(n)}개, 가·나·다·라 ${rows.map(qrow).join(", ")}`;
export const quadrilateralFamilies = [
  family(6, {
    key: "replace-corner-with-right",
    difficulty: "심화하",
    title: "직각으로 바꾼 모서리의 여파",
    insight:
      "네 각의 합이 고정된 사각형에서 지정 모서리를 직각으로 고칠 때 다른 한 각이 반대 방향으로 얼마나 변해야 하는지 찾는다.",
    prerequisites: [triangleSum, classification, joinAngles],
    prompt: tex`네 각이 모두 $180^\circ$보다 작은 사각형에서 가, 나, 다 각은 차례로 $@^\circ$, $@^\circ$, $@^\circ$이고 라 각은 적혀 있지 않다. 새 사각형에서 가와 나는 그대로 두고 라를 직각으로 만들었다. 처음의 라 각과 새 사각형의 다 각을 구하고, 다를 어느 방향으로 몇 도 바꾸는지 설명하시오.`,
    editions: [
      [82, 104, 65],
      [96, 111, 74],
      [65, 98, 80],
      [95, 120, 64],
    ],
    explain([a, b, c]) {
      const first = 360 - a - b - c,
        last = 270 - a - b,
        delta = Math.abs(last - c),
        dir = last > c ? "커짐" : "작아짐";
      return solution(
        `처음 라 ${degree(first)}, 새 다 ${degree(last)}, 다는 ${degree(delta)} ${dir}`,
        [
          `사각형에서 마주 보는 꼭짓점을 이어 두 삼각형으로 나누면 네 각의 합은 $180^\\circ+180^\\circ=360^\\circ$이다. 처음 라는 ${eq(tex`360^\circ-${a}^\circ-${b}^\circ-${c}^\circ=${first}^\circ`)}이다.`,
          "네 각의 합을 이용해 처음의 빈 각을 복원했다.",
          "알고 있는 세 각을 먼저 더해서 빼도 된다.",
          "삼각형의 각 합만 썼다.",
        ],
        [
          `가와 나를 그대로 두고 라를 $90^\\circ$로 고정하면 새 다는 ${eq(tex`360^\circ-${a}^\circ-${b}^\circ-90^\circ=${last}^\circ`)}이다.`,
          "유지하는 각 두 개와 새 직각을 합에서 뺐다.",
          "다와 라가 함께 차지하는 합을 구해 그중 직각을 덜어 내도 된다.",
          "이전의 다 각도 그대로 두었다.",
        ],
        [
          `처음 다와 새 다의 차는 ${eq(tex`${Math.max(last, c)}^\circ-${Math.min(last, c)}^\circ=${delta}^\circ`)}이다. 라가 ${first > 90 ? "줄어든" : "늘어난"} 만큼 다는 ${last > c ? "커진다" : "작아진다"}. 네 각의 합은 전과 같고, 가와 나에 변화가 없기 때문이다.`,
          "다 각의 변화 방향과 크기를 모두 확인했다.",
          "라의 변화가 얼마인지 먼저 보고 다의 반대 변화를 구해도 된다.",
          "다도 라와 같은 방향으로 바뀐다고 했다.",
        ],
      );
    },
    check([a, b, c]) {
      const first = only(range(1, 179).filter((v) => a + b + c + v === 360));
      const last = only(range(1, 179).filter((v) => a + b + v + 90 === 360));
      requireCondition(last !== c);
      return proof(
        `처음 라 ${degree(first)}, 새 다 ${degree(last)}, 다는 ${degree(Math.abs(first - 90))} ${first > 90 ? "커짐" : "작아짐"}`,
        `=${first}^\\circ`,
        `=${last}^\\circ`,
        `=${Math.abs(last - c)}^\\circ`,
      );
    },
  }),
  family(6, {
    key: "paired-corner-registers",
    difficulty: "심화하",
    title: "두 장의 사각 판을 포갠 기록",
    insight:
      "서로 다른 사각형 두 장에서 위치별 각을 묶은 기록을 다시 합쳐 마지막 묶음과 원래 한 각을 복원한다.",
    prerequisites: [triangleSum, degreeUnit],
    prompt: tex`네 각이 모두 $180^\circ$보다 작은 사각형 판이 두 장 있다. 각 판은 둘레를 따라 가, 나, 다, 라의 순으로 꼭짓점에 이름을 붙였다. 두 판에서 이름이 같은 각의 합을 구했더니 가끼리는 $@^\circ$, 나끼리는 $@^\circ$, 다끼리는 $@^\circ$이다. 첫째 판의 라 각은 $@^\circ$이다. 라끼리의 합과 둘째 판 라 각의 크기를 구하시오.`,
    editions: [
      [160, 174, 204, 74],
      [213, 161, 181, 95],
      [156, 205, 190, 72],
      [183, 146, 221, 101],
    ],
    explain([a, b, c, first]) {
      const known = a + b + c,
        pair = 720 - known,
        last = pair - first;
      return solution(
        `라끼리의 합 ${degree(pair)}, 둘째 판 라 ${degree(last)}`,
        [
          "한 사각형의 네 각의 합은 삼각형 두 개의 각 합을 모은 $360^\\circ$이다. 판이 두 장이므로 두 판의 각을 모두 합하면 $360^\\circ+360^\\circ=720^\\circ$이다.",
          "판 한 장의 합을 두 번 합쳐 전체를 정했다.",
          "각 판의 각 네 개를 두 줄에 적고 두 줄의 합을 구해도 된다.",
          "각이 여덟 개인 한 도형이라고 보았다.",
        ],
        [
          `두 판의 가, 나, 다는 이름별 기록에 이미 모두 들어 있다. 그 합은 ${eq(tex`${a}^\circ+${b}^\circ+${c}^\circ=${known}^\circ`)}이다. 전체에서 빼면 라끼리의 합은 ${eq(tex`720^\circ-${known}^\circ=${pair}^\circ`)}이다.`,
          "알려진 세 묶음을 빼 라끼리의 합을 찾았다.",
          "각 기록이 두 각을 포함한다는 점을 표시해도 된다.",
          "세 묶음의 합을 사각형 한 장의 각 합에서 뺐다.",
        ],
        [
          `라끼리의 합에는 첫째 판과 둘째 판 라가 하나씩 있다. 첫째 판의 라 ${degree(first)}를 빼면 둘째 판의 라는 ${eq(tex`${pair}^\circ-${first}^\circ=${last}^\circ`)}이다.`,
          "묶음에서 첫째 판의 값을 제거해 둘째 값을 구했다.",
          "두 라의 값을 더해서 묶음의 합이 되는지 확인해도 된다.",
          "두 판 라의 합을 둘째 판 라 각으로 썼다.",
        ],
      );
    },
    check([a, b, c, first]) {
      const last = only(
        range(1, 179).filter((x) => a + b + c + first + x === 2 * 360),
      );
      requireCondition(
        [a, b, c].every((x) => x >= 2 && x <= 358) && first > 0 && first < 180,
      );
      const pair = first + last;
      return proof(
        `라끼리의 합 ${degree(pair)}, 둘째 판 라 ${degree(last)}`,
        "720^\\circ",
        `=${pair}^\\circ`,
        `=${last}^\\circ`,
      );
    },
  }),
  family(6, {
    key: "right-corner-inventory",
    difficulty: "심화중",
    title: "직각을 가장 많이 남기는 네 모서리",
    insight:
      "두 각의 선택 조합마다 네 번째 각을 전체에서 복원하고 범위를 벗어난 조합을 제거한 뒤 직각 수를 비교한다.",
    prerequisites: [triangleSum, classification],
    prompt: tex`네 각이 모두 $180^\circ$보다 작은 사각형에서 가 각은 $@^\circ$이다. 나 각은 $@^\circ$ 또는 $90^\circ$, 다 각은 $@^\circ$ 또는 $90^\circ$이다. 라 각은 $@^\circ$부터 $@^\circ$까지 허용되며 양 끝도 된다. 직각을 가장 많이 만들었을 때 직각 수와 가능한 가·나·다·라의 값 묶음을 모두 구하시오.`,
    editions: [
      [82, 76, 94, 87, 98],
      [107, 71, 79, 86, 100],
      [63, 126, 113, 57, 71],
      [73, 118, 106, 74, 87],
    ],
    explain([a, b, c, lo, hi]) {
      const rows = [b, 90]
        .flatMap((x) => [c, 90].map((y) => [a, x, y, 360 - a - x - y]))
        .sort((u, v) => u[1] - v[1] || u[2] - v[2]);
      const fits = rows.filter((row) => lo <= row[3] && row[3] <= hi);
      const n = (row: readonly number[]) => row.filter((x) => x === 90).length;
      const max = Math.max(...fits.map(n));
      const best = fits.filter((row) => n(row) === max);
      return solution(
        maxim(max, best),
        [
          "네 각의 합은 $360^\\circ$이다. 가, 나, 다의 세 각이 정해지면 전체에서 그 셋을 빼어 라 각을 하나로 정할 수 있다.",
          "세 각을 고르면 넷째 각이 정해지는 이유를 밝혔다.",
          "사각형을 두 삼각형으로 나누어 각 합을 먼저 확인해도 된다.",
          "세 각만 비교하고 라 각은 따로 정할 수 있다고 했다.",
        ],
        [
          `나와 다의 후보를 하나씩 짝지으면 네 경우이다. 가·나·다·라 순서로 ${rows.map((row) => `${qrow(row)}는 라의 범위에 ${lo <= row[3] && row[3] <= hi ? "들어 맞는다" : "들지 않아 제외한다"}`).join(". ")}.`,
          "나와 다의 모든 짝을 만들고 라의 범위로 걸렀다.",
          "나를 먼저 정한 뒤 다의 두 값을 줄로 표시해도 된다.",
          "두 직각을 넣은 경우만 검사했다.",
        ],
        [
          `남은 ${fits.map((row) => `${qrow(row)}의 직각은 ${num(n(row))}개`).join(", ")}이다. 따라서 최대는 ${num(max)}개이고 가능한 최대 묶음은 ${best.map(qrow).join(", ")}이다.`,
          "남은 조합에서 라까지 포함해 직각 수를 비교했다.",
          "직각 표시가 된 자리의 번호를 묶음별로 적어도 된다.",
          "각도의 범위를 어긴 조합을 가장 많이 가진 답으로 썼다.",
        ],
      );
    },
    check([a, b, c, lo, hi]) {
      const rows = range(lo, hi).flatMap((d) =>
        [b, 90].flatMap((x) =>
          [c, 90].filter((y) => a + x + y + d === 360).map((y) => [a, x, y, d]),
        ),
      );
      const eligible = (row: readonly number[], n: number) =>
        row.filter((x) => x === 90).length === n;
      const best = range(0, 4)
        .reverse()
        .find((n) => rows.some((row) => eligible(row, n)));
      requireCondition(best !== undefined);
      return proof(
        maxim(
          best,
          rows
            .filter((row) => eligible(row, best))
            .sort((u, v) => u[1] - v[1] || u[2] - v[2]),
        ),
        "360^\\circ",
        "라의 범위",
        num(best),
      );
    },
  }),
  family(6, {
    key: "linked-corner-adjustments",
    difficulty: "심화중",
    title: "직사각형 도안을 바꾸는 맞물린 각",
    insight:
      "직각 네 개에서 늘린 양과 줄인 양이 같아야 한다는 조건을 쓰고 서로 몇 배인 변화 중 공통 몫을 제거한다.",
    prerequisites: [division, joinAngles, "e3-1-2-4-c1"],
    prompt: tex`직사각형 도안의 네 각을 둘레를 따라 가, 나, 다, 라라고 한다. 새 사각형에서는 가를 $@^\circ$만큼 늘리고 나를 $@^\circ$만큼 줄인다. 또 다를 늘리고 라를 줄이되 다를 늘린 양은 라를 줄인 양의 $@$배이다. 새 사각형의 네 각은 모두 $180^\circ$보다 작다. 다와 라의 새 각도를 구하고 까닭을 설명하시오.`,
    editions: [
      [7, 21, 3],
      [9, 24, 4],
      [15, 33, 3],
      [12, 28, 5],
    ],
    explain([up, down, k]) {
      const deficit = down - up,
        small = deficit / (k - 1),
        big = small * k,
        d = 90 + big,
        r = 90 - small;
      return solution(
        `새 각 다 ${degree(d)}, 라 ${degree(r)}`,
        [
          `처음은 네 각이 직각인 도안이고 새 사각형도 네 각의 합이 $360^\\circ$이다. 가와 나의 변화만 먼저 적용하면 ${eq(tex`${down}^\circ-${up}^\circ=${deficit}^\circ`)}만큼 모자란다. 다와 라의 변화로 그만큼 늘려야 한다.`,
          "늘리고 줄인 양의 차를 사각형 전체의 고정된 각 합과 연결했다.",
          "가와 나의 새 각을 더한 뒤 직각 두 개와 비교해도 된다.",
          "사각형 모양이 달라지면 각의 합도 달라질 수 있다고 했다.",
        ],
        [
          `라가 줄어드는 양을 한 몫이라고 하면 다를 늘리는 양은 ${num(k)}몫이다. 하나를 빼고 남은 순증가량은 ${num(k - 1)}몫으로 ${degree(deficit)}와 같다. 따라서 한 몫은 ${eq(tex`${deficit}^\circ\div${k - 1}=${small}^\circ`)}이고 다를 늘리는 양은 ${eq(tex`${small}^\circ\times${k}=${big}^\circ`)}이다.`,
          "같은 몫 하나를 상쇄해 순증가 몫의 수를 구했다.",
          "다의 증가량에서 라의 감소량을 표시해 보아도 된다.",
          "모자란 양을 그대로 다에 보탰다.",
        ],
        [
          `다의 새 각은 ${eq(tex`90^\circ+${big}^\circ=${d}^\circ`)}, 라의 새 각은 ${eq(tex`90^\circ-${small}^\circ=${r}^\circ`)}이다. 가와 나의 새 각 ${degrees([90 + up, 90 - down])}를 함께 더하면 여전히 $360^\\circ$가 된다.`,
          "각각 어느 방향으로 직각에서 바뀌는지 적용했다.",
          "네 새 각을 처음의 각과 비교하여 바뀐 양을 대조해도 된다.",
          "다와 라를 모두 늘렸다.",
        ],
      );
    },
    check([up, down, k]) {
      const small = only(
        range(1, 89).filter(
          (x) =>
            90 + k * x < 180 &&
            90 + up + (90 - down) + (90 + k * x) + (90 - x) === 360,
        ),
      );
      return proof(
        `새 각 다 ${degree(90 + k * small)}, 라 ${degree(90 - small)}`,
        `=${down - up}^\\circ`,
        `=${small}^\\circ`,
        [`=${90 + k * small}^\\circ`, `=${90 - small}^\\circ`],
      );
    },
  }),
  family(6, {
    key: "largest-feasible-corner",
    difficulty: "심화상",
    title: "각도 규격을 모두 지키는 가장 큰 모서리",
    insight:
      "네 각의 합과 직각·둔각 수를 동시에 지키려면 자유로운 두 모서리의 종류와 크기가 어떻게 제한되는지 후보별로 역산한다.",
    prerequisites: [triangleSum, classification, joinAngles],
    prompt: tex`네 각이 모두 $180^\circ$보다 작은 사각형의 가 각은 $@^\circ$이다. 나 각의 후보는 $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$이다. 다 각의 허용 범위는 $@^\circ$부터 $@^\circ$, 라 각은 $@^\circ$부터 $@^\circ$이며 모두 자연수 도이고 양 끝도 된다. 다는 라보다 작아야 한다. 네 각 중 직각은 정확히 하나이고 둔각은 정확히 두 개이다. 나의 최대 크기와 그때 가능한 다·라의 각도 짝을 모두 구하시오.`,
    editions: [
      [112, 57, 66, 92, 105, 60, 98, 91, 112],
      [115, 49, 63, 90, 100, 65, 93, 91, 111],
      [104, 55, 70, 93, 120, 61, 94, 88, 113],
      [106, 54, 61, 92, 103, 60, 97, 85, 113],
    ],
    explain([a, b1, b2, b3, b4, cl, ch, dl, dh]) {
      const trials = [b1, b2, b3, b4].map((b) => {
        const left = 360 - a - b;
        // With the first corner obtuse and C < D, the remaining kinds are
        // fixed by the kind of B.
        const [minC, maxC, minD, maxD] =
          b < 90
            ? [90, 90, 91, 179]
            : b === 90
              ? [1, 89, 91, 179]
              : [1, 89, 90, 90];
        const fromD = Math.max(dl, minD);
        const toD = Math.min(dh, maxD);
        const lower = Math.max(cl, minC, left - toD);
        const upper = Math.min(ch, maxC, left - fromD);
        const rows =
          fromD <= toD ? range(lower, upper).map((c) => [c, left - c]) : [];
        return {
          b,
          left,
          fromD,
          toD,
          lower,
          upper,
          rows,
          category: `다 ${angleType(minC)}·라 ${angleType(minD)}`,
        };
      });
      const chosen = trials.filter((r) => r.rows.length).at(-1)!;
      return solution(
        `나의 최대 ${degree(chosen.b)}, 다·라 ${chosen.rows.map(qrow).join(", ")}`,
        [
          `네 각의 합은 $360^\\circ$이므로 가와 나를 빼면 다와 라의 합이 정해진다. 가가 ${degree(a)}로 둔각이어서 나, 다, 라에는 예각·직각·둔각이 하나씩 남는다. 다가 라보다 작으므로 나가 예각이면 다는 직각, 라는 둔각이다. 나가 직각이면 다는 예각, 라는 둔각이다. 나가 둔각이면 다는 예각, 라는 직각이다.`,
          "가가 이미 둔각이라는 점과 다·라의 순서로 종류의 짝을 찾았다.",
          "남은 세 종류를 나, 다, 라에 배치하며 다가 더 작은 경우만 남겨도 된다.",
          "다와 라의 크기 순서를 무시했다.",
        ],
        [
          `정해진 종류와 라의 허용 범위를 먼저 함께 적용한다. 합에서 라의 가장 큰 값을 빼면 다의 작은 끝, 라의 가장 작은 값을 빼면 다의 큰 끝이 나온다. 이 값에도 다의 종류와 허용 범위를 적용한다. ${trials
            .map((t) => {
              const start = `나가 ${degree(t.b)}이면 다·라의 합은 ${degree(t.left)}이고 종류는 ${t.category}이다.`;
              if (t.fromD > t.toD)
                return `${start} 주어진 라의 범위에는 그 종류가 없어 제외한다.`;
              return `${start} 라는 ${degree(t.fromD)} 이상 ${degree(t.toD)} 이하이어야 한다. 합에서 두 끝 값을 빼면 다는 ${degree(t.left - t.toD)} 이상 ${degree(t.left - t.fromD)} 이하이다. 다 자체의 조건까지 적용하면 ${degree(t.lower)} 이상 ${degree(t.upper)} 이하이어야 하므로 ${t.rows.length ? `${t.rows.map(qrow).join(", ")}가 된다` : "가능한 값이 없다"}.`;
            })
            .join(" ")}`,
          "나의 네 값 각각에서 합·종류·허용 범위가 맞는지를 확인했다.",
          "각 나 후보마다 다의 범위를 한 도씩 살피고 라 값과 종류를 확인해도 된다.",
          "다의 허용 범위만 보아 라가 범위 밖인 경우를 넣었다.",
        ],
        [
          `이 중 가능한 가장 큰 나 각은 ${degree(chosen.b)}이다. 이때 남은 짝은 ${chosen.rows.map(qrow).join(", ")}이다. 각 짝은 다가 라보다 작고, 네 각을 모두 합하면 $360^\\circ$이며 직각과 둔각 수가 맞는다. 다른 나 후보가 더 큰 경우는 앞서 모두 제외되었다.`,
          "최댓값과 그때 모든 다·라 짝을 찾고 실제 조건을 확인했다.",
          "나 후보를 큰 값부터 검사하여 처음 가능한 후보에서 모든 짝을 구해도 된다.",
          "가능한 값 하나만 들어도 최대라고 했다.",
        ],
      );
    },
    check([a, b1, b2, b3, b4, cl, ch, dl, dh]) {
      const rows = [b1, b2, b3, b4].flatMap((b) =>
        range(cl, ch).flatMap((c) =>
          range(dl, dh)
            .filter((d) => {
              const angles = [a, b, c, d];
              return (
                c < d &&
                sum(angles) === 360 &&
                angles.filter((x) => x === 90).length === 1 &&
                angles.filter((x) => x > 90).length === 2
              );
            })
            .map((d) => [b, c, d]),
        ),
      );
      const best = Math.max(...rows.map((row) => row[0]));
      const pairs = rows
        .filter((row) => row[0] === best)
        .map((row) => qrow(row.slice(1)));
      requireCondition(pairs.length > 0);
      return proof(
        `나의 최대 ${degree(best)}, 다·라 ${pairs.join(", ")}`,
        ["360^\\circ", "다가 라보다"],
        degree(best),
        pairs.join(", "),
      );
    },
  }),
];
