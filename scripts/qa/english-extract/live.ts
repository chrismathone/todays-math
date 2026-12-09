/**
 * 🔴 리드 · 사람만 실행 — 실제 모델(유료 API)을 부른다. `.env` 필요(ANTHROPIC_API_KEY 등 — 수학 «문제 추출»과 같은 키).
 *    시험에서 import 하지 않는다. DB 는 건드리지 않는다.
 *
 * 오늘 영어 «문제 추출» 실물 점검 — 라우트와 **같은 서버 함수**(HTTP 아님)로 쪽 잘라내기 → 시험지 전체 묶기 →
 * 문항마다 이어 붙인 그림 → 읽기. 끝에 기준 시험지(영진고 고1 영어 스캔 8쪽)의 정답 묶음과 견줘 맞은 수를 찍는다.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/qa/english-extract/live.ts \
 *     [--pages <쪽 그림 폴더 — p-1.png …>] [--out <출력 폴더>] [--lanes 3] [--skip-read]
 *
 * 기본 쪽 그림: `/Users/bagsoseon/orca/todays-math/.qa-artifacts/english-extract-bench-20261207/pages-portrait/`
 * (1554×2200 · 학생 손글씨가 있다 — 저장소에 넣지 않는다). 출력 폴더(기본 `.qa-artifacts/english-extract-live-<시각>/`):
 *   - `labeled-p{n}.png` — 모델에 보낸 번호표 그림
 *   - `page{n}.json` — 쪽 잘라내기 응답(계약 꼴) · 걸린 시간
 *   - `overlay-p{n}.jpg` — 쪽마다 영역을 그린 그림(머리 주황 점선 · 문항 색 실선)
 *   - `questions.json` — 묶은 시험지(`assembleEnglishExam`)
 *   - `q{nn}-{이름}.png` — 문항마다 이어 붙인 그림(머리 조각 + 본문 조각 — 화면의 미리보기와 같은 한 장)
 *   - `questions-read.json` — 읽은 칸(머리는 한 번만 읽어 문항마다 붙인다)
 * 시험대(`.qa-artifacts/english-extract-bench-20261207/step2-seg/bench.mts` · `read.mts`)와 같은 차례다. 다른 것: 서버 안에서
 * 다시 묻지 않는다(제품과 같다) — 실패한 쪽 · 조각은 표시만 하고 넘어간다.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import sharp from "sharp";

import type {
  EnglishExtractBox,
  EnglishExtractExam,
  EnglishExtractPageRegions,
  EnglishExtractPageResponse,
  EnglishExtractPart,
  EnglishExtractReadResponse,
} from "@/contracts/englishExtract.contract";
import { assembleEnglishExam } from "@/lib/english/extract/assemble";
import {
  extractEnglishPage,
  readEnglishExtract,
} from "@/lib/english/extract/run.server";

const DEFAULT_PAGES =
  "/Users/bagsoseon/orca/todays-math/.qa-artifacts/english-extract-bench-20261207/pages-portrait";
const FIXTURE = path.resolve(
  __dirname,
  "../../../src/__tests__/fixtures/english-extract/yeongjin-g1-regions.json",
);
/** 조각 사이 흰 띠 — 화면의 미리보기 · 읽기 그림과 같다(계약 `englishExtractReadRequestSchema`) */
const GAP = 24;
const TIMEOUT_MS = 240_000;

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const PAGES = flag("pages") ?? DEFAULT_PAGES;
const OUT =
  flag("out") ??
  path.resolve(
    __dirname,
    `../../../.qa-artifacts/english-extract-live-${new Date().toISOString().replace(/[:.]/g, "-")}`,
  );
const LANES = Math.max(1, Number(flag("lanes") ?? 3));
const SKIP_READ = process.argv.includes("--skip-read");

type Page = {
  n: number;
  key: string;
  file: string;
  png: Buffer;
  W: number;
  H: number;
  result: EnglishExtractPageResponse | null;
};

const pageKey = (n: number) => `yj:${n}`;
const dataUrl = (png: Buffer) =>
  `data:image/png;base64,${png.toString("base64")}`;

function px(b: EnglishExtractBox, W: number, H: number) {
  const left = Math.max(0, Math.floor((b.left * W) / 1000));
  const top = Math.max(0, Math.floor((b.top * H) / 1000));
  return {
    left,
    top,
    width: Math.min(
      W - left,
      Math.ceil(((b.left + b.width) * W) / 1000) - left,
    ),
    height: Math.min(H - top, Math.ceil(((b.top + b.height) * H) / 1000) - top),
  };
}

