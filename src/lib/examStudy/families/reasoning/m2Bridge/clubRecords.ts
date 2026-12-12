import type { ReasoningCase } from "../types";
import { advanced, mark, read, tuples } from "./common";

const memberships = [
  [11, 6, 7, "역할", "정확", 20],
  [12, 6, 8, "역할", "이상", 40],
  [13, 6, 9, "역할", "이하", 33],
  [14, 6, 10, "역할", "사이", 36, 44],
  [14, 7, 10, "이름", "정확", 42],
  [15, 10, 11, "이름", "이상", 69],
  [12, 8, 6, "이름", "이하", 27],
  [11, 7, 6, "이름", "사이", 24, 25],
  [16, 6, 12, "한 명", "정확", 36],
  [13, 7, 9, "한 명", "이상", 30],
  [15, 7, 11, "한 명", "이하", 36],
  [16, 8, 12, "한 명", "사이", 42, 48],
] as const;
const intro =
  "이 학급에서 합창부 대표와 연극부 대표로 서로 다른 학생을 각 부에서 한 명씩 뽑는다";
const definition = "두 부에 모두 가입한 학생을 공통 부원이라 한다";
const rules = {
  역할: "공통 부원이 적어도 한 명 뽑혀야 하며, 같은 두 학생이라도 맡은 부가 바뀌면 다른 기록이다",
  이름: "공통 부원이 적어도 한 명 뽑혀야 하며, 같은 두 학생이면 맡은 부가 바뀌어도 한 기록이다",
  "한 명":
    "뽑힌 두 학생 중 정확히 한 명만 공통 부원이어야 하며, 두 학생의 이름을 기록한다",
};
const ask =
  "가능한 (공통 부원 수, 어느 부에도 가입하지 않은 학생 수)를 모두 구하고, 각 경우가 실제로 가능하며 다른 경우가 없는 이유를 설명하시오";

