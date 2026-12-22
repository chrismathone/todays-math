/** 자체 엔진(초등 문형 · 중등 유형 · 결합형)에서 새 씨앗의 발문을 뽑는다. DB 를 부르지 않는다. */
import type { Difficulty } from "../../../../src/contracts/difficulty";
import {
  elementaryUnits,
  elemProblemType,
  generateElementaryForm,
  listedForms,
} from "../../../../src/lib/elementary/generate";
import { createRng } from "../../../../src/lib/elementary/rng";
import { asMultipleChoice } from "../../../../src/lib/engine/deriveFormats";
import { choiceSeed } from "../../../../src/lib/engine/expandEngine";
import {
  generateMiddleComboProblem,
  middleComboDefinitions,
} from "../../../../src/lib/middle/combo";
import {
  generateMiddleProblem,
  registeredTypes,
} from "../../../../src/lib/middle/generate";
import { hasChoices } from "../../../../src/lib/problem/choiceCountRule";
import { answerIsChoiceNumber } from "../../../../src/lib/problem/provenance";
import {
  assertLegacyEngineWriteAllowed,
  numericParameters,
  type EngineMetadata,
  type Row,
} from "../../../import/load-engine-problems";
import { norm, semanticKey, skeleton, strictKey } from "./keys";

/** 적재된 씨앗(2025~2026xxxx)과 겹치지 않는 새 씨앗대. 바꾸면 다른 회차다. */
export const SEED_BASE = 2027010100;
export type Format = "단답형" | "객관식" | "서술형";
export type Unit = {
  id: string;
  grade: string;
  semester: string | number | null;
  chapter: string;
  section: string;
  order_index: number;
};
export type Existing = {
  id: string;
  x: string | null;
  f: string | null;
  u: string;
  d: Difficulty;
  q: string | null;
  a: string | null;
  st: string;
  ok: boolean;
  s: string;
  c: string;
  answer: string;
  fig: string;
  hasfig: boolean;
};
export const isStock = (r: Existing) =>
  r.s === "manual" &&
  /^(elem|mid|reasoning|mcq):/.test(r.f ?? "") &&
  r.st === "approved" &&
  r.ok &&
  r.d !== "연산";

type Raw = {
  content: string;
  answer: string;
  solution: string;
  distractors?: readonly string[];
  figureSpec: Record<string, unknown> | null;
  difficulty: Difficulty;
  facts?: Record<string, number>;
};
export type Family = {
  key: string;
  engine: "elem" | "middle" | "combo";
  id: string;
  unit: Unit;
  label?: string;
  origin: string;
  allowChoice: boolean;
  conceptLinks?: EngineMetadata["details"]["conceptLinks"];
  seedOf: (v: number) => number;
  externalId: (v: number, format: string) => string;
  problemType: (d: Difficulty) => string;
  make: (v: number, seed?: number) => Raw;
};
export type Stem = Raw & {
  family: Family;
  variant: number;
  skeleton: string;
  /** 처음부터 보기를 고르는 발문. 단답형으로는 내지 않는다. */
  objective: boolean;
};

const spec = (value: unknown) =>
  (value as Record<string, unknown> | null | undefined) ?? null;
const middleType = (d: Difficulty) =>
  d === "연산" || d === "기본" ? "계산" : "활용";

/** 그림에 사각형의 두 변(AD · BC)이 빠져 있다 — `figParaDiag({ onlyAB })`. 엔진을 고친 뒤 뺀다. */
const HELD_FAMILIES = new Set(
  ["13", "17A", "19A"].map((no) => `mid:2-2|평행사변형|${no}`),
);

