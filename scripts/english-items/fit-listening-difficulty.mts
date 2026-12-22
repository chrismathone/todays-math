/**
 * 듣기 난이도 어림(`src/lib/english/items/difficulty.ts`)의 상수를 뽑는다 — 하 · 중 · 상을 정해 놓고 지은 기출 변형 1,440문항에서.
 * 파일만 읽는다(DB · 모델 없음). 회차 하나씩 빼고 맞혀 본 비율도 같이 찍는다.
 *
 *   npx tsx --conditions=react-server scripts/english-items/fit-listening-difficulty.mts [변형 폴더]
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

async function load<T>(module: Promise<T>): Promise<T> {
  const loaded = (await module) as T & { default?: T };
  return loaded.default && typeof loaded.default === "object"
    ? { ...loaded.default, ...loaded }
    : loaded;
}
const { practiceItemDrafts } = await load(import("@/lib/english/items/draft"));
const { listeningPracticeSetSchema } = await load(
  import("@/contracts/listeningPractice.contract"),
);

const LEVELS = ["low", "mid", "high"] as const;
type Row = { grade: string; round: string; level: number; x: number[] };
const root =
  process.argv[2] ?? "/Users/bagsoseon/todays-math-data/listening-variants";
const rows: Row[] = [];
for (const file of readdirSync(root, { recursive: true, encoding: "utf8" })) {
  if (!/^[중고]\d\/\d{4}-\d\/(low|mid|high)\/set\.json$/.test(file.normalize()))
    continue;
  const set = listeningPracticeSetSchema.parse(
    JSON.parse(readFileSync(path.join(root, file), "utf8")),
  );
  const drafts = practiceItemDrafts({
    set,
    version: 1,
    updatedAt: "2026-12-01T00:00:00.000Z",
  });
  for (const { metadata } of drafts.items) {
    if (metadata.skill !== "listening") continue;
    const { words, averageSentenceWords } = metadata.script;
    rows.push({
      grade: drafts.grade,
      round: `${set.year}-${set.round}`,
      level: LEVELS.indexOf(set.kind as (typeof LEVELS)[number]),
      x: [Math.log(words), averageSentenceWords],
    });
  }
}

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const center = (of: readonly Row[]) =>
  [0, 1].map((k) => mean(of.map(({ x }) => x[k]!)));

/** 학년 안의 자리로 본 두 값의 무게(선형 판별 — 길이의 무게를 1 로) · 학년마다 하|중 · 중|상 이 갈리는 값 */
function fit(from: readonly Row[]) {
  const grades = [...new Set(from.map(({ grade }) => grade))].sort();
  const groups = grades.flatMap((grade) =>
    LEVELS.map((_, level) =>
      from.filter((row) => row.grade === grade && row.level === level),
    ),
  );
  const [a, b, d] = [
    [0, 0],
    [0, 1],
    [1, 1],
  ].map(([i, j]) =>
    groups.reduce((sum, group) => {
      const c = center(group);
      return (
        sum +
        group.reduce((s, { x }) => s + (x[i!]! - c[i!]!) * (x[j!]! - c[j!]!), 0)
      );
    }, 0),
  ) as [number, number, number];
  const rise = [0, 1].map((k) =>
    mean(
      grades.map(
        (_, at) =>
          center(groups[at * 3 + 2]!)[k]! - center(groups[at * 3]!)[k]!,
      ),
    ),
  ) as [number, number];
  const weight = (a * rise[1] - b * rise[0]) / (d * rise[0] - b * rise[1]);
  const score = ({ x }: Row) => x[0]! + weight * x[1]!;
  const cuts = Object.fromEntries(
    grades.map((grade, at) => {
      const [low, mid, high] = [0, 1, 2].map((level) =>
        mean(groups[at * 3 + level]!.map(score)),
      ) as [number, number, number];
      return [grade, [(low + mid) / 2, (mid + high) / 2] as const];
    }),
  );
  return {
    weight,
    cuts,
    level: (row: Row) =>
      cuts[row.grade]!.filter((cut) => score(row) >= cut).length,
  };
}

const all = fit(rows);
console.log(`문항 ${rows.length} · 문장 길이의 무게 ${all.weight.toFixed(4)}`);
for (const [grade, cuts] of Object.entries(all.cuts))
  console.log(`  ${grade}: [${cuts.map((cut) => cut.toFixed(3)).join(", ")}]`);
let right = 0;
let far = 0;
const byGrade: Record<string, number[]> = {};
for (const round of new Set(rows.map((row) => row.round))) {
  const { level } = fit(rows.filter((row) => row.round !== round));
  for (const row of rows.filter((r) => r.round === round)) {
    const off = Math.abs(level(row) - row.level);
    right += Number(off === 0);
    far += Number(off === 2);
    (byGrade[row.grade] ??= []).push(Number(off === 0));
  }
}
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
console.log(
  `회차 하나씩 빼고 맞힘 ${percent(right / rows.length)} · 두 칸 틀림 ${far} · ${Object.entries(
    byGrade,
  )
    .map(([grade, hits]) => `${grade} ${percent(mean(hits))}`)
    .join(" · ")}`,
);
