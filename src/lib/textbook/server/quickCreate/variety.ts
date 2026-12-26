import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import { familyIdOf, type FamilyIdentifiable } from "@/lib/generator/familyKey";
import { checkChoiceFigureIndex } from "@/lib/problem/choiceFigureIndex";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { classifyFormat, type FormatInput } from "@/lib/problem/provenance";

type StemRow = FamilyIdentifiable & {
  content: string;
  figureSvg?: string | null;
  figureUrls?: readonly string[];
  choiceFigureIndex?: readonly number[];
};

const PARTICLES: Record<string, string> = {
  가: "이",
  를: "을",
  는: "은",
  와: "과",
};

export type LessonProblem = StemRow &
  FormatInput & {
    difficulty: string;
    problemType: string;
    solution: string | null;
  };

function numericValue(token: string) {
  const [numerator, denominator = "1"] = token.split("/");
  return Number(numerator) / Number(denominator);
}

// Keep words, operators and their positions. A whole formula is never a blank.
// Powers/root degrees are structural. A fraction also retains proper/improper
// order and whether other fractions in this question share its denominator.
function numericStem(content: string) {
  // A short-answer task can be printed again with a list of numeric answers.
  // Keep choices that actually state conditions, formulas, or all the data.
  const { question, choices } = parseProblemContent(content);
  const numericOptions =
    choices.length >= 2 &&
    /\d/.test(question) &&
    choices.every((choice) =>
      /^\s*\$?\s*[-+−]?\d+(?:\.\d+)?\s*\$?\s*$/.test(choice),
    );
  const text = (numericOptions ? question : content)
    .normalize("NFC")
    .replace(/\\[dt]frac\b/g, "\\frac")
    .replace(/\\times\b/g, "×")
    .replace(/\\div\b/g, "÷")
    .replace(/−/g, "-")
    .replace(/\\[,!;]|\\quad\b/g, "")
    .replace(
      /(\d)\$?\s*([가를는와])(?=\s|$)/g,
      (_, n: string, particle: string) => n + PARTICLES[particle],
    );
  // Tokenize a numeric fraction as one operand. In a/b - c/d the order
  // depends on the fractions themselves, never on the adjacent b and c.
  const tokens = (
    text.match(
      /\\frac\s*\{\s*\d+\s*\}\s*\{\s*\d+\s*\}|\\sqrt\s*\[\s*\d+\s*\]|[\^_]\s*(?:\{\s*-?\d+\s*\}|-?\d+)|\\[a-zA-Z]+|\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?|[가-힣]+|[a-zA-Z]+|[^\s$]/gu,
    ) ?? []
  ).map((token) =>
    token
      .replace(/\s/g, "")
      .replace(/^\\frac\{(\d+)\}\{(\d+)\}$/, "$1/$2")
      .replace(/^([\^_])\{(-?\d+)\}$/, "$1$2"),
  );
  const denominators = new Map<string, number>();
  return tokens.map((token, i) => {
    if (!/^\d/.test(token)) return token;
    // A quadratic and a cubic are different tasks, as are 2D and 3D.
    if (/^차(?:원|식|항|함수|방정식|부등식)/.test(tokens[i + 1])) return token;
    const order =
      (tokens[i - 1] === "-" || tokens[i - 1] === "÷") &&
      /^\d/.test(tokens[i - 2])
        ? Math.sign(numericValue(tokens[i - 2]) - numericValue(token))
        : null;
    const [numerator, denominator] = token.split("/");
    if (denominator) {
      if (!denominators.has(denominator))
        denominators.set(denominator, denominators.size);
      return [
        "/",
        denominators.get(denominator),
        Math.sign(Number(numerator) - Number(denominator)),
        order,
      ];
    }
    return [token.includes(".") ? "0.0" : "0", order];
  });
}

/** Independent constraints, scoped to one curriculum unit. Do not concatenate
 * the two keys into one identity: a conflict on EITHER excludes a second pick. */
