/**
 * 문제은행에 이미 실린 자체 문항의 조사를 제자리에서 바로잡는다 — `content` · `solution` 과 거기 딸린 값만.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/qa/fix-bank-josa.ts                      # 드라이런(읽기만)
 *   ALLOW_SHARED_IMPORT=1 … fix-bank-josa.ts --label <이름> --apply
 *   ALLOW_SHARED_IMPORT=1 … fix-bank-josa.ts --revert <원장.json>
 *   … fix-bank-josa.ts --settle <원장.json> [--apply]                 # 묶음 키 · 형식 칸 되맞추기(없으면 세기만)
 *
 * · 대상은 엔진(`engine`) · 객관식 재고(`mcq-stock`) · 추론 서술형(`reasoning:`)이다. 교과서(`tb`)와 강의 확인 문제는
 *   검토 판정이 글자에 묶여 있어(글이 바뀌면 다시 잠긴다) 손대지 않고 수만 찍는다.
 * · 규칙은 새 문항이 나가는 자리와 같은 함수다 — 엔진 갱신 도구가 다시 돌아도 옛 조사로 되돌아가지 않는다.
 * · 조사만 바뀌는지 본다: 조사 글자를 지운 글이 앞뒤로 같아야 하고, 한 번 더 고쳐도 그대로여야 한다.
 * · 발문이 바뀌면 `actual_format_digest`(본문 · 정답의 지문)를 다시 쓴다. 형식 판정이 달라지는 행은 멈춘다.
 * · 부가 정보(`problem_metadata`)는 트리거가 지운다 — 유형 · 씨앗은 그대로라 같은 거래에서 되넣고, 채점 기준의 글만 같이 고친다.
 * · 글이 바뀌면 트리거가 묶음 키(`question_group_key`)와 형식 칸을 비운다 — 풀이만 바뀌어도 그렇다. 쓴 뒤에
 *   되맞춘다: 키는 **전에 있던 행에만**(옛 지문으로 되짚는다), 지금 글로도 짝이 증명될 때만 같은 값으로 넣는다.
 * · 원장은 DB 보다 먼저 쓴다(덮어쓰지 않는다). 되돌리기는 지금 값이 우리가 쓴 값일 때만.
 */
import {
  refreshActualFormats,
  classifyFact,
} from "../../src/lib/problem/writeActualFormat";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { fixJosaFaults } from "../../src/lib/elementary/rules";
import { practiceJosa } from "../../src/lib/examStudy/practiceJosa";
import { actualFormatDigest } from "../../src/lib/problem/actualFormat";
import {
  lockProblemMetadata,
  readProblemMetadata,
  restoreProblemMetadata,
} from "../../src/lib/problem/metadata/keep";
import { classifyFormat } from "../../src/lib/problem/provenance";
import {
  parseQuestionExternalId,
  proveQuestionPair,
  QUESTION_PAIR_SELECT,
} from "../../src/lib/problem/questionPairProof";
import { fixWordJosa } from "../../src/lib/problem/wordJosa";

const LEDGERS = "scripts/import/ledgers";
const CHUNK = 100;
const JOSA = /으로|로|을|를|이|가|은|는|과|와/g;

interface Text {
  content: string;
  solution: string | null;
  actualFormatDigest: string | null;
  metadata: string | null;
}
interface Change {
  id: string;
  externalId: string;
  before: Text;
  after: Text;
}

