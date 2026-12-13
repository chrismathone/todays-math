import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

// One group per distinct opening. A plate and a frame in the same group
// have both arms in common. Equal openings on different frames are allowed.
const records = [
  ["가 나·빨강 노랑 다 라·파랑", 1],
  ["가 나·빨강 다·노랑 라·파랑", 1],
  ["가 나·빨강 다·노랑 라 파랑", 1],
  ["가 나·빨강 다 노랑 라·파랑", 1],
  ["가 나 다·빨강·노랑 라·파랑", 1],
  ["가 나 빨강 다·노랑 라 마·파랑", 1],
  ["가 나·빨강 다·노랑 라 마·파랑", 2],
  ["가 나·빨강 다 라·노랑 마·파랑", 2],
  ["가 나·빨강·노랑 다 라·파랑 마·초록", 2],
  ["가 나·빨강 노랑 다·파랑 라 마·초록", 2],
  ["가 나·빨강 다·노랑·파랑 라 마·초록", 2],
  ["가 나·빨강 다·노랑 라·파랑 마 초록", 2],
] as const;
const frames = ["빨강", "노랑", "파랑", "초록"];
const fits = (orders: string[]) =>
  orders
    .sort()
    .map((s) => [...s].join("·"))
    .join(", ");

function make([report, touches]: (typeof records)[number]): ReasoningCase {
  const groups = report.split(" ");
  const plates = [...report.replace(/[^가나다라마]/g, "")];
  const windows = frames.filter((w) => report.includes(w));
  const sizes = windows.map((w) => groups.findIndex((s) => s.includes(w)));
  const equals = sizes.map((i) => plates.find((p) => groups[i].includes(p)));
  const smaller = sizes.map((i) =>
    plates.filter((p) => groups.findIndex((s) => s.includes(p)) < i),
  );
  const table = windows.map(
    (w, i) =>
      `${w} 틀보다 작은 본은 ${smaller[i].join("·")}이고 꼭 맞는 본은 ${equals[i] ? `${equals[i]}이다` : "없다"}.`,
  );
  const choices = equals.flatMap((p, i) => (p ? [i] : []));
  const matched =
    touches === 1
      ? choices.map((i) => [i])
      : choices.flatMap((i, k) => choices.slice(k + 1).map((j) => [i, j]));
  const work: string[] = [],
    answers: string[] = [];
  for (const set of matched) {
    const reserved = set.map((i) => equals[i]!);
    const start = `${set.map((i) => `${windows[i]} 틀에 ${equals[i]}`).join(", ")}${touches === 1 ? "만" : "를 각각"} 꼭 맞춘다.`;
    if (new Set(reserved).size !== reserved.length) {
      work.push(
        `${start} 이때는 본 ${reserved[0]}를 두 번 써야 하므로 불가능하다.`,
      );
      continue;
    }
    const rest = windows.flatMap((w, i) =>
      set.includes(i)
        ? []
        : [{ w, i, options: smaller[i].filter((p) => !reserved.includes(p)) }],
    );
    const empty = rest.find((r) => !r.options.length);
    if (empty) {
      work.push(
        `${start} ${empty.w} 틀보다 작은 본 ${smaller[empty.i].join("·")}를 이미 써서 이 틀을 채울 수 없다.`,
      );
      continue;
    }
    const options = rest
      .map((r) => `${r.w} 틀에는 ${r.options.join(" 또는 ")}`)
      .join(", ");
    const rows = rest
      .reduce<string[][]>(
        (rows, r) =>
          rows.flatMap((row) =>
            r.options
              .filter((p) => !row.includes(p))
              .map((p) => {
                const copy = row.slice();
                copy[r.i] = p;
                return copy;
              }),
          ),
        [equals.map((p, i) => (set.includes(i) ? p! : ""))],
      )
      .map((r) => r.join(""));
    const finish = rows.length
      ? `같은 본을 다시 쓰는 경우를 빼면 ${fits(rows)}만 남는다.`
      : `${rest.map((r) => r.w).join("·")} 틀에 서로 다른 본을 하나씩 놓을 수 없다.`;
    work.push(`${start} ${options}를 넣을 수 있다. ${finish}`);
    answers.push(...rows);
  }
  const answer = fits(answers);
  const first = answers[0];
  const checkRow = [...first].map(
    (p, i) =>
      `본 ${p}는 ${windows[i]} 틀${equals[i] === p ? "에 꼭 맞고" : "보다 작고"}`,
  );
  checkRow[checkRow.length - 1] = checkRow.at(-1)!.slice(0, -1) + "다.";
  const exact = choices
    .map((i) => `${windows[i]} 틀과 ${equals[i]}`)
    .join(", ");
  const sizesOnly = smaller
    .map((s, i) => `${windows[i]} ${s.join("·")}`)
    .join(", ");
  const capacities = smaller.map(
    (s, i) => s.length + Number(Boolean(equals[i])),
  );
  return {
    parameters: { groups, touches },
    branch: touches === 1 ? "한 곳만 꼭 맞음" : "두 곳에서 본을 나누어 씀",
    content: `각이 하나씩 그려진 본과 틀을 꼭짓점과 한 변이 겹치도록 같은 쪽으로 포갰다. 다른 변은 맞춘 변에 가까운 쪽부터 ${groups.join(", ")} 순서였다. 한 글자는 본을, 색 이름은 틀을 나타내며 같은 자리는 ‘·’로 묶었다.\n\n각 틀에 서로 다른 본을 하나씩 같은 방법으로 포갠다. 모든 본의 각이 틀 안에 들어가거나 꼭 맞아야 하며 두 변이 모두 겹치는 틀은 정확히 $${touches}$개여야 한다. ${windows.join("·")} 순서로 가능한 본의 배치를 모두 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `맞춘 변에서 덜 벌어진 본은 틀 안에 들어가고 더 벌어진 본은 밖으로 나간다. 같은 자리에 묶인 본과 틀만 두 변이 모두 겹친다.`,
      table.join(" "),
      `꼭 맞는 짝은 ${exact}이다. 이 중 ${touches}쌍을 고르면 나머지 틀에는 아직 쓰지 않은 본 중 그 틀보다 작은 것만 넣어야 한다.`,
      ...work,
      `예를 들어 ${[...first].join("·")}에서는 본이 모두 다르다. ${checkRow.join(", ")} 따라서 꼭 맞는 곳은 ${touches}곳이다. 나머지 배치도 고른 ${touches}곳을 제외하면 더 작은 본만 썼으므로 조건에 맞는다.`,
      `꼭 맞출 곳을 모두 나누어 살폈으므로 가능한 배치는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `벌어진 정도와 틀 안팎의 관계를 설명하고 ${exact}만 꼭 맞음을 밝혔다.`,
        `틀보다 작은 본을 ${sizesOnly}로 나누었으나 꼭 맞는 짝을 모두 찾지는 못했다.`,
        `본마다 들어갈 수 있는 틀을 표시하고 거꾸로 세어 각 틀에 들어가는 본이 차례로 ${capacities.map((x) => `${x}개`).join(", ")}임을 확인한 뒤 ${exact}의 짝을 구별했다.`,
        `틀보다 작은 본 ${sizesOnly}까지도 각 틀에 꼭 맞는다고 보았다.`,
      ),
      mark(
        `꼭 맞는 ${touches}쌍을 정하는 방법을 빠짐없이 나누고 이미 쓴 본은 다른 틀의 후보에서 뺐다.`,
        `${exact}에서 꼭 맞출 짝을 하나 찾았다.`,
        `빨강 틀부터 들어가는 본을 하나씩 쓰며 꼭 맞는 곳이 ${touches}곳을 넘거나 남은 틀을 다 써도 모자라는 경우를 지웠다.`,
        `꼭 맞출 수 있는 짝 ${exact}를 찾고도 한 본을 여러 틀에 동시에 쓸 수 있다고 했다.`,
      ),
      mark(
        `${answers.length}가지 배치에서 본이 겹치지 않고 꼭 맞는 틀이 각각 ${touches}개임을 보였다.`,
        `${[...first].join("·")}에서 꼭 맞는 틀을 확인했다.`,
        `본을 서로 다르게 늘어놓은 뒤 밖으로 나가는 본이 있는 줄을 지우고 꼭 맞는 곳이 ${touches}개인 줄만 남겼다.`,
        `한 가지 배치 ${fits([first])}를 찾은 뒤 더는 다른 배치가 없다고 했다.`,
      ),
    ],
  };
}
export const stencils: ReasoningFamily = {
  id: "reasoning-g4-motion-stencils",
  grade: "초4",
  section: "1-2-1 각의 크기 비교하기",
  difficulty: "심화상",
  title: "색깔별 틀에 놓는 본",
  insight:
    "포갰을 때 꼭 맞는 경우와 안쪽에 있는 경우를 가려야 한다. 꼭 맞는 짝을 어디에 쓰는지에 따라 다른 틀에 넣을 수 있는 작은 본도 달라진다.",
  cases: records.map(make),
  solve(content, figure) {
    const [record, count, order] = read(
      content,
      /^각이 하나씩 그려진 본과 틀을 꼭짓점과 한 변이 겹치도록 같은 쪽으로 포갰다\. 다른 변은 맞춘 변에 가까운 쪽부터 ([가나다라마빨강노랑파초록·, ]{8,45}) 순서였다\. 한 글자는 본을, 색 이름은 틀을 나타내며 같은 자리는 ‘·’로 묶었다\.\n\n각 틀에 서로 다른 본을 하나씩 같은 방법으로 포갠다\. 모든 본의 각이 틀 안에 들어가거나 꼭 맞아야 하며 두 변이 모두 겹치는 틀은 정확히 \$([12])\$개여야 한다\. (빨강·노랑·파랑(?:·초록)?) 순서로 가능한 본의 배치를 모두 쓰고 이유를 설명하시오\.$/,
      figure,
    );
    const windows = order.split("·");
    const places = new Map<string, number>();
    for (const [position, group] of record.split(", ").entries()) {
      const tokens = group.split("·");
      check(tokens.filter((x) => x.length === 1).length <= 1);
      for (const token of tokens) {
        check(
          !places.has(token) &&
            (/^[가나다라마]$/.test(token) || windows.includes(token)),
        );
        places.set(token, position);
      }
    }
    const plates = [...places.keys()].filter((p) => p.length === 1);
    check(
      ["가나다라", "가나다라마"].includes(plates.slice().sort().join("")) &&
        windows.every((w) => places.has(w)),
    );
    const out: string[] = [];
    function visit(row: string) {
      if (row.length === windows.length) {
        const gaps = windows.map(
          (w, i) => places.get(w)! - places.get(row[i])!,
        );
        if (
          gaps.every((x) => x >= 0) &&
          gaps.filter((x) => x === 0).length === +count
        )
          out.push(row);
      } else for (const p of plates) if (!row.includes(p)) visit(row + p);
    }
    visit("");
    check(out.length);
    return fits(out);
  },
};