export function textbookVarietyKeys(row: StemRow) {
  const urls = row.figureUrls ?? [];
  return {
    familyId: familyIdOf(row),
    stemKey: JSON.stringify([
      row.unitId,
      numericStem(row.content),
      row.figureSvg || null,
      urls,
      checkChoiceFigureIndex(urls.length, row.choiceFigureIndex).ok
        ? row.choiceFigureIndex
        : null,
    ]),
  };
}

/** Aliases exclude repeats but cannot prove a pair. Require the recorded
 * engine key, same unit/type/tier/actual format and a solution on both rows. */
export function verifiedExamplePairKey(row: LessonProblem): string | null {
  if (
    !row.familyKey ||
    !/^(?:elem:|mid:).+/.test(row.familyKey.trimEnd()) ||
    !row.solution?.trim()
  )
    return null;
  return JSON.stringify([
    row.unitId,
    row.familyKey,
    row.problemType,
    row.difficulty,
    classifyFormat(row),
  ]);
}

function stageQuotas(activities: readonly TextbookActivity[], count: number) {
  const quota = activities.map(
    (_, i) =>
      Math.floor(count / activities.length) +
      Number(i < count % activities.length),
  );
  const worked = activities.indexOf("workedExamples");
  if (worked >= 0 && quota[worked] === 1) {
    const donor = quota.findIndex((n, i) => i !== worked && n > 1);
    if (donor >= 0) {
      quota[donor]--;
      quota[worked]++;
    }
  }
  return quota;
}

type Candidate<T> = ReturnType<typeof textbookVarietyKeys> & {
  row: T;
  concepts: readonly string[];
};

// Only methods explicitly linked by the textbook authors carry concept
// evidence. An unlinked problem in the same lesson has no implied tags.
function approvedConcepts(row: LessonProblem): readonly string[] {
  const prefix = "reasoning:";
  if (
    row.problemType !== "서술형" ||
    row.questionType !== "서술형" ||
    !row.familyKey?.startsWith(prefix)
  )
    return [];
  return conceptsOfStrategy(row.familyKey.slice(prefix.length));
}
type PickGroup<T> = { index: number; members: Candidate<T>[] };
type Selection<T> = { row: T; pair?: number; example?: boolean };