/** 운영에 이미 승인 재고가 있는 유형만 — 새 유형을 몰래 들이지 않는다. 검토 배치 전용 유형도 뺀다. */
export function stockedFamilies(
  units: readonly Unit[],
  stocked: ReadonlySet<string>,
) {
  const families: Family[] = [];
  const skipped: { key: string; reason: string }[] = [];
  const add = (key: string, matches: Unit[], build: (u: Unit) => Family) => {
    if (!stocked.has(key))
      return void skipped.push({ key, reason: "no-stock" });
    if (matches.length !== 1)
      return void skipped.push({ key, reason: "unit-ambiguous" });
    if (HELD_FAMILIES.has(key))
      return void skipped.push({ key, reason: "figure-side-missing" });
    try {
      assertLegacyEngineWriteAllowed([{ familyKey: key }], true);
    } catch {
      return void skipped.push({ key, reason: "review-batch-only" });
    }
    families.push(build(matches[0]!));
  };
  for (const u of elementaryUnits())
    for (const form of listedForms(u)) {
      if (form.tier === "연산") continue;
      const key = `elem:${u.grade}|${u.section}|${form.id}`;
      const seedOf = (v: number) => SEED_BASE + v * 1009;
      add(
        key,
        units.filter(
          (x) =>
            x.grade === u.grade &&
            x.chapter === u.chapter &&
            x.section === u.section,
        ),
        (unit) => ({
          key,
          engine: "elem",
          id: form.id,
          unit,
          origin: `초등 문형 ${form.id}(${form.tier})`,
          allowChoice: form.allowMultipleChoice !== false,
          seedOf,
          externalId: (v, f) =>
            `engine-elem:${u.grade}|${u.chapter}|${u.section}|f${form.id}|${f}|s${seedOf(v)}`,
          problemType: () => elemProblemType(form.tier),
          make: (v, seed = seedOf(v)) => {
            const p = generateElementaryForm(u, seed, form.id);
            return {
              ...p,
              figureSpec: spec(p.figureSpec),
              difficulty: form.tier,
            };
          },
        }),
      );
    }
  for (const t of registeredTypes())
    add(
      `mid:${t.key}`,
      units.filter((x) => x.grade === t.grade && x.section === t.unitSection),
      (unit) => ({
        key: `mid:${t.key}`,
        engine: "middle",
        id: t.key,
        unit,
        label: t.rpmTitle,
        origin: `중등 ${t.key} ${t.rpmTitle}`,
        allowChoice: true,
        seedOf: () => SEED_BASE,
        externalId: (v, f) => `engine-mid:${t.key}|s${SEED_BASE}|v${v}|${f}`,
        problemType: middleType,
        make: (v, seed = SEED_BASE) => {
          const p = generateMiddleProblem(t.key, seed, v);
          return { ...p, figureSpec: spec(p.figureSpec) };
        },
      }),
    );
  for (const d of middleComboDefinitions())
    add(
      `mid:${d.id}`,
      units.filter(
        (x) => x.grade === d.anchorGrade && x.section === d.anchorSection,
      ),
      (unit) => ({
        key: `mid:${d.id}`,
        engine: "combo",
        id: d.id,
        unit,
        origin: `중등 결합형 ${d.id}`,
        allowChoice: true,
        ...(d.conceptKeys.length === 2 && {
          conceptLinks: [
            { id: d.conceptKeys[0]!, role: "target" as const },
            { id: d.conceptKeys[1]!, role: "prerequisite" as const },
          ],
        }),
        seedOf: () => SEED_BASE,
        externalId: (v, f) =>
          `engine-mid-combo:${d.id}|s${SEED_BASE}|v${v}|${f}`,
        problemType: middleType,
        make: (v, seed = SEED_BASE) => ({
          ...generateMiddleComboProblem(d.id, seed, v),
          figureSpec: null,
        }),
      }),
    );
  return { families, skipped };
}

/** 이미 있는 문항의 열쇠. 잠긴 행 · 검수 대기 행까지 다 넣는다 — 잠근 문항이 새 번호로 되살아나지 않게. */
export function existingKeys(rows: readonly Existing[]) {
  const strict = new Set<string>();
  const semantic = new Set<string>();
  for (const r of rows) {
    const [stem, ...marks] = r.c.split(/[①②③④⑤]/);
    const at = "①②③④⑤".indexOf(r.answer.trim());
    const forms: [string, string][] = [[r.c, r.answer]];
    // 객관식은 보기를 뗀 발문 + 정답 보기의 값으로도 견준다(짝 없는 객관식이 놓치는 자리).
    if (r.q === "객관식" && at >= 0 && marks[at] !== undefined)
      forms.push([stem!, marks[at]!]);
    for (const [content, answer] of forms) {
      if (r.hasfig) continue; // 그림 문항은 `addReplayedKeys` 가 스펙으로 넣는다
      strict.add(strictKey(content, answer, ""));
      if (r.f) semantic.add(semanticKey(r.f, content, answer, ""));
    }
  }
  return { strict, semantic };
}

/**
 * 적재된 행의 씨앗으로 지금 엔진을 다시 돌려 그림 스펙까지 든 열쇠를 더한다.
 * 운영에는 SVG 만 있고, 옛 렌더러가 그린 SVG 는 같은 그림이어도 바이트가 다르다 — 스펙으로 견줘야 한다.
 */
