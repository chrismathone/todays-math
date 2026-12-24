/**
 * 늘린 판(x1)을 통과본 덤프와 문항 단위로 견준다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/against-dumps.ts --dumps <round 폴더> --out <폴더>
 *
 * 차시마다 통과본 덤프(`<round>/<이름>/<차시>.json` — `lesson-rows.ts` 의 출력)와, 이 가지에서 명부 길
 * (`buildManifest` → `replayBatch`)로 만든 문항을 «유형 · 조건값»(`generation.familyId` · `parameters`)으로 짝짓는다.
 *   - 덤프에만 있는 문항 · 우리에게만 있는 문항
 *   - 발문(보기 포함) · 정답이 다른 문항 → 그 차시는 넣지 않는다
 *   - 해설(채점 기준 포함)만 다른 문항 → 까닭을 가려 읽는다(전후를 `글-다름.md` 에 모은다)
 * `<out>/견줌.json` 에 차시별 수와 다른 문항의 목록을 적는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import { MANIFEST_PATH, replayBatch, type ItemManifest } from "./manifest";
import { buildManifest, unitsOf } from "./build";

/** 통과 표(총괄 msg_f7af92bd6d1b · passlist.md 20시 더함): 차시 → 문항 수 · 덤프 폴더 이름. 합 4,451 */
export const PASSED: readonly { lesson: string; items: number; dump: string }[] = [
  { lesson: "HC10101", items: 368, dump: "HC10101x" },
  { lesson: "HC10102", items: 319, dump: "HC10102x" },
  { lesson: "HC10103", items: 270, dump: "HC10103z" },
  { lesson: "HC10104", items: 198, dump: "HC10104p3" },
  { lesson: "HC10105", items: 201, dump: "HC10105p3" },
  { lesson: "HC10106", items: 131, dump: "HC10106w" },
  { lesson: "HC10107", items: 350, dump: "HC10107v" },
  { lesson: "HC10108", items: 393, dump: "HC10108w" },
  { lesson: "HC10110", items: 258, dump: "HC10110p" },
  { lesson: "HC10111", items: 123, dump: "HC10111p" },
  { lesson: "HC10112", items: 76, dump: "HC10112z" },
  { lesson: "HC10113", items: 162, dump: "HC10113z" },
  { lesson: "HC10201", items: 163, dump: "HC10201w" },
  { lesson: "HC10202", items: 198, dump: "HC10202w" },
  { lesson: "HC10203", items: 128, dump: "HC10203w" },
  { lesson: "HC10204", items: 148, dump: "HC10204z" },
  { lesson: "HC10205", items: 111, dump: "HC10205z" },
  { lesson: "HC10206", items: 117, dump: "HC10206z" },
  { lesson: "HC10207", items: 49, dump: "HC10207z" },
  { lesson: "HC10208", items: 20, dump: "HC10208z" },
  { lesson: "HC10218", items: 156, dump: "HC10218y" },
  { lesson: "HC10219", items: 139, dump: "HC10219w" },
  { lesson: "HC10220", items: 119, dump: "HC10220w" },
  // 앞 묶음만(둘째 묶음 xk01more 는 넣지 않는다). 덤프는 마지막 고침(5897a2cb3) 앞의 것이다.
  { lesson: "HC10301", items: 156, dump: "HC10301y" },
  { lesson: "HC10401", items: 98, dump: "HC10401y" },
];

type Row = {
  externalId: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  metadata: { details?: { generation?: { familyId?: string; parameters?: unknown } } };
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

async function main() {
  const dumps = arg("dumps");
  const out = arg("out");
  if (!dumps || !out) throw new Error("--dumps 와 --out");
  mkdirSync(out, { recursive: true });
  const published = JSON.parse(gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8")) as ItemManifest;
  const t0 = Date.now();
  const families = x1Families();
  // `--only HC10104,HC10105` 이면 그 차시만 견준다.
  const only = arg("only")?.split(",");
  const passed = only ? PASSED.filter((p) => only.includes(p.lesson)) : PASSED;
  const lessons = new Set(passed.map((p) => p.lesson));
  const m = await buildManifest(unitsOf(published), "x1", lessons, { families });
  const ours = new Map<string, Row[]>();
  for (const b of m.batches) {
    const lesson = b.key.split("/")[0]!.split("-")[0]!;
    const items = (await replayBatch(b, families)) as unknown as Row[];
    ours.set(lesson, [...(ours.get(lesson) ?? []), ...items]);
  }
  const report = [];
  const text: string[] = ["# 늘린 판 — 통과본 덤프와 글이 다른 문항(발문 · 정답은 같다)", ""];
  for (const p of passed) {
    const dump = (
      JSON.parse(readFileSync(path.join(dumps, p.dump, `${p.lesson}.json`), "utf8")) as { rows: Row[] }
    ).rows;
    const mine = ours.get(p.lesson) ?? [];
    const before = new Map(dump.map((r) => [keyOf(r), r]));
    const after = new Map(mine.map((r) => [keyOf(r), r]));
    const onlyDump = [...before.keys()].filter((k) => !after.has(k));
    const onlyOurs = [...after.keys()].filter((k) => !before.has(k));
    const stem: string[] = [];
    const solution: string[] = [];
    const figure: string[] = [];
    for (const [k, r] of after) {
      const d = before.get(k);
      if (!d) continue;
      if (d.content !== r.content || d.answer !== r.answer) stem.push(k);
      else if (d.solution !== r.solution) {
        solution.push(k);
        text.push(`## ${p.lesson} · ${k}`, "", "앞(통과본):", "", "```", d.solution, "```", "", "뒤(이 가지):", "", "```", r.solution, "```", "");
      }
      if ((d.figureSvg ?? null) !== (r.figureSvg ?? null)) figure.push(k);
    }
    for (const k of stem) {
      const [d, r] = [before.get(k)!, after.get(k)!];
      text.push(`## ✖ ${p.lesson} · ${k} — 발문 · 정답이 다르다`, "", "앞:", "", "```", d.content, `정답 ${d.answer}`, "```", "", "뒤:", "", "```", r.content, `정답 ${r.answer}`, "```", "");
    }
    report.push({
      lesson: p.lesson,
      expected: p.items,
      dump: dump.length,
      ours: mine.length,
      onlyDump: onlyDump.length,
      onlyOurs,
      stem,
      solution: solution.length,
      solutionKeys: solution,
      figure,
      ok: mine.length === p.items && !onlyOurs.length && !stem.length && !figure.length,
    });
  }
  const total = report.reduce((n, r) => n + r.ours, 0);
  writeFileSync(path.join(out, "견줌.json"), JSON.stringify({ total, ms: Date.now() - t0, report }, null, 1));
  writeFileSync(path.join(out, "글-다름.md"), text.join("\n"));
  for (const r of report)
    console.log(
      `${r.lesson} 기대 ${r.expected} · 덤프 ${r.dump} · 우리 ${r.ours} · 덤프에만 ${r.onlyDump} · 우리에만 ${r.onlyOurs.length} · 발문/정답 다름 ${r.stem.length} · 해설 다름 ${r.solution} · 그림 다름 ${r.figure.length} ${r.ok ? "" : "✖"}`,
    );
  console.log(`합 ${total} (기대 ${passed.reduce((n, p) => n + p.items, 0)}) · ${Math.round((Date.now() - t0) / 1000)}초`);
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.stack ?? e.message : e);
  process.exitCode = 1;
});
