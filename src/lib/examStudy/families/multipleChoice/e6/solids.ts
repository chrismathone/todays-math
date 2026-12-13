import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const prismRows = [
  ["1-2-1", "심화하", "faces"],
  ["1-2-1", "심화상", "faces"],
  ["1-2-2", "심화상", "names"],
  ["1-2-3", "심화상", "net"],
  ["1-2-4", "심화중", "pyramid"],
  ["1-2-5", "심화상", "apex"],
] as const;
const prisms = prismRows.map(([code, difficulty, type]) =>
  elementaryChoice("초6", code, {
    difficulty,
    title:
      type === "net"
        ? "각기둥 전개도에서 이어 붙인 모서리와 겉둘레"
        : type === "names"
          ? "구성 요소를 바탕으로 각기둥의 이름에 들어갈 꼭짓점 수 확인"
          : type === "pyramid" || type === "apex"
            ? "각뿔의 꼭짓점과 밑면의 모서리를 구분해서 세기"
            : "각기둥을 연결할 때 밑면과 옆면의 수 구하기",
    basis:
      "밑면의 변 수, 옆면과 밑면의 대응, 연결할 때 숨는 면의 관계를 이용한다.",
    make(rng): NumericTask {
      const n = intBetween(rng, 4, 10),
        k = intBetween(rng, 3, 6),
        a = intBetween(rng, 4, 12);
      const high = difficulty === "심화상";
      if (type === "faces") {
        const answer = high ? n * k + 2 : n + 2;
        return {
          parameters: { n, k, a },
          stem: `각기둥의 밑면 한 개에는 변이 $${n}$개 있습니다. ${high ? `똑같은 각기둥 $${k}$개를 밑면 전부가 서로 맞닿게 한 줄로 쌓습니다. 이어진 곳의 면은 보이지 않고 옆면들은 붙인 뒤에도 따로 셉니다. 바깥에 노출된 면은` : `한 밑면과 다른 밑면 사이 높이는 $${a}$ cm입니다. 이 각기둥의 모든 면은`} 몇 개입니까?`,
          answer,
          distractors: high
            ? [k * (n + 2), k * n, answer + 1, answer + 2 * k + 1]
            : [n, n + 1, n + 3, 2 * n],
          solution: `밑면은 위아래로 두 개이고, 밑면의 변 하나마다 옆면이 하나 있으므로 옆면은 $${n}$개입니다. ${high ? `잇는 곳의 밑면은 바깥에 보이지 않아 양끝의 두 밑면만 남습니다. 옆면은 모두 $${n * k}$개이므로 합하면 $${answer}$개입니다.` : `모두 세면 면이 $${answer}$개입니다.`}`,
        };
      }
      if (type === "names") {
        return {
          parameters: { n, a },
          stem: `각기둥에서 모든 모서리가 $${n * 3}$개이고, 두 밑면을 잇는 모서리의 길이는 $${a}$ cm입니다. 전개도를 그릴 때 이 각기둥의 이름을 정하는 데 쓰이는 밑면 모양의 꼭짓점은 몇 개입니까?`,
          answer: n,
          distractors: [n - 1, n + 1, 2 * n, 3 * n],
          solution: `두 밑면 각각의 모서리 수와 두 밑면을 잇는 모서리 수가 같습니다. 전체 모서리 수를 세 묶음으로 나누면 밑면 하나에는 $${n * 3}\\div3=${n}$개의 모서리가 있습니다. 밑면의 꼭짓점 수는 변의 수와 같아 $${n}$개입니다.`,
        };
      }
      if (type === "net") {
        const answer = 2 * (n * a + k) + 2 * (n - 2) * a;
        return {
          parameters: { n, a, k },
          stem: `한 변이 $${a}$ cm인 정다각형을 밑면으로 하고, 밑면의 변이 $${n}$개인 각기둥이 있습니다. 높이는 $${k}$ cm입니다. 전개도에서 옆면을 가로 한 줄로 붙이고, 그중 첫 옆면의 위와 아래에 밑면을 하나씩 붙입니다. 이 전개도의 바깥 둘레는 몇 cm입니까?`,
          answer,
          distractors: [
            answer - 2 * a,
            answer + 2 * a,
            answer + 4 * a,
            answer + 4 * a + 2 * (n - 1) * k,
          ],
          solution: `옆면을 이은 줄의 가로 길이는 $${n * a}$ cm, 세로 길이는 $${k}$ cm입니다. 밑면 하나를 붙이면 원래 줄에서 한 변이 빠지고 밑면의 나머지 $${n - 1}$변이 붙으므로 둘레는 $${(n - 2) * a}$ cm 늘어납니다. 두 밑면을 모두 붙인 전개도의 둘레는 $${answer}$ cm입니다.`,
        };
      }
      if (type === "pyramid") {
        return {
          parameters: { n, a },
          stem: `밑면의 변이 $${n}$개인 각뿔을 나무 막대로 만들었습니다. 옆면은 모두 삼각형이고 밑면의 모서리는 각각 $${a}$ cm입니다. 각뿔 꼭짓점에서 밑면으로 뻗어 있는 막대의 개수와 옆면의 개수를 더하면 얼마입니까?`,
          answer: 2 * n,
          distractors: [n, n + 1, 2 * n + 1, 3 * n],
          solution: `밑면의 각 꼭짓점에서 각뿔 꼭짓점으로 막대 하나가 뻗습니다. 따라서 그런 막대는 $${n}$개입니다. 밑면의 변마다 삼각형 옆면이 하나씩 생기므로 옆면도 $${n}$개입니다. 합은 $${2 * n}$입니다.`,
        };
      }
      return {
        parameters: { n, a },
        stem: `한 각뿔에 모서리가 $${2 * n}$개 있습니다. 그와 밑면 모양이 같지만 각뿔 꼭짓점까지의 높이가 $${a}$ cm 더 큰 다른 각뿔을 만들었습니다. 두 각뿔의 꼭짓점 수와 면 수를 모두 더하면 얼마입니까?`,
        answer: 4 * n + 4,
        distractors: [4 * n, 4 * n + 2, 4 * n + 6, 6 * n + 4],
        solution: `각뿔의 밑면 모서리 수와 꼭짓점으로 뻗는 모서리 수는 같으므로 밑면에는 변이 $${n}$개입니다. 각뿔 하나에는 밑면 꼭짓점과 꼭대기를 합한 꼭짓점 $${n + 1}$개, 밑면과 옆면을 합한 면 $${n + 1}$개가 있습니다. 높이가 바뀌어도 개수는 같으므로 두 각뿔에서 모두 $${4 * n + 4}$개입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = nums(stem);
      if (type === "faces")
        return difficulty === "심화상" ? b * (a + 2) - (b - 1) * 2 : a + 2;
      if (type === "names") return a / 3;
      if (type === "net")
        return b * (2 * a + 2 * c) + 2 * a * b - (b - 1) * 2 * c - 4 * a;
      if (type === "pyramid") return a + a;
      return (a + 2) * 2;
    },
  }),
);

const cubic = elementaryChoice("초6", "1-6-3", {
  difficulty: "심화상",
  title: "세 모서리의 단위를 맞추고 빈 공간을 세제곱미터로 비교",
  basis:
    "길이 단위를 먼저 통일하고, 부피 단위는 세 방향에 각각 변환이 적용됨을 이용한다.",
  make(rng): NumericTask {
    const a = intBetween(rng, 3, 8),
      b = intBetween(rng, 4, 7),
      c = intBetween(rng, 2, 5);
    const width = 2 * a,
      room = a * 2 * b * c;
    const box = a * b * c;
    return {
      parameters: { a, b, c },
      stem: `가로 $${width * 100}$ cm, 세로 $${b}$ m, 높이 $${c}$ m인 직육면체 창고가 있습니다. 그 안에 가로가 $${a}$ m이고 세로와 높이는 창고와 같은 직육면체 물건을 하나 넣었습니다. 물건을 뺀 나머지 공간은 몇 m³입니까?`,
      answer: room - box,
      distractors: [room, room + box, room - box - c, (room - box) * 1000],
      solution: `창고 가로 $${width * 100}$ cm는 $${width}$ m입니다. 창고 부피는 $${room}$ m³이고 물건은 $${box}$ m³입니다. 전체에서 물건이 차지한 부피를 빼면 $${room - box}$ m³입니다.`,
    };
  },
  solve(stem) {
    const [width, height, depth, taken] = nums(stem);
    return (width / 100 - taken) * height * depth;
  },
});

const roundRows = [
  ["2-6-1", "심화상", "cylinder"],
  ["2-6-2", "심화상", "cylinderNet"],
  ["2-6-3", "심화중", "cone"],
  ["2-6-4", "심화중", "sphere"],
  ["2-6-4", "심화상", "sphere"],
] as const;
const round = roundRows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    title:
      kind === "cylinder"
        ? "원기둥에서 두 밑면이 놓이는 위치의 차 확인"
        : kind === "cylinderNet"
          ? "원기둥 전개도의 옆면 길이 복원"
          : kind === "cone"
            ? "두 원뿔을 놓았을 때 높이와 모선 구별"
            : "구에 닿는 벽을 이용해 지름이나 공간 길이 확인",
    basis:
      "입체의 밑면, 높이, 지름이 나타나는 공간상의 위치를 대응시켜 길이를 측정한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 9),
        b = intBetween(rng, 6, 12),
        c = intBetween(rng, 2, 5);
      if (kind === "cylinder")
        return {
          parameters: { a, b, c },
          stem: `원기둥의 두 원 모양 밑면은 지름이 $${2 * a}$ cm입니다. 바닥에 세웠을 때 두 밑면 사이의 거리는 $${b}$ cm입니다. 높이가 같은 원기둥 $${c}$개를 밑면끼리 맞닿게 세로로 쌓습니다. 맨 아래 밑면 중심에서 맨 위 밑면 중심까지의 거리는 몇 cm입니까?`,
          answer: b * c,
          distractors: [b - 1, b * (c - 1), b * (c + 1), b * (c + 2) + 2 * a],
          solution: `원기둥 높이는 두 밑면 사이의 거리와 같습니다. 밑면끼리 맞대 쌓으면 높이가 $${b}$ cm씩 더해집니다. 두 끝 밑면의 중심은 같은 수직선 위에 있으므로 거리는 $${b * c}$ cm입니다.`,
        };
      if (kind === "cylinderNet") {
        const wrap = 6 * a;
        const answer = 2 * (wrap + b) - 2 * c;
        return {
          parameters: { a, b, c },
          stem: `원기둥의 밑면 반지름은 $${a}$ cm, 높이는 $${b}$ cm입니다. 원주율을 $3$으로 계산하여 전개도의 직사각형 옆면을 자릅니다. 직사각형 둘레에 테이프를 붙이다가 같은 두 세로변에서 각각 $${c}$ cm씩 남겨 둡니다. 지금 붙인 테이프 길이는 몇 cm입니까?`,
          answer,
          distractors: [
            2 * (wrap + b),
            2 * (wrap + b) - c,
            2 * (wrap + b) - 3 * c,
            2 * (wrap + b - 2 * c),
          ],
          solution: `옆면 직사각형의 가로는 밑면 원주인 $${2 * a}\\times3=${wrap}$ cm이고 세로는 높이 $${b}$ cm입니다. 둘레 $${2 * (wrap + b)}$ cm에서 붙이지 않은 두 부분의 길이 $${2 * c}$ cm를 빼면 $${answer}$ cm입니다.`,
        };
      }
      if (kind === "cone")
        return {
          parameters: { a, b, c },
          stem: `높이가 $${a}$ cm인 원뿔과 높이가 $${b}$ cm인 다른 원뿔을 바닥에 나란히 세웁니다. 두 꼭짓점과 각 밑면 중심 사이의 세로 거리를 각각 잽니다. 그 후 첫 원뿔을 받침대 위에 올려 꼭짓점의 높이가 $${c}$ cm 더 커지게 했습니다. 두 꼭짓점의 바닥으로부터 높이를 더하면 몇 cm입니까?`,
          answer: a + b + c,
          distractors: [a + b, a + b + 2 * c, a + b + c + 1, a + b + c + 6],
          solution: `원뿔의 높이는 꼭짓점에서 밑면 중심까지의 수직 거리입니다. 받침을 포함한 처음 꼭짓점은 바닥에서 $${a + c}$ cm이고, 다른 꼭짓점은 $${b}$ cm입니다. 합은 $${a + b + c}$ cm입니다.`,
        };
      const high = difficulty === "심화상";
      const answer = 2 * a * c + (high ? b * (c - 1) : 0);
      return {
        parameters: { a, b, c },
        stem: `반지름이 $${a}$ cm로 같은 구 $${c}$개를 직선으로 늘어놓습니다. ${high ? `이웃한 두 구 사이마다 가장 가까운 표면끼리 $${b}$ cm 떨어지게 합니다. ` : "이웃한 두 구는 표면에서 맞닿습니다. "}양쪽 끝 구에 동시에 닿는 두 벽을 줄과 수직이 되게 두었습니다. 두 벽 사이의 거리는 몇 cm입니까?`,
        answer,
        distractors: high
          ? [answer - b, answer + b, answer - a - b, answer + a + b]
          : [2 * a * c + 2, 2 * a * (c + 1), 2 * a * (c - 1), 2 * a * c + 1],
        solution: `직선 방향으로 각 구가 차지하는 길이는 지름인 $${2 * a}$ cm입니다. $${c}$개이므로 구들만의 폭은 $${2 * a * c}$ cm입니다. ${high ? `사이의 빈 곳이 $${c - 1}$개이므로 $${b * (c - 1)}$ cm를 더해 $${answer}$ cm입니다.` : `구 사이에 빈틈이 없으므로 벽 사이는 $${answer}$ cm입니다.`}`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = nums(stem);
      if (kind === "cylinder") return b * c;
      if (kind === "cylinderNet") return 2 * (2 * a * c + b - d);
      if (kind === "cone") return a + b + c;
      let length = 2 * a;
      for (let i = 1; i < b; i++) length += 2 * a + (c ?? 0);
      return length;
    },
  }),
);

export const E6_SOLID_MCQ = [...prisms, cubic, ...round];
