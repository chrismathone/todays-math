// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { Browser, Page } from "puppeteer-core";

vi.mock("server-only", () => ({}));

import { launchExportBrowser } from "@/lib/export/pdfServer";
import { loadTextbookLocalBundle } from "@/lib/textbook/render/bundle.server";
import {
  renderBlockHtml,
  textbookHtmlDocument,
} from "@/lib/textbook/render/html";
import type { RenderBlock } from "@/lib/textbook/render/model";
import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import { textbookFixture } from "../helpers/textbookFixture";

const base = {
  id: "writing",
  sourceBlockId: "writing",
  unitKey: "u",
  sectionKey: "s",
};
const recall = {
  ...base,
  kind: "recall",
  phase: "sentences",
  repetitionChecks: false,
} as const;
const sentence = "일의 자리부터 더하고 십의 자리를 계산하세요. "
  .repeat(6)
  .trim();
const problem = {
  ...base,
  kind: "problem",
  itemId: "problem",
  displayNumber: "1",
  content: "어떻게 계산하는지 설명하세요.",
  figures: [],
  questionType: "서술형",
  qr: null,
  sourcePageLabel: null,
  layout: { ...textbookFixture(1, 1).items[0].layout, preferredWorkLines: 2 },
} as const satisfies RenderBlock;
const resources = {
  assetUrl: () => {
    throw new Error("Unexpected asset");
  },
  qrDataUrl: () => {
    throw new Error("Unexpected QR");
  },
};

