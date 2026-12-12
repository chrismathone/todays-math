import type { ReasoningCase } from "../types";
import { list, mark, read, roots } from "./shared";

// The chains 2,4,16,(256) and 3,9,(81) are precisely the overlapping
// positive pairs here. A negative partner of the last square can turn
// a previous one-cell saving into an extra mandatory deletion.
const intervals = [
  [3, 32],
  [5, 50],
  [3, 78],
  [6, 91],
  [10, 102],
  [2, 132],
  [7, 159],
  [12, 183],
  [14, 229],
  [6, 277],
  [11, 315],
  [19, 394],
] as const;

function make([negative, positive]: (typeof intervals)[number]): ReasoningCase {
  const k = Math.floor(Math.sqrt(positive));
  const long = k >= 16,
    second = k >= 9;
  const ordinary = Array.from({ length: k - 1 }, (_, i) => i + 2).filter(
    (t) => ![2, 4, 16].includes(t) && (!second || ![3, 9].includes(t)),
  );
  const last = long ? 16 : 4;
  const extra2 = negative >= last,
    extra3 = second && negative >= 9;
  const more = Number(extra2) + Number(extra3);
  const first = ordinary.length + (long ? 2 : 1) + Number(second);
  const both = first + 1 + more;
  const answer = `바꾸기 전 $${first}$칸, 바꾼 뒤 $${both}$칸`;
  const range = `$-${negative}$부터 $-1$까지와 $1$부터 $${positive}$까지`;
  const powers = second ? (long ? "$4,9,16$" : "$4,9$") : "$4$";
  const overlap2 = long
    ? `$2,4,16,256$에서는 $(2,4)$와 $(16,256)$이 겹치지 않아 두 칸 이상 지워야 한다. $4,16$을 지우면 가운데 짝 $(4,16)$도 끊긴다.`
    : `$2,4,16$에서는 $(2,4)$와 $(4,16)$이 겹친다. 적어도 한 칸이 필요하고 $4$ 하나로 두 짝을 끊는다.`;
  const negative2 = extra2
    ? long
      ? `$-4,-16$이 모두 있으므로 $(2,4)$, $(-4,16)$, $(-16,256)$은 서로 겹치지 않는다. 세 칸이 필요하고 $4,16,256$을 지우면 충분하다.`
      : `$-4$가 있으므로 $(2,4)$와 $(-4,16)$은 겹치지 않는다. 두 칸이 필요하고 $4,16$을 지우면 충분하다.`
    : long
      ? `$-16<-${negative}$이므로 $256$과 짝이 되는 수는 $16$뿐이다. $4,16$ 두 칸을 지우면 음수 쪽의 짝도 모두 끊긴다.`
      : `$-4<-${negative}$이므로 $16$과 짝이 되는 수는 $4$뿐이다. $4$만 지워도 $-2$와의 짝까지 끊긴다.`;
  const negative3 = extra3
    ? `$-9$도 있어 $(3,9)$와 $(-9,81)$은 겹치지 않는다. 두 칸이 필요하고 $9,81$을 지우면 충분하다.`
    : `$-9<-${negative}$이므로 $81$과 짝이 되는 수는 $9$뿐이다. $9$를 지우면 이 부분은 한 칸으로 충분하다.`;
  return {
    parameters: { lower: -negative, upper: positive },
    branch:
      more === 2
        ? "두 곳에서 한 칸씩 더 지움"
        : more
          ? "한 곳에서 한 칸 더 지움"
          : "음의 일과 일에서만 한 칸 더 지움",
    content: `${range}의 정수를 한 칸에 하나씩 적었다. 양수 $a$를 남기면 다른 칸에 ‘제곱근 $a$’가 가리키는 수를 하나도 남길 수 없다. 따옴표 안을 ‘$a$의 제곱근’으로 바꾸기 전과 바꾼 뒤 각각 지워야 할 칸의 최소 개수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `칸에 적힌 수는 정수이므로 양수 $a$가 제곱수일 때만 짝이 생긴다. $${k}^2=${k * k}\\le ${positive}$이고 $${k + 1}^2=${(k + 1) ** 2}>${positive}$이므로 $a=t^2$일 때 $1\\le t\\le ${k}$인 자연수만 살핀다.`,
      `‘제곱근 $a$’는 $t$ 하나이다. $t=1$이면 자기 칸이므로 지울 필요가 없다. $t\\ge2$에서는 $(t,t^2)$ 중 적어도 하나를 지워야 한다.`,
      `두 짝이 한 칸을 같이 쓰려면 한 짝의 큰 수가 다른 짝의 작은 수여야 한다. $2$부터 $${k}$까지의 제곱수는 ${powers}뿐이므로 겹치는 곳은 여기서만 생긴다.`,
      overlap2,
      ...(second
        ? [
            `$3,9,81$에서는 $(3,9)$와 $(9,81)$이 겹친다. $9$ 한 칸을 지우는 것이 최소이다.`,
          ]
        : []),
      `나머지 $t$는 ${list(ordinary)}이다. 이 $${ordinary.length}$쌍은 서로 겹치지 않고 앞의 짝들과도 겹치지 않아 한 칸씩 지워야 한다. 각 $t^2$을 지우면 된다.`,
      `따라서 바꾸기 전에는 적어도 $${ordinary.length}+${long ? 2 : 1}${second ? "+1" : ""}=${first}$칸이 필요하고 위와 같이 지우면 충분하다.`,
      `‘$a$의 제곱근’은 $\\pm t$이므로 $t\\le ${negative}$이면 $(-t,t^2)$도 끊어야 한다. $(-1,1)$에서도 한 칸은 지워야 하므로 $1$을 지운다. 서로 겹치지 않던 $${ordinary.length}$쌍에서는 이미 $t^2$을 지웠으므로 더 지울 필요가 없다.`,
      negative2,
      ...(second ? [negative3] : []),
      `각 부분은 서로 다른 칸만 쓴다. 바꾼 뒤에는 $${ordinary.length}+1+${Number(long) + 1 + Number(extra2)}${second ? "+" + (1 + Number(extra3)) : ""}=${both}$칸이 꼭 필요하며 제시한 칸을 지우면 금지된 짝이 남지 않는다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${k * k}$과 $${(k + 1) ** 2}$을 비교하여 가능한 $t$와 두 규칙의 짝을 구분했다.`,
        `$t^2\\le ${positive}$이어야 함을 썼다.`,
        `각 정수를 제곱하여 $${positive}$ 이하인 경우에만 원래 수와 짝지었다.`,
        `‘제곱근 $${k * k}$’가 $-${k}$도 가리킨다고 보았다.`,
      ),
      mark(
        `공통으로 쓰는 칸이 ${powers}임을 밝히고 따로 지워야 하는 $${ordinary.length}$쌍을 셌다.`,
        `$4$가 $(2,4)$와 $(4,16)$에 함께 들어감을 확인했다.`,
        `$2$부터 각 수를 거듭 제곱하여 $${positive}$을 넘을 때까지 한 줄로 연결했다.`,
        `$${k - 1}$쌍이 모두 겹치지 않는다고 보았다.`,
      ),
      mark(
        `$-${negative}$에서 끊기는 음수 쪽의 짝과 $(-1,1)$을 반영해 꼭 지워야 할 수를 보였다.`,
        `두 번째 규칙에서는 $(-1,1)$도 동시에 남길 수 없음을 밝혔다.`,
        `한 짝에만 들어가는 수를 찾아 그 짝을 뽑고 두 수가 들어간 다른 짝을 지우며 셌다.`,
        `$-${last}$이 ${extra2 ? "없다" : "있다"}고 보고 필요한 칸을 잘못 셌다.`,
      ),
      mark(
        `$${first}$칸과 $${both}$칸을 실제로 지우는 방법으로 두 최솟값을 증명했다.`,
        `첫 규칙에서 $${first}$칸을 지우는 예를 제시했다.`,
        `각각 $${negative + positive - first}$칸과 $${negative + positive - both}$칸을 남기는 방법으로 확인했다.`,
        `$${both}$칸을 지우는 예만 들고 더 적게 지울 수 없다는 근거를 생략했다.`,
      ),
    ],
  };
}

export const forbiddenRoots = roots({
  id: "reasoning-m3-forbidden-roots",
  title: "제곱근을 읽는 두 방식에 따라 달라지는 최소 삭제 수",
  difficulty: "심화상",
  insight:
    "두 표현에 따라 금지된 짝을 따로 만들고, 서로 겹치지 않는 짝으로 필요한 칸 수를 증명한 뒤 실제 삭제로 확인해야 한다.",
  cases: intervals.map(make),
  solve(line) {
    const [left, right] = read(
      line,
      /^\$-([1-9]\d?)\$부터 \$-1\$까지와 \$1\$부터 \$([1-9]\d{0,2})\$까지의 정수를 한 칸에 하나씩 적었다\. 양수 \$a\$를 남기면 다른 칸에 ‘제곱근 \$a\$’가 가리키는 수를 하나도 남길 수 없다\. 따옴표 안을 ‘\$a\$의 제곱근’으로 바꾸기 전과 바꾼 뒤 각각 지워야 할 칸의 최소 개수를 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const minimum = (both: boolean) => {
      // Generate all forbidden edges from the printed integers. Squaring
      // has one parent and increases magnitude except at ±1, so deleting
      // the self-pair leaves trees. Compare keeping vs deleting each node.
      const graph = new Map<number, number[]>();
      for (let v = -left; v <= right; v++) {
        if (v === 0 || v === 1 || (!both && v < 0) || v * v > right) continue;
        graph.set(v, [...(graph.get(v) ?? []), v * v]);
        graph.set(v * v, [...(graph.get(v * v) ?? []), v]);
      }
      const seen = new Set<number>();
      function cost(v: number): [number, number] {
        seen.add(v);
        let keep = 0,
          drop = 1;
        for (const next of graph.get(v)!) {
          if (seen.has(next)) continue;
          const [k, d] = cost(next);
          keep += d;
          drop += Math.min(k, d);
        }
        return [keep, drop];
      }
      let result = 0;
      for (const v of graph.keys())
        if (!seen.has(v)) result += Math.min(...cost(v));
      return result;
    };
    return `바꾸기 전 $${minimum(false)}$칸, 바꾼 뒤 $${minimum(true)}$칸`;
  },
});
