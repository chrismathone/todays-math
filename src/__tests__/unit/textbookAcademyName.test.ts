// @vitest-environment jsdom
/**
 * 교재 지면의 학원 이름(2026-12-21 · Wire B · Hi-fi H3) — 읽는 함수 하나 · 열한 자리 · 기본값은 지금 지면 그대로.
 * 계획: docs/planning/tracks/reports/textbook-academy-name-impl-20261221.md
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  academyLatinIssue,
  academyNameIssue,
  branchTextbookCoverUpdateSchema,
  normalizeAcademyLatin,
  normalizeAcademyName,
} from "@/contracts/textbookAcademy.contract";
import { textbookConfigSchema } from "@/contracts/textbookExchange.contract";
import {
  ACADEMY_LATIN_ADVANCE_EM,
  academyConfigEntry,
  academyLatinLine,
  academyMarkStyle,
  branchTextbookAcademy,
  DEFAULT_TEXTBOOK_ACADEMY,
  textbookAcademyOf,
} from "@/lib/textbook/academy";
import {
  bindingBackCoverHtml,
  bindingFrontCoverHtml,
  bindingSpineHtml,
  type BindingCoverFields,
} from "@/lib/textbook/binding/spread";
import { defaultBindingSettings } from "@/contracts/textbookBinding.contract";
import { TEXTBOOK_THEME_PRESETS } from "@/contracts/textbookQuickCreateLayout.contract";
import type { TextbookPage } from "@/lib/textbook/layout/paginate";
import { BANK_ACTIVITY_CSS } from "@/lib/textbook/render/blocks/bankActivities";
import { renderPageHtml, TEXTBOOK_CSS } from "@/lib/textbook/render/html";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import {
  paginateSolutions,
  renderSolutionsCoverHtml,
} from "@/lib/textbook/render/solutions";
import { SOURCE_ACTIVITY_CSS } from "@/lib/textbook/render/sourceActivityCss";
import { textbookFixture } from "../helpers/textbookFixture";

const ROOT = process.cwd();
const LONG = {
  name: "인재원 수학학원 대구 북구 침산캠퍼스",
  latin: "MOMENTUM ACADEMY",
};

describe("학원 이름을 고르는 함수", () => {
  it("판본에 키가 없으면 지금 이름(«인재원 수학» · «INJAEWON»)이다", () => {
    expect(DEFAULT_TEXTBOOK_ACADEMY).toEqual({
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    expect(textbookAcademyOf(textbookFixture().config)).toEqual(
      DEFAULT_TEXTBOOK_ACADEMY,
    );
    expect(textbookAcademyOf(undefined)).toEqual(DEFAULT_TEXTBOOK_ACADEMY);
    expect(textbookAcademyOf({ academy: LONG })).toEqual(LONG);
    expect(
      textbookAcademyOf({ academy: { name: "모멘텀", latin: null } }),
    ).toEqual({ name: "모멘텀", latin: null });
  });

  it("지점 — 없으면 기본 · 적은 값이 있으면 그것 · 없으면 지점 이름과 영문 없음", () => {
    expect(branchTextbookAcademy(null)).toEqual(DEFAULT_TEXTBOOK_ACADEMY);
    expect(
      branchTextbookAcademy({
        name: "인재원 침산",
        textbookAcademyName: "인재원 수학",
        textbookAcademyLatin: "INJAEWON",
      }),
    ).toEqual(DEFAULT_TEXTBOOK_ACADEMY);
    expect(
      branchTextbookAcademy({
        name: "데모 지점",
        textbookAcademyName: null,
        textbookAcademyLatin: null,
      }),
    ).toEqual({ name: "데모 지점", latin: null });
    expect(
      branchTextbookAcademy({
        name: "데모 지점",
        textbookAcademyName: "모멘텀 수학",
        textbookAcademyLatin: null,
      }),
    ).toEqual({ name: "모멘텀 수학", latin: null });
    // 지점 이름은 100자까지 — 지면에는 앞 20자
    const long = branchTextbookAcademy({
      name: "  가나다라마바사아자차카타파하 거너더러 머버서어  ",
      textbookAcademyName: null,
      textbookAcademyLatin: null,
    });
    expect(long.name).toBe("가나다라마바사아자차카타파하 거너더러");
    expect(Array.from(long.name).length).toBeLessThanOrEqual(20);
  });

  it("판본에 적을 꼴 — 기본 이름이면 키를 적지 않는다(옛 배포판도 읽는다)", () => {
    expect(academyConfigEntry(DEFAULT_TEXTBOOK_ACADEMY)).toEqual({});
    expect(academyConfigEntry({ ...DEFAULT_TEXTBOOK_ACADEMY })).toEqual({});
    expect(academyConfigEntry(LONG)).toEqual({ academy: LONG });
    expect(academyConfigEntry({ name: "인재원 수학", latin: null })).toEqual({
      academy: { name: "인재원 수학", latin: null },
    });
  });

  it("영문 줄 — 영문이 없으면 줄이 없다", () => {
    expect(academyLatinLine(DEFAULT_TEXTBOOK_ACADEMY)).toBe(
      "INJAEWON MATHEMATICS",
    );
    expect(academyLatinLine({ name: "가", latin: null })).toBeNull();
  });
});

describe("두 칸의 규칙(화면 · 서버 같은 계약)", () => {
  it("정규화 — NFC · 공백 하나 · 영문은 반각 대문자 · 빈 영문은 없음", () => {
    expect(normalizeAcademyName("  인재원   수학 ")).toBe("인재원 수학");
    expect(normalizeAcademyName("인재원 수학".normalize("NFD"))).toBe(
      "인재원 수학",
    );
    expect(normalizeAcademyLatin(" injaewon  chimsan ")).toBe(
      "INJAEWON CHIMSAN",
    );
    expect(normalizeAcademyLatin("ＩＮＪＡＥＷＯＮ")).toBe("INJAEWON");
    expect(normalizeAcademyLatin("   ")).toBeNull();
  });

  it("상한은 코드 포인트로 센다 — 넘으면 «N자를 줄여 주세요»", () => {
    expect(academyNameIssue("가".repeat(20))).toBeNull();
    expect(academyNameIssue("가".repeat(23))).toBe(
      "20자를 넘었습니다. 3자를 줄여 주세요.",
    );
    expect(academyNameIssue("")).toBe("학원 이름을 적어 주세요.");
    expect(academyNameIssue("가\u0007나")).not.toBeNull();
    expect(academyLatinIssue("W".repeat(16))).toBeNull();
    expect(academyLatinIssue("W".repeat(17))).toBe(
      "16자를 넘었습니다. 1자를 줄여 주세요.",
    );
    expect(academyLatinIssue("인재원")).toBe(
      "영문 표지는 영문 · 숫자 · 띄어쓰기만 적습니다.",
    );
    expect(academyLatinIssue("A-B")).not.toBeNull();
    expect(academyLatinIssue(null)).toBeNull();
  });

  it("저장 본문 — 정규화한 뒤 흠을 본다", () => {
    const ok = branchTextbookCoverUpdateSchema.parse({
      name: " 모멘텀 수학 ",
      latin: "momentum",
      expected: { name: "데모 지점", latin: null },
    });
    expect(ok).toMatchObject({ name: "모멘텀 수학", latin: "MOMENTUM" });
    expect(
      branchTextbookCoverUpdateSchema.parse({
        name: "가",
        latin: "  ",
        expected: { name: "가", latin: null },
      }).latin,
    ).toBeNull();
    const bad = branchTextbookCoverUpdateSchema.safeParse({
      name: "가".repeat(21),
      latin: "가",
      expected: { name: "가", latin: null },
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues.map((i) => i.path.join("."))).toEqual([
      "name",
      "latin",
    ]);
  });

  it("판본 설정 — 정규화된 꼴만 받는다", () => {
    const config = textbookFixture().config;
    expect(
      textbookConfigSchema.parse({ ...config, academy: LONG }).academy,
    ).toEqual(LONG);
    expect(
      textbookConfigSchema.safeParse({
        ...config,
        academy: { name: "가".repeat(21), latin: null },
      }).success,
    ).toBe(false);
    expect(
      textbookConfigSchema.safeParse({
        ...config,
        academy: { name: "가", latin: "injaewon" },
      }).success,
    ).toBe(false);
    expect(
      textbookConfigSchema.safeParse({
        ...config,
        academy: { name: " 가", latin: null },
      }).success,
    ).toBe(false);
  });
});

/** 교재 글꼴(Noto Sans KR 700)의 advance — cmap 형식 4 · hmtx 를 직접 읽는다. */
function ttfAdvances(file: string, chars: string): Record<string, number> {
  const font = readFileSync(file);
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const tables: Record<string, number> = {};
  for (let i = 0; i < view.getUint16(4); i++) {
    const record = 12 + i * 16;
    tables[String.fromCharCode(...font.subarray(record, record + 4))] =
      view.getUint32(record + 8);
  }
  const unitsPerEm = view.getUint16(tables.head! + 18);
  const metrics = view.getUint16(tables.hhea! + 34);
  const cmap = tables.cmap!;
  let format4 = -1;
  for (let i = 0; i < view.getUint16(cmap + 2); i++) {
    const record = cmap + 4 + i * 8;
    const offset = cmap + view.getUint32(record + 4);
    if (view.getUint16(record) === 3 && view.getUint16(offset) === 4)
      format4 = offset;
  }
  const segments = view.getUint16(format4 + 6) / 2;
  const ends = format4 + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const offsets = deltas + segments * 2;
  const glyph = (code: number) => {
    for (let i = 0; i < segments; i++) {
      if (code > view.getUint16(ends + i * 2)) continue;
      const start = view.getUint16(starts + i * 2);
      if (code < start) return 0;
      const delta = view.getUint16(deltas + i * 2);
      const rangeOffset = view.getUint16(offsets + i * 2);
      if (!rangeOffset) return (code + delta) & 0xffff;
      const id = view.getUint16(
        offsets + i * 2 + rangeOffset + (code - start) * 2,
      );
      return id ? (id + delta) & 0xffff : 0;
    }
    return 0;
  };
  return Object.fromEntries(
    Array.from(chars, (char) => {
      const id = Math.min(glyph(char.codePointAt(0)!), metrics - 1);
      expect(id, char).toBeGreaterThan(0);
      return [char, view.getUint16(tables.hmtx! + id * 4) / unitsPerEm];
    }),
  );
}

