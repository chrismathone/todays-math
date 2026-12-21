import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const areaRows = [
  ["1-6-2", "심화중"],
  ["1-6-3", "심화중"],
  ["1-6-3", "심화상"],
] as const;
const area = areaRows.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title: "정사각형과 직사각형의 넓이로 실제 덮는 조각의 수 구하기",
    basis:
      "한 변의 길이와 넓이의 단위를 일치시키고 일부를 바꾸기 전후의 넓이를 계산한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 9),
        t = intBetween(rng, 2, 6),
        p = intBetween(rng, 3, 7);
      if (code === "1-6-2") {
        const removed = a * t;
        const answer = a * (a + p) - removed;
        return {
          parameters: { a, t, p },
          stem: `가로 $${a + p}$ cm, 세로 $${a}$ cm인 직사각형 종이를 가로와 세로가 각각 $1$ cm인 정사각형 조각으로 모두 자릅니다. 그런 뒤 조각으로 가로 $${t}$ cm, 세로 $${a}$ cm인 직사각형을 빈틈없이 만들었습니다. 남은 정사각형 조각은 몇 개입니까?`,
          answer,
          distractors: [a * (a + p), a * (a + p) - t, answer + a, answer - a],
          solution: `한 조각의 넓이는 $1$ cm²입니다. 처음 종이의 넓이는 $${a * (a + p)}$ cm²이고 새 종이의 넓이는 $${removed}$ cm²입니다. 둘을 빼면 $${answer}$ cm²이므로 남은 조각은 $${answer}$개입니다.`,
        };
      }
      const w = (a + t) * 100,
        h = a * 100;
      const wide = difficulty === "심화상";
      const areaCm = w * h;
      if (wide) {
        const strip = 100 * intBetween(rng, 1, 3);
        const other = 100 * intBetween(rng, 1, 3);
        const covered = strip * h + other * w - strip * other;
        const answer = (areaCm - covered) / 10000;
        return {
          parameters: { w, h, strip, other },
          stem: `가로 $${w}$ cm, 세로 $${h}$ cm인 직사각형 바닥에 매트 두 장을 놓았습니다. 첫 매트는 가로가 $${strip}$ cm이고 바닥의 세로 전체를 덮습니다. 둘째 매트는 세로가 $${other}$ cm이고 바닥의 가로 전체를 덮습니다. 두 매트는 바닥의 변과 나란하며 바닥 밖으로 나가지 않습니다. 두 매트 중 어느 것도 덮지 않은 부분의 넓이는 몇 m²입니까?`,
          answer,
          distractors: [
            areaCm / 10000,
            (areaCm - covered - strip * other) / 10000,
            (areaCm - strip * h) / 10000,
            answer * 100,
          ],
          solution: `두 매트가 만나는 부분은 가로 $${strip}$ cm, 세로 $${other}$ cm입니다. 각각의 매트 넓이를 더하고 두 번 더한 겹친 부분을 한 번 빼면, 덮은 넓이는 $${covered}$ cm²입니다. 남은 넓이는 $${areaCm - covered}$ cm²입니다. $1$ m²는 $10000$ cm²이므로 $${answer}$ m²입니다.`,
        };
      }
      const answer = a * (a + t) - p;
      return {
        parameters: { w, h, p },
        stem: `가로 $${w}$ cm, 세로 $${a}$ m의 직사각형 바닥이 있습니다. 바닥을 덮을 장판이 $${answer}$ m² 있습니다. 틈이나 겹침 없이 바닥 전체를 덮으려면 장판 몇 cm²가 더 필요합니까?`,
        answer: p * 10000,
        distractors: [p, p * 100, (p + 1) * 10000, areaCm],
        solution: `가로는 $${a + t}$ m이므로 바닥 넓이는 $${a}\\times${a + t}=${a * (a + t)}$ m²입니다. 가진 장판을 빼면 $${p}$ m²가 모자랍니다. $1$ m²는 $10000$ cm²이므로 $${p * 10000}$ cm²가 더 필요합니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = nums(stem);
      if (code === "1-6-2") return a * b - d * e;
      if (difficulty === "심화상") return ((a - c) / 100) * ((b - d) / 100);
      return a * (100 * b) - 10000 * c;
    },
  }),
);

const rangeRows = [
  ["2-1-1", "심화상"],
  ["2-1-2", "심화중"],
  ["2-1-2", "심화상"],
  ["2-1-3", "심화중"],
  ["2-1-3", "심화상"],
  ["2-1-5", "심화중"],
  ["2-1-5", "심화상"],
] as const;
const ranges = rangeRows.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title:
      code === "2-1-5"
        ? "버림 값과 원래 자연수의 범위를 함께 확인"
        : "두 조건을 교차한 범위에서 자연수의 끝값 판정",
    basis:
      "경계를 포함하는지 표현에 맞춰 확인하고 두 범위를 모두 충족하는 값만 센다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 13, 28),
        n = intBetween(rng, 5, 9),
        d = intBetween(rng, 2, 5);
      const high = difficulty === "심화상";
      if (code === "2-1-5") {
        const base = a * 100;
        const low = base + n * 10 + d;
        if (high) {
          const add = 10 * d + n;
          const begin = base + 100 - add;
          const minimum = begin + intBetween(rng, 1, 8);
          const end = begin + 19;
          const answer = end - minimum + 1;
          return {
            parameters: { base, add, minimum },
            stem: `자연수를 버림하여 백의 자리까지 나타내면 $${base}$입니다. 원래 수는 $${minimum}$ 이상입니다. 원래 수에 $${add}$만큼 더한 뒤 십의 자리까지 버림하면 $${base + 110}$ 이하이고, 백의 자리까지 버림하면 $${base + 100}$입니다. 원래 수로 가능한 것은 모두 몇 개입니까?`,
            answer,
            distractors: [answer - 1, answer + 1, 100, add],
            solution: `버림한 뒤의 값이 $${base + 110}$ 이하라면 더한 값은 $${base + 119}$ 이하입니다. 백의 자리까지 버림한 값도 고려하면 더한 값은 $${base + 100}$ 이상입니다. $${add}$만큼씩 빼면 원래 수는 $${begin}$부터 $${end}$까지이고 그중 $${minimum}$ 이상만 남깁니다. 따라서 $${minimum}$부터 $${end}$까지 모두 $${answer}$개입니다.`,
          };
        }
        const upper = low - d + 10;
        const last = upper - 1;
        const answer = last - low + 1;
        return {
          parameters: { base, low, upper },
          stem: `자연수 하나를 십의 자리까지 버림한 값은 $${low - d}$입니다. 원래 수가 $${low}$ 이상이라면 가능한 원래 수는 몇 개입니까?`,
          answer,
          distractors: [answer - 1, answer + 1, answer + d + 1, answer + 10],
          solution: `버림은 아래 자리를 없애므로 원래 수의 최댓값은 $${last}$입니다. 조건에서 가장 작은 원래 수는 $${low}$입니다. 따라서 $${low}$부터 $${last}$까지 양끝을 모두 포함해 $${answer}$개입니다.`,
        };
      }
      if (code === "2-1-1") {
        const last = a + n + 4;
        const answer = n + 1;
        return {
          parameters: { a, n, d },
          stem: `가게에서 한 손님이 물건을 $${a}$개 이상 $${last}$개 이하로 주문할 수 있습니다. 묶음에 넣어 보니 처음에는 주문한 수보다 $${d}$개가 더 들어갔습니다. 묶음에 들어간 수가 $${a + n + d}$개 이하가 되도록 하는 주문 수는 몇 가지입니까?`,
          answer,
          distractors: [n, n + 2, last - a + 1, n + d + 6],
          solution: `묶음에는 주문한 수보다 $${d}$개 더 들어가므로, 묶음의 제한에서 $${d}$를 빼면 주문 수는 $${a + n}$개 이하여야 합니다. 처음 정한 범위와 함께 적용하면 $${a}$개 이상 $${a + n}$개 이하입니다. 따라서 $${answer}$가지입니다.`,
        };
      }
      const c = a + d,
        b = c + n,
        end = b + 6;
      const isOpen = code === "2-1-2";
      if (high && isOpen) {
        const right = b + n;
        const top = right + n + d;
        const answer = top - 1 - a - (right - b + 1);
        return {
          parameters: { a, b, right, top },
          stem: `키가 $${a}$ cm 초과 $${top}$ cm 미만인 사람만 탈 수 있는 놀이 기구가 두 대 있습니다. 단, 왼쪽 기구는 키가 $${b}$ cm 미만이어야 하고, 오른쪽 기구는 $${right}$ cm 초과여야 합니다. 키를 자연수로 나타낼 때, 둘 중 적어도 한 대에 탈 수 있는 키는 모두 몇 가지입니까?`,
          answer,
          distractors: [answer - 1, answer + 1, answer + 2, top - a - 1],
          solution: `왼쪽은 $${a + 1}$ cm부터 $${b - 1}$ cm까지이고, 오른쪽은 $${right + 1}$ cm부터 $${top - 1}$ cm까지입니다. 두 범위는 겹치지 않습니다. 각각 $${b - a - 1}$가지와 $${top - right - 1}$가지여서 합은 $${answer}$가지입니다.`,
        };
      }
      if (high) {
        const size = d + 1;
        const min = a + d;
        const max = min + n + d;
        const cap = a + n;
        const answer =
          Math.floor((max + cap) / size) - Math.ceil(min / size) + 1;
        return {
          parameters: { size, min, max, cap },
          stem: `과일 바구니에 $${size}$개씩 담아 여러 바구니를 만들었습니다. 진열대에 내놓는 과일은 $${min}$개 이상 $${max}$개 이하여야 합니다. 만든 바구니에서 진열에 쓰지 않는 과일은 $${cap}$개 이하여야 합니다. 진열할 수 있는 바구니 수의 제한은 없으며, 한 바구니에서 필요한 만큼 꺼내 진열해도 됩니다. 처음 바구니에 담은 전체 과일 수는 몇 가지 가능합니까?`,
          answer,
          distractors: [
            answer - 1,
            answer + 1,
            answer + 2,
            max + cap - min + 1,
          ],
          solution: `전체 과일이 $${min}$개보다 적으면 진열 조건을 맞출 수 없습니다. $${max}$개까지 진열하고 남길 수 있는 수를 더하면 $${max + cap}$개가 한계입니다. 이 범위 안의 과일은 필요한 만큼 진열하고 나머지를 둘 수 있습니다. 전체 수는 $${size}$의 배수여야 하므로 가능한 바구니 수가 $${Math.ceil(min / size)}$부터 $${Math.floor((max + cap) / size)}$까지, 모두 $${answer}$가지입니다.`,
        };
      }
      const answer = isOpen ? n - 1 : n + 1;
      return {
        parameters: { a, b, c, end },
        stem: isOpen
          ? `점수를 자연수로 나타냅니다. 갑 심사에서 $${a}$점 초과 $${b}$점 미만인 점수만, 을 심사에서 $${c}$점 초과 $${end}$점 미만인 점수만 통과합니다. 두 심사를 모두 통과하는 점수는 몇 가지입니까?`
          : `체험 재료를 $${a}$개 이상 $${b}$개 이하로 주문해야 합니다. 운반 상자 하나에는 재료를 $${c}$개 이상 $${end}$개 이하로 넣을 수 있습니다. 주문한 재료를 모두 한 상자에 넣어서 가져오려면 주문 개수는 몇 가지로 정할 수 있습니까?`,
        answer,
        distractors: [answer - 1, answer + 1, answer + 2, answer + d + 2],
        solution: `두 범위에서 큰 쪽의 아래 경계와 작은 쪽의 위 경계를 취하면 $${c}$ ${isOpen ? "초과" : "이상"} $${b}$ ${isOpen ? "미만" : "이하"}입니다. 따라서 ${isOpen ? `양 끝을 세지 않아서 가능한 점수는 $${answer}$가지` : `양 끝을 모두 세어서 주문 개수는 $${answer}$가지`}입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = nums(stem);
      let count = 0;
      if (code === "2-1-5") {
        if (difficulty === "심화상") {
          for (let n = b; n < a + 100; n++)
            if (
              Math.floor((n + c) / 10) * 10 <= d &&
              Math.floor((n + c) / 100) * 100 === e
            )
              count++;
          return count;
        }
        for (let n = b; n < a + 10; n++) if (n - (n % 10) === a) count++;
        return count;
      }
      if (code === "2-1-1") {
        for (let n = a; n <= b; n++) if (n + c <= d) count++;
        return count;
      }
      const open = code === "2-1-2";
      if (difficulty === "심화상" && open)
        return Array.from({ length: b - a - 1 }, (_, i) => a + i + 1).filter(
          (n) => n < c || n > d,
        ).length;
      if (difficulty === "심화상") {
        for (let n = a; n <= c + d; n += a) {
          if (
            Array.from({ length: c - b + 1 }, (_, i) => i + b).some(
              (shown) => shown <= n && n - shown <= d,
            )
          )
            count++;
        }
        return count;
      }
      const add = e === undefined ? 0 : c,
        lo = e === undefined ? c : d,
        hi = e ?? d;
      for (let n = a; n <= b; n++)
        if (
          open
            ? n > a && n < b && n + add > lo && n + add < hi
            : n + add >= lo && n + add <= hi
        )
          count++;
      return count;
    },
  }),
);

