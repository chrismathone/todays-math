import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import { getBlankSection } from "@/lib/concept-blank/sections";
import { buildFadingConcepts } from "@/lib/fading/concepts";
import { FADING_GROUP_PARTS } from "@/lib/fading/groups";
import { arcadeBoardCards } from "@/lib/math-arcade/boardCards";
import { arcadeChapters, buildArcadePool } from "@/lib/math-arcade/pool";

export const elementaryIds = [
  "e5-1-2-2-c1",
  "e5-1-2-1-c1",
  "e5-1-2-1-c3",
  "e5-1-2-3-c1",
  "e5-1-2-4-c1",
  "e5-1-2-6-c1",
  "e5-1-2-1-xc13",
];
const middleIds = [
  "m1-03-06-c1",
  "m1-03-06-c3",
  "m1-03-06-c6",
  "m1-03-06-xc4",
  "m1-03-06-xc11",
  "m1-03-06-xc19",
];

// The four explorer cards for this chapter have been checked against their
// definitions. The other SRS groups can still return as bank sentences.
const boardLinks: Record<string, string | undefined> = {
  "e5-1-2-2-c1": "g5-divisor",
  "e5-1-2-1-c1": "g5-multiple",
  "e5-1-2-3-c1": "g5-gcd",
  "e5-1-2-6-c1": "g5-lcm",
};
const featuredTruth: Record<string, string | undefined> = {
  "e5-1-2-2-c1": "e5-1-2-2-xo11",
  "e5-1-2-6-c1": "e5-1-2-6-xo17",
};

function makeSamples() {
  const stats = [];
  let elementary;
  let middle;
  for (const [{ grade, chapters }, groups] of arcadeChapters().map(
    (entry, index) =>
      [entry, Object.values(FADING_GROUP_PARTS)[index]] as const,
  )) {
    const bank = getConceptBlankGradeBank(grade);
    const concepts = buildFadingConcepts(bank.concepts, groups);
    const pools = chapters.map(({ key }) =>
      buildArcadePool(bank, key, { cloze: Infinity, truth: Infinity }),
    );
    const candidates = new Map(
      pools.flatMap((pool) => pool.cloze.map((row) => [row.id, row] as const)),
    );
    const clozeFor = (concept: (typeof concepts)[number]) =>
      concept.propositions.flatMap(({ id }) => candidates.get(id) ?? []);
    const sizes = concepts.map(
      (concept) =>
        new Set(
          clozeFor(concept).map(
            ({ before, answer, after }) => before + answer + after,
          ),
        ).size,
    );
    stats.push({
      grade,
      all: concepts.length,
      zero: sizes.filter((size) => size === 0).length,
      one: sizes.filter((size) => size === 1).length,
    });

    if (grade !== "초5" && grade !== "중1") continue;
    const ids = grade === "초5" ? elementaryIds : middleIds;
    const byId = new Map(concepts.map((concept) => [concept.id, concept]));
    const truthById = new Map(
      pools.flatMap((pool) => pool.truth.map((row) => [row.id, row] as const)),
    );
    const cards = ids.map((id) => {
      const concept = byId.get(id);
      if (!concept) throw new Error(`Missing SRS group ${id}`);
      const cloze = [
        ...new Map(
          clozeFor(concept).map(
            (row) => [row.before + row.answer + row.after, row] as const,
          ),
        ).values(),
      ];
      const truthRows = bank.ox.filter(
        (row) => row.section === concept.section && row.level === concept.level,
      );
      const truthId = featuredTruth[id] ?? truthRows[0]?.id;
      if (truthId && !truthRows.some((row) => row.id === truthId)) {
        throw new Error(`OX ${truthId} is outside ${id}'s section or level`);
      }
      return {
        id,
        label:
          getBlankSection(concept.section)?.title.replace(
            /^\d+(?:[.-]\d+)*[.\s]+/,
            "",
          ) ?? "",
        proposition: concept.propositions[0],
        cloze,
        sentences: concept.propositions.map((proposition) =>
          proposition.pieces
            .map((piece) =>
              piece.kind === "text" ? piece.text : piece.target.text,
            )
            .join(""),
        ),
        truth: truthId ? truthById.get(truthId) : undefined,
        boardLink: boardLinks[id],
      };
    });
    const pool =
      grade === "초5"
        ? pools.find(
            (candidate) => candidate.chapterKey === "초5::1-2 약수와 배수",
          )
        : pools.find((candidate) => candidate.chapterKey === "중1::3. 방정식");
    if (!pool) throw new Error(`Missing chapter for ${grade}`);
    const sample = {
      cards,
      grade,
      title: grade === "초5" ? pool.chapterTitle : "일차방정식",
      board: arcadeBoardCards(grade).filter((card) =>
        Object.values(boardLinks).includes(card.id),
      ),
    };
    if (grade === "초5") elementary = sample;
    else middle = sample;
  }
  if (!elementary || !middle || elementary.board.length !== 4)
    throw new Error("Incomplete Hi-fi data");
  return { elementary, middle, stats };
}

export const samples = makeSamples();
