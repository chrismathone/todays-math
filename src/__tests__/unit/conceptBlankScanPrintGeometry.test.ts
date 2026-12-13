// @vitest-environment node
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { it, expect, vi } from "vitest";
import { conceptBlankBankSchema } from "@/contracts/conceptBlank.contract";
import {
  getConceptBlankBankForSections,
  getConceptBlankGradeBank,
} from "@/lib/concept-blank/bank/runtime";
import {
  issuePrintBatch,
  readPrintBatch,
  readPrintRoster,
} from "@/lib/concept-blank/scan/printBatch";
import { checkPrintedSubmission } from "../helpers/conceptBlankPrintCapture";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { scanWorld } from "../helpers/conceptBlankScanFixture";
import sharp from "sharp";
import jsQR from "jsqr";
import type { ConceptBlankSelection } from "@/contracts/conceptBlank.contract";
import {
  printSelection,
  printAll,
  printBank,
  printNames,
} from "../helpers/conceptBlankPrintPaper";
import { buildPrintPlan, printPlanDigest } from "@/lib/concept-blank/printPlan";
import { printVariantBank } from "@/lib/concept-blank/printVariants";
import { prepareScanPaper } from "@/lib/concept-blank/scan/paper.server";
import { measureScanPaper } from "@/lib/concept-blank/scan/paperMeasure";
import { withPage } from "@/lib/concept-blank/scan/paperPage.server";
import {
  measurePrintCopies,
  renderPrintBatch,
  checkPrintCoordinates,
} from "@/lib/concept-blank/scan/printRender.server";
import { parseScanQr } from "@/lib/concept-blank/scan/layout";
import { registerScanPhoto } from "@/lib/concept-blank/scan/registration";
import { inspectScanPhoto } from "@/lib/concept-blank/scan/photo.server";
import { readScanFrame } from "@/lib/concept-blank/scan/frame";
import { scanQrTemplates } from "@/lib/concept-blank/scan/qrMatch";

/** 별도 실행. 내려받지 않고 설치된 브라우저와 제품의 내장 글꼴을 사용한다. */
const chrome = it.runIf(
  process.env.CB_PRINT_CHROME_TEST === "1" &&
    (process.platform === "darwin" ||
      process.platform === "win32" ||
      existsSync(process.env.PDF_CHROMIUM_EXECUTABLE ?? "")),
);
const origin = "https://math.example.test";
const modes: [string, ConceptBlankSelection][] = [
  ["기본", printSelection],
  ["다섯 형식", printAll],
  [
    "긴 제목",
    {
      ...printSelection,
      title: "학생별로지면을인쇄할때배부순서와긴제목을다시확인하기".padEnd(
        40,
        "용",
      ),
    },
  ],
  ["날짜 생략", { ...printSelection, date: undefined }],
  ["다르게", printSelection],
];
chrome(
  "실제 초5 은행의 화면 계획과 서버의 조판·저장·재인쇄가 같다",
  async () => {
    const local = await openScanTestDb();
    try {
      vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", "on");
      const { db } = local;
      const w = await scanWorld(local);
      await db.query("UPDATE \"class\" SET name='솔빛반' WHERE id=$1::uuid", [
        w.classA,
      ]);
      await db.query("UPDATE student SET name='강하린' WHERE id=$1::uuid", [
        w.studentA,
      ]);
      await db.query(
        "INSERT INTO student(id,class_id,name,updated_at) VALUES($1::uuid,$2::uuid,'나도윤',now())",
        [randomUUID(), w.classA],
      );
      const roster = await readPrintRoster(w.teacher, w.classA, db);
      const bank = conceptBlankBankSchema.parse(
        getConceptBlankGradeBank("초5"),
      );
      const options = { studentCount: 2, spareCount: 1, variants: true };
      const plan = buildPrintPlan(printSelection, bank, options);
      const input = {
        requestId: randomUUID(),
        classId: w.classA,
        selection: printSelection,
        studentIds: roster.students.map((s) => s.id),
        rosterDigest: roster.rosterDigest,
        all: true,
        previewDigest: await printPlanDigest(plan),
        printName: true,
        variants: true,
        spareCount: 1,
      };
      const result = await issuePrintBatch(w.teacher, input, {
        db,
        bank: (sel) => getConceptBlankBankForSections(sel.sections),
        render: (d) => renderPrintBatch(d, origin),
      });
      vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", undefined);
      const pages = (await readPrintBatch(w.teacher, result.id, "both", db))
        .pages;
      expect(pages.filter((p) => p.part === "student")).toHaveLength(
        plan.studentPages,
      );
      expect(pages.filter((p) => p.part === "key")).toHaveLength(plan.keyPages);
      const names = ["강하린", "나도윤", "여분"];
      let offset = 0;
      for (const [index, person] of names.entries()) {
        const copy = await readPrintBatch(
          w.teacher,
          result.id,
          "student",
          db,
          index + 1,
        );
        expect(copy.pages[0].html).toContain(person);
        expect(copy.pages).toEqual(
          pages.slice(offset, offset + copy.pages.length),
        );
        offset += copy.pages.length;
      }
      expect(
        pages
          .slice(offset)
          .every(
            (p) => p.part === "key" && !p.html.includes("data-cb-issued-qr"),
          ),
      ).toBe(true);
      await checkPrintedSubmission(db, w.teacher, result.id, origin);
    } finally {
      vi.unstubAllEnvs();
      await local.pg.close();
    }
  },
  120_000,
);
type Paper = Awaited<ReturnType<typeof prepareScanPaper>>;