function poolsFor<T extends LessonProblem>(
  rows: readonly T[],
  activities: readonly TextbookActivity[],
  difficulties: readonly string[],
) {
  const ids = new Set<string>();
  const singles: Candidate<T>[][] = [];
  const written: Candidate<T>[][] = [];
  const reasoning: Candidate<T>[][] = [];
  const families = new Map<string, Candidate<T>[]>();
  const tiersByKey = new Map<string, Set<string>>();
  const applications = new Set<string>();
  const needsFormat =
    activities.includes("written") || activities.includes("reasoning");
  const needsPairs = activities.includes("workedExamples");
  for (const row of rows) {
    if (!difficulties.includes(row.difficulty) || ids.has(row.id)) continue;
    ids.add(row.id);
    const member = {
      row,
      ...textbookVarietyKeys(row),
      concepts: approvedConcepts(row),
    };
    for (const key of [member.familyId, member.stemKey]) {
      const tiers = tiersByKey.get(key) ?? new Set<string>();
      tiers.add(row.difficulty);
      tiersByKey.set(key, tiers);
      if (activities.includes("reasoning") && row.problemType === "활용")
        applications.add(key);
    }
    const single = [member];
    singles.push(single);
    if (needsFormat && classifyFormat(row) === "descriptive") {
      written.push(single);
      reasoning.push(single);
    } else if (row.problemType === "활용") reasoning.push(single);
    const key = needsPairs && verifiedExamplePairKey(row);
    if (key) {
      const family = families.get(key) ?? [];
      family.push(member);
      families.set(key, family);
    }
  }
  // Keep the alternatives together. A family of n variants need not create n² pairs.
  const pairs = [...families.values()].filter((group) =>
    group.some(({ row }) => row.content.trim() !== group[0].row.content.trim()),
  );
  // Within a tier prefer the less flexible source. Taking a basic-only
  // family leaves a basic/advanced family available for the advanced seat.
  const flexibility = (candidate: Candidate<T>) =>
    tiersByKey.get(candidate.familyId)!.size +
    tiersByKey.get(candidate.stemKey)!.size;
  const byFlexibility = ([a]: Candidate<T>[], [b]: Candidate<T>[]) =>
    flexibility(a) - flexibility(b);
  const canSupplyApplication = (candidate: Candidate<T>) =>
    Number(
      applications.has(candidate.familyId) ||
        applications.has(candidate.stemKey),
    );
  singles.sort(byFlexibility);
  written.sort(
    (a, b) =>
      canSupplyApplication(a[0]) - canSupplyApplication(b[0]) ||
      byFlexibility(a, b),
  );
  reasoning.sort(
    (a, b) =>
      Number(b[0].row.problemType === "활용") -
        Number(a[0].row.problemType === "활용") || byFlexibility(a, b),
  );
  const pools = activities.map((activity) => {
    if (activity === "workedExamples") return pairs;
    if (activity === "written") return written;
    if (activity === "reasoning") return reasoning;
    return singles;
  });
  // For the first seat, protect an actual application across tiers. Otherwise
  // a high-tier descriptive fallback can hide the only available word problem.
  const firstPools = pools.map((pool) => {
    if (pool !== written && pool !== reasoning) return [pool];
    const primary: Candidate<T>[][] = [],
      fallback: Candidate<T>[][] = [];
    for (const group of pool) {
      const preferred =
        pool === written
          ? !canSupplyApplication(group[0])
          : group[0].row.problemType === "활용";
      (preferred ? primary : fallback).push(group);
    }
    return [primary, fallback];
  });
  return { pools, firstPools, singles };
}

function preferredTiers<T extends LessonProblem>(
  difficulties: readonly string[],
  activity: TextbookActivity,
  index: number,
  placed: PickGroup<T>[],
) {
  const tiers = [...difficulties];
  if (
    activity === "reasoning" ||
    activity === "written" ||
    activity === "assessment"
  ) {
    tiers.reverse();
  } else if (activity !== "basicCheck" && tiers[0] === "응용") {
    // A challenge book should start its practice with a 심화 tier when one is available.
    tiers.push(tiers.shift()!);
  }
  const local = new Map<string, number>(),
    total = new Map<string, number>();
  for (const pick of placed) {
    const tier = pick.members[0].row.difficulty;
    total.set(tier, (total.get(tier) ?? 0) + pick.members.length);
    if (pick.index === index)
      local.set(tier, (local.get(tier) ?? 0) + pick.members.length);
  }
  if (!local.size && activity === "basicCheck") return tiers;
  return tiers.sort(
    (a, b) =>
      (local.get(a) ?? 0) - (local.get(b) ?? 0) ||
      (total.get(a) ?? 0) - (total.get(b) ?? 0),
  );
}

// A pair occupies one canonical family but can occupy two different stems.
function occupied<T>(picks: PickGroup<T>[]) {
  const families = new Set<string>(),
    stems = new Set<string>();
  const usage = new Map<string, number>();
  for (const { members } of picks) {
    for (const key of members[0].concepts)
      usage.set(key, 1 + (usage.get(key) ?? 0));
    families.add(members[0].familyId);
    for (const member of members) stems.add(member.stemKey);
  }
  return { families, stems, usage };
}

