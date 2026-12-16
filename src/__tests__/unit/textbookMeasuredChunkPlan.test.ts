// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import type { Browser } from "puppeteer-core";
import { planMeasuredTextbookChunks } from "@/lib/textbook/render/chunkPlan.server";
import {
  measureTextbookChunk,
  planTextbookChunks,
} from "@/lib/textbook/render/server";
import { TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION } from "@/lib/textbook/render/versions";
import { SYNTHETIC_ORIGIN, textbookFixture } from "../helpers/textbookFixture";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/textbook/render/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/textbook/render/server")>();
  return {
    ...actual,
    planTextbookChunks: vi.fn(actual.planTextbookChunks),
    measureTextbookChunk: vi.fn(async () => ({ pages: [] })),
  };
});

beforeEach(() => vi.clearAllMocks());

it.each([
  { status: "draft", draftPageFlow: true, measured: true },
  { status: "draft", draftPageFlow: false, measured: false },
  { status: "published", draftPageFlow: false, measured: true },
] as const)(
  "keeps draftPageFlow=$draftPageFlow while planning a $status edition",
  async ({ status, draftPageFlow, measured }) => {
    const exchange = textbookFixture(1, 40);
    exchange.edition.status = status;
    if (status === "published")
      exchange.templateVersion = TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
    const browser = {} as Browser;
    const input = {
      exchange,
      officialOrigin: SYNTHETIC_ORIGIN,
      publicationContract: 2 as const,
      readAsset: vi.fn(),
    };
    await expect(
      planMeasuredTextbookChunks(input, browser, draftPageFlow),
    ).resolves.toEqual([[0]]);
    const [[, sectionLimit, options]] =
      vi.mocked(planTextbookChunks).mock.calls;
    expect(sectionLimit).toBe(4);
    expect(options.draftPageFlow).toBe(draftPageFlow);
    const calls = vi
      .mocked(measureTextbookChunk)
      .mock.calls.map(
        ([{ browser, draftPageFlow, mode, sectionIndices, variant }]) => ({
          browser,
          draftPageFlow,
          mode,
          sectionIndices,
          variant,
        }),
      );
    expect(calls).toEqual(
      measured
        ? ["student", "teacher"].map((variant) => ({
            browser,
            draftPageFlow,
            mode: "draft",
            sectionIndices: [0],
            variant,
          }))
        : [],
    );
  },
);
