// @vitest-environment node
import { expect, it } from "vitest";
import { CONCEPT_BLANK_FORMS } from "@/contracts/conceptBlank.contract";
import { scanSnapshotSchema } from "@/contracts/conceptBlankScan.contract";
import { FIXTURE_BANK } from "@/lib/concept-blank/fixture";
import { deriveScanClassification } from "@/lib/concept-blank/scan/classification";
import {
  createScanSnapshot,
  toStudentScanSnapshot,
} from "@/lib/concept-blank/scan/snapshot";

const counts = { 하: 10, 중: 10, 상: 10 };
const sections = [
  ...new Set(FIXTURE_BANK.concepts.map((entry) => entry.section)),
];
const selection = {
  sections,
  forms: CONCEPT_BLANK_FORMS.map((form) => ({ form, counts, extras: counts })),
};

it("classifies each of A–E by its frozen coordinates and separates source IDs from concepts", () => {
  const snapshot = createScanSnapshot(selection, FIXTURE_BANK);
  const classified = deriveScanClassification(snapshot, FIXTURE_BANK);
  expect([...classified.values()].every(Boolean)).toBe(true);
  for (const page of snapshot.pages) {
    for (const target of page.targets)
      expect(target.classification).toEqual(classified.get(target.id));
  }
  const lookup = (form: string, sourceId: string) =>
    snapshot.pages
      .filter((p) => p.form === form)
      .flatMap((p) => {
        const q = p.questions.find((q) => q.sourceId === sourceId);
        return p.targets.filter((t) => t.questionId === q?.id);
      });
  const section = FIXTURE_BANK.concepts[1].section;
  const recall = lookup("recall", section);
  expect(recall).toHaveLength(2);
  expect(recall[0].slotIds).toEqual(recall[1].slotIds);
  expect(recall.map((t) => classified.get(t.id))).toEqual([
    { source: "concept", sourceId: section, section, conceptId: "fx-corr" },
    {
      source: "concept",
      sourceId: section,
      section,
      conceptId: "fx-cong-prop",
    },
  ]);
  const idea = FIXTURE_BANK.concepts[0];
  const concept = {
    source: "concept",
    sourceId: idea.id,
    section: idea.section,
    conceptId: idea.id,
  };
  expect(lookup("term", idea.id).map((t) => classified.get(t.id))).toEqual([
    concept,
  ]);
  expect(lookup("cloze", idea.id).map((t) => classified.get(t.id))).toEqual([
    concept,
    concept,
  ]);
  expect(lookup("map", idea.id).map((t) => t.kind)).toEqual([
    "concept",
    "example",
  ]);
  expect(lookup("map", idea.id).map((t) => classified.get(t.id))).toEqual([
    concept,
    concept,
  ]);
  for (const { form, source, item, count } of [
    { form: "term", source: "ox", item: FIXTURE_BANK.ox[0], count: 1 },
    { form: "cloze", source: "apply", item: FIXTURE_BANK.apply[0], count: 1 },
    {
      form: "figure",
      source: "figure",
      item: FIXTURE_BANK.figures[0],
      count: 2,
    },
  ]) {
    expect(lookup(form, item.id).map((t) => classified.get(t.id))).toEqual(
      Array.from({ length: count }, () => ({
        source,
        sourceId: item.id,
        section: item.section,
      })),
    );
  }
});

it("leaves conflicting, moved or missing entries unconfirmed and accepts a frozen field", () => {
  const snapshot = createScanSnapshot(selection, FIXTURE_BANK);
  const classified = deriveScanClassification(snapshot, FIXTURE_BANK);
  const bank = structuredClone(FIXTURE_BANK);
  bank.concepts[0].section = sections[1];
  bank.concepts[1].definition = "같은 키의 바뀐 {뜻}입니다.";
  bank.ox.shift();
  bank.figures[0].section = sections[0];
  bank.apply.push({ ...bank.apply[0], id: bank.apply[1].id });
  const legacy = deriveScanClassification(snapshot, bank);
  for (const page of snapshot.pages) {
    for (const target of page.targets) {
      const original = classified.get(target.id)!;
      if (
        (page.form === "recall" &&
          original.conceptId === bank.concepts[0].id) ||
        [FIXTURE_BANK.ox[0].id, bank.figures[0].id, bank.apply[1].id].includes(
          original.sourceId,
        )
      )
        expect(legacy.get(target.id)).toBeNull();
      if (original.conceptId === bank.concepts[1].id)
        expect(legacy.get(target.id)).toEqual(original);
    }
  }
  const exact = createScanSnapshot(
    {
      sections: [sections[0]],
      forms: [
        {
          form: "term",
          counts: { 하: 1, 중: 0, 상: 0 },
          extras: { 하: 0, 중: 0, 상: 0 },
        },
      ],
      pick: [
        {
          form: "term",
          entryKind: "concept",
          entryId: FIXTURE_BANK.concepts[0].id,
          blankSectionKey: sections[0],
          level: FIXTURE_BANK.concepts[0].level,
        },
      ],
    },
    FIXTURE_BANK,
  );
  const target = exact.pages[0].targets[0];
  expect(deriveScanClassification(exact, bank).get(target.id)).toBeNull();

  const legacySnapshot = structuredClone(snapshot);
  for (const p of legacySnapshot.pages) {
    for (const t of p.targets) delete t.classification;
  }
  expect(scanSnapshotSchema.parse(legacySnapshot)).toEqual(legacySnapshot);
  const withFrozen = structuredClone(legacySnapshot);
  const frozenTarget = withFrozen.pages[0].targets[0];
  frozenTarget.classification = classified.get(frozenTarget.id)!;
  expect(scanSnapshotSchema.parse(withFrozen)).toEqual(withFrozen);
  expect(JSON.stringify(toStudentScanSnapshot(withFrozen))).not.toContain(
    "classification",
  );
});

it("freezes each classified target's level at issue time from the same bank row (원장님 2026-12-07 «가능한 모든 팩터들로»)", () => {
  const snapshot = createScanSnapshot(selection, FIXTURE_BANK);
  const levelOf = new Map(
    [
      ...FIXTURE_BANK.concepts,
      ...FIXTURE_BANK.ox,
      ...FIXTURE_BANK.apply,
      ...FIXTURE_BANK.figures,
    ].map((row) => [row.id, row.level]),
  );
  let checked = 0;
  for (const page of snapshot.pages)
    for (const target of page.targets) {
      const c = target.classification!;
      // A형은 목표 개념, 나머지는 문항의 출처 행
      expect(target.level).toBe(levelOf.get(c.conceptId ?? c.sourceId));
      checked++;
    }
  expect(checked).toBeGreaterThan(10);
  // 학생에게 가는 지면에는 싣지 않는다(목표는 교사 쪽 칸)
  expect(JSON.stringify(toStudentScanSnapshot(snapshot))).not.toMatch(
    /"level":"[하중상]"/,
  );
  // 옛 지면(난이도 칸 없음)도 그대로 읽힌다
  const legacy = structuredClone(snapshot);
  for (const page of legacy.pages)
    for (const target of page.targets) delete target.level;
  expect(() => scanSnapshotSchema.parse(legacy)).not.toThrow();
});