const edges = (b: { x: number; y: number; width: number; height: number }) => [
  b.x,
  b.y,
  b.x + b.width,
  b.y + b.height,
];

async function anchorPages(transform = "none") {
  const base = {
    id: randomUUID(),
    origin,
    selection: printSelection,
    bank: printBank,
  };
  const original = await prepareScanPaper(base);
  const assigned = await prepareScanPaper({
    ...base,
    assignmentId: randomUUID(),
    identity: {
      ordinal: 1,
      spare: false,
      spareCount: 1,
      name: "강하린",
      className: "솔빛반",
    },
  });
  const css =
    transform === "none"
      ? ""
      : "\n[data-cb-issued-qr]{transform:" + transform + " !important;}";
  const paper = {
    ...assigned.artifact,
    css: assigned.artifact.css + css,
    pages: [...original.artifact.pages, ...assigned.artifact.pages],
  };
  return withPage(paper, async (page) => {
    const inventory = [original, assigned].flatMap(({ snapshot, artifact }) =>
      artifact.pages.map((p) =>
        p.part === "student" ? snapshot.pages[p.number - 1] : null,
      ),
    );
    const { layout } = await page.evaluate(measureScanPaper, inventory);
    const split = original.artifact.pages.length;
    const pages = layout.pages.slice(split);
    checkPrintCoordinates(
      { version: 1, pages: layout.pages.slice(0, split) },
      { version: 1, pages },
    );
    const names = await page.evaluate(() => {
      return [...document.querySelectorAll("[data-print-page]")].flatMap(
        (root) => {
          const field = root.querySelector("[data-cb-name]");
          if (!field || !root.querySelector('[data-cb-issued-part="student"]'))
            return [];
          const b = field.getBoundingClientRect(),
            p = root.getBoundingClientRect();
          return [
            [
              ((b.left - p.left) * 210) / p.width,
              ((b.top - p.top) * 297) / p.height,
              ((b.right - p.left) * 210) / p.width,
              ((b.bottom - p.top) * 297) / p.height,
            ],
          ];
        },
      );
    });
    return pages
      .filter((p) => p.part === "student")
      .map((p, i) => ({
        qr: edges(p.qr!),
        marks: p.markers!.flatMap((m) => [m.x, m.y]),
        name: names[i],
        group: edges(p.classBox!),
        answer: edges(p.slots[0].box),
      }));
  });
}