export function addReplayedKeys(
  family: Family,
  externalIds: readonly string[],
  known: ReturnType<typeof existingKeys>,
) {
  for (const id of externalIds) {
    const m = /\|s(-?\d+)(?:\|v(\d+)\|[^|]+)?$/.exec(id);
    if (!m) continue;
    try {
      const p = family.make(Number(m[2] ?? 0), Number(m[1]));
      const figure = p.figureSpec ? JSON.stringify(p.figureSpec) : "";
      known.strict.add(strictKey(p.content, p.answer, figure));
      known.semantic.add(semanticKey(family.key, p.content, p.answer, figure));
    } catch {
      // 지금 엔진이 더는 안 내는 씨앗이다 — 글자 열쇠는 이미 들어 있다.
    }
  }
}

/**
 * 한 유형의 새 발문을 `want` 개까지. 뒤로 150번 돌아도 새것이 없으면 그 유형은 다 쓴 것이다(유한 영역).
 * 그림 문항은 본문이 같아도 그림이 다르면 다른 문항이라 스펙을 열쇠에 넣는다.
 */
export function freshStems(
  family: Family,
  known: ReturnType<typeof existingKeys>,
  taken: Set<string>,
  want: number,
) {
  const stems: Stem[] = [];
  const seen = new Set<string>();
  let tries = 0;
  let duplicates = 0;
  for (let v = 0, last = 0; stems.length < want && v - last < 150; v += 1) {
    tries += 1;
    const p = family.make(v);
    if (p.difficulty === "연산") continue;
    const figure = p.figureSpec ? JSON.stringify(p.figureSpec) : "";
    const strict = strictKey(p.content, p.answer, figure);
    const semantic = semanticKey(family.key, p.content, p.answer, figure);
    if (
      seen.has(semantic) ||
      taken.has(strict) ||
      known.strict.has(strict) ||
      known.semantic.has(semantic)
    ) {
      duplicates += 1;
      continue;
    }
    seen.add(semantic);
    taken.add(strict);
    last = v;
    stems.push({
      ...p,
      family,
      variant: v,
      skeleton: skeleton(p.content),
      objective: hasChoices(p.content) && answerIsChoiceNumber(p.answer),
    });
  }
  return { stems, tries, duplicates, exhausted: stems.length < want };
}

export type Item = {
  row: Row;
  unitId: string;
  evidence: EngineMetadata;
  choiceValue: string | null;
};
/** 발문 하나 → 문항 하나. 그 형식으로 못 내면 null. */
export function itemOf(stem: Stem, format: Format): Item | null {
  const { family, variant } = stem;
  if (format === "서술형" || (format === "단답형" && stem.objective))
    return null;
  const problemType = family.problemType(stem.difficulty);
  let content = stem.content;
  let answer = stem.answer;
  let choiceValue: string | null = null;
  if (format === "객관식" && !stem.objective) {
    if (!family.allowChoice) return null;
    try {
      ({ content, answer } = asMultipleChoice(
        { ...stem, familyKey: family.key, problemType },
        createRng(choiceSeed(family.key, variant)),
      ));
    } catch {
      return null;
    }
    choiceValue = stem.answer;
  }
  const { unit } = family;
  const parameters = numericParameters(stem.facts);
  return {
    unitId: unit.id,
    choiceValue,
    evidence: {
      typeKey: family.engine === "elem" ? family.key : family.id,
      details: {
        ...(family.label && { typeLabel: family.label }),
        ...(family.conceptLinks && { conceptLinks: family.conceptLinks }),
        generation: {
          familyId: family.id,
          seed: family.seedOf(variant),
          variant,
          ...(parameters && { parameters }),
        },
      },
    },
    row: {
      externalId: family.externalId(variant, format),
      variantKey: `${family.key}|${variant}`,
      familyKey: family.key,
      unitKey: `${unit.grade} / ${unit.chapter} / ${unit.section}`,
      grade: unit.grade,
      chapter: unit.chapter,
      section: unit.section,
      content,
      answer: norm(answer) === answer ? answer : answer.trim(),
      solution: stem.solution,
      difficulty: stem.difficulty,
      problemType,
      questionType: format,
      figureSpec: stem.figureSpec,
      origin: family.origin,
    },
  };
}
