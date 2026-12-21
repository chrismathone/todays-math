import { describe, expect, it } from "vitest";
import {
  defaultBindingSettings,
  type TextbookBindingSettings,
} from "@/contracts/textbookBinding.contract";
import {
  bindingBackCoverHtml,
  bindingSpineHtml,
  bindingSpreadDocument,
  bindingSpreadHtml,
  type BindingCoverFields,
} from "@/lib/textbook/binding/spread";
import type { RenderResources } from "@/lib/textbook/render/html";

const cover: BindingCoverFields = {
  title: "중2 부등식과 연립방정식",
  displayCode: "M2-1·B",
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  volume: 2,
  academy: undefined,
};
const resources: RenderResources = {
  assetUrl: () => {
    throw new Error("표지 펼침에는 원고 그림이 없다");
  },
  qrDataUrl: () => {
    throw new Error("표지 펼침에는 QR 이 없다");
  },
};
const parts = (html: string) =>
  [...html.matchAll(/data-bind-part="([a-z-]+)"/g)].map((m) => m[1]);
const spine = (
  over: Partial<Parameters<typeof bindingSpineHtml>[0]> = {},
): string =>
  bindingSpineHtml({
    cover,
    edition: "student",
    spineMm: 11.1,
    style: "band",
    direction: "sideways",
    ...over,
  });

