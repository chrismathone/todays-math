/**
 * 회복 명부를 만든다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/adoption/build.ts \
 *     <extract.ts 의 출력> <회복 산출물 폴더> <재생 폴더> <출력 manifest.json.gz>
 *
 * 운영에서 뜬 행이 처음 엔진의 글과 다르거나, 새 행이 지금 엔진의 글과 다르거나, 관계가 어긋나면 파일을 쓰지 않는다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import {
  generateHighGapRevision,
  REVISED,
} from "../../../../src/lib/high/gapRevision/common1";
import { REVISED_ROUND2 } from "../../../../src/lib/high/gapRevision/common1Round2";
import { parseHighExternalId } from "../../../../src/lib/high/loadKey";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "../../../../src/lib/problem/actualFormat";
import { classifyFormat } from "../../../../src/lib/problem/provenance";
import { proveQuestionPair } from "../../../../src/lib/problem/questionPairProof";
import { formatRuleVersion } from "../../../db/problem-actual-format";
import { stableId } from "../../bank/double/keys";
import {
  approvalKeyOf,
  bodyDigest,
  face,
  insertFaults,
  metadataDigest,
  RECOVERY_VERSION,
  relationFaults,
  rowFaults,
  stem,
  type Body,
  type Manifest,
  type RecoveryRow,
  type StoredRow,
} from "./manifest";
import { replayStored } from "./stored";

type Live = Body & {
  id: string;
  directUseAllowed: boolean;
  questionGroupKey: string | null;
  metadata: {
    schema_version: 1;
    content_domain: ProblemMetadata["contentDomain"];
    ability_domain: ProblemMetadata["abilityDomain"];
    type_key: string;
    provenance: "engine";
    details: ProblemMetadata["details"];
  };
};
type Mark = { mark: string; value: string; mistake: string };
type Recovered = {
  externalId: string;
  type: string;
  difficulty: RecoveryRow["difficulty"];
  questionType: RecoveryRow["questionType"];
  after: { waitsFor: string[]; metadata: ProblemMetadata };
  conceptEvidence: { concept: string; solutionLine: string }[];
};

const [liveFile, recoveredDir, replayDir, out] = process.argv.slice(2);
if (!liveFile || !recoveredDir || !replayDir || !out)
  throw new Error("추출본 · 회복 폴더 · 재생 폴더 · 출력 파일이 필요하다");
const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;
const rowsOf = <T>(file: string) => json<{ rows: T[] }>(file).rows;
const recoveredOf = (dir: string) =>
  rowsOf<Recovered>(path.join(dir, "메타데이터-회복.json"));

/** 옛 유형 넷은 대체 유형이 대신한다 — classify_common1.py 의 명부와 같다. */
const STANDS_IN: Record<string, readonly string[]> = {
  "H1-901": ["H1-024", "H1-027", "H1-067"],
  "H1-902": ["H1-024", "H1-027", "H1-067"],
  "H1-903": ["H1-007"],
  "H1-904": ["H1-078"],
  "H1-905": ["H1-086"],
};
const typeOf = (id: string) => parseHighExternalId(id)!.typeKey.split("|")[2]!;

/** 계약의 꼴로 옮긴다. 오답의 까닭은 «③ $32$ 까닭» 한 줄, 옛 행의 열쇠는 검증 줄에 둔다. */
function contractMetadata(m: ProblemMetadata, oldId: string | undefined) {
  const { distractorMarks, generation, ...rest } = m.details as Omit<
    ProblemMetadata["details"],
    "distractorMarks" | "generation"
  > & {
    distractorMarks?: Mark[];
    generation: NonNullable<ProblemMetadata["details"]["generation"]> & {
      revisionOf?: string;
    };
  };
  const plain = { ...generation };
  delete plain.revisionOf;
  return {
    ...m,
    details: {
      ...rest,
      ...(distractorMarks?.length && {
        distractorMarks: distractorMarks.map(
          (d) => `${d.mark} ${d.value} ${d.mistake}`,
        ),
      }),
      generation: plain,
      verification: [
        ...(rest.verification ?? []),
        ...(oldId ? [`revision-of: ${oldId}`] : []),
      ],
    },
  } satisfies ProblemMetadata;
}

