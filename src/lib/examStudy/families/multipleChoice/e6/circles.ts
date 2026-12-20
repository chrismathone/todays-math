import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const rows = [
  ["2-5-1", "심화중", "pi"],
  ["2-5-1", "심화상", "pi"],
  ["2-5-2", "심화중", "length"],
  ["2-5-3", "심화중", "estimate"],
  ["2-5-3", "심화상", "estimate"],
  ["2-5-4", "심화상", "area"],
] as const;
const circles = rows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    ...(kind === "estimate" && difficulty === "심화상" && { version: "2" }),
    title:
      kind === "pi"
        ? "원둘레와 지름 비의 변화에서 지름 관계 확인"
        : kind === "length"
          ? "원주를 잰 두 바퀴의 이동 거리에서 지름 복원"
          : kind === "estimate"
            ? "정사각형과 원의 포함 관계에서 넓이의 경계 구하기"
            : "원의 넓이에서 반지름의 변화가 만드는 고리 넓이",
    basis:
      "원주율과 원둘레를 구별하고, 지름이나 반지름을 길이 또는 넓이 계산에 맞게 변환한다.",
    make(rng): NumericTask {
      const r = intBetween(rng, 5, 17),
        g = intBetween(rng, 2, 6);
      const high = difficulty === "심화상";
      if (kind === "pi") {
        const d = 2 * r,
          D = 2 * (r + g);
        const first = d * 3,
          big = D * 3;
        const extra = intBetween(rng, 3, 7);
        const answer = high ? D - d : big - first;
        return {
          parameters: { d, D, extra },
          stem: high
            ? `지름이 $${d}$ cm인 원의 원주를 약 $${first}$ cm로 보았습니다. 같은 원주율을 써서 다른 원의 원주를 약 $${big}$ cm로 계산했습니다. 다른 원의 지름은 처음 원의 지름보다 몇 cm 더 깁니까?`
            : `작은 원의 지름은 $${d}$ cm, 원주는 약 $${first}$ cm입니다. 원주와 지름 사이의 비율이 같은 큰 원의 지름은 $${D}$ cm입니다. 큰 원의 원주가 작은 원보다 약 몇 cm 더 깁니까?`,
          answer,
          distractors: high
            ? [answer - 1, answer + 1, answer * 3, answer + 2 * D]
            : [answer - 1, answer + 1, D - d, big],
          solution: `원주를 지름으로 나눈 값은 원 크기와 관계없이 같습니다. 주어진 원에서 원주율을 약 $3$으로 보았습니다. ${high ? `다른 원의 지름은 $${big}\\div3=${D}$ cm이므로 차는 $${answer}$ cm입니다.` : `큰 원의 원주는 약 $${D}\\times3=${big}$ cm이고 작은 원주와의 차는 약 $${answer}$ cm입니다.`}`,
        };
      }
      if (kind === "length") {
        const d = 2 * r,
          count = intBetween(rng, 3, 7);
        const extra = intBetween(rng, 2, 6);
        return {
          parameters: { d, count, extra },
          stem: `자전거 바퀴가 미끄러지지 않고 완전히 $${count}$바퀴 굴러 $${d * count * 3}$ cm를 움직였습니다. 원주율을 $3$으로 계산합니다. 이 바퀴보다 지름이 $${extra}$ cm 더 큰 바퀴를 만들면 새 바퀴의 지름은 몇 cm입니까?`,
          answer: d + extra,
          distractors: [d, d + extra + 1, 2 * d + extra, 3 * (d + extra)],
          solution: `한 바퀴의 이동 거리는 원주이므로 처음 원주는 $${d * count * 3}\\div${count}=${d * 3}$ cm입니다. 이를 원주율 $3$으로 나누어 지름 $${d}$ cm를 얻습니다. 여기에 $${extra}$ cm를 더하면 새 지름은 $${d + extra}$ cm입니다.`,
        };
      }
      if (kind === "estimate") {
        const count = intBetween(rng, 3, 7);
        const small = (2 * r) ** 2 / 2,
          large = (2 * r) ** 2;
        if (high) {
          const radius = 2 * r + g;
          const largerLower = 2 * radius * radius;
          const largerUpper = 4 * radius * radius;
          const max = largerUpper - 2 * small;
          const min = largerLower - 2 * large;
          const answer = max - min;
          return {
            parameters: { r, radius },
            stem: `반지름이 $${r}$ cm인 작은 원 두 개와 반지름이 $${radius}$ cm인 큰 원 한 개가 있습니다. 각 원의 넓이에 대해, 그 원에 꼭 맞는 바깥 정사각형의 넓이를 위쪽 어림값으로 씁니다. 그 정사각형의 네 변의 가운데를 이어 만든 안쪽 정사각형의 넓이를 아래쪽 어림값으로 씁니다. 큰 원의 넓이에서 작은 원 두 개의 넓이의 합을 뺀 값을 어림합니다. 이 뺄셈의 위쪽 어림값과 아래쪽 어림값은 몇 cm²만큼 차이가 납니까?`,
            answer,
            distractors: [
              answer - 1,
              answer + 1,
              max,
              largerUpper - largerLower,
            ],
            solution: `바깥 정사각형의 한 변은 원의 지름입니다. 바깥 정사각형의 네 모서리에서 잘라 낸 직각삼각형 넷의 넓이를 합하면 바깥 정사각형의 절반이므로, 안쪽 정사각형의 넓이도 그 절반입니다. 작은 원 하나의 아래쪽·위쪽 어림값은 $${small}$ cm²와 $${large}$ cm²이고, 큰 원은 $${largerLower}$ cm²와 $${largerUpper}$ cm²입니다. 뺄셈의 결과가 가장 커지는 쪽은 큰 원을 위쪽 값으로, 빼는 작은 원을 아래쪽 값으로 적용한 $${largerUpper}-2\\times${small}=${max}$ cm²입니다. 반대로 작은 값이 되는 쪽은 $${largerLower}-2\\times${large}=${min}$ cm²입니다. 두 어림값의 차는 $${max}-${min}=${answer}$ cm²입니다.`,
          };
        }
        const min = small;
        const max = large;
        return {
          parameters: { r, count },
          stem: `반지름이 $${r}$ cm인 원에 꼭 맞는 바깥 정사각형과, 네 꼭짓점이 원 위에 놓인 안쪽 정사각형을 그립니다. 안쪽 정사각형의 꼭짓점은 바깥 정사각형 각 변의 가운데에 있습니다. 원 하나의 넓이의 위쪽 어림값과 아래쪽 어림값의 차는 몇 cm²입니까? 어림값으로 두 정사각형의 넓이를 씁니다.`,
          answer: max - min,
          distractors: [max, max + min, max - min - 1, max - min + 1],
          solution: `바깥 정사각형의 한 변은 지름인 $${2 * r}$ cm이고 넓이는 $${large}$ cm²입니다. 안쪽 정사각형의 양쪽에 있는 네 직각삼각형을 합하면 바깥 정사각형의 절반이므로, 안쪽 넓이는 $${small}$ cm²입니다. 원 하나의 어림값 차는 $${max - min}$ cm²입니다.`,
        };
      }
      const big = r + g,
        amount = 3 * (big * big - r * r);
      return {
        parameters: { r, big },
        stem: `중심이 같은 두 원의 반지름은 각각 $${r}$ cm와 $${big}$ cm입니다. 원주율을 $3$으로 계산하면 두 원 사이 고리의 넓이는 몇 cm²입니까?`,
        answer: amount,
        distractors: [
          3 * big * big,
          3 * g * g,
          3 * (big * big + r * r),
          amount - 3 * g,
        ],
        solution: `원의 넓이는 반지름을 두 번 곱한 뒤 원주율을 곱합니다. 큰 원의 넓이는 $${3 * big * big}$ cm², 작은 원은 $${3 * r * r}$ cm²입니다. 고리의 넓이는 두 넓이의 차인 $${amount}$ cm²입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = nums(stem);
      if (kind === "pi")
        return difficulty === "심화상" ? (c * a) / b - a : ((c - a) * b) / a;
      if (kind === "length") return b / (a * c) + d;
      if (kind === "estimate")
        return difficulty === "심화상" ? 2 * b * b + 4 * a * a : 2 * a * a;
      return c * (b + a) * (b - a);
    },
  }),
);
export const E6_CIRCLE_MCQ = circles;
