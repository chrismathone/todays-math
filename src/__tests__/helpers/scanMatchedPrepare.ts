/**
 * 시험의 합성 사진은 QR 하나뿐이라 네 모서리 표식이 없다. 운영은 표식 넷이 아니면 올리지 않는다
 * (원장님 2026-12-03 «표식 네 개가 아니면 분석 안 되도록 · 다시 찍으라고»).
 * 그 거절을 시험하지 않는 파일은 이 대역으로 «맞춘 사진»으로 만든다 — 바이트 · 크기는 그대로.
 *
 *   vi.mock("@/lib/concept-blank/scan/flatten.server", async (original) =>
 *     (await import("../helpers/scanMatchedPrepare")).matchedPrepare(await original()));
 *
 * `scanMatchedBypass.on = false` 로 두면 진짜 맞춤 결과(표식 없음 → 거절)를 본다.
 */
import { flattenedScanRegistration } from "@/lib/concept-blank/scan/flatten";

export const scanMatchedBypass = { on: true };

type Module = typeof import("@/lib/concept-blank/scan/flatten.server");

export function matchedPrepare(original: Module): Module {
  return {
    ...original,
    prepareScanPhoto: async (inspected, page) => {
      const prepared = await original.prepareScanPhoto(inspected, page);
      if (!scanMatchedBypass.on || prepared.registration.status === "matched")
        return prepared;
      return {
        ...prepared,
        registration: flattenedScanRegistration(
          page,
          prepared.width,
          prepared.height,
          0,
        ),
      };
    },
  };
}
