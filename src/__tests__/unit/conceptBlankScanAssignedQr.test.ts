// @vitest-environment node
import { expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import QRCode from "qrcode";
import { scanQrUrl, parseScanQr } from "@/lib/concept-blank/scan/layout";
import {
  parseScanDestination,
  scanDestination,
} from "@/lib/concept-blank/scan/navigation";
import { scanQrTemplates } from "@/lib/concept-blank/scan/qrMatch";
import {
  normalizeStudentReturnTo,
  studentLoginDestination,
  studentLoginHref,
} from "@/lib/learn/studentReturnTo";
import { inspectScanPhoto } from "@/lib/concept-blank/scan/photo.server";
import { studentGateFor } from "@/lib/studentRouteAccess";
const origin = "https://math.example",
  printedSheetId = randomUUID(),
  assignmentId = randomUUID();
const signed = { assignmentId, page: 2, part: "student" as const };
const target = "/concept-blank/scan?a=" + assignmentId + "&page=2&part=student";

it("새 QR에는 부의 불투명한 번호 하나와 쪽·구분만 있다. 기존 주소와 섞지 않는다", () => {
  const raw = scanQrUrl(origin, signed);
  expect(raw).toBe(origin + target);
  expect(parseScanQr(raw, origin)).toEqual(signed);
  const old = { printedSheetId, page: 1, part: "student" as const };
  expect(parseScanQr(scanQrUrl(origin, old), origin)).toEqual(old);
  for (const bad of [
    raw + "&p=" + printedSheetId,
    raw + "&a=" + assignmentId,
    raw + "&studentId=" + randomUUID(),
    raw.replace("student", "key"),
    raw.replace("page=2", "page=0"),
    raw.replace("page=2", "page=02"),
    raw.replace(origin, "https://bad.example"),
    raw + "#extra",
    raw.replace(assignmentId, "1"),
  ])
    expect(() => parseScanQr(bad, origin)).toThrow();
});
it("로그인과 첫 비밀번호 변경을 지나도 같은 배정·쪽·제출로 돌아간다", () => {
  const link = target + "&submission=" + randomUUID();
  const parsed = parseScanDestination(new URL(link, origin).searchParams);
  expect(parsed?.a).toBe(assignmentId);
  expect(scanDestination(parsed!)).toBe(link);
  const login = new URL(studentLoginHref(link), origin).searchParams.get(
    "returnTo",
  );
  const password = new URL(
    studentLoginDestination(login, true),
    origin,
  ).searchParams.get("returnTo");
  expect(normalizeStudentReturnTo(password)).toBe(link);
  for (const bad of [
    link + "&a=" + assignmentId,
    link + "&p=" + printedSheetId,
    link + "&student=x",
    link.replace("student", "key"),
    link.replace("&page=2", ""),
    link.replace("&part=student", ""),
  ])
    expect(normalizeStudentReturnTo(bad)).toBe("/learn");
  expect(
    studentGateFor(false, "POST", "/api/concept-blank/scan/assignments").kind,
  ).toBe("allow");
  expect(
    studentGateFor(true, "POST", "/api/concept-blank/scan/assignments").kind,
  ).toBe("forbidden");
});
it("여분의 이름 촬영을 다시 열 때 같은 부로 돌아오며 QR 본문에는 임시 촬영 번호를 허용하지 않는다", () => {
  const link = target + "&nameCapture=" + randomUUID();
  expect(normalizeStudentReturnTo(link)).toBe(link);
  expect(normalizeStudentReturnTo(link + "&submission=" + randomUUID())).toBe(
    "/learn",
  );
  expect(normalizeStudentReturnTo(target + "&nameCapture=잘못된값")).toBe(
    "/learn",
  );
  expect(() => parseScanQr(origin + link, origin)).toThrow();
  const next = parseScanDestination(new URL(link, origin).searchParams);
  expect(scanDestination({ ...next!, submission: randomUUID() })).not.toContain(
    "nameCapture",
  );
});
it("서버가 같은 발행의 남의 부, 옛 지면 및 잘못된 쪽을 거절하고 각 부의 QR 무늬를 따로 만든다", async () => {
  const expected = { origin, printedSheetId, assignmentId, pageCount: 2 };
  async function image(url: string) {
    const code = await QRCode.toBuffer(url, {
      margin: 4,
      scale: 5,
      errorCorrectionLevel: "M",
    });
    const full = await sharp({
      create: { width: 900, height: 1200, channels: 3, background: "white" },
    })
      .composite([{ input: code, left: 560, top: 51 }])
      .png()
      .toBuffer();
    return "data:image/png;base64," + full.toString("base64");
  }
  const good = await image(origin + target);
  expect((await inspectScanPhoto(good, expected)).qr).toEqual(signed);
  for (const raw of [
    target.replace(assignmentId, randomUUID()),
    target.replace("a=" + assignmentId, "p=" + printedSheetId),
    target.replace("page=2", "page=3"),
  ])
    await expect(
      inspectScanPhoto(await image(origin + raw), expected),
    ).rejects.toThrow();
  await expect(
    inspectScanPhoto(good, { ...expected, assignmentId: undefined }),
  ).rejects.toThrow();
  const old = scanQrTemplates(origin, printedSheetId, 2);
  const fixed = scanQrTemplates(origin, printedSheetId, 2, assignmentId);
  expect(fixed[1].bits).not.toEqual(old[1].bits);
  expect(fixed[1].bits).toEqual(
    Uint8Array.from(
      QRCode.create(origin + target, { errorCorrectionLevel: "M" }).modules
        .data,
    ),
  );
});
