import { z } from "zod";

const point = z.strictObject({
  x: z.number().finite().min(0).max(1),
  y: z.number().finite().min(0).max(1),
});
/** No coordinate fields are legal in the fallback. A client cannot retain stale overlays. */
export const scanRegistrationSchema = z.discriminatedUnion("status", [
  z.strictObject({
    version: z.literal(1),
    status: z.literal("uncertain"),
    reason: z.string().min(1).max(240),
  }),
  z.strictObject({
    version: z.literal(1),
    status: z.literal("matched"),
    transform: z.array(z.number().finite()).length(9),
    qrErrorMm: z.number().finite().nonnegative(),
    slots: z
      .array(
        z.strictObject({
          slotId: z.string().min(1).max(240),
          points: z.array(point).length(4),
        }),
      )
      .max(8000),
  }),
]);
/** 네 모서리 표식을 맞추지 못한 사진 — AI 에 보내기 전에 멈추고 다시 찍기를 묻는다(원장님 2026-12-02).
 * 화면은 이 글자 그대로를 알아보고 «다시 찍기 · 이대로 진행»을 띄운다. */
export const SCAN_CORNERS_MISSING =
  "네 모서리 표식이 사진에 다 들어오지 않았습니다. 종이 둘레에 책상이 조금 보이게 조금 멀리서 다시 찍어 주세요.";
export type ScanRegistration = z.infer<typeof scanRegistrationSchema>;