async function pool<T>(
  items: T[],
  lanes: number,
  work: (item: T) => Promise<void>,
) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(lanes, items.length) }, async () => {
      while (next < items.length) await work(items[next++]);
    }),
  );
}

async function stitch(parts: EnglishExtractPart[], pages: Map<string, Page>) {
  const crops = await Promise.all(
    parts.map(async (part) => {
      const page = pages.get(part.pageKey)!;
      const r = px(part.box, page.W, page.H);
      return {
        buf: await sharp(page.png).extract(r).png().toBuffer(),
        w: r.width,
        h: r.height,
      };
    }),
  );
  const width = Math.max(...crops.map((c) => c.w));
  const height =
    crops.reduce((sum, c) => sum + c.h, 0) + GAP * (crops.length - 1);
  let y = 0;
  const layers = crops.map((c) => {
    const layer = { input: c.buf, left: 0, top: y };
    y += c.h + GAP;
    return layer;
  });
  return sharp({
    create: { width, height, channels: 3, background: "#ffffff" },
  })
    .composite(layers)
    .png()
    .toBuffer();
}

async function overlay(page: Page) {
  if (!page.result) return;
  const colors = ["#d00", "#00c", "#080", "#a0a", "#088", "#840"];
  let k = 0;
  const shapes = page.result.regions.map((region) => {
    const r = px(region.box, page.W, page.H);
    const group = region.kind === "group";
    const color = group ? "#e07000" : colors[k++ % colors.length];
    const name = group
      ? `G ${region.from ?? ""}~${region.to ?? "…"}`
      : region.label || "(번호 모름)";
    const note = [
      region.continues ? "이어짐" : "",
      region.lines ? region.lines.join("-") : "대체",
      region.attachedLines ? `+${region.attachedLines}줄` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return `<rect x='${r.left}' y='${r.top}' width='${r.width}' height='${r.height}' fill='none' stroke='${color}' stroke-width='5' ${group ? "stroke-dasharray='16 10'" : ""}/><text x='${r.left + 8}' y='${r.top + 40}' font-size='34' font-weight='bold' fill='${color}'>${name} (${note})</text>`;
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${page.W}' height='${page.H}'>${shapes.join("")}</svg>`;
  await sharp(page.png)
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 70 })
    .toFile(path.join(OUT, `overlay-p${page.n}.jpg`));
}

/** 문항마다 «이름: 역할@쪽 …» — 기준 픽스처의 `expected` 와 같은 꼴 */
function shape(exam: EnglishExtractExam) {
  const groups = new Map(exam.groups.map((g) => [g.key, g]));
  return exam.questions.map((q) => ({
    label: q.label,
    parts: [
      ...q.groupKeys.flatMap((key) => groups.get(key)!.parts),
      ...q.parts,
    ].map((part) => `${part.role}@${part.pageKey.replace(/^yj:/, "")}`),
  }));
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const files = readdirSync(PAGES)
    .map((name) => ({ name, n: Number(/^p-(\d+)\.png$/.exec(name)?.[1]) }))
    .filter((f) => Number.isFinite(f.n) && f.n > 0)
    .sort((a, b) => a.n - b.n);
  if (!files.length) throw new Error(`쪽 그림(p-1.png …)이 없습니다: ${PAGES}`);
  console.log(`쪽 ${files.length}장 · ${PAGES} → ${OUT}`);

  // ② 쪽 잘라내기
  const pages: Page[] = [];
  await pool(files, LANES, async ({ name, n }) => {
    const file = path.join(PAGES, name);
    const png = readFileSync(file);
    const { width: W = 0, height: H = 0 } = await sharp(png).metadata();
    const page: Page = { n, key: pageKey(n), file, png, W, H, result: null };
    pages.push(page);
    const started = Date.now();
    try {
      page.result = await extractEnglishPage(
        { imageDataUrl: dataUrl(png), sourceName: name },
        {
          signal: AbortSignal.timeout(TIMEOUT_MS),
          onLabeled: (labeled) =>
            writeFileSync(path.join(OUT, `labeled-p${n}.png`), labeled.labeled),
        },
      );
      const ms = Date.now() - started;
      writeFileSync(
        path.join(OUT, `page${n}.json`),
        JSON.stringify({ ms, ...page.result }, null, 2),
      );
      const fallback = page.result.regions.filter((r) => !r.lines).length;
      const attached = page.result.regions
        .filter((r) => r.attachedLines)
        .map((r) => `${r.label || `G${r.from}`}+${r.attachedLines}`);
      console.log(
        `쪽 ${n}: 영역 ${page.result.regions.length} · 단 ${page.result.columns} · ${ms}ms` +
          (fallback ? ` · 번호표 없이 맞춘 영역 ${fallback}` : "") +
          (attached.length
            ? ` · 뒤 글줄을 붙인 영역 ${attached.join(" ")}`
            : "") +
          (page.result.warnings.length
            ? ` · 경고 ${page.result.warnings.join(" / ")}`
            : ""),
      );
    } catch (error) {
      console.log(
        `쪽 ${n}: 실패 — ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
      );
    }
    await overlay(page);
  });
  pages.sort((a, b) => a.n - b.n);

  // 묶기
  const byKey = new Map(pages.map((p) => [p.key, p]));
  const exam = assembleEnglishExam(
    pages.map((p): EnglishExtractPageRegions => ({
      pageKey: p.key,
      regions: p.result?.regions ?? [],
    })),
  );
  writeFileSync(
    path.join(OUT, "questions.json"),
    JSON.stringify(exam, null, 2),
  );
  const groupsByKey = new Map(exam.groups.map((g) => [g.key, g]));
  for (const [k, q] of exam.questions.entries()) {
    const parts = [
      ...q.groupKeys.flatMap((key) => groupsByKey.get(key)!.parts),
      ...q.parts,
    ];
    const name = `q${String(k + 1).padStart(2, "0")}-${q.label.replace(/\s+/g, "") || "nolabel"}.png`;
    writeFileSync(path.join(OUT, name), await stitch(parts, byKey));
  }

  // 기준과 견준다 — 문항 이름 · 조각(역할@쪽)
  const fixture = existsSync(FIXTURE)
    ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as {
        expected: { label: string; parts: string[] }[];
      })
    : null;
  const got = shape(exam);
  if (fixture) {
    const want = fixture.expected;
    let right = 0;
    const wrong: string[] = [];
    for (const w of want) {
      const g = got.find((x) => x.label === w.label);
      if (g && JSON.stringify(g.parts) === JSON.stringify(w.parts)) right++;
      else
        wrong.push(
          `${w.label}: 기대 ${w.parts.join("+")} · 얻음 ${g ? g.parts.join("+") : "(없음)"}`,
        );
    }
    const extra = got.filter((g) => !want.some((w) => w.label === g.label));
    console.log(
      `\n② 잘라내기 · 묶기: 맞은 문항 ${right}/${want.length}` +
        (extra.length
          ? ` · 기준에 없는 문항 ${extra.map((e) => e.label || "(번호 모름)").join(", ")}`
          : ""),
    );
    for (const line of wrong) console.log(`  ✗ ${line}`);
  }
  if (SKIP_READ) return;

  // ③ 읽기 — 머리는 한 번, 문항은 본문 조각만
  type Block = {
    key: string;
    kind: "group" | "question";
    label: string | null;
    parts: EnglishExtractPart[];
  };
  const blocks: Block[] = [
    ...exam.groups.map((g) => ({
      key: `G:${g.key}`,
      kind: "group" as const,
      label: null,
      parts: g.parts,
    })),
    ...exam.questions.map((q) => ({
      key: `Q:${q.key}`,
      kind: "question" as const,
      label: q.label,
      parts: q.parts,
    })),
  ];
  const read = new Map<
    string,
    EnglishExtractReadResponse | { error: string }
  >();
  await pool(blocks, LANES, async (block) => {
    const started = Date.now();
    try {
      const image = await stitch(block.parts, byKey);
      read.set(
        block.key,
        await readEnglishExtract(
          {
            imageDataUrl: dataUrl(image),
            kind: block.kind,
            label: block.label,
          },
          { signal: AbortSignal.timeout(TIMEOUT_MS) },
        ),
      );
      console.log(
        `읽기 ${block.kind === "group" ? "머리" : block.label || "(번호 모름)"} ${Date.now() - started}ms`,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : String(error);
      read.set(block.key, { error: message });
      console.log(`읽기 ${block.key}: 실패 — ${message}`);
    }
  });
  const fields = (key: string) => {
    const value = read.get(key);
    return value && "fields" in value ? value.fields : (value ?? null);
  };
  const assembled = exam.questions.map((q) => ({
    label: q.label,
    groups: q.groupKeys.map((key) => fields(`G:${key}`)),
    ...(fields(`Q:${q.key}`) as object),
  }));
  writeFileSync(
    path.join(OUT, "questions-read.json"),
    JSON.stringify(assembled, null, 2),
  );
  const failed = [...read.values()].filter((v) => "error" in v).length;
  console.log(
    `\n③ 읽기: 조각 ${blocks.length} · 실패 ${failed} · ${path.join(OUT, "questions-read.json")}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
