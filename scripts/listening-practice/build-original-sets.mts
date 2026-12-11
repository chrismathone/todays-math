/**
 * 듣기평가 연습(D-166) — 회차마다 원본 연습 세트(`kind: "original"`)를 만든다.
 *
 * 회차 하나에서 읽는 것:
 * - 맞춤 결과 `{work}/align/{stem}.repaired/questions.json`(없으면 `.final`) — 문항 · 문장 · 상태 · 발문
 * - 고침 `{work}/overrides/{stem}.json`(사람 · `relocate-flagged.mts` — 문장 시각 · 화자 · 발문. 영어에 묶인다) — 회차
 *   폴더 밖에 있어 다시 만들어도 남는다
 * - 정답 answer.pdf(`listeningPdfAnswers`) · manifest 의 정답 표(견주기)
 * - 문제지 question.pdf — 문항 상자(`listeningPdfQuestionBoxes`) → 보기의 꼴(`originalPaper.ts`) → 그림은 쪽을 216dpi 로
 *   그려 **잘라 낸다**(그리는 것이 아니다). 그림 보기는 보기마다 나눠 자르고, 못 나누면 묶음 그림을 발문 그림으로 +
 *   번호 보기 + 사람 확인.
 * - 번역 `{work}/ko/{stem}.json`(`translation-input.mts` 의 열쇠 · `seal-translations.mts` 가 붙인 영어 sha256)
 * - 회차 음원의 쉼(`silencedetect` 0.2초) — 문항 가장자리 문장을 그 문장 소리에 맞춰 자른다(`originalEdges.ts` ·
 *   문장 다시 듣기에 한국어 번호 · 발문 읽기 · 답 쓰는 쉼이 들지 않게). 문항 음원 구간은 그대로다.
 * 쓰는 것(저장소 밖 `--out` — 회차 폴더는 통째로 다시 쓴다): `{학년}/{연도-회}/set.json`(확인 목록이 빌 때만 —
 * 확인 대기는 `set.pending.json`, 계약 실패는 `set.invalid.json`) · `images/` · `review.json`(사람 확인 목록 · 고침으로
 * 닫힌 것 · 자동 고침 · 문제지 꼴). 맨 위 `summary.json` 은 번호 · 수치만.
 *
 * 그림 키는 `listening-original/{학년 slug}/{연도-회}/qNN-stem.png` · `qNN-cK.png` — 파일은 `images/` 아래 같은 이름.
 * 음원 ID 는 음원 sha256 에서 정한 자리표다 — 은행에 들이는 도구(listen-store 갈래)가 실제 자산 ID 로 바꾼다.
 * 🔴 유료 호출 없음. 운영 DB 에 올리지 않는다. 출력은 저장소 밖이어야 한다(`outPath.mts`).
 *
 *   npx tsx scripts/listening-practice/build-original-sets.mts [--only 중2/2026-2] [--out …] [--work …]
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import type { ListeningPracticeGrade } from "@/contracts/listeningPractice.contract";
import {
  args,
  decodeMono16k,
  pdfText,
  silenceSpans,
  soundLevels,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type PdfModule = typeof import("@/components/english/bank/listeningPdfImport");
type PaperModule = typeof import("@/lib/english/listening/originalPaper");
type SetModule = typeof import("@/lib/english/listening/originalSet");
const load = async <T,>(mod: Promise<unknown>) => {
  const loaded = (await mod) as T & { default?: T };
  return loaded.default ?? loaded;
};
const { listeningPdfAnswers, listeningPdfQuestionBoxes } =
  await load<PdfModule>(import("@/components/english/bank/listeningPdfImport"));
const {
  planPaperQuestion,
  paperPrompt,
  orderPictureSlices,
  findPictureCuts,
  inkBox,
  nonTextInkBox,
  CHOICE_GLYPHS,
  pictureSliceNames,
  pictureChoiceList,
  paperTextChoices,
  answersFromPdf,
  answersFromKey,
} = await load<PaperModule>(import("@/lib/english/listening/originalPaper"));
const { buildOriginalPracticeSet, originalSetFileName, textSha256 } =
  await load<SetModule>(import("@/lib/english/listening/originalSet"));
type SoundModule = typeof import("@/lib/english/listening/originalSound");
const { chunkSound, chunkKind } = await load<SoundModule>(
  import("@/lib/english/listening/originalSound"),
);
type ReviewFilesModule =
  typeof import("@/lib/english/listening/originalReviewFiles");
const { originalReviewFiles } = await load<ReviewFilesModule>(
  import("@/lib/english/listening/originalReviewFiles"),
);
type PaperText = import("@/lib/english/listening/originalPaper").PaperText;
type PaperRect = import("@/lib/english/listening/originalPaper").PaperRect;
type PaperQuestion =
  import("@/lib/english/listening/originalSet").OriginalPaperQuestion;
type Translation =
  import("@/lib/english/listening/originalSet").OriginalTranslation;
type Overrides =
  import("@/lib/english/listening/originalSet").OriginalOverrides;

const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const outRoot = checkedOutPath(
  String(
    options.out ?? "/Users/bagsoseon/todays-math-data/listening-original-sets",
  ),
);
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;

const GRADES: Record<string, ListeningPracticeGrade> = {
  중1: "middle1",
  중2: "middle2",
  중3: "middle3",
  고1: "high1",
  고2: "high2",
  고3: "high3",
};
/** 216dpi — 72pt 의 3배. */
const SCALE = 3;
const PAD = 6;
const INK = 200;

