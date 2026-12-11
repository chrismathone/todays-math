/**
 * 검토용 풀이지 — 정답 · 근거 · 번역 · 인물 이름 없이 «대본(M · W) + 발문 + 보기»만(그림 칸은 그림 설명으로).
 * 검토자가 정답을 모른 채 풀어 «답이 하나로 갈리는가»를 본다.
 *
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1              # 세 세트 모두
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1 --level mid
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --grade 고1 --round 2025-1 --stamp round3.json
 *
 * 내는 것(저장소 밖): `{level}/solve-{level}.md` 와 곁 파일 `{level}/solve-{level}.sheet.json`(만든 시각 · 풀이지 sha256 ·
 * 문항별 풀이지 지문). 글이 그대로면 둘 다 다시 쓰지 않는다 — 시각이 «풀이지가 바뀐 때»를 뜻하게.
 *
 * `--stamp <blind-solve 안의 파일>` — 풀이를 적은 **바로 뒤에** 돌린다. 그 파일에 든 판마다 곁 파일의 문항 지문을 풀이 항목에
 * `sheet` 로 적는다(풀이자가 본 풀이지의 지문 — 지금 원고의 것이 아니다). 다음이면 아무것도 안 쓰고 멈춘다(2차 검토 2F1):
 *   ① 풀이지(`solve-{level}.md`)가 풀이 파일보다 새것 — 풀이 뒤에 풀이지가 바뀌었다.
 *   ② 항목에 이미 다른 `sheet` 가 있다 — 덮지 않는다(같으면 그대로).
 *   ③ 곁 파일이 없거나 · 풀이 파일보다 앞서 만든 것이 아니거나 · 디스크 풀이지와 sha256 이 다르다.
 * 🔴 옛 풀이 파일(지문 없음)에는 찍지 않는다 — 그 풀이는 시각 규칙으로 가른다(README 2b).
 * 검수 끝 표지(`review-set.ts`)는 `sheet` 가 있는 풀이를 내용으로 가르고(그 문항 풀이지가 바뀌었으면 «다시 풀이 대기»),
 * 없는 옛 풀이는 시각(mtime)으로 가른다.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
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

/** 풀이지 곁 파일 — 풀이지를 만들 때 함께 쓴다(2F1 ③). */
export interface SheetSide {
  version: 1;
  /** 만든 시각(ISO) — 풀이지 파일을 쓰기 직전. */
  builtAt: string;
  /** 그 풀이지(`solve-{level}.md`) 글의 sha256(소문자 hex). */
  sheetSha256: string;
  /** 문항 번호 → 그 문항 풀이지 지문(`solveSheetDigests`). */
  items: Record<string, string>;
}

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

export function sheetSide(
  source: VariantSource,
  sheet: string,
  builtAt: Date,
): SheetSide {
  return {
    version: 1,
    builtAt: builtAt.toISOString(),
    sheetSha256: sha256(sheet),
    items: Object.fromEntries(
      [...solveSheetDigests(source)].map(([n, d]) => [String(n), d]),
    ),
  };
}

/** 곁 파일 글 → 값. 꼴이 틀리면 null(없는 것으로 — 찍기가 거절한다). */
export function parseSheetSide(text: string | null): SheetSide | null {
  if (text === null) return null;
  try {
    const raw = JSON.parse(text) as Partial<SheetSide>;
    if (
      raw.version !== 1 ||
      typeof raw.builtAt !== "string" ||
      !Number.isFinite(Date.parse(raw.builtAt)) ||
      typeof raw.sheetSha256 !== "string" ||
      !raw.items ||
      typeof raw.items !== "object"
    )
      return null;
    return raw as SheetSide;
  } catch {
    return null;
  }
}

export const sheetSideFile = (ref: RoundRef, level: VariantLevel) =>
  path.join(levelDir(ref, level), `solve-${level}.sheet.json`);

export const sheetTitle = (ref: RoundRef, level: VariantLevel) =>
  `${ref.grade} ${ref.year}년 ${ref.round}회 변형 ${LEVEL_LABELS[level]}`;

/** 찍기가 판마다 보는 것 — 곁 파일 · 디스크 풀이지 글 · 그 풀이지의 mtime. */
export interface StampSheet {
  side: SheetSide | null;
  onDisk: string | null;
  sheetMtimeMs: number | null;
}

/**
 * `--stamp` — 풀이 파일의 항목에 곁 파일의 문항 지문을 적은 새 값(파일은 부르는 쪽이 쓴다). 위 ① ② ③ 가운데 하나라도
 * 걸리면 던진다(아무것도 안 쓴다). `solveMtimeMs` 는 풀이 파일의 mtime.
 */
