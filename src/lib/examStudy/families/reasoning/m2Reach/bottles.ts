import type { ReasoningCase } from "../types";
import {
  grams,
  mark,
  advanced,
  mixtures,
  percent,
  ratio,
  read,
  signed,
} from "./common";

const mixes = [
  [8, 100, 24, 50, 1, 2, "같은", ["농도", 600, 12]],
  [4, 75, 20, 60, 1, 3, "같은", ["소금", 480, 48]],
  [8, 75, 15, 60, 2, 3, "같은", ["전체 미상", 70, 10]],
  [4, 100, 14, 40, 1, 2, "절반", ["농도", 500, 12]],
  [2, 50, 20, 100, 1, 2, "절반", ["소금", 900, 90]],
  [2, 80, 20, 40, 3, 4, "절반", ["전체 미상", 72, 8]],
  [10, 50, 15, 75, 2, 5, "다른", ["농도", 300, 11]],
  [4, 60, 16, 50, 1, 2, "다른", ["소금", 600, 78]],
  [5, 40, 16, 100, 3, 4, "다른", ["전체 미상", 99, 10]],
  [10, 40, 20, 80, 1, 4, "합", ["농도", 400, 19]],
  [2, 50, 10, 80, 1, 2, "합", ["소금", 800, 32]],
  [10, 80, 20, 40, 1, 4, "합", ["전체 미상", 54, 18]],
] as const;

const refill = {
  같은: "더 넣은 병 수는 처음에 그 종류를 넣은 병 수와 같다",
  절반: "더 넣은 병 수는 처음에 그 종류를 넣은 병 수의 절반이다",
  다른: "더 넣은 병 수는 처음에 다른 종류를 넣은 병 수와 같다",
  합: "더 넣은 병 수는 처음에 두 종류를 합해 넣은 병 수보다 $2$병 적다",
};
const retained =
  "그 뒤 한 종류만 더 넣었으며 처음과 나중 모두 병마다 내용물을 전부 부었다";
const ask =
  "처음에 쓴 가와 나의 병 수, 더 넣은 종류와 병 수로 가능한 경우를 모두 구하고 그 이유를 설명하시오";