describe("워터마크 — 칸 폭에 맞춰 글자를 줄인다", () => {
  it("advance 표가 교재 굵은 글꼴의 값과 같다", () => {
    const chars = Object.keys(ACADEMY_LATIN_ADVANCE_EM).join("");
    expect(new Set(chars)).toEqual(
      new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 "),
    );
    expect(ACADEMY_LATIN_ADVANCE_EM).toEqual(
      ttfAdvances(
        path.join(ROOT, "public/textbook/editorial/fonts/NotoSansKR-700.ttf"),
        chars,
      ),
    );
  });

  it("기본 이름이면 변수를 달지 않는다(지금 지면과 같다)", () => {
    expect(academyMarkStyle(DEFAULT_TEXTBOOK_ACADEMY)).toBe("");
  });

  it("다른 이름은 글 · 크기 · 칸 변수 셋 — 크기는 (칸 폭 − 자간) ÷ advance 합", () => {
    const style = academyMarkStyle({ name: "가", latin: "WWWWWWWWWWWWWWWW" });
    expect(style).toContain('--tb-academy-mark:"WWWWWWWWWWWWWWWW"');
    expect(style).toContain("--tb-academy-container:inline-size");
    expect(style).toContain(
      "--tb-academy-mark-size:min(38pt, calc((100cqi - 80px) / 14.64))",
    );
    expect(academyMarkStyle({ name: "가", latin: null })).toBe(
      "--tb-academy-mark:none",
    );
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory())
      return name === "__tests__" ? [] : sourceFiles(full);
    return /\.(ts|tsx|css)$/.test(name) ? [full] : [];
  });
}