function make([
  n,
  a,
  b,
  kind,
  relation,
  l,
  h,
]: (typeof memberships)[number]): ReasoningCase {
  const criterion =
    relation === "정확"
      ? `정확히 $${l}$가지이다`
      : relation === "사이"
        ? `$${l}$가지 이상 $${h}$가지 이하이다`
        : `$${l}$가지 ${relation}이다`;
  const low = a + b - n,
    high = Math.min(a, b);
  const single = kind === "한 명",
    unordered = kind === "이름";
  const adjustment = single
    ? `공통 부원이 둘인 경우는 아예 허용하지 않는다. 이 경우는 두 목록에 모두 들어갔으므로 $x(x-1)$을 두 번 뺀다. 한 명만 공통 부원이면 나머지 한 명의 소속이 정해져 있어 같은 두 이름을 다르게 배정할 수 없다.`
    : unordered
      ? `두 목록을 더할 때 같은 배정이 두 번 들어가므로 $x(x-1)$을 한 번 뺀다. 그래도 공통 부원 두 명은 서로 맡은 부를 바꾼 두 배정이 한 기록이 된다. 두 배정을 한 쌍으로 묶어 $x(x-1)\\div2$를 더 뺀다. 공통 부원이 한 명뿐이면 다른 한 명의 소속이 정해져 있어 이렇게 겹치지 않는다.`
      : `두 목록을 더하면 같은 배정이 두 번 들어가므로 $x(x-1)$을 한 번 뺀다. 공통 부원끼리 맡은 부를 바꾸면 다른 배정이므로 더 빼지 않는다.`;
  const candidates = Array.from({ length: high - low + 1 }, (_, index) => {
    const x = low + index,
      u = a - x,
      v = b - x,
      neither = n - a - b + x;
    const first = x * (b - 1),
      last = x * (a - 1),
      both = x * (x - 1);
    const total =
      first + last - both - (single ? both : unordered ? both / 2 : 0);
    const works =
      relation === "정확"
        ? total === l
        : relation === "이상"
          ? total >= l
          : relation === "이하"
            ? total <= l
            : total >= l && total <= h!;
    const calculation = `$x=${x}$이면 두 목록은 $${x}\\times${b - 1}=${first}$가지, $${x}\\times${a - 1}=${last}$가지이고 공통인 배정은 $${x}\\times${x - 1}=${both}$가지이다. 기록은 $${first}+${last}-${both}${single ? `-${both}` : unordered ? `-${both}\\div2` : ""}=${total}$가지이므로 조건에 ${works ? "맞는다" : "맞지 않는다"}.`;
    const shared = single
      ? ""
      : unordered
        ? `+${x}\\times${x - 1}\\div2`
        : `+${x}\\times${x - 1}`;
    const check = `$x=${x}$이면 합창부에만 $${a}-${x}=${u}$명, 연극부에만 $${b}-${x}=${v}$명, 어느 부에도 없는 학생은 $${x}-${low}=${neither}$명이다. 이 세 무리와 공통 부원을 합하면 $${u}+${v}+${neither}+${x}=${n}$명이다. 공통 부원 한 명과 한 부에만 가입한 한 명을 짝짓는 경우${single ? "만 세면" : "와 둘 다 공통 부원인 경우를 따로 더하면"} $${x}\\times(${u}+${v})${shared}=${total}$가지로 맞는다.`;
    return { x, neither, works, total, both, calculation, check };
  });
  const valid = candidates.filter((c) => c.works);
  const bad = candidates.find((c) => !c.works)!;
  const answer = tuples(valid.map((o) => [o.x, o.neither]));
  return {
    parameters: {
      n,
      a,
      b,
      kind,
      relation,
      bounds: h === undefined ? [l] : [l, h],
    },
    branch: single
      ? "두 목록에서 공통인 배정을 모두 제외"
      : unordered
        ? "부를 바꾼 두 배정을 한 기록으로"
        : "공통인 배정만 한 번 제외",
    content: `한 학급 학생 $${n}$명 중 합창부원은 $${a}$명, 연극부원은 $${b}$명이다. ${intro}. ${definition}. ${rules[kind]}. 가능한 기록은 ${criterion}. ${ask}.`,
    answer,
    steps: [
      `공통 부원 수를 $x$라 하면 두 부의 인원 합에는 공통 부원이 두 번 들어 있다. 적어도 한 부에 가입한 학생은 $${a}+${b}-x=${a + b}-x$명이므로 $${a + b}-x\\le ${n}$에서 $x\\ge ${a + b}-${n}=${low}$이다.`,
      `공통 부원 수는 어느 부의 인원보다도 많을 수 없어서 $x\\le ${high}$이다. 어느 부에도 가입하지 않은 학생 수는 $${n}-(${a + b}-x)=x-${low}$이다. 그러므로 $${low}$부터 $${high}$까지의 정수만 조사하면 된다.`,
      `먼저 두 대표가 맡을 부를 구별해 센다. 합창부 대표를 공통 부원으로 뽑는 방법은 $x$가지이고 그 학생을 제외한 연극부원은 항상 $${b}-1=${b - 1}$명이다. 이 목록에는 $${b - 1}x$가지 배정이 있다. 연극부 대표를 공통 부원으로 뽑는 목록도 같은 원리로 $x\\times(${a}-1)=${a - 1}x$가지이다.`,
      `두 목록에 공통인 것은 두 대표가 모두 공통 부원인 배정이다. 합창부 대표를 고른 뒤 같은 학생을 다시 고를 수 없으므로 $x(x-1)$가지이다. ${adjustment}`,
      ...candidates.map((o) => o.calculation),
      `남은 경우마다 학급 학생을 두 부에 모두 가입한 학생, 합창부에만 가입한 학생, 연극부에만 가입한 학생, 어느 부에도 가입하지 않은 학생으로 나눈다. 네 인원수가 모두 음이 아닌 정수이고 합이 학급 인원과 같으면 실제 명단을 만들 수 있다.`,
      ...valid.map((o) => o.check),
      `학급 인원으로 가능한 모든 정수를 조사했고 조건에 맞는 부원 명단도 만들 수 있으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공통 부원을 한 번 빼야 하므로 $${low}\\le x\\le ${high}$이고 두 부 밖의 인원이 $x-${low}$명임을 구했다.`,
        `적어도 한 부에 가입한 인원이 $${a + b}-x$명임을 구했다.`,
        `어느 부에도 속하지 않은 인원을 $z$명으로 놓고 각 부에만 속하는 학생 수가 음수가 되지 않는 범위에서 $x=z+${low}$를 얻었다.`,
        `공통 부원이 $${low - 1}$명일 때 가입한 학생이 $${n + 1}$명이 되어 학급 인원을 넘는다는 점을 놓쳤다.`,
      ),
      mark(
        `두 목록의 배정 수 $${b - 1}x$, $${a - 1}x$에서 공통인 배정 $x(x-1)$을 ${single ? "두 번 제외했다." : unordered ? "한 번 빼고 부를 맞바꾼 기록도 한 쌍에 하나씩 뺐다." : "한 번만 제외했다."}`,
        `공통 부원 한 명을 먼저 합창부 대표로 정하면 연극부 대표는 $${b - 1}$가지임을 보였다.`,
        `각 부에만 가입한 학생은 $${a}-x$, $${b}-x$명이므로 공통 부원 한 명만 뽑는 수를 $x(${a + b}-2x)$로 구하고 ${single ? "그 밖의 경우는 제외했다." : unordered ? "공통 부원 두 명을 고르는 수를 순서 없이 더했다." : "공통 부원 두 명을 역할별로 고르는 수를 더했다."}`,
        `공통 부원이 $${valid[0].x}$명일 때 두 목록에 동시에 들어가는 $${valid[0].both}$가지 배정을 고려하지 않고 두 수를 더했다.`,
      ),
      mark(
        `모든 후보의 기록 수를 비교하여 ${answer}만 남기고 각 경우에 $${n}$명을 배정해 성립함을 보였다.`,
        `공통 부원이 $${valid[0].x}$명일 때 기록이 $${valid[0].total}$가지임을 바르게 확인했다.`,
        `공통 부원부터 두 명단에 적고 남은 자리는 서로 다른 학생으로 채운 뒤 대표 이름을 실제로 짝지어 기록 수가 ${criterion.replace("이다", "")}인 경우만 골랐다.`,
        `공통 부원이 $${bad.x}$명일 때 기록이 $${bad.total}$가지인데도 이 경우를 답에 넣었다.`,
      ),
    ],
  };
}

