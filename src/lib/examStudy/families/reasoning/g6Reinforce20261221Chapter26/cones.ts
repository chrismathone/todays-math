import {
  cm,
  cylinderHeight,
  diameter,
  forLesson,
  inverseCircumference,
  m,
  mark,
  numbers,
  only,
  perpendicularGap,
  proof,
  range,
  requireCondition,
  response,
  square,
  tex,
  triangleArea,
} from "./shared";

const family = forLesson(3);
const pi = " 계산에서는 원주율을 $3$으로 사용하시오.";
const apex = (d: number) => (d > 0 ? "오른쪽" : "왼쪽");
const position = (d: number) => `${apex(d)}으로 ${cm(Math.abs(d))}`;
const useful = (n: number) => `원뿔 모형 ${m(n)}개`;

function requireCutCombinations(h: number, l: number, stock: number) {
  requireCondition(
    3 * h <= stock &&
      stock < 4 * h &&
      2 * l <= stock &&
      stock < 3 * l &&
      h + l <= stock &&
      stock < 2 * h + l &&
      stock < h + 2 * l,
  );
}

export const cones = [
  family({
    key: "shift-apex-to-center",
    difficulty: "심화하",
    title: "원뿔 꼭짓점의 레일 위치 고치기",
    insight:
      "밑면 지름의 양 끝에서 중심 위치를 찾고, 일정한 높이에서 꼭짓점의 위치만 바로잡는다.",
    prerequisites: [diameter, perpendicularGap],
    prompt:
      "바닥의 직선 눈금에서 원판 지름의 왼쪽 끝은 $@$ cm, 오른쪽 끝은 $@$ cm 지점이다. 그 바로 위에 직선 눈금과 평행한 레일을 놓았다. 원판에 수직으로 잰 레일의 높이는 $@$ cm이다. 레일 위의 장식 점은 지금 바닥 눈금 $@$ cm 지점 바로 위에 있다. 이 점을 원뿔 모형의 꼭짓점으로 쓰려면 어느 쪽으로 몇 센티미터 옮겨야 하는지와 만들어진 원뿔의 높이를 설명하시오.",
    editions: [
      [2, 14, 8, 5],
      [4, 22, 10, 17],
      [7, 27, 12, 10],
      [6, 30, 15, 24],
    ],
    explain([l, r, h, x]) {
      const mid = l + (r - l) / 2,
        shift = mid - x;
      return response(
        `${position(shift)}, 원뿔의 높이 ${cm(h)}`,
        mark(
          `밑면 원의 지름은 ${cm(`${r}-${l}=${r - l}`)}이다. 지름의 양 끝에서 중심까지는 각각 반지름만큼이므로 왼쪽 끝에서 오른쪽으로 ${cm((r - l) / 2)} 간 ${cm(mid)} 지점이 중심이다.`,
          "두 지름 끝 사이의 길이를 구한다.",
          "양 끝에서 같은 거리인 바닥 눈금을 찾는다.",
          "눈금의 오른쪽 끝 값을 둘로 나눈다.",
        ),
        mark(
          `원뿔의 꼭짓점은 밑면 중심 바로 위에 있어야 한다. 현재 눈금 ${cm(x)}에서 중심 눈금 ${cm(mid)}까지 장식 점을 ${position(shift)} 옮긴다.`,
          "옮길 방향을 중심 눈금과 비교하여 정한다.",
          "두 눈금 사이의 칸 수를 이동 방향으로 센다.",
          "밑면 둘레 바로 위에 꼭짓점을 둔다.",
        ),
        mark(
          `레일은 원판과 평행하므로 옮긴 뒤에도 원판까지 수직으로 잰 거리는 ${cm(h)}이다. 이제 그 수직선이 밑면 중심과 꼭짓점을 이어 원뿔의 높이가 된다.`,
          "원뿔의 높이를 꼭짓점에서 밑면까지 수직으로 잰다.",
          "레일과 원판 사이의 일정한 수직 거리를 확인한다.",
          "옆면을 따라 잰 길이를 높이로 사용한다.",
        ),
      );
    },
    check([l, r, h, x]) {
      const mid = only(range(l + 1, r - 1).filter((p) => p - l === r - p));
      requireCondition(x !== mid);
      return proof(
        `${position(mid - x)}, 원뿔의 높이 ${cm(h)}`,
        cm(mid),
        position(mid - x),
        cm(h),
      );
    },
  }),
  family({
    key: "equal-height-cone-cards",
    difficulty: "심화하",
    title: "같은 높이의 원뿔에서 다른 크기의 단면",
    insight:
      "밑면 원주로부터 삼각형 단면의 밑변을 알아내고, 높이가 같은 두 삼각형의 넓이 차를 구한다.",
    prerequisites: [inverseCircumference, triangleArea],
    prompt:
      "가와 나 원뿔의 꼭짓점에서 각각 밑면 중심까지 수직으로 잰 거리는 모두 $@$ cm이다. 가의 밑면 원주는 계산에서 $@$ cm, 나의 밑면 원주는 $@$ cm이다. 두 원뿔을 각각 꼭짓점과 밑면 중심을 지나는 평면으로 잘랐다. 어느 단면이 더 넓은지 판단하고 그 넓이의 차를 풀이와 함께 쓰시오." +
      pi,
    editions: [
      [6, 24, 36],
      [8, 42, 24],
      [9, 36, 48],
      [10, 54, 24],
    ],
    explain([h, a, b]) {
      const d = a / 3,
        e = b / 3,
        diff = Math.abs(d - e);
      return response(
        `${d > e ? "가" : "나"}의 단면, 차 ${square((diff * h) / 2)}`,
        mark(
          `꼭짓점과 밑면 중심을 함께 지나면 단면은 삼각형이다. 단면의 밑변은 원의 중심을 지나는 지름이고, 두 삼각형의 높이는 원뿔의 높이와 같은 ${cm(h)}이다.`,
          "두 단면이 삼각형임을 설명한다.",
          "밑면 지름을 밑변으로 하고 꼭짓점에 이르는 두 모선을 표시한다.",
          "원의 한 바퀴 길이를 삼각형 밑변으로 잡는다.",
        ),
        mark(
          `원주를 원주율로 나누면 가의 밑변은 ${cm(tex`${a}\div3=${d}`)}, 나의 밑변은 ${cm(tex`${b}\div3=${e}`)}이다. 높이가 같으므로 밑변이 더 긴 ${d > e ? "가" : "나"}의 단면이 더 넓다.`,
          "원주에서 한 삼각형의 밑변을 복원한다.",
          "같은 원주율에서 원주가 긴 밑면의 지름도 더 큼을 이용한다.",
          "모선의 길이가 없어서 두 넓이를 비교할 수 없다고 한다.",
        ),
        mark(
          `두 삼각형의 넓이는 각각 밑변과 높이를 곱해 반으로 나눈 것이다. 높이가 같으므로 밑변의 차 ${cm(diff)}를 높이에 곱해 반으로 나누어 ${square(tex`${diff}\times${h}\div2=${(diff * h) / 2}`)}를 얻는다.`,
          "두 단면 넓이 중 하나를 구한다.",
          "두 삼각형의 넓이를 각각 구한 뒤 뺀다.",
          "삼각형의 넓이를 구할 때 반으로 나누지 않는다.",
        ),
      );
    },
    check([h, a, b]) {
      requireCondition(a !== b);
      const aa = (a * h) / 6,
        bb = (b * h) / 6;
      return proof(
        `${aa > bb ? "가" : "나"}의 단면, 차 ${square(Math.abs(aa - bb))}`,
        cm(h),
        [`=${a / 3}`, `=${b / 3}`],
        `=${Math.abs(aa - bb)}`,
      );
    },
  }),
  family({
    key: "turn-two-legs",
    difficulty: "심화중",
    title: "직각삼각형의 회전축을 바꾼 두 원뿔",
    insight:
      "같은 직각삼각형에서 축과 반지름을 바꾸어 보고, 첫 원주와 삼각형 넓이에서 두 번째 원뿔의 원주를 복원한다.",
    prerequisites: [diameter, inverseCircumference, triangleArea],
    prompt:
      "넓이가 $@$ 제곱센티미터인 직각삼각형 종이가 있다. 직각을 이루는 두 변 중 한 변을 고정하고 종이를 한 바퀴 돌려 만든 원뿔을 가라 하고, 다른 변을 고정하여 돌려 만든 원뿔을 나라 한다. 가의 밑면 원주는 계산에서 $@$ cm이다. 두 원뿔의 높이와 나의 밑면 원주를 구하고, 모선의 길이가 두 원뿔에서 같은 까닭도 설명하시오." +
      pi,
    editions: [
      [24, 36],
      [30, 30],
      [42, 42],
      [60, 72],
    ],
    explain([area, c]) {
      const r = c / 6,
        h = (2 * area) / r,
        n = 6 * h;
      return response(
        `가의 높이 ${cm(h)}, 나의 높이 ${cm(r)}, 나의 원주 ${cm(n)}`,
        mark(
          `직각을 이루는 한 변을 고정하면 다른 변이 돌면서 밑면 원의 반지름을 만든다. 가의 밑면 지름은 ${cm(tex`${c}\div3=${2 * r}`)}, 반지름은 ${cm(r)}이다. 이 길이가 가에서 돌린 변의 길이이다.`,
          "가의 밑면 지름을 원주로부터 구한다.",
          "원주가 반지름의 두 배에 원주율을 곱한 값임을 이용한다.",
          "고정한 변을 원뿔의 밑면 지름으로 생각한다.",
        ),
        mark(
          `직각삼각형 넓이의 두 배 ${square(2 * area)}는 직각을 이루는 두 변의 곱이다. 가에서 고정한 변은 ${cm(tex`${2 * area}\div${r}=${h}`)}이고, 이 길이가 가의 높이이다. 나에서는 길이 ${cm(r)}인 변을 고정하므로 높이는 ${cm(r)}이다.`,
          "삼각형 넓이의 두 배가 두 직각변의 곱임을 설명한다.",
          "같은 직각삼각형 두 장으로 직사각형을 만들어 나머지 변을 구한다.",
          "직각삼각형 넓이를 바로 반지름으로 나눈다.",
        ),
        mark(
          `나에서 돌리는 변은 가에서 고정한 ${cm(h)}인 변이다. 따라서 나의 원주는 ${cm(tex`${h}\times2\times3=${n}`)}이다. 어느 변을 고정해도 직각을 마주 보는 변이 꼭짓점에서 밑면 둘레로 이어지는 모선이므로 그 길이는 서로 같다.`,
          "나의 반지름을 가의 높이와 연결한다.",
          "종이 위 같은 변을 색칠해 두 모선이 되는 과정을 보여 준다.",
          "축을 바꾸면 직각을 마주 보는 변의 길이도 바뀐다고 생각한다.",
        ),
      );
    },
    check([area, c]) {
      const [r, h] = only(
        range(1, 2 * area).flatMap((r) =>
          range(1, 2 * area)
            .filter((h) => 6 * r === c && r * h === 2 * area)
            .map((h) => [r, h]),
        ),
      );
      requireCondition(r !== h);
      return proof(
        `가의 높이 ${cm(h)}, 나의 높이 ${cm(r)}, 나의 원주 ${cm(6 * h)}`,
        cm(r),
        `=${h}`,
        [`=${6 * h}`, "모선"],
      );
    },
  }),
  family({
    key: "reversed-cone-marker",
    difficulty: "심화중",
    title: "받침 위 원뿔을 뒤집었을 때의 표시 높이",
    insight:
      "높이 선분 위 표시와 두 끝까지의 거리를 반전하고, 각 원기둥 받침의 수직 높이를 기준에 반영한다.",
    prerequisites: [cylinderHeight],
    prompt:
      "높이가 $@$ cm인 투명한 원뿔에서 꼭짓점과 밑면 중심을 잇는 막대 위에 표시가 있다. 표시는 밑면 중심에서 $@$ cm 떨어져 있다. 가에서는 높이 $@$ cm인 원기둥 받침의 윗면 중심에 원뿔의 밑면 중심이 오게 세웠다. 나에서는 높이 $@$ cm인 다른 원기둥 받침의 윗면 중심에 원뿔 꼭짓점이 닿도록 뒤집어 고정했다. 두 받침은 같은 바닥에 놓였고 막대는 두 경우 모두 바닥에 수직이다. 표시가 바닥에서 더 높은 경우와 높이의 차를 구하시오.",
    editions: [
      [15, 4, 9, 6],
      [16, 11, 7, 9],
      [18, 7, 12, 5],
      [21, 13, 14, 10],
    ],
    explain([h, p, a, b]) {
      const q = h - p,
        x = a + p,
        y = b + q;
      return response(
        `${x > y ? "가" : "나"}의 표시, 차 ${cm(Math.abs(x - y))}`,
        mark(
          `원뿔의 높이는 꼭짓점과 밑면 중심을 잇는 수직 거리이다. 표시에서 밑면 중심까지 ${cm(p)}이므로 표시에서 꼭짓점까지는 ${cm(`${h}-${p}=${q}`)}이다.`,
          "막대 양 끝이 밑면 중심과 꼭짓점임을 구별한다.",
          "높이 선분을 표시 양쪽 길이로 나누어 적는다.",
          "막대를 원뿔의 모선으로 생각한다.",
        ),
        mark(
          `가에서 받침 위에 닿는 쪽은 밑면 중심이다. 원기둥의 위아래 밑면 사이의 수직 거리만큼 바닥에서 올라간 뒤 ${cm(p)}를 더 가므로 표시의 높이는 ${cm(`${a}+${p}=${x}`)}이다.`,
          "받침의 높이 위에 더할 원뿔 속 길이를 정한다.",
          "바닥에서 표시까지 수직 이동을 두 부분으로 읽는다.",
          "받침의 높이를 표시 높이에 더하지 않는다.",
        ),
        mark(
          `나에서는 아래에 꼭짓점이 닿으므로 받침 높이에 ${cm(q)}를 더한다. 표시의 높이는 ${cm(`${b}+${q}=${y}`)}이다. 두 값을 비교하면 ${x > y ? "가" : "나"}가 ${cm(`${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}`)} 더 높다.`,
          "뒤집은 뒤 받침과 표시 사이를 꼭짓점 기준으로 구한다.",
          "막대를 거꾸로 그려 표시가 있는 위치를 바닥 눈금으로 비교한다.",
          "뒤집기 전과 같은 끝에서 표시까지의 길이를 더한다.",
        ),
      );
    },
    check([h, p, a, b]) {
      const x = a + p,
        y = b + h - p;
      requireCondition(p < h && x !== y);
      return proof(
        `${x > y ? "가" : "나"}의 표시, 차 ${cm(Math.abs(x - y))}`,
        `=${h - p}`,
        `=${x}`,
        [`=${y}`, `=${Math.abs(x - y)}`],
      );
    },
  }),
  family({
    key: "cone-kit-cutting",
    difficulty: "심화상",
    title: "한 종류의 막대에서 원뿔 뼈대 모아 만들기",
    insight:
      "높이와 모선의 두 용도를 구별한 뒤 한 막대의 가능한 최대 절단 조합을 열거하여 전체 완성 개수의 상한과 실현을 보인다.",
    prerequisites: [cylinderHeight],
    prompt:
      "원기둥 기준 모형의 두 밑면 사이를 수직으로 재니 $@$ cm였다. 이 원기둥과 높이가 같은 원뿔 뼈대를 만든다. 뼈대 하나에 꼭짓점과 밑면 중심을 잇는 막대 한 개와, 꼭짓점과 밑면 둘레의 서로 다른 두 점을 곧게 잇는 $@$ cm 길이의 막대 두 개를 쓴다. 길이가 $@$ cm인 재료가 $@$개 있다. 자른 조각은 이어 붙일 수 없고, 자를 때 길이 손실은 없다. 완성할 수 있는 원뿔 뼈대의 최대 개수를 자르는 방법과 함께 쓰시오.",
    editions: [
      [5, 7, 15, 4],
      [6, 9, 18, 7],
      [7, 10, 21, 6],
      [8, 11, 24, 8],
    ],
    explain([h, l, stock, n]) {
      requireCutCombinations(h, l, stock);
      const layouts = range(0, n).map((x) =>
        range(0, n - x).map((y) => {
          const z = n - x - y;
          return {
            x,
            y,
            z,
            k: Math.min(Math.floor((2 * x + y) / 2), y + 3 * z),
          };
        }),
      );
      const bestByX = layouts.map((choices) =>
        Math.max(...choices.map(({ k }) => k)),
      );
      const best = Math.max(...bestByX);
      const { x, y, z } = layouts.flat().find(({ k }) => k === best)!;
      return response(
        useful(best),
        mark(
          `두 밑면 사이의 수직 거리 ${cm(h)}가 기준 원기둥의 높이이다. 원뿔의 높이도 같으므로 꼭짓점에서 밑면 중심으로 내린 막대는 ${cm(h)}여야 한다. 꼭짓점과 밑면 둘레의 점을 곧게 잇는 모선은 ${cm(l)}이다. 뼈대 하나마다 높이 막대 한 개와 모선 막대 두 개를 한 묶음으로 쓴다.`,
          "두 길이가 각각 높이와 모선 중 무엇인지 구별한다.",
          "밑면에 닿는 끝을 중심과 둘레로 나누어 막대의 쓰임을 정한다.",
          "두 모선을 높이와 같은 길이로 자른다.",
        ),
        mark(
          `길이 ${cm(stock)}인 재료에서 모선을 두 개 자르면 ${cm(stock - 2 * l)}가 남아 높이 막대는 나오지 않는다. 모선을 한 개 자르면 ${cm(stock - l)}가 남아 높이 막대는 한 개까지 자를 수 있다. 모선을 자르지 않으면 높이 막대 세 개의 길이 ${cm(3 * h)}까지 들어간다. 모선 세 개는 재료보다 길고, 한 재료에서 그보다 적은 조각을 얻는 경우는 위 세 방법에서 조각을 덜 쓰면 된다.`,
          "한 재료의 절단 조합 중 한 가지를 길이로 확인한다.",
          "모선의 수를 정하고 남은 길이를 높이로 나누어 조합을 찾는다.",
          "길이가 모자란 자투리를 이어 하나의 막대로 쓴다.",
        ),
        mark(
          `모선 두 개를 자르는 재료 수를 ${m(0)}개부터 ${m(n)}개까지 늘려 본다. 남은 재료에서 모선을 한 개 자르는 재료도 ${m(0)}개부터 남은 수만큼 바꾸고, 나머지 재료에서는 높이 막대 세 개씩을 얻는다. 각 경우의 완성 수는 높이 막대 수와 모선을 둘씩 묶은 수 중 작은 값이다. 모선 두 개를 자르는 재료 수별 최대값은 차례로 ${numbers(bestByX)}개이다. 전체 최대인 ${m(best)}개는 세 절단 방법에 재료를 앞에서 설명한 순서대로 ${m(x)}개, ${m(y)}개, ${m(z)}개씩 써서 만들 수 있다.`,
          "한 절단 배치에서 완성할 수 있는 뼈대 수를 정확히 구한다.",
          "완성 수 후보를 큰 수부터 정하고 두 종류의 조각을 모두 그만큼 얻을 수 있는지 확인한다.",
          "모선 막대가 두 개씩 필요하다는 점을 놓친다.",
        ),
      );
    },
    check([h, l, s, n]) {
      requireCutCombinations(h, l, s);
      let available = [[0, 0]];
      requireCondition(n <= 8);
      for (let cut = 0; cut < n; cut++) {
        const next = new Map<string, number[]>();
        for (const [a, b] of available)
          for (const x of range(0, Math.floor(s / h)))
            for (const y of range(0, Math.floor((s - x * h) / l))) {
              const set = [x + a, y + b];
              next.set(set.join(","), set);
            }
        available = [...next.values()];
      }
      const best = Math.max(
        ...available.map(([a, b]) => Math.min(a, Math.floor(b / 2))),
      );
      return proof(useful(best), [cm(h), cm(l)], cm(s), [m(best), "작은 값"]);
    },
  }),
  family({
    key: "two-cone-area-records",
    difficulty: "심화상",
    title: "단면 넓이 합에서 두 원뿔의 지름 복원하기",
    insight:
      "두 밑변의 합을 원주 기록에서 찾고, 큰 높이의 삼각형을 공통 높이로 낮췄을 때 사라지는 넓이를 이용한다.",
    prerequisites: [inverseCircumference, triangleArea],
    prompt:
      "가 원뿔의 높이는 $@$ cm이고 나 원뿔의 높이는 $@$ cm이다. 두 밑면의 원주의 합은 계산에서 $@$ cm이다. 각각 꼭짓점과 밑면 중심을 지나는 삼각형 단면의 넓이를 더하니 $@$ 제곱센티미터였다. 가와 나의 밑면 지름을 각각 구하시오." +
      pi,
    editions: [
      [6, 10, 54, 76],
      [8, 14, 72, 138],
      [10, 16, 84, 176],
      [12, 20, 102, 252],
    ],
    explain([s, t, c, area]) {
      const span = c / 3,
        baseline = (span * s) / 2,
        extra = area - baseline,
        b = (extra * 2) / (t - s),
        a = span - b;
      return response(
        `가의 지름 ${cm(a)}, 나의 지름 ${cm(b)}`,
        mark(
          `두 단면은 원뿔의 꼭짓점과 밑면 중심을 지나므로 밑면 지름이 밑변이고 원뿔의 높이가 높이인 삼각형이다. 두 지름에 같은 원주율을 곱하므로 두 지름의 합은 ${cm(tex`${c}\div3=${span}`)}이다.`,
          "단면 삼각형의 밑변을 원뿔 지름과 연결한다.",
          "두 원의 지름을 이어 놓은 길이에 원주율을 한 번 곱한다.",
          "두 원주의 합을 밑변의 합으로 쓴다.",
        ),
        mark(
          `나의 밑변은 그대로 두고 높이만 가와 같은 ${cm(s)}로 낮추어 생각한다. 이제 높이가 같은 두 삼각형의 넓이 합은 밑변의 합에 공통 높이를 곱하고 반으로 나눈 ${square(tex`${span}\times${s}\div2=${baseline}`)}이다. 원래보다 ${square(`${area}-${baseline}=${extra}`)} 줄었다.`,
          "두 높이를 가의 높이로 맞추는 생각을 설명한다.",
          "같은 높이만큼의 넓이와 더 높은 부분의 넓이로 각 넓이 계산을 나눈다.",
          "원래 높이 서로를 더해서 전체 밑변에 곱한다.",
        ),
        mark(
          `나에서 밑변은 같고 높이만 ${cm(t - s)} 줄었으므로 줄어든 넓이는 나의 밑변에 그 높이 차를 곱한 값의 절반이다. 따라서 나의 지름은 ${cm(tex`${extra}\times2\div${t - s}=${b}`)}이고 가의 지름은 ${cm(`${span}-${b}=${a}`)}이다.`,
          "줄어든 넓이와 높이 차를 연결한다.",
          "두 지름의 합을 만드는 짝을 비교하여 주어진 넓이에 맞는 것을 찾는다.",
          "줄어든 넓이를 두 원뿔에 똑같이 배분한다.",
        ),
      );
    },
    check([s, t, c, area]) {
      const span = c / 3;
      const b = (2 * area - s * span) / (t - s),
        a = span - b;
      requireCondition(t > s && a > 0 && b > 0);
      return proof(
        `가의 지름 ${cm(a)}, 나의 지름 ${cm(b)}`,
        `=${span}`,
        `=${area - (span * s) / 2}`,
        [`=${b}`, `=${a}`],
      );
    },
  }),
];
