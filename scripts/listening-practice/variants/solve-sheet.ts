/**
 * 검토용 풀이지 — 정답 · 근거 · 번역 · 인물 이름 없이 «대본(M · W) + 발문 + 보기»만(그림 칸은 그림 설명으로).
 * 검토자가 정답을 모른 채 풀어 «답이 하나로 갈리는가»를 본다.
 *
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1              # 세 세트 모두
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1 --level mid
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1 --stamp round3.json
 *
 * 내는 것(저장소 밖): `{level}/solve-{level}.md`.
 *
 * `--stamp <blind-solve 안의 파일>` — 풀이를 적은 뒤에 돌린다. 그 파일에 든 판마다 «지금 원고로 지은 풀이지»가 디스크의
 * `solve-{level}.md` 와 글자 그대로 같을 때만(= 풀이자가 본 것이 지금 원고다) 풀이 항목마다 그 문항 풀이지의 지문(`sheet`)을 적는다.
 * 다르면 아무것도 안 쓰고 멈춘다(풀이지를 다시 만들고 다시 풀어야 한다). 검수 끝 표지(`review-set.ts`)는 `sheet` 가 있는 풀이를
 * 내용으로 가르고(그 문항 풀이지가 바뀌었으면 «다시 풀이 대기»), 없는 옛 풀이는 시각(mtime)으로 가른다.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  LEVELS,
  LEVEL_LABELS,
  argValue,
  levelDir,
  levelFromArgs,
  roundFromArgs,
  variantRoot,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import { loadSource } from "./synthesize";
import type { VariantSource } from "./lib/source";
import { mapSolveEntries, solveEntriesFor, solveFileLevel } from "./lib/review";
import { writeFileAtomic } from "./lib/openai";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

type SourceItem = VariantSource["items"][number];

/** 풀이지에서 한 문항의 덩이(묶음 머리 · 발문 · 대본 · 보기). */
function itemBlock(source: VariantSource, item: SourceItem): string[] {
  const out: string[] = [];
  if (item.groupIntroKo)
    out.push(
      `### [${item.number}~${item.number + (item.groupSize ?? 2) - 1}] ${item.groupIntroKo.replace(/^\d+번(?:과|부터) \d+번(?:까지)?\.\s*/, "")}`,
      "",
    );
  out.push(`## ${item.number}. ${item.stemKo}`, "");
  if (item.stemImage)
    out.push(
      `> [발문 그림 ${item.stemImage.width}×${item.stemImage.height}] ${item.stemImage.alt}`,
      "",
    );
  // 한 담화 두 문항의 뒤 문항 — 담화는 앞 문항에 한 번만.
  if (item.sharedWith !== undefined)
    out.push(`(${item.sharedWith}번과 같은 담화)`);
  // 화자는 성별 표지(M · W)만 — 역할 이름(«수의사» · «편집자»)은 관계 · 장소 문항의 답을 드러낸다.
  for (const line of item.lines)
    out.push(`- **${source.cast[line.who].speaker}**: ${line.en}`);
  out.push("");
  item.choices.forEach((choice, index) => {
    const body =
      choice.kind === "text" ? choice.text : `[그림] ${choice.image.alt}`;
    out.push(`${CIRCLED[index]} ${body}  `);
  });
  out.push("");
  return out;
}

export function solveSheet(source: VariantSource, title: string): string {
  const out: string[] = [
    `# ${title} — 풀이지(정답 없음)`,
    "",
    "> 대본을 읽고 정답을 하나 고르세요. 그림 칸은 아직 그림이 없어 설명으로 적었습니다(그림은 12-11 제작).",
    "",
    ...source.items.flatMap((item) => itemBlock(source, item)),
  ];
  return `${out.join("\n").trimEnd()}\n`;
}

/**
 * 문항마다 풀이지 지문 — 그 문항의 덩이(한 담화 두 문항의 뒤 문항은 앞 문항의 덩이 · 담화까지). 대본 · 발문 · 보기 · 그림 설명 · 묶음 안내가
 * 바뀌면 바뀌고, 풀이지에 안 나오는 칸(정답 · 근거 · 번역 · 인물 이름)이 바뀌어서는 안 바뀐다.
 */
export function solveSheetDigests(source: VariantSource): Map<number, string> {
  const blocks = new Map(
    source.items.map((item) => [
      item.number,
      itemBlock(source, item).join("\n"),
    ]),
  );
  return new Map(
    source.items.map((item) => {
      const shared =
        item.sharedWith === undefined
          ? ""
          : `\n\u0000\n${blocks.get(item.sharedWith) ?? ""}`;
      const digest = createHash("sha256")
        .update(`sheet1\n${blocks.get(item.number)}${shared}`)
        .digest("hex");
      return [item.number, `sheet1:${digest.slice(0, 24)}`];
    }),
  );
}

