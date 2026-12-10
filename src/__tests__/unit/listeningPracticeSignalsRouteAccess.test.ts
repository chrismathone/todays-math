// @vitest-environment node
/**
 * 듣기평가 연습 신호(D-166 · listen-signals)의 경로가 **실제 관문**에 적혀 있는가 — 라우트 시험만으로는 관문의 빠진 줄을
 * 못 본다(교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 학생 · 교사 · 메뉴 세 관문과 라우트 파일이 있는지를 같이 잰다.
 */
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { studentGateFor } from "@/lib/studentRouteAccess";
import {
  studentOptionalMenuAllowed,
  studentOptionalMenuForPath,
} from "@/lib/learn/studentLearningMenuPolicy";

const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const STUDENT = [
  `/api/english/learn/listening/practice/runs/${ID}/signals`,
  `/api/english/learn/listening/practice/exams/${ID}/signals`,
];
const TEACHER = [
  `/api/english/listening/practice/students/${ID}/signals`,
  `/api/english/listening/practice/students/${ID}/sets/${ID}/signals`,
  `/api/english/listening/practice/classes/${ID}/signals`,
];
const ROUTES = [
  "src/app/api/english/learn/listening/practice/runs/[runId]/signals/route.ts",
  "src/app/api/english/learn/listening/practice/exams/[examId]/signals/route.ts",
  "src/app/api/english/listening/practice/students/[studentId]/signals/route.ts",
  "src/app/api/english/listening/practice/students/[studentId]/sets/[setId]/signals/route.ts",
  "src/app/api/english/listening/practice/classes/[classId]/signals/route.ts",
];

describe("듣기평가 연습 신호의 관문", () => {
  it("학생 — 꾸러미 받기는 POST 만 · 첫 비밀번호를 바꾼 학생 · 영어듣기 메뉴", () => {
    for (const path of STUDENT) {
      expect(studentGateFor(false, "POST", path).kind, path).toBe("allow");
      expect(studentGateFor(true, "POST", path).kind, path).toBe("forbidden");
      expect(studentGateFor(false, "GET", path).kind, path).toBe("forbidden");
      expect(studentOptionalMenuForPath(path), path).toBe("english-listening");
      expect(studentOptionalMenuAllowed([], path), path).toBe(false);
      // 교사 관문에는 없다
      expect(
        englishRouteAllowed(["english-listening"], "POST", path),
        path,
      ).toBe(false);
    }
  });

  it("교사 — 영어듣기 메뉴에 읽기만 · 학생에게는 닫힘", () => {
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
    // 비슷한 자리는 열리지 않는다
    for (const path of [
      `/api/english/listening/practice/classes/${ID}/report`,
      `/api/english/listening/practice/runs/${ID}/signals`,
      `/api/english/listening/practice/students/${ID}/signals/extra`,
    ])
      expect(
        englishRouteAllowed(["english-listening"], "GET", path),
        path,
      ).toBe(false);
  });

  it("라우트 파일이 경로마다 있다", () => {
    for (const file of ROUTES) expect(existsSync(file), file).toBe(true);
  });
});
