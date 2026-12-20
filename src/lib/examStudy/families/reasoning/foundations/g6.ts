import { sino } from "@/lib/elementary/format";
import {
  mark,
  only,
  read,
  requireCondition,
  variants,
  written,
} from "./shared";

const pyramid = written({
  id: "reasoning-g6-foundation-apex",
  grade: "초6",
  section: "1-2-5 각뿔의 이름과 구성 요소",
  title: "각뿔의 모서리와 꼭짓점에 관한 주장 검토",
  difficulty: "기본",
  insight:
    "밑면에 있는 것과 꼭대기에 이어지는 것을 나누어 세어 두 수의 관계를 설명한다.",
  cases: variants((i, edges) => {
    const n = 3 + i,
      e = 2 * n,
      v = n + 1;
    const given = edges ? e : v;
    const bottom = i % 2 === 0 ? edges : !edges;
    const subject = bottom ? "밑면의" : "전체",
      compared = bottom ? n : v;
    const base = edges ? `$${e}\\div2=${n}$` : `$${v}-1=${n}$`;
    const other = edges ? `$${n}+1=${v}$` : `$${n}\\times2=${e}$`;
    return {
      parameters: { given, edges, bottom },
      branch: edges ? "edges" : "vertices",
      content: `어떤 각뿔의 ${edges ? "모서리는" : "꼭짓점은"} 모두 $${given}$개이다. 밑면의 변의 수를 어떻게 알 수 있는지 설명하고 각뿔의 이름을 쓰시오. 모서리와 꼭짓점의 수를 각각 밝혀 모서리 수가 ${subject} 꼭짓점 수의 두 배라는 주장이 맞는지 설명하시오.`,
      answer: `${sino(n)}각뿔, 모서리 $${e}$개, 꼭짓점 $${v}$개, ${bottom ? "맞는" : "틀린"} 주장`,
      steps: [
        "밑면에 있는 꼭짓점의 수는 밑면의 변의 수와 같다.",
        "밑면의 각 꼭짓점에서 꼭대기까지 모서리가 하나씩 이어지므로 전체 모서리 수는 밑면의 변의 수의 두 배이다.",
        "전체 꼭짓점 수는 밑면의 꼭짓점 수에 꼭대기 한 개를 더한 수이다.",
        `따라서 ${edges ? "모서리 수를 반으로 나누면" : "전체 꼭짓점 수에서 꼭대기 한 개를 빼면"} 밑면의 변은 ${base}개이다. 밑면이 ${sino(n)}각형이므로 ${sino(n)}각뿔이다.`,
        `${edges ? "꼭짓점은" : "모서리는"} 모두 ${other}개이다.`,
        `${subject} 꼭짓점 수의 두 배는 $${compared}\\times2=${compared * 2}$개이다. 실제 모서리는 $${e}$개이므로 ${bottom ? "주장이 맞다" : "꼭대기까지 두 배로 센 주장은 틀렸다"}.`,
      ],
      methods: [
        mark(
          `${edges ? "모서리를 두 묶음으로 나누어" : "꼭대기 한 개를 빼서"} 밑면의 변을 ${base}개로 구했다.`,
          "밑면과 꼭대기를 구별했으나 밑면의 변의 수를 구하지 못했다.",
          "밑면의 변마다 대응하는 꼭짓점과 옆 모서리를 표시해도 된다.",
          "전체 꼭짓점을 모두 밑면에 있는 것으로 보았다.",
        ),
        mark(
          `나머지 수도 ${other}개로 구하고 ${subject} 꼭짓점 수의 두 배인 $${compared}\\times2=${compared * 2}$와 실제 모서리 수를 비교했다.`,
          "다른 구성 요소의 수만 바르게 구했거나 주장에서 두 배로 세는 대상을 구별했다.",
          "두 배가 되는 수는 밑면의 꼭짓점 수라는 점을 설명해도 된다.",
          "꼭대기까지 밑면의 꼭짓점처럼 두 번 셌다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [kind, value, subject] = read(
      content,
      /^어떤 각뿔의 (모서리는|꼭짓점은) 모두 \$(\d{1,2})\$개이다\. 밑면의 변의 수를 어떻게 알 수 있는지 설명하고 각뿔의 이름을 쓰시오\. 모서리와 꼭짓점의 수를 각각 밝혀 모서리 수가 (전체|밑면의) 꼭짓점 수의 두 배라는 주장이 맞는지 설명하시오\.$/,
    );
    const edge = kind === "모서리는";
    const models = Array.from({ length: 10 }, (_, i) => {
      const sides = i + 3,
        vertices = new Set(["top"]),
        edges = new Set<string>();
      for (let j = 0; j < sides; j++) {
        vertices.add(String(j));
        edges.add(`${j}-${(j + 1) % sides}`);
        edges.add(`${j}-top`);
      }
      return { sides, v: vertices.size, e: edges.size };
    });
    const {
      sides: n,
      v,
      e,
    } = only(models.filter((m) => (edge ? m.e : m.v) === Number(value)));
    const count = subject === "전체" ? v : v - 1;
    return {
      answer: `${sino(n)}각뿔, 모서리 $${e}$개, 꼭짓점 $${v}$개, ${count + count === e ? "맞는" : "틀린"} 주장`,
      methods: [
        [edge ? `$${e}\\div2=${n}$` : `$${v}-1=${n}$`],
        [
          edge ? `$${n}+1=${v}$` : `$${n}\\times2=${e}$`,
          `$${count}\\times2=${count + count}$`,
        ],
      ],
    };
  },
});

const wheels = written({
  id: "reasoning-g6-foundation-wheels",
  grade: "초6",
  section: "2-5-2 원주와 지름 구하기",
  title: "더 많이 구른 바퀴가 더 멀리 갔을까",
  difficulty: "응용",
  insight:
    "반지름과 지름을 구별해 한 바퀴 거리를 구하고 회전 수만으로 거리를 비교할 수 없는 까닭을 밝힌다.",
  cases: variants((i, large) => {
    const r = 8 + i,
      d = 2 * r,
      small = d - (large ? 7 : 3);
    const wide = 3 * d,
      narrow = 3 * small;
    const gap = Math.abs(wide * 4 - narrow * 5);
    const side = large ? "빨간" : "파란";
    const diameter = `$${r}\\times2=${d}$`,
      first = `$${d}\\times3=${wide}$`,
      second = `$${small}\\times3=${narrow}$`;
    const a = `$${wide}\\times4=${wide * 4}$`,
      b = `$${narrow}\\times5=${narrow * 5}$`;
    return {
      parameters: { r, small },
      branch: large ? "larger-wheel" : "more-turns",
      content: `빨간 바퀴의 반지름은 $${r}\\,\\mathrm{cm}$, 파란 바퀴의 지름은 $${small}\\,\\mathrm{cm}$이다. 미끄러지지 않고 곧게 가는 동안 빨간 바퀴는 네 바퀴, 파란 바퀴는 다섯 바퀴 굴렀다. 원주율을 $3$으로 하여 두 바퀴의 원주와 이동 거리를 각각 구하시오. 회전 수만으로 비교할 수 없는 까닭을 설명하고 어느 쪽이 얼마나 더 멀리 갔는지 쓰시오.`,
      answer: `원주는 빨간 $${wide}\\,\\mathrm{cm}$, 파란 $${narrow}\\,\\mathrm{cm}$. 이동 거리는 빨간 $${wide * 4}\\,\\mathrm{cm}$, 파란 $${narrow * 5}\\,\\mathrm{cm}$. ${side} 바퀴가 $${gap}\\,\\mathrm{cm}$ 더 멀리 감.`,
      steps: [
        `길이를 센티미터 단위로 나타낸다. 빨간 바퀴의 지름은 반지름의 두 배이므로 ${diameter}이다.`,
        `지름에 원주율을 곱하면 빨간 바퀴의 원주는 ${first}, 파란 바퀴의 원주는 ${second}이다.`,
        "한 바퀴마다 원주만큼 간다. 두 원주가 달라 회전 수만으로는 이동 거리를 비교할 수 없다.",
        `빨간 바퀴가 간 거리는 ${a}이고 파란 바퀴가 간 거리는 ${b}이다.`,
        `두 거리의 차는 $${Math.max(wide * 4, narrow * 5)}-${Math.min(wide * 4, narrow * 5)}=${gap}$이므로 ${side} 바퀴 쪽이 $${gap}\\,\\mathrm{cm}$ 더 멀리 갔다.`,
      ],
      methods: [
        mark(
          `빨간 바퀴의 지름 ${diameter}과 두 원주 ${first}, ${second}을 구했다.`,
          "반지름을 지름으로 바꾸거나 한쪽 원주만 바르게 구했다.",
          "반지름에 원주율과 두 배를 차례로 곱해도 된다.",
          "반지름에 바로 원주율을 곱했다.",
        ),
        mark(
          `한 바퀴 거리가 다름을 설명하고 ${a}, ${b}로 두 거리를 비교했다.`,
          "이동 거리 한쪽만 구했거나 원주가 다른 점만 설명했다.",
          "두 원주를 각각 회전 수만큼 더하여 비교해도 된다.",
          "한 바퀴에 가는 거리를 고려하지 않았다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [r, d] = read(
      content,
      /^빨간 바퀴의 반지름은 \$(\d{1,2})\\,\\mathrm\{cm\}\$, 파란 바퀴의 지름은 \$(\d{1,2})\\,\\mathrm\{cm\}\$이다\. 미끄러지지 않고 곧게 가는 동안 빨간 바퀴는 네 바퀴, 파란 바퀴는 다섯 바퀴 굴렀다\. 원주율을 \$3\$으로 하여 두 바퀴의 원주와 이동 거리를 각각 구하시오\. 회전 수만으로 비교할 수 없는 까닭을 설명하고 어느 쪽이 얼마나 더 멀리 갔는지 쓰시오\.$/,
    ).map(Number);
    requireCondition(0 < d && d < 2 * r);
    const x = r + r,
      a = x + x + x,
      b = d + d + d;
    const redDistance = a + a + a + a;
    const blueDistance = b + b + b + b + b;
    const diff = redDistance - blueDistance;
    requireCondition(diff !== 0);
    return {
      answer: `원주는 빨간 $${a}\\,\\mathrm{cm}$, 파란 $${b}\\,\\mathrm{cm}$. 이동 거리는 빨간 $${redDistance}\\,\\mathrm{cm}$, 파란 $${blueDistance}\\,\\mathrm{cm}$. ${diff > 0 ? "빨간" : "파란"} 바퀴가 $${Math.abs(diff)}\\,\\mathrm{cm}$ 더 멀리 감.`,
      methods: [
        [`$${r}\\times2=${x}$`, `$${x}\\times3=${a}$`, `$${d}\\times3=${b}$`],
        [`$${a}\\times4=${redDistance}$`, `$${b}\\times5=${blueDistance}$`],
      ],
    };
  },
});

const join = written({
  id: "reasoning-g6-foundation-join",
  grade: "초6",
  section: "1-6-1 직육면체의 겉넓이 구하는 방법",
  title: "직육면체 두 개를 붙이는 면 선택하기",
  difficulty: "심화하",
  insight:
    "맞닿아 겉넓이에서 빠지는 두 면을 찾고 붙일 수 있는 세 방향을 빠짐없이 비교한다.",
  cases: variants((i, min) => {
    const a = 2 + (i % 4),
      b = 6 + i,
      c = 10 + 2 * i;
    const x = a * b,
      y = a * c,
      z = b * c,
      base = 2 * (x + y + z),
      hidden = min ? z : x;
    const result = base * 2 - 2 * hidden;
    const faces = `$${a}\\times${b}=${x}$, $${a}\\times${c}=${y}$, $${b}\\times${c}=${z}$`;
    const sum = `$2\\times(${x}+${y}+${z})=${base}$`;
    const calc = `$${base}\\times2-${hidden}\\times2=${result}$`;
    const side = min
      ? `$${b}\\,\\mathrm{cm}$, $${c}\\,\\mathrm{cm}$`
      : `$${a}\\,\\mathrm{cm}$, $${b}\\,\\mathrm{cm}$`;
    const target = min ? "작게" : "크게";
    return {
      parameters: { a, b, c, min },
      branch: min ? "minimum" : "maximum",
      content: `가로 $${a}\\,\\mathrm{cm}$, 세로 $${b}\\,\\mathrm{cm}$, 높이 $${c}\\,\\mathrm{cm}$인 똑같은 직육면체 두 개가 있다. 크기와 모양이 같은 면끼리 한 면 전체를 빈틈없이 붙인다. 가능한 면의 넓이를 모두 비교하여 겉넓이를 가장 ${target} 만들려면 어느 면을 붙여야 하는지 설명하시오. 붙이는 면의 두 변의 길이와 붙인 뒤의 겉넓이를 쓰고, 계산에서 빼는 면의 수도 설명하시오.`,
      answer: `두 변 ${side}, 겉넓이 $${result}\\,\\mathrm{cm}^2$`,
      steps: [
        "한 직육면체는 마주 보는 면의 넓이가 같으므로 서로 다른 세 종류의 면을 따지면 빠짐없다.",
        `넓이를 제곱센티미터 단위로 나타내면 세 종류의 면은 각각 ${faces}이다.`,
        `각 면이 두 개씩 있으므로 한 직육면체의 겉넓이는 ${sum}이다.`,
        "두 직육면체의 겉넓이를 더한 뒤 서로 맞닿아 보이지 않는 면을 한 개씩, 모두 두 개 뺀다.",
        `두 직육면체의 겉넓이의 합은 일정하다. 겉넓이를 가장 ${target} 만들려면 빼는 넓이가 가장 ${min ? "커야" : "작아야"} 하므로 가장 ${min ? "넓은" : "좁은"} 면을 붙인다. 그 넓이는 $${hidden}$이고 두 변의 길이는 ${side}이다.`,
        `붙인 뒤에는 ${calc}이므로 겉넓이는 $${result}\\,\\mathrm{cm}^2$이다.`,
      ],
      methods: [
        mark(
          `세 종류의 면 ${faces}을 빠짐없이 구하고 한 개의 겉넓이 ${sum}을 계산했다.`,
          "세 종류의 면을 구하거나 마주 보는 면을 두 번씩 세어 식을 세웠다.",
          "가로와 세로 방향을 바꾸어 면을 짝지어도 된다.",
          "서로 다른 세 면만 더했다.",
        ),
        mark(
          `맞닿는 두 면을 빼므로 가장 ${min ? "넓은" : "좁은"} 면인 $${hidden}$을 택해야 함을 설명했다.`,
          "가려지는 두 면을 구별하거나 원하는 크기의 면만 골랐다.",
          "붙여서 생기는 세 직육면체의 겉넓이를 일일이 비교해도 된다.",
          "맞닿은 면을 한쪽에서만 뺐다.",
        ),
        mark(
          `두 직육면체에서 맞닿는 부분을 뺀 ${calc}을 보였다.`,
          "두 배로 더하고 빼는 식은 맞지만 계산을 마치지 못했다.",
          "붙인 뒤 길이가 두 배가 된 모서리로 겉넓이를 새로 구해도 된다.",
          "직육면체 하나의 겉넓이에서 접한 두 면을 뺐다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [w, l, h, choice] = read(
      content,
      /^가로 \$(\d{1,2})\\,\\mathrm\{cm\}\$, 세로 \$(\d{1,2})\\,\\mathrm\{cm\}\$, 높이 \$(\d{1,2})\\,\\mathrm\{cm\}\$인 똑같은 직육면체 두 개가 있다\. 크기와 모양이 같은 면끼리 한 면 전체를 빈틈없이 붙인다\. 가능한 면의 넓이를 모두 비교하여 겉넓이를 가장 (작게|크게) 만들려면 어느 면을 붙여야 하는지 설명하시오\. 붙이는 면의 두 변의 길이와 붙인 뒤의 겉넓이를 쓰고, 계산에서 빼는 면의 수도 설명하시오\.$/,
    );
    const dims = [+w, +l, +h];
    requireCondition(+w > 0 && +w < +l && +l < +h);
    // Rebuild each combined cuboid. No contact-area subtraction.
    const surface = ([p, q, r]: number[]) =>
      p * q + q * r + r * p + p * q + q * r + r * p;
    const totals = dims.map((_, i) =>
      surface(dims.map((d, k) => (k === i ? d + d : d))),
    );
    const result =
      choice === "작게" ? Math.min(...totals) : Math.max(...totals);
    const [a, b] = dims.filter((_, i) => i !== totals.indexOf(result));
    const [x, y, z] = [+w * +l, +w * +h, +l * +h];
    return {
      answer: `두 변 $${a}\\,\\mathrm{cm}$, $${b}\\,\\mathrm{cm}$, 겉넓이 $${result}\\,\\mathrm{cm}^2$`,
      methods: [
        [
          `$${w}\\times${l}=${x}$`,
          `$${w}\\times${h}=${y}$`,
          `$${l}\\times${h}=${z}$`,
          `$2\\times(${x}+${y}+${z})=${surface(dims)}$`,
        ],
        [`$${a * b}$`, choice === "작게" ? "가장 넓은" : "가장 좁은"],
        [`$${surface(dims)}\\times2-${a * b}\\times2=${result}$`],
      ],
    };
  },
});

export const g6Foundations = [pyramid, wheels, join];
