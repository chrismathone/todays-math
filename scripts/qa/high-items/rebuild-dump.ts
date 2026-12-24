/**
 * 공통수학1 늘린 판을 다른 틀로 다시 만들어도 문항이 글자까지 같은지 차시별로 견준다. DB 를 부르지 않는다.
 *
 *   ① 그 가지의 작업 폴더에서(제 틀로) 적는다 — 이 파일은 `@/` 만 부르므로 다른 작업 폴더에서도 돈다:
 *        cd <가지 폴더> && npx tsx --conditions=react-server <바탕 폴더>/scripts/qa/high-items/rebuild-dump.ts dump <a.json>
 *   ② 바탕에 그 가지를 합친 작업 폴더에서 다시 적는다:
 *        npx tsx --conditions=react-server scripts/qa/high-items/rebuild-dump.ts dump <b.json>
 *   ③ 견준다:  npx tsx scripts/qa/high-items/rebuild-dump.ts compare <a.json> <b.json>
 *   ④ 까닭별로 가른다:  npx tsx scripts/qa/high-items/rebuild-dump.ts classify <a.json> <b.json>
 *      (틀 탓일 수 있는 유형이 있으면 끝 코드 1 — `classifyDumps` 의 주석)
 *
 *   합칠 때: 틀(more.ts · spec.ts)은 바탕 것을, 늘린 판의 파일(common1/x*.ts)이 겹치면 가지 것을 쓴다 — 틀의 효과만 본다.
 *   high/index.ts 가 겹치면 손으로 합친다(두 쪽의 import 와 `HIGH_EXPANSIONS` 를 차례대로 모두) — 한쪽 것을 쓰면
 *   다른 가지의 늘린 판이 빠진다(expand-c 에서 겪음).
 *
 * 공개한 판(`highItemFamilies`)과 늘린 판(`highExpansionFamilies`)을 모두 적는다. 다른 차시는 고치지 않고 차시와
 * 까닭(빠진 유형 · 더한 유형 · 처음 다른 문항)을 보고한다(총괄 2026-12-24).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

type Row = {
  id: string;
  edition: "v1" | "x1";
  lesson: string;
  version: string;
  items: string[];
};
const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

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
        return JSON.stringify([
          d.content,
          d.answer,
          d.solution,
          d.rubric ?? null,
          d.figureSpec ?? null,
        ]);
      });
      rows.push({
        id: f.id,
        edition,
        lesson: f.high.lesson,
        version: f.version,
        items,
      });
    }
  writeFileSync(out, JSON.stringify(rows));
  console.log(
    JSON.stringify({
      families: rows.length,
      items: rows.reduce((n, r) => n + r.items.length, 0),
    }),
  );
}

/** 차시마다: 같음 · 다름(까닭). 공개한 판이 다르면 맨 앞에 적는다. */
export function compareDumps(a: readonly Row[], b: readonly Row[]) {
  const key = (r: Row) => `${r.edition}|${r.id}`;
  const lessons = [...new Set([...a, ...b].map((r) => r.lesson))].sort();
  return lessons.map((lesson) => {
    const left = new Map(
      a.filter((r) => r.lesson === lesson).map((r) => [key(r), r]),
    );
    const right = new Map(
      b.filter((r) => r.lesson === lesson).map((r) => [key(r), r]),
    );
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
      if (r.items.length !== o.items.length)
        reasons.push(`문항 수 ${k} ${r.items.length} → ${o.items.length}`);
      const i = r.items.findIndex((t, j) => t !== o.items[j]);
      if (i >= 0)
        reasons.push(
          `처음 다른 문항 ${k} #${i + 1}: ${(r.items[i] ?? "").slice(0, 80)} → ${(o.items[i] ?? "").slice(0, 80)}`,
        );
    }
    for (const k of right.keys())
      if (!left.has(k)) reasons.push(`더한 유형 ${k}`);
    const count = (m: Map<string, Row>) =>
      [...m.values()].reduce((n, r) => n + r.items.length, 0);
    return {
      lesson,
      same: !reasons.length,
      items: [count(left), count(right)],
      reasons,
    };
  });
}