// 승인 기준판(2026-12-13) · 강하린, 솔빛반, 배정 01, 기본 B 학생지.
// 단위 mm. 사각형은 왼쪽·위·오른쪽·아래, 표식은 좌상→우상→우하→좌하 중심(x,y).
// 글꼴과 Chrome의 소수 픽셀 반올림 오차를 고려해 각 좌표를 ±0.05 mm로 고정한다.
const corners = [
  6.4969, 6.4968, 203.5031, 6.4968, 203.5031, 290.5032, 6.4969, 290.5032,
];
const approved = [
  {
    qr: [176.7736, 9.525, 196.7706, 29.5218],
    marks: corners,
    name: [141.3601, 22.0763, 158.2938, 24.9867],
    group: [164.0734, 22.0763, 173.5985, 24.9867],
    answer: [13.2294, 43.706, 196.7706, 78.1309],
  },
  {
    qr: [176.7736, 6.35, 196.7706, 26.3468],
    marks: corners,
    name: [158.0085, 6.35, 164.8712, 10.3188],
    group: [149.0291, 6.35, 155.8918, 10.3188],
    answer: [13.2294, 36.5333, 196.7706, 69.7056],
  },
];
function compareApproved(pages: Awaited<ReturnType<typeof anchorPages>>) {
  expect(pages).toHaveLength(2);
  for (const [i, page] of pages.entries()) {
    for (const key of ["qr", "marks", "name", "group", "answer"] as const) {
      const expected = approved[i][key];
      expect(page[key]).toHaveLength(expected.length);
      expected.forEach((value, j) => {
        expect(
          Math.abs(page[key][j] - value),
          `${i + 1}쪽 ${key} 좌표 ${j + 1}`,
        ).toBeLessThanOrEqual(0.05);
      });
    }
  }
}

chrome(
  "첫 쪽과 이어지는 쪽의 승인 절대 좌표를 지킨다",
  async () => {
    compareApproved(await anchorPages());
  },
  60000,
);
chrome.each(["translateX(2mm)", "scale(0.9)"])(
  "승인 절대 좌표는 원본과 배정지 QR 공통 변이 %s를 거절한다",
  async (transform) => {
    const moved = await anchorPages(transform);
    // 상대 비교는 통과했다. 별도로 정한 절대 좌표에서 두 변이 모두 잡혀야 한다.
    expect(() => compareApproved(moved)).toThrow(/1쪽 qr 좌표 1/);
  },
  60000,
);