describe("전수 — 학원 이름 글자는 academy.ts 밖에 없다", () => {
  it("src 의 다른 파일(시험 제외)에 «인재원 수학» · «INJAEWON» 이 박혀 있지 않다", () => {
    const owner = path.join(ROOT, "src/lib/textbook/academy.ts");
    const hits = sourceFiles(path.join(ROOT, "src"))
      .filter((file) => file !== owner)
      .flatMap((file) =>
        readFileSync(file, "utf8")
          .split("\n")
          .flatMap((line, index) =>
            /인재원 수학|INJAEWON/.test(line)
              ? [`${path.relative(ROOT, file)}:${index + 1}`]
              : [],
          ),
      );
    expect(hits).toEqual([]);
  });

  it("에이와 연동의 지점 이름 자동 바꾸기는 교재 표지 칸을 건드리지 않는다", () => {
    const source = readFileSync(
      path.join(ROOT, "src/lib/eywa/managedProvisioning.ts"),
      "utf8",
    );
    expect(source).not.toMatch(/textbook_?[aA]cademy/);
    // 지점을 만들 때 · 이름을 바꿀 때 적는 칸은 이름뿐이다
    expect(source).toContain(
      "tx.branch.create({ data: { id: config.targetBranchId, name } })",
    );
    expect(source).toMatch(
      /tx\.branch\.updateMany\(\{\s*where: \{ id: branch\.id, name: branch\.name \},\s*data: \{ name \},/,
    );
  });
});

const resources = {
  assetUrl: (id: string) => `/assets/${id}.png`,
  qrDataUrl: () => "data:image/png;base64,AA==",
  editorialAssetUrl: (name: string) => `/reference/${name}`,
};
const parse = (html: string) =>
  new DOMParser().parseFromString(html, "text/html");
const coverPage: TextbookPage = {
  physicalPageIndex: 1,
  printedPageLabel: "1",
  unitKey: "",
  sectionKey: "",
  unitTitle: "",
  sectionTitle: "",
  kind: "cover",
  blocks: [],
};
const contentPage: TextbookPage = {
  ...coverPage,
  physicalPageIndex: 2,
  printedPageLabel: "2",
  kind: "content",
};
const NO_LATIN = { name: "모멘텀 수학", latin: null };
type Academy = { name: string; latin: string | null } | undefined;

function withAcademy(academy: Academy) {
  const exchange = textbookFixture();
  if (academy) exchange.config.academy = academy;
  return exchange;
}
function bindingCover(academy: Academy): BindingCoverFields {
  return {
    title: "중2 부등식과 연립방정식",
    displayCode: "M2-1·B",
    schoolLevel: "middle",
    grade: 2,
    semester: 1,
    volume: 2,
    academy,
  };
}
const everythingOn = () => {
  const base = defaultBindingSettings();
  return {
    ...base.back,
    items: Object.fromEntries(
      Object.keys(base.back.items).map((key) => [key, true]),
    ) as typeof base.back.items,
  };
};

/** 열한 자리의 글 — 자리 이름 → 찍힌 글 */
function places(academy: Academy): Record<string, string> {
  const exchange = withAcademy(academy);
  const student = createTextbookRenderModel(exchange, "student");
  const cover = parse(renderPageHtml(coverPage, student, resources));
  const page = parse(renderPageHtml(contentPage, student, resources));
  const solutionsCover = parse(
    renderSolutionsCoverHtml(exchange.config, resources),
  );
  const sheets = paginateSolutions(
    exchange,
    { tables: [], lessons: [] } as unknown as Parameters<
      typeof paginateSolutions
    >[1],
    new Map(),
    resources,
  );
  const solutionsPage = parse(sheets[1]!.html);
  const spine = parse(
    bindingSpineHtml({
      cover: bindingCover(academy),
      edition: "student",
      spineMm: 11.1,
      style: "band",
      direction: "sideways",
    }),
  );
  const back = parse(
    bindingBackCoverHtml({
      cover: bindingCover(academy),
      edition: "student",
      back: everythingOn(),
    }),
  );
  const front = parse(
    bindingFrontCoverHtml(bindingCover(academy), "student", resources),
  );
  const text = (dom: Document, selector: string) =>
    dom.querySelector(selector)?.textContent ?? "(없음)";
  return {
    "앞표지 맨 위": text(cover, ".tb-cover-top"),
    "앞표지 제목 위": text(cover, ".tb-cover-title>p"),
    "앞표지 맨 아래": text(cover, ".tb-cover-bottom b"),
    "정답과 해설 표지 맨 위": text(solutionsCover, ".tb-cover-top"),
    "정답과 해설 표지 제목 위": text(solutionsCover, ".tb-cover-title>p"),
    "정답과 해설 표지 맨 아래": text(solutionsCover, ".tb-cover-bottom b"),
    "본문 머리말": text(page, ".tb-running-brand"),
    "본문 꼬리말": text(page, ".tb-footer-brand"),
    "정답과 해설 머리말": text(solutionsPage, ".tb-running-brand"),
    "정답과 해설 꼬리말": text(solutionsPage, ".tb-footer-brand"),
    "워터마크 변수":
      page.querySelector("article")?.getAttribute("style") ?? "(없음)",
    책등: text(spine, '[data-bind-part="academy"]').replace(/\s/g, ""),
    "뒷표지 맨 위": text(back, ".tb-cover-top"),
    "뒷표지 정보 첫 줄": text(back, ".tb-bind-academy"),
    "뒷표지 맨 아래": text(back, ".tb-cover-bottom b"),
    "제본소 앞표지 제목 위": text(front, ".tb-cover-title>p"),
    "제본소 앞표지 맨 아래": text(front, ".tb-cover-bottom b"),
  };
}

describe("열한 자리가 판본의 이름을 그린다", () => {
  it("키가 없는 판본 — 지금 지면의 글 그대로", () => {
    expect(places(undefined)).toEqual({
      "앞표지 맨 위": "INJAEWON MATHEMATICS초등수학",
      "앞표지 제목 위": "인재원 수학",
      "앞표지 맨 아래": "INJAEWON",
      "정답과 해설 표지 맨 위": "INJAEWON MATHEMATICS",
      "정답과 해설 표지 제목 위": "인재원 수학",
      "정답과 해설 표지 맨 아래": "INJAEWON",
      "본문 머리말": "인재원 수학",
      "본문 꼬리말": "INJAEWON",
      "정답과 해설 머리말": "인재원 수학",
      "정답과 해설 꼬리말": "INJAEWON",
      "워터마크 변수": "(없음)",
      책등: "인재원수학",
      "뒷표지 맨 위": "INJAEWON MATHEMATICS",
      "뒷표지 정보 첫 줄": "인재원 수학",
      "뒷표지 맨 아래": "INJAEWON",
      "제본소 앞표지 제목 위": "인재원 수학",
      "제본소 앞표지 맨 아래": "INJAEWON",
    });
  });

  it("20자 이름 · 16자 영문 — 모든 자리에", () => {
    const got = places(LONG);
    expect(got["앞표지 맨 위"]).toBe("MOMENTUM ACADEMY MATHEMATICS초등수학");
    expect(got["정답과 해설 표지 맨 위"]).toBe("MOMENTUM ACADEMY MATHEMATICS");
    expect(got["뒷표지 맨 위"]).toBe("MOMENTUM ACADEMY MATHEMATICS");
    for (const place of [
      "앞표지 제목 위",
      "정답과 해설 표지 제목 위",
      "본문 머리말",
      "정답과 해설 머리말",
      "뒷표지 정보 첫 줄",
      "제본소 앞표지 제목 위",
    ])
      expect(got[place], place).toBe(LONG.name);
    expect(got.책등).toBe(LONG.name.replace(/\s/g, ""));
    for (const place of [
      "앞표지 맨 아래",
      "정답과 해설 표지 맨 아래",
      "본문 꼬리말",
      "정답과 해설 꼬리말",
      "뒷표지 맨 아래",
      "제본소 앞표지 맨 아래",
    ])
      expect(got[place], place).toBe(LONG.latin);
    expect(got["워터마크 변수"]).toContain(
      '--tb-academy-mark:"MOMENTUM ACADEMY"',
    );
  });

  it("영문을 비우면 영문 줄이 빠진다 — 한글 자리는 그대로", () => {
    const got = places(NO_LATIN);
    expect(got["앞표지 맨 위"]).toBe("\u00a0초등수학");
    expect(got["정답과 해설 표지 맨 위"]).toBe("\u00a0");
    // 정답과 해설 표지 맨 아래는 다른 글이 없는 줄 — 줄 높이만 남긴다(금이 올라가지 않게)
    expect(got["정답과 해설 표지 맨 아래"]).toBe("\u00a0");
    expect(got["뒷표지 맨 위"]).toBe("\u00a0");
    for (const place of [
      "앞표지 맨 아래",
      "본문 꼬리말",
      "정답과 해설 꼬리말",
      "뒷표지 맨 아래",
      "제본소 앞표지 맨 아래",
    ])
      expect(got[place], place).toBe("");
    expect(got["본문 머리말"]).toBe("모멘텀 수학");
    expect(got["워터마크 변수"]).toBe("--tb-academy-mark:none");
    expect(JSON.stringify(got)).not.toMatch(/INJAEWON|MATHEMATICS/);
  });

  it("지면 색(테마)과 워터마크 변수가 한 style 에 실린다", () => {
    const exchange = withAcademy(LONG);
    exchange.config.theme = TEXTBOOK_THEME_PRESETS.ocean.theme;
    const html = renderPageHtml(
      contentPage,
      createTextbookRenderModel(exchange, "student"),
      resources,
    );
    const style = parse(html).querySelector("article")!.getAttribute("style")!;
    expect(style).toContain("--tb-academy-mark:");
    expect(style).toMatch(/^--tb-/);
    expect(html.match(/<article[^>]*>/)![0].match(/ style=/g)).toHaveLength(1);
  });

  it("워터마크 규칙 둘은 변수를 읽고, 변수가 없으면 지금 글 · 크기", () => {
    expect(SOURCE_ACTIVITY_CSS).toContain(
      'content:var(--tb-academy-mark,"INJAEWON")',
    );
    expect(SOURCE_ACTIVITY_CSS).toContain(
      "font-size:var(--tb-academy-mark-size,38pt)",
    );
    expect(SOURCE_ACTIVITY_CSS).toContain(
      "container-type:var(--tb-academy-container,normal)",
    );
    expect(BANK_ACTIVITY_CSS).toContain(
      '.tb-bank-watermark::before{content:var(--tb-academy-mark,"INJAEWON")}',
    );
    expect(BANK_ACTIVITY_CSS).toContain(
      "font-size:var(--tb-academy-mark-size,38pt)",
    );
    expect(TEXTBOOK_CSS).toContain(BANK_ACTIVITY_CSS.trim().slice(0, 40));
  });
});
