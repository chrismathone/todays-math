// @vitest-environment node
/**
 * 듣기평가 연습 신호(D-166 · listen-signals) — 교사 읽기 경로가 **실제 관문**에 적혀 있는가(교훈 2026-10-20 «학생의 알겠어요가
 * 운영에서 403»). 학생 받기 두 줄은 여기 손으로 적지 않는다 — 연습 라우터의 학생 경로 표(`PRACTICE_STUDENT_ROUTES`)에 있고,
 * `listeningPracticeRouteAccess.test.ts` 의 전수 시험이 그 표를 펴서 관문 · 메뉴 관문에 묻는다(검토 3차 F9).
 * 교사 읽기 셋은 교사 경로 표가 서면 그리로 옮긴다(보고서 §7).
 */
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { studentGateFor } from "@/lib/studentRouteAccess";

const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const TEACHER = [
  `/api/english/listening/practice/students/${ID}/signals`,
  `/api/english/listening/practice/students/${ID}/sets/${ID}/signals`,
  `/api/english/listening/practice/classes/${ID}/signals`,
];
const ROUTES = [
  "src/app/api/english/listening/practice/students/[studentId]/signals/route.ts",
  "src/app/api/english/listening/practice/students/[studentId]/sets/[setId]/signals/route.ts",
  "src/app/api/english/listening/practice/classes/[classId]/signals/route.ts",
];

describe("듣기평가 연습 신호의 교사 관문", () => {
  it("영어듣기 메뉴에 읽기만 · 학생에게는 닫힘", () => {
    for (const path of TEACHER) {
      expect(
        englishRouteAllowed(["english-listening"], "GET", path),
        path,
      ).toBe(true);
      expect(
        englishRouteAllowed(["english-listening"], "POST", path),
        path,
      ).toBe(false);
      expect(englishRouteAllowed(["english-bank"], "GET", path), path).toBe(
        false,
      );
      expect(studentGateFor(false, "GET", path).kind, path).toBe("forbidden");
    }
    // 비슷한 자리는 열리지 않는다 · 학생 받기 경로는 교사 관문에 없다
    for (const [method, path] of [
      ["GET", `/api/english/listening/practice/classes/${ID}/report`],
      ["GET", `/api/english/listening/practice/runs/${ID}/signals`],
      ["GET", `/api/english/listening/practice/students/${ID}/signals/extra`],
      ["POST", `/api/english/learn/listening/practice/runs/${ID}/signals`],
    ] as const)
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(false);
  });

  it("라우트 파일이 경로마다 있다", () => {
    for (const file of ROUTES) expect(existsSync(file), file).toBe(true);
  });
});
