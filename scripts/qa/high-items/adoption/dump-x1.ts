/**
 * 늘린 판(x1) 한 차시의 명부 행과 문항 글을 내보낸다. DB 를 부르지 않는다. 두 커밋의 출력을 견주어 바뀐 문항을 센다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/dump-x1.ts --lesson HC10104 --out <파일.json>
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/dump-x1.ts --diff <앞.json> <뒤.json>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import { MANIFEST_PATH, replayBatch, type ItemManifest } from "./manifest";
import { buildManifest, unitsOf } from "./build";

type Dump = {
  lesson: string;
  batches: { key: string; familyIds: readonly string[] }[];
  rows: Record<string, { familyId: string; rowDigest: string; textDigest: string; body: string }>;
};

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

async function dump(lesson: string): Promise<Dump> {
  const published = JSON.parse(gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8")) as ItemManifest;
  const families = x1Families(undefined, lesson);
  const m = await buildManifest(unitsOf(published), "x1", new Set([lesson]), { families });
  const rows: Dump["rows"] = {};
  for (const b of m.batches) {
    const items = new Map((await replayBatch(b, families)).map((i) => [i.externalId, i]));
    for (const r of b.rows) {
      const i = items.get(r.externalId)!;
      rows[r.externalId] = {
        familyId: r.familyId,
        rowDigest: r.rowDigest,
        textDigest: r.textDigest,
        body: JSON.stringify({
          content: i.content,
          answer: i.answer,
          solution: i.solution,
          figure: i.figureSvg ?? null,
          metadata: i.metadata,
        }),
      };
    }
  }
  return { lesson, batches: m.batches.map((b) => ({ key: b.key, familyIds: b.familyIds })), rows };
}

/** 두 출력의 차이: 외부 ID 의 더함 · 뺌, 같은 ID 의 행 지문 · 글 · 메타데이터 차이. */
function diff(a: Dump, b: Dump) {
  const ids = new Set([...Object.keys(a.rows), ...Object.keys(b.rows)]);
  const out = { onlyBefore: [] as string[], onlyAfter: [] as string[], changed: [] as object[] };
  for (const id of ids) {
    const [x, y] = [a.rows[id], b.rows[id]];
    if (!y) out.onlyBefore.push(`${id} ${x!.familyId}`);
    else if (!x) out.onlyAfter.push(`${id} ${y.familyId}`);
    else if (x.body !== y.body || x.rowDigest !== y.rowDigest) {
      const [p, q] = [JSON.parse(x.body), JSON.parse(y.body)] as Record<string, unknown>[];
      out.changed.push({
        id,
        familyId: y.familyId,
        fields: Object.keys(q!).filter((k) => JSON.stringify(p![k]) !== JSON.stringify(q![k])),
        rowDigest: x.rowDigest === y.rowDigest ? "같음" : "다름",
        textDigest: x.textDigest === y.textDigest ? "같음" : "다름",
      });
    }
  }
  const batches = JSON.stringify(a.batches) === JSON.stringify(b.batches) ? "같음" : "다름";
  return { rows: [Object.keys(a.rows).length, Object.keys(b.rows).length], batches, ...out };
}

async function main() {
  const d = process.argv.indexOf("--diff");
  if (d >= 0) {
    const [a, b] = [process.argv[d + 1]!, process.argv[d + 2]!].map(
      (f) => JSON.parse(readFileSync(f, "utf8")) as Dump,
    );
    console.log(JSON.stringify(diff(a!, b!), null, 1));
    return;
  }
  const lesson = arg("lesson");
  const out = arg("out");
  if (!lesson || !out) throw new Error("--lesson 과 --out");
  writeFileSync(out, JSON.stringify(await dump(lesson)));
  console.log(out);
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
