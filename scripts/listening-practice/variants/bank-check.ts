/**
 * 은행 원고의 셈 — 학년마다 지금까지 끝난 문항의 유형 · 정답 · 소재 · 길이 · 어휘 · 겹침 · 풀이 결과(값 0).
 *
 *   npx tsx scripts/listening-practice/variants/bank-check.ts --grades 중2 [--bundles 1] [--strict] [--sample 10]
 *
 * 문항 하나하나의 문턱은 쓸 때 이미 지켰다(`lib/bankItem.ts`). 여기서는 다 모인 뒤 다시 재고, 세트 전체의 값(난이도가 오르는가 ·
 * 문항 수 · 정답 자리)을 본다. 겹침은 은행이 다 찬 지금의 글끼리 다시 잰다. `--sample` 은 사람이 읽을 문항을 유형을 섞어 찍는다.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  BANK_LIMITS,
  bankTargets,
  checkBankItem,
  type BankItem,
} from "./lib/bankItem";
import { seeded } from "./lib/bankPlan";
import { gradeRecords, loadIndexes, spokenLines } from "./lib/bankStore";
import { blindSheet } from "./lib/bankPrompt";
import { parseKrVocabList } from "./lib/krVocab";
import { ladderRow, pct } from "./lib/metrics";
import { parseNgsl } from "./lib/textMetrics";
import {
  KR_VOCAB_PDF,
  LEVELS,
  LEVEL_LABELS,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  argValue,
} from "./lib/paths";
import { gradesFromArgs } from "./bank-plan";

const at = (values: number[], p: number) =>
  [...values].sort((a, b) => a - b)[
    Math.min(values.length - 1, Math.floor(values.length * p))
  ] ?? 0;
const tally = (values: string[]) =>
  Object.entries(
    values.reduce<Record<string, number>>((m, v) => {
      m[v] = (m[v] ?? 0) + 1;
      return m;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${k} ${n}`)
    .join(" · ");

/** 유형이 고루 섞인 표본. */
export function sampleByType(items: BankItem[], size: number): BankItem[] {
  const random = seeded(20261222 + items.length);
  const rest = items.map((item) => ({ item, key: random() }));
  rest.sort((a, b) => a.key - b.key);
  const picked: BankItem[] = [];
  while (picked.length < Math.min(size, items.length)) {
    const used = new Map<string, number>();
    for (const p of picked)
      used.set(p.slot.type, (used.get(p.slot.type) ?? 0) + 1);
    const next = rest
      .filter((r) => !picked.includes(r.item))
      .sort(
        (a, b) =>
          (used.get(a.item.slot.type) ?? 0) -
            (used.get(b.item.slot.type) ?? 0) || a.key - b.key,
      )[0];
    picked.push(next.item);
  }
  return picked;
}

