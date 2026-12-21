import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";
import { readNumbers } from "../shared";

const totals = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);

const share = elementaryChoice("초3", "1-3-1", {
  difficulty: "심화중",
  title: "더 온 친구에게도 공평하게 돌아가는 몫",
  basis:
    "친구 일부에게 준 양과 남은 양으로 전체를 복원하고 다시 똑같이 나눈다.",
  make(rng): NumericTask {
    const early = intBetween(rng, 2, 5),
      late = intBetween(rng, 2, 5);
    const each = intBetween(rng, 4, 8),
      advance = each + 1;
    const spare = (early + late) * each - early * advance;
    return {
      parameters: { early, late, each },
      stem: `먼저 온 친구 $${early}$명에게 자석을 $${advance}$개씩 주니 $${spare}$개가 남았습니다. 뒤에 $${late}$명이 더 와서 먼저 준 자석을 모두 거둔 뒤, 친구 전체에게 남김없이 똑같이 나눕니다. 한 친구가 받는 자석은 몇 개입니까?`,
      answer: each,
      distractors: [advance, each - 1, each + 2, each + 3],
      solution: `먼저 준 자석은 $${early}\\times${advance}=${early * advance}$개입니다. 남은 $${spare}$개를 더하면 전체가 $${(early + late) * each}$개입니다. 이를 $${early + late}$명에게 똑같이 나누면 한 친구가 $${each}$개씩 받습니다.`,
    };
  },
  solve(stem) {
    const [a, b, c, d] = readNumbers(
      stem,
      /친구 \$(\d+)\$명에게 자석을 \$(\d+)\$개씩.*\$(\d+)\$개가 남았습니다.*\$(\d+)\$명이 더/,
    );
    return (a * b + c) / (a + d);
  },
});
const shareOptions = elementaryChoice("초3", "1-3-1", {
  difficulty: "심화상",
  title: "인원수가 정해지지 않은 두 나눔의 전체 수",
  basis:
    "처음 나눔과 사람이 더 온 뒤의 나눔을 모두 맞추고, 두 몫의 관계로 후보를 좁힌다.",
  make(rng): NumericTask {
    const a = intBetween(rng, 3, 6),
      delta = intBetween(rng, 2, 4);
    const factor = intBetween(rng, 2, 5),
      n = a * (a + delta) * factor;
    const lo = n - a * (a + delta) + 1,
      hi = n + a * (a + delta) - 1;
    const candidates = totals(lo, hi).filter(
      (v) =>
        v % a === 0 &&
        v % (a + delta) === 0 &&
        v / a - v / (a + delta) === delta * factor,
    );
    return {
      parameters: { a, delta, n },
      stem: `색종이는 $${lo}$장 이상 $${hi}$장 이하입니다. 처음 $${a}$명이 나누어도, 친구 $${delta}$명이 더 온 뒤 다시 나누어도 남김없이 똑같이 나눌 수 있습니다. 한 사람이 처음 받은 장수는 두 번째보다 $${delta * factor}$장 많았습니다. 처음의 색종이는 몇 장입니까?`,
      answer: candidates[0],
      distractors: [n - a, n + a, n - (a + delta), n + (a + delta)],
      solution: `처음 한 사람의 몫에서 $${delta * factor}$장을 빼면 두 번째의 몫입니다. 첫 몫을 $${(a + delta) * factor}$장으로 잡으면 두 번째 몫은 $${a * factor}$장입니다. 두 경우의 전체는 각각 $${a}\\times${(a + delta) * factor}$와 $${a + delta}\\times${a * factor}$로 모두 $${n}$장입니다. 두 번째 몫을 한 장 바꾸면 두 방법에서 구한 전체가 서로 다른 만큼 바뀌므로 다른 몫으로는 전체가 같을 수 없습니다.`,
    };
  },
  solve(stem) {
    const [lo, hi, a, d, gap] = readNumbers(
      stem,
      /색종이는 \$(\d+)\$장 이상 \$(\d+)\$장 이하.*처음 \$(\d+)\$명이.*친구 \$(\d+)\$명이.*두 번째보다 \$(\d+)\$장/,
    );
    const possible = totals(lo, hi).filter(
      (n) => n % a === 0 && n % (a + d) === 0 && n / a - n / (a + d) === gap,
    );
    return possible.length === 1 ? possible[0] : NaN;
  },
});

