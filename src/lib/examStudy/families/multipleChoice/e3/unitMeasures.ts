import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const integers = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const numbers = (stem: string) =>
  Array.from(stem.matchAll(/\$(\d+)\$/g), (match) => Number(match[1]));

const distance = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-5-2", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "어디까지 되돌아왔는지 알아보기"
        : "두 이동의 전체 거리 차에서 되돌아간 거리 찾기",
    basis:
      difficulty === "심화중"
        ? "실제로 걸은 전체 거리와 출발점에서 떨어진 거리를 구별한다."
        : "되돌아가는 구간은 같은 곳을 두 번 지나므로 전체 거리의 차를 반으로 나누고 도착 위치를 계산한다.",
    make(rng): NumericTask {
      const km = intBetween(rng, 2, 5);
      const m = 25 * intBetween(rng, 8, 24);
      const back = 25 * intBetween(rng, 2, 7);
      const turn = 1000 * km + m;
      if (difficulty === "심화중")
        return {
          parameters: { km, m, back },
          stem: `운동장 입구에서 한 방향으로 $${km}$ km $${m}$ m를 걸은 다음, 같은 길로 $${back}$ m를 되돌아왔습니다. 지금 있는 곳은 입구에서 방향을 바꾸지 않고 $${km}$ km를 걸어간 곳보다 몇 m 더 멉니까?`,
          answer: m - back,
          distractors: [m, m + back, turn - back, turn + back],
          solution: `$${km}$ km를 지난 뒤 $${m}$ m를 더 갔다가 $${back}$ m를 되돌아왔습니다. 따라서 $${km}$ km 지점보다 $${m}-${back}=${m - back}$ m 더 멉니다.`,
        };
      const finish = turn - back;
      const start = km - 1;
      return {
        parameters: { km, m, back },
        stem: `한 길에서 쉼터는 출발점에서 $${km}$ km $${finish % 1000}$ m 떨어져 있습니다. 가는 출발점에서 바로 쉼터까지 걷고, 나는 쉼터를 지나쳤다가 같은 길로 되돌아와 쉼터에 도착했습니다. 나는 가보다 $${2 * back}$ m 더 걸었습니다. 내가 방향을 바꾼 곳은 출발점에서 $${start}$ km 떨어진 표지보다 몇 m 더 멉니까?`,
        answer: 1000 + m,
        distractors: [m, 1000 + m - back, 1000 + m + back, turn],
        solution: `나만 더 걸은 길은 쉼터에서 방향을 바꾼 곳까지의 왕복입니다. 한쪽 거리는 $${2 * back}\\div2=${back}$ m입니다. 방향을 바꾼 곳은 출발점으로부터 $${km}$ km $${m}$ m 떨어졌으므로 $${start}$ km 표지보다 $${1000 + m}$ m 더 멉니다.`,
      };
    },
    solve(stem) {
      const [km, m, delta, mark] = numbers(stem);
      if (difficulty === "심화중") return 1000 * km + m - delta - 1000 * mark;
      return 1000 * km + m + delta / 2 - 1000 * mark;
    },
  }),
);

