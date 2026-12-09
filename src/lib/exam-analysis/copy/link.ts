/**
 * 잇기 — 고른 행의 지점 · 사람 · 학생 id(mathlab cuid)를 오늘의수학 id(uuid)로 바꾸고, 칸 이름을 대상 이름으로.
 *
 * 🔴 사람은 이름 · 이메일로 맞추지 않는다 — 원장님이 확인한 짝 표(저장소 밖 파일)로만 잇는다.
 * 짝이 없는 값이 하나라도 있으면 아무것도 내지 않고 전부 밝혀 멈춘다(쓰기 전에).
 */
import type { Selection } from "./select";
import { COPY_TABLES, type LinkKind } from "./tables";
import type { Row } from "./sql";

export interface Links {
  readonly branch: ReadonlyMap<string, string>;
  readonly person: ReadonlyMap<string, string>;
  readonly student: ReadonlyMap<string, string>;
}

/** "원본표.칸" → 가리키는 줄 수 */
export type RefCounts = Record<string, number>;

export type RequiredLinks = Record<LinkKind, Map<string, RefCounts>>;

/** 대상 표 이름 → 행(대상 칸 이름 · 글 값) */
export type TargetRows = Record<string, Row[]>;

export class MissingLinkError extends Error {
  constructor(
    readonly missing: readonly {
      kind: LinkKind;
      id: string;
      refs: RefCounts;
    }[],
  ) {
    super(
      `짝이 없는 값 ${missing.length}개 — ${missing
        .map((m) => `${m.kind} ${m.id}`)
        .join(", ")}. 아무것도 쓰지 않고 멈춘다.`,
    );
  }
}

export function requiredLinks(selection: Selection): RequiredLinks {
  const required: RequiredLinks = {
    branch: new Map(),
    person: new Map(),
    student: new Map(),
  };
  for (const table of COPY_TABLES) {
    const rows = selection.tables[table.source]?.kept ?? [];
    for (const column of table.columns) {
      if (!column.link) continue;
      for (const row of rows) {
        const value = row[column.source];
        if (value === null || value === undefined) continue;
        const counts = required[column.link].get(value) ?? {};
        const key = `${table.source}.${column.source}`;
        counts[key] = (counts[key] ?? 0) + 1;
        required[column.link].set(value, counts);
      }
    }
  }
  return required;
}

export function linkRows(selection: Selection, links: Links): TargetRows {
  const required = requiredLinks(selection);
  const missing = (["branch", "person", "student"] as const).flatMap((kind) =>
    [...required[kind]]
      .filter(([id]) => !links[kind].has(id))
      .map(([id, refs]) => ({ kind, id, refs })),
  );
  if (missing.length) throw new MissingLinkError(missing);

  const out: TargetRows = {};
  for (const table of COPY_TABLES) {
    out[table.target] = (selection.tables[table.source]?.kept ?? []).map(
      (row) =>
        Object.fromEntries(
          table.columns.map((column) => {
            if (!(column.source in row))
              throw new Error(
                `${table.source}.${column.source} 칸을 읽지 않았다 — 멈춘다`,
              );
            const value = row[column.source];
            return [
              column.target,
              column.link && value !== null
                ? links[column.link].get(value)!
                : value,
            ];
          }),
        ),
    );
  }
  return out;
}