// Two variants of one stem take fewer resources than a mixed pair that
// includes that stem. Otherwise try different stem combinations lazily.
function* examplePairs<T extends LessonProblem>(
  group: Candidate<T>[],
  usedStems: Set<string>,
) {
  const first = new Map<string, Candidate<T>>();
  const paired = new Set<string>();
  for (const member of group) {
    const { stemKey, row } = member;
    if (usedStems.has(stemKey) || paired.has(stemKey)) continue;
    const other = first.get(stemKey);
    if (!other) first.set(stemKey, member);
    else if (other.row.content.trim() !== row.content.trim()) {
      paired.add(stemKey);
      first.delete(stemKey);
      yield [other, member];
    }
  }
  // The verified pair rule still requires two distinct original texts,
  // even if the pictures would distinguish them as ordinary questions.
  const byContent = new Map<string, Candidate<T>[]>();
  for (const member of first.values()) {
    const content = member.row.content.trim();
    for (const [text, others] of byContent)
      if (text !== content) for (const other of others) yield [other, member];
    const same = byContent.get(content) ?? [];
    same.push(member);
    byContent.set(content, same);
  }
}

// Reorder only the positions already occupied by indexed written strategies
// in one tier and one activity pool. Unknown sources keep their rank. This is
// a preference, never a capacity constraint or an extra seat for a second tag.
function* rankedGroups<T extends LessonProblem>(
  batches: Candidate<T>[][][],
  tiers: string[],
  taken: ReturnType<typeof occupied>,
  pair: boolean,
) {
  const { usage } = taken;
  for (const groups of batches) {
    for (const tier of tiers) {
      if (!usage.size || pair) {
        for (const group of groups)
          if (group[0].row.difficulty === tier) yield group;
        continue;
      }
      const atTier = groups.filter(
        ([m]) =>
          m.row.difficulty === tier &&
          !taken.families.has(m.familyId) &&
          !taken.stems.has(m.stemKey),
      );
      const known = atTier
        .filter(([m]) => m.concepts.length)
        .map((group) => {
          const counts = group[0].concepts.map((k) => usage.get(k) ?? 0);
          return {
            group,
            least: Math.min(...counts),
            most: Math.max(...counts),
          };
        })
        .sort((a, b) => a.least - b.least || a.most - b.most);
      let i = 0;
      for (const group of atTier) {
        yield group[0].concepts.length ? known[i++].group : group;
      }
    }
  }
}

function* available<T extends LessonProblem>(
  batches: Candidate<T>[][][],
  tiers: string[],
  taken: ReturnType<typeof occupied>,
  pair: boolean,
) {
  // Within one eligible pool, singles with both keys identical have the same
  // effect on remaining seats. Keep the best-ranked one. A failed capture
  // removes that row before the next assignment, allowing a sibling instead.
  const seen = new Map<string, Set<string>>();
  for (const group of rankedGroups(batches, tiers, taken, pair)) {
    const first = group[0];
    if (taken.families.has(first.familyId)) continue;
    if (pair) yield* examplePairs(group, taken.stems);
    else if (!taken.stems.has(first.stemKey)) {
      const stems = seen.get(first.familyId) ?? new Set<string>();
      if (stems.has(first.stemKey)) continue;
      stems.add(first.stemKey);
      seen.set(first.familyId, stems);
      yield group;
    }
  }
}

