// node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/summarize.ts
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { QUICK_CREATE_COMPONENT_LIST } from "@/components/textbook/quickCreateComponentList";
import { censusCases, controlCases, type AuditCase } from "./fixtures";
import { rasterPdf } from "./ink";

const out = path.resolve("output/pdf/textbook-page-fill-20261216");
type Page = {
  page: number;
  component: string;
  section: string;
  fill: number;
  reach: number;
  inkRows: number;
  itemCount: number;
  pdfPath: string;
  pdfPage: number;
  embedded: string[];
  loadedFamilies: string[];
};
type Manifest = AuditCase & {
  scope: { chapter: string; section: string }[];
  problemCount: number;
  warnings: string[];
  absent: string[];
  pages: Page[];
};

const percent = (n: number) => n.toFixed(1);
const median = (values: number[]) => {
  const ordered = values.toSorted((a, b) => a - b);
  return (
    (ordered[Math.floor((ordered.length - 1) / 2)] +
      ordered[Math.floor(ordered.length / 2)]) /
    2
  );
};
const csvCell = (s: string | number | boolean) =>
  `"${String(s).replaceAll('"', '""')}"`;

async function main() {
  const manifests: Manifest[] = [];
  for (const { id } of [...censusCases, ...controlCases]) {
    manifests.push(
      JSON.parse(await readFile(path.join(out, id, "manifest.json"), "utf8")),
    );
  }
  const pages = manifests.flatMap((spec) =>
    spec.pages.map((page, i) => ({
      ...page,
      caseId: spec.id,
      grade: spec.grade,
      format: spec.format,
      size: spec.size,
      quota: spec.quota,
      difficulty: spec.difficulty,
      profile: spec.profile,
      short: page.fill < 50,
      end:
        !spec.pages[i + 1] ||
        spec.pages[i + 1].component !== page.component ||
        spec.pages[i + 1].section !== page.section,
    })),
  );
  const main = pages.filter((page) => page.profile === "all");
  const examplesDir = path.join(out, "examples");
  await mkdir(examplesDir, { recursive: true });
  const thumbnail: {
    component: string;
    format: string;
    fill: number;
    png: string;
  }[] = JSON.parse(
    await readFile(path.join(out, "thumbnails", "metrics.json"), "utf8"),
  );
  const example = async (page: Page & { caseId: string }, suffix = "min") => {
    const target = path.join(
      examplesDir,
      `${page.component}-${suffix}-${page.caseId}-p${page.page}`,
    );
    await rasterPdf(page.pdfPath, target, page.pdfPage);
    return `${target}.png`;
  };
  const summary = [];
  for (const { key, label } of QUICK_CREATE_COMPONENT_LIST) {
    const group = main
      .filter((page) => page.component === key)
      .sort((a, b) => a.fill - b.fill);
    assert(group.length, `Missing component: ${key}`);
    const min = group[0],
      max = group.at(-1)!;
    const short = group.filter((page) => page.short);
    const shortEnds = short.filter((page) => page.end);
    const comparison = thumbnail.filter((card) => card.component === key);
    const fullWithShortThumb = group.filter(
      (page) =>
        page.fill >= 70 &&
        comparison.some(
          (card) =>
            card.fill < 50 &&
            (key !== "dialogue" || page.format === card.format),
        ),
    );
    const png = await example(min);
    const contrastPng = fullWithShortThumb.length
      ? await example(fullWithShortThumb.at(-1)!, "thumbnail-contrast")
      : undefined;
    summary.push({
      key,
      label,
      total: group.length,
      min: min.fill,
      median: median(group.map((page) => page.fill)),
      max: max.fill,
      short: short.length,
      shortEnds: shortEnds.length,
      minPage: min,
      png,
      thumbnail: comparison,
      thumbnailContrast: fullWithShortThumb.length,
      contrastPng,
    });
  }
  const caseRows = manifests.map((spec) => {
    const owned = pages.filter((page) => page.caseId === spec.id);
    return {
      ...spec,
      pages: undefined,
      total: owned.length,
      short: owned.filter((page) => page.short).length,
      practice: owned
        .filter((page) => page.component === "practice")
        .map(({ page, itemCount, fill }) => ({ page, itemCount, fill })),
      guide: owned
        .filter((page) => page.component === "learningGuide")
        .map(({ page, fill }) => ({ page, fill })),
    };
  });
  const controls = [];
  for (const page of pages.filter(
    (p) =>
      p.profile !== "all" &&
      p.short &&
      (p.component === "practice" || p.component === "learningGuide"),
  )) {
    controls.push({ ...page, png: await example(page, "control") });
  }
  const byFormat = ["dialogue", "lecture", "book"].map((format) => {
    const group = main.filter(
      (page) => page.component === "dialogue" && page.format === format,
    );
    return {
      format,
      count: group.length,
      min: Math.min(...group.map((p) => p.fill)),
      median: median(group.map((p) => p.fill)),
      max: Math.max(...group.map((p) => p.fill)),
      short: group.filter((p) => p.short).length,
    };
  });
  const text = [
    "| 구성 | 쪽수 | 최소 / 중앙 / 최대 | 50% 미만 | 그중 끝쪽 | 카드 | PDF 예 |",
    "|---|---:|---:|---:|---:|---:|---|",
    ...summary.map(
      (r) =>
        `| ${r.label} | ${r.total} | ${[r.min, r.median, r.max].map(percent).join(" / ")} | ${r.short} | ${r.shortEnds} | ${r.thumbnail.map((p) => percent(p.fill)).join(" / ")} | [${r.minPage.caseId} ${r.minPage.page}쪽](<${r.png}>) |`,
    ),
    "",
    "| 경우 | 학년 | 소단원 | 난이도 | 형태 | 목표/차시 | 실제 문항/권 | 총쪽 | 50% 미만 |",
    "|---|---|---:|---|---|---:|---:|---:|---:|",
    ...caseRows.map(
      (row) =>
        `| ${row.id} | ${row.grade} | ${row.size} | ${row.difficulty === "basic" ? "기본" : "표준"} | ${{ dialogue: "대화형", lecture: "강의형", book: "개념서형" }[row.format]} | ${row.quota} | ${row.problemCount} | ${row.total} | ${row.short} |`,
    ),
  ].join("\n");
  const columns = [
    "caseId",
    "profile",
    "grade",
    "format",
    "size",
    "difficulty",
    "quota",
    "page",
    "component",
    "section",
    "fill",
    "reach",
    "inkRows",
    "itemCount",
    "short",
    "end",
    "pdfPath",
    "pdfPage",
  ] as const;
  const csv = [
    columns.join(","),
    ...pages.map((page) => columns.map((key) => csvCell(page[key])).join(",")),
  ].join("\n");
  await writeFile(path.join(out, "table.md"), text + "\n");
  await writeFile(path.join(out, "pages.csv"), csv + "\n");
  await writeFile(
    path.join(out, "summary.json"),
    JSON.stringify(
      {
        pages: main.length,
        short: main.filter((page) => page.short).length,
        shortEnds: main.filter((page) => page.short && page.end).length,
        embedded: [...new Set(pages.flatMap((page) => page.embedded))].sort(),
        caseRows,
        summary,
        byFormat,
        controls,
      },
      null,
      2,
    ),
  );
  console.log(
    `${main.length}쪽 전 구성 집계, 대조군 ${pages.length - main.length}쪽, PNG ${summary.length}종`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