const averages = (["2-6-1", "2-6-2"] as const).map((code) =>
  elementaryChoice("초5", code, {
    difficulty: "심화상",
    version: "2",
    title:
      code === "2-6-1"
        ? "평균을 기준으로 세 기록의 차이를 한꺼번에 복원"
        : "평균이 바뀌기 전과 뒤에서 빠진 사람의 수 복원",
    basis:
      "평균에 인원수를 곱해 총합을 비교하고 평균을 단순 평균하는 오류를 구별한다.",
    make(rng): NumericTask {
      const b = intBetween(rng, 6, 11);
      const k = intBetween(rng, 35, 47);
      if (code === "2-6-1") {
        const extra = intBetween(rng, 2, 5);
        const mean = k;
        const first = mean - b;
        const third = mean + b + extra;
        const second = mean - extra;
        return {
          parameters: { mean, b, extra },
          stem: `세 친구의 줄넘기 기록 평균은 $${mean}$회입니다. 갑은 평균보다 $${b}$회 적었고, 병은 갑보다 $${2 * b + extra}$회 많았습니다. 을보다 병이 줄넘기를 몇 회 더 했습니까?`,
          answer: third - second,
          distractors: [
            third - first,
            mean - second,
            third - mean,
            third + second,
          ],
          solution: `갑은 $${first}$회, 병은 $${first}+${2 * b + extra}=${third}$회입니다. 세 기록의 합은 $3\\times${mean}=${3 * mean}$회입니다. 두 기록을 빼면 을은 $${second}$회이므로 병이 $${third - second}$회 더 했습니다.`,
        };
      }
      const initial = intBetween(rng, 7, 15);
      const removed = intBetween(rng, 2, initial - 3);
      const oldTotal = initial * k;
      const removedMean = k - 2 * (initial - removed);
      const newMean = k + 2 * removed;
      // The two averages are balanced around the original mean.
      return {
        parameters: { initial, k, removed, removedMean, newMean },
        stem: `처음에 $${initial}$명의 점수 평균은 $${k}$점입니다. 그중 여러 사람의 기록을 빼 보니, 뺀 사람들의 평균은 $${removedMean}$점이고 남은 사람들의 평균은 $${newMean}$점입니다. 기록을 뺀 사람은 몇 명입니까?`,
        answer: removed,
        distractors: [removed - 1, removed + 1, initial, initial + removed],
        solution: `처음 점수의 합은 $${initial}\\times${k}=${oldTotal}$점입니다. 모두를 남은 사람의 평균으로 잡으면 합은 $${initial * newMean}$점으로 $${initial * (newMean - k)}$점 더 큽니다. 뺀 사람 한 명을 원래 쪽 평균으로 바꿀 때마다 그 합은 $${newMean - removedMean}$점씩 줄어듭니다. 이 차를 나누면 $${removed}$명입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = nums(stem);
      if (code === "2-6-1") {
        const first = a - b;
        const third = first + c;
        return third - (3 * a - first - third);
      }
      return (
        Array.from({ length: a - 1 }, (_, i) => i + 1).find(
          (count) => count * c + (a - count) * d === a * b,
        ) ?? NaN
      );
    },
  }),
);

export const E5_MEASUREMENT_MCQ = [...area, ...ranges, ...averages];