const allowWrite = () => {
  if (process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("공유 DB 쓰기는 기본 차단이다 — ALLOW_SHARED_IMPORT=1");
};
const engineJosa = (text: string) => fixWordJosa(fixJosaFaults(text));
const fixerOf = (externalId: string | null) =>
  !externalId
    ? null
    : externalId.startsWith("engine")
      ? engineJosa
      : /^(mcq-stock-|reasoning:)/.test(externalId)
        ? practiceJosa
        : null;

const db = new PrismaClient();

/** 고친 글 — 조사 말고 다른 것이 바뀌거나 규칙이 한 번에 끝나지 않으면 던진다. */
function fixed(fix: (text: string) => string, text: string, label: string) {
  const after = fix(text);
  if (after.replace(JOSA, "") !== text.replace(JOSA, ""))
    throw new Error(`조사 말고 다른 글자가 바뀐다: ${label}`);
  if (fix(after) !== after) throw new Error(`한 번에 안 끝난다: ${label}`);
  return after;
}

/** 부가 정보 가운데 채점 기준(`details.rubric`)의 글만 고친다. 나머지는 바이트까지 그대로다. */
function fixedMetadata(
  fix: (text: string) => string,
  snapshot: string | null,
  label: string,
) {
  if (!snapshot) return snapshot;
  const row = JSON.parse(snapshot) as { details?: { rubric?: unknown } };
  if (!row.details?.rubric) return snapshot;
  const walk = (value: unknown): unknown =>
    typeof value === "string"
      ? fixed(fix, value, label)
      : Array.isArray(value)
        ? value.map(walk)
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).map(([key, v]) => [key, walk(v)]),
            )
          : value;
  const rubric = walk(row.details.rubric);
  if (JSON.stringify(rubric) === JSON.stringify(row.details.rubric))
    return snapshot;
  row.details.rubric = rubric;
  return JSON.stringify(row);
}

async function plan(): Promise<Change[]> {
  const changes: Change[] = [];
  const skipped: Record<string, number> = {};
  let last = "00000000-0000-0000-0000-000000000000";
  let seen = 0;
  for (;;) {
    const rows = await db.problem.findMany({
      where: { id: { gt: last } },
      orderBy: { id: "asc" },
      take: 5000,
      select: {
        id: true,
        externalId: true,
        content: true,
        answer: true,
        solution: true,
        questionType: true,
        problemType: true,
        familyKey: true,
        questionGroupKey: true,
        actualFormat: true,
        actualFormatDigest: true,
      },
    });
    if (!rows.length) break;
    seen += rows.length;
    last = rows.at(-1)!.id;
    for (const row of rows) {
      const fix = fixerOf(row.externalId);
      if (!fix) {
        if (
          engineJosa(row.content) !== row.content ||
          engineJosa(row.solution ?? "") !== (row.solution ?? "")
        ) {
          const kind = /^[a-z]+/.exec(row.externalId ?? "")?.[0] ?? "이름 없음";
          skipped[kind] = (skipped[kind] ?? 0) + 1;
        }
        continue;
      }
      const label = row.externalId!;
      const content = fixed(fix, row.content, label);
      const solution =
        row.solution === null ? null : fixed(fix, row.solution, label);
      if (content === row.content && solution === row.solution) continue;
      const next = { ...row, content, solution };
      if (
        row.actualFormat !== null &&
        classifyFormat(next) !== classifyFormat(row)
      )
        throw new Error(`형식 판정이 달라진다: ${label}`);
      if (
        row.actualFormatDigest !== null &&
        row.actualFormatDigest !== actualFormatDigest(row)
      )
        throw new Error(`형식 지문이 이미 어긋나 있다: ${label}`);
      changes.push({
        id: row.id,
        externalId: label,
        before: {
          content: row.content,
          solution: row.solution,
          actualFormatDigest: row.actualFormatDigest,
          metadata: null,
        },
        after: {
          content,
          solution,
          actualFormatDigest:
            row.actualFormatDigest === null ? null : actualFormatDigest(next),
          metadata: null,
        },
      });
    }
  }
  const metadata = await readProblemMetadata(
    db,
    changes.map((c) => c.id),
  );
  for (const change of changes) {
    change.before.metadata = metadata.get(change.id) ?? null;
    change.after.metadata = fixedMetadata(
      fixerOf(change.externalId)!,
      change.before.metadata,
      change.externalId,
    );
  }
  console.log(`본 행 ${seen} · 바꿀 행 ${changes.length}`);
  console.log("손대지 않은 행(출처별)", skipped);
  return changes;
}