function make([
  p,
  m,
  q,
  n,
  a,
  b,
  rule,
  report,
]: (typeof mixes)[number]): ReasoningCase {
  const [mode, measure, value] = report;
  const mass = mode === "전체 미상" ? (100 * measure) / value : measure;
  const salt =
    mode === "전체 미상"
      ? measure
      : mode === "농도"
        ? (measure * value) / 100
        : value;
  const note =
    mode === "전체 미상"
      ? `마지막 소금물에 든 소금은 ${grams(salt)}이고 농도는 ${percent(value)}이다`
      : `마지막 소금물은 ${grams(mass)}이고 ${mode === "농도" ? `농도는 ${percent(value)}` : `그 안의 소금은 ${grams(value)}`}이다`;
  const observation =
    mode === "전체 미상"
      ? `마지막 소금물의 양을 ${grams("z")}이라 하면 $\\frac{${salt}}{z}\\times100=${value}$이다. $z>0$이므로 $${value}z=${salt}\\times100=${100 * salt}$이고 $z=${100 * salt}\\div${value}=${mass}$이다.`
      : mode === "농도"
        ? `마지막 소금물 ${grams(mass)}에 든 소금은 $${mass}\\times\\frac{${value}}{100}=${salt}\\,\\mathrm{g}$이다.`
        : `마지막 소금물은 ${grams(mass)}, 그 안의 소금은 ${grams(salt)}으로 주어졌다.`;
  const keep = ratio(a, b);
  const A = (m * a) / b,
    B = (n * a) / b;
  const v = (100 * salt - p * mass) / (q - p),
    u = mass - v;
  const steps = [
    `어느 종류를 더 넣었는지 몰라도 마지막 소금물에서 두 종류가 각각 얼마나 남아 있는지는 구할 수 있다. 처음에 고르게 섞고 $${keep}$만 남겼으므로 처음 부은 가와 나에서 각각 같은 비율만 남긴 것으로 계산해도 전체 무게와 소금의 양이 같다.`,
    observation,
    `마지막 소금물에서 가와 나로부터 온 양을 각각 ${grams("u")}, ${grams("v")}이라 하면 $u+v=${mass}$이다. 소금의 양을 더하면 $\\frac{${p}}{100}u+\\frac{${q}}{100}v=${salt}$이고 양변을 $100$배 하면 $${p}u+${q}v=${100 * salt}$이다.`,
    `전체 무게의 식을 $${p}$배 하면 $${p}u+${p}v=${p}\\times${mass}=${p * mass}$이다. 소금의 식에서 이를 빼면 $(${q}-${p})v=${100 * salt}-${p * mass}=${100 * salt - p * mass}$이다. 따라서 $v=${100 * salt - p * mass}\\div${q - p}=${v}$이고 $u=${mass}-${v}=${u}$이다.`,
    `처음의 병 수를 가 $x$병, 나 $y$병으로 놓는다. 처음 부은 한 병에서 마지막까지 남는 양은 가에서는 $${m}\\times${keep}=${A}\\,\\mathrm{g}$, 나에서는 $${n}\\times${keep}=${B}\\,\\mathrm{g}$이다. 더 넣지 않은 종류는 이 양만으로 병 수를 먼저 정할 수 있다.`,
  ];
  const possible: { kind: string; text: string }[] = [];
  for (const extraA of [true, false]) {
    const kind = extraA ? "가" : "나",
      other = extraA ? "나" : "가";
    const z = extraA ? "x" : "y",
      w = extraA ? "y" : "x";
    const total = extraA ? u : v,
      untouched = extraA ? v : u;
    const unit = extraA ? m : n,
      small = extraA ? A : B,
      restUnit = extraA ? B : A;
    const otherCount = untouched / restUnit;
    if (!Number.isInteger(otherCount))
      throw Error("다른 종류의 처음 병 수를 먼저 확인하세요.");
    const multiplier = rule === "다른" ? 0 : rule === "절반" ? 0.5 : 1;
    const shift =
      rule === "다른" ? otherCount : rule === "합" ? otherCount - 2 : 0;
    const per = small + multiplier * unit,
      sub = unit * shift,
      rem = total - sub;
    const count = rem / per,
      additional = count * multiplier + shift;
    const how =
      rule === "같은"
        ? z
        : rule === "다른"
          ? String(otherCount)
          : rule === "절반"
            ? `\\frac{${z}}{2}`
            : `${z}${signed(shift)}`;
    const reason = rule === "합" ? `$${z}+${otherCount}-2=${how}$` : `$${how}$`;
    steps.push(
      `${kind}만 더 넣었다면 ${other}에서 온 양은 $${restUnit}${w}=${untouched}$이므로 $${w}=${untouched}\\div${restUnit}=${otherCount}$이다. 더 넣은 병 수는 ${reason}이므로 ${kind}에서 온 양은 $${small}${z}+${unit}\\times(${how})=${total}$이다.`,
      `정리하면 $${per}${z}${signed(sub)}=${total}$이다. ${sub ? `양변에서 $${sub}$을 빼면 $${per}${z}=${total}-${sub}=${rem}$이다. ` : ""} 따라서 $${z}=${rem}\\div${per}=${ratio(rem, per)}$이다. ${count <= 0 ? `처음에 ${kind}를 한 병 이상 넣어야 하므로 이 경우는 불가능하다.` : !Number.isInteger(count) ? "처음 병 수가 정수가 아니므로 이 경우는 불가능하다." : !Number.isInteger(additional) ? `더 넣은 병 수가 $${count}\\div2=${ratio(count, 2)}$가 되어 정수가 아니므로 이 경우는 불가능하다.` : `더 넣은 병 수는 $${rule === "절반" ? `${count}\\div2=` : rule === "합" ? `${count}+${otherCount}-2=` : ""}${additional}$이다.`}`,
    );
    if (
      count <= 0 ||
      !Number.isInteger(count) ||
      !Number.isInteger(additional) ||
      additional <= 0
    )
      continue;
    const x = extraA ? count : otherCount,
      y = extraA ? otherCount : count;
    const wet = m * x + n * y,
      add = unit * additional;
    const dry100 = m * x * p + n * y * q,
      salt100 = add * (extraA ? p : q);
    steps.push(
      `검산하면 처음 소금물은 $${m}\\times${x}+${n}\\times${y}=${wet}\\,\\mathrm{g}$이다. 이 중 $${keep}$를 남기고 ${kind}를 $${additional}$병 더 넣으면 $${wet}\\times${keep}+${unit}\\times${additional}=${(wet * a) / b}+${add}=${mass}\\,\\mathrm{g}$이 된다.`,
      `처음 소금은 $\\frac{${m * x}\\times${p}+${n * y}\\times${q}}{100}=${ratio(dry100, 100)}\\,\\mathrm{g}$이다. 마지막 소금은 $${ratio(dry100, 100)}\\times${keep}+\\frac{${add}\\times${extraA ? p : q}}{100}=${ratio(dry100 * a, 100 * b)}+${ratio(salt100, 100)}=${salt}\\,\\mathrm{g}$이다. ${mode === "소금" ? "두 무게가 기록과 일치한다." : `$\\frac{${salt}}{${mass}}\\times100=${value}$이므로 농도도 ${percent(value)}로 맞는다.`}`,
    );
    possible.push({
      kind,
      text: `처음 가 $${x}$병과 나 $${y}$병, 추가 ${kind} $${additional}$병`,
    });
  }
  if (!possible.length)
    throw Error("추가한 병과 처음 병의 개수가 맞지 않습니다.");
  const answer = possible.map((v) => v.text).join(" 또는 ");
  return {
    parameters: { p, m, q, n, a, b, rule, report },
    branch:
      possible.length === 2
        ? "두 종류 모두 가능"
        : possible[0].kind === "가"
          ? "가만 추가 가능"
          : "나만 추가 가능",
    content: `가 한 병에는 ${percent(p)} 소금물 ${grams(m)}, 나 한 병에는 ${percent(q)} 소금물 ${grams(n)}이 들어 있다. 두 종류를 각각 한 병 이상 섞고 잘 저어 전체의 $${keep}$만 남겼다. ${retained}. ${refill[rule]}. ${note}. ${ask}.`,
    answer,
    steps: [
      ...steps,
      `더 넣은 종류별로 처음 병 수가 하나씩 정해지므로 다른 경우는 없다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `전체 ${grams(mass)}과 소금 ${grams(salt)}에서 $u+v=${mass}$, $${p}u+${q}v=${100 * salt}$를 얻어 가에서 온 양 ${grams(u)}과 나에서 온 양 ${grams(v)}을 정했다.`,
        `마지막에 가와 나에서 온 양을 미지수로 놓고 소금의 식 $${p}u+${q}v=${100 * salt}$를 세웠다.`,
        `전체를 가로 채웠을 때보다 소금이 ${grams(ratio(100 * salt - p * mass, 100))} 더 들어 있는 점과 두 농도의 차이로 나에서 온 양을 구했다.`,
        `두 소금물의 무게가 다를 수 있는데 농도를 그대로 평균해 $(${p}+${q})\\div2$를 사용했다.`,
      ),
      mark(
        `처음 한 병에서 남은 ${grams(A)}, ${grams(B)}과 추가 한 병의 ${grams(m)}, ${grams(n)}을 구별하고 두 경우에 병 수 관계를 적용했다.`,
        `가를 더 넣은 경우 나의 처음 병 수를 $${v}\\div${B}$로 나타냈다.`,
        `두 종류의 양을 각각 $${m}$과 $${n}$으로 나누어 병 단위로 바꾼 다음 처음 병 수에만 $${keep}$를 곱해 경우별 식을 세웠다.`,
        `추가한 병의 소금물에도 $${keep}$만 남기는 계산을 적용했다.`,
      ),
      mark(
        `처음과 추가 병 수가 모두 양의 정수여야 함을 적용하고 가능한 $${possible.length}$가지에서 최종 소금물과 소금의 양을 확인했다.`,
        `${possible[0].text}인 경우 실제 전체 무게 ${grams(mass)}을 확인했다.`,
        `더 넣을 수 있는 병 수를 마지막 양 ${grams(mass)}으로 제한한 뒤 추가분을 빼고 각 종류의 양에 $${ratio(b, a)}$를 곱하여 원래 병 수가 자연수인지 검사했다.`,
        `가와 나에서 온 양이 ${grams(u)}, ${grams(v)}으로 하나씩 정해진 것만으로 추가한 종류까지 정해졌다고 판단했다.`,
      ),
    ],
  };
}

export const bottles = advanced({
  id: "reasoning-m2-reach-bottles",
  section: mixtures,
  title: "마지막에 더 넣은 소금물",
  insight:
    "처음 부은 한 병과 나중에 부은 한 병에서 마지막까지 남아 있는 양은 다르다. 마지막 소금물에 두 종류가 얼마나 들어갔는지와 병 수의 조건을 결합하여 가능한 기록을 모두 복원해야 한다.",
  cases: mixes.map(make),
  solve(content, figure) {
    const [types, [top, bottom], , [rule], note] = read(
      content,
      figure,
      /가 한 병에는 \$([1-9]\d?)\\%\$ 소금물 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$, 나 한 병에는 \$([1-9]\d?)\\%\$ 소금물 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$이 들어 있다/,
      /두 종류를 각각 한 병 이상 섞고 잘 저어 전체의 \$\\frac\{([1-9])\}\{([2-9])\}\$만 남겼다/,
      retained,
      /더 넣은 병 수는 처음에 (그 종류를 넣은 병 수와 같다|그 종류를 넣은 병 수의 절반이다|다른 종류를 넣은 병 수와 같다|두 종류를 합해 넣은 병 수보다 \$2\$병 적다)/,
      /마지막 소금물(?:은 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$이고 (?:농도는 \$([1-9]\d?)\\%\$|그 안의 소금은 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$)|에 든 소금은 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$이고 농도는 \$([1-9]\d?)\\%\$)이다/,
      ask,
    );
    const [p, m, q, n] = types.map(Number),
      a = Number(top),
      b = Number(bottom);
    const [gross, rate, salt, saltOnly, concentration] = note.map(Number);
    const denom = concentration || 1,
      total = gross || 100 * saltOnly;
    const dry = rate ? gross * rate : 100 * (salt || saltOnly);
    if (a >= b || p === q || total > 999 * denom || dry * denom >= 100 * total)
      throw Error("소금물의 조건을 확인하세요.");
    // Direct forward replay. Retained liquid alone bounds both positive
    // bottle counts. Work in units of 1/b g and 1/(100b) g of salt.
    const results: string[] = [];
    for (const [kind, unit, percent] of [
      ["가", m, p],
      ["나", n, q],
    ] as const) {
      for (let x = 1; x * m * a * denom < total * b; x++) {
        for (let y = 1; (x * m + y * n) * a * denom < total * b; y++) {
          const count = kind === "가" ? x : y;
          const addition = rule.startsWith("다른")
            ? x + y - count
            : rule.startsWith("두 종류")
              ? x + y - 2
              : rule.includes("절반")
                ? count / 2
                : count;
          if (addition < 1 || !Number.isInteger(addition)) continue;
          const fresh = addition * unit * b;
          if (((x * m + y * n) * a + fresh) * denom !== total * b) continue;
          if ((x * m * p + y * n * q) * a + fresh * percent !== dry * b)
            continue;
          results.push(
            `처음 가 $${x}$병과 나 $${y}$병, 추가 ${kind} $${addition}$병`,
          );
        }
      }
    }
    if (!results.length) throw Error("기록에 맞는 병 수가 없습니다.");
    return results.join(" 또는 ");
  },
});
