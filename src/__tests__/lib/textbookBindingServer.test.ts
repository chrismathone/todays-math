// @vitest-environment node
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const world = vi.hoisted(() => ({
  status: "published" as "draft" | "published" | "retired",
  coverMode: "included" as "included" | "separate",
  artifacts: [] as {
    kind: string;
    sha256: string;
    size: number;
    pageCount: number | null;
  }[],
  blobs: new Map<string, Uint8Array>(),
  render: vi.fn(),
  reads: 0,
}));
vi.mock("@/lib/textbook/access", () => ({
  requireReadableEdition: async () => ({ status: world.status }),
}));
vi.mock("@/lib/textbook/server/editions", () => ({
  editionStructure: async () => ({
    config: {
      title: "중2 부등식과 연립방정식",
      displayCode: "M2-1·B",
      schoolLevel: "middle",
      grade: 2,
      semester: 1,
      volume: 2,
      // 판본에 얼린 학원 이름 — 제본소 표지 펼침도 이 이름을 찍는다
      academy: { name: "모멘텀 수학", latin: "MOMENTUM" },
      print: { coverMode: world.coverMode },
    },
    outline: { units: [] },
  }),
}));
vi.mock("@/lib/textbook/binding/render.server", () => ({
  renderBindingSpreadPdf: world.render,
}));

import {
  defaultBindingSettings,
  encodeBindingSettings,
} from "@/contracts/textbookBinding.contract";
import {
  buildBindingBundle,
  readBindingInfo,
} from "@/lib/textbook/binding/bundle.server";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookSql } from "@/lib/textbook/server/sql";
import { TextbookError } from "@/lib/textbook/server/errors";

const actor: TextbookActor = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "원장",
  branchId: null,
};
const EDITION = "22222222-2222-4222-8222-222222222222";
const sql: TextbookSql = {
  async query<T>(text: string, params: readonly unknown[] = []) {
    if (text.includes('FROM "textbook_artifact"'))
      return world.artifacts as T[];
    if (text.includes('FROM "textbook_blob"')) {
      world.reads += 1;
      const bytes = world.blobs.get(params[0] as string);
      if (!bytes) return [];
      const start = (params[1] as number) - 1;
      return [
        { part: bytes.subarray(start, start + (params[2] as number)) },
      ] as T[];
    }
    throw new Error("모르는 질의: " + text);
  },
  async execute() {
    throw new Error("쓰지 않는다");
  },
};

async function pdfWithPages(count: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < count; i++) doc.addPage([100 + i, 100]);
  return doc.save();
}

