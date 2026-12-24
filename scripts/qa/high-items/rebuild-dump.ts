/**
 * 공통수학1 늘린 판을 다른 틀로 다시 만들어도 문항이 글자까지 같은지 차시별로 견준다. DB 를 부르지 않는다.
 *
 *   ① 그 가지의 작업 폴더에서(제 틀로) 적는다 — 이 파일은 `@/` 만 부르므로 다른 작업 폴더에서도 돈다:
 *        cd <가지 폴더> && npx tsx --conditions=react-server <바탕 폴더>/scripts/qa/high-items/rebuild-dump.ts dump <a.json>
 *   ② 바탕에 그 가지를 합친 작업 폴더에서 다시 적는다:
 *        npx tsx --conditions=react-server scripts/qa/high-items/rebuild-dump.ts dump <b.json>
 *   ③ 견준다:  npx tsx scripts/qa/high-items/rebuild-dump.ts compare <a.json> <b.json>
 *
 * 공개한 판(`highItemFamilies`)과 늘린 판(`highExpansionFamilies`)을 모두 적는다. 다른 차시는 고치지 않고 차시와
 * 까닭(빠진 유형 · 더한 유형 · 처음 다른 문항)을 보고한다(총괄 2026-12-24).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

type Row = { id: string; edition: "v1" | "x1"; lesson: string; version: string; items: string[] };
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

async function dump(out: string) {
  const high = await import("@/lib/examStudy/families/high");
  const rows: Row[] = [];
  for (const [edition, list] of [
    ["v1", high.highItemFamilies()],
    ["x1", high.highExpansionFamilies()],
  ] as const)
    for (const f of list) {
      const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
      const items = Array.from({ length: size }, (_, v) => {
        const d = f.generate(0, v);
        return JSON.stringify([d.content, d.answer, d.solution, d.rubric ?? null, d.figureSpec ?? null]);
      });
      rows.push({ id: f.id, edition, lesson: f.high.lesson, version: f.version, items });
    }
  writeFileSync(out, JSON.stringify(rows));
  console.log(JSON.stringify({ families: rows.length, items: rows.reduce((n, r) => n + r.items.length, 0) }));
}

/** 차시마다: 같음 · 다름(까닭). 공개한 판이 다르면 맨 앞에 적는다. */
export function compareDumps(a: readonly Row[], b: readonly Row[]) {
  const key = (r: Row) => `${r.edition}|${r.id}`;
  const lessons = [...new Set([...a, ...b].map((r) => r.lesson))].sort();
  return lessons.map((lesson) => {
    const left = new Map(a.filter((r) => r.lesson === lesson).map((r) => [key(r), r]));
    const right = new Map(b.filter((r) => r.lesson === lesson).map((r) => [key(r), r]));
    const reasons: string[] = [];
    for (const [k, r] of left) {
      const o = right.get(k);
      if (!o) {
        reasons.push(`빠진 유형 ${k}`);
        continue;
      }
      if (digest(r.items) === digest(o.items)) {
        if (r.version !== o.version) reasons.push(`판 번호만 다름 ${k}`);
        continue;
      }
      if (r.items.length !== o.items.length) reasons.push(`문항 수 ${k} ${r.items.length} → ${o.items.length}`);
      const i = r.items.findIndex((t, j) => t !== o.items[j]);
      if (i >= 0)
        reasons.push(`처음 다른 문항 ${k} #${i + 1}: ${(r.items[i] ?? "").slice(0, 80)} → ${(o.items[i] ?? "").slice(0, 80)}`);
    }
    for (const k of right.keys()) if (!left.has(k)) reasons.push(`더한 유형 ${k}`);
    const count = (m: Map<string, Row>) => [...m.values()].reduce((n, r) => n + r.items.length, 0);
    return { lesson, same: !reasons.length, items: [count(left), count(right)], reasons };
  });
}

async function main() {
  const [command, x, y] = process.argv.slice(2);
  if (command === "dump" && x) return dump(x);
  if (command === "compare" && x && y) {
    const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as Row[];
    const result = compareDumps(read(x), read(y));
    for (const r of result)
      console.log(`${r.lesson} ${r.same ? "같음" : "다름"} ${r.items.join(" → ")}${r.reasons.length ? `\n  ${r.reasons.join("\n  ")}` : ""}`);
    if (result.some((r) => !r.same)) process.exitCode = 1;
    return;
  }
  throw Error("명령: dump <파일> · compare <a> <b>");
}
if (process.argv[1]?.endsWith("rebuild-dump.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
