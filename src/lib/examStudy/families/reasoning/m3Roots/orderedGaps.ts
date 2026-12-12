import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { mark, pairs, read, roots } from "./shared";

// All ratios are distinct even after scaling. The equal-gap row tests
// that the middle term cannot stand for the square root of a positive b.
const settings = [
  [2, 1, 2],
  [3, 1, 1],
  [3, 2, 2],
  [4, 3, 1],
  [5, 2, 1],
  [5, 3, 2],
  [1, 1, 4],
  [1, 3, 2],
  [2, 3, 1],
  [2, 5, 2],
  [3, 4, 2],
  [4, 5, 1],
] as const;

function make([left, right, scale]: (typeof settings)[number]): ReasoningCase {
  const p = 2 * left * scale,
    q = 2 * right * scale,
    width = p + q;
  const small = p / 2,
    large = width / 2;
  const outer = small + q,
    inner = p - large;
  const hits = [[-small, small, outer]];
  if (inner > 0) hits.push([-large, inner, large]);
  const answer = pairs(hits);
  const confirm = (r: number, s: number, m: number, h: number) =>
    `$(a,b)=(${r * r},${s * s})$이면 $${r}^2=${r * r}$, $${s}^2=${s * s}$이므로 세 수는 차례로 $-${r},${m},${h}$이다. 간격은 $${m}-(-${r})=${p}$, $${h}-${m}=${q}$이다.`;
  return {
    parameters: { width, left, right },
    branch:
      inner > 0
        ? "양의 제곱근의 두 자리"
        : inner === 0
          ? "가운데가 영이 되어 제외"
          : "가운데가 음수가 되어 제외",
    content: `양수 $a,b$에 대하여 ‘$a$의 제곱근’과 ‘제곱근 $b$’가 나타내는 세 수를 작은 것부터 적었다. 양 끝 수의 차는 $${width}$이고 왼쪽 간격과 오른쪽 간격의 비는 $${left}:${right}$이다. 가능한 세 수를 작은 순서대로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `‘$a$의 제곱근’은 $-\\sqrt{a}$와 $\\sqrt{a}$를 모두 뜻하지만 ‘제곱근 $b$’는 $\\sqrt{b}$ 하나만 뜻한다. $r=\\sqrt{a}$, $s=\\sqrt{b}$로 놓으면 $r,s$는 양수이다.`,
      `음수는 $-r$ 하나이므로 맨 왼쪽은 $-r$이다. 두 간격의 비가 $${left}:${right}$이므로 같은 자리에 놓이는 수는 없고, $-r$과 절댓값이 같은 $r$은 가운데나 맨 오른쪽에 있다.`,
      `두 간격의 합은 $${width}$이다. 비의 한 단위는 $${width}\\div(${left}+${right})=${2 * scale}$이므로 왼쪽 간격은 $${2 * scale}\\times ${left}=${p}$, 오른쪽 간격은 $${2 * scale}\\times ${right}=${q}$이다.`,
      `$r$이 가운데이면 $r-(-r)=2r=${p}$이므로 $r=${p}\\div 2=${small}$이다. 맨 오른쪽 수는 $s=${small}+${q}=${outer}$이므로 $s>r$이다.`,
      `$r$이 맨 오른쪽이면 $2r=${width}$에서 $r=${width}\\div 2=${large}$이다. 이때 가운데 수는 $s=-${large}+${p}=${inner}$이다.`,
      inner > 0
        ? `$0<${inner}<${large}$이므로 이 순서도 가능하다. 각 경우에 $a=r^2$, $b=s^2$로 원래 수를 구한다.`
        : `$s=${inner}$이면 ${inner === 0 ? "$b=0$이 되어 $b>0$에" : "양수의 양의 제곱근이 음수가 되어 $s>0$에"} 어긋난다. 따라서 $r=${small}$일 때만 $a=r^2$, $b=s^2$를 구한다.`,
      confirm(small, outer, small, outer),
      ...(inner > 0 ? [confirm(large, inner, inner, large)] : []),
      `실제로 $${p}+${q}=${width}$이고 $${p}:${q}=${left}:${right}$이다. 따라서 세 수의 가능한 나열은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `음수는 $-r$ 하나임을 밝히고 간격을 차례로 $${p}$, $${q}$로 구했다.`,
        `‘제곱근 $b$’가 양수 하나를 가리킨다고 설명했다.`,
        `작은 수를 $w$라 하고 나머지를 $w+${p}$, $w+${width}$로 썼다.`,
        `‘제곱근 $b$’에 $-\\sqrt{b}$까지 포함해 네 수를 적었다.`,
      ),
      mark(
        `$r$의 자리에 따라 $2r=${p}$와 $2r=${width}$를 모두 조사했다.`,
        `$r=${small}$일 때 $s=${outer}$을 얻었다.`,
        `왼쪽 수와 합이 $0$인 수를 찾아 양 끝의 중간과 왼쪽 간격의 중간을 비교했다.`,
        `양 끝의 합이 항상 $0$이라고 보고 $2r=${width}$만 세워 $r=${small}$을 놓쳤다.`,
      ),
      mark(
        `$s=${inner}$일 때의 부호를 확인하고 가능한 짝을 제곱과 간격으로 검산했다.`,
        `$a=${small * small}$일 때 두 간격을 확인했다.`,
        `$-r$에서 오른쪽으로 $${p}$, $${width}$만큼 간 두 수가 모두 양수인지 확인했다.`,
        inner > 0
          ? `$s=${inner}$도 양수인데 이 경우를 놓쳤다.`
          : `$s=${inner}$도 양의 제곱근으로 받아들였다.`,
      ),
    ],
  };
}

export const orderedGaps = roots({
  id: "reasoning-m3-ordered-gaps",
  title: "세 수의 간격으로 두 가지 제곱근 표현 구별하기",
  difficulty: "심화중",
  insight:
    "부호가 반대인 두 수가 어느 자리에 있는지 나누고 나머지 수가 양의 제곱근일 수 있는지 따져야 한다.",
  cases: settings.map(make),
  solve(line) {
    const [width, l, r] = read(
      line,
      /^양수 \$a,b\$에 대하여 ‘\$a\$의 제곱근’과 ‘제곱근 \$b\$’가 나타내는 세 수를 작은 것부터 적었다\. 양 끝 수의 차는 \$([1-9]\d?)\$이고 왼쪽 간격과 오른쪽 간격의 비는 \$([1-9]\d?):([1-9]\d?)\$이다\. 가능한 세 수를 작은 순서대로 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Place three points in relative units. Try every centre of symmetry,
    // including the two rightmost points, before scaling back exactly.
    const pos = [0, l, l + r],
      denominator = 2 * (l + r);
    const values = [];
    for (let i = 0; i < 3; i++)
      for (let j = i + 1; j < 3; j++) {
        const other = 2 * pos[3 - i - j] - pos[i] - pos[j];
        if (other <= 0) continue;
        const coordinates = pos.map(
          (value) => width * (2 * value - pos[i] - pos[j]),
        );
        const entries = coordinates.map(
          (value) =>
            (value < 0 ? "-" : "") + fraction(Math.abs(value), denominator),
        );
        values.push(`$(${entries.join(",")})$`);
      }
    return values.join(", ");
  },
});