export const sheetTitle = (ref: RoundRef, level: VariantLevel) =>
  `${ref.grade} ${ref.year}년 ${ref.round}회 변형 ${LEVEL_LABELS[level]}`;

/** `--stamp` — 풀이 파일의 항목에 문항 풀이지 지문을 적은 새 값(파일은 부르는 쪽이 쓴다). 판마다 풀이지가 지금 원고와 다르면 던진다. */
export function stampSolveJson(
  json: unknown,
  fileLevel: VariantLevel | null,
  sheets: Partial<
    Record<
      VariantLevel,
      { source: VariantSource; title: string; onDisk: string | null }
    >
  >,
): { json: unknown; stamped: Partial<Record<VariantLevel, number>> } {
  const digests = new Map<VariantLevel, Map<number, string>>();
  for (const level of LEVELS) {
    const entries = solveEntriesFor(json, level, fileLevel);
    if (!entries?.length) continue;
    const sheet = sheets[level];
    if (!sheet) throw new Error(`${LEVEL_LABELS[level]} 원고가 없습니다.`);
    if (sheet.onDisk !== solveSheet(sheet.source, sheet.title))
      throw new Error(
        `${LEVEL_LABELS[level]} 풀이지(solve-${level}.md)가 지금 원고와 다릅니다 — solve-sheet 를 다시 돌리고 바뀐 문항을 다시 푸세요. 아무것도 쓰지 않았습니다.`,
      );
    const map = solveSheetDigests(sheet.source);
    for (const entry of entries)
      if (!map.has(entry.number))
        throw new Error(
          `${LEVEL_LABELS[level]} ${entry.number}번이 원고에 없습니다. 아무것도 쓰지 않았습니다.`,
        );
    digests.set(level, map);
  }
  if (!digests.size)
    throw new Error("풀이 항목이 없습니다(판 · set 칸을 확인하세요).");
  const stamped: Partial<Record<VariantLevel, number>> = {};
  const out = mapSolveEntries(json, fileLevel, (entry, level) => {
    const map = digests.get(level);
    if (!map) return entry;
    stamped[level] = (stamped[level] ?? 0) + 1;
    return { ...entry, sheet: map.get(entry.number as number) };
  });
  return { json: out, stamped };
}

function stamp(ref: RoundRef, name: string) {
  const fileLevel = solveFileLevel(name);
  if (fileLevel === undefined)
    throw new Error(
      `--stamp 은 blind-solve 안의 low.json · mid.json · high.json · roundN.json 만 받습니다: ${name}`,
    );
  const file = path.join(variantRoot(ref), "blind-solve", name);
  if (!existsSync(file)) throw new Error(`없는 파일: ${file}`);
  const json = JSON.parse(readFileSync(file, "utf8")) as unknown;
  const sheets: Parameters<typeof stampSolveJson>[2] = {};
  for (const level of LEVELS) {
    if (!existsSync(path.join(levelDir(ref, level), "source.json"))) continue;
    const md = path.join(levelDir(ref, level), `solve-${level}.md`);
    sheets[level] = {
      source: loadSource(ref, level),
      title: sheetTitle(ref, level),
      onDisk: existsSync(md) ? readFileSync(md, "utf8") : null,
    };
  }
  const result = stampSolveJson(json, fileLevel, sheets);
  writeFileAtomic(file, `${JSON.stringify(result.json, null, 2)}\n`);
  console.log(
    `${file}: 풀이지 지문을 적었습니다 — ${Object.entries(result.stamped)
      .map(([level, n]) => `${LEVEL_LABELS[level as VariantLevel]} ${n}문항`)
      .join(" · ")}`,
  );
}

function main() {
  const ref = roundFromArgs();
  const stampName = argValue("--stamp");
  if (stampName) return stamp(ref, stampName);
  const only: VariantLevel | null = argValue("--level")
    ? levelFromArgs()
    : null;
  for (const level of only ? [only] : LEVELS) {
    const source = loadSource(ref, level);
    const file = path.join(levelDir(ref, level), `solve-${level}.md`);
    writeFileSync(file, solveSheet(source, sheetTitle(ref, level)));
    console.log(file);
  }
}

if (process.argv[1]?.endsWith("solve-sheet.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
