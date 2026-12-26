import { Prisma } from "@prisma/client";
import { updateLockedRows } from "../../../db/backfill-problem-actual-format";
import {
  classifyFact,
  matchesFact,
  type FormatRow,
  type SqlClient,
} from "../../../db/problem-actual-format";
import { readApprovalRows, type Wanted } from "../../engine-approval/rows";

/** 형식 세 칸을 채운 뒤의 행을 승인 도구와 같은 기준으로 견준다. 일부만 채워져 있어도 덮어쓰지 않는다. */
export async function common1Survey(
  tx: Pick<SqlClient, "$queryRaw">,
  wanted: Wanted[],
  version: string,
) {
  const rows = await readApprovalRows(
    tx,
    wanted.map((w) => w.externalId),
    true,
  );
  const todo: FormatRow[] = [];
  const faults: string[] = [];
  let existing = 0;
  for (const want of wanted) {
    const r = rows.get(want.externalId);
    if (!r) continue;
    const row: FormatRow = {
      ...r,
      questionGroupKey: r.groupKey,
      actualFormat: r.actualFormat as FormatRow["actualFormat"],
    };
    const fact = classifyFact(row, version);
    const why = want.faults({ ...r, ...fact });
    if (!r.plain) why.push("출처 칸");
    if (r.approvedDigest !== null) {
      if (r.approvedDigest !== want.rowDigest) why.push("다른 승인");
      else existing++;
    }
    if (!matchesFact(row, fact)) {
      if (
        row.actualFormat !== null ||
        row.actualFormatVersion !== null ||
        row.actualFormatDigest !== null ||
        r.approvedDigest !== null
      )
        why.push("이미 값이나 승인이 있다");
      else if (!why.length) todo.push(row);
    }
    if (why.length) faults.push(`${r.externalId}: ${why.join(" · ")}`);
  }
  return { found: rows.size, wrong: faults.length, faults, todo, existing };
}

/** 한 거래에서 260행과 메타데이터를 먼저 잡는다. 그 사이 달라진 행이 있으면 한 칸도 쓰지 않는다. */
export async function fillCommon1(
  tx: SqlClient,
  wanted: Wanted[],
  version: string,
  journal: (entry: unknown) => void,
) {
  const ids = wanted.map((w) => w.externalId);
  await tx.$queryRaw(Prisma.sql`SELECT p.id::text FROM public.problem p
    WHERE p.external_id = ANY(${ids}::text[]) ORDER BY p.id FOR UPDATE`);
  await tx.$queryRaw(Prisma.sql`SELECT m.problem_id::text FROM public.problem_metadata m
    JOIN public.problem p ON p.id = m.problem_id
    WHERE p.external_id = ANY(${ids}::text[]) ORDER BY p.id FOR SHARE OF m`);
  const now = await common1Survey(tx, wanted, version);
  if (now.found !== ids.length || now.wrong)
    throw new Error(now.faults[0] ?? "명부에 있는 문항이 사라졌다");
  // `updateLockedRows` 는 한 번에 200행까지만 받는다. 위에서 모두 잡았으므로 나누어 써도 한 거래다.
  let written = 0;
  for (let i = 0; i < now.todo.length; i += 200)
    written += await updateLockedRows(tx, now.todo.slice(i, i + 200), version, journal);
  if (written !== now.todo.length) throw new Error("형식을 채운 수가 다르다");
  return written;
}
