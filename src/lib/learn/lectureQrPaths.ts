import { UNIT_CODE_PATTERN } from "@/contracts/problemCode.contract";

const codePattern = new RegExp(UNIT_CODE_PATTERN);
const lessonPrefix = "s-";
const pathPrefix = "/learn/l/";
export const LECTURE_QR_ORIGIN = "https://today.aywa.co.kr";

export const isLectureUnitCode = (code: string) =>
  codePattern.exec(code)?.[0] === code;

export function parseLectureQrKey(key: string): string[] | null {
  if (isLectureUnitCode(key)) return [key];
  if (!key.startsWith(lessonPrefix) || key.length > 480) return null;
  const codes = key.slice(lessonPrefix.length).split("-");
  return codes.length > 1 &&
    codes.every(isLectureUnitCode) &&
    new Set(codes).size === codes.length
    ? codes
    : null;
}

export function lectureQrPath(codes: readonly string[]): string {
  const unique = [...new Set(codes)];
  const key =
    unique.length === 1 ? unique[0]! : lessonPrefix + unique.join("-");
  if (!parseLectureQrKey(key)) throw new Error("강의 차시 코드를 확인하세요.");
  return pathPrefix + key;
}

export function isLectureQrPath(path: string): boolean {
  return (
    path.startsWith(pathPrefix) &&
    parseLectureQrKey(path.slice(pathPrefix.length)) !== null
  );
}

export function conceptWorkspaceLectureHref(code: string): string {
  return `/?lecture=${encodeURIComponent(code)}#concept`;
}

export function lectureQrUrl(codes: readonly string[]): string {
  return new URL(lectureQrPath(codes), LECTURE_QR_ORIGIN).href;
}