function main() {
  const bundles = argValue("--bundles")?.split(",").map(Number);
  const sample = Number(argValue("--sample") ?? 0);
  const indexes = loadIndexes();
  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  const kr = parseKrVocabList(
    execFileSync("pdftotext", ["-layout", KR_VOCAB_PDF, "-"], {
      stdio: ["ignore", "pipe", "ignore"],
    }).toString("utf8"),
  );
  const problems: string[] = [];
  for (const grade of gradesFromArgs()) {
    const records = gradeRecords(grade).filter(
      (r) => !bundles || bundles.includes(r.slot.bundle),
    );
    const passed = records.filter((r) => r.state === "passed");
    const items = passed.map((r) => r.draft!);
    const first = passed.map((r) => r.rounds[0]);
    console.log(`\n## ${grade} — 끝난 문항 ${passed.length}`);
    const stuck = records.filter((r) => r.state === "stuck");
    if (stuck.length)
      problems.push(
        `${grade} 막힌 칸 ${stuck.map((r) => r.slot.id).join(", ")}`,
      );
    console.log(
      `첫 풀이 틀림 ${first.filter((r) => !r.right).length} · 맞았지만 표시 ${first.filter((r) => r.right && r.flags.length).length} · 고쳐 쓴 문항 ${passed.filter((r) => r.rounds.length > 1).length} · 상황을 바꾼 칸 ${passed.filter((r) => r.replaced).length}`,
    );
    console.log(`유형: ${tally(passed.map((r) => r.slot.type))}`);
    console.log(`소재: ${tally(passed.map((r) => r.slot.theme))}`);
    const images = items.flatMap((i) => [
      ...(i.item.stemImage ? [i.item.stemImage] : []),
      ...i.item.choices.flatMap((c) => (c.kind === "image" ? [c.image] : [])),
    ]);
    console.log(
      `그림 자리 ${images.length} · 서로 다른 그림 ${new Set(images.map((i) => i.draw)).size}`,
    );
    console.log(
      "| 난이도 | 문항 | 낱말 가운데(목표) | 문장당 낱말 | 초등 800 밖 | 중고 공통까지 밖 | 1000위 밖 |",
    );
    console.log("|---|---:|---:|---:|---:|---:|---:|");
    const ladder = LEVELS.map((level) => {
      const own = items.filter((i) => i.slot.level === level);
      if (!own.length) return null;
      const texts = own.map((i) => ({
        number: i.slot.number,
        lines: spokenLines(i),
      }));
      const row = ladderRow(level, texts, list, kr);
      const words = texts.map((t) => t.lines.join(" ").split(/\s+/).length);
      console.log(
        `| ${LEVEL_LABELS[level]} | ${own.length} | ${at(words, 0.5)} (${bankTargets(grade, level).words}) | ${row.wordsPerSentence.toFixed(1)} | ${pct(row.krBeyondElementary)} | ${pct(row.krBeyondMiddle)} | ${pct(row.beyond1000)} |`,
      );
      return row;
    });
    for (const [name, value] of [
      ["문장당 낱말", (r) => r.wordsPerSentence],
      ["문항당 낱말", (r) => r.wordsPerItem],
    ] as [string, (r: NonNullable<(typeof ladder)[number]>) => number][]) {
      const values = ladder.flatMap((r) => (r ? [value(r)] : []));
      if (values.some((v, i) => i > 0 && v <= values[i - 1]))
        problems.push(`${grade} ${name} 이(가) 난이도를 따라 오르지 않음`);
    }
    const overlaps = items.map((item) => {
      const lines = spokenLines(item);
      const own = (id: string) => id === item.slot.id;
      return {
        original: indexes.original.measure(lines),
        variants: indexes.variants.measure(lines),
        bank: indexes.bank.measure(lines, own),
      };
    });
    for (const [name, values] of [
      ["기출 전체", overlaps.map((o) => o.original.whole)],
      ["기출 한 문항", overlaps.map((o) => o.original.pair)],
      ["변형 한 문항", overlaps.map((o) => o.variants.pair)],
      ["은행 한 문항", overlaps.map((o) => o.bank.pair)],
    ] as [string, number[]][])
      console.log(
        `겹침 · ${name}: 가운데 ${pct(at(values, 0.5))} · 90% 자리 ${pct(at(values, 0.9))} · 가장 큰 것 ${pct(Math.max(0, ...values))}`,
      );
    for (const item of items) {
      const issues = checkBankItem(item, indexes);
      if (issues.length)
        problems.push(`${item.slot.id}: ${issues.join(" | ")}`);
    }
    if (sample)
      console.log(
        `\n${sampleByType(items, sample)
          .map(
            (i) =>
              `${blindSheet([i])}(정답 ${i.item.answer} — ${i.item.evidence})\n`,
          )
          .join("\n")}`,
      );
  }
  if (problems.length) {
    console.log(
      `\n문제 ${problems.length} (한 문항 문턱 — 기출 ${pct(BANK_LIMITS.originalPair, 0)} · 변형과 은행 ${pct(BANK_LIMITS.relativePair, 0)}):`,
    );
    for (const p of problems) console.log(`- ${p}`);
    if (process.argv.includes("--strict")) process.exit(1);
  } else console.log("\n문제 없음.");
}

if (process.argv[1]?.endsWith("bank-check.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
