import { mark, read, requireCondition, variants, written } from "./shared";

const decimal = written({
  id: "reasoning-m2-foundation-decimal",
  grade: "중2",
  section: "유리수와 소수",
  title: "분모가 삼의 배수이면 언제나 무한소수일까",
  difficulty: "기본",
  insight:
    "약분 전 분모와 기약분수의 분모를 구별하고 주장의 결론과 근거를 따로 판단한다.",
  cases: variants((i, cancel) => {
    const base = [4, 8, 10, 16, 20, 25, 40, 50][i];
    const n = cancel ? 3 * (1 + (i % 3)) : 2 * (1 + (i % 3)),
      d = cancel ? base : 3 * base,
      den = n * d;
    const reduction = `$\\frac{${n}}{${den}}=\\frac{1}{${d}}$`;
    const digits = [2, 3, 5].flatMap((p) => {
      let count = 0;
      for (let m = d; m % p === 0; m /= p) count++;
      return count ? [count === 1 ? String(p) : `${p}^{${count}}`] : [];
    });
    const test = `$${d}=${digits.join("\\times ")}$`;
    return {
      parameters: { numerator: n, denominator: den },
      branch: cancel ? "cancel" : "retain",
      content: `$\\frac{${n}}{${den}}$의 분모에 소인수 $3$이 있으므로 이 분수는 무한소수라는 주장이 있다. 분수를 기약분수로 나타내고 그 분모의 소인수를 조사하시오. 분수가 유한소수인지 무한소수인지 판정하고, 처음 분모만 보고 판단해도 되는지 설명하시오.`,
      answer: `기약분수 $\\frac{1}{${d}}$, ${cancel ? "유한" : "무한"}소수, 처음 분모만으로는 판단할 수 없다.`,
      steps: [
        `분자와 분모를 모두 $${n}$으로 나누면 ${reduction}이다.`,
        "분자가 $1$이므로 더는 약분할 수 없다.",
        `기약분수의 분모를 소인수로 나타내면 ${test}이다.`,
        cancel
          ? "남은 소인수는 $2$ 또는 $5$뿐이므로 분모를 $10$의 거듭제곱으로 바꿀 수 있다. 따라서 유한소수이다."
          : "분모에 $3$이 남아 어떤 자연수를 곱해도 분모를 $10$의 거듭제곱으로 만들 수 없다. 따라서 무한소수이다.",
        cancel
          ? "처음 분모의 $3$은 약분되어 사라졌다. 처음 분모만 본 주장의 결론은 틀렸다."
          : "이 분수에서는 결론이 맞지만 처음 분모의 $3$은 분자에 따라 약분될 수 있다. 기약분수로 고치기 전에는 이 근거만으로 판단할 수 없다.",
      ],
      methods: [
        mark(
          `${reduction}으로 약분하여 기약분수인 이유를 밝혔다.`,
          "공약수를 올바르게 찾거나 기약분수만 바르게 썼다.",
          "분모를 먼저 소인수분해하여 공통인 인수를 지워도 된다.",
          "분모의 소인수만 보고 분자와 공통인 인수를 남겼다.",
        ),
        mark(
          `${test}에서 $3$이 ${cancel ? "사라진" : "남은"} 점과 유한소수의 조건을 연결하고 처음 분모만 본 오류를 밝혔다.`,
          "기약분수의 분모를 분석하거나 약분 전 판단의 문제만 밝혔다.",
          "소인수별로 나누어 분모에 남는 수를 확인해도 된다.",
          "약분 전 분모에 있는 소인수가 모두 남는다고 생각했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b] = read(
      content,
      /^\$\\frac\{(\d)\}\{(\d{1,3})\}\$의 분모에 소인수 \$3\$이 있으므로 이 분수는 무한소수라는 주장이 있다\. 분수를 기약분수로 나타내고 그 분모의 소인수를 조사하시오\. 분수가 유한소수인지 무한소수인지 판정하고, 처음 분모만 보고 판단해도 되는지 설명하시오\.$/,
    ).map(Number);
    requireCondition(a > 0 && b > a && b % 3 === 0 && b % a === 0);
    // Long division distinguishes termination from a repeated non-zero remainder.
    let remainder = a;
    const seen = new Set<number>();
    while (remainder && !seen.has(remainder)) {
      seen.add(remainder);
      remainder = (10 * remainder) % b;
    }
    const d = b / a;
    const factors = new Map<number, number>();
    for (let v = d, j = 2; v > 1; j++) {
      while (v % j === 0) {
        factors.set(j, (factors.get(j) ?? 0) + 1);
        v /= j;
      }
    }
    const product = [...factors]
      .map(([p, k]) => (k > 1 ? `${p}^{${k}}` : String(p)))
      .join("\\times ");
    return {
      answer: `기약분수 $\\frac{1}{${d}}$, ${remainder ? "무한" : "유한"}소수, 처음 분모만으로는 판단할 수 없다.`,
      methods: [
        [`$\\frac{${a}}{${b}}=\\frac{1}{${d}}$`],
        [`$${d}=${product}$`],
      ],
    };
  },
});

const parallel = written({
  id: "reasoning-m2-foundation-parallel",
  grade: "중2",
  section: "일차함수의 식 구하기",
  title: "두 점을 지나는 직선에 평행한 식 복원",
  difficulty: "응용",
  insight:
    "두 점에서 구한 기울기는 보존하고 새 점을 이용해 $y$절편을 따로 결정한다.",
  cases: variants((i, negative) => {
    const k = (negative ? -1 : 1) * (i + 2),
      b = i + 3,
      first = 1 + (i % 3),
      second = first + 2 + (i % 2);
    const c = 1 - (i % 4); // The original line has a different intercept.
    const y1 = k * first + c,
      y2 = k * second + c,
      x = second + 1,
      y = k * x + b;
    const change = `$${y2}-${y1 < 0 ? `(${y1})` : y1}=${y2 - y1}$`;
    const slope = `$\\frac{${y2 - y1}}{${second - first}}=${k}$`;
    const intercept = `$b=${y}-${k < 0 ? `(${k * x})` : k * x}=${b}$`;
    const check = `$${k}\\times${x}+${b}=${y}$`;
    return {
      parameters: { first, y1, second, y2, x, y },
      branch: negative ? "decreasing" : "increasing",
      content: `두 점 $(${first},${y1})$, $(${second},${y2})$를 지나는 직선과 평행하고 점 $(${x},${y})$을 지나는 일차함수의 식을 구하시오. 두 점에서 기울기를 구한 과정과 새 직선의 $y$절편을 정한 근거를 쓰고, 새 점을 대입해 확인하시오.`,
      answer: `$y=${k}x+${b}$`,
      steps: [
        `처음 두 점에서 $x$의 변화량은 $${second}-${first}=${second - first}$이고 같은 순서로 뺀 $y$의 변화량은 ${change}이다.`,
        `기울기는 $y$의 변화량을 $x$의 변화량으로 나눈 값이므로 ${slope}이다.`,
        `평행한 두 직선의 기울기는 같으므로 구하는 식을 $y=${k}x+b$로 놓는다.`,
        `새 점을 넣으면 $${y}=${k}\\times${x}+b$이다. 곱을 계산하면 $${k}\\times${x}=${k * x}$이므로 ${intercept}이다.`,
        `따라서 $y=${k}x+${b}$이다. 실제로 $x=${x}$일 때 ${check}이므로 새 점을 지난다.`,
        `원래 직선의 $y$절편은 $${y1}-${k < 0 ? `(${k * first})` : k * first}=${c}$이다. $y$절편이 달라 두 직선은 겹치지 않는다.`,
      ],
      methods: [
        mark(
          `변화량 ${change}과 $${second}-${first}=${second - first}$을 같은 순서로 구해 ${slope}을 얻었다.`,
          "두 변화량을 구했거나 기울기를 구하는 식만 바르게 썼다.",
          "두 점을 일차함수 식에 넣어 두 식을 빼도 된다.",
          "가로의 변화량만 반대 순서로 뺐다.",
        ),
        mark(
          `평행 조건으로 기울기를 유지하고 ${intercept}으로 $y$절편을 정해 ${check}으로 확인했다.`,
          "같은 기울기를 적용해 새 점을 대입했으나 $y$절편이나 확인이 빠졌다.",
          "새 점에서 가로 좌표가 영이 될 때까지의 변화를 이용해도 된다.",
          "원래 직선의 $y$절편까지 그대로 가져왔다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [p, q, r, s, x, y] = read(
      content,
      /^두 점 \$\((\d{1,2}),(-?\d{1,3})\)\$, \$\((\d{1,2}),(-?\d{1,3})\)\$(?:을|를) 지나는 직선과 평행하고 점 \$\((\d{1,2}),(-?\d{1,3})\)\$(?:을|를) 지나는 일차함수의 식을 구하시오\. 두 점에서 기울기를 구한 과정과 새 직선의 \$y\$절편을 정한 근거를 쓰고, 새 점을 대입해 확인하시오\.$/,
    ).map(Number);
    requireCondition(0 < p && p < r);
    // Eliminate the slope first, then check both points and the new intercept.
    const oldOffset = (r * q - p * s) / (r - p);
    const rate = (q - oldOffset) / p,
      offset = y - rate * x;
    requireCondition(
      Number.isInteger(rate) && rate !== 0 && s === rate * r + oldOffset,
    );
    requireCondition(
      Number.isInteger(offset) && offset > 0 && offset !== oldOffset,
    );
    const signed = (v: number) => (v < 0 ? `(${v})` : String(v));
    return {
      answer: `$y=${rate}x+${offset}$`,
      methods: [
        [
          `$${s}-${signed(q)}=${rate * (r - p)}$`,
          `$${r}-${p}=${r - p}$`,
          `$\\frac{${s - q}}{${r - p}}=${rate}$`,
        ],
        [
          `$b=${y}-${signed(y - offset)}=${offset}$`,
          `$${rate}\\times${x}+${offset}=${y}$`,
        ],
      ],
    };
  },
});

const roles = written({
  id: "reasoning-m2-foundation-roles",
  grade: "중2",
  section: "여러 가지 경우의 수",
  title: "자격이 겹치는 지원자에게 세 역할 배정하기",
  difficulty: "심화하",
  insight:
    "먼저 배정한 안내 담당의 자격에 따라 두 역할의 후보 수와 중복 수가 어떻게 바뀌는지 따진다.",
  cases: variants((i, both) => {
    const overlap = 2 + (i % 3),
      neither = 2 + ((i + 1) % 5),
      a = overlap + 2 + i,
      b = overlap + 3 + (i % 4);
    const n = a + b - overlap + neither,
      guides = both ? overlap : neither;
    const used = Number(both),
      p = a - used,
      q = b - used,
      common = overlap - used;
    const product = `$${p}\\times${q}=${p * q}$`;
    const valid = `$${p * q}-${common}=${p * q - common}$`;
    const result = `$${guides}\\times${p * q - common}=${guides * (p * q - common)}$`;
    const guideCount = both
      ? `$${guides}$명`
      : `$${n}-${a + b - overlap}=${guides}$명`;
    return {
      parameters: { n, a, b, overlap, both },
      branch: both ? "both" : "neither",
      content: `지원자 $${n}$명 중 방송 자격을 가진 사람은 $${a}$명, 촬영 자격을 가진 사람은 $${b}$명이며 이 중 두 자격을 모두 가진 사람은 $${overlap}$명이다. 안내 담당은 두 자격을 ${both ? "모두 가진" : "하나도 갖지 않은"} 사람 중에서 뽑는다. 방송과 촬영은 각각 해당 자격이 필요하다. 서로 다른 세 사람에게 안내, 방송, 촬영을 한 역할씩 맡긴다. 안내 후보 수를 구하고 한 사람을 안내로 정한 뒤 남은 두 역할에서 중복을 어떻게 빼는지 설명하여 전체 경우의 수를 구하시오.`,
      answer: `$${guides * (p * q - common)}$가지`,
      steps: [
        both
          ? `안내는 두 자격을 모두 가진 사람 중에서 뽑으므로 후보는 ${guideCount}이다.`
          : `두 자격을 모두 가진 사람을 한 번 빼면 한 가지 이상 자격이 있는 사람은 $${a}+${b}-${overlap}=${n - neither}$명이다. 따라서 안내 후보는 ${guideCount}이다.`,
        both
          ? `안내 한 명을 정하면 방송 후보는 $${a}-1=${p}$명, 촬영 후보는 $${b}-1=${q}$명이고 두 자격을 모두 가진 사람도 $${overlap}-1=${common}$명 남는다.`
          : `안내 담당은 두 자격이 모두 없으므로 방송 후보 $${p}$명, 촬영 후보 $${q}$명, 공통 후보 $${common}$명이 그대로 남는다.`,
        `한 사람이 두 역할을 맡아도 된다고 보고 방송과 촬영을 순서대로 고르면 ${product}가지이다.`,
        `공통 후보 한 명마다 그 사람이 두 역할을 모두 맡는 경우가 하나씩 있다. 이 경우를 빼면 ${valid}가지이다.`,
        `누가 안내를 맡아도 남은 경우의 수는 같고 안내가 다르면 다른 배정이다. 따라서 전체는 ${result}가지이다.`,
      ],
      methods: [
        mark(
          `안내 후보 ${guideCount}을 찾고 한 명을 정한 뒤 공통 후보가 ${both ? `$${overlap}-1=${common}$` : `$${common}$`}명 남는 이유를 밝혔다.`,
          "안내 후보 또는 안내를 정한 뒤 공통 후보의 수만 바르게 구했다.",
          "두 자격의 유무에 따라 지원자를 네 부류로 나누어도 된다.",
          "안내 담당의 자격을 고려하지 않고 공통 후보 수를 정했다.",
        ),
        mark(
          `두 역할의 순서를 구별해 ${product}가지를 세고 한 사람이 겹치는 경우를 빼서 ${valid}가지를 얻었다.`,
          "중복을 포함한 곱이나 한 사람의 겸임을 제외하는 원리만 맞다.",
          "방송 담당이 촬영 자격도 있는 경우와 없는 경우로 나누어도 된다.",
          "두 자격을 가진 사람 두 명을 고르는 경우까지 모두 뺐다.",
        ),
        mark(
          `안내를 정하는 경우마다 같은 수의 배정이 가능하여 ${result}가지를 얻었다.`,
          "안내 후보 수를 곱하는 방법을 썼지만 계산이 빠지거나 틀렸다.",
          "안내 담당별 경우의 수를 모두 더해도 된다.",
          "서로 다른 역할을 같은 것으로 보고 나누었다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [size, radio, camera, common, rule] = read(
      content,
      /^지원자 \$(\d{1,2})\$명 중 방송 자격을 가진 사람은 \$(\d{1,2})\$명, 촬영 자격을 가진 사람은 \$(\d{1,2})\$명이며 이 중 두 자격을 모두 가진 사람은 \$(\d)\$명이다\. 안내 담당은 두 자격을 (모두 가진|하나도 갖지 않은) 사람 중에서 뽑는다\. 방송과 촬영은 각각 해당 자격이 필요하다\. 서로 다른 세 사람에게 안내, 방송, 촬영을 한 역할씩 맡긴다\. 안내 후보 수를 구하고 한 사람을 안내로 정한 뒤 남은 두 역할에서 중복을 어떻게 빼는지 설명하여 전체 경우의 수를 구하시오\.$/,
    );
    const n = +size,
      a = +radio,
      b = +camera,
      c = +common;
    requireCondition(a >= c && b >= c && a + b - c <= n);
    const people = Array.from({ length: n }, (_, i) => ({
      r: i < a,
      c: i < c || (i >= a && i < a + b - c),
    }));
    const both = rule === "모두 가진";
    const guides = people.filter((t) => t.r === both && t.c === both);
    requireCondition(guides.length > 0);
    let total = 0,
      possible = 0,
      duplicates = 0;
    for (const g of guides) {
      possible = 0;
      duplicates = 0;
      for (const u of people)
        if (u !== g && u.r)
          for (const v of people)
            if (v !== g && v.c) {
              possible++;
              if (u === v) duplicates++;
              else total++;
            }
    }
    const pairs = total / guides.length,
      remaining = people.filter((t) => t !== guides[0]);
    return {
      answer: `$${total}$가지`,
      methods: [
        [
          both
            ? `$${guides.length}$명`
            : `$${n}-${n - guides.length}=${guides.length}$명`,
          both ? `$${c}-1=${duplicates}$명` : `$${duplicates}$명`,
        ],
        [
          `$${remaining.filter((t) => t.r).length}\\times${remaining.filter((t) => t.c).length}=${possible}$`,
          `$${possible}-${duplicates}=${pairs}$`,
        ],
        [`$${guides.length}\\times${pairs}=${total}$`],
      ],
    };
  },
});
export const m2Foundations = [decimal, parallel, roles];