const multiplicationRelation = (
  code: string,
  difficulty: "심화중" | "심화상",
) =>
  elementaryChoice("초3", code, {
    difficulty,
    title:
      difficulty === "심화중"
        ? "곱셈 기록과 새 나눗셈 기록으로 빠진 수"
        : "몫과 남은 물건을 반대로 넣어 전체 복원",
    basis:
      difficulty === "심화중"
        ? "같은 전체를 나타내는 곱셈·나눗셈을 연결해 한 묶음의 양과 묶음 수를 구별한다."
        : "덜어 내거나 보태기 전의 두 나눗셈 기록에서 공통된 전체를 되짚는다.",
    make(rng): NumericTask {
      const k = intBetween(rng, 3, 7),
        d = intBetween(rng, 2, 4),
        n = intBetween(rng, 4, 8);
      const all = k * n,
        second = k + d;
      if (difficulty === "심화중") {
        return {
          parameters: { all, k, d },
          stem: `한 줄에 $${k}$개씩 같은 수의 구슬을 놓았습니다. 구슬을 더해 $${second}$개씩 같은 줄 수만큼 놓으니 구슬이 $${d * n}$개 늘었습니다. 처음에 놓은 전체 구슬은 몇 개입니까?`,
          answer: all,
          distractors: [second * n, k * (n - 1), (k + 1) * n, n],
          solution: `한 줄에 늘어난 구슬은 $${d}$개입니다. 전체에서 $${d * n}$개가 늘었으므로 줄 수는 $${d * n}\\div${d}=${n}$입니다. 처음에는 한 줄에 $${k}$개씩 $${n}$줄이므로 전체는 $${k}\\times${n}=${all}$개입니다.`,
        };
      }
      const add = 2 * d,
        take = 2 * k,
        div = k + d;
      // The same starting total yields a different quotient after each change.
      const before = k * div + take,
        q = (before + add) / div;
      return {
        parameters: { k, d, div },
        stem: `한 통의 구슬에서 $${take}$개를 덜어 내니 $${div}$개씩 $${k}$묶음이 되었습니다. 덜어 낸 구슬을 되돌려 넣고 $${add}$개를 더했을 때도 $${div}$개씩 남김없이 묶습니다. 두 번째에 만드는 묶음은 몇 개입니까?`,
        answer: q,
        distractors: [k, k + 1, k + 3, k + 4],
        solution: `첫 기록에서 덜어 낸 뒤의 구슬은 $${div}\\times${k}=${k * div}$개입니다. 처음으로 되돌리려면 $${take}$개를 보태고, 두 번째 기록을 적용하려면 다시 $${add}$개를 보탭니다. 두 번째 전체는 $${before + add}$개이므로 $${before + add}\\div${div}=${q}$묶음입니다.`,
      };
    },
    solve(stem) {
      if (difficulty === "심화중") {
        const [k, second, added] = readNumbers(
          stem,
          /한 줄에 \$(\d+)\$개씩.*더해 \$(\d+)\$개씩.*구슬이 \$(\d+)\$개 늘었습니다/,
        );
        return k * (added / (second - k));
      }
      const [take, div, q, add, second] = readNumbers(
        stem,
        /\$(\d+)\$개를 덜어 내니 \$(\d+)\$개씩 \$(\d+)\$묶음.*\$(\d+)\$개를 더했을 때도 \$(\d+)\$개씩/,
      );
      return (take + div * q + add) / second;
    },
  });