beforeEach(async () => {
  vi.stubEnv("TEXTBOOK_SPINE", "on");
  world.status = "published";
  world.coverMode = "included";
  world.reads = 0;
  const student = await pdfWithPages(5);
  world.blobs = new Map([["sha-student", student]]);
  world.artifacts = [
    {
      kind: "student-pdf",
      sha256: "sha-student",
      size: student.byteLength,
      pageCount: 5,
    },
    { kind: "solutions-pdf", sha256: "sha-solutions", size: 10, pageCount: 49 },
  ];
  world.render.mockReset();
  world.render.mockResolvedValue({
    pdf: new Uint8Array([9, 9, 9]),
    fonts: ["AAAAAA+NotoSansKRThin-Regular"],
    widthMm: 426.8,
    heightMm: 303,
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("판 정보 — 운영 스위치 TEXTBOOK_SPINE", () => {
  it("스위치가 꺼져 있으면 판을 읽지 않고 «꺼짐»만", async () => {
    vi.stubEnv("TEXTBOOK_SPINE", "");
    expect(await readBindingInfo(sql, actor, EDITION)).toEqual({
      enabled: false,
      editions: [],
    });
  });
  it("켜져 있으면 판마다 실제 쪽 수 · 첫 쪽이 표지인지", async () => {
    expect(await readBindingInfo(sql, actor, EDITION)).toEqual({
      enabled: true,
      editions: [
        { edition: "student", pageCount: 5, coverIsFirstPage: true },
        { edition: "solutions", pageCount: 49, coverIsFirstPage: true },
      ],
    });
  });
  it("교사 한 사람만 켤 수도 있다(아이디 목록)", async () => {
    vi.stubEnv("TEXTBOOK_SPINE", "33333333-3333-4333-8333-333333333333");
    expect((await readBindingInfo(sql, actor, EDITION)).enabled).toBe(false);
    vi.stubEnv("TEXTBOOK_SPINE", actor.id);
    expect((await readBindingInfo(sql, actor, EDITION)).enabled).toBe(true);
  });
  it("발행하지 않은 판본은 판이 없다", async () => {
    world.status = "draft";
    expect(await readBindingInfo(sql, actor, EDITION)).toEqual({
      enabled: true,
      editions: [],
    });
  });
});

describe("제본소 묶음", () => {
  const settings = defaultBindingSettings();
  const token = encodeBindingSettings(settings);

  it("본문은 앞표지 쪽만 뺀 발행 PDF · 표지 펼침은 본문 쪽 수로 센 책등", async () => {
    const bundle = await buildBindingBundle(
      sql,
      actor,
      EDITION,
      "student",
      token,
    );
    expect(bundle.name).toBe("M2-1·B 학생용 제본소 묶음.zip");
    const files = unzipSync(bundle.zip);
    const body = await PDFDocument.load(files["본문.pdf"]);
    expect(body.getPageCount()).toBe(4);
    expect(body.getPage(0).getWidth()).toBe(101);
    expect([...files["표지펼침.pdf"]]).toEqual([9, 9, 9]);
    // 본문 4쪽 → 2장 × 0.10 + 0.5 = 0.7mm
    expect(world.render).toHaveBeenCalledWith(
      expect.objectContaining({ edition: "student", spineMm: 0.7 }),
    );
    expect(world.render.mock.calls[0]![0].cover.academy).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM",
    });
  });
  it("표지를 따로 내는 교재는 본문이 발행 PDF 그대로", async () => {
    world.coverMode = "separate";
    const files = unzipSync(
      (await buildBindingBundle(sql, actor, EDITION, "student", token)).zip,
    );
    expect((await PDFDocument.load(files["본문.pdf"])).getPageCount()).toBe(5);
  });
  it("스위치가 꺼져 있으면 없는 길(404)", async () => {
    vi.stubEnv("TEXTBOOK_SPINE", "off");
    await expect(
      buildBindingBundle(sql, actor, EDITION, "student", token),
    ).rejects.toMatchObject({ status: 404 });
    expect(world.render).not.toHaveBeenCalled();
  });
  it("책등을 끈 판은 묶음을 만들지 않는다", async () => {
    await expect(
      buildBindingBundle(sql, actor, EDITION, "solutions", token),
    ).rejects.toBeInstanceOf(TextbookError);
    expect(world.render).not.toHaveBeenCalled();
  });
  it("발행 PDF 가 없는 판 · 판 이름이 틀리면 거절", async () => {
    const on = encodeBindingSettings({
      ...settings,
      spine: { student: true, teacher: true, solutions: true },
    });
    await expect(
      buildBindingBundle(sql, actor, EDITION, "teacher", on),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      buildBindingBundle(sql, actor, EDITION, "answers", on),
    ).rejects.toMatchObject({ status: 400 });
  });
  it("설정 값이 깨졌으면 400", async () => {
    await expect(
      buildBindingBundle(sql, actor, EDITION, "student", "@@"),
    ).rejects.toMatchObject({ status: 400 });
  });
  it("큰 발행 PDF 는 4MB 창으로 나눠 읽는다", async () => {
    const big = new Uint8Array(9 * 1024 * 1024);
    const pdf = await pdfWithPages(3);
    big.set(pdf);
    world.blobs.set("sha-student", big);
    world.artifacts[0] = {
      ...world.artifacts[0],
      size: big.byteLength,
      pageCount: 3,
    };
    await buildBindingBundle(sql, actor, EDITION, "student", token).catch(
      () => undefined,
    );
    expect(world.reads).toBe(3);
  });
});