async function examples(
  selection: ConceptBlankSelection,
  variants: boolean,
  studentCount: number,
  spareCount: number,
  printName: boolean,
  group: string,
  approvedOrder = false,
) {
  const plan = buildPrintPlan(selection, printBank, {
    variants,
    studentCount,
    spareCount,
  });
  // 승인판의 «다르게»는 중복 없는 첫 8개 초기값(0~7)이었다. 새 조합의 쪽수는 별도로 검사한다.
  const groups = plan.versions.map((v, i) => ({
    id: randomUUID(),
    bank: printVariantBank(
      printBank,
      selection.sections,
      approvedOrder ? { seed: i } : v.order,
    ),
    variant: variants,
    selection,
    origin,
  }));
  const originals = await Promise.all(groups.map(prepareScanPaper));
  const copies: Paper[] = [],
    references: number[] = [],
    ids: string[] = [];
  for (let i = 0; i < studentCount + spareCount; i++) {
    const spare = i >= studentCount,
      index = !spare && variants ? i : 0;
    const assignmentId = randomUUID();
    const printed = await prepareScanPaper({
      ...groups[index],
      assignmentId,
      identity: {
        ordinal: spare ? i - studentCount + 1 : i + 1,
        spare,
        spareCount,
        name: !spare && printName ? printNames[i] : undefined,
        className: group,
        version: variants ? index + 1 : undefined,
      },
    });
    expect(
      printed.snapshot.bankFingerprint ===
        originals[index].snapshot.bankFingerprint,
    ).toBe(true);
    copies.push(printed);
    references.push(index);
    ids.push(assignmentId);
  }
  const layouts = await measurePrintCopies([...originals, ...copies]);
  return copies.map((paper, i) => {
    const page = layouts[i + originals.length];
    checkPrintCoordinates(layouts[references[i]], page);
    return {
      ...paper,
      layout: page,
      assignmentId: ids[i],
      id: groups[references[i]].id,
    };
  });
}
chrome(
  "H2 학생지 320쪽·채점표 200쪽을 원래 머리와 대조한다",
  async () => {
    let student = 0,
      key = 0,
      questions = 0,
      slots = 0,
      count = 0;
    for (const [mode, selection] of modes)
      for (const printName of [true, false]) {
        const mixed = mode === "다르게";
        const results = await examples(
          selection,
          mixed,
          8,
          2,
          printName,
          mode === "긴 제목" ? "푸른숲반" : "솔빛반",
          mixed,
        );
        if (mixed)
          results.push(
            ...(await examples(
              selection,
              true,
              8,
              2,
              printName,
              "푸른숲반",
              true,
            )),
          );
        for (const { layout } of results) {
          count++;
          for (const p of layout.pages) {
            if (p.part === "key") {
              key++;
              expect(p.qr).toBeUndefined();
              expect(p.markers).toBeUndefined();
              continue;
            }
            student++;
            questions += p.questions!.length;
            slots += p.slots.length;
            expect(p.qr?.width).toBeCloseTo(20, 2);
            expect(p.markers?.length).toBe(4);
            expect(p.classBox).toBeDefined();
          }
        }
      }
    expect({ count, student, key, questions, slots }).toEqual({
      count: 120,
      student: 320,
      key: 200,
      questions: 1460,
      slots: 1840,
    });
  },
  240000,
);
chrome(
  "분산한 초기값의 학생지 20쪽과 부별 채점표 12쪽도 화면의 쪽수·원본 좌표와 일치한다",
  async () => {
    const plan = buildPrintPlan(printSelection, printBank, {
      variants: true,
      studentCount: 8,
      spareCount: 2,
    });
    const copies = await examples(printSelection, true, 8, 2, true, "솔빛반");
    let total = 0,
      keys = 0;
    for (const [i, copy] of copies.entries()) {
      const expected = plan.versions[i] ?? plan.versions[0];
      const body = copy.layout.pages.filter((p) => p.part === "student").length;
      const key = copy.layout.pages.length - body;
      expect([body, key]).toEqual([expected.studentPages, expected.keyPages]);
      total += body;
      keys += key;
    }
    expect([total, keys]).toEqual([20, 12]);
    expect(plan.studentPages).toBe(total);
    // 위 대조용 사본은 여분에도 첫 묶음의 채점표를 포함한다. 인쇄 때는 문제당 한 번만 보낸다.
    expect(plan.keyPages).toBe(keys - 2 * plan.versions[0].keyPages);
  },
  60000,
);
chrome(
  "긴 학생명·반명과 세 자리 배부 번호도 원래 좌표를 지키며 머리를 넘치면 거절한다",
  async () => {
    const base = {
      id: randomUUID(),
      origin,
      selection: printSelection,
      bank: printBank,
    };
    const original = await prepareScanPaper(base);
    const copy = (name: string, className: string) =>
      prepareScanPaper({
        ...base,
        assignmentId: randomUUID(),
        identity: {
          ordinal: 500,
          version: 500,
          spare: false,
          spareCount: 1,
          name,
          className,
        },
      });
    const normal = await copy("남궁가온빛", "솔빛초등수학오후반");
    const both = await measurePrintCopies([original, normal]);
    checkPrintCoordinates(both[0], both[1]);
    expect(normal.artifact.pages[0].html.includes("배정 500")).toBe(true);
    for (const sample of [
      await copy("가".repeat(50), "솔빛반"),
      await copy("강하린", "반".repeat(100)),
    ]) {
      await expect(measurePrintCopies([sample])).rejects.toThrow(
        /인쇄 머리|지면이 넘칩니다/,
      );
    }
  },
  60000,
);
const pixels = async (bytes: Uint8Array) => {
  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
    width: info.width,
    height: info.height,
  };
};
const decode = (p: Awaited<ReturnType<typeof pixels>>) =>
  jsQR(p.data, p.width, p.height, { inversionAttempts: "dontInvert" });