const seconds = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-5-4", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "중간에 쉬는 녹음의 길이 맞추기"
        : "두 신호가 동시에 끝날 때까지 걸린 시간",
    basis:
      difficulty === "심화중"
        ? "녹음 전체 길이에서 쉬는 부분을 구별하고 분을 초로 바꾸어 각 녹음의 길이를 구한다."
        : "첫 1분 안에서 두 반복 신호를 각각 순서대로 나열해 동시에 처음 울리는 때를 찾는다.",
    make(rng): NumericTask {
      if (difficulty === "심화중") {
        const clip = intBetween(rng, 18, 34);
        const gap = intBetween(rng, 4, 12);
        const total = 3 * clip + 2 * gap;
        return {
          parameters: { clip, gap },
          stem: `길이가 같은 말소리 세 개를 녹음했습니다. 말소리 두 개 사이에는 각각 $${gap}$초씩 아무 소리도 없는 부분이 있습니다. 녹음 전체가 $${Math.floor(total / 60)}$분 $${total % 60}$초일 때 말소리 하나의 길이는 몇 초입니까?`,
          answer: clip,
          distractors: [clip - gap, clip + gap, total - 2 * gap, total],
          solution: `전체 $${total}$초에서 두 빈 부분의 합 $${2 * gap}$초를 빼면 말소리는 $${3 * clip}$초입니다. 세 말소리의 길이가 같으므로 $${3 * clip}\\div3=${clip}$초입니다.`,
        };
      }
      const a = 2 * intBetween(rng, 2, 4);
      const b = a === 6 ? 9 : intBetween(rng, 5, 7);
      const common = integers(1, 60).find((n) => n % a === 0 && n % b === 0)!;
      const extra = 5 * intBetween(rng, 1, 7);
      const limit = 60 + extra;
      const elapsed = limit - common;
      return {
        parameters: { a, b, common, extra },
        stem: `초록 신호는 $${a}$초마다, 주황 신호는 $${b}$초마다 울립니다. 두 신호가 함께 울릴 때 초시계를 눌렀습니다. 다음에 두 신호가 처음 함께 울린 때부터 초시계가 1분 $${extra}$초를 가리킬 때까지는 몇 초입니까?`,
        answer: elapsed,
        distractors: [elapsed - 1, elapsed + 1, limit - a, limit + common],
        solution: `초록은 $${a}$초씩, 주황은 $${b}$초씩 세어 처음 함께 나오는 초를 찾습니다. $${integers(
          1,
          common / a,
        )
          .map((i) => i * a)
          .join(", ")}$와 $${integers(1, common / b)
          .map((i) => i * b)
          .join(
            ", ",
          )}$에서 처음 같은 수는 $${common}$입니다. 1분 $${extra}$초는 $${limit}$초이므로 $${limit}-${common}=${elapsed}$초가 남았습니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = numbers(stem);
      if (difficulty === "심화중") return (b * 60 + c - 2 * a) / 3;
      const aTimes = new Set(integers(1, Math.floor(60 / a)).map((n) => n * a));
      const bTimes = integers(1, Math.floor(60 / b)).map((n) => n * b);
      return 60 + c - (bTimes.find((n) => aTimes.has(n)) ?? NaN);
    },
  }),
);

const litres = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-5-2", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "병마다 같은 양을 붓고 남은 물의 양 구하기"
        : "상자 묶음으로 배달할 물의 수량 선택하기",
    basis:
      difficulty === "심화중"
        ? "리터와 밀리리터가 섞인 값을 통일해 여러 병의 들이의 합과 비교한다."
        : "총 필요량과 각 묶음의 들이를 비교하고, 양이 같은 경우보다 더 많이 필요한 조건을 적용한다.",
    make(rng): NumericTask {
      const bottles = intBetween(rng, 3, 6);
      const size = 50 * intBetween(rng, 5, 17);
      if (difficulty === "심화중") {
        const left = 25 * intBetween(rng, 3, 17);
        const start = bottles * size + left;
        return {
          parameters: { bottles, size, left },
          stem: `주전자에 물이 $${Math.floor(start / 1000)}$ L $${start % 1000}$ mL 있습니다. 물병 $${bottles}$개에 각각 $${size}$ mL씩 붓고 나면 처음 주전자에 있던 물이 몇 mL 남습니까?`,
          answer: left,
          distractors: [left + size, start - size, start, start + left],
          solution: `처음 물을 mL로 나타내면 $${start}$ mL입니다. 물병에 들어간 양은 $${size}\\times${bottles}=${bottles * size}$ mL이므로 주전자에는 $${start}-${bottles * size}=${left}$ mL가 남습니다.`,
        };
      }
      const reserve = 50 * intBetween(rng, 2, 8);
      const cases = intBetween(rng, 3, 8);
      const carton = bottles * size;
      const need = carton * (cases - 1) - reserve;
      return {
        parameters: { bottles, size, reserve, cases },
        stem: `물 $${size}$ mL가 든 병이 한 상자에 $${bottles}$개씩 있습니다. 행사에 $${Math.floor(need / 1000)}$ L $${need % 1000}$ mL를 쓰고도 물을 $${reserve}$ mL보다 많이 남겨야 합니다. 물을 상자로만 주문할 때 가장 적게 주문할 수 있는 상자는 몇 개입니까?`,
        answer: cases,
        distractors: [cases - 1, cases - 2, cases + 1, cases * bottles],
        solution: `사용할 양은 $${need}$ mL입니다. 따라서 주문량은 $${need}+${reserve}=${need + reserve}$ mL보다 많아야 합니다. 한 상자는 $${carton}$ mL라서 $${cases - 1}$상자는 기준과 같고, 그보다 한 상자 많은 $${cases}$상자가 최소입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = numbers(stem);
      if (difficulty === "심화중")
        return Array.from({ length: c }, () => d).reduce(
          (left, size) => left - size,
          1000 * a + b,
        );
      return integers(1, 12).find((n) => n * a * b - (1000 * c + d) > e) ?? NaN;
    },
  }),
);

