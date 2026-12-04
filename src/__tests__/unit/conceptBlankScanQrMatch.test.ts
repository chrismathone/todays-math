// @vitest-environment node
import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import {
  findScanPageByMarkers,
  matchScanQrTemplate,
  SCAN_QR_MATCH_MIN,
  scanQrTemplates,
} from "@/lib/concept-blank/scan/qrMatch";
import {
  fitScanHomography,
  scanCornerCandidates,
} from "@/lib/concept-blank/scan/registration";
import {
  BENT_ORIGIN,
  bentPage,
  bentPhoto,
} from "../helpers/conceptBlankScanBentPhoto";

const sheet = "b36ed0f5-660e-4793-8392-4ea9b7bb8208";
const other = "00000000-0000-4000-8000-000000000002";
const pages = [bentPage(1), bentPage(2)];

describe("finding the page by the four corner marks when no reader decodes the QR", () => {
  it("finds page 2 of a curled sheet whose QR jsQR cannot read — 2026-12-04 운영 2쪽", () => {
    // 오른쪽 위 귀가 1mm 말렸다 — QR 오른쪽 칸 · 아랫줄이 두 칸 남짓 밀린다. 평면 한 장으로 맞추면
    // 87% 만 맞아 문턱에 못 미친다 — 7×7 칸 묶음마다 다시 맞춰야 찾는다(운영 사진: 0.785 → 1.000).
    const { image, qrCorners } = bentPhoto({ sheet, page: 2, curl: 1 });
    // 이 사진은 판독기로는 안 읽힌다 — 아니면 이 시험은 아무것도 지키지 않는다.
    expect(
      jsQR(image.data, image.width, image.height, {
        inversionAttempts: "dontInvert",
      }),
    ).toBeNull();
    const found = findScanPageByMarkers(
      image,
      pages,
      scanQrTemplates(BENT_ORIGIN, sheet, 2),
    );
    expect(found?.page).toBe(2);
    expect(found!.agreement).toBeGreaterThan(0.95);
    // 모서리 맞춤이 여기서 시작한다 — 말리지 않은 왼쪽 위 귀는 제자리.
    const [topLeft] = found!.geometry.corners;
    expect(
      Math.hypot(topLeft.x - qrCorners[0].x, topLeft.y - qrCorners[0].y),
    ).toBeLessThan(4);
    expect(found!.geometry.version).toBe(6);
  });
  it("tells page 1 from page 2 although their QRs differ in only a few percent of cells", () => {
    const [one, two] = scanQrTemplates(BENT_ORIGIN, sheet, 2);
    const differ = one.bits.filter((bit, i) => bit !== two.bits[i]).length;
    expect(differ / one.bits.length).toBeLessThan(1 - SCAN_QR_MATCH_MIN);
    const { image } = bentPhoto({ sheet, page: 1, curl: 0.6 });
    expect(
      findScanPageByMarkers(
        image,
        pages,
        scanQrTemplates(BENT_ORIGIN, sheet, 2),
      )?.page,
    ).toBe(1);
  });
  it("refuses rather than guesses when the cells that tell page 1 from page 2 are unreadable", () => {
    // 두 쪽 무늬가 다른 칸만 반은 1쪽 · 반은 2쪽 것으로 — 나머지 칸은 둘 다와 같아 두 쪽 모두 98% 맞는다.
    const [one, two] = scanQrTemplates(BENT_ORIGIN, sheet, 2);
    const cells = Uint8Array.from(two.bits);
    let flip = false;
    for (let i = 0; i < cells.length; i++)
      if (one.bits[i] !== two.bits[i]) {
        if (flip) cells[i] = one.bits[i];
        flip = !flip;
      }
    const { image } = bentPhoto({ sheet, page: 2, curl: 0, cells });
    expect(findScanPageByMarkers(image, pages, [one, two])).toBeNull();
  });
  it("finds the page in a photo taken upside down", () => {
    const { image } = bentPhoto({
      sheet,
      page: 2,
      curl: 0.6,
      frame: [
        { x: 1860, y: 2700 },
        { x: 90, y: 2720 },
        { x: 120, y: 90 },
        { x: 1820, y: 70 },
      ],
    });
    expect(
      findScanPageByMarkers(
        image,
        pages,
        scanQrTemplates(BENT_ORIGIN, sheet, 2),
      )?.page,
    ).toBe(2);
  });
  it("never takes another sheet's QR for this sheet", () => {
    // 한 쪽짜리 지면 — 쪽끼리 가르는 검사가 없어도 문턱 하나로 막는다(같은 주소 앞부분 · 고정 무늬로 67%).
    const single = bentPhoto({ sheet: other, page: 1, curl: 0.6 });
    const pageOne = bentPage(1);
    const toPage = fitScanHomography(
      pageOne.markers!,
      scanCornerCandidates(single.image, pageOne).map((points) => points[0]),
    )!;
    const near = matchScanQrTemplate(
      single.image,
      toPage,
      pageOne,
      scanQrTemplates(BENT_ORIGIN, sheet, 1)[0],
    )!.agreement;
    expect(near).toBeGreaterThan(0.6);
    expect(near).toBeLessThan(SCAN_QR_MATCH_MIN - 0.15);
    expect(
      findScanPageByMarkers(
        single.image,
        [pageOne],
        scanQrTemplates(BENT_ORIGIN, sheet, 1),
      ),
    ).toBeNull();
    const { image } = bentPhoto({ sheet: other, page: 2, curl: 0.6 });
    expect(
      findScanPageByMarkers(
        image,
        pages,
        scanQrTemplates(BENT_ORIGIN, sheet, 2),
      ),
    ).toBeNull();
    // 같은 사진이라도 그 지면의 무늬로는 찾는다 — 위의 null 은 «못 찾음»이 아니라 «다른 지면»이다.
    expect(
      findScanPageByMarkers(
        image,
        pages,
        scanQrTemplates(BENT_ORIGIN, other, 2),
      )?.page,
    ).toBe(2);
  });
});

describe("bounded work", () => {
  it("stops matching once its time is spent, so a refused photo still answers quickly", () => {
    const { image } = bentPhoto({ sheet, page: 2, curl: 1 });
    const templates = scanQrTemplates(BENT_ORIGIN, sheet, 2);
    expect(findScanPageByMarkers(image, pages, templates)?.page).toBe(2);
    expect(findScanPageByMarkers(image, pages, templates, -1)).toBeNull();
  });
});