const tableChoices = (code: string, difficulty: "심화중" | "심화상") =>
  elementaryChoice("초3", code, {
    ...(difficulty === "심화상" && { version: "2" }),
    difficulty,
    title:
      difficulty === "심화중"
        ? "곱셈구구에서 같은 묶음의 범위 찾기"
        : "두 단의 곱셈에서 나누어지는 수 고르기",
    basis:
      difficulty === "심화중"
        ? "한 단의 곱을 순서대로 훑어 두 경계에 맞는 몫을 확인한다."
        : "두 단의 맞는 항을 각각 구한 뒤 겹치는 항을 한 번만 센다.",
    make(rng): NumericTask {
      const b = intBetween(rng, 3, 6),
        s = intBetween(rng, 2, 4),
        d = intBetween(rng, 3, 4);
      const lo = b * s + 1,
        hi = b * (s + d);
      if (difficulty === "심화중") {
        return {
          parameters: { b, s, d },
          stem: `$${b}$개씩 담을 때 남지 않는 사탕의 수를 찾습니다. 사탕이 $${lo}$개 이상 $${hi}$개 이하라면 만들 수 있는 가장 많은 봉지는 몇 봉지입니까?`,
          answer: s + d,
          distractors: [s, s + 1, s + d - 1, s + d + 1],
          solution: `$${b}$단에서 $${lo}$ 이상 $${hi}$ 이하인 곱은 $${totals(
            s + 1,
            s + d,
          )
            .map((x) => x * b)
            .join(
              ", ",
            )}$입니다. 가장 큰 곱은 $${b}\\times${s + d}=${hi}$이므로 만들 수 있는 가장 많은 봉지는 $${s + d}$봉지입니다.`,
        };
      }
      const a = intBetween(rng, 2, 4),
        c = 2 * a;
      const first = 2 * intBetween(rng, 0, 2) + 1;
      const last = 2 * intBetween(rng, (first + 1) / 2, 4) + 1;
      const min = a * first,
        max = a * last;
      const both = totals(min, max).filter((i) => i % c === 0);
      const within = totals(min, max).filter((i) => i % a === 0);
      return {
        parameters: { a, c, min, max },
        stem: `사탕이 $${min}$개 이상 $${max}$개 이하입니다. $${a}$개씩 담을 때에는 남지 않지만 $${c}$개씩 담으면 남는 사탕의 수는 몇 가지입니까?`,
        answer: within.length - both.length,
        distractors: [
          within.length,
          both.length,
          within.length + 1,
          within.length + 2,
        ],
        solution: `$${a}$개씩 담아 남지 않는 수는 $${within.join(", ")}$입니다. 이 중 $${c}$개씩 담아도 남지 않는 수 $${both.join(", ")}$는 빼야 합니다. 따라서 $${within.length}-${both.length}=${within.length - both.length}$가지입니다.`,
      };
    },
    solve(stem) {
      if (difficulty === "심화중") {
        const [b, lo, hi] = readNumbers(
          stem,
          /\$(\d+)\$개씩 담을.*\$(\d+)\$개 이상 \$(\d+)\$개 이하/,
        );
        return Math.max(
          ...totals(lo, hi)
            .filter((n) => n % b === 0)
            .map((n) => n / b),
        );
      }
      const [lo, hi, a, b] = readNumbers(
        stem,
        /사탕이 \$(\d+)\$개 이상 \$(\d+)\$개 이하.*\$(\d+)\$개씩 담을.*\$(\d+)\$개씩 담으면/,
      );
      return totals(lo, hi).filter((n) => n % a === 0 && n % b !== 0).length;
    },
  });