const kilograms = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-5-5", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "빈 상자와 물건 하나의 무게를 구별하기"
        : "물건을 맞바꾸어 줄어든 상자 무게 비교하기",
    basis:
      difficulty === "심화중"
        ? "빈 상자의 무게를 제외하고, 같은 물건의 합을 물건 수로 나눈다."
        : "맞바꾸기 전후의 차에는 두 물건의 무게 차만 반영됨을 알고 부족한 쪽의 무게를 복원한다.",
    make(rng): NumericTask {
      const number = intBetween(rng, 3, 7);
      const grams = 50 * intBetween(rng, 5, 19);
      const container = 25 * intBetween(rng, 3, 15);
      const total = number * grams + container;
      if (difficulty === "심화중")
        return {
          parameters: { number, grams, container },
          stem: `같은 무게의 찰흙을 $${number}$개 담은 상자는 $${Math.floor(total / 1000)}$ kg $${total % 1000}$ g입니다. 빈 상자는 $${container}$ g입니다. 찰흙 한 개의 무게는 몇 g입니까?`,
          answer: grams,
          distractors: [grams - 50, grams + 50, total - container, total],
          solution: `상자를 포함한 무게는 $${total}$ g입니다. 상자 무게를 빼면 찰흙만 $${number * grams}$ g이므로, 찰흙 한 개는 $${number * grams}\\div${number}=${grams}$ g입니다.`,
        };
      const difference = 50 * intBetween(rng, 2, 4);
      const reduced = total - 2 * difference;
      return {
        parameters: { number, grams, container, difference },
        stem: `같은 무게의 찰흙이 $${number}$개 든 상자의 무게는 $${Math.floor(total / 1000)}$ kg $${total % 1000}$ g입니다. 찰흙 두 개를 서로 무게가 같은 나무토막 두 개와 맞바꾸니 $${Math.floor(reduced / 1000)}$ kg $${reduced % 1000}$ g이 되었습니다. 빈 상자가 $${container}$ g일 때 나무토막 한 개는 몇 g입니까?`,
        answer: grams - difference,
        distractors: [
          grams,
          grams + difference,
          grams + 2 * difference,
          2 * grams + 2 * difference,
        ],
        solution: `처음 $${total}$ g에서 빈 상자를 빼고 $${number}$로 나누면 찰흙 하나는 $${grams}$ g입니다. 두 개를 바꾸어 $${total - reduced}$ g 줄었으므로, 나무토막 하나는 찰흙보다 $${difference}$ g 작은 $${grams - difference}$ g입니다.`,
      };
    },
    solve(stem) {
      const [count, kg, g, next, nextG, empty] = numbers(stem);
      const total = 1000 * kg + g;
      if (difficulty === "심화중") return (total - next) / count;
      const clay = (total - empty) / count;
      const limbs = 1000 * next + nextG - empty - (count - 2) * clay;
      return limbs / 2;
    },
  }),
);