/** Supplements can compete for unused families, but can never move a base seat. */
export function* additionalLessonGroups<T extends LessonProblem>(
  rows: readonly T[],
  activities: readonly TextbookActivity[],
  difficulties: readonly string[],
  selected: readonly Selection<T>[][],
) {
  const { pools, firstPools } = poolsFor(rows, activities, difficulties);
  const retained = selected.flatMap((entries, index) =>
    entries.map(({ row }) => ({
      index,
      members: [
        { row, ...textbookVarietyKeys(row), concepts: approvedConcepts(row) },
      ],
    })),
  );
  const taken = occupied(retained);
  const preferred = activities.flatMap((activity, index) =>
    activity === "written" || activity === "reasoning" ? [index] : [],
  );
  const general = activities.flatMap((_, index) =>
    preferred.includes(index) ? [] : [index],
  );
  const passes = [
    ...preferred.map((index) => ({ index, pool: firstPools[index][0] })),
    ...preferred.map((index) => ({ index, pool: firstPools[index][1] })),
    ...general.map((index) => ({ index, pool: pools[index] })),
  ];
  for (const { index, pool } of passes) {
    if (!selected[index].length) continue;
    const activity = activities[index];
    const tiers = preferredTiers(difficulties, activity, index, retained);
    for (const candidate of rankedGroups(
      [pool],
      tiers,
      taken,
      activity === "workedExamples",
    )) {
      const first = candidate[0];
      if (taken.families.has(first.familyId)) continue;
      const groups =
        activity === "workedExamples"
          ? examplePairs(candidate, taken.stems)
          : taken.stems.has(first.stemKey)
            ? []
            : [candidate];
      for (const group of groups) {
        yield {
          index,
          rows: group.map(({ row }) => row),
          keys: [
            ...new Set(
              group.flatMap(({ row, familyId, stemKey }) => [
                `id:${row.id}`,
                `family:${familyId}`,
                `stem:${stemKey}`,
              ]),
            ),
          ],
        };
      }
    }
  }
}

/** 일일테스트 연계 — 한 자리(난이도 단계)의 유형과 그 자리의 은행 난이도. */
export type RequiredFamily = { familyKey: string; difficulty: string };

const ladderIndex = (difficulty: string) =>
  (DIFFICULTY_LADDER as readonly string[]).indexOf(difficulty);

/**
 * 일일테스트 연계 — 유형마다 한 문항을 먼저 앉힌다. 자리 차례(1→5)로 앞에서부터, 대표예제 짝이 아닌
 * 활동의 몫 안에서만(교재 문항 수를 늘리지 않는다). 난이도는 그 자리의 난이도에 가장 가까운 것 —
 * 같으면 교재가 고른 난이도 안의 것, 그다음 은행 차례.
 * 앉힌 자리는 뒤의 고르기가 옮기지 않는다(`fit` 의 fixed).
 */
function seedRequiredFamilies<T extends LessonProblem>(
  rows: readonly T[],
  activities: readonly TextbookActivity[],
  quota: readonly number[],
  difficulties: readonly string[],
  required: readonly RequiredFamily[],
) {
  const seats = activities.map((activity, i) =>
    activity === "workedExamples" ? 0 : quota[i],
  );
  const total = seats.reduce((a, b) => a + b, 0);
  const used = activities.map(() => 0);
  const picks: PickGroup<T>[] = [];
  const families = new Set<string>(),
    stems = new Set<string>();
  const seen = new Set<string>();
  const members: Candidate<T>[] = rows.flatMap((row) => {
    if (seen.has(row.id)) return [];
    seen.add(row.id);
    return [
      { row, ...textbookVarietyKeys(row), concepts: approvedConcepts(row) },
    ];
  });
  const fits = (activity: TextbookActivity, row: T) =>
    activity === "written"
      ? classifyFormat(row) === "descriptive"
      : activity === "reasoning"
        ? classifyFormat(row) === "descriptive" || row.problemType === "활용"
        : true;
  const wanted = required.slice(0, total);
  let placed = 0;
  for (const want of wanted) {
    const target = ladderIndex(want.difficulty);
    const candidates = members
      .filter(
        (member) =>
          member.row.familyKey?.trim() &&
          member.familyId ===
            familyIdOf({
              id: member.row.id,
              unitId: member.row.unitId,
              familyKey: want.familyKey,
            }) &&
          !families.has(member.familyId) &&
          !stems.has(member.stemKey),
      )
      .map((member, order) => ({ member, order }))
      // 교재가 고른 난이도 안의 문항이 먼저(원장님 12-26) — 그 안에서 자리 난이도에 가깝게.
      // 그 유형에 교재 난이도의 문항이 없을 때만 밖의 문항으로 유형을 채운다.
      .sort(
        (a, b) =>
          Number(!difficulties.includes(a.member.row.difficulty)) -
            Number(!difficulties.includes(b.member.row.difficulty)) ||
          Math.abs(ladderIndex(a.member.row.difficulty) - target) -
            Math.abs(ladderIndex(b.member.row.difficulty) - target) ||
          a.order - b.order,
      );
    for (const { member } of candidates) {
      const index = activities.findIndex(
        (activity, i) => used[i] < seats[i] && fits(activity, member.row),
      );
      if (index < 0) continue;
      used[index]++;
      families.add(member.familyId);
      stems.add(member.stemKey);
      picks.push({ index, members: [member] });
      placed++;
      break;
    }
  }
  return { picks, used, wanted: wanted.length, placed };
}

