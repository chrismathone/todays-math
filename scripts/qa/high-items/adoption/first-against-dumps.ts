/**
 * 첫 공개 차시(공개한 판 · `highItemFamilies`)를 통과본 덤프와 **글자까지** 견준다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/first-against-dumps.ts --dumps <round 폴더> --out <폴더>
 *
 * 차시마다 통과본 덤프(`<round>/<이름>/<차시>.json` — `lesson-rows.ts` 의 출력)와, 이 가지에서 명부 길
 * (`buildManifest` → `replayBatch`)로 만든 문항을 «유형 · 조건값»으로 짝짓고, 덤프 행의 모든 칸을 그대로 견준다
 * (외부 ID · 발문 · 정답 · 해설 · 그림 · 메타데이터 · 형식 지문 …). 하나라도 다르면 그 칸을 적는다.
 * 단원 ID 는 `FIRST_UNITS`(아직 공개한 명부에 없는 단원)를 더해 쓴다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { MANIFEST_PATH, replayBatch, type ItemManifest } from "./manifest";
import { buildManifest, FIRST_UNITS, unitsOf } from "./build";

/** 첫 공개 통과 표(총괄 msg_db3da14a68cf): 차시 → 문항 수 · 덤프 폴더 이름 */
export const FIRST_PASSED: readonly {
  lesson: string;
  items: number;
  dump: string;
}[] = [
  { lesson: "HC10216", items: 150, dump: "HC10216c" },
  { lesson: "HC10222", items: 150, dump: "HC10222d" },
  // 2026-12-25 마지막 공개 묶음(총괄 msg_a02cf84100ed)
  { lesson: "HC10217", items: 150, dump: "HC10217e" },
  { lesson: "HC10227", items: 150, dump: "HC10227e" },
  { lesson: "HC10232", items: 110, dump: "HC10232c" },
];

type Row = Record<string, unknown> & {
  externalId: string;
  metadata: {
    details?: { generation?: { familyId?: string; parameters?: unknown } };
  };
};
const keyOf = (r: Row) => {
  const g = r.metadata.details?.generation;
  if (!g?.familyId) throw new Error(`생성 정보가 없다: ${r.externalId}`);
  return `${g.familyId} ${JSON.stringify(g.parameters)}`;
};
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
/** 칸 이름을 차례대로 늘어놓아 견준다(키 차례가 달라도 같은 값이면 같다). */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x as Record<string, unknown>).sort(([a], [b]) =>
            a < b ? -1 : 1,
          ),
        )
      : x,
  );

async function main() {
  const dumps = arg("dumps");
  const out = arg("out");
  if (!dumps || !out) throw new Error("--dumps 와 --out");
  mkdirSync(out, { recursive: true });
  const published = JSON.parse(
    gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8"),
  ) as ItemManifest;
  const t0 = Date.now();
  const families = highItemFamilies();
  const lessons = new Set(FIRST_PASSED.map((p) => p.lesson));
  // 이미 공개 명부에 든 첫 공개 차시(HC10216 · HC10222)는 저장된 단원을 쓴다(`build.ts` 와 같은 거름).
  const first = FIRST_UNITS.filter(
    (u) => !published.batches.some((b) => b.lesson === u.lesson),
  );
  const m = await buildManifest(
    [...unitsOf(published), ...first],
    undefined,
    lessons,
    { families },
  );
  const ours = new Map<string, Row[]>();
  for (const b of m.batches) {
    const items = (await replayBatch(b, families)) as unknown as Row[];
    ours.set(b.lesson, [...(ours.get(b.lesson) ?? []), ...items]);
  }
  const report = [];
  const text: string[] = ["# 첫 공개 차시 — 통과본 덤프와 다른 칸", ""];
  for (const p of FIRST_PASSED) {
    const dump = (
      JSON.parse(
        readFileSync(path.join(dumps, p.dump, `${p.lesson}.json`), "utf8"),
      ) as { rows: Row[] }
    ).rows;
    const mine = ours.get(p.lesson) ?? [];
    const before = new Map(dump.map((r) => [keyOf(r), r]));
    const after = new Map(mine.map((r) => [keyOf(r), r]));
    const onlyDump = [...before.keys()].filter((k) => !after.has(k));
    const onlyOurs = [...after.keys()].filter((k) => !before.has(k));
    const fields = new Map<string, number>();
    const missing = new Set<string>();
    let differ = 0;
    for (const [k, r] of after) {
      const d = before.get(k);
      if (!d) continue;
      const bad = Object.keys(d).filter((f) => {
        if (!(f in r)) {
          missing.add(f);
          return false;
        }
        return canon(d[f]) !== canon(r[f]);
      });
      if (!bad.length) continue;
      differ++;
      for (const f of bad) fields.set(f, (fields.get(f) ?? 0) + 1);
      text.push(`## ${p.lesson} · ${k}`, "");
      for (const f of bad) {
        // 다른 열쇠만 편 값으로(글이 길어 4000자에서 잘리면 무엇이 다른지 안 보인다).
        const flat = (o: unknown, at = ""): [string, string][] =>
          o && typeof o === "object" && !Array.isArray(o)
            ? Object.entries(o as Record<string, unknown>).flatMap(([k2, v]) =>
                flat(v, `${at}.${k2}`),
              )
            : [[at, JSON.stringify(o)]];
        const a = new Map(flat(d[f])),
          b = new Map(flat(r[f]));
        for (const k2 of new Set([...a.keys(), ...b.keys()]))
          if (a.get(k2) !== b.get(k2))
            text.push(
              `- ${f}${k2}: 앞 ${String(a.get(k2)).slice(0, 300)} → 뒤 ${String(b.get(k2)).slice(0, 300)}`,
            );
        text.push("");
      }
    }
    report.push({
      lesson: p.lesson,
      expected: p.items,
      dump: dump.length,
      ours: mine.length,
      onlyDump,
      onlyOurs,
      differ,
      fields: Object.fromEntries(fields),
      missing: [...missing],
      ok:
        mine.length === p.items &&
        dump.length === p.items &&
        !onlyOurs.length &&
        !onlyDump.length &&
        !differ,
    });
  }
  const total = report.reduce((n, r) => n + r.ours, 0);
  writeFileSync(
    path.join(out, "견줌.json"),
    JSON.stringify({ total, ms: Date.now() - t0, report }, null, 1),
  );
  writeFileSync(path.join(out, "다른-칸.md"), text.join("\n"));
  for (const r of report)
    console.log(
      `${r.lesson} 기대 ${r.expected} · 덤프 ${r.dump} · 우리 ${r.ours} · 덤프에만 ${r.onlyDump.length} · 우리에만 ${r.onlyOurs.length} · 다른 문항 ${r.differ} ${JSON.stringify(r.fields)} · 우리에 없는 칸 ${JSON.stringify(r.missing)} ${r.ok ? "" : "✖"}`,
    );
  console.log(`합 ${total} · ${Math.round((Date.now() - t0) / 1000)}초`);
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exitCode = 1;
});