/**
 * 다른 유형을 까닭별로 가른다(2026-12-24 첫 대조에서 만듦). 가지에 바탕을 합치면 바탕의 공개 문항 고침(swap 등)이 같이
 * 들어와, 틀과 무관하게 «다름»이 난다. 틀 탓인지는 «x1 이 다른데 같은 이름의 v1(~N 을 뗀 것)은 같은» 유형으로만 본다.
 * - v1: 공개한 판이 다름 — 바탕의 v1 은 run.ts verify 가 공개본과 맞춰 보므로, 가지가 공개 문항 고침을 아직 못 받은 것
 * - x1 · v1 도 다름: 고쳐진 v1 생성기를 늘린 판이 물려받은 것
 * - x1 · v1 은 같음 / v1 짝 없음: 틀이 문항을 바꾼 것일 수 있다 — 이것만 들여다본다
 * - 가지에 없는 차시(0 → n): 가지가 갈라진 뒤 바탕에 더해진 공개 차시
 */
export function classifyDumps(a: readonly Row[], b: readonly Row[]) {
  const key = (r: Row) => `${r.edition}|${r.id}`;
  const right = new Map(b.map((r) => [key(r), r]));
  const diff = a.filter(
    (r) =>
      right.has(key(r)) && digest(r.items) !== digest(right.get(key(r))!.items),
  );
  const v1 = new Set(diff.filter((r) => r.edition === "v1").map((r) => r.id));
  const left = new Set(a.map(key));
  const out: Record<string, string[]> = {
    "v1 공개 문항이 다름": [],
    "x1 · 같은 이름의 v1 도 다름": [],
    "x1 · v1 은 같음": [],
    "x1 · v1 짝 없음": [],
  };
  for (const r of diff) {
    const parent = r.id.split("~")[0]!;
    const bin =
      r.edition === "v1"
        ? "v1 공개 문항이 다름"
        : v1.has(parent)
          ? "x1 · 같은 이름의 v1 도 다름"
          : left.has(`v1|${parent}`)
            ? "x1 · v1 은 같음"
            : "x1 · v1 짝 없음";
    out[bin]!.push(`${r.lesson} ${key(r)}`);
  }
  const absent = [...new Set(b.map((r) => r.lesson))]
    .filter((l) => !a.some((r) => r.lesson === l))
    .sort();
  return {
    compared: a.filter((r) => right.has(key(r))).length,
    differ: diff.length,
    bins: out,
    absent,
  };
}

async function main() {
  const [command, x, y] = process.argv.slice(2);
  if (command === "dump" && x) return dump(x);
  if (command === "classify" && x && y) {
    const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as Row[];
    const r = classifyDumps(read(x), read(y));
    console.log(
      `견준 유형 ${r.compared} · 다른 유형 ${r.differ} · 가지에 없는 차시 ${r.absent.length}(${r.absent.join(" ")})`,
    );
    for (const [bin, list] of Object.entries(r.bins)) {
      console.log(`${bin}: ${list.length}`);
      if (bin.includes("같음") || bin.includes("짝 없음"))
        for (const f of list) console.log(`  ${f}`);
    }
    if (r.bins["x1 · v1 은 같음"]!.length || r.bins["x1 · v1 짝 없음"]!.length)
      process.exitCode = 1;
    return;
  }
  if (command === "compare" && x && y) {
    const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as Row[];
    const result = compareDumps(read(x), read(y));
    for (const r of result)
      console.log(
        `${r.lesson} ${r.same ? "같음" : "다름"} ${r.items.join(" → ")}${r.reasons.length ? `\n  ${r.reasons.join("\n  ")}` : ""}`,
      );
    if (result.some((r) => !r.same)) process.exitCode = 1;
    return;
  }
  throw Error("명령: dump <파일> · compare <a> <b> · classify <a> <b>");
}
if (process.argv[1]?.endsWith("rebuild-dump.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