const activities: TextbookActivity[] = [
  "preparation",
  "conceptMap",
  "explainActivity",
  "termRecall",
  "clozeRecall",
  "sentenceRecall",
];
const source = { unit: "unit", page: 2, kind: "concept3", path: "synthetic" };
const row = {
  rowKey: "r1",
  label: "덧셈",
  pieces: [],
  hidden: true,
  teacherAnswer: sentence,
  lines: 3,
};
const memory = {
  ...recall,
  pieces: [],
  displayRows: [row],
} satisfies RenderBlock;
const cases: {
  name: string;
  block: RenderBlock;
  expectedLines: number;
  minInk?: number;
  maxGap?: number;
  tall?: true;
  widthMm?: number;
}[] = [
  {
    name: "서술형 풀이선과 여러 문단",
    block: {
      ...problem,
      teacherAnswer:
        "먼저 일의 자리를 더합니다.\n\n십의 자리를 계산합니다.\n\n백의 자리를 계산합니다.",
    },
    expectedLines: 2,
    minInk: 3,
  },
  {
    name: "서술형 번호 목록",
    block: {
      ...problem,
      teacherAnswer: "1. 일의 자리를 더합니다.\n2. 십의 자리를 계산합니다.",
    },
    expectedLines: 2,
  },
  ...activities.map((activity) => ({
    name: `개념 질문 ${activity}`,
    block: {
      ...recall,
      semantic: { activity },
      pieces: [],
      questionRows: [
        {
          entryId: "1",
          prompt: "258 + 134를 세로로 계산할 때 어느 자리부터 더하나요?",
          answer: sentence,
        },
      ],
      teacherAnswers: true as const,
    },
    expectedLines: 8,
  })),
  {
    name: "초3 258과 134 원문",
    block: {
      ...recall,
      semantic: { activity: "conceptMap" },
      pieces: [],
      questionRows: [
        {
          entryId: "e3-preparation",
          prompt:
            "258+134를 세로로 계산할 때 십의 자리에서 더해야 하는 수를 모두 쓰세요. 받아올린 수를 빠뜨리면 답이 바른 값보다 얼마만큼 작아지는지 쓰고, 그 까닭을 설명하세요.",
          answer:
            "일의 자리 $8+4=12$에서 $1$을 받아올리므로 십의 자리에서는 $5$, $3$, 받아올린 $1$을 모두 더해 $9$가 된다. 합은 $392$이다. 받아올린 $1$을 빠뜨리면 십의 자리가 $8$이 되어 $382$로 $10$만큼 작은 틀린 답이 나온다.",
        },
      ],
      teacherAnswers: true,
    },
    expectedLines: 8,
    widthMm: 189,
  },
  {
    name: "문장 빈칸",
    block: {
      ...recall,
      pieces: [{ kind: "blank", scope: "sentence", teacherAnswer: sentence }],
    },
    expectedLines: 3,
  },
  {
    name: "은행 개념표 문장 칸",
    block: {
      ...memory,
      semantic: {
        activity: "sentenceRecall",
        node: { kind: "rows", rows: [] },
      },
      rowHeightsMm: { r1: 34 },
    },
    expectedLines: 4,
  },
  {
    name: "원본 개념표 한 줄 문장 칸",
    block: {
      ...memory,
      semantic: {
        activity: "sentenceRecall",
        node: { kind: "rows", rows: [] },
        source,
      },
    },
    expectedLines: 1,
  },
  {
    name: "원본 개념표 실측 여러 줄",
    block: {
      ...memory,
      semantic: {
        activity: "sentenceRecall",
        node: { kind: "rows", rows: [] },
        source,
      },
      rowHeightsMm: { r1: 34 },
    },
    expectedLines: 4,
  },
  {
    name: "핵심어 빈칸",
    block: {
      ...recall,
      phase: "keywords",
      pieces: [{ kind: "blank", scope: "keyword", teacherAnswer: "받아올림" }],
    },
    expectedLines: 1,
    minInk: 1,
  },
  {
    name: "용어 쓰기",
    block: {
      ...recall,
      phase: "keywords",
      semantic: {
        activity: "termRecall",
        node: {
          kind: "rows",
          rows: [
            {
              rowKey: "r1",
              label: "받아올림",
              rawText: "십의 자리로 1을 올립니다.",
            },
          ],
        },
      },
      pieces: [],
      teacherAnswers: true,
    },
    expectedLines: 1,
    minInk: 1,
  },
  {
    name: "분수가 든 핵심어 빈칸",
    block: {
      ...recall,
      phase: "keywords",
      pieces: [
        {
          kind: "blank",
          scope: "keyword",
          teacherAnswer: String.raw`$\dfrac{1}{2}$`,
        },
      ],
    },
    expectedLines: 1,
    minInk: 1,
    maxGap: 20,
  },
  {
    name: "원본 서술형 풀이선",
    block: {
      ...problem,
      teacherAnswer: sentence,
      semantic: {
        activity: "reasoning",
        source: { ...source, kind: "reasoning" },
      },
    },
    expectedLines: 2,
  },
  {
    name: "오류 점검 이유 칸",
    block: {
      ...recall,
      semantic: { activity: "errorCheck" },
      pieces: [
        { kind: "text", markdown: "백의 자리부터 더합니다." },
        { kind: "blank", scope: "sentence", teacherAnswer: sentence },
      ],
    },
    expectedLines: 2,
  },
  {
    name: "강의 확인 풀이선",
    block: {
      ...problem,
      teacherAnswer: sentence,
      lectureCheck: {
        lectureId: "lecture",
        ordinal: 2,
        title: "덧셈",
        seconds: 30,
        displayNumber: "1",
        choices: [],
        materials: [],
        choicePresentation: "inline",
        solutionLayout: "full-width",
      },
    },
    expectedLines: 2,
  },
  {
    name: "텍스트 크기 분수와 문장이 든 서술형",
    block: {
      ...problem,
      teacherAnswer:
        String.raw`먼저 $\frac{1}{2}$를 구합니다.` +
        "\n\n다음 자리도 계산합니다.",
    },
    expectedLines: 2,
  },
  {
    name: "표시 크기 분수와 문장이 여러 줄인 서술형",
    block: {
      ...problem,
      teacherAnswer:
        String.raw`먼저 $\dfrac{1}{2}$를 구합니다.` +
        "\n" +
        String.raw`이어서 $\displaystyle\frac{3}{4}$를 구합니다.`,
      layout: { ...problem.layout, preferredWorkLines: 3 },
    },
    expectedLines: 3,
    tall: true,
  },
  {
    name: "둘째 줄에 분수가 든 서술형",
    block: {
      ...problem,
      teacherAnswer:
        "먼저 자릿수를 맞춥니다.\n\n" +
        String.raw`그다음 $\frac{1}{2}$을 구합니다.`,
    },
    expectedLines: 2,
  },
  {
    name: "다층 분수와 문장이 든 서술형",
    block: {
      ...problem,
      teacherAnswer:
        String.raw`먼저 $\dfrac{\dfrac{1}{2}}{\dfrac{3}{4}}$를 구합니다.` +
        "\n\n다음 자리도 계산합니다.",
    },
    expectedLines: 2,
    tall: true,
  },
];

