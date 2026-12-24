// @vitest-environment node
/**
 * 공통수학2 · 대수 · 미적분1 · 확률과 통계 · 기하에서 막혔던 문항의 새 판과 그 명부.
 * 생성 코드가 명부의 글을 글자까지 다시 만드는지, 버린 발문 · 단답형만 내는 발문이 정말 안 나가는지 본다. DB 는 부르지 않는다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { readWanted } from "../../../scripts/qa/engine-approval/rows";
import {
  FIVE_PATH,
  fiveFaults,
  type FiveManifest,
  isNew,
  type NewRow,
} from "../../../scripts/qa/high-gap-audit/five/manifest";
import { formsOf } from "../../../scripts/qa/high-gap-audit/five/forms";
import {
  OPEN_PATH,
  type OpenManifest,
} from "../../../scripts/qa/high-gap-audit/open/manifest";
import { UnusableVariant } from "@/lib/high/gapRevision/common1";
import { FIVE_BOOKS } from "@/lib/high/gapRevision/five";
import { reviseFive } from "@/lib/high/gapRevision/five/shared";
import { parseHighExternalId } from "@/lib/high/loadKey";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";

const read = <T>(file: string) =>
  JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as T;
const manifest = read<FiveManifest>(FIVE_PATH);
const news = manifest.rows.filter(isNew);
const opened = new Set(
  read<OpenManifest>(OPEN_PATH).rows.map((r) => r.externalId),
);
const entries = FIVE_BOOKS.flatMap((book) =>
  Object.entries(book).map(([type, entry]) => ({ book, type, entry })),
);
const at = (r: { externalId: string }) => {
  const key = parseHighExternalId(r.externalId)!;
  const [, section, type] = key.typeKey.split("|") as [string, string, string];
  return { ...key, section, type };
};
const bookOf = (r: NewRow) => {
  const { section, type } = at(r);
  return entries.find(
    (e) => e.type === type && (e.entry.target ?? e.entry.section) === section,
  )!;
};

it("명부의 앞뒤가 맞고 이미 연 행을 다시 담지 않는다", () => {
  expect(fiveFaults(manifest)).toEqual([]);
  expect(manifest.rows.filter((r) => opened.has(r.externalId))).toEqual([]);
  const wanted = readWanted("five");
  expect(wanted).toHaveLength(manifest.rows.length);
  expect(OPEN_MANIFESTS.map((m) => m.sha256)).toContain(wanted[0]!.manifestSha);
});

it("새 행의 글은 지금 생성 코드가 만드는 글과 글자까지 같다", () => {
  const bad: string[] = [];
  for (const r of news) {
    const { book, type } = bookOf(r);
    const made = formsOf(book, type, at(r).variant, {}).forms.find(
      (f) => f.kind === r.questionType,
    );
    if (
      !made ||
      made.externalId !== r.externalId ||
      made.content !== r.body.content ||
      made.answer !== r.body.answer ||
      made.solution !== r.body.solution
    )
      bad.push(r.externalId);
  }
  expect(bad).toEqual([]);
});

it("객관식의 보기는 다섯이고, 이름 붙은 실수가 있는 유형은 오답 넷에 까닭이 있다", () => {
  const bad: string[] = [];
  for (const r of news) {
    if (r.questionType !== "객관식") continue;
    const choices = r.body.content
      .split("\n")
      .filter((l) => /^[①②③④⑤] /.test(l))
      .map((l) => l.slice(2));
    if (new Set(choices).size !== 5 || !/^[①②③④⑤]$/.test(r.body.answer))
      bad.push(`${r.externalId}: 보기`);
    const { book, type } = bookOf(r);
    const n = reviseFive(book, type, at(r).variant).mistakes.length;
    if (
      (r.metadata.details.distractorMarks ?? []).length !== n ||
      (n && n !== 4)
    )
      bad.push(`${r.externalId}: 까닭`);
  }
  expect(bad).toEqual([]);
});

describe("내지 않기로 한 발문", () => {
  it("버린 변형은 만들 수 없고 명부에도 없다", () => {
    const listed = new Set(
      manifest.rows.map((r) => {
        const k = at(r);
        return `${k.type}|${k.section}|${k.variant}`;
      }),
    );
    const bad: string[] = [];
    for (const { book, type, entry } of entries)
      for (const [v, why] of Object.entries(entry.drop ?? {})) {
        expect(() => reviseFive(book, type, Number(v)), why).toThrow(
          UnusableVariant,
        );
        for (const section of [entry.section, entry.target ?? entry.section])
          if (listed.has(`${type}|${section}|${v}`)) bad.push(`${type} v${v}`);
        if (entry.extra?.includes(Number(v)))
          bad.push(`${type} v${v}: 버린 것을 채움에도 적었다`);
      }
    expect(bad).toEqual([]);
  });
  it("단답형만 내는 변형은 객관식이 없다", () => {
    const bad = manifest.rows.filter((r) => {
      if (r.questionType !== "객관식") return false;
      const k = at(r);
      return entries.some(
        (e) =>
          e.type === k.type &&
          [e.entry.section, e.entry.target].includes(k.section) &&
          e.entry.shortOnly?.[k.variant],
      );
    });
    expect(bad.map((r) => r.externalId)).toEqual([]);
  });
});

it("명부의 글이나 묶음을 한 칸이라도 바꾸면 거절한다", () => {
  const [a] = news.filter(
    (r) => r.metadata.details.distractorMarks?.length === 4,
  );
  const faults = (change: Partial<NewRow>) =>
    fiveFaults({ ...manifest, rows: [{ ...a!, ...change }] }).length;
  expect(faults({})).toBe(0);
  for (const change of [
    { body: { ...a!.body, content: `${a!.body.content} ` } },
    { body: { ...a!.body, unitId: news.at(-1)!.unitId.replace(/^./, "x") } },
    { id: "00000000-0000-4000-8000-000000000001" },
    { rowDigest: "0".repeat(64) },
    {
      metadata: {
        ...a!.metadata,
        details: { ...a!.metadata.details, distractorMarks: ["① $0$ 틀렸다"] },
      },
    },
  ] as Partial<NewRow>[])
    expect(faults(change), JSON.stringify(Object.keys(change))).toBeGreaterThan(
      0,
    );
});