describe("책등 꼴 넷 — 위 → 아래 차례(원장님 2026-12-21)", () => {
  it("판 색 띠: 띠(권 코드) · 제목 · 학원 이름", () => {
    const html = spine();
    expect(parts(html)).toEqual(["band", "title", "academy"]);
    expect(html).toContain("M2-1·B");
    expect(html).toContain("인재원 수학");
  });
  it("제목 중심: 제목 · 권 코드", () => {
    expect(parts(spine({ style: "title" }))).toEqual(["title", "code"]);
  });
  it("학원 이름 위: 학원 이름 · 제목 · 학년 학기 권 — 교사용은 아래 벽돌색 띠", () => {
    expect(parts(spine({ style: "academy" }))).toEqual([
      "academy",
      "title",
      "grade-term",
    ]);
    const teacher = spine({ style: "academy", edition: "teacher" });
    expect(parts(teacher)).toEqual([
      "academy",
      "title",
      "grade-term",
      "teacher-band",
    ]);
    expect(teacher).toContain("2학년 · 1학기 · 2권");
  });
  it("권 번호 띠: 권 번호 띠 · 제목 · 학원 이름", () => {
    const html = spine({ style: "volume" });
    expect(parts(html)).toEqual(["volume", "title", "academy"]);
    expect(html).toMatch(/data-bind-part="volume"[^>]*>.*>2<.*권/);
  });
  it("교사용 제목 뒤에 «· 교사용» — 학생용에는 없다", () => {
    for (const style of ["band", "title", "academy", "volume"] as const) {
      expect(spine({ style, edition: "teacher" })).toContain(
        "중2 부등식과 연립방정식 · 교사용",
      );
      expect(spine({ style })).not.toContain("교사용");
    }
  });
  it("판 색 띠의 색이 판마다 다르다", () => {
    const color = (html: string) =>
      /data-bind-part="band"[^>]*background:(#[0-9a-f]{6})/.exec(html)?.[1];
    const colors = new Set(
      (["student", "teacher", "solutions"] as const).map((edition) =>
        color(spine({ edition })),
      ),
    );
    expect(colors.size).toBe(3);
  });
});

describe("얇은 책등 — 5mm 보다 얇으면 글자 없이 띠 · 색만", () => {
  it("2.9mm: 어느 꼴이든 글자 요소가 없다", () => {
    for (const style of ["band", "title", "academy", "volume"] as const) {
      const html = spine({ spineMm: 2.9, style, edition: "solutions" });
      expect(html).not.toContain('class="tb-bind-v"');
      expect(html).not.toContain("정답과 해설");
    }
  });
  it("띠는 남는다", () => {
    expect(parts(spine({ spineMm: 2.9 }))).toEqual(["band"]);
  });
});

describe("글자 방향", () => {
  it("세운 글은 «중2»의 2 를 한 칸에 · 눕힌 글은 그대로", () => {
    const up = spine({ direction: "upright" });
    expect(up).toContain('data-dir="upright"');
    expect(up).toContain('중<span class="tb-bind-cell"><span>2</span></span>');
    const side = spine();
    expect(side).toContain('data-dir="sideways"');
    expect(side).not.toContain("tb-bind-cell");
  });
  it("긴 제목은 책등 길이 안에 들도록 글자를 줄인다", () => {
    const size = (html: string) =>
      Number(/data-bind-part="title"[^>]*font-size:([\d.]+)mm/.exec(html)?.[1]);
    const short = size(spine());
    const long = size(spine({ cover: { ...cover, title: "가".repeat(60) } }));
    expect(long).toBeLessThan(short);
    expect(long * 60).toBeLessThanOrEqual(297);
  });
});

describe("뒷표지 — 켠 항목만", () => {
  const back = (
    edition: "student" | "teacher" | "solutions",
    change: (
      b: TextbookBindingSettings["back"],
    ) => TextbookBindingSettings["back"] = (b) => b,
  ) =>
    bindingBackCoverHtml({
      cover,
      edition,
      back: change(defaultBindingSettings().back),
    });
  const items = (html: string) =>
    [...html.matchAll(/data-back-item="([a-zA-Z]+)"/g)].map((m) => m[1]);

  it("기본: 학원 이름 · 교재 이름 · 권 코드 · 학년 학기 권 · 판 이름", () => {
    const html = back("student");
    expect(items(html)).toEqual(["academy", "title", "meta"]);
    expect(html).toContain("M2-1·B · 2학년 · 1학기 · 2권 · 학생용");
    expect(html).not.toContain('data-back-item="barcode"');
  });
  it("판 이름은 판마다", () => {
    expect(back("teacher")).toContain("· 교사용");
    expect(back("solutions")).toContain("· 정답과 해설");
  });
  it("연락처 · 소개 글 · 바코드 자리를 켜면 생긴다 — 글은 이스케이프", () => {
    const html = back("student", (b) => ({
      ...b,
      items: { ...b.items, contact: true, intro: true, barcode: true },
      contact: "02-000-0000 <b>",
      intro: "개념 & 풀이",
    }));
    expect(items(html)).toEqual([
      "intro",
      "academy",
      "title",
      "meta",
      "contact",
      "barcode",
    ]);
    expect(html).toContain("02-000-0000 &lt;b&gt;");
    expect(html).toContain("개념 &amp; 풀이");
  });
  it("켰어도 글이 비면 그 줄은 없다", () => {
    const html = back("student", (b) => ({
      ...b,
      items: { ...b.items, contact: true, intro: true },
    }));
    expect(items(html)).toEqual(["academy", "title", "meta"]);
  });
  it("모두 끄면 항목이 하나도 없다(색과 선만)", () => {
    const html = back("student", (b) => ({
      ...b,
      items: Object.fromEntries(
        Object.keys(b.items).map((k) => [k, false]),
      ) as typeof b.items,
    }));
    expect(items(html)).toEqual([]);
    expect(html).not.toContain("인재원");
    expect(html).not.toContain("INJAEWON");
  });
});

describe("표지 펼침 한 장", () => {
  const settings = defaultBindingSettings();
  it("뒷표지 | 책등 | 앞표지를 재단 여백 안쪽에 놓는다", () => {
    const html = bindingSpreadHtml({
      cover,
      edition: "student",
      spineMm: 11.1,
      settings,
      resources,
    });
    expect(html).toContain("width:437.1mm;height:303mm");
    expect(html).toMatch(/data-bind-slot="back"[^>]*left:3mm;top:3mm/);
    expect(html).toMatch(/data-bind-slot="spine"[^>]*left:213mm/);
    expect(html).toMatch(/data-bind-slot="front"[^>]*left:224.1mm;top:3mm/);
  });
  it("앞표지는 지금 표지 그대로 — 교사용 · 정답과 해설도", () => {
    const front = (edition: "student" | "teacher" | "solutions") =>
      bindingSpreadHtml({ cover, edition, spineMm: 11.1, settings, resources });
    expect(front("student")).toContain('class="tb-paper tb-cover"');
    expect(front("teacher")).toContain("tb-cover-teacher");
    expect(front("solutions")).toContain("tb-solutions-cover");
  });
  it("PDF 문서: 쪽 크기를 펼침 크기로 · 글꼴 CSS 를 싣고 스크립트는 없다", () => {
    const doc = bindingSpreadDocument({
      cover,
      edition: "student",
      spineMm: 11.1,
      settings,
      resources,
      fontCss:
        "@font-face{font-family:TextbookPretendard;src:url(https://textbook.invalid/x.ttf)}",
    });
    expect(doc.widthMm).toBe(437.1);
    expect(doc.heightMm).toBe(303);
    expect(doc.html).toContain("@page{size:437.1mm 303mm;margin:0}");
    expect(doc.html).toContain("font-family:TextbookPretendard");
    expect(doc.html).not.toMatch(/<script/i);
  });
});