async function answerInk(page: Page, name: string) {
  const geometry = await page.$eval(".tb-teacher-answer", (answer) => {
    const container = answer.closest(
      ".tb-blank,.tb-work-area,.tb-lecture-work",
    )!;
    const rect = container.getBoundingClientRect();
    const answerRect = answer.getBoundingClientRect();
    const rules = Array.from(
      container.querySelectorAll(
        ".tb-work-line,.tb-write-line,.tb-lecture-work-line",
      ),
    );
    if (container.matches(".tb-blank-keyword")) rules.push(container);
    return {
      left: rect.left,
      right: rect.right,
      top: Math.min(rect.top, answerRect.top - 16),
      answer: {
        left: answerRect.left,
        right: answerRect.right,
        top: answerRect.top,
        bottom: answerRect.bottom,
      },
      rules: rules.map((line) => {
        const bottom = line.getBoundingClientRect().bottom;
        return [
          bottom - parseFloat(getComputedStyle(line).borderBottomWidth),
          bottom,
        ];
      }),
    };
  });
  const raster = await page.screenshot();
  const evidenceDir = process.env.TEXTBOOK_ANSWER_LINE_QA;
  if (evidenceDir) {
    await mkdir(evidenceDir, { recursive: true });
    await writeFile(join(evidenceDir, `${name}.png`), raster);
  }
  const { data, info } = await sharp(raster)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const scale = info.width / page.viewport()!.width;
  const coveredRules = geometry.rules.filter(([y, bottom]) => {
    const answer = geometry.answer;
    if (y <= answer.top || bottom >= answer.bottom) return false;
    const row = Math.floor(((y + bottom) * scale) / 2);
    const isRule = (x: number) => {
      const at = (row * info.width + x) * info.channels;
      return data[at] === 191 && data[at + 1] === 205 && data[at + 2] === 189;
    };
    if (!isRule(Math.round((geometry.right - 2) * scale))) return false;
    for (
      let x = Math.ceil(answer.left * scale) + 1;
      x < Math.floor(answer.right * scale) - 1;
      x++
    ) {
      if (isRule(x)) return false;
    }
    return true;
  });
  const ink: { top: number; bottom: number }[] = [];
  for (
    let y = Math.max(0, Math.floor(geometry.top * scale));
    y < info.height;
    y++
  ) {
    for (
      let x = Math.floor(geometry.left * scale);
      x < Math.ceil(geometry.right * scale);
      x++
    ) {
      const at = (y * info.width + x) * info.channels;
      if (data[at] - data[at + 1] < 34 || data[at + 1] - data[at + 2] < 20)
        continue;
      if (ink.at(-1)?.bottom === y / scale)
        ink.at(-1)!.bottom = (y + 1) / scale;
      else ink.push({ top: y / scale, bottom: (y + 1) / scale });
      break;
    }
  }
  if (evidenceDir)
    await writeFile(
      join(evidenceDir, `${name}.json`),
      JSON.stringify({ rules: geometry.rules, ink, coveredRules }),
    );
  return { rules: geometry.rules, ink, coveredRules };
}

describe("교사용 답 글과 쓰기 줄", () => {
  let browser: Browser;
  let page: Page;
  let bundle: Awaited<ReturnType<typeof loadTextbookLocalBundle>>;

  beforeAll(async () => {
    bundle = await loadTextbookLocalBundle();
    browser = await launchExportBrowser();
    page = await browser.newPage();
    await page.setViewport({ width: 800, height: 470, deviceScaleFactor: 3 });
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const asset = bundle.resources.get(request.url());
      void (asset
        ? request.respond({
            contentType: asset.mimeType,
            body: Buffer.from(asset.bytes),
          })
        : request.abort());
    });
    await page.emulateMediaType("print");
  });
  afterAll(async () => {
    await browser?.close();
  });

  it.each(["dialogueCheck", "explainActivity", "preparation"] as const)(
    "%s의 쓰기 전용 원고에는 덮어 쓸 답 글이 없다",
    (activity) => {
      const html = renderBlockHtml(
        {
          ...base,
          kind: "text",
          markdown: "계산을 설명하세요.",
          semantic: {
            activity,
            node: {
              kind: "writing",
              prompts: ["어느 자리부터 계산하나요?"],
              lines: 4,
            },
          },
        },
        resources,
      );
      expect(html.match(/class="tb-semantic-line"/g)).toHaveLength(4);
      expect(html).not.toContain("tb-teacher-answer");
    },
  );

  it.each(cases)(
    "$name",
    async ({
      name,
      block,
      expectedLines,
      minInk = 2,
      maxGap = 9,
      tall,
      widthMm = 100,
    }) => {
      await page.setContent(
        textbookHtmlDocument(
          "교사용",
          `<main class="tb-paper" style="padding:5mm;width:${widthMm}mm">${renderBlockHtml(block, resources)}</main>`,
          bundle.fontCss,
          bundle.katexCss,
        ),
      );
      await page.evaluate(() => document.fonts.ready);
      const { rules, ink, coveredRules } = await answerInk(page, name);
      expect(rules).toHaveLength(expectedLines);
      expect(ink.length).toBeGreaterThanOrEqual(minInk);
      const crosses = rules.filter(([top, bottom]) =>
        ink.some((line) => line.top < bottom && line.bottom > top),
      );
      if (tall) {
        expect(coveredRules.length).toBeGreaterThan(0);
        expect(crosses.length).toBeGreaterThan(0);
        expect(
          crosses.filter((rule) => !coveredRules.includes(rule)),
          JSON.stringify({ rules, ink }),
        ).toEqual([]);
        return;
      }
      expect(crosses, JSON.stringify({ rules, ink })).toEqual([]);
      let previous = -Infinity;
      for (const [rule, bottom] of rules.slice(0, minInk)) {
        const line = ink
          .filter((band) => band.bottom <= rule && band.top >= previous)
          .at(-1);
        const gap = line ? rule - line.bottom : Infinity;
        expect(gap, JSON.stringify({ rules, ink })).toBeGreaterThanOrEqual(0);
        expect(gap, JSON.stringify({ rules, ink })).toBeLessThan(maxGap);
        previous = bottom;
      }
    },
  );
});