export function stampSolveJson(
  json: unknown,
  fileLevel: VariantLevel | null,
  sheets: Partial<Record<VariantLevel, StampSheet>>,
  solveMtimeMs: number,
): { json: unknown; stamped: Partial<Record<VariantLevel, number>> } {
  const nothing = "아무것도 쓰지 않았습니다.";
  const digests = new Map<VariantLevel, Record<string, string>>();
  for (const level of LEVELS) {
    const entries = solveEntriesFor(json, level, fileLevel);
    if (!entries?.length) continue;
    const label = `${LEVEL_LABELS[level]} 풀이지(solve-${level}.md)`;
    const sheet = sheets[level];
    if (!sheet?.side)
      throw new Error(
        `${label}의 곁 파일(solve-${level}.sheet.json)이 없습니다 — 옛 풀이지로 푼 풀이에는 찍지 않습니다(시각 규칙으로 가른다). ${nothing}`,
      );
    if (
      sheet.onDisk === null ||
      sha256(sheet.onDisk) !== sheet.side.sheetSha256
    )
      throw new Error(
        `${label}가 곁 파일과 다릅니다 — solve-sheet 를 다시 돌리고 바뀐 문항을 다시 푸세요. ${nothing}`,
      );
    if (sheet.sheetMtimeMs === null || sheet.sheetMtimeMs > solveMtimeMs)
      throw new Error(
        `${label}가 풀이 파일보다 새것입니다 — 풀이 뒤에 풀이지가 바뀌었습니다. 바뀐 문항을 다시 푸세요. ${nothing}`,
      );
    if (!(Date.parse(sheet.side.builtAt) < solveMtimeMs))
      throw new Error(
        `${label}의 곁 파일을 풀이 뒤에 만들었습니다(${sheet.side.builtAt}) — 바뀐 문항을 다시 푸세요. ${nothing}`,
      );
    for (const entry of entries) {
      const digest = sheet.side.items[String(entry.number)];
      if (!digest)
        throw new Error(
          `${LEVEL_LABELS[level]} ${entry.number}번이 풀이지에 없습니다. ${nothing}`,
        );
      if (entry.sheet !== undefined && entry.sheet !== digest)
        throw new Error(
          `${LEVEL_LABELS[level]} ${entry.number}번에 이미 다른 풀이지 지문이 있습니다(${String(entry.sheet)}) — 덮지 않습니다. ${nothing}`,
        );
    }
    digests.set(level, sheet.side.items);
  }
  if (!digests.size)
    throw new Error("풀이 항목이 없습니다(판 · set 칸을 확인하세요).");
  const stamped: Partial<Record<VariantLevel, number>> = {};
  const out = mapSolveEntries(json, fileLevel, (entry, level) => {
    const items = digests.get(level);
    if (!items) return entry;
    stamped[level] = (stamped[level] ?? 0) + 1;
    return { ...entry, sheet: items[String(entry.number)] };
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
  const solveMtimeMs = statSync(file).mtimeMs;
  const json = JSON.parse(readFileSync(file, "utf8")) as unknown;
  const sheets: Partial<Record<VariantLevel, StampSheet>> = {};
  for (const level of LEVELS) {
    const md = path.join(levelDir(ref, level), `solve-${level}.md`);
    const side = sheetSideFile(ref, level);
    sheets[level] = {
      side: parseSheetSide(
        existsSync(side) ? readFileSync(side, "utf8") : null,
      ),
      onDisk: existsSync(md) ? readFileSync(md, "utf8") : null,
      sheetMtimeMs: existsSync(md) ? statSync(md).mtimeMs : null,
    };
  }
  const result = stampSolveJson(json, fileLevel, sheets, solveMtimeMs);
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
    const sideFile = sheetSideFile(ref, level);
    const sheet = solveSheet(source, sheetTitle(ref, level));
    const side = parseSheetSide(
      existsSync(sideFile) ? readFileSync(sideFile, "utf8") : null,
    );
    // 글이 그대로면 다시 쓰지 않는다 — 풀이지 · 곁 파일의 시각이 «바뀐 때»를 뜻하게(찍기 ① ③).
    if (
      existsSync(file) &&
      readFileSync(file, "utf8") === sheet &&
      side?.sheetSha256 === sha256(sheet) &&
      JSON.stringify(side.items) ===
        JSON.stringify(sheetSide(source, sheet, new Date()).items)
    ) {
      console.log(`${file} — 그대로(다시 쓰지 않음)`);
      continue;
    }
    const builtAt = new Date();
    writeFileAtomic(
      sideFile,
      `${JSON.stringify(sheetSide(source, sheet, builtAt), null, 2)}\n`,
    );
    writeFileAtomic(file, sheet);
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