async function main() {
  const live = json<{
    capturedAt: string;
    rows: Live[];
    units: { id: string; chapter: string; section: string }[];
    others: { externalId: string | null; content: string }[];
    references: Record<string, Record<string, number>>;
  }>(liveFile!);
  const problems: string[] = [];
  const byId = new Map(live.rows.map((r) => [r.externalId, r]));
  const contract = (r: Live): ProblemMetadata => ({
    schemaVersion: r.metadata.schema_version,
    contentDomain: r.metadata.content_domain,
    abilityDomain: r.metadata.ability_domain,
    typeKey: r.metadata.type_key,
    provenance: r.metadata.provenance,
    details: r.metadata.details,
  });
  const formatDigest = (b: Body, groupKey: string | null) =>
    actualFormatDigest({ ...b, questionGroupKey: groupKey });

  const replayed = await replayStored(
    live.rows.map((r) => r.externalId),
    live.units,
  );
  const stored: StoredRow[] = live.rows.map((r) => {
    const again = replayed.get(r.externalId)!;
    if (bodyDigest(again) !== bodyDigest(r) || again.unitId !== r.unitId)
      problems.push(`${r.externalId}: 처음 엔진의 글과 다르다`);
    if (metadataDigest(again.metadata) !== metadataDigest(contract(r)))
      problems.push(`${r.externalId}: 처음 적재한 메타데이터와 다르다`);
    return {
      id: r.id,
      externalId: r.externalId,
      unitId: r.unitId,
      difficulty: r.difficulty as StoredRow["difficulty"],
      allowed: r.directUseAllowed,
      groupKey: r.questionGroupKey,
      rowDigest: bodyDigest(r),
      metadataDigest: metadataDigest(contract(r)),
      formatDigest: formatDigest(r, r.questionGroupKey),
    };
  });

  const rows: RecoveryRow[] = [];
  const add = (
    action: RecoveryRow["action"],
    x: Recovered,
    body: Body,
    id: string,
    groupKey: string | null,
    replaces: string[],
  ) => {
    const metadata: ProblemMetadata = contractMetadata(
      x.after.metadata,
      action === "insert" && !(x.type in STANDS_IN) ? replaces[0] : undefined,
    );
    if (x.after.waitsFor.length && action === "insert")
      problems.push(`${x.externalId}: 개념 등록을 기다린다`);
    metadata.details.approvalKey = approvalKeyOf(body, groupKey, metadata);
    rows.push({
      action,
      type: x.type,
      id,
      externalId: x.externalId,
      familyKey: body.familyKey,
      unitId: body.unitId,
      section: body.section,
      difficulty: x.difficulty,
      questionType: x.questionType,
      groupKey,
      actualFormat: classifyFormat({
        ...body,
        questionGroupKey: groupKey,
      } as never),
      actualFormatDigest: formatDigest(body, groupKey),
      rowDigest: bodyDigest(body),
      metadata,
      replaces,
      evidence: x.conceptEvidence.map((e) => ({
        concept: e.concept,
        line: e.solutionLine,
      })),
      structure: metadata.details.solutionBranch ?? "",
      ...(action === "insert" && { body }),
    });
  };
  const pick = (r: Body, difficulty: string): Body => ({
    externalId: r.externalId,
    familyKey: r.familyKey,
    unitId: r.unitId,
    grade: r.grade,
    section: r.section,
    difficulty,
    problemType: r.problemType,
    questionType: r.questionType,
    content: r.content,
    answer: r.answer,
    solution: r.solution,
    figureSvg: r.figureSvg,
  });

  for (const [action, dir] of [
    ["metadata", "회복-1단계-메타데이터/1차분"],
    ["metadata", "회복-1단계-메타데이터/2차분"],
    ["difficulty", "회복-4단계-난도만"],
  ] as const)
    for (const x of recoveredOf(path.join(recoveredDir!, dir))) {
      const old = byId.get(x.externalId)!;
      if (action === "difficulty") {
        // 새 판 함수가 있는 유형은 그 함수의 난도와 같아야 한다. 없는 유형(H1-003 · H1-055)은 판정표의 근거 문장만 있다.
        const book = [REVISED, REVISED_ROUND2].find((t) => x.type in t);
        const at = parseHighExternalId(x.externalId)!;
        if (
          book &&
          generateHighGapRevision(x.type, at.seed, at.variant, book)
            .difficulty !== x.difficulty
        )
          problems.push(`${x.externalId}: 새 난도가 새 판과 다르다`);
        const refs = Object.entries(live.references[old.id] ?? {}).filter(
          ([k, n]) => n > 0 && k !== "public.problem_metadata.problem_id",
        );
        if (refs.length) problems.push(`${x.externalId}: 쓰인 기록이 있다`);
      }
      add(action, x, pick(old, x.difficulty), old.id, old.questionGroupKey, []);
    }

  const recovered = new Set(rows.map((r) => r.externalId));
  type Made = Body & {
    metadata: { details: { generation: { revisionOf?: string } } };
  };
  const revised = new Set(
    ["새-판-1차", "새-판-2차"].flatMap((name) =>
      rowsOf<Made>(path.join(replayDir!, name, "새-판-행.json")).map(
        (r) => r.metadata.details.generation.revisionOf!,
      ),
    ),
  );
  for (const name of ["새-판-1차", "새-판-2차", "대체-1차", "대체-2차"]) {
    const dir = path.join(replayDir!, name);
    const made = new Map(
      rowsOf<Made>(path.join(dir, "새-판-행.json")).map((r) => [
        r.externalId,
        r,
      ]),
    );
    const list = recoveredOf(dir);
    if (list.length !== made.size) problems.push(`${name}: 행 수가 다르다`);
    const pairs = new Map<string, Body[]>();
    for (const x of list) {
      const r = made.get(x.externalId)!;
      const unit = live.units.filter((u) => u.section === r.section);
      if (unit.length !== 1)
        throw new Error(`단원이 하나가 아니다: ${r.section}`);
      const body = pick({ ...r, unitId: unit[0]!.id }, r.difficulty);
      const from = r.metadata.details.generation.revisionOf;
      if (from) {
        const old = byId.get(from)!;
        const value = (b: Body) =>
          b.questionType === "객관식"
            ? b.content
                .split("\n")
                .find((l) => l[0] === b.answer)!
                .slice(2)
            : b.answer;
        // 같은 문항이라는 증거: 발문 · 답의 값 · 그림이 글자까지 같다. 그래서 옛 묶음 열쇠를 이어받는다.
        if (
          !old.questionGroupKey ||
          stem(old.content) !== stem(body.content) ||
          value(old) !== value(body) ||
          old.figureSvg !== body.figureSvg
        )
          problems.push(`${x.externalId}: 옛 행과 같은 문항이 아니다`);
        add("insert", x, body, stableId(x.externalId), old.questionGroupKey, [
          from,
        ]);
        continue;
      }
      const key = x.externalId.replace(/\|[^|]+$/, "");
      pairs.set(key, [...(pairs.get(key) ?? []), body]);
    }
    for (const pair of pairs.values()) {
      const proof = proveQuestionPair(
        pair.map((b) => ({
          ...b,
          id: stableId(b.externalId),
          source: "manual",
          originProblemId: null,
          sourceMaterialId: null,
          figureUrls: [],
          figureDims: [],
          figureSourceMm: [],
          choiceFigureIndex: [],
          figureSource: b.figureSvg ? "engine" : null,
        })),
      );
      if (!proof.ok) {
        problems.push(`${pair[0]!.externalId}: 짝이 아니다 ${proof.reason}`);
        continue;
      }
      for (const b of pair) {
        const type = typeOf(b.externalId);
        const olds = live.rows
          .filter(
            (r) =>
              STANDS_IN[type]!.includes(typeOf(r.externalId)) &&
              !recovered.has(r.externalId) &&
              !revised.has(r.externalId),
          )
          .map((r) => r.externalId);
        add(
          "insert",
          list.find((x) => x.externalId === b.externalId)!,
          b,
          stableId(b.externalId),
          proof.key,
          olds,
        );
      }
    }
  }

  // 잠긴 채 남는 옛 행 가운데 발문과 그림이 같은 것은 모두 짝으로 적는다. 단답형만 되살아난 문항
  // (예: H1-067 v6)은 잠긴 객관식이 짝이다. 여기 적힌 짝만 적재 때 중복 예외가 된다.
  for (const old of live.rows) {
    if (recovered.has(old.externalId)) continue;
    for (const r of rows)
      if (
        face(r.body ?? byId.get(r.externalId)!) === face(old) &&
        !r.replaces.includes(old.externalId)
      )
        r.replaces = [...r.replaces, old.externalId];
  }

  const manifest: Manifest = {
    version: RECOVERY_VERSION,
    capturedAt: live.capturedAt,
    formatVersion: ACTUAL_FORMAT_VERSION,
    codeFormatVersion: formatRuleVersion(),
    stored,
    rows,
  };
  problems.push(...relationFaults(manifest));
  const otherStems = new Set(live.others.map((o) => stem(o.content)));
  for (const r of rows) {
    const old = byId.get(r.externalId);
    const faults = old
      ? rowFaults(r, pick(old, r.difficulty))
      : await insertFaults(r);
    if (otherStems.has(stem((r.body ?? old!).content)))
      faults.push("다른 문항과 발문이 같다");
    for (const f of faults) problems.push(`${r.externalId}: ${f}`);
  }
  const tally: Record<string, number> = {};
  for (const r of rows) tally[r.action] = (tally[r.action] ?? 0) + 1;
  console.log(
    JSON.stringify(
      {
        rows: rows.length,
        tally,
        lockedReplaced: new Set(rows.flatMap((r) => r.replaces)).size,
        problems: problems.length,
        first: problems.slice(0, 30),
      },
      null,
      1,
    ),
  );
  if (problems.length) {
    process.exitCode = 1;
    return;
  }
  writeFileSync(out!, gzipSync(JSON.stringify(manifest), { level: 9 }));
}
void main();