chrome(
  "학생 네 명·여분 두 부의 배정 QR 모의 사진 48장을 직접 해독하고 사진과 맞춘다",
  async () => {
    const unique = new Set<string>();
    let matched = 0,
      maxError = 0;
    for (const variants of [false, true])
      for (const printName of [true, false]) {
        const examplesForMode = await examples(
          printSelection,
          variants,
          4,
          2,
          printName,
          "솔빛반",
        );
        const pages = examplesForMode.flatMap((e) =>
          e.artifact.pages.filter((p) => p.part === "student"),
        );
        await withPage(
          { ...examplesForMode[0].artifact, pages },
          async (page) => {
            await page.setViewport({
              width: 872,
              height: 1200,
              deviceScaleFactor: 2,
            });
            await page.addStyleTag({
              content:
                "body{background:#d6d9df;margin:0;display:flex;flex-direction:column;padding:38px;gap:80px}",
            });
            const shots = await page.evaluate(() =>
              [...document.querySelectorAll("[data-print-page]")].map((el) =>
                Math.round(el.getBoundingClientRect().top - 38),
              ),
            );
            for (const [i, top] of shots.entries()) {
              const { assignmentId, id, layout } =
                examplesForMode[Math.floor(i / 2)];
              const bytes = await page.screenshot({
                clip: { x: 0, y: top, width: 872, height: 1200 },
                captureBeyondViewport: true,
              });
              const image = await pixels(bytes);
              expect([image.width, image.height]).toEqual([1744, 2400]);
              const found = decode(image);
              if (!found)
                throw new Error(`모의 사진 ${i + 1}의 QR을 읽지 못했습니다.`);
              const qr = parseScanQr(found.data, origin);
              expect(
                "assignmentId" in qr &&
                  qr.assignmentId === assignmentId &&
                  qr.page === (i % 2) + 1,
              ).toBe(true);
              const raw = pages[i].html.match(
                /src="data:image\/png;base64,([^"]+)"/,
              )?.[1];
              expect(
                !!raw &&
                  decode(await pixels(Buffer.from(raw, "base64")))?.data ===
                    found.data,
              ).toBe(true);
              unique.add(found.data);
              const l = found.location;
              const registered = registerScanPhoto(image, layout.pages[i % 2], {
                version: found.version,
                corners: [
                  l.topLeftCorner,
                  l.topRightCorner,
                  l.bottomRightCorner,
                  l.bottomLeftCorner,
                ],
              });
              if (registered.status !== "matched")
                throw new Error(registered.reason);
              maxError = Math.max(maxError, registered.qrErrorMm);
              matched++;
              if (i === 0) {
                const input =
                  "data:image/png;base64," +
                  Buffer.from(bytes).toString("base64");
                const options = {
                  printedSheetId: id,
                  assignmentId,
                  origin,
                  pageCount: 2,
                  layout,
                };
                const checked = await inspectScanPhoto(input, options);
                expect(checked.qr.page).toBe(1);
                const wrong = examplesForMode[1].assignmentId;
                await expect(
                  inspectScanPhoto(input, { ...options, assignmentId: wrong }),
                ).rejects.toThrow();
                const small = await pixels(
                  await sharp(bytes).resize(872, 1200).png().toBuffer(),
                );
                const result = readScanFrame(
                  { small, scale: 2, crop: () => ({ image, x: 0, y: 0 }) },
                  {
                    sheetId: id,
                    assignmentId,
                    origin,
                    pages: layout.pages,
                    templates: scanQrTemplates(origin, id, 2, assignmentId),
                  },
                );
                expect(result.page).toBe(1);
              }
            }
          },
        );
      }
    expect(matched).toBe(48);
    expect(unique.size).toBe(48);
    expect(maxError).toBeLessThan(1);
  },
  240000,
);