interface Manifest {
  grade: string;
  year: number;
  round: number;
  files: Array<{ role: string; sha256: string }>;
  checks: {
    audio: { durationSec: number };
    answer: { answerKey: Record<string, string> };
  };
}

async function pageTexts(file: string) {
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(readFileSync(file)),
    useSystemFonts: true,
    verbosity: 0,
  }).promise;
  const pages: Array<{ width: number; height: number; items: PaperText[] }> =
    [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = content.items.flatMap((item) => {
      if (!("str" in item)) return [];
      const m = pdfjs.Util.transform(viewport.transform, item.transform);
      return [
        {
          str: item.str,
          x: m[4],
          y: m[5],
          width: item.width,
          height: item.height,
        },
      ];
    });
    pages.push({ width: viewport.width, height: viewport.height, items });
  }
  return pages;
}

interface Raster {
  file: string;
  width: number;
  height: number;
  gray: Uint8Array;
}
async function renderPage(
  pdf: string,
  page: number,
  scratch: string,
): Promise<Raster> {
  const prefix = path.join(scratch, `p${page}`);
  execFileSync("pdftoppm", [
    "-r",
    String(72 * SCALE),
    "-f",
    String(page),
    "-l",
    String(page),
    "-png",
    "-singlefile",
    pdf,
    prefix,
  ]);
  const file = `${prefix}.png`;
  const { data, info } = await sharp(file)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    file,
    width: info.width,
    height: info.height,
    gray: new Uint8Array(data),
  };
}

/** pt 사각형 → 화소 사각형(쪽 안으로). */
function toPixels(r: PaperRect, raster: Raster): PaperRect {
  const x = Math.max(0, Math.floor(r.x * SCALE));
  const y = Math.max(0, Math.floor(r.y * SCALE));
  return {
    x,
    y,
    width: Math.min(raster.width - x, Math.ceil(r.width * SCALE)),
    height: Math.min(raster.height - y, Math.ceil(r.height * SCALE)),
  };
}
function crop(raster: Raster, r: PaperRect) {
  const gray = new Uint8Array(r.width * r.height);
  for (let y = 0; y < r.height; y += 1)
    gray.set(
      raster.gray.subarray(
        (r.y + y) * raster.width + r.x,
        (r.y + y) * raster.width + r.x + r.width,
      ),
      y * r.width,
    );
  return gray;
}
async function save(raster: Raster, r: PaperRect, file: string) {
  const x = Math.max(0, r.x - PAD);
  const y = Math.max(0, r.y - PAD);
  const width = Math.min(raster.width - x, r.width + PAD * 2);
  const height = Math.min(raster.height - y, r.height + PAD * 2);
  await sharp(raster.file)
    .extract({ left: x, top: y, width, height })
    .png()
    .toFile(file);
  return { width, height };
}
/**
 * 잘라 낸 자리의 왼쪽 · 오른쪽 가장자리(4pt) 안에서 높이의 60% 넘게 이어진 세로 줄을 지운다 — 두 단 사이의 가름줄이
 * 문항 상자 끝에 걸쳐 그림 보기 다섯째 칸에 딸려 들어왔다(2026-12-11 중2 2026-2). 그림 안의 테두리는 건드리지 않는다.
 * 잴 때만 지운다 — 저장하는 여백(`PAD`)에서도 지워 보니(검토 S6) 여백에 든 «지운 열» 네 곳이 모두 상자 끝에 닿은 표 ·
 * 그림의 테두리였다(가름줄 0). 그래서 저장본에는 손대지 않는다.
 */