const tensProduct = (difficulty: "심화중" | "심화상") =>
  elementaryChoice("초3", "1-4-1", {
    ...(difficulty === "심화상" && { version: "2" }),
    difficulty,
    title:
      difficulty === "심화중"
        ? "두 상자 묶음의 차에서 전체 곱 계산"
        : "몇십 개씩 담는 두 상자의 가능한 구성",
    basis:
      difficulty === "심화중"
        ? "한 상자 차이와 두 전체 차이를 비교해 상자 수를 찾아 원래 양을 복원한다."
        : "곱의 범위를 거꾸로 적용하고 두 상자의 개수가 달라질 수 있는 모든 경우를 센다.",
    make(rng): NumericTask {
      const a = 10 * intBetween(rng, 3, 6),
        b = 10 * intBetween(rng, 1, 2),
        n = intBetween(rng, 3, 8);
      const p = (a + b) * n;
      if (difficulty === "심화중") {
        return {
          parameters: { a, b, n },
          stem: `종이 상자에는 한 상자에 $${a}$장, 플라스틱 상자에는 한 상자에 $${a + b}$장이 들어갑니다. 상자 수가 같을 때 플라스틱 상자에 담긴 종이가 $${b * n}$장 더 많았습니다. 플라스틱 상자의 종이는 모두 몇 장입니까?`,
          answer: p,
          distractors: [a * n, b * n, p - b, p + b],
          solution: `상자 하나의 차이는 $${a + b}-${a}=${b}$장입니다. 전체 차이는 $${b * n}$장이므로 상자는 $${n}$개씩입니다. 플라스틱 상자에는 $${a + b}$장씩 $${n}$개이므로 $${p}$장이 들어갑니다.`,
        };
      }
      const group = intBetween(rng, 3, 6),
        k = intBetween(rng, 3, 7);
      const lo = (a + b) * group + a,
        hi = (a + b) * group + a * k;
      return {
        parameters: { a, b, group, k },
        stem: `한 상자에 $${a + b}$장씩 넣은 큰 상자는 $${group}$개입니다. 여기에 한 상자에 $${a}$장씩 넣은 작은 상자를 몇 개 보탭니다. 모든 종이를 합한 수가 $${lo}$장 초과 $${hi}$장 이하가 되는 작은 상자 수는 몇 가지입니까?`,
        answer: k - 1,
        distractors: [k, k + 1, hi - lo, k - 2],
        solution: `큰 상자의 종이는 $${a + b}\\times${group}=${(a + b) * group}$장입니다. 이 양을 두 경계에서 빼면 작은 상자의 종이는 $${a}$장 초과 $${a * k}$장 이하가 되어야 합니다. $${a}$장씩이므로 작은 상자는 $${totals(2, k).join(", ")}$개가 가능합니다. 따라서 $${k - 1}$가지입니다.`,
      };
    },
    solve(stem) {
      if (difficulty === "심화중") {
        const [a, b, d] = readNumbers(
          stem,
          /종이 상자에는 한 상자에 \$(\d+)\$장.*상자에는 한 상자에 \$(\d+)\$장.*종이가 \$(\d+)\$장/,
        );
        return (b * d) / (b - a);
      }
      const [b, n, a, lo, hi] = readNumbers(
        stem,
        /한 상자에 \$(\d+)\$장씩 넣은 큰 상자는 \$(\d+)\$개.*한 상자에 \$(\d+)\$장씩.*\$(\d+)\$장 초과 \$(\d+)\$장 이하/,
      );
      return totals(1, Math.floor(hi / a)).filter(
        (x) => lo < b * n + a * x && b * n + a * x <= hi,
      ).length;
    },
  });