export const clubRecords = advanced({
  id: "reasoning-m2-bridge-club-records",
  section: "경우의 수",
  title: "두 동아리의 대표 선출 기록으로 공통 부원 수 찾기",
  insight:
    "소속이 겹치는 학생 수로 후보 범위를 좁히고 같은 사람을 두 번 뽑는 경우와 두 사람이 맡은 부를 바꾸는 경우를 구별한다. 같은 기록 수라도 공통 부원 수가 다를 수 있으므로 실제 명단을 만들 수 있는지도 확인한다.",
  cases: memberships.map(make),
  solve(content, figure) {
    const [counts, , , [condition], [rule]] = read(
      content,
      figure,
      /한 학급 학생 \$([1-9]\d?)\$명 중 합창부원은 \$([1-9]\d?)\$명, 연극부원은 \$([1-9]\d?)\$명이다/,
      intro,
      definition,
      /(공통 부원이 적어도 한 명 뽑혀야 하며, 같은 두 학생이라도 맡은 부가 바뀌면 다른 기록이다|공통 부원이 적어도 한 명 뽑혀야 하며, 같은 두 학생이면 맡은 부가 바뀌어도 한 기록이다|뽑힌 두 학생 중 정확히 한 명만 공통 부원이어야 하며, 두 학생의 이름을 기록한다)/,
      /가능한 기록은 (정확히 \$[1-9]\d{0,3}\$가지|\$[1-9]\d{0,3}\$가지 (?:이상 \$[1-9]\d{0,3}\$가지 이하|이상|이하))이다/,
      ask,
    );
    const [n, a, b] = counts.map(Number);
    const [lo, hi] = rule.match(/\d+/g)!.map(Number);
    const ordered = condition.includes("다른 기록"),
      single = condition.includes("한 명만");
    const found = [];
    // Construct two actual rosters and use identities of students as keys.
    for (let shared = 0; shared <= Math.min(a, b); shared++) {
      const choir = Array.from({ length: a }, (_, i) => i);
      const play = Array.from({ length: b }, (_, i) =>
        i < shared ? i : a + i - shared,
      );
      const size = new Set([...choir, ...play]).size;
      if (size > n) continue;
      const records = new Set<string>();
      for (const x of choir)
        for (const y of play) {
          if (x === y) continue;
          const both = Number(x < shared) + Number(y < shared);
          if (single ? both !== 1 : !both) continue;
          records.add(ordered || x < y ? `${x}/${y}` : `${y}/${x}`);
        }
      const count = records.size;
      if (
        hi
          ? count >= lo && count <= hi
          : rule.includes("정확히")
            ? count === lo
            : rule.includes("이상")
              ? count >= lo
              : count <= lo
      )
        found.push([shared, n - size]);
    }
    if (!found.length) throw Error("기록에 맞는 두 명단을 만들 수 없습니다.");
    return tuples(found);
  },
});