function eraseEdgeRules(gray: Uint8Array, width: number, height: number) {
  const edge = 4 * SCALE;
  for (let x = 0; x < width; x += 1) {
    if (x >= edge && x < width - edge) continue;
    let count = 0;
    for (let y = 0; y < height; y += 1)
      if (gray[y * width + x] < INK) count += 1;
    if (count < height * 0.6) continue;
    for (let y = 0; y < height; y += 1) gray[y * width + x] = 255;
  }
  return gray;
}

/** 글자 상자(pt) → 잘라 낸 자리 안의 화소 상자. */
function textRects(
  items: readonly PaperText[],
  region: PaperRect,
  px: PaperRect,
) {
  return items
    .filter(
      (t) =>
        t.str.trim() &&
        t.y > region.y &&
        t.y - t.height < region.y + region.height,
    )
    .map((t) => ({
      x: Math.floor(t.x * SCALE) - px.x - 2,
      y: Math.floor((t.y - t.height) * SCALE) - px.y - 2,
      width: Math.ceil(t.width * SCALE) + 4,
      height: Math.ceil(t.height * 1.3 * SCALE) + 4,
    }));
}

/** 발문 그림 후보 자리에 글자가 아닌 잉크가 있으면 잉크 전체를 잘라 낸다. */
async function figureImage(
  raster: Raster,
  items: readonly PaperText[],
  region: PaperRect,
  file: string,
) {
  const px = toPixels(region, raster);
  if (px.width < 1 || px.height < 1) return null;
  const gray = eraseEdgeRules(crop(raster, px), px.width, px.height);
  const art = nonTextInkBox(
    gray,
    px.width,
    px.height,
    textRects(items, region, px),
    {
      threshold: INK,
      minHeight: 12 * SCALE,
      minPixels: 150,
    },
  );
  if (!art) return null;
  const all = inkBox(gray, px.width, px.height, INK)!;
  const at = {
    x: px.x + all.x,
    y: px.y + all.y,
    width: all.width,
    height: all.height,
  };
  return save(raster, at, file);
}

async function pictureChoices(
  raster: Raster,
  region: PaperRect,
  centers: readonly number[],
  dir: string,
  stem: string,
) {
  const px = toPixels(region, raster);
  const gray = eraseEdgeRules(crop(raster, px), px.width, px.height);
  const ink = Array.from({ length: px.width }, (_, x) => {
    let count = 0;
    for (let y = 0; y < px.height; y += 1)
      if (gray[y * px.width + x] < INK) count += 1;
    return count >= 2;
  });
  const local = centers.map((c) => c * SCALE - px.x);
  const cuts = findPictureCuts(ink, local);
  if (!cuts) return null;
  const edges = [0, ...cuts, px.width];
  // 칸은 번호 자리로 보기에 붙인다 — 번호 ⓚ 의 가운데가 든 칸이 보기 k(`orderPictureSlices`).
  const ordered = orderPictureSlices(
    edges.slice(0, -1).map((x, k) => ({ x, width: edges[k + 1] - x })),
    local,
  );
  if (!ordered) return null;
  const out: Array<{ name: string; width: number; height: number }> = [];
  for (const { name, slice } of pictureSliceNames(ordered, stem)) {
    const sliceGray = crop(
      { ...raster, gray, width: px.width, height: px.height },
      { ...slice, y: 0, height: px.height },
    );
    const box = inkBox(sliceGray, slice.width, px.height, INK);
    if (!box || box.width < 8 * SCALE || box.height < 8 * SCALE) return null;
    const size = await save(
      raster,
      {
        x: px.x + slice.x + box.x,
        y: px.y + box.y,
        width: box.width,
        height: box.height,
      },
      path.join(dir, name),
    );
    out.push({ name, ...size });
  }
  return out;
}

const rounds = Object.keys(GRADES)
  .flatMap((grade) =>
    existsSync(path.join(originals, grade))
      ? readdirSync(path.join(originals, grade))
          .filter((name) => /^20\d\d-[12]$/.test(name))
          .sort()
          .map((name) => ({
            id: `${grade}/${name}`,
            grade,
            name,
            dir: path.join(originals, grade, name),
            stem: `${grade}-${name}`,
          }))
      : [],
  )
  .filter((round) => !only || only.has(round.id));