const twoDigitProducts = elementaryChoice("초3", "2-1-4", {
  version: "2",
  difficulty: "심화상",
  title: "같은 차이의 두 자리 인수로 만드는 곱",
  basis:
    "두 인수의 차로 짝을 만들고, 서로 다른 인수의 범위와 곱의 범위를 동시에 확인한다.",
  make(rng): NumericTask {
    const a = intBetween(rng, 12, 17),
      d = intBetween(rng, 11, 15),
      span = intBetween(rng, 3, 8);
    const lo = (a + 1) * (a + 1 + d),
      hi = (a + span) * (a + span + d);
    const choices = totals(a, a + span + 1).filter(
      (k) => lo <= k * (k + d) && k * (k + d) < hi,
    );
    return {
      parameters: { a, d, span },
      stem: `곱셈식에 쓰는 두 수는 모두 두 자리 수입니다. 작은 수는 $${a}$ 이상 $${a + span + 1}$ 이하이고 큰 수보다 $${d}$ 작습니다. 곱이 $${lo}$ 이상 $${hi}$ 미만이 되는 작은 수는 몇 개입니까?`,
      answer: choices.length,
      distractors: [
        choices.length - 1,
        choices.length + 1,
        choices.length + 2,
        span + 2,
      ],
      solution: `작은 수를 정하면 큰 수는 그것보다 $${d}$ 큰 수입니다. 작은 수 $${a + 1}$에서 곱은 $${lo}$, 작은 수 $${a + span}$에서 곱은 $${hi}$입니다. 그 사이에서 두 수가 함께 커지면 곱도 커집니다. 따라서 작은 수는 $${choices.join(", ")}$일 수 있고, 모두 $${choices.length}$개입니다.`,
    };
  },
  solve(stem) {
    const [a, b, d, lo, hi] = readNumbers(
      stem,
      /작은 수는 \$(\d+)\$ 이상 \$(\d+)\$ 이하.*큰 수보다 \$(\d+)\$ 작습니다.*곱이 \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
    );
    return totals(a, b).filter((x) => lo <= x * (x + d) && x * (x + d) < hi)
      .length;
  },
});

const recoverDivisor = elementaryChoice("초3", "1-3-3", {
  version: "2",
  difficulty: "심화상",
  title: "곱셈으로 묶음 크기를 찾고 바뀐 몫 확인하기",
  basis:
    "묶음 크기를 몫으로 거꾸로 찾은 뒤, 두 번째 몫과 나머지를 같은 묶음 크기로 검토한다.",
  make(rng): NumericTask {
    const size = intBetween(rng, 4, 8);
    const packages = intBetween(rng, 3, 7);
    const extra = intBetween(rng, 1, packages - 1);
    const remainder = intBetween(rng, 1, size - 1);
    const initial = size * packages;
    const total = initial + size * extra + remainder;
    return {
      parameters: { size, packages, extra, remainder },
      stem: `찰흙 $${initial}$개를 바구니 $${packages}$개에 남김없이 똑같이 담았습니다. 찰흙이 모두 $${total}$개가 되었을 때 한 바구니에 처음보다 한 개 더 담습니다. 가득 채운 바구니는 몇 개입니까?`,
      answer: Math.floor(total / (size + 1)),
      distractors: [
        Math.floor(total / (size + 1)) - 1,
        Math.floor(total / (size + 1)) + 1,
        Math.floor(total / (size + 1)) + 2,
        initial,
      ],
      solution: `처음에는 한 바구니에 $${initial}\\div${packages}=${size}$개이므로 이제 $${size + 1}$개씩 담습니다. $${total}$개를 넣다 보면 가득 찬 바구니에 $${Math.floor(total / (size + 1)) * (size + 1)}$개가 들어가고 $${total % (size + 1)}$개가 남습니다. 따라서 가득 찬 바구니는 $${Math.floor(total / (size + 1))}$개입니다.`,
    };
  },
  solve(stem) {
    const [initial, packages, total] = readNumbers(
      stem,
      /찰흙 \$(\d+)\$개를 바구니 \$(\d+)\$개.*모두 \$(\d+)\$개/,
    );
    const size = totals(1, initial).find((n) => packages * n === initial);
    if (size === undefined) return NaN;
    return totals(1, total).find((n) => n * (size + 1) > total)! - 1;
  },
});

export const E3_GROUPS_MCQ = [
  share,
  shareOptions,
  multiplicationRelation("1-3-2", "심화중"),
  multiplicationRelation("1-3-2", "심화상"),
  recoverDivisor,
  tableChoices("1-3-4", "심화중"),
  tableChoices("1-3-4", "심화상"),
  tensProduct("심화중"),
  tensProduct("심화상"),
  twoDigitProducts,
];