/** `jsonb` 는 열쇠 차례를 지키지 않는다 — 뜻으로 견준다. */
const canonical = (snapshot: string | null | undefined) => {
  const sort = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sort)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .sort(([a], [b]) => (a < b ? -1 : 1))
              .map(([key, v]) => [key, sort(v)]),
          )
        : value;
  return snapshot ? JSON.stringify(sort(JSON.parse(snapshot))) : null;
};

async function write(changes: Change[], revert = false): Promise<void> {
  for (let i = 0; i < changes.length; i += CHUNK) {
    const part = changes.slice(i, i + CHUNK);
    const ids = part.map((c) => c.id);
    await db.$transaction(
      async (tx) => {
        const kept = await lockProblemMetadata(tx, ids);
        for (const { id, externalId, before, after } of part) {
          if (canonical(kept.get(id)) !== canonical(before.metadata))
            throw new Error(`부가 정보가 그사이 바뀌었다: ${externalId}`);
          // 옛 원장의 지문은 키 복원 뒤 값이다. 정착 전에 끊긴 거래의 되돌림도
          // 현재 글과 트리거가 지운 키로 계산한 지문이 맞을 때만 허용한다.
          let digest = before.actualFormatDigest;
          if (revert) {
            const live = await tx.problem.findUniqueOrThrow({
              where: { id },
              select: { ...QUESTION_PAIR_SELECT, actualFormatDigest: true },
            });
            if (live.actualFormatDigest !== digest) {
              if (live.actualFormatDigest !== actualFormatDigest(live))
                throw new Error(`되돌릴 지문이 다르다: ${externalId}`);
              if (digest !== null) {
                // 묶음이 풀린 직후라면 원장의 지문을 같은 짝의 키로 재현해야 한다.
                const partner = await tx.problem.findUnique({
                  where: { externalId: partnerOf(externalId) },
                  select: QUESTION_PAIR_SELECT,
                });
                const proof = partner && proveQuestionPair([live, partner]);
                if (
                  live.questionGroupKey !== null ||
                  !proof?.ok ||
                  digest !==
                    actualFormatDigest({ ...live, questionGroupKey: proof.key })
                )
                  throw new Error(`되돌릴 짝의 지문이 다르다: ${externalId}`);
              }
              digest = live.actualFormatDigest;
            }
          }
          const { count } = await tx.problem.updateMany({
            where: {
              id,
              content: before.content,
              solution: before.solution,
              actualFormatDigest: digest,
            },
            data: {
              content: after.content,
              solution: after.solution,
            },
          });
          if (count !== 1) throw new Error(`지금 값이 다르다: ${externalId}`);
          if (after.metadata)
            await restoreProblemMetadata(tx, id, after.metadata, externalId);
        }
        await refreshActualFormats(tx, ids);
        const now = await readProblemMetadata(tx, ids);
        for (const { id, externalId, after } of part)
          if (canonical(now.get(id)) !== canonical(after.metadata))
            throw new Error(`부가 정보가 달라졌다: ${externalId}`);
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
    console.log(`${Math.min(i + CHUNK, changes.length)}/${changes.length}`);
  }
}

const partnerOf = (externalId: string) =>
  externalId.includes("|단답형")
    ? externalId.replace("|단답형", "|객관식")
    : externalId.replace("|객관식", "|단답형");

/** 글을 쓴 뒤 트리거가 비운 묶음 키와 형식 칸을 되맞춘다. 여러 번 돌려도 같다. */
async function settle(changes: Change[], apply: boolean): Promise<void> {
  const count = { 키되돌림: 0, 키있음: 0, 형식채움: 0 };
  const unproved: string[] = [];
  for (let i = 0; i < changes.length; i += CHUNK) {
    const part = changes.slice(i, i + CHUNK);
    await db.$transaction(
      async (tx) => {
        const rows = await tx.problem.findMany({
          where: {
            externalId: {
              in: part.flatMap((c) => [c.externalId, partnerOf(c.externalId)]),
            },
          },
          select: { ...QUESTION_PAIR_SELECT, actualFormat: true },
        });
        const byId = new Map(rows.map((row) => [row.externalId, row]));
        for (const { externalId, before, after } of part) {
          const row = byId.get(externalId);
          if (!row || ![before, after].some((t) => t.content === row.content))
            throw new Error(`원장의 글이 아니다: ${externalId}`);
          let key = row.questionGroupKey;
          const hadKey =
            before.actualFormatDigest !== null &&
            before.actualFormatDigest !==
              actualFormatDigest({
                ...row,
                content: before.content,
                questionGroupKey: null,
              });
          if (key) count.키있음 += 1;
          else if (hadKey && parseQuestionExternalId(externalId)) {
            const partner = byId.get(partnerOf(externalId));
            const proof = partner && proveQuestionPair([row, partner]);
            const was =
              proof?.ok &&
              before.actualFormatDigest ===
                actualFormatDigest({
                  ...row,
                  content: before.content,
                  questionGroupKey: proof.key,
                });
            if (!proof?.ok || !was) {
              unproved.push(
                `${externalId} ${proof && !proof.ok ? proof.reason : "짝 없음 · 옛 키와 다름"}`,
              );
            } else {
              key = proof.key;
              count.키되돌림 += 1;
            }
          }
          const keyed = key !== row.questionGroupKey;
          if (!keyed && row.actualFormat !== null) continue;
          count.형식채움 += 1;
          if (!apply) continue;
          const where = {
            id: row.id,
            content: row.content,
            solution: row.solution,
          };
          // 키가 바뀌면 트리거가 형식 칸을 또 비운다 — 키 먼저, 형식 나중.
          if (keyed) {
            const done = await tx.problem.updateMany({
              where: { ...where, questionGroupKey: null },
              data: { questionGroupKey: key },
            });
            if (done.count !== 1)
              throw new Error(`그사이 바뀌었다: ${externalId}`);
          }
          const done = await tx.problem.updateMany({
            where: { ...where, questionGroupKey: key },
            data: classifyFact({ ...row, questionGroupKey: key }),
          });
          if (done.count !== 1)
            throw new Error(`그사이 바뀌었다: ${externalId}`);
        }
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
  }
  console.log(apply ? "되맞춤" : "되맞출 것(세기만)", count);
  if (unproved.length)
    console.log("키를 못 되돌린 행", unproved.length, unproved.slice(0, 20));
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--revert") {
    allowWrite();
    const ledger = JSON.parse(readFileSync(args[1]!, "utf8")) as Change[];
    await write(
      ledger.map((c) => ({ ...c, before: c.after, after: c.before })),
      true,
    );
    await settle(ledger, true);
    return;
  }
  if (args[0] === "--settle") {
    const apply = args.includes("--apply");
    if (apply) allowWrite();
    await settle(JSON.parse(readFileSync(args[1]!, "utf8")), apply);
    return;
  }
  const changes = await plan();
  const out = args.indexOf("--out");
  if (out >= 0) writeFileSync(args[out + 1]!, JSON.stringify(changes));
  if (!args.includes("--apply")) {
    console.log("드라이런이다 — 쓰지 않았다.");
    return;
  }
  allowWrite();
  const label = args[args.indexOf("--label") + 1];
  if (!args.includes("--label") || !/^[a-z0-9-]+$/.test(label ?? ""))
    throw new Error("--label <영문 소문자 · 숫자 · 줄표> 가 필요하다");
  mkdirSync(LEDGERS, { recursive: true });
  writeFileSync(
    `${LEDGERS}/bank-josa-${label}.json`,
    JSON.stringify(changes, null, 1),
    { flag: "wx" },
  );
  await write(changes);
  await settle(changes, true);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
