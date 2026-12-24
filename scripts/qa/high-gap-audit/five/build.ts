/**
 * 다섯 과목 새 판의 명부를 만든다. DB 에 붙지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/five/build.ts <과목별 추출 json…> [--write]
 *
 * 추출은 `../extract.ts`(읽기 전용)의 출력이다. «그대로» 여는 행은 저장된 글이 처음 엔진의 글과 한 글자라도 다르면 멈춘다.
 * 이미 연 행은 앞선 명부(`../open/manifest.ts`)로 안다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Difficulty } from "../../../../src/contracts/difficulty";
import { renderFigureSpec } from "../../../../src/lib/figure/renderFigureSpec";
import { registeredHighGapTypes } from "../../../../src/lib/high/gap";
import { HIGH_GAP_BOOK } from "../../../../src/lib/high/gap/shared";
import { UnusableVariant } from "../../../../src/lib/high/gapRevision/common1";
import { FIVE_BOOKS } from "../../../../src/lib/high/gapRevision/five";
import { parseHighExternalId } from "../../../../src/lib/high/loadKey";
import { proveQuestionPair } from "../../../../src/lib/problem/questionPairProof";
import {
  classifyFact,
  formatRuleVersion,
  sha256,
} from "../../../db/problem-actual-format";
import { problemMetadata } from "../../../import/load-engine-problems";
import { stableId } from "../../bank/double/keys";
import { textKey } from "../../high-items/shape";
import { replayStored } from "../adoption/stored";
import {
  digestOf,
  OPEN_PATH,
  type OpenManifest,
  type OpenRow,
} from "../open/manifest";
import { storedFaults, type Extract, type ExtractRow } from "../open/stored";
import { notation } from "../replay";
import {
  type Form,
  formsOf,
  type Kind,
  stemOf,
  type StoredForm,
} from "./forms";
import {
  FIVE_PATH,
  FIVE_VERSION,
  type FiveBody,
  fiveFaults,
  type FiveManifest,
  type FiveRow,
  isNew,
  type NewRow,
} from "./manifest";

const KINDS = ["단답형", "객관식"] as const;
const labels = new Map(
  registeredHighGapTypes().map((t) => [t.key, t.rpmTitle]),
);

async function main() {
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!files.length) throw new Error("추출 파일이 필요하다");
  const opened = new Set(
    (
      JSON.parse(
        gunzipSync(readFileSync(OPEN_PATH)).toString("utf8"),
      ) as OpenManifest
    ).rows.map((r) => r.externalId),
  );
  const formatVersion = formatRuleVersion();
  const rows: FiveRow[] = [];
  const faults: string[] = [];
  const dropped: string[] = [];
  const covered = new Set<string>();
  /** 은행에 같이 나가는 문항의 얼굴 → 주인 */
  const faces = new Map<string, string>();
  let loose = 0;
  for (const file of files) {
    const x = JSON.parse(readFileSync(file, "utf8")) as Extract;
    const byId = new Map(x.rows.map((r) => [r.externalId, r]));
    const made = await replayStored([...byId.keys()], x.units);
    const others = new Set(x.others.map((o) => textKey(stemOf(o.content))));
    const factOf = (
      b: FiveBody & { metadata: NewRow["metadata"] },
      id: string,
      questionGroupKey: string | null,
    ) =>
      classifyFact(
        {
          ...b,
          id,
          questionGroupKey,
          actualFormat: null,
          actualFormatVersion: null,
          actualFormatDigest: null,
        } as never,
        formatVersion,
      );
    const add = (
      b: FiveBody & { metadata: NewRow["metadata"] },
      id: string,
      groupKey: string | null,
      action: FiveRow["action"],
    ) => {
      const { metadata, ...body } = b;
      const fact = factOf(b, id, groupKey);
      const base: OpenRow = {
        externalId: b.externalId,
        familyKey: b.familyKey,
        unitId: b.unitId,
        grade: b.grade,
        difficulty: b.difficulty as Difficulty,
        questionType: b.questionType as Kind,
        actualFormat: fact.actualFormat,
        rowDigest: digestOf({
          ...b,
          actualFormat: fact.actualFormat,
          actualFormatDigest: fact.actualFormatDigest,
        }),
      };
      rows.push(
        action === "그대로"
          ? { ...base, action }
          : {
              ...base,
              action,
              id,
              groupKey,
              actualFormatDigest: fact.actualFormatDigest,
              body,
              metadata,
            },
      );
      for (const f of notation(b as never))
        if (!/^해설: 번호 매김 \s*[①②③④⑤]/.test(f))
          faults.push(`${b.externalId}: ${f}`);
    };
    const claim = (
      face: { content: string; builtIn: boolean; svg: string | null },
      owner: string,
      /** 이미 연 행은 이 명부에 들지 않는다. 새 행과 겹치는지만 본다. */
      isOpen = false,
    ) => {
      // `textKey` 는 보기를 버린다. 보기까지 품은 유형은 보기로 갈리므로 글 전체로 견준다.
      const text = face.builtIn
        ? face.content.replace(/\s+/g, "")
        : textKey(face.content);
      if (!isOpen && !face.builtIn && others.has(textKey(stemOf(face.content))))
        faults.push(`${owner}: 은행의 다른 문항과 발문이 같다`);
      const key = JSON.stringify([text, face.svg]);
      const before = faces.get(key);
      if (before && before !== owner)
        faults.push(`${owner}: ${before} 와 같은 문항이다`);
      faces.set(key, owner);
    };

    for (const book of FIVE_BOOKS)
      for (const [type, entry] of Object.entries(book)) {
        const firstKey = `${HIGH_GAP_BOOK}|${entry.section}|${type}`;
        const olds = new Map<number, Partial<Record<Kind, ExtractRow>>>();
        for (const r of x.rows) {
          const at = parseHighExternalId(r.externalId)!;
          if (at.typeKey !== firstKey) continue;
          covered.add(r.externalId);
          olds.set(at.variant, {
            ...olds.get(at.variant),
            [at.questionType as Kind]: r,
          });
        }
        if (!olds.size) continue;
        const section = entry.target ?? entry.section;
        const unit = x.units.filter((u) => u.section === section);
        if (unit.length !== 1)
          throw new Error(`${type}: 단원이 하나가 아니다 — ${section}`);
        for (const v of [
          ...new Set([...olds.keys(), ...(entry.extra ?? [])]),
        ].sort((a, b) => a - b)) {
          const at = `${type}|${entry.section}|v${v}`;
          const old = olds.get(v) ?? {};
          const live = KINDS.map((k) => old[k]).filter(
            (r): r is ExtractRow => !!r && opened.has(r.externalId),
          );
          for (const r of live)
            claim(
              {
                content: String(r.content),
                builtIn: r.questionType === "객관식" && !old.단답형 && !live[1],
                svg: r.figureSvg as string | null,
              },
              at,
              true,
            );
          if (live.length && live.length === Object.keys(old).length) continue;
          const form = (r?: ExtractRow): StoredForm | undefined =>
            r && {
              open: opened.has(r.externalId),
              difficulty: String(r.difficulty),
              content: String(r.content),
              answer: String(r.answer),
              solution: String(r.solution),
            };
          let spread;
          try {
            spread = formsOf(book, type, v, {
              단답형: form(old.단답형),
              객관식: form(old.객관식),
            });
          } catch (e) {
            if (e instanceof UnusableVariant && entry.drop?.[v])
              dropped.push(`${at}: ${e.message}`);
            else faults.push(`${at}: ${(e as Error).message}`);
            continue;
          }
          const { problem: p, typeKey, familyKey, builtIn, forms } = spread;
          faults.push(...spread.faults.map((f) => `${at}: ${f}`));
          const drawn = p.figureSpec
            ? await renderFigureSpec(p.figureSpec as never)
            : null;
          if (drawn && !drawn.ok) faults.push(`${at}: 그림을 못 그렸다`);
          const drawing = drawn?.ok
            ? { svg: drawn.svg, dropped: drawn.droppedDimensions ?? [] }
            : null;
          const svg = drawing?.svg ?? null;
          const bodyOf = (f: Form) => {
            const origin = `고등 ${typeKey} ${labels.get(firstKey) ?? type}`;
            const body: FiveBody = {
              externalId: f.externalId,
              familyKey,
              unitId: unit[0]!.id,
              grade: x.grade,
              chapter: unit[0]!.chapter,
              section,
              difficulty: p.difficulty,
              // 적재기(load-engine-problems.ts)와 같은 어림
              problemType:
                p.difficulty === "연산" || p.difficulty === "기본"
                  ? "계산"
                  : "활용",
              questionType: f.kind,
              content: f.content,
              answer: f.answer,
              solution: f.solution,
              figureSvg: svg,
            };
            const meta = problemMetadata(
              {
                ...body,
                difficulty: p.difficulty,
                variantKey: typeKey,
                unitKey: `${x.grade} / ${section}`,
                figureSpec: p.figureSpec as Record<string, unknown> | null,
                origin,
              } as never,
              { grade: x.grade, ...unit[0]! },
              drawing,
              {
                typeKey,
                details: {
                  typeLabel: labels.get(firstKey),
                  generation: {
                    familyId: typeKey,
                    seed: parseHighExternalId(f.externalId)!.seed,
                    variant: v,
                  },
                },
              } as never,
            );
            const lines = f.content.split("\n");
            const marks =
              f.kind === "객관식"
                ? p.mistakes.map((m) => {
                    const line = lines.find(
                      (l) => /^[①②③④⑤]/.test(l) && l.slice(2) === m.value,
                    );
                    if (!line)
                      faults.push(
                        `${f.externalId}: 오답의 보기 자리를 못 찾음`,
                      );
                    return `${line} ${m.why}`;
                  })
                : [];
            return {
              ...body,
              metadata: {
                ...meta,
                details: {
                  ...meta.details,
                  ...(marks.length && { distractorMarks: marks }),
                  verification: [
                    ...(meta.details.verification ?? []),
                    ...(f.oldExternalId
                      ? [`revision-of: ${f.oldExternalId}`]
                      : []),
                  ],
                },
              },
            };
          };
          const fresh = forms.filter((f) => f.action === "새 행");
          const kept = forms.filter((f) => f.action === "그대로");
          for (const f of kept) {
            const r = byId.get(f.externalId)!;
            const m = made.get(f.externalId)!;
            const why = storedFaults(m, r);
            if (why.length) faults.push(`${f.externalId}: ${why.join(" · ")}`);
            add(m, r.id, r.questionGroupKey, "그대로");
          }
          const news = fresh.map(bodyOf);
          // 이미 있는 짝에 붙이면 그 묶음의 열쇠를 잇고, 둘 다 새 행이면 짝을 증명해 새로 짓는다.
          const partner =
            live[0] ?? (kept[0] ? byId.get(kept[0].externalId) : undefined);
          let groupKey: string | null = null;
          if (partner) {
            groupKey = partner.questionGroupKey;
            if (news.length && !groupKey) loose++;
          } else if (news.length === 2) {
            const proof = proveQuestionPair(
              news.map((b) => ({
                ...b,
                id: stableId(b.externalId),
                source: "manual",
                originProblemId: null,
                sourceMaterialId: null,
                figureUrls: [],
                figureDims: [],
                figureSourceMm: [],
                choiceFigureIndex: [],
                figureSource: svg ? "engine" : null,
                questionGroupKey: null,
              })),
            );
            if (proof.ok) groupKey = proof.key;
            else faults.push(`${at}: 두 형식의 짝이 아니다 — ${proof.reason}`);
          }
          for (const b of news)
            add(b, stableId(b.externalId), groupKey, "새 행");
          if (forms.length) claim({ content: p.content, builtIn, svg }, at);
        }
      }
    for (const r of x.rows)
      if (!opened.has(r.externalId) && !covered.has(r.externalId))
        faults.push(`${r.externalId}: 새 판이 다루지 않은 막힌 행`);
  }
  const manifest: FiveManifest = {
    version: FIVE_VERSION,
    formatVersion,
    rows: rows.sort((a, b) => (a.externalId < b.externalId ? -1 : 1)),
  };
  faults.push(...fiveFaults(manifest));
  const json = JSON.stringify(manifest) + "\n";
  const write = process.argv.includes("--write") && !faults.length;
  const tally: Record<string, number> = {};
  for (const r of rows)
    for (const k of [
      `${r.grade} ${r.action}`,
      `${r.questionType} ${r.action}`,
      ...(isNew(r) && !r.groupKey ? ["짝 없는 새 행"] : []),
    ])
      tally[k] = (tally[k] ?? 0) + 1;
  console.log(
    JSON.stringify(
      {
        rows: rows.length,
        tally,
        dropped: dropped.length,
        /** 짝이 있는데 옛 행에 묶음 열쇠가 없는 문항 */
        loose,
        faults: faults.length,
        examples: faults.slice(0, 30),
        sha256: sha256(json),
        written: write,
      },
      null,
      1,
    ),
  );
  if (faults.length) process.exitCode = 1;
  else if (write) {
    mkdirSync(path.dirname(FIVE_PATH), { recursive: true });
    writeFileSync(FIVE_PATH, gzipSync(json, { level: 9 }));
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