/** 문항 가장자리 자르기에 쓰는 쉼의 최소 길이(초) — 번호 · 발문 읽기와 대화 사이의 짧은 쉼까지. */
const EDGE_QUIET_SECONDS = 0.2;
const summary: Array<Record<string, unknown>> = [];
for (const round of rounds) {
  const manifest = JSON.parse(
    readFileSync(path.join(round.dir, "manifest.json"), "utf8"),
  ) as Manifest;
  const gradeSlug = GRADES[round.grade];
  const alignDir = ["repaired", "final"]
    .map((s) => path.join(work, "align", `${round.stem}.${s}`))
    .find((d) => existsSync(path.join(d, "questions.json")));
  if (!alignDir) {
    summary.push({ id: round.id, error: "맞춤 결과 없음" });
    continue;
  }
  const questions = JSON.parse(
    readFileSync(path.join(alignDir, "questions.json"), "utf8"),
  );
  const answers = answersFromPdf(
    listeningPdfAnswers(pdfText(path.join(round.dir, "answer.pdf"))),
  );
  const answerKey = answersFromKey(manifest.checks.answer.answerKey);
  // 맞춤이 쓴 전사 — 쉼 없는 가장자리 여유를 이웃 낱말까지로 묶고, 문항 음원 안 한글 낱말을 찾는다.
  const asrPath = path.join(
    work,
    "asr",
    alignDir.endsWith(".repaired")
      ? `${round.stem}.whisper-1.repaired.json`
      : `${round.stem}.whisper-1.json`,
  );
  const words = existsSync(asrPath)
    ? (
        JSON.parse(readFileSync(asrPath, "utf8")) as {
          words: Array<{ text: string; startMs: number; endMs: number }>;
        }
      ).words
    : undefined;
  const koPath = path.join(work, "ko", `${round.stem}.json`);
  // 지문이 안 붙은 칸(글자만)은 지문 «»로 — 다리가 translation_stale 로 낸다(`seal-translations.mts` 를 먼저).
  const translations = Object.fromEntries(
    Object.entries(
      existsSync(koPath)
        ? (JSON.parse(readFileSync(koPath, "utf8")) as Record<
            string,
            string | Translation
          >)
        : {},
    ).map(([key, value]) => [
      key,
      typeof value === "string" ? { ko: value, enSha256: "" } : value,
    ]),
  );
  const overridesPath = path.join(work, "overrides", `${round.stem}.json`);
  const overrides: Overrides = existsSync(overridesPath)
    ? JSON.parse(readFileSync(overridesPath, "utf8"))
    : {};

  const outDir = path.join(outRoot, round.grade, round.name);
  const imageDir = path.join(outDir, "images");
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(imageDir, { recursive: true });
  const keyBase = `listening-original/${gradeSlug}/${round.name}`;
  const ref = (
    name: string,
    size: { width: number; height: number },
    alt: string,
  ) => ({
    key: `${keyBase}/${name}`,
    width: size.width,
    height: size.height,
    alt,
  });

  const scratch = mkdtempSync(path.join(os.tmpdir(), "listening-paper-"));
  const paper: Record<number, PaperQuestion> = {};
  const layout: Array<Record<string, unknown>> = [];
  try {
    const pdf = path.join(round.dir, "question.pdf");
    const pages = await pageTexts(pdf);
    for (const [pageIndex, page] of pages.entries()) {
      const boxes = listeningPdfQuestionBoxes(
        page.items,
        page.width,
        page.height,
        20,
      );
      if (!boxes.length) continue;
      const raster = await renderPage(pdf, pageIndex + 1, scratch);
      for (const box of boxes) {
        const plan = planPaperQuestion(box, page.items);
        const n = String(box.number).padStart(2, "0");
        const entry: PaperQuestion = {
          choices: CHOICE_GLYPHS.map((text) => ({
            kind: "text" as const,
            text,
          })),
          prompt: paperPrompt(box, page.items),
          notes: [],
        };
        let figureRegion = plan.figure;
        if (plan.choices.kind === "text")
          entry.choices = paperTextChoices(plan.choices);
        else if (plan.choices.kind === "pictures") {
          const pictures = await pictureChoices(
            raster,
            plan.choices.region,
            plan.choices.centers,
            imageDir,
            `q${n}`,
          );
          if (pictures) {
            entry.choices = pictureChoiceList(pictures, keyBase);
            entry.pictureChoices = true;
          } else {
            entry.notes.push("picture_split_failed");
            figureRegion = plan.choices.region;
          }
        } else {
          entry.choices = paperTextChoices(plan.choices);
          if (plan.choices.why === "unreadable")
            entry.notes.push("choices_unreadable");
        }
        if (figureRegion) {
          const name = `q${n}-stem.png`;
          const size = await figureImage(
            raster,
            page.items,
            figureRegion,
            path.join(imageDir, name),
          );
          if (size) entry.stemImage = ref(name, size, `${box.number}번 그림`);
        }
        if (
          !entry.stemImage &&
          plan.choices.kind === "labels" &&
          plan.choices.why === "table"
        )
          entry.notes.push("figure_missing");
        if (!entry.stemImage && entry.notes.includes("picture_split_failed"))
          entry.notes.push("figure_missing");
        // 소리 보기 위에 그림 후보 자리가 있는데 못 잘랐다 — 장면 그림 없이 «그림을 보고» 문항이 나간다.
        if (
          !entry.stemImage &&
          plan.figure &&
          plan.choices.kind === "labels" &&
          plan.choices.why === "spoken"
        )
          entry.notes.push("figure_missing");
        paper[box.number] = entry;
        layout.push({
          number: box.number,
          choices:
            plan.choices.kind === "labels"
              ? `labels:${plan.choices.why}`
              : plan.choices.kind,
          pictureChoices: entry.pictureChoices === true,
          stemImage: Boolean(entry.stemImage),
          notes: entry.notes,
        });
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }

  const samples = decodeMono16k(path.join(round.dir, "audio.mp3"));
  const levels = soundLevels(samples);
  const result = buildOriginalPracticeSet({
    grade: gradeSlug,
    year: manifest.year as 2025 | 2026,
    round: manifest.round as 1 | 2,
    audioSha256: manifest.files.find((f) => f.role === "audio")!.sha256,
    durationMs: Math.round(manifest.checks.audio.durationSec * 1000),
    questions,
    answers,
    answerKey,
    paper,
    translations,
    overrides,
    quiet: silenceSpans(path.join(round.dir, "audio.mp3"), EDGE_QUIET_SECONDS),
    words,
    // 문장 밖 덩이의 말소리 꼴 — 음원을 한 번 풀어 크기 칸과 덩이 꼴을 준다(리드 결정 · `orphan_speech`).
    sound: {
      loudAt: (ms) => levels[Math.floor(ms / 10)] ?? -120,
      kindOf: (startMs, endMs) =>
        chunkKind(chunkSound(samples.subarray(startMs * 16, endMs * 16))),
    },
  });
  const setFile = originalSetFileName(result);
  const setText = JSON.stringify(result.set, null, 1);
  writeFileSync(path.join(outDir, setFile), setText);
  // 싣기가 이 폴더에서 읽는 파일의 지문(리드 결정 — `audio.mp3` 는 싣기가 읽는 원본 폴더의 음원). 세트를 쓸 때마다 새로.
  const files = originalReviewFiles(outDir, path.join(round.dir, "audio.mp3"));
  writeFileSync(
    path.join(outDir, "review.json"),
    JSON.stringify(
      {
        round: round.id,
        builtAt: new Date().toISOString(),
        align: path.basename(alignDir),
        setFile,
        setSha256: textSha256(setText),
        files,
        parsed: result.parsed,
        issues: result.issues,
        review: result.review,
        closed: result.closed,
        fixes: result.fixes,
        paper: layout,
      },
      null,
      1,
    ),
  );
  const count = <T,>(list: T[], key: (t: T) => string) =>
    list.reduce<Record<string, number>>(
      (acc, t) => ((acc[key(t)] = (acc[key(t)] ?? 0) + 1), acc),
      {},
    );
  const reasons = count(result.review, (r) => r.reason);
  const types = count(
    result.set.items as Array<{ type: string }>,
    (i) => i.type,
  );
  summary.push({
    id: round.id,
    align: path.extname(alignDir).slice(1),
    items: (result.set.items as unknown[]).length,
    sentences: (result.set.items as Array<{ sentences: unknown[] }>).reduce(
      (n, i) => n + i.sentences.length,
      0,
    ),
    parsed: result.parsed,
    issues: result.issues.length,
    review: result.review.length,
    reviewItems: new Set(result.review.map((r) => r.number)).size,
    setFile,
    reasons,
    closed: count(result.closed, (c) => c.reason),
    fixes: count(result.fixes, (f) => f.fix),
    images: readdirSync(imageDir).length,
    choiceKinds: count(layout, (l) => String(l.choices)),
    pictureChoiceItems: layout.filter((l) => l.pictureChoices).length,
    stemImages: layout.filter((l) => l.stemImage).length,
    types,
  });
  console.log(
    `${round.id} · ${setFile} · 확인 ${result.review.length}(문항 ${new Set(result.review.map((r) => r.number)).size}) · 고침으로 닫힘 ${result.closed.length} · 그림 ${readdirSync(imageDir).length}`,
  );
}
mkdirSync(outRoot, { recursive: true });
const summaryPath = path.join(
  outRoot,
  only ? "summary.partial.json" : "summary.json",
);
writeFileSync(
  summaryPath,
  JSON.stringify(
    { builtAt: new Date().toISOString(), rounds: summary },
    null,
    1,
  ),
);
console.log(summaryPath);
