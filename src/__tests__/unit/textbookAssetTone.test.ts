// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertAssetMime, assertSafeSvg } from "@/lib/textbook/assets";
import { assertTextbookIntegrity } from "@/lib/textbook/integrity.server";
import {
  dataUrl,
  loadTextbookAssets,
} from "@/lib/textbook/render/bundle.server";
import { renderBlockHtml } from "@/lib/textbook/render/html";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { captureProblemSnapshot } from "@/lib/textbook/snapshotFromProblem";
import measuredRows from "../fixtures/textbookAssetToneRows.json";
import {
  SYNTHETIC_ORIGIN,
  fixtureUuid,
  textbookFixture,
} from "../helpers/textbookFixture";

describe("칸 등급 실측에서 빠진 문항 그림", () => {
  it.each(measuredRows)(
    "$problemCode 원문을 고정하고 검증해 지면에 그린다",
    async (row) => {
      const exchange = textbookFixture(1, 1);
      const template = exchange.snapshots[0]!;
      const captured = await captureProblemSnapshot(
        {
          ...row,
          unitId: fixtureUuid(3),
          familyKey: null,
          difficulty: "기본",
          updatedAt: "2026-12-18T00:00:00.000Z",
          unitChapter: "실측 회귀",
          unitSection: "실측 회귀",
        },
        async () => {
          throw new Error("그림 URL을 읽지 않아야 합니다.");
        },
      );
      if (!captured.ok) throw new Error(captured.reason);
      const { assets, ...snapshot } = captured.snapshot;
      const [asset] = assets;
      expect(assets).toHaveLength(1);
      expect(asset.assetId).toBe(row.expectedAssetId);
      expect(snapshot.rawSource.figureSvgAssetId).toBe(row.expectedAssetId);
      exchange.snapshots[0] = { ...template, ...snapshot };
      exchange.assets = [
        {
          assetId: asset.assetId,
          sha256: asset.assetId,
          mimeType: asset.mimeType,
          packagePath: `assets/${asset.assetId}.svg`,
          widthPx: asset.widthPx,
          heightPx: asset.heightPx,
        },
      ];
      const readAsset = async () => asset.bytes;
      await expect(
        assertTextbookIntegrity(exchange, {
          mode: "publish",
          requirePageMap: false,
          officialOrigin: SYNTHETIC_ORIGIN,
          readAsset,
        }),
      ).resolves.toBeUndefined();

      const resources = await loadTextbookAssets(exchange.assets, readAsset);
      const assetUrl = (id: string) =>
        dataUrl(resources.get(`https://textbook.invalid/assets/${id}`)!);
      const originalUrl = `data:image/svg+xml;base64,${Buffer.from(row.figureSvg).toString("base64")}`;
      for (const variant of ["student", "teacher"] as const) {
        const model = createTextbookRenderModel(exchange, variant);
        const block = model.sections[0]!.blocks.find(
          (entry) => entry.kind === "problem",
        )!;
        expect(
          renderBlockHtml(block, { assetUrl, qrDataUrl: () => "/qr.png" }),
        ).toContain(`<img data-textbook-image src="${originalUrl}"`);
      }
    },
  );

  it("영역 이름의 변이를 자산과 인라인 그림에서 모두 거절한다", () => {
    const row = measuredRows.find(
      ({ problemCode }) => problemCode === "J10605-A06-029",
    )!;
    const svg = row.figureSvg.replace(
      'data-region="shade"',
      'data-region="two words"',
    );
    expect(svg).not.toBe(row.figureSvg);
    expect(() =>
      assertAssetMime(new TextEncoder().encode(svg), "image/svg+xml"),
    ).toThrow("Unsupported SVG figure region");
    expect(() => assertSafeSvg(svg, { inlineFigure: true })).toThrow(
      "Unsupported SVG figure region",
    );
  });
});
