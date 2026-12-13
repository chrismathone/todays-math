// @vitest-environment node
import { it, expect, vi } from "vitest";
import sharp from "sharp";
import { createScanSnapshot } from "@/lib/concept-blank/scan/snapshot";
import { FIXTURE_BANK } from "@/lib/concept-blank/fixture";
import { readScanPageWithName } from "@/lib/concept-blank/scan/read";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { flattenedScanRegistration } from "@/lib/concept-blank/scan/flatten";
import { scanReadPhoto } from "@/lib/concept-blank/scan/readPhoto.server";

const page = createScanSnapshot(
  {
    sections: [FIXTURE_BANK.concepts[0].section],
    forms: [
      {
        form: "term",
        counts: { 하: 1, 중: 1, 상: 1 },
        extras: { 하: 0, 중: 0, 상: 0 },
      },
    ],
  },
  FIXTURE_BANK,
).pages[0];
it("배정지는 이름 지시·응답 항목 없이 답만 읽고 모델이 보낸 이름을 무시한다", async () => {
  const onMalformedOutput = vi.fn();
  const answer = await readScanPageWithName(
    {
      page,
      skipName: true,
      imageDataUrl: "data:image/jpeg;base64,AQID",
      onMalformedOutput,
    },
    async (request) => {
      expect(request.prompt).not.toContain("written_name");
      expect(request.promptVersion).toContain("assigned");
      expect(JSON.stringify(request.jsonSchema)).not.toContain("written_name");
      return JSON.stringify({
        slots: page.slots.map((s) => ({
          id: s.id,
          status: "read",
          text: "직각",
        })),
        written_name: { status: "read", text: "나도윤" },
      });
    },
  );
  expect(onMalformedOutput).not.toHaveBeenCalled();
  expect(answer.writtenName).toBeNull();
  expect(answer.readings[0].text).toBe("직각");
});
it("정합이 확인된 A4 사본만 가린다. 여분은 1쪽 손글씨를 남기고, 모든 부의 QR과 반은 지운다", async () => {
  const layout: ScanLayoutPage = {
    number: 1,
    width: 210,
    height: 297,
    part: "student",
    qr: { x: 176, y: 9.5, width: 20, height: 20 },
    classBox: { x: 162, y: 20, width: 10, height: 4 },
    slots: [{ slotId: "1", box: { x: 20, y: 45, width: 120, height: 15 } }],
  };
  const input = await sharp({
    create: { width: 840, height: 1188, channels: 3, background: "black" },
  })
    .png()
    .toBuffer();
  const registration = flattenedScanRegistration(layout, 840, 1188, 0);
  const check = async (kind: "assigned" | "spare", number = 1) => {
    const url = await scanReadPhoto(
      input,
      "image/png",
      { ...layout, number },
      registration,
      kind,
    );
    const image = await sharp(Buffer.from(url.split(",")[1], "base64"))
      .removeAlpha()
      .raw()
      .toBuffer();
    const pixel = (x: number, y: number) => image[(840 * y + x) * 3];
    expect(pixel(746, 80)).toBeGreaterThan(245);
    expect(pixel(666, 87)).toBeGreaterThan(245);
    expect(pixel(550, 87)).toBe(kind === "spare" && number === 1 ? 0 : 255);
    expect(pixel(250, 205)).toBeLessThan(10);
  };
  await check("assigned");
  await check("spare");
  await check("spare", 2);
  await expect(
    scanReadPhoto(
      input,
      "image/png",
      layout,
      { status: "uncertain" },
      "assigned",
    ),
  ).rejects.toThrow();
  await expect(
    scanReadPhoto(
      input,
      "image/png",
      { ...layout, qr: undefined },
      registration,
      "assigned",
    ),
  ).rejects.toThrow();
  expect(await scanReadPhoto(input, "image/png", layout, null, undefined)).toBe(
    "data:image/png;base64," + input.toString("base64"),
  );
});
