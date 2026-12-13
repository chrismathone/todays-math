import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const tiers = ["심화중", "심화상"] as const;
const areaRows = [
  ["1-6-2", "심화중"],
  ["1-6-3", "심화중"],
  ["1-6-3", "심화상"],
] as const;
const area = areaRows.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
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
      const taken = p * 10000;
      const answer = a * (a + t) - (wide ? p : 0);
      return {
        parameters: { w, h, p },
        stem: `가로 $${w}$ cm, 세로 $${h}$ cm의 직사각형 바닥이 있습니다. ${wide ? `가구가 서로 겹치지 않게 놓여 모두 $${taken}$ cm²를 가렸습니다. 가려지지 않은 바닥` : "이 바닥 전체"}의 넓이는 몇 m²입니까?`,
        answer,
        distractors: wide
          ? [a * (a + t), answer - 1, answer + p * 2, answer * 100]
          : [answer * 100, answer * 10000, a + a + t, answer - a],
        solution: `가로와 세로의 길이는 각각 $${a + t}$ m와 $${a}$ m입니다. 두 길이를 곱한 전체 넓이는 $${a * (a + t)}$ m²입니다.${wide ? ` $1$ m²는 $10000$ cm²이므로 가구가 덮은 부분은 $${p}$ m²입니다. 전체 넓이에서 빼면 $${answer}$ m²입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [a, b, , d, e] = nums(stem);
      if (code === "1-6-2") return a * b - d * e;
      const all = nums(stem);
      return (a * b - (all[2] ?? 0)) / 10000;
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
        const upper = high ? base + 100 : low - d + 10;
        const last = upper - 1;
        const answer = last - low + 1;
        return {
          parameters: { base, low, upper },
          stem: `자연수 하나를 ${high ? "백의 자리까지" : "십의 자리까지"} 버림하여 $${high ? base : low - d}$을 얻었습니다. 원래 수는 $${low}$ 이상이고 ${high ? `십의 자리까지 버림하면 $${low - d}$보다 작지 않습니다. ` : ""}가능한 원래 수는 몇 개입니까?`,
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
      const shift = high ? d : 0;
      const answer = isOpen ? n - 1 : n + 1;
      return {
        parameters: { a, b, c, end, shift },
        stem: `정수 점수는 $${a}$ ${isOpen ? "초과" : "이상"} $${b}$ ${isOpen ? "미만" : "이하"}입니다. ${high ? `점수에 $${shift}$점을 더했을 때 그 값이` : "이 점수가"} $${c + shift}$ ${isOpen ? "초과" : "이상"} $${end + shift}$ ${isOpen ? "미만" : "이하"}도 만족해야 합니다. 처음 점수로 가능한 것은 몇 가지입니까?`,
        answer,
        distractors: [answer - 1, answer + 1, answer + 2, answer + d + 2],
        solution: `${high ? `둘째 조건에서 늘린 $${shift}$점을 두 끝값에서 각각 빼면 처음 점수의 둘째 범위가 정해집니다. ` : ""}두 범위에서 큰 쪽의 아래 경계와 작은 쪽의 위 경계를 취하면 $${c}$ ${isOpen ? "초과" : "이상"} $${b}$ ${isOpen ? "미만" : "이하"}입니다. 따라서 가능한 점수는 $${answer}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = nums(stem);
      let count = 0;
      if (code === "2-1-5") {
        const unit = difficulty === "심화상" ? 100 : 10;
        for (let n = b; n < a + unit; n++)
          if (n - (n % unit) === a && (c === undefined || n - (n % 10) >= c))
            count++;
        return count;
      }
      if (code === "2-1-1") {
        for (let n = a; n <= b; n++) if (n + c <= d) count++;
        return count;
      }
      const open = code === "2-1-2";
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
    title: "합친 집단의 평균에서 빠진 사람의 기록 복원",
    basis:
      "평균에 인원수를 곱해 총합을 비교하고 평균을 단순 평균하는 오류를 구별한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 7);
      const b = a + intBetween(rng, 2, 4);
      const k = intBetween(rng, 21, 33);
      const d = intBetween(rng, 2, 5);
      const combined = (a + b) * k;
      const first = a * (k + d);
      const group = code === "2-6-1";
      return {
        parameters: { a, b, k, d },
        stem: group
          ? `갑 모둠 $${a}$명의 평균 독서량은 $${k + d}$권이고 두 모둠 $${a + b}$명을 합친 평균은 $${k}$권입니다. 을 모둠의 모든 학생이 읽은 권수를 합하면 몇 권입니까?`
          : `어느 모둠 $${a}$명의 기부 물품은 한 사람당 평균 $${k + d}$개입니다. 다른 학생 한 명을 포함하니 평균이 $${k + d + 2}$개가 되었습니다. 그 학생은 물품을 몇 개 기부했습니까?`,
        answer: group ? combined - first : k + d + 2 * (a + 1),
        distractors: group
          ? [combined, first + combined, b * k, b * (k + d)]
          : [k + d, k + d + 2, k + d + 2 * a, k + d + 4 * (a + 1)],
        solution: group
          ? `평균에 사람 수를 곱하면 두 모둠의 합은 $${combined}$권, 갑 모둠의 합은 $${first}$권입니다. 두 합의 차는 을의 합이므로 $${combined - first}$권입니다.`
          : `처음 물품의 합은 $${first}$개입니다. 한 명 포함한 뒤의 합은 $${a + 1}\\times${k + d + 2}=${(a + 1) * (k + d + 2)}$개입니다. 두 합의 차인 $${k + d + 2 * (a + 1)}$개가 그 학생의 기부 물품입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = nums(stem);
      return (d === undefined ? (a + 1) * c : c * d) - a * b;
    },
  }),
);

export const E5_MEASUREMENT_MCQ = [...area, ...ranges, ...averages];