/** Pass one lesson's eligible rows in stable bank order and tiers from low
 * to high. The caller owns approval and snapshot checks. Each result array
 * follows activities order. A blocked shortage has a repeated family or stem
 * among its unused candidates. A search limit never relaxes either rule.
 * `required`(일일테스트 연계)가 있으면 그 유형을 먼저 앉히고, 그 행은 난이도 밖이어도 쓴다. */
export function selectLessonProblems<T extends LessonProblem>({
  rows,
  activities,
  problemCountPerUnit,
  difficulties,
  required = [],
}: {
  rows: readonly T[];
  activities: readonly TextbookActivity[];
  problemCountPerUnit: number;
  difficulties: readonly string[];
  required?: readonly RequiredFamily[];
}) {
  const quota = stageQuotas(activities, problemCountPerUnit);
  const { pools, firstPools, singles } = poolsFor(
    rows,
    activities,
    difficulties,
  );
  const capacity = (groups: Candidate<T>[][]) =>
    Math.min(
      new Set(groups.map(([member]) => member.familyId)).size,
      new Set(groups.flatMap((group) => group.map((member) => member.stemKey)))
        .size,
    );
  const seeded = seedRequiredFamilies(
    rows,
    activities,
    quota,
    difficulties,
    required,
  );
  const seeds = seeded.picks;
  const seedSet = new Set(seeds);
  // 같은 quota 안에서 먼저 앉힌 몫을 뺀 나머지를 지금 규칙대로 채운다
  const open = quota.map((n, i) => n - seeded.used[i]);
  const limit = seeds.length
    ? capacity([...singles, ...seeds.map(({ members }) => members)])
    : capacity(singles);
  const capacities = pools.map((pool) =>
    pool === singles ? limit : capacity(pool),
  );
  let picks: PickGroup<T>[] = [...seeds];
  let searchLimited = false;
  // Bound only conflict repair, never the pool or the ordinary first pass.
  let repairBudget = 50_000;

  // Prefer a free seat. If none fits, reserve the requested candidate and
  // reassign every displaced activity, including BOTH members of a worked pair.
  // Each recursion locks one more seat. A failed branch leaves prior picks intact.
  function fit(
    pending: number[],
    fixed: PickGroup<T>[],
    movable: PickGroup<T>[],
  ): PickGroup<T>[] | undefined {
    if (!pending.length) return [...movable, ...fixed];
    const [index, ...rest] = pending;
    const activity = activities[index];
    const placed = [...movable, ...fixed];
    const tiers = preferredTiers(difficulties, activity, index, placed);
    const batches = placed.some((pick) => pick.index === index)
      ? [pools[index]]
      : firstPools[index];
    for (const move of [false, true]) {
      if (move && !movable.length) break;
      const taken = occupied(move ? fixed : placed);
      for (const members of available(
        batches,
        tiers,
        taken,
        activity === "workedExamples",
      )) {
        if ((move || fixed.length > seeds.length) && --repairBudget < 0) {
          searchLimited = true;
          return;
        }
        const displaced = move
          ? movable.filter(
              (pick) =>
                pick.members[0].familyId === members[0].familyId ||
                pick.members.some((old) =>
                  members.some((next) => next.stemKey === old.stemKey),
                ),
            )
          : [];
        if (move && !displaced.length) continue;
        if (
          displaced.length === 1 &&
          pools[displaced[0].index] === pools[index] &&
          displaced[0].members[0].familyId === members[0].familyId &&
          displaced[0].members.every((old) =>
            members.some((next) => next.stemKey === old.stemKey),
          )
        )
          continue; // Moving the same resources within an interchangeable pool frees nothing.
        const result = fit(
          [...rest, ...displaced.map((pick) => pick.index)],
          [...fixed, { index, members }],
          movable.filter((pick) => !displaced.includes(pick)),
        );
        if (result) return result;
      }
    }
  }

  const take = (index: number) => {
    if (picks.length >= limit) return false;
    // Every written question also occupies one possible reasoning seat.
    const used = picks.filter(
      (pick) =>
        pick.index === index ||
        (activities[index] === "reasoning" &&
          activities[pick.index] === "written"),
    );
    if (used.length >= capacities[index]) return false;
    const result = fit(
      [index],
      seeds,
      picks.filter((pick) => !seedSet.has(pick)),
    );
    if (!result) return false;
    picks = result;
    return true;
  };

  let remaining = problemCountPerUnit - seeds.length;
  // Secure the first constrained seat in each activity, then all outstanding
  // pairs before a single can split them. Spread singles one round at a time.
  const worked = activities.indexOf("workedExamples");
  const special = [
    activities.indexOf("written"),
    activities.indexOf("reasoning"),
  ].filter((index) => index >= 0);
  const ordinary = activities.flatMap((_, index) =>
    pools[index] === singles ? [index] : [],
  );
  const exhausted = new Set<number>();
  const allocate = (index: number, cost: number) => {
    if (exhausted.has(index)) return;
    if (take(index)) remaining -= cost;
    else exhausted.add(index);
  };
  if (worked >= 0 && open[worked] >= 2) allocate(worked, 2);
  for (const index of special) if (open[index]) allocate(index, 1);
  if (worked >= 0)
    for (let n = 4; n <= open[worked]; n += 2) allocate(worked, 2);
  for (let round = 1; round <= Math.max(...open); round++)
    for (const index of round === 1 ? ordinary : [...special, ...ordinary])
      if (round <= open[index]) allocate(index, 1);
  // Preserve the existing shortfall policy: redistribute only to enabled
  // non-pair activities, round-robin, without ever relaxing a constraint.
  while (remaining > 0) {
    const before = remaining;
    for (const [index, activity] of activities.entries()) {
      if (!remaining) break;
      if (activity !== "workedExamples") allocate(index, 1);
    }
    if (before === remaining) break;
  }

  const selected: Selection<T>[][] = activities.map(() => []);
  let pair = 0;
  for (const { index, members } of picks) {
    if (members.length === 2) {
      selected[index].push(
        { row: members[0].row, pair, example: true },
        { row: members[1].row, pair, example: false },
      );
      pair++;
    } else selected[index].push({ row: members[0].row });
  }
  const chosen = new Set(selected.flat().map(({ row }) => row.id));
  const taken = occupied(picks);
  const blocked = pools.map(
    (pool, index) =>
      selected[index].length < quota[index] &&
      pool.some((group) =>
        group.some(
          ({ row, familyId, stemKey }) =>
            !chosen.has(row.id) &&
            (taken.families.has(familyId) || taken.stems.has(stemKey)),
        ),
      ),
  );
  return {
    quota,
    selected,
    remaining,
    blocked,
    searchLimited,
    /** 일일테스트 연계 — 앉히려 한 유형 수(자리 차례 앞에서부터, 몫까지)와 앉힌 수 */
    required: { wanted: seeded.wanted, placed: seeded.placed },
  };
}