const balance = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-5-4", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "양쪽의 같은 추를 덜어 비교하기"
        : "남은 추로 양쪽 저울을 맞출 수 있는 경우",
    basis:
      difficulty === "심화중"
        ? "양쪽에 같은 추가 있으므로 각각에서 덜어 내고 나머지 무게의 차를 구한다."
        : "차이를 메우기 위해 두 종류 추의 무게를 동시에 적용하여 작은 추를 몇 개 올릴 수 있는지 센다.",
    make(rng): NumericTask {
      const scale = intBetween(rng, 3, 5);
      const left = intBetween(rng, 2, 4);
      const right = left + intBetween(rng, 1, 3);
      const extra = intBetween(rng, 1, scale - 1);
      const gap = (right - left) * scale + extra;
      if (difficulty === "심화중") {
        const common = scale * intBetween(rng, 3, 5);
        return {
          parameters: { scale, left, right, extra, common },
          stem: `큰 추 하나는 작은 추 $${scale}$개와 무게가 같습니다. 양팔저울의 왼쪽에는 큰 추 $${left}$개와 작은 추 $${common}$개, 오른쪽에는 큰 추 $${right}$개와 작은 추 $${common + extra}$개가 있습니다. 왼쪽에 작은 추만 더 올려 수평을 맞추려면 몇 개가 필요합니까?`,
          answer: gap,
          distractors: [extra, gap - extra, gap + extra, gap + common],
          solution: `양쪽에 함께 있는 작은 추 $${common}$개씩을 빼고 비교합니다. 오른쪽에 큰 추 $${right - left}$개와 작은 추 $${extra}$개가 더 있습니다. 큰 추를 작은 추로 바꾸면 작은 추 $${gap}$개가 더 필요합니다.`,
        };
      }
      const max = scale * intBetween(rng, 4, 7);
      const min = max - intBetween(rng, 4, 7) * scale;
      const gapAtScale = scale - extra;
      const target = max + gapAtScale;
      const allowedSmall = integers(Math.max(1, min), max).filter(
        (n) => (target - n) % scale === 0,
      );
      const answer = allowedSmall.length;
      return {
        parameters: { scale, min: Math.max(1, min), max, target },
        stem: `양팔저울에서 오른쪽이 작은 추 $${target}$개만큼 더 무겁습니다. 큰 추 하나는 작은 추 $${scale}$개만큼 무겁습니다. 왼쪽에 큰 추와 작은 추를 모두 올리되 작은 추는 $${Math.max(1, min)}$개 이상 $${max}$개 이하로 올립니다. 균형을 맞추는 작은 추의 개수는 몇 가지입니까?`,
        answer,
        distractors: [answer - 1, answer + 1, max, max + 1],
        solution: `작은 추 $${target}$개의 무게를 맞춰야 합니다. 큰 추는 하나마다 작은 추 $${scale}$개와 무게가 같아서, 큰 추를 하나씩 올려 보며 남는 작은 추 수를 확인합니다. 조건에 맞는 작은 추의 개수는 $${allowedSmall.join(", ")}$이므로 모두 $${answer}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = numbers(stem);
      if (difficulty === "심화중") return d * a + e - (b * a + c);
      return integers(1, Math.floor(a / b)).filter(
        (large) => c <= a - b * large && a - b * large <= d,
      ).length;
    },
  }),
);

export const E3_UNIT_MEASURES = [
  ...distance,
  ...seconds,
  ...litres,
  ...kilograms,
  ...balance,
];
